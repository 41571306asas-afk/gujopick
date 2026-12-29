-- 구조픽 ME: 껍데기였던 기능을 실제로 움직이게 하는 표와 함수.
-- 새 접수 기기 알림, 페이앱 결제 확인과 정기결제, 서버가 보내는 단체 메일, 비밀번호 재설정.
-- 이미 있는 함수는 건드리지 않는다. 새 함수는 서버 기능(service_role)만 부를 수 있다.
begin;

-- 1. 새 접수를 알려 줄 기기. 회원마다 10대까지
create table if not exists gp.me_devices(id uuid primary key default gen_random_uuid(),member uuid not null references gp.members(id) on delete cascade,endpoint text not null unique,p256dh text not null,auth text not null,label text not null default '',created timestamptz not null default now(),seen timestamptz not null default now());
create index if not exists me_devices_member on gp.me_devices(member);

-- 2. 판매자 본인 페이앱 연결과, 결제한 사람에게만 열어 줄 자료 주소
alter table gp.me_tools add column if not exists pay_cipher text,add column if not exists pay_hook uuid,add column if not exists files jsonb not null default '{}';
create unique index if not exists me_tools_pay_hook on gp.me_tools(pay_hook) where pay_hook is not null;

-- 3. 멤버십 금액과 결제일, 가입한 사람
alter table gp.me_plans add column if not exists amount int;
create table if not exists gp.me_joins(id uuid primary key default gen_random_uuid(),site uuid not null references gp.me_sites(site) on delete cascade,block text not null,title text not null,price_id text not null,amount int not null,name text not null,phone text not null,visitor bytea not null,receipt bytea not null unique,rebill text unique,state text not null default 'new' check(state in('new','active','failed','ended')),created timestamptz not null default now(),paid_at timestamptz,ended_at timestamptz);
create index if not exists me_joins_site on gp.me_joins(site,created desc);

-- 4. 서버가 직접 보내는 메일. body가 있으면 구조픽이 보내고, 없으면 예전처럼 고객 구글에서 보낸다
alter table gp.me_dispatch add column if not exists body text,add column if not exists reply text,add column if not exists ticket uuid,add column if not exists sent int,add column if not exists failed int;

-- 5. 비밀번호 재설정. 인증번호와 링크는 해시만 둔다
create table if not exists gp.recover(id uuid primary key default gen_random_uuid(),member uuid references gp.members(id) on delete cascade,kind text not null check(kind in('sms','mail','link')),code bytea not null,tries int not null default 0,created timestamptz not null default now(),expires timestamptz not null,checked timestamptz,used timestamptz);
create index if not exists recover_member on gp.recover(member,created desc);

alter table gp.me_devices enable row level security;alter table gp.me_joins enable row level security;alter table gp.recover enable row level security;
revoke all on gp.me_devices,gp.me_joins,gp.recover from public,anon,authenticated,service_role;

create or replace function public.gp_me_more(op text,sid text,h text,d jsonb,v bigint) returns jsonb language plpgsql security definer set search_path to '' as $function$
declare me gp.members; s gp.me_sites; x gp.me_tools; a gp.me_letters; j gp.me_joins; p gp.me_plans; m gp.me_dispatch; b jsonb; who uuid; lvl int; n int; r uuid; out1 jsonb;
begin
 -- ── 서버 기능만 부르는 것. 로그인 세션이 아니라 저장된 값으로 확인한다
 if op='pushKey' then
  if d?'value' and not exists(select 1 from vault.secrets where name='gujopick_push_key_v1') then perform vault.create_secret(d->>'value','gujopick_push_key_v1');end if;
  return jsonb_build_object('value',(select decrypted_secret from vault.decrypted_secrets where name='gujopick_push_key_v1'));
 elsif op='pushTargets' then
  select * into a from gp.me_letters where id=(d->>'id')::uuid and created>now()-interval '2 minutes' and kind not in('poll');
  if not found then return '{}';end if;
  -- 도배가 들어와도 알림이 쏟아지지 않게 한다
  if (select count(*) from gp.me_letters where site=a.site and created>now()-interval '1 minute')>10 then return '{}';end if;
  select * into s from gp.me_sites where site=a.site;
  return jsonb_build_object('handle',s.handle,'name',left(s.doc->>'name',30),'kind',a.kind,'label',left(a.label,40),'devices',coalesce((select jsonb_agg(jsonb_build_object('id',id,'endpoint',endpoint,'p256dh',p256dh,'auth',auth)) from gp.me_devices where member=s.owner),'[]'));
 elsif op='pushGone' then
  delete from gp.me_devices where id in(select value::uuid from jsonb_array_elements_text(d->'ids'));return '{}';

 elsif op='payKey' then
  return coalesce((select jsonb_build_object('secret',pay_cipher,'site',site) from gp.me_tools where pay_hook=(d->>'hook')::uuid and pay_cipher is not null),'{}');
 elsif op='payOpen' then
  -- 방금 들어온 주문을 결제 대기로 만든다. 금액은 서버가 계산해 저장한 값만 쓴다
  select l.* into a from gp.me_letters l join gp.me_sites z using(site) join gp.members o on o.id=z.owner where l.id=(d->>'id')::uuid and l.created>now()-interval '2 minutes' and l.status='new' and l.stripe_session is null and l.kind in('goods','digital','vod','tip') and z.visible and o.active and gp.pick_level(z.owner)>0 for update of l;
  if not found or coalesce((a.payload->>'amount')::bigint,0)<1000 then return '{}';end if;
  select * into x from gp.me_tools where site=a.site and pay_cipher is not null and pay_hook is not null;
  if not found then return '{}';end if;
  update gp.me_letters set payment_ref=gen_random_uuid(),charge_hook=x.pay_hook,charge_config=jsonb_build_object('pay','payapp')||case when a.kind in('digital','vod') and x.files?a.block then jsonb_build_object('target',x.files->>a.block) else '{}'::jsonb end where id=a.id returning payment_ref into r;
  select * into s from gp.me_sites where site=a.site;
  return jsonb_build_object('secret',x.pay_cipher,'site',x.site,'hook',x.pay_hook,'ref',r,'amount',(a.payload->>'amount')::bigint,'label',left(a.label,60),'handle',s.handle,'contact',a.payload->>'contact');
 elsif op='payPaid' then
  select l.* into a from gp.me_letters l join gp.me_tools t using(site) where t.pay_hook=(d->>'hook')::uuid and t.pay_cipher=d->>'cipher' and l.payment_ref=(d->>'ref')::uuid and l.charge_hook=t.pay_hook for update of l;
  if not found or a.payload->>'amount' is distinct from d->>'amount' then return '{"ignored":true}';end if;
  if a.stripe_session is not null then return jsonb_build_object('paid',a.stripe_session='pa_'||(d->>'mul'),'again',true);end if;
  update gp.me_letters set stripe_session='pa_'||(d->>'mul'),status=case when status in('new','cancelled') then 'active' else status end where id=a.id;
  if a.charge_config?'target' then
   insert into gp.me_access(letter,target,token_hash,expires) values(a.id,a.charge_config->>'target',extensions.digest(gen_random_uuid()::text,'sha256'),least(now()+interval '7 days',a.created+interval '30 days')) on conflict do nothing;
  end if;
  return jsonb_build_object('paid',true,'id',a.id);
 elsif op='payTargets' then
  select * into a from gp.me_letters where id=(d->>'id')::uuid;
  select * into s from gp.me_sites where site=a.site;
  return jsonb_build_object('handle',s.handle,'label',left(a.label,40),'devices',coalesce((select jsonb_agg(jsonb_build_object('id',id,'endpoint',endpoint,'p256dh',p256dh,'auth',auth)) from gp.me_devices where member=s.owner),'[]'));
 elsif op='payBack' then
  -- 페이앱에서 취소하면 접수도 취소로 바꾸고 자료를 닫는다. 일부 취소는 금액만 적는다
  update gp.me_cycles c set amount=0 from gp.me_tools t where t.site=c.site and t.pay_hook=(d->>'hook')::uuid and t.pay_cipher=d->>'cipher' and c.event_id='pa_'||(d->>'mul') and d->>'part'<>'yes';
  select l.* into a from gp.me_letters l join gp.me_tools t using(site) where t.pay_hook=(d->>'hook')::uuid and t.pay_cipher=d->>'cipher' and l.stripe_session='pa_'||(d->>'mul') for update of l;
  if not found then return '{"ignored":true}';end if;
  if d->>'part'='yes' then update gp.me_letters set payload=payload||jsonb_build_object('refund',true) where id=a.id;
  else update gp.me_letters set status='cancelled' where id=a.id;delete from gp.me_access where letter=a.id;end if;
  return '{"ok":true}';

 elsif op='joinOpen' then
  select z.* into s from gp.me_sites z join gp.members o on o.id=z.owner where z.handle=h and z.visible and o.active and gp.pick_level(z.owner)>0;
  if not found then return '{"error":"지금은 가입할 수 없어요."}';end if;
  select c into b from jsonb_array_elements(s.doc->'blocks') c where c->>'id'=d->>'block' and c->>'kind'='membership' and coalesce(c->>'hidden','false')<>'true';
  select * into p from gp.me_plans where site=s.site and block=d->>'block' and enabled and amount is not null;
  select * into x from gp.me_tools where site=s.site and pay_cipher is not null;
  if b is null or p.site is null or x.site is null then return '{"error":"지금은 가입할 수 없어요."}';end if;
  if d->>'look'='yes' then return jsonb_build_object('amount',p.amount,'label',left(b->>'label',60),'name',left(s.doc->>'name',40));end if;
  if d->>'visitor' !~ '^[a-f0-9]{32}$' or (select count(*) from gp.me_joins where site=s.site and created>now()-interval '10 minutes' and visitor=extensions.digest(s.site::text||(d->>'visitor'),'sha256'))>=5 or (select count(*) from gp.me_joins where site=s.site and created>now()-interval '1 minute')>=30 then return '{"error":"잠시 후 다시 시도해 주세요."}';end if;
  insert into gp.me_joins(site,block,title,price_id,amount,name,phone,visitor,receipt) values(s.site,p.block,left(b->>'label',60),p.price_id,p.amount,d->>'name',d->>'phone',extensions.digest(s.site::text||(d->>'visitor'),'sha256'),extensions.digest(d->>'receipt','sha256')) returning * into j;
  return jsonb_build_object('id',j.id,'secret',x.pay_cipher,'site',x.site,'hook',x.pay_hook,'amount',j.amount,'label',j.title,'handle',s.handle);
 elsif op='joinSet' then
  update gp.me_joins set rebill=d->>'rebill' where id=(d->>'id')::uuid and rebill is null and state='new';return jsonb_build_object('ok',found);
 elsif op='joinPaid' then
  select z.* into j from gp.me_joins z join gp.me_tools t using(site) where t.pay_hook=(d->>'hook')::uuid and t.pay_cipher=d->>'cipher' and z.id=(d->>'ref')::uuid and z.rebill=d->>'rebill' for update of z;
  if not found or (d->>'type'='paid' and j.amount<>(d->>'amount')::bigint) then return '{"ignored":true}';end if;
  insert into gp.me_cycles(site,event_id,sub_id,event_type,invoice,price_id,amount,happened,period_end)
  values(j.site,'pa_'||(d->>'mul')||case when d->>'type'='paid' then '' else '_'||(d->>'type') end,'pa_'||j.rebill,d->>'type','pa_'||(d->>'mul'),j.price_id,case when d->>'type'='paid' then j.amount else 0 end,extract(epoch from now())::bigint,extract(epoch from now()+interval '1 month')::bigint) on conflict do nothing;
  if found then update gp.me_joins set state=case when state='ended' then state when d->>'type'='paid' then 'active' else 'failed' end,paid_at=case when d->>'type'='paid' then now() else paid_at end where id=j.id;end if;
  return '{"ok":true}';
 elsif op='joinInfo' then
  select * into j from gp.me_joins where receipt=extensions.digest(d->>'token','sha256');
  if not found then return '{"error":"가입 내역을 찾을 수 없어요."}';end if;
  select * into s from gp.me_sites where site=j.site;
  out1:=jsonb_build_object('title',j.title,'amount',j.amount,'state',j.state,'paid',j.paid_at,'created',j.created,'handle',s.handle,'name',s.doc->>'name');
  if d->>'secret'='yes' then out1:=out1||jsonb_build_object('id',j.id,'rebill',j.rebill,'cipher',(select pay_cipher from gp.me_tools where site=j.site),'site',j.site);end if;
  return out1;
 elsif op='joinEnd' then
  update gp.me_joins set state='ended',ended_at=now() where id=(d->>'id')::uuid and state<>'ended' returning * into j;
  if found then insert into gp.me_cycles(site,event_id,sub_id,event_type,happened) values(j.site,'pa_end_'||j.rebill,'pa_'||j.rebill,'ended',extract(epoch from now())::bigint) on conflict do nothing;end if;
  return '{"ok":true}';

 elsif op='igForget' then
  -- Meta에서 연결 해제나 데이터 삭제를 요청한 계정
  delete from gp.me_channels where uid=d->>'uid' and secret='';
  update gp.me_tools set ig_id=null,ig_name=null,ig_cipher=null,ig_exp=null,state_id=null,ig_rule='{}' where ig_id=d->>'uid' and hook_id is null;
  return '{"ok":true}';

 elsif op='mailTake' then
  update gp.me_dispatch set claimed=now(),ticket=null where ticket=(d->>'ticket')::uuid and claimed is null and body is not null returning * into m;
  if not found then return '{}';end if;
  select z.* into s from gp.me_sites z join gp.members o on o.id=z.owner where z.site=m.site and z.visible and o.active;
  if not found then return '{}';end if;
  return jsonb_build_object('id',m.id,'title',m.title,'body',m.body,'reply',m.reply,'name',left(s.doc->>'name',40),'handle',s.handle,'to',coalesce((select jsonb_agg(jsonb_build_object('id',q.id,'mail',q.mail)) from (
   select distinct on (lower(l.payload->>'contact')) l.id,lower(l.payload->>'contact') mail from gp.me_letters l where l.site=m.site and l.id=any(m.ids) and l.kind='subscribe' and l.status='new' and l.created>now()-interval '30 days'
   and not exists(select 1 from gp.me_letters z where z.site=m.site and z.kind='subscribe' and z.status='cancelled' and lower(z.payload->>'contact')=lower(l.payload->>'contact')) order by 2,l.created desc) q),'[]'));
 elsif op='mailDone' then
  update gp.me_dispatch set sent=(d->>'sent')::int,failed=(d->>'failed')::int where id=(d->>'id')::uuid;return '{}';
 elsif op='bye' then
  select * into a from gp.me_letters where id=(d->>'id')::uuid and kind='subscribe';
  if not found then return '{"gone":true}';end if;
  if d->>'do'='yes' then update gp.me_letters set status='cancelled' where site=a.site and kind='subscribe' and lower(payload->>'contact')=lower(a.payload->>'contact');a.status:='cancelled';end if;
  return jsonb_build_object('name',(select left(doc->>'name',40) from gp.me_sites where site=a.site),'done',a.status='cancelled');
 end if;

 -- ── 여기부터는 로그인한 회원만
 select o.* into me from gp.sessions z join gp.members o on o.id=z.member where z.digest=extensions.digest(sid,'sha256') and z.expires>now() and o.active and sid ~ '^[0-9a-f]{64}$';
 if not found then return '{"login":true}';end if;
 if op='pushOn' then
  delete from gp.me_devices where endpoint=d->>'endpoint' and member<>me.id;
  if (select count(*) from gp.me_devices where member=me.id and endpoint<>d->>'endpoint')>=10 then delete from gp.me_devices where id=(select id from gp.me_devices where member=me.id order by seen limit 1);end if;
  insert into gp.me_devices(member,endpoint,p256dh,auth,label) values(me.id,d->>'endpoint',d->>'p256dh',d->>'auth',d->>'label') on conflict(endpoint) do update set p256dh=excluded.p256dh,auth=excluded.auth,label=excluded.label,seen=now() returning id into r;
  return jsonb_build_object('ok',true,'id',r);
 elsif op='pushOff' then
  delete from gp.me_devices where member=me.id and (id::text=d->>'id' or endpoint=d->>'endpoint');return '{"ok":true}';
 elsif op='pushMine' then
  return jsonb_build_object('devices',coalesce((select jsonb_agg(jsonb_build_object('id',id,'label',label,'created',created,'end',right(endpoint,24)) order by created) from gp.me_devices where member=me.id),'[]'));
 elsif op='pushTest' then
  return jsonb_build_object('devices',coalesce((select jsonb_agg(jsonb_build_object('id',id,'endpoint',endpoint,'p256dh',p256dh,'auth',auth)) from gp.me_devices where member=me.id),'[]'));
 end if;

 select * into s from gp.me_sites where handle=h and owner=me.id;
 if not found then return '{"error":"페이지 소유자로 로그인해 주세요."}';end if;
 lvl:=gp.pick_level(me.id);
 if op='moreSite' then return jsonb_build_object('site',s.site);end if;
 insert into gp.me_tools(site) values(s.site) on conflict do nothing;
 select * into x from gp.me_tools where site=s.site for update;
 if op='moreInfo' then
  return jsonb_build_object('pay',x.pay_cipher is not null,'level',lvl,'devices',(select count(*) from gp.me_devices where member=me.id),
   'products',coalesce((select jsonb_agg(jsonb_build_object('block',c->>'id','label',c->>'label','kind',c->>'kind','price',c#>>'{data,price}','file',x.files?(c->>'id'))) from jsonb_array_elements(s.doc->'blocks') c where c->>'kind' in('goods','digital','vod','tip') and coalesce((c#>>'{data,price}')::bigint,0)>0),'[]'),
   'members',coalesce((select jsonb_agg(jsonb_build_object('block',c->>'id','label',c->>'label','amount',(select amount from gp.me_plans where site=s.site and block=c->>'id' and enabled))) from jsonb_array_elements(s.doc->'blocks') c where c->>'kind'='membership'),'[]'),
   'joins',coalesce((select jsonb_agg(q) from (select id,title,amount,name,phone,state,created,paid_at,ended_at from gp.me_joins where site=s.site and (state<>'new' or created>now()-interval '1 day') order by created desc limit 100) q),'[]'),
   'mails',coalesce((select jsonb_agg(q) from (select id,sent,failed from gp.me_dispatch where site=s.site and body is not null) q),'[]'));
 end if;
 if lvl=0 and op in('paySet','fileSet','joinPlan') and not (op='paySet' and d->>'cipher' is null) then return '{"error":"플러스부터 사용할 수 있어요."}';end if;
 if op='paySet' then
  update gp.me_tools set pay_cipher=d->>'cipher',pay_hook=case when d->>'cipher' is null then null else gen_random_uuid() end where site=s.site;
  if d->>'cipher' is null then update gp.me_plans set enabled=false where site=s.site and amount is not null;end if;
  return '{"ok":true}';
 elsif op='fileSet' then
  if not exists(select 1 from jsonb_array_elements(s.doc->'blocks') c where c->>'id'=d->>'block' and c->>'kind' in('digital','vod')) then return '{"error":"디지털 상품이나 VOD 블록에만 넣을 수 있어요."}';end if;
  update gp.me_tools set files=case when d->>'target' is null then files-(d->>'block') else jsonb_set(files,array[d->>'block'],d->'target') end where site=s.site;return '{"ok":true}';
 elsif op='joinPlan' then
  select c into b from jsonb_array_elements(s.doc->'blocks') c where c->>'id'=d->>'block' and c->>'kind'='membership';
  if b is null or x.pay_cipher is null then return '{"error":"페이앱을 먼저 연결하고 멤버십 블록을 저장해 주세요."}';end if;
  update gp.me_plans set enabled=false where site=s.site and block=d->>'block';
  if d->>'amount' is not null then
   insert into gp.me_plans(site,block,price_id,title,href,amount) values(s.site,d->>'block','pa_'||(d->>'block')||'_'||(d->>'amount'),b->>'label','payapp',(d->>'amount')::int) on conflict(site,price_id) do update set enabled=true,title=excluded.title;
  end if;
  return '{"ok":true}';
 elsif op='joinFind' then
  select * into j from gp.me_joins where id=(d->>'id')::uuid and site=s.site;
  if not found then return '{"error":"가입 내역을 찾을 수 없어요."}';end if;
  return jsonb_build_object('id',j.id,'rebill',j.rebill,'state',j.state,'cipher',x.pay_cipher,'site',x.site);
 elsif op='mailSet' then
  update gp.me_dispatch set body=d->>'body',reply=nullif(d->>'reply','') where site=s.site and digest=extensions.digest(d->>'token','sha256') and claimed is null;
  return jsonb_build_object('ok',found);
 end if;
 return '{"error":"잘못된 요청이에요."}';
end $function$;

-- 예약 시각이 된 메일을 서버 기능에 넘긴다. 5분 안에 응답이 없으면 한 번 더 넘긴다
create or replace function gp.me_dispatch_mail() returns void language plpgsql security definer set search_path to '' as $function$
declare job record;
begin
 for job in update gp.me_dispatch set ticket=gen_random_uuid() where id in(select id from gp.me_dispatch where body is not null and claimed is null and due<=now() and due>now()-interval '2 hours' order by due limit 10 for update skip locked) returning ticket loop
  perform net.http_post(url:='https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/gujopick-me',body:=jsonb_build_object('op','mailWorker','ticket',job.ticket),timeout_milliseconds:=60000);
 end loop;
end $function$;

-- 비밀번호 재설정. gp-recover 서버 기능만 부른다. 가입 여부를 알려 주지 않는다
create or replace function public.gp_recover(op text,d jsonb) returns jsonb language plpgsql security definer set search_path to '' as $function$
declare u gp.members; c gp.recover; n int; num text; boss gp.members; made text; ip text:=left(coalesce(d->>'ip','unknown'),70);
begin
 delete from gp.limits where expires<now();
 if op in('start','check','finish') then
  insert into gp.limits values('recover:'||op||':'||ip,1,now()+interval '10 minutes') on conflict(bucket) do update set n=gp.limits.n+1 returning gp.limits.n into n;
  if n>(case op when 'start' then 6 else 30 end) then return '{"error":"시도가 많았어요. 10분 뒤에 다시 해 주세요."}';end if;
 end if;
 if op='start' then
  -- 문자 중계기가 꺼져 있고 메일도 못 보내면 모두에게 똑같이 알린다
  if d->>'mail' is distinct from 'yes' and not (exists(select 1 from gp.tm_gateway where enabled and cred is not null) and exists(select 1 from gp.tm_seoul where last_seen>now()-interval '30 seconds')) then return '{"offline":true}';end if;
  -- 총관리자 계정은 문자로도 다시 정할 수 없다
  select * into u from gp.members where email=lower(trim(d->>'email')) and active and not owner;
  num:=regexp_replace(coalesce(u.phone,''),'\D','','g');
  if u.id is null then return '{"ok":true}';end if;
  if num ~ '^01[016789]\d{7,8}$' then
   if (select count(*) from gp.recover where member=u.id and kind='sms' and created>now()-interval '1 day')>=5 or exists(select 1 from gp.recover where member=u.id and kind='sms' and created>now()-interval '50 seconds') or (select count(*) from gp.recover where kind='sms' and created>now()-interval '1 day')>=100 then return '{"ok":true}';end if;
   insert into gp.recover(member,kind,code,expires) values(u.id,'sms',extensions.digest(d->>'code','sha256'),now()+interval '5 minutes') returning * into c;
   return jsonb_build_object('ok',true,'to',num,'id',c.id,'gate',(select decrypted_secret::jsonb||jsonb_build_object('from',g.sender) from gp.tm_gateway g join vault.decrypted_secrets z on z.id=g.cred where g.enabled));
  end if;
  if d->>'mail'='yes' then
   if (select count(*) from gp.recover where member=u.id and kind='mail' and created>now()-interval '1 day')>=5 or exists(select 1 from gp.recover where member=u.id and kind='mail' and created>now()-interval '50 seconds') then return '{"ok":true}';end if;
   insert into gp.recover(member,kind,code,expires) values(u.id,'mail',extensions.digest(d->>'code','sha256'),now()+interval '10 minutes') returning * into c;
   return jsonb_build_object('ok',true,'mailto',u.email,'id',c.id);
  end if;
  return '{"ok":true}';
 elsif op='drop' then delete from gp.recover where id=(d->>'id')::uuid and checked is null;return '{}';
 elsif op='check' then
  select r.* into c from gp.recover r join gp.members m on m.id=r.member where m.email=lower(trim(d->>'email')) and m.active and not m.owner and r.kind in('sms','mail') and r.used is null and r.expires>now() order by r.created desc limit 1 for update of r;
  if not found or c.tries>=5 then return '{"error":"인증번호가 맞지 않거나 시간이 지났어요. 다시 받아 주세요."}';end if;
  update gp.recover set tries=tries+1 where id=c.id;
  if c.code<>extensions.digest(d->>'code','sha256') then return '{"error":"인증번호가 맞지 않아요. 다시 확인해 주세요."}';end if;
  -- 맞으면 새 비밀번호를 정할 수 있는 일회용 표로 바꾼다
  update gp.recover set checked=now(),code=extensions.digest(d->>'token','sha256'),kind='link',expires=now()+interval '10 minutes' where id=c.id;
  return '{"ok":true}';
 elsif op='look' then
  return jsonb_build_object('ok',exists(select 1 from gp.recover where code=extensions.digest(d->>'token','sha256') and kind='link' and used is null and expires>now()));
 elsif op='finish' then
  if length(coalesce(d->>'password','')) not between 8 and 72 then return '{"error":"비밀번호는 8자 이상으로 정해 주세요."}';end if;
  select * into c from gp.recover where code=extensions.digest(d->>'token','sha256') and kind='link' and used is null and expires>now() for update;
  if not found then return '{"error":"시간이 지났어요. 처음부터 다시 해 주세요."}';end if;
  update gp.recover set used=now() where id=c.id;
  update gp.members set pw=extensions.crypt(d->>'password',extensions.gen_salt('bf',11)) where id=c.member and active and not owner returning * into u;
  if not found then return '{"error":"시간이 지났어요. 처음부터 다시 해 주세요."}';end if;
  delete from gp.sessions where member=c.member;delete from gp.limits where bucket='account:'||u.email;
  insert into gp.events(actor,action,ref) values(c.member,'passwordReset',c.member::text);
  return '{"ok":true}';
 elsif op='link' then
  -- 총관리자가 고객에게 직접 전할 링크를 만든다. 총관리자 계정은 만들 수 없다
  select o.* into boss from gp.sessions z join gp.members o on o.id=z.member where z.digest=extensions.digest(d->>'sid','sha256') and z.expires>now() and o.active and o.owner and d->>'sid' ~ '^[0-9a-f]{64}$';
  if not found then return '{"error":"총관리자만 할 수 있어요."}';end if;
  select * into u from gp.members where id=(d->>'member')::uuid and active and not owner;
  if not found then return '{"error":"회원을 찾을 수 없어요."}';end if;
  update gp.recover set used=now() where member=u.id and used is null;
  insert into gp.recover(member,kind,code,expires,checked) values(u.id,'link',extensions.digest(d->>'token','sha256'),now()+interval '1 hour',now());
  insert into gp.events(actor,action,ref) values(boss.id,'passwordLink',u.id::text);
  return jsonb_build_object('ok',true,'name',u.name,'email',u.email);
 end if;
 return '{"error":"잘못된 요청이에요."}';
end $function$;

-- 총관리자 조회에 페이앱 연결 여부를 더한다. 자리가 정확히 하나일 때만 바꾼다
do $patch$
declare body text:=pg_get_functiondef('gp.me_admin'::regproc);old text:=$a$'cart',exists(select 1 from gp.freight f where$a$;new text:=$b$'pay',exists(select 1 from gp.me_tools q where q.site=k and q.pay_cipher is not null),'cart',exists(select 1 from gp.freight f where$b$;
begin
 if position(new in body)>0 then return;end if;
 if (length(body)-length(replace(body,old,'')))/length(old)<>1 then raise exception 'me_admin의 바꿀 자리를 찾지 못했습니다';end if;
 execute replace(body,old,new);
end $patch$;

revoke all on function gp.me_dispatch_mail() from public,anon,authenticated,service_role;
revoke all on function public.gp_me_more(text,text,text,jsonb,bigint),public.gp_recover(text,jsonb) from public,anon,authenticated;
grant execute on function public.gp_me_more(text,text,text,jsonb,bigint),public.gp_recover(text,jsonb) to service_role;
select cron.schedule('gujopick-me-mail','* * * * *',$$select gp.me_dispatch_mail()$$);
select cron.schedule('gujopick-tidy','37 15 * * *',$$delete from gp.recover where created<now()-interval '7 days';delete from gp.me_joins where (state='new' and created<now()-interval '1 day') or (state='ended' and ended_at<now()-interval '30 days');delete from gp.me_dispatch where due<now()-interval '30 days'$$);
commit;

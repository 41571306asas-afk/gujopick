-- 구조픽 ME 카드 판매와 판매자 정산(페이플). 처음에는 모두 꺼져 있고, 총관리자가 켜야 결제와 입금이 시작된다.
-- 목~수 판매분을 다음 주 금요일에 보낸다. 환불은 다음 입금액에서 빼고, 모자라면 판매자가 채워야 처리한다.
-- 손님 결제와 환불 기록은 기존 장부(gp.checkout_events, gp.checkout_fees)를 그대로 쓰고, 여기서는 판매자 몫과 입금만 더한다.
begin;

-- 로그인하지 않은 손님도 결제한다
alter table gp.checkout_requests alter column buyer drop not null;

create table gp.settle_policy(one boolean primary key default true check(one),open boolean not null default false,send boolean not null default true,fee boolean not null default true,
 pg_bps int check(pg_bps between 0 and 1000),updated timestamptz not null default now(),lease timestamptz);
insert into gp.settle_policy default values;
comment on column gp.settle_policy.pg_bps is '페이플 카드 수수료, 부가세 포함, 만분율. 계약서대로 넣어야 결제를 켤 수 있다';

-- 판매자 계좌. 계좌번호와 생년월일은 두지 않는다. 페이플이 확인해 준 계좌 키와 끝 네 자리만 둔다
create table gp.settle_sellers(member uuid primary key references gp.members(id),kind text not null check(kind in('0','6')),bank text not null,bank_name text not null default '',tail text not null,holder text not null,
 key text,verified timestamptz,biz text check(biz ~ '^\d{10}$'),company text not null default '',boss text not null default '',tel text not null default '',addr text not null default '',agreed timestamptz not null,created timestamptz not null default now());

create table gp.settle_orders(id uuid primary key references gp.checkout_requests(id),seller uuid not null references gp.members(id),letter uuid unique,site uuid,block text,handle text not null,shop text not null,label text not null,kind text not null,amount bigint not null,
 receipt bytea not null unique,use_day date,pg_bps int not null,fee boolean not null,shipped timestamptz,ship jsonb,stopped boolean not null default false,oid text,card jsonb,paid_at timestamptz,released date,created timestamptz not null default now());
create index settle_orders_seller on gp.settle_orders(seller,paid_at desc);

-- 결제창 한 번이 한 줄. 같은 주문이 두 번 승인되지 않게 막는다
create table gp.settle_tries(oid text primary key check(oid ~ '^GPS[A-Z0-9]{26}$'),kind text not null check(kind in('order','topup')),ref uuid not null,seller uuid not null references gp.members(id),amount bigint not null check(amount>0),goods text not null,
 state text not null default 'ready' check(state in('ready','approving','unknown','paid','failed','returned')),tried timestamptz,code text,msg text,paid jsonb,back bigint not null default 0,refunding jsonb,created timestamptz not null default now());
create unique index settle_try_once on gp.settle_tries(ref) where state in('approving','unknown','paid');
create index settle_tries_open on gp.settle_tries(created) where state in('approving','unknown');

-- 판매자 몫 장부. 고치지 않고 더하기만 한다
create table gp.settle_lines(id bigint generated always as identity primary key,seller uuid not null references gp.members(id),ord uuid references gp.settle_orders(id),event uuid unique references gp.checkout_events(id),kind text not null check(kind in('sale','refund','topup','fix')),
 gross bigint not null default 0,fee bigint not null default 0,vat bigint not null default 0,pg bigint not null default 0,net bigint not null,note text not null default '',ref text unique,created timestamptz not null default now());
create index settle_lines_seller on gp.settle_lines(seller,created);create index settle_lines_order on gp.settle_lines(ord);

create table gp.settle_payouts(id uuid primary key default gen_random_uuid(),seller uuid not null references gp.members(id),payday date not null,amount bigint not null check(amount>0),key text not null,bank_name text not null,tail text not null,holder text not null,
 state text not null default 'ready' check(state in('ready','waiting','asked','running','unknown','sent','failed')),attempt int not null default 1,grp text,tran text,code text,msg text,asked_at timestamptz,ran_at timestamptz,sent_at timestamptz,created timestamptz not null default now(),updated timestamptz not null default now(),unique(seller,payday));
create index settle_payouts_open on gp.settle_payouts(state) where state in('ready','waiting','asked','running','unknown');
create table gp.settle_runs(payday date primary key,ran timestamptz not null default now(),orders int not null default 0);
create table gp.settle_log(id bigint generated always as identity primary key,actor uuid,act text not null,ref text not null default '',note text not null default '',created timestamptz not null default now());

do $x$ declare t text;begin
 foreach t in array array['settle_policy','settle_sellers','settle_orders','settle_tries','settle_lines','settle_payouts','settle_runs','settle_log'] loop
  execute format('alter table gp.%I enable row level security',t);execute format('revoke all on gp.%I from public,anon,authenticated,service_role',t);
 end loop;
 -- 돈 기록은 지우거나 고치지 못한다
 execute $f$create function gp.settle_keep() returns trigger language plpgsql set search_path to '' as $k$ begin raise exception 'settle history is append only';end $k$$f$;
 execute 'create trigger settle_lines_keep before update or delete on gp.settle_lines for each row execute function gp.settle_keep()';
end $x$;

-- 판매일이 들어가는 입금일. 12월 31일(목)~1월 6일(수) 판매는 1월 15일(금)
create function gp.settle_payday(d date) returns date language sql immutable set search_path to '' as $$ select d+9+((12-extract(dow from d+9)::int)%7) $$;
-- 오늘부터 가장 가까운 입금일. 오늘 입금을 이미 돌렸으면 다음 금요일
create function gp.settle_next(d date) returns date language sql stable set search_path to '' as $$ select f+case when exists(select 1 from gp.settle_runs where payday=f) then 7 else 0 end from (select d+((12-extract(dow from d)::int)%7) f) z $$;
create function gp.settle_day(t timestamptz) returns date language sql immutable set search_path to '' as $$ select (t at time zone 'Asia/Seoul')::date $$;

-- 남은 판매액이 이만큼일 때의 수수료, 부가세, 카드 수수료, 판매자 몫
create function gp.settle_split(left_won bigint,platform bigint,o gp.settle_orders) returns table(fee bigint,vat bigint,pg bigint,net bigint) language sql immutable set search_path to '' as $$
 select f,round(f*0.1)::bigint,round(left_won*o.pg_bps/10000.0)::bigint,left_won-f-round(f*0.1)::bigint-round(left_won*o.pg_bps/10000.0)::bigint from (select case when o.fee then platform else 0 end f) z
$$;

create function gp.settle_post() returns trigger language plpgsql security definer set search_path to '' as $$
declare o gp.settle_orders; s record; w record;
begin
 select * into o from gp.settle_orders where id=new.request_id;
 if not found then return new;end if;
 select coalesce(sum(fee),0) fee,coalesce(sum(vat),0) vat,coalesce(sum(pg),0) pg,coalesce(sum(net),0) net into s from gp.settle_lines where ord=o.id;
 select * into w from gp.settle_split((select sum(delta)::bigint from gp.checkout_fees where request_id=o.id),(select sum(platform)::bigint from gp.checkout_fees where request_id=o.id),o);
 insert into gp.settle_lines(seller,ord,event,kind,gross,fee,vat,pg,net,note,created) values(o.seller,o.id,new.event_id,case when new.delta>0 then 'sale' else 'refund' end,new.delta,w.fee-s.fee,w.vat-s.vat,w.pg-s.pg,w.net-s.net,o.label,new.created);
 return new;
end $$;
create trigger settle_post after insert on gp.checkout_fees for each row execute function gp.settle_post();

-- 발송과 취소 상태를 따라 적는다. 접수는 30일 뒤 지워지지만 정산 기록은 남는다
create function gp.settle_follow() returns trigger language plpgsql security definer set search_path to '' as $$
begin
 update gp.settle_orders set shipped=case when new.payload#>>'{shipping,state}' in('sent','delivered','pickup') then coalesce(shipped,now()) else shipped end,ship=case when new.payload?'shipping' then jsonb_build_object('carrier',new.payload#>>'{shipping,carrier}','tracking',new.payload#>>'{shipping,tracking}') else ship end,stopped=new.status='cancelled' where letter=new.id and paid_at is not null;
 return new;
end $$;
create trigger settle_follow after update of payload,status on gp.me_letters for each row execute function gp.settle_follow();

-- 이번 주에 보내지 않는 까닭. 없으면 null
create function gp.settle_hold(o gp.settle_orders,today date) returns text language sql stable set search_path to '' as $$
 select case when exists(select 1 from gp.commerce_refunds r where r.request_id=o.id and r.state in('requested','approved')) then 'refund'
  when o.stopped then 'stopped' when o.kind='goods' and o.shipped is null then 'ship' when o.kind='reservation' and o.use_day>=today then 'use' end
$$;
-- 환불하면 판매자 몫이 얼마나 줄어드나
create function gp.settle_share(req uuid,won bigint) returns bigint language plpgsql stable set search_path to '' as $$
declare o gp.settle_orders; base0 bigint; net0 bigint; plat bigint; w record;
begin
 select * into o from gp.settle_orders where id=req;
 select min(base),coalesce(sum(delta),0),coalesce(sum(platform),0) into base0,net0,plat from gp.checkout_fees where request_id=req;
 select * into w from gp.settle_split(net0-won,plat+gp.checkout_fee(base0,net0-won)-gp.checkout_fee(base0,net0),o);
 return (select coalesce(sum(net),0) from gp.settle_lines where ord=req)-w.net;
end $$;
-- ready: 입금일이 된 돈(음수면 갚을 돈), coming: 앞으로 입금될 돈, kept: 환불 요청 때문에 남겨 둘 돈
create function gp.settle_money(u uuid) returns table(ready bigint,coming bigint,kept bigint) language sql stable set search_path to '' as $$
 select (select coalesce(sum(l.net),0) from gp.settle_lines l left join gp.settle_orders o on o.id=l.ord where l.seller=u and (l.ord is null or o.released is not null))
   -(select coalesce(sum(amount),0) from gp.settle_payouts where seller=u and state<>'failed'),
  (select coalesce(sum(l.net),0) from gp.settle_lines l join gp.settle_orders o on o.id=l.ord where l.seller=u and o.released is null and not exists(select 1 from gp.commerce_refunds r where r.request_id=o.id and r.state in('requested','approved'))),
  (select coalesce(sum(gp.settle_share(r.request_id,r.amount)),0) from gp.commerce_refunds r join gp.settle_orders o on o.id=r.request_id where o.seller=u and o.released is not null and r.state in('requested','approved'))
$$;
-- 이 환불을 처리하기 전에 판매자가 넣어야 할 돈
create function gp.settle_need(rid uuid) returns bigint language sql stable set search_path to '' as $$
 select case when o.released is null then 0 else greatest(0,gp.settle_share(o.id,r.amount)-m.ready-m.coming) end from gp.commerce_refunds r join gp.settle_orders o on o.id=r.request_id cross join lateral gp.settle_money(o.seller) m where r.id=rid
$$;
-- 갚을 돈이 있거나 채우지 않은 환불이 있으면 새 결제를 받지 않는다
create function gp.settle_owed(u uuid) returns bigint language sql stable set search_path to '' as $$
 select greatest(0,-(m.ready+m.coming),coalesce((select max(gp.settle_need(r.id)) from gp.commerce_refunds r join gp.settle_orders o on o.id=r.request_id where o.seller=u and r.state='approved'),0)) from gp.settle_money(u) m
$$;

-- 정산할 돈이나 갚을 돈이 남은 페이지는 지울 수 없다
create function gp.settle_guard() returns trigger language plpgsql security definer set search_path to '' as $$
declare m record;
begin
 if exists(select 1 from gp.settle_orders where site=old.site and paid_at is not null) then
  select * into m from gp.settle_money(old.owner);
  if m.ready<>0 or m.coming<>0 or gp.settle_owed(old.owner)>0 or exists(select 1 from gp.settle_payouts where seller=old.owner and state in('ready','waiting','asked','running','unknown')) then raise exception 'settlement is not finished';end if;
 end if;
 return old;
end $$;
create trigger settle_guard before delete on gp.me_sites for each row execute function gp.settle_guard();

-- 손님에게 보여 줄 판매자 정보. 사업자는 상호, 대표, 번호, 연락처, 주소까지, 개인은 이름과 이메일만
create function gp.settle_who(u uuid) returns jsonb language sql stable set search_path to '' as $$
 select jsonb_strip_nulls(jsonb_build_object('company',nullif(v.company,''),'boss',nullif(v.boss,''),'biz',v.biz,'tel',nullif(v.tel,''),'addr',nullif(v.addr,''),'email',m.email)) from gp.settle_sellers v join gp.members m on m.id=v.member where v.member=u
$$;
-- 판매자가 자기 결제 링크를 넣은 상품은 그 링크로만 받는다
create function gp.settle_linked(doc jsonb,b text) returns boolean language sql immutable set search_path to '' as $$
 select exists(select 1 from jsonb_array_elements(doc->'blocks') c where c->>'id'=b and coalesce(c#>>'{data,url}','')<>'')
$$;
-- 손님과 판매자, 총관리자 화면이 보는 주문 한 건
create function gp.settle_view(o gp.settle_orders) returns jsonb language sql stable set search_path to '' as $$
 select jsonb_build_object('id',o.id,'handle',o.handle,'shop',o.shop,'label',o.label,'kind',o.kind,'amount',o.amount,'paid',o.paid_at,'card',o.card,'use',o.use_day,'shipped',o.shipped is not null,'ship',o.ship,
  'left',coalesce((select sum(amount) from gp.checkout_events where request_id=o.id),0),
  'refunds',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'amount',r.amount,'state',r.state,'reason',r.reason,'created',r.created) order by r.created desc) from gp.commerce_refunds r where r.request_id=o.id),'[]'))
$$;

-- ── 서버만 부르는 일. 브라우저에서 온 요청은 여기로 오지 않는다
create function public.gp_settle_work(op text,d jsonb) returns jsonb language plpgsql security definer set search_path to '' as $function$
declare p gp.settle_policy; o gp.settle_orders; t gp.settle_tries; l gp.me_letters; s gp.me_sites; x gp.settle_sellers; r gp.commerce_refunds; b gp.settle_payouts; q gp.checkout_requests; m record; n bigint; have bigint; k uuid; today date; friday date; hash bytea;
begin
 select * into p from gp.settle_policy;
 if op='policy' then return jsonb_build_object('open',p.open,'send',p.send);
 elsif op='lease' then -- 입금 작업은 한 번에 하나만 돈다
  update gp.settle_policy set lease=case when d->'off'='true'::jsonb then null else now()+interval '6 minutes' end where d->'off'='true'::jsonb or lease is null or lease<now();
  return jsonb_build_object('ok',found);

 elsif op='open' then -- 손님이 접수증으로 결제를 시작한다. 금액은 접수 때 서버가 계산한 값만 쓴다
  if not p.open or p.pg_bps is null then return '{"error":"카드 결제는 아직 준비 중이에요."}';end if;
  hash:=extensions.digest(d->>'receipt','sha256');
  select * into l from gp.me_letters where receipt=hash for update;
  if not found or l.kind not in('goods','digital','vod','reservation') then return '{"error":"주문을 찾을 수 없어요."}';end if;
  select * into s from gp.me_sites where site=l.site;
  select * into o from gp.settle_orders where letter=l.id;
  if o.paid_at is not null then return '{"error":"이미 결제한 주문이에요.","done":true}';end if;
  if l.status<>'new' or l.stripe_session is not null then return '{"error":"결제할 수 없는 주문이에요. 판매자에게 확인해 주세요."}';end if;
  n:=coalesce((l.payload->>'amount')::bigint,0);
  if n<1000 then return '{"error":"카드 결제는 1,000원부터 할 수 있어요."}';end if;
  select * into x from gp.settle_sellers where member=s.owner;
  if gp.settle_linked(s.doc,l.block) then return '{"error":"이 상품은 판매자가 넣어 둔 결제 링크로 결제해 주세요."}';end if;
  if x.verified is null or not s.visible or not exists(select 1 from gp.members where id=s.owner and active) then return '{"error":"이 판매자는 아직 카드 결제를 받지 않아요."}';end if;
  perform pg_advisory_xact_lock(hashtextextended(s.owner::text,771));
  if gp.settle_owed(s.owner)>0 then return '{"error":"지금은 이 판매자의 카드 결제를 받을 수 없어요. 판매자에게 문의해 주세요."}';end if;
  if o.id is null then
   select * into q from gp.checkout_requests where channel='me' and source=l.id::text and state='requested';
   if q.id is null then insert into gp.checkout_requests(buyer,seller,channel,source,request_id,lines,amount) values(null,s.owner,'me',l.id::text,gen_random_uuid(),jsonb_build_array(jsonb_build_object('id',l.id,'label',l.label,'qty',coalesce((l.payload->>'qty')::int,1),'lineTotal',n)),n) returning * into q;
   elsif q.amount<>n then return '{"error":"주문 금액이 바뀌었어요. 다시 주문해 주세요."}';end if;
   insert into gp.settle_orders(id,seller,letter,site,block,handle,shop,label,kind,amount,receipt,use_day,pg_bps,fee) values(q.id,s.owner,l.id,s.site,l.block,s.handle,coalesce(nullif(x.company,''),left(s.doc->>'name',40)),l.label,l.kind,n,hash,case when l.kind='reservation' then nullif(l.payload->>'date','')::date end,p.pg_bps,p.fee) returning * into o;
  end if;
  if exists(select 1 from gp.settle_tries where ref=o.id and state in('approving','unknown','paid')) then return jsonb_build_object('checking',(select oid from gp.settle_tries where ref=o.id and state in('approving','unknown','paid')));end if;
  if (select count(*) from gp.settle_tries where ref=o.id and created>now()-interval '1 day')>=20 then return '{"error":"시도 횟수가 많아요. 내일 다시 해 주세요."}';end if;
  insert into gp.settle_tries(oid,kind,ref,seller,amount,goods) values(d->>'oid','order',o.id,o.seller,o.amount,left(regexp_replace(o.label,'[^0-9A-Za-z가-힣 ]',' ','g'),40)) returning * into t;
  return to_jsonb(t);

 elsif op='try' then
  select * into t from gp.settle_tries where oid=d->>'oid';
  return coalesce(to_jsonb(t),'{}');
 elsif op='lock' then -- 승인 직전에 잠근다. 두 창에서 결제해도 하나만 지나간다
  select * into t from gp.settle_tries where oid=d->>'oid' for update;
  if t.oid is null or t.state<>'ready' or t.created<now()-interval '1 hour' or t.amount is distinct from (d->>'amount')::bigint then return '{"error":"결제 시간이 지났어요. 다시 결제해 주세요."}';end if;
  if t.kind='order' then
   select a.* into l from gp.me_letters a join gp.settle_orders z on z.letter=a.id where z.id=t.ref for update of a;
   if not found or l.status<>'new' or l.payload->>'amount' is distinct from t.amount::text then return '{"error":"주문 상태가 바뀌어 결제하지 않았어요."}';end if;
  end if;
  begin update gp.settle_tries set state='approving',tried=now() where oid=t.oid;exception when unique_violation then return '{"error":"다른 창에서 이미 결제하고 있어요. 잠시 후 확인해 주세요."}';end;
  return '{"ok":true}';
 elsif op='mark' then
  update gp.settle_tries set state=d->>'state',code=left(d->>'code',20),msg=left(d->>'msg',120) where oid=d->>'oid' and state in('ready','approving','unknown') and d->>'state' in('failed','unknown');
  return jsonb_build_object('ok',found);
 elsif op='paid' then -- 돈이 빠져나간 것이 확인된 뒤
  select * into t from gp.settle_tries where oid=d->>'oid' for update;
  if t.oid is null then return '{"missing":true}';end if;
  if t.state='paid' then return '{"ok":true,"again":true}';elsif t.state='returned' then return '{"ok":true,"again":true}';end if;
  if t.kind='topup' then
   update gp.settle_tries set state='paid',paid=d->'paid' where oid=t.oid;
   insert into gp.settle_lines(seller,kind,net,note,ref) values(t.seller,'topup',t.amount,'환불 부족금 입금',t.oid);
   return jsonb_build_object('ok',true,'topup',true,'seller',t.seller);
  end if;
  select * into o from gp.settle_orders where id=t.ref for update;
  select * into l from gp.me_letters where id=o.letter for update;
  begin
   if o.paid_at is not null or l.id is null or l.status='cancelled' or l.stripe_session is not null then raise exception 'gone';end if;
   update gp.settle_tries set state='paid',paid=d->'paid' where oid=t.oid;
   update gp.settle_orders set oid=t.oid,paid_at=now(),card=jsonb_build_object('name',d#>>'{paid,card}','num',d#>>'{paid,num}','receipt',d#>>'{paid,receipt}') where id=o.id;
   perform gp.commerce_record_event(o.id,t.amount,'payple:'||t.oid);
   update gp.me_letters set stripe_session='pl_'||t.oid,status=case when status='new' then 'active' else status end where id=l.id;
   if l.kind in('digital','vod') and exists(select 1 from gp.me_tools where site=l.site and files?l.block) then
    insert into gp.me_access(letter,target,token_hash,expires) select l.id,files->>l.block,extensions.digest(gen_random_uuid()::text,'sha256'),least(now()+interval '7 days',l.created+interval '30 days') from gp.me_tools where site=l.site on conflict do nothing;
   end if;
  exception when others then
   -- 주문에 적을 수 없으면 받은 돈을 돌려준다
   update gp.settle_tries set state='paid',paid=d->'paid',msg=left('적지 못함 '||sqlerrm,120) where oid=t.oid;
   return '{"orphan":true}';
  end;
  return jsonb_build_object('ok',true,'letter',l.id);
 elsif op='returned' then
  update gp.settle_tries set state='returned',back=amount where oid=d->>'oid' and state='paid';return '{"ok":true}';

 elsif op='refundTake' then -- 환불을 실제로 보내기 직전. force는 총관리자가 구조픽 돈으로 먼저 돌려줄 때만
  select * into r from gp.commerce_refunds where id=(d->>'id')::uuid and state='approved' for update;
  if not found then return '{"error":"처리할 환불이 없어요."}';end if;
  select * into o from gp.settle_orders where id=r.request_id;
  perform pg_advisory_xact_lock(hashtextextended(o.seller::text,771));
  n:=gp.settle_need(r.id);
  if n>0 and d->'force' is distinct from 'true'::jsonb then return jsonb_build_object('need',n);end if;
  select * into t from gp.settle_tries where oid=o.oid for update;
  if t.refunding is not null then return jsonb_build_object('checking',true,'oid',t.oid);end if;
  update gp.settle_tries set refunding=jsonb_build_object('id',r.id,'amount',r.amount,'at',now()) where oid=t.oid;
  return jsonb_build_object('oid',t.oid,'amount',r.amount,'paidAt',t.paid->>'paidAt','total',t.amount);
 elsif op='refundDrop' then -- 확실히 취소되지 않았을 때
  update gp.settle_tries set refunding=null,msg=left(d->>'msg',120) where oid=d->>'oid';return '{"ok":true}';
 elsif op='refundSync' then -- 페이플이 취소했다고 확인해 준 누적 금액에 장부를 맞춘다. 페이플 관리자에서 직접 취소한 것도 여기로 온다
  select * into t from gp.settle_tries where oid=d->>'oid' for update;
  if t.oid is null or t.kind<>'order' or t.state<>'paid' then return '{"ignored":true}';end if;
  select * into o from gp.settle_orders where id=t.ref;
  if o.oid is distinct from t.oid then return '{"ignored":true}';end if;
  n:=(d->>'gone')::bigint-t.back;
  if n<=0 then return jsonb_build_object('ok',true,'waiting',t.refunding is not null);end if;
  perform pg_advisory_xact_lock(hashtextextended(o.seller::text,771));
  have:=n;
  -- 우리가 보낸 환불을 먼저 적고, 남는 금액은 페이플에서 직접 취소한 것으로 적는다
  if t.refunding is not null and have>=(t.refunding->>'amount')::bigint then
   perform gp.commerce_record_event(o.id,-(t.refunding->>'amount')::bigint,'payple:'||t.oid||':'||(t.back+(t.refunding->>'amount')::bigint));
   have:=have-(t.refunding->>'amount')::bigint;
  end if;
  if have>0 then
   k:=gp.commerce_record_event(o.id,-have,'payple:'||t.oid||':'||(t.back+n));
   if not exists(select 1 from gp.commerce_refunds where event_id=k) then insert into gp.commerce_refunds(request_id,amount,state,reason,event_id) values(o.id,have,'completed','페이플에서 직접 취소',k);end if;
   -- 남은 금액보다 큰 환불 요청이 떠 있으면 남은 만큼으로 줄인다
   update gp.commerce_refunds set amount=greatest(1,least(amount,t.amount-t.back-n)),state=case when t.amount-t.back-n<=0 then 'rejected' else state end where request_id=o.id and state in('requested','approved');
  end if;
  update gp.settle_tries set back=back+n,refunding=null,msg=null where oid=t.oid;
  if t.back+n>=t.amount then
   select * into l from gp.me_letters where id=o.letter for update;
   if l.id is not null and l.status<>'cancelled' then
    if l.payload->>'counted'='true' and o.shipped is null then update gp.me_stock_used set used=greatest(0,used-(l.payload->>'qty')::int) where site=l.site and block=l.block;end if;
    update gp.me_letters set status='cancelled' where id=l.id;
   end if;
   delete from gp.me_access where letter=o.letter;
  end if;
  return jsonb_build_object('ok',true,'letter',o.letter,'full',t.back+n>=t.amount);
 elsif op='refundQueue' then -- 승인됐지만 아직 보내지 못한 환불
  return jsonb_build_object('rows',coalesce((select jsonb_agg(z.id) from (select r2.id from gp.commerce_refunds r2 join gp.settle_orders o2 on o2.id=r2.request_id where r2.state='approved' and gp.settle_need(r2.id)=0 order by r2.created limit 50) z),'[]'));
 elsif op='openTries' then
  return jsonb_build_object('rows',coalesce((select jsonb_agg(z.oid) from (select oid from gp.settle_tries where state in('approving','unknown') or refunding is not null or (state='paid' and msg like '적지 못함%') order by created limit 60) z),'[]'));

 elsif op='plan' then -- 매일 아침. 금요일이면 입금할 주문을 정하고, 못 보낸 것은 날마다 다시 본다
  if not p.send then return '{"paused":true,"rows":[]}';end if;
  perform pg_advisory_xact_lock(771001);
  today:=coalesce((d->>'today')::date,gp.settle_day(now()));friday:=today-((extract(dow from today)::int+2)%7);
  if not exists(select 1 from gp.settle_runs where payday=friday) then
   with a as (update gp.settle_orders z set released=friday where z.released is null and z.paid_at is not null and gp.settle_payday(gp.settle_day(z.paid_at))<=friday and gp.settle_hold(z,today) is null returning 1) insert into gp.settle_runs(payday,orders) select friday,count(*) from a;
  end if;
  for x in select z.* from gp.settle_sellers z where z.verified is not null and exists(select 1 from gp.settle_lines where seller=z.member) loop
   perform pg_advisory_xact_lock(hashtextextended(x.member::text,771));
   select * into m from gp.settle_money(x.member);n:=m.ready-m.kept;
   select * into b from gp.settle_payouts where seller=x.member and payday=friday for update;
   if n>0 and b.id is null then insert into gp.settle_payouts(seller,payday,amount,key,bank_name,tail,holder) values(x.member,friday,n,x.key,x.bank_name,x.tail,x.holder);
   elsif n>0 and b.state='failed' and b.attempt<8 then update gp.settle_payouts set amount=n,key=x.key,bank_name=x.bank_name,tail=x.tail,holder=x.holder,state='ready',attempt=attempt+1,grp=null,tran=null,code=null,msg=null,updated=now() where id=b.id;end if;
  end loop;
  return jsonb_build_object('payday',friday,'rows',coalesce((select jsonb_agg(to_jsonb(z)||jsonb_build_object('distinct',z.id||'-'||z.attempt) order by z.payday,z.created,z.id) from gp.settle_payouts z where z.state in('ready','waiting')),'[]'));
 elsif op='payoutSet' then
  if d->>'state' not in('waiting','asked','running','unknown','sent','failed','ready') then raise exception 'state';end if;
  update gp.settle_payouts z set state=d->>'state',grp=coalesce(d->>'grp',grp),tran=coalesce(d->>'tran',tran),code=left(d->>'code',20),msg=left(d->>'msg',120),
   attempt=attempt+case when d->'again'='true'::jsonb then 1 else 0 end,asked_at=case when d->>'state'='asked' then now() else asked_at end,ran_at=case when d->>'state'='running' then now() else ran_at end,sent_at=case when d->>'state'='sent' then coalesce((d->>'at')::timestamptz,now()) else sent_at end,updated=now()
  where id=(d->>'id')::uuid and state=any(case d->>'state' when 'waiting' then case when d->'refused'='true'::jsonb then array['ready','waiting','asked','running'] else array['ready','waiting'] end when 'asked' then array['ready','waiting'] when 'running' then array['asked'] when 'unknown' then array['running'] when 'ready' then array['ready','waiting','asked'] when 'failed' then array['ready','waiting','asked','running','unknown'] else array['running','unknown'] end) returning * into b;
  if b.id is null then return '{"ok":false}';end if;
  if b.state='failed' and d->'account'='true'::jsonb then update gp.settle_sellers set verified=null where member=b.seller and key=b.key;end if;
  return jsonb_build_object('ok',true,'seller',b.seller,'amount',b.amount);
 elsif op='payoutOpen' then
  return jsonb_build_object('rows',coalesce((select jsonb_agg(to_jsonb(z)||jsonb_build_object('distinct',z.id||'-'||z.attempt)) from gp.settle_payouts z where z.state in('asked','running','unknown')),'[]'));
 elsif op='payoutFind' then
  select * into b from gp.settle_payouts z where z.id||'-'||z.attempt=d->>'distinct';
  return coalesce(to_jsonb(b)||jsonb_build_object('distinct',b.id||'-'||b.attempt),'{}');

 elsif op='devices' then -- 알림 보낼 기기. 돈 이야기는 본인 기기에만 간다
  k:=(d->>'member')::uuid;
  return jsonb_build_object('handle',(select handle from gp.me_sites where owner=k order by updated desc limit 1),'devices',coalesce((select jsonb_agg(jsonb_build_object('id',id,'endpoint',endpoint,'p256dh',p256dh,'auth',auth)) from gp.me_devices where member=k),'[]'));
 end if;
 raise exception 'invalid';
end $function$;

-- ── 손님(접수증), 판매자, 총관리자가 부르는 일. 권한은 모두 여기서 확인한다
create function public.gp_settle(op text,sid text,d jsonb) returns jsonb language plpgsql security definer set search_path to '' as $function$
declare me gp.members; p gp.settle_policy; o gp.settle_orders; r gp.commerce_refunds; x gp.settle_sellers; l gp.me_letters; s gp.me_sites; m record; n bigint; today date:=gp.settle_day(now()); a date; z date; have bigint;
begin
 select * into p from gp.settle_policy;
 if op in('order','ask') then -- 접수증 주소를 가진 손님
  if coalesce(d->>'receipt','') !~ '^[a-f0-9]{64}$' then return '{"error":"주문 주소가 맞지 않아요."}';end if;
  select * into o from gp.settle_orders where receipt=extensions.digest(d->>'receipt','sha256');
  if op='order' then
   if o.paid_at is not null then return gp.settle_view(o)||jsonb_build_object('open',p.open,'seller',gp.settle_who(o.seller));end if;
   select * into l from gp.me_letters where receipt=extensions.digest(d->>'receipt','sha256');
   if not found or l.kind not in('goods','digital','vod','reservation') then return '{"error":"주문을 찾을 수 없어요. 접수하고 30일이 지났거나 주소가 잘못됐어요."}';end if;
   select * into s from gp.me_sites where site=l.site;select * into x from gp.settle_sellers where member=s.owner;
   return jsonb_build_object('handle',s.handle,'shop',coalesce(nullif(x.company,''),left(s.doc->>'name',40)),'label',l.label,'kind',l.kind,'qty',coalesce((l.payload->>'qty')::int,1),'amount',coalesce((l.payload->>'amount')::bigint,0),'use',nullif(l.payload->>'date',''),'state',l.status,
    'open',p.open and p.pg_bps is not null and x.verified is not null and l.status='new' and l.stripe_session is null and coalesce((l.payload->>'amount')::bigint,0)>=1000 and not gp.settle_linked(s.doc,l.block) and gp.settle_owed(s.owner)=0,'checking',(select t.oid from gp.settle_tries t where t.ref=o.id and t.state in('approving','unknown')),
    'last',(select jsonb_build_object('state',t.state,'msg',t.msg,'code',t.code) from gp.settle_tries t where t.ref=o.id order by t.created desc limit 1),'seller',gp.settle_who(s.owner));
  end if;
  -- 손님이 환불을 요청한다. 남은 금액 전부가 기본이고, 판매자가 확인한다
  if o.paid_at is null then return '{"error":"결제한 주문이 아니에요."}';end if;
  select coalesce(sum(amount),0) into n from gp.checkout_events where request_id=o.id;
  if n<=0 then return '{"error":"이미 모두 환불된 주문이에요."}';end if;
  if length(trim(coalesce(d->>'reason',''))) not between 2 and 200 then return '{"error":"환불을 요청하는 이유를 적어 주세요."}';end if;
  begin insert into gp.commerce_refunds(request_id,amount,reason) values(o.id,n,trim(d->>'reason'));exception when unique_violation then return '{"error":"이미 환불을 요청했어요. 판매자가 확인하고 있어요."}';end;
  return jsonb_build_object('ok',true,'letter',o.letter,'seller',o.seller);
 end if;

 select g.* into me from gp.sessions c join gp.members g on g.id=c.member where c.digest=extensions.digest(sid,'sha256') and c.expires>now() and g.active and sid ~ '^[0-9a-f]{64}$';
 if not found then return '{"login":true}';end if;

 if op='desk' then -- 판매자 정산 화면
  select * into x from gp.settle_sellers where member=me.id;select * into m from gp.settle_money(me.id);
  return jsonb_build_object('open',p.open,'account',case when x.member is not null then jsonb_build_object('bank',x.bank_name,'tail',x.tail,'holder',x.holder,'ok',x.verified is not null,'company',x.company,'biz',x.biz,'kind',x.kind,'boss',x.boss,'tel',x.tel,'addr',x.addr) end,'rate',jsonb_build_object('fee',p.fee,'pg',p.pg_bps),
   'ready',m.ready,'coming',m.coming,'kept',m.kept,'owed',gp.settle_owed(me.id),
   'next',coalesce((select jsonb_agg(q order by q.day) from (select greatest(gp.settle_payday(gp.settle_day(v.paid_at)),gp.settle_next(today)) as day,sum(c.net) as net,count(distinct v.id) as n from gp.settle_orders v join gp.settle_lines c on c.ord=v.id where v.seller=me.id and v.released is null and v.paid_at is not null and gp.settle_hold(v,today) is null group by 1 having sum(c.net)<>0) q),'[]'),
   'holds',coalesce((select jsonb_agg(jsonb_build_object('why',q.why,'n',q.n,'net',q.net)) from (select gp.settle_hold(v,today) why,count(distinct v.id) n,sum(c.net) net from gp.settle_orders v join gp.settle_lines c on c.ord=v.id where v.seller=me.id and v.released is null and v.paid_at is not null and gp.settle_hold(v,today) is not null group by 1 having sum(c.net)<>0) q),'[]'),
   'payouts',coalesce((select jsonb_agg(q) from (select payday,amount,state,sent_at,bank_name,tail,msg from gp.settle_payouts where seller=me.id order by payday desc limit 30) q),'[]'),
   'months',coalesce((select jsonb_agg(q) from (select to_char(created at time zone 'Asia/Seoul','YYYY-MM') as month,sum(gross) filter(where kind='sale') as sale,-coalesce(sum(gross) filter(where kind='refund'),0) as refund,sum(fee+vat) as fee,sum(pg) as pg,sum(net) filter(where kind in('sale','refund')) as net,count(*) filter(where kind='sale') as n from gp.settle_lines where seller=me.id and kind in('sale','refund') group by 1 order by 1 desc limit 24) q),'[]'),
   'orders',coalesce((select jsonb_agg(gp.settle_view(q)||jsonb_build_object('payday',greatest(gp.settle_payday(gp.settle_day(q.paid_at)),gp.settle_next(today)),'released',q.released,'hold',case when q.released is null then gp.settle_hold(q,today) end,'needs',(select jsonb_object_agg(r2.id,gp.settle_need(r2.id)) from gp.commerce_refunds r2 where r2.request_id=q.id and r2.state in('requested','approved'))) order by q.paid_at desc) from (select * from gp.settle_orders where seller=me.id and paid_at is not null order by paid_at desc limit 100) q),'[]'));
 elsif op='accountTry' then -- 남의 계좌를 캐는 데 쓰지 못하게 하루 다섯 번까지
  delete from gp.limits where expires<now();
  insert into gp.limits values('settle-account:'||me.id,1,now()+interval '1 day') on conflict(bucket) do update set n=gp.limits.n+1 returning gp.limits.n into n;
  if n>5 then return '{"error":"계좌 확인은 하루 다섯 번까지 할 수 있어요. 내일 다시 해 주세요."}';end if;
  if not p.open then return '{"error":"카드 판매는 아직 준비 중이에요."}';end if;
  return jsonb_build_object('ok',true,'member',me.id);
 elsif op='account' then -- 계좌 확인이 끝난 뒤 서버가 부른다. 계좌번호와 생년월일은 넘어오지 않는다
  if d->'trust' is distinct from 'true'::jsonb then return '{"error":"잘못된 요청이에요."}';end if;
  if exists(select 1 from gp.settle_payouts where seller=me.id and state in('asked','running','unknown')) then return '{"error":"입금을 보내는 중이라 지금은 계좌를 바꿀 수 없어요. 내일 다시 해 주세요."}';end if;
  insert into gp.settle_sellers(member,kind,bank,bank_name,tail,holder,key,verified,biz,company,boss,tel,addr,agreed) values(me.id,d->>'kind',d->>'bank',left(d->>'bankName',30),d->>'tail',left(d->>'holder',40),d->>'key',now(),nullif(d->>'biz',''),left(coalesce(d->>'company',''),40),left(coalesce(d->>'boss',''),30),left(coalesce(d->>'tel',''),20),left(coalesce(d->>'addr',''),120),now())
  on conflict(member) do update set kind=excluded.kind,bank=excluded.bank,bank_name=excluded.bank_name,tail=excluded.tail,holder=excluded.holder,key=excluded.key,verified=now(),biz=excluded.biz,company=excluded.company,boss=excluded.boss,tel=excluded.tel,addr=excluded.addr,agreed=now();
  update gp.settle_payouts set key=d->>'key',bank_name=left(d->>'bankName',30),tail=d->>'tail',holder=left(d->>'holder',40),updated=now() where seller=me.id and state in('ready','waiting');
  insert into gp.settle_log(actor,act,ref) values(me.id,'account',d->>'tail');
  return '{"ok":true}';
 elsif op='refund' then -- 판매자가 환불한다. 손님 요청이 있으면 그 요청을 받아들인다
  select * into o from gp.settle_orders where id=(d->>'order')::uuid and seller=me.id and paid_at is not null for update;
  if not found then return '{"error":"주문을 찾을 수 없어요."}';end if;
  select coalesce(sum(amount),0) into have from gp.checkout_events where request_id=o.id;n:=(d->>'amount')::bigint;
  if n is null or n<1 or n>have then return jsonb_build_object('error','환불할 수 있는 금액은 '||to_char(have,'FM999,999,999,999')||'원까지예요.');end if;
  select * into r from gp.commerce_refunds where request_id=o.id and state in('requested','approved') for update;
  if r.state='approved' then return jsonb_build_object('id',r.id,'need',gp.settle_need(r.id));end if;
  if r.id is not null then update gp.commerce_refunds set state='approved',amount=n where id=r.id returning * into r;
  else insert into gp.commerce_refunds(request_id,amount,state,reason) values(o.id,n,'approved',left(coalesce(nullif(trim(d->>'reason'),''),'판매자 환불'),200)) returning * into r;end if;
  return jsonb_build_object('id',r.id,'need',gp.settle_need(r.id));
 elsif op='ship' then -- 발송 표시. 접수함에서 하는 것과 같고, 30일이 지나 접수가 지워진 주문도 여기서 할 수 있다
  if length(coalesce(d->>'carrier',''))>32 or coalesce(d->>'tracking','') !~ '^[0-9A-Za-z-]{0,40}$' or (coalesce(d->>'carrier','')='')<>(coalesce(d->>'tracking','')='') then return '{"error":"택배사와 송장번호를 확인해 주세요."}';end if;
  update gp.settle_orders set shipped=now(),ship=jsonb_build_object('carrier',coalesce(d->>'carrier',''),'tracking',coalesce(d->>'tracking','')) where id=(d->>'order')::uuid and seller=me.id and kind='goods' and paid_at is not null and shipped is null returning * into o;
  if not found then return '{"error":"발송할 주문을 찾을 수 없어요."}';end if;
  update gp.me_letters set payload=jsonb_set(payload,'{shipping}',jsonb_build_object('state',case when d->>'tracking'<>'' then 'sent' else 'pickup' end,'carrier',coalesce(d->>'carrier',''),'tracking',coalesce(d->>'tracking',''),'rev',coalesce((payload#>>'{shipping,rev}')::int,0)+1,'updated',now())) where id=o.letter and status in('active','done');
  return '{"ok":true}';
 elsif op='deny' then
  update gp.commerce_refunds r1 set state='rejected' from gp.settle_orders v where r1.id=(d->>'id')::uuid and r1.state='requested' and v.id=r1.request_id and v.seller=me.id;
  return case when found then '{"ok":true}'::jsonb else '{"error":"처리할 요청이 없어요."}'::jsonb end;
 elsif op='topup' then -- 부족한 환불금을 카드로 채운다
  n:=gp.settle_owed(me.id);
  if n<=0 then return '{"error":"지금 낼 돈이 없어요."}';end if;
  n:=greatest(n,100);
  if (select count(*) from gp.settle_tries where seller=me.id and kind='topup' and created>now()-interval '1 day')>=20 then return '{"error":"시도 횟수가 많아요. 내일 다시 해 주세요."}';end if;
  if exists(select 1 from gp.settle_tries where seller=me.id and kind='topup' and state in('approving','unknown')) then return '{"error":"앞서 낸 돈을 확인하고 있어요. 잠시 후 다시 봐 주세요."}';end if;
  insert into gp.settle_tries(oid,kind,ref,seller,amount,goods) values(d->>'oid','topup',gen_random_uuid(),me.id,n,'구조픽 ME 환불 부족금');
  return (select to_jsonb(t) from gp.settle_tries t where t.oid=d->>'oid');
 end if;

 if not me.owner then return '{"error":"총관리자로 로그인해 주세요."}';end if;
 if op='boss' then
  return jsonb_build_object('policy',to_jsonb(p),'today',today,'sellers',jsonb_build_object('all',(select count(*) from gp.settle_sellers),'ok',(select count(*) from gp.settle_sellers where verified is not null)),
   'sum',(select jsonb_build_object('sale',coalesce(sum(gross) filter(where kind='sale'),0),'refund',-coalesce(sum(gross) filter(where kind='refund'),0),'fee',coalesce(sum(fee),0),'vat',coalesce(sum(vat),0),'pg',coalesce(sum(pg),0),'net',coalesce(sum(net) filter(where kind in('sale','refund')),0),'topup',coalesce(sum(net) filter(where kind in('topup','fix')),0)) from gp.settle_lines),
   'sent',(select coalesce(sum(amount),0) from gp.settle_payouts where state='sent'),
   'due',coalesce((select jsonb_agg(q order by q.day) from (select greatest(gp.settle_payday(gp.settle_day(v.paid_at)),gp.settle_next(today)) as day,sum(c.net) net,count(distinct v.seller) sellers from gp.settle_orders v join gp.settle_lines c on c.ord=v.id where v.released is null and v.paid_at is not null and gp.settle_hold(v,today) is null group by 1 having sum(c.net)<>0) q),'[]'),
   'payouts',coalesce((select jsonb_agg(q) from (select y.id,y.payday,y.amount,y.state,y.sent_at,y.bank_name,y.tail,y.holder,y.msg,y.code,g.name,g.email from gp.settle_payouts y join gp.members g on g.id=y.seller order by (y.state in('unknown','failed','waiting')) desc,y.payday desc,y.created desc limit 100) q),'[]'),
   'owed',coalesce((select jsonb_agg(q) from (select g.id,g.name,g.email,g.phone,gp.settle_owed(g.id) as won from gp.members g where g.id in(select seller from gp.settle_lines)) q where q.won>0),'[]'),
   'refunds',coalesce((select jsonb_agg(q) from (select r2.id,r2.amount,r2.state,r2.reason,r2.created,v.label,v.shop,v.handle,gp.settle_need(r2.id) as need from gp.commerce_refunds r2 join gp.settle_orders v on v.id=r2.request_id where r2.state in('requested','approved') order by r2.created limit 100) q),'[]'),
   'stuck',(select count(*) from gp.settle_tries where state='unknown' or (state='paid' and msg like '적지 못함%')));
 elsif op='set' then
  if d?'pg' and ((d->>'pg')::int not between 0 and 1000) then return '{"error":"카드 수수료를 확인해 주세요."}';end if;
  if d->'open'='true'::jsonb and coalesce((d->>'pg')::int,p.pg_bps) is null then return '{"error":"페이플 계약서의 카드 수수료를 먼저 넣어 주세요."}';end if;
  update gp.settle_policy set pg_bps=coalesce((d->>'pg')::int,pg_bps),open=coalesce((d->>'open')::boolean,open),send=coalesce((d->>'send')::boolean,send),fee=coalesce((d->>'fee')::boolean,fee),updated=now();
  insert into gp.settle_log(actor,act,note) values(me.id,'policy',d::text);return '{"ok":true}';
 elsif op='force' then -- 판매자가 돈을 넣지 않을 때 구조픽이 먼저 환불한다. 그만큼 판매자가 갚을 돈으로 남는다
  if not exists(select 1 from gp.commerce_refunds r2 join gp.settle_orders v on v.id=r2.request_id where r2.id=(d->>'id')::uuid and r2.state in('requested','approved')) then return '{"error":"처리할 환불이 없어요."}';end if;
  update gp.commerce_refunds set state='approved' where id=(d->>'id')::uuid;
  insert into gp.settle_log(actor,act,ref,note) values(me.id,'force',d->>'id','need '||gp.settle_need((d->>'id')::uuid));return '{"ok":true}';
 elsif op='got' then -- 판매자가 계좌로 갚은 돈을 적는다
  n:=(d->>'amount')::bigint;
  if n is null or n not between 1 and gp.settle_owed((d->>'member')::uuid) then return '{"error":"갚을 금액을 확인해 주세요."}';end if;
  insert into gp.settle_lines(seller,kind,net,note,ref) values((d->>'member')::uuid,'topup',n,'계좌 입금 확인','bank:'||(d->>'key')) on conflict(ref) do nothing;
  insert into gp.settle_log(actor,act,ref,note) values(me.id,'got',d->>'member',n::text);return '{"ok":true}';
 elsif op='again' then -- 결과를 모르는 입금을 페이플에서 확인한 뒤 정리한다
  update gp.settle_payouts set state=case d->>'as' when 'sent' then 'sent' else 'failed' end,sent_at=case d->>'as' when 'sent' then now() end,msg='총관리자 확인',updated=now() where id=(d->>'id')::uuid and state='unknown';
  if not found then return '{"error":"확인할 입금이 없어요."}';end if;
  insert into gp.settle_log(actor,act,ref,note) values(me.id,'again',d->>'id',d->>'as');return '{"ok":true}';
 elsif op='sheet' then -- 세무사에게 줄 자료. 달마다 판매자별 합계
  a:=(d->>'from')::date;z:=(d->>'to')::date;
  if a is null or z is null or z<=a or z>a+400 then return '{"error":"기간을 확인해 주세요."}';end if;
  return jsonb_build_object('rows',coalesce((select jsonb_agg(q) from (select to_char(c.created at time zone 'Asia/Seoul','YYYY-MM') as month,v.biz,coalesce(nullif(v.company,''),g.shop) as company,coalesce(v.holder,g.name) as name,g.email,g.phone,count(*) filter(where c.kind='sale') as n,coalesce(sum(c.gross) filter(where c.kind='sale'),0) as sale,-coalesce(sum(c.gross) filter(where c.kind='refund'),0) as refund,sum(c.gross) as total,sum(c.fee) as fee,sum(c.vat) as vat,sum(c.pg) as pg,sum(c.net) as net
   from gp.settle_lines c join gp.members g on g.id=c.seller left join gp.settle_sellers v on v.member=c.seller where c.kind in('sale','refund') and c.created>=a::timestamp at time zone 'Asia/Seoul' and c.created<z::timestamp at time zone 'Asia/Seoul' group by 1,2,3,4,5,6 order by 1,4) q),'[]'));
 end if;
 return '{"error":"잘못된 요청이에요."}';
end $function$;

do $x$ declare f regprocedure;begin
 for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace where (n.nspname='gp' and p.proname like 'settle\_%') or (n.nspname='public' and p.proname in('gp_settle','gp_settle_work')) loop
  execute 'revoke all on function '||f||' from public,anon,authenticated,service_role';
 end loop;
end $x$;
grant execute on function public.gp_settle(text,text,jsonb),public.gp_settle_work(text,jsonb) to service_role;
commit;

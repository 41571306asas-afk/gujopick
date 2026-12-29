-- Apply atomically. Abort on concurrent RPC changes.
do $$begin if md5((select pg_get_functiondef(oid) from pg_proc where pronamespace='public'::regnamespace and proname='gp_me')) is distinct from '35059aed895324b2c85b8df041ee7fe6' then raise exception 'gp_me changed';end if;end$$;
do $$begin if md5((select pg_get_functiondef(oid) from pg_proc where pronamespace='public'::regnamespace and proname='gp_me_tools')) is distinct from '673b031fc8499fc4c2fbcc6ce307e9bb' then raise exception 'gp_me_tools changed';end if;end$$;
do $$begin if md5((select pg_get_functiondef(oid) from pg_proc where pronamespace='public'::regnamespace and proname='gp_me_premium')) is distinct from '293eaa18b80c21f824dff0921af76433' then raise exception 'gp_me_premium changed';end if;end$$;
do $$begin if md5((select pg_get_functiondef(oid) from pg_proc where pronamespace='public'::regnamespace and proname='gp_me_revenue')) is distinct from '7c34239d67475bfde38307863ef30932' then raise exception 'gp_me_revenue changed';end if;end$$;
do $$begin if md5((select pg_get_functiondef(oid) from pg_proc where pronamespace='public'::regnamespace and proname='gp_me_metrics')) is distinct from 'd1cbbb80c7a29cb2efe1f48dbd0fedbe' then raise exception 'gp_me_metrics changed';end if;end$$;

alter table gp.me_premium add column tier text not null default 'premium' check(tier in ('plus','premium'));
alter table gp.me_tools add column original_domain text;
update gp.me_tools set original_domain=domain where linked;
create table gp.me_mail_usage(owner uuid references gp.members on delete cascade, month_key date, qty int not null check(qty>=0),primary key(owner,month_key));
alter table gp.me_mail_usage enable row level security;
revoke all on gp.me_mail_usage from public,anon,authenticated;
create function gp.pick_level(u uuid) returns int language sql stable set search_path='' as $$
 select greatest(coalesce((select case tier when 'premium' then 2 else 1 end from gp.me_premium where owner=u and until>now()),0),
 case when exists(select from gp.me_billing where owner=u and not ended and until_at>extract(epoch from now())) then 2 else 0 end)
$$;
create function gp.pick_site(k uuid) returns int language sql stable set search_path='' as $$
 select coalesce((select gp.pick_level(owner) from gp.me_sites where site=k),0)
$$;
create function gp.pick_doc(j jsonb,l int) returns text language plpgsql immutable set search_path='' as $$
declare n int; p int; sub int;
begin
 select count(*),count(*) filter(where z->>'kind' in ('goods','digital','vod','globalShop')),count(distinct nullif(z->>'page','')) into n,p,sub from jsonb_array_elements(j->'blocks') z;
 if n>(case when l=0 then 30 else 60 end) then return '페이지당 블록 한도를 넘었어요. 무료 30개 · 유료 60개';end if;
 if sub>(case l when 0 then 2 when 1 then 10 else 2147483647 end) then return '서브페이지 한도를 넘었어요. 무료 2개 · 플러스 10개 · 프리미엄 무제한';end if;
 if p>(case when l=2 then 50 else 30 end) then return '페이지당 상품 한도를 넘었어요. 무료·플러스 30개 · 프리미엄 50개';end if;
 if l=0 and exists(select from jsonb_array_elements(j->'blocks') z where z->>'kind' in ('membership','globalShop','sponsor') or z#>>'{data,promo}' is not null) then return '멤버십·해외 상품·스폰서·쿠폰은 플러스부터 사용할 수 있어요.';end if;
 return null;
end$$;
revoke execute on function gp.pick_level(uuid),gp.pick_site(uuid),gp.pick_doc(jsonb,int) from public,anon,authenticated;
CREATE OR REPLACE FUNCTION public.gp_me(op text, sid text, h text, d jsonb, v bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare lvl int; msg text; item_tags jsonb; actor uuid; rowdata gp.me_sites; ver bigint; sid2 uuid; who uuid; rights text; sites jsonb; item jsonb; marker bytea; entry gp.me_letters; cap integer; usedqty integer; slot text; daykey text;
begin
 if op='check' then return jsonb_build_object('available',not exists(select 1 from gp.me_sites where handle=h));end if;
 if op in ('read','form','submit','board','capacity') then
  select a.* into rowdata from gp.me_sites a join gp.members m on m.id=a.owner and m.active where a.handle=h and a.visible;
  if rowdata.site is null then return '{"missing":true}';end if;
  lvl:=gp.pick_level(rowdata.owner);
  if lvl<2 and (lvl=0 or coalesce(rowdata.doc#>>'{style,look,act}','') not in ('lock','type','develop','globe')) then
    rowdata.doc:=rowdata.doc#-'{style,look,act}'#-'{style,look,set}';
  end if;
  if lvl<2 then rowdata.doc:=rowdata.doc#-'{style,badge}'; end if;
  if lvl=0 then
    rowdata.doc:=rowdata.doc#-'{style,hideBadge}'#-'{config,ga}'#-'{config,meta}'#-'{config,tt}'#-'{config,summary}'#-'{config,title}';
    if rowdata.doc#>>'{style,look,scene}' not in ('star','aurora','firefly') then rowdata.doc:=rowdata.doc#-'{style,look,scene}';end if;
    if rowdata.doc#>'{style,artwork,stickers}' is not null then rowdata.doc:=jsonb_set(rowdata.doc,'{style,artwork,stickers}',coalesce((select jsonb_agg(z) from jsonb_array_elements(rowdata.doc#>'{style,artwork,stickers}') z where z->>'glyph' in ('💛','💜','⚡','🌼')),'[]'));end if;
    if rowdata.doc?'blocks' then rowdata.doc:=jsonb_set(rowdata.doc,'{blocks}',coalesce((select jsonb_agg(z#-'{data,promo}'#-'{data,discount}') from jsonb_array_elements(rowdata.doc->'blocks') z where z->>'kind' not in ('membership','globalShop','sponsor')),'[]'));end if;
  end if;
  if op='read' then return jsonb_build_object('doc',rowdata.doc||jsonb_build_object('cartEnabled',exists(select 1 from gp.freight f where f.seller=rowdata.owner and f.channel='me' and f.source=rowdata.handle),'verifiedDomain',(select domain from gp.me_tools where site=rowdata.site and linked and (lvl=2 or domain=original_domain))),'handle',rowdata.handle);end if;
  select b into item from jsonb_array_elements(rowdata.doc->'blocks') b where b->>'id'=d->>'block' and b->>'hidden'='false' and coalesce((b->>'from')::bigint,0)<=extract(epoch from now())*1000 and coalesce((b->>'until')::bigint,9999999999999)>extract(epoch from now())*1000;
  if item is null then return '{"error":"현재 접수 중인 항목이 아니에요."}'; end if;
  if op='capacity' then
   if item->>'kind' in ('goods','digital') and item#>>'{data,stock}' is not null then
    return jsonb_build_object('used',coalesce((select used from gp.me_stock_used where site=rowdata.site and block=d->>'block'),0));
   end if;
   if item->>'kind'='reservation' and item#>>'{data,capacity}' is not null then
    return jsonb_build_object('booked',coalesce((select jsonb_object_agg(s,n) from (select payload->>'choice' s,sum(coalesce((payload->>'qty')::int,1)) n from gp.me_letters where site=rowdata.site and block=d->>'block' and kind='reservation' and status<>'cancelled' and payload->>'date'=d->>'date' group by 1) a),'{}'));
   end if;
   return '{"error":"잘못된 항목이에요."}';
  end if;
  if op='form' then return jsonb_build_object('b',item,'rev',rowdata.rev);end if;
  if op='board' and item->>'kind'='guest' then
    return jsonb_build_object('rows',coalesce((select jsonb_agg(t) from (select payload->>'name' as name,payload->>'message' as message,created from gp.me_letters where site=rowdata.site and block=d->>'block' and kind='guest' and status='done' and created>now()-interval '30 days' order by created desc limit 30)t),'[]'));
  end if;
  if op<>'submit' or d->>'visitor' !~ '^[a-f0-9]{32}$' or item->>'kind' not in ('guest','inquiry','application','subscribe','reservation','poll','digital','goods','tip','vod') then return '{"error":"접수할 수 없어요."}'; end if;
  perform pg_advisory_xact_lock(hashtextextended(rowdata.site::text,558));
  perform 1 from gp.me_sites where site=rowdata.site and rev=v and visible for share;
  if not found then return '{"error":"구성이 바뀌었어요. 새로고침해 주세요."}';end if;
  marker:=extensions.digest(rowdata.site::text||(d->>'visitor'),'sha256');
  if (select count(*) from gp.me_letters where site=rowdata.site and created>now()-interval '10 minutes' and visitor=marker)>=12 or (select count(*) from gp.me_letters where site=rowdata.site and created>now()-interval '1 minute')>=100 then return '{"error":"잠시 후 다시 시도해 주세요."}';end if;
  if item->>'kind'='reservation' then
   daykey:=d#>>'{payload,date}';slot:=d#>>'{payload,choice}';
   cap:=(item#>>'{data,capacity}')::int;
   if cap is not null then
    if daykey::date not between (now() at time zone 'Asia/Seoul')::date and (now() at time zone 'Asia/Seoul')::date+28
      or not ((case when (item#>'{data,dates}') ? daykey then item#>'{data,dates}'->daykey else item#>'{data,options}' end) ? slot)
      or (daykey||' '||slot)::timestamp <= now() at time zone 'Asia/Seoul' then return '{"error":"예약할 수 없는 시간이에요."}';end if;
   end if;
   if exists(select 1 from gp.me_letters where site=rowdata.site and block=d->>'block' and kind='reservation' and status<>'cancelled' and payload->>'date'=daykey and payload->>'choice'=slot and lower(regexp_replace(payload->>'contact','[ -]','','g'))=lower(regexp_replace(d#>>'{payload,contact}','[ -]','','g'))) then return '{"error":"이미 같은 시간에 예약을 요청했어요."}';end if;
   usedqty:=coalesce((d#>>'{payload,qty}')::int,1);
   if usedqty not between 1 and 99 or (usedqty>1 and (cap is null or item#>>'{data,group}' is distinct from 'true')) then return '{"error":"예약 인원을 확인해 주세요."}';end if;
   if cap is not null and (select coalesce(sum(coalesce((payload->>'qty')::int,1)),0) from gp.me_letters where site=rowdata.site and block=d->>'block' and kind='reservation' and status<>'cancelled' and payload->>'date'=daykey and payload->>'choice'=slot)>cap-usedqty then return '{"error":"해당 시간 예약이 마감됐어요."}';end if;
  elsif item->>'kind' in ('goods','digital') and item#>>'{data,stock}' is not null then
   cap:=(item#>>'{data,stock}')::int;
   usedqty:=(d#>>'{payload,qty}')::int;
   if usedqty>cap-coalesce((select used from gp.me_stock_used where site=rowdata.site and block=d->>'block'),0) then return '{"error":"남은 재고가 부족해요."}';end if;
   insert into gp.me_stock_used(site,block,used) values(rowdata.site,d->>'block',usedqty)
   on conflict(site,block) do update set used=gp.me_stock_used.used+excluded.used;
   d:=jsonb_set(d,'{payload,counted}','true'::jsonb);
  end if;
  if coalesce(d#>>'{payload,contact}','')<>'' then
   select l.payload->'tags' into item_tags from gp.me_letters l where l.site=rowdata.site and l.created>now()-interval '30 days' and lower(l.payload->>'contact')=lower(d#>>'{payload,contact}') order by l.created desc limit 1;
   if item_tags is not null then d:=jsonb_set(d,'{payload,tags}',item_tags);end if;
  end if;
  insert into gp.me_letters(site,block,kind,label,payload,visitor,receipt) values(rowdata.site,item->>'id',item->>'kind',item->>'label',d->'payload',marker,extensions.digest(d->>'receipt','sha256')) returning * into entry;
  if entry.kind in ('digital','vod','goods') and entry.payload->>'amount' not in ('0','') then
   update gp.me_letters l set payment_ref=gen_random_uuid(),charge_config=t.sales->entry.block,charge_hook=t.stripe_hook
   from gp.me_tools t where l.id=entry.id and t.site=l.site and t.stripe_cipher is not null and not (item->'data'?'promo') and (entry.payload->>'qty')::int=1 and t.sales->entry.block->>'url'=item#>>'{data,url}' and t.sales->entry.block->>'price'=item#>>'{data,price}' and t.sales->entry.block->>'kind'=entry.kind and t.sales->entry.block->>'label'=entry.label returning l.payment_ref into sid2;
  end if;
  return jsonb_build_object('ok',true,'ref',sid2,'noticeId',entry.id);
 end if;
 select m.id into actor from gp.sessions s join gp.members m on s.member=m.id where s.digest=extensions.digest(sid,'sha256') and s.expires>now() and m.active and sid ~ '^[0-9a-f]{64}$';
 if actor is null then return '{"login":true}'; end if;
 if op='save' and v=0 then
   lvl:=gp.pick_level(actor); msg:=gp.pick_doc(d,lvl);if msg is not null then return jsonb_build_object('error',msg);end if;
   perform pg_advisory_xact_lock(hashtextextended(actor::text,556));
   if (select count(*) from gp.me_sites where owner=actor) >=(array[2,3,8])[lvl+1] then return '{"error":"페이지 한도에 도달했어요. 무료 2개 · 플러스 3개 · 프리미엄 8개"}';end if;
   insert into gp.me_sites(owner,handle,doc) values(actor,h,d) returning rev into ver;
   return jsonb_build_object('rev',ver);
 end if;
 select a.site,coalesce(t.level,'owner') into sid2,rights from gp.me_sites a
 left join gp.me_team t on t.site=a.site and t.member=actor
 where (a.owner=actor or t.member=actor and gp.pick_level(a.owner)=2) and (a.handle=h or (h='' and a.owner=actor)) order by a.updated desc limit 1;
 if op='mine' then
 select coalesce(jsonb_agg(jsonb_build_object('handle',a.handle,'visible',a.visible,'role',coalesce(t.level,'owner')) order by a.updated desc),'[]') into sites from gp.me_sites a left join gp.me_team t on t.site=a.site and t.member=actor where a.owner=actor or t.member=actor and gp.pick_level(a.owner)=2;
 select * into rowdata from gp.me_sites where site=sid2;
 return jsonb_build_object('doc',case when rights<>'analyst' then rowdata.doc end,'sites',sites,'role',rights,'handle',rowdata.handle,'visible',rowdata.visible,'rev',coalesce(rowdata.rev,0));
 end if;
 if sid2 is null then return '{"error":"접근 권한을 확인해 주세요."}';end if;
 lvl:=gp.pick_site(sid2);
 if op='save' then msg:=gp.pick_doc(d,lvl);if msg is not null then return jsonb_build_object('error',msg);end if;end if;
 if op='save' and rights in ('owner','editor') then
 if rights='editor' then
 select * into rowdata from gp.me_sites where site=sid2 and handle=h and rev=v for update;
 if not found then return '{"error":"다른 창에서 변경됐어요. 새로고침해 주세요."}';end if;
 if not exists(select 1 from gp.me_team where site=sid2 and member=actor and level='editor' for share) then return '{"error":"편집 권한을 확인해 주세요."}';end if;
 d:=(d-'config')||case when rowdata.doc?'config' then jsonb_build_object('config',rowdata.doc->'config') else '{}'::jsonb end;
 if exists(select 1 from jsonb_array_elements(d->'blocks') b
 where b->>'kind' in ('digital','goods','tip','vod','membership','sponsor','globalShop') and b#>>'{data,url}' is not null and not exists (
 select 1 from jsonb_array_elements(rowdata.doc->'blocks') old_b
 where old_b->>'id'=b->>'id' and old_b->>'kind'=b->>'kind' and old_b#>>'{data,url}'=b#>>'{data,url}'))
 then return '{"error":"상품의 결제 링크는 소유자만 설정할 수 있어요."}';end if;
 end if;
 update gp.me_sites set doc=d,visible=case when rights='owner' then true else visible end,updated=now(),rev=rev+1 where site=sid2 and handle=h and rev=v returning rev into ver;
 elsif rights<>'owner' then return '{"error":"소유자만 이용할 수 있어요."}';
 elsif op='hide' then
 update gp.me_sites set visible=false,updated=now(),rev=rev+1 where site=sid2 and rev=v returning rev into ver;
 elsif op='remove' then
 delete from gp.me_sites where site=sid2 and rev=v returning 0 into ver;
 elsif op='history' then
 return jsonb_build_object('rows',coalesce((select jsonb_agg(jsonb_build_object('rev',rev,'saved',saved,'name',doc->>'name') order by rev desc) from (select * from gp.me_revisions where site=sid2 order by rev desc limit case when lvl=0 then 3 else 10 end) histories),'[]'));
 elsif op='version' then
 return jsonb_build_object('doc',(select doc from (select * from gp.me_revisions where site=sid2 order by rev desc limit case when lvl=0 then 3 else 10 end) histories where rev=v));
 elsif op='fulfill' then
 select * into entry from gp.me_letters where site=sid2 and id=(d->>'id')::uuid and kind='goods' and created>now()-interval '30 days' for update;
 if not found or entry.status not in ('active','done') or coalesce(entry.payload#>>'{shipping,rev}','0') is distinct from d->>'rev' then return '{"error":"결제 확인 후 새로고침하고 다시 시도하세요."}';end if;
 if coalesce(d->>'state','') not in ('ready','sent','delivered','pickup','returned') or length(coalesce(d->>'carrier',''))>32 or coalesce(d->>'tracking','') !~ '^[0-9A-Za-z-]{0,40}$' or (d->>'state'='sent' and (coalesce(d->>'carrier','')='' or coalesce(d->>'tracking','')='')) then return '{"error":"배송 정보를 확인하세요."}';end if;
 item:=jsonb_build_object('state',d->>'state','carrier',d->>'carrier','tracking',d->>'tracking','rev',(d->>'rev')::int+1,'updated',now());
 update gp.me_letters set payload=jsonb_set(payload,'{shipping}',item) where id=entry.id and site=sid2;
 return jsonb_build_object('shipping',item);
 elsif op='inbox' then
 return jsonb_build_object('rows',coalesce((select jsonb_agg(q.x) from (select payload||jsonb_build_object('id',id,'block',block,'kind',kind,'label',label,'created',created,'status',status,'settled',stripe_session is not null,'notified',notify_result) x from gp.me_letters where site=sid2 and created>now()-interval '30 days' order by created desc limit 500)q),'[]'));
 elsif op='stage' then
 perform pg_advisory_xact_lock(hashtextextended(sid2::text,558));
 select * into entry from gp.me_letters where site=sid2 and id=(d->>'id')::uuid for update;
 if entry.stripe_session is not null and d->>'status'='new' then return '{"error":"결제 확인 건은 신규 상태로 되돌릴 수 없어요."}';end if;
 if entry.kind='subscribe' and entry.status='cancelled' and d->>'status' not in ('cancelled','delete') then return '{"error":"재구독은 고객이 직접 신청해야 해요."}';end if;
 if entry.kind in ('digital','vod') and d->>'status' in ('cancelled','new') then delete from gp.me_access where letter=entry.id;end if;
 if entry.kind in ('goods','digital','reservation') then
  if entry.status='cancelled' and d->>'status' not in ('delete','cancelled') then return '{"error":"취소된 건은 새로 접수해 주세요."}';end if;
  if entry.status<>'cancelled' and d->>'status'='delete' and (entry.kind='reservation' or entry.payload->>'counted'='true') then return '{"error":"수량을 복원하려면 먼저 취소해 주세요. 완료 건은 보관 기한 후 자동 정리돼요."}';end if;
  if entry.kind in ('goods','digital') and entry.payload->>'counted'='true' and entry.status<>'cancelled' and d->>'status'='cancelled' then
   update gp.me_stock_used set used=used-(entry.payload->>'qty')::int where site=sid2 and block=entry.block;
  end if;
 end if;
 if d->>'status'='delete' then delete from gp.me_letters where site=sid2 and id=(d->>'id')::uuid;
 else update gp.me_letters set status=d->>'status' where site=sid2 and id=(d->>'id')::uuid;end if;
 if not found then return '{"error":"접수 내역을 찾을 수 없어요."}';end if;
 return '{"ok":true}';
 elsif op='team' then
 if d->>'mode'='give' then
 select a.owner into who from gp.me_sites a where a.handle=d->>'handle' and a.visible;
 if who is null or who=actor then return '{"error":"다른 회원의 공개 주소를 확인해 주세요."}';end if;
 if lvl<>2 then return '{"error":"팀원 초대는 프리미엄에서 사용할 수 있어요."}';end if;
 perform pg_advisory_xact_lock(hashtextextended(actor::text,557));
 if (select count(distinct t.member) from gp.me_team t join gp.me_sites s using(site) where s.owner=actor and t.member<>who)>=10 then return '{"error":"소유자 외 팀원은 계정당 최대 10명이에요."}';end if;
 insert into gp.me_team(site,member,level) values(sid2,who,d->>'level') on conflict(site,member) do update set level=excluded.level;
 elsif d->>'mode'='drop' then
 delete from gp.me_team where site=sid2 and member=(d->>'member')::uuid;
 end if;
 return jsonb_build_object('rows',coalesce((select jsonb_agg(jsonb_build_object('member',t.member,'level',t.level,'handle',(select handle from gp.me_sites a where a.owner=t.member and a.visible order by updated limit 1))) from gp.me_team t where t.site=sid2),'[]'));
 end if;
 if ver is null then return '{"error":"다른 창에서 변경됐어요. 새로고침해 주세요."}';end if;
 return jsonb_build_object('rev',ver);
exception when unique_violation then return case when op='submit' then '{"error":"이미 참여한 항목이에요."}'::jsonb else '{"error":"이미 등록된 주소예요."}'::jsonb end;
end$function$;
CREATE OR REPLACE FUNCTION public.gp_me_tools(op text, sid text, h text, d jsonb, v bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare lvl int; due_month date; quota int; ch gp.me_channels; sel text:=nullif(d->>'channel',''); account_id uuid; hit jsonb; k uuid; x gp.me_tools; a gp.me_letters; chosen uuid[]; ans jsonb; 
begin
 if op='fxPaid' then
  select t.site,j.value into k,hit from gp.me_tools t join gp.me_sites s using(site) join gp.members m on s.owner=m.id cross join lateral jsonb_each(t.sales) j cross join lateral jsonb_array_elements(s.doc->'blocks') b
  where m.active and s.visible and t.stripe_hook=(d->>'hook')::uuid and t.stripe_cipher=d->>'cipher' and j.value->>'kind'='globalShop' and j.value->>'link'=d->>'link'
  and j.key=b->>'id' and b->>'kind'='globalShop' and j.value->>'url'=b#>>'{data,url}' and j.value->>'amount'=b#>>'{data,amount}' and j.value->>'ccy'=lower(b#>>'{data,currency}') and j.value->>'ccy'=d->>'ccy' for share of t;
  if k is null or (hit->>'amount')::numeric*(case when d->>'ccy'='usd' then 100 else 1 end)<>(d->>'amount')::bigint then return '{"ignored":true}';end if;
  insert into gp.me_fx(session_id,site,block,title,ccy,amount) values(d->>'session',k,hit->>'block',hit->>'label',d->>'ccy',(d->>'amount')::bigint) on conflict do nothing;
  return jsonb_build_object('recorded',found);
 elsif op='billingEvent' then
  if d->>'type'='ended' then
   update gp.me_billing set ended=true where sub=d->>'sub';
   if found then return '{"ok":true}';end if;
  end if;
  if not exists(select 1 from gp.members where id=(d->>'owner')::uuid) then return '{"ignored":true}';end if;
  insert into gp.me_billing(owner,sub,customer,until_at,ended,paid_at,failed_at)
  values((d->>'owner')::uuid,d->>'sub',d->>'customer',case when d->>'type'='paid' then (d->>'until')::bigint else 0 end,d->>'type'='ended',case when d->>'type'='paid' then (d->>'at')::bigint else 0 end,case when d->>'type'='failed' then (d->>'at')::bigint else 0 end)
  on conflict(sub) do update set ended=gp.me_billing.ended or excluded.ended,until_at=greatest(gp.me_billing.until_at,excluded.until_at),paid_at=greatest(gp.me_billing.paid_at,excluded.paid_at),failed_at=greatest(gp.me_billing.failed_at,excluded.failed_at) where gp.me_billing.owner=excluded.owner and gp.me_billing.customer=excluded.customer;
  return '{"ok":true}';
 end if;
 if op='paymentKey' then
 return (select jsonb_build_object('secret',stripe_cipher,'site',site) from gp.me_tools where stripe_hook=(d->>'hook')::uuid);
 elsif op='settle' then
 select l.* into a from gp.me_letters l join gp.me_tools t using(site) join gp.me_sites s using(site) join gp.members m on m.id=s.owner
 where t.stripe_hook=(d->>'hook')::uuid and t.stripe_cipher=d->>'cipher' and m.active and s.visible and l.payment_ref=(d->>'ref')::uuid and l.charge_hook=t.stripe_hook and l.charge_config=t.sales->l.block and l.created>now()-interval '30 days' for update of l;
 if not found or a.status<>'new' or a.stripe_session is not null or a.charge_config->>'link' is distinct from d->>'link' or a.payload->>'amount' is distinct from d->>'amount' or exists(select 1 from gp.me_letters where stripe_session=d->>'session') then return '{"ignored":true}';end if;
 update gp.me_letters set stripe_session=d->>'session',status='active' where id=a.id;
 if a.kind in ('digital','vod') and a.charge_config?'target' then
 insert into gp.me_access(letter,target,token_hash,expires) values(a.id,a.charge_config->>'target',extensions.digest(gen_random_uuid()::text,'sha256'),least(now()+interval '7 days',a.created+interval '30 days')) on conflict do nothing;
 end if;
 return '{"paid":true}';
 elsif op='alertTake' then
 select * into x from gp.me_tools where site=(select site from gp.me_letters where id=(d->>'id')::uuid) and alert_cipher is not null for update;
 if not found then return '{}';end if;
 update gp.me_letters set notify_result='pending' where site=x.site and id=(d->>'id')::uuid and kind in ('goods','digital','vod','reservation','inquiry','application') and created>now()-interval '2 minutes' and notify_result is null returning * into a;
 if not found then return '{}';end if;
 return jsonb_build_object('secret',x.alert_cipher,'site',x.site,'kind',a.kind,'label',a.label);
 elsif op='alertDone' then
 update gp.me_letters set notify_result=d->>'result' where id=(d->>'id')::uuid and notify_result='pending';
 return '{}';
 end if;

 if op='secretKey' then
 return jsonb_build_object('value',(select decrypted_secret from vault.decrypted_secrets where name='gujopick_me_hook_cipher_v1'));
 elsif op='igHook' then
 select * into ch from gp.me_channels where hook=(d->>'hook')::uuid and secret<>'';
 if found then return jsonb_build_object('uid',ch.uid,'secret',ch.secret);end if;
 return (select jsonb_build_object('uid',ig_id,'secret',hook_cipher) from gp.me_tools where hook_id=(d->>'hook')::uuid and hook_cipher is not null);
 elsif op='mailClaim' then
 update gp.me_dispatch set claimed=now() where digest=extensions.digest(d->>'token','sha256') and claimed is null and due<=now() and due>now()-interval '2 hours' returning site,ids into k,chosen;
 if not found then return '{"error":"예약 시간이 아니거나 취소·처리된 요청이에요."}';end if;
 return jsonb_build_object('emails',(select jsonb_agg(distinct lower(l.payload->>'contact')) from gp.me_letters l join gp.me_sites s using(site) join gp.members m on s.owner=m.id where m.active and s.visible and l.site=k and l.id=any(chosen) and l.kind='subscribe' and l.status='new' and l.created>now()-interval '30 days' and not exists(select 1 from gp.me_letters z where z.site=k and z.kind='subscribe' and z.status='cancelled' and lower(z.payload->>'contact')=lower(l.payload->>'contact'))));
 elsif op in ('receipt','withdraw') then
 select * into a from gp.me_letters where receipt=extensions.digest(d->>'token','sha256') and created>now()-interval '30 days' for update;
 if not found then return '{"error":"접수증이 만료됐어요."}';end if;
 if op='withdraw' and a.kind='subscribe' then
 update gp.me_letters set status='cancelled' where site=a.site and kind='subscribe' and lower(payload->>'contact')=lower(a.payload->>'contact') and created<=a.created;
 a.status:='cancelled';
 end if;
 return jsonb_build_object('kind',a.kind,'label',a.label,'status',a.status,'orderNo',case when a.kind in ('goods','digital','vod','tip') then upper(left(a.id::text,13)) end,'shipping',case when a.kind='goods' and a.status in ('active','done') then a.payload->'shipping' end,'choice',a.payload->'choice','qty',a.payload->'qty','amount',a.payload->'amount','date',a.payload->'date','settled',a.stripe_session is not null,'target',(select g.target from gp.me_access g join gp.me_sites s on s.site=a.site join gp.members m on m.id=s.owner where g.letter=a.id and g.expires>now() and a.status in ('active','done') and s.visible and m.active));
 elsif op='host' then
 return jsonb_build_object('handle',(select s.handle from gp.me_tools t join gp.me_sites s using(site) join gp.members m on s.owner=m.id where t.domain=d->>'host' and t.linked and (gp.pick_level(s.owner)=2 or t.original_domain=t.domain) and s.visible and m.active));
 elsif op='redeem' then
 return jsonb_build_object('target',(select g.target from gp.me_access g join gp.me_letters l on l.id=g.letter join gp.me_sites s on l.site=s.site join gp.members m on m.id=s.owner where g.token_hash=extensions.digest(d->>'token','sha256') and g.expires>now() and l.status in ('active','done') and s.visible and m.active and l.created>now()-interval '30 days'));
 elsif op='sheetRead' then
 select t.site into k from gp.me_tools t join gp.me_sites s using(site) join gp.members m on m.id=s.owner where t.sheet_hash=extensions.digest(d->>'token','sha256') and m.active and gp.pick_level(s.owner)>0;
 if k is null then return '{"error":"연동 키를 확인해 주세요."}';end if;
 return jsonb_build_object('rows',coalesce((select jsonb_agg(q order by day desc) from (select (created at time zone 'Asia/Seoul')::date as day,kind,status,count(*) as total,sum(coalesce((payload->>'amount')::bigint,0)) as requested,sum(case when stripe_session is not null and status<>'cancelled' then (payload->>'amount')::bigint else 0 end) as verified from gp.me_letters where site=k and created>now()-interval '30 days' group by 1,2,3)q),'[]'));
 elsif op='igMatch' then
 select t.* into x from gp.me_tools t join gp.me_sites s using(site) join gp.members m on m.id=s.owner where s.visible and m.active and t.ig_id=d->>'uid' and t.ig_exp>now() for update of t;
 if not found then
  select t.* into x from gp.me_tools t join gp.me_sites s using(site) join gp.members m on m.id=s.owner join gp.me_channels c on c.site=t.site where s.visible and m.active and c.uid=d->>'uid' and c.expires>now() for update of t;
  if not found then return '{}';end if;
  select * into ch from gp.me_channels where uid=d->>'uid' and site=x.site and expires>now();
  if not found then return '{}';end if;
  x.ig_rule:=ch.rules;x.ig_cipher:=ch.cipher;x.hook_id:=case when ch.secret<>'' then ch.hook end;
 end if;
 lvl:=gp.pick_site(x.site);
 if d->>'uid' not in (select uid from (select ig_id uid,0 priority from gp.me_tools where site=x.site and ig_id is not null union all select uid,1 from gp.me_channels where site=x.site) accounts order by priority,uid limit (array[1,2,20])[lvl+1]) then return '{}';end if;
 if (d?'source') and coalesce(x.hook_id::text,'official')<>d->>'source' then return '{}';end if;
 select r into hit from jsonb_array_elements(coalesce(x.ig_rule->'rules',jsonb_build_array(x.ig_rule))) r where r->>'enabled'='true' and r->>'media'=d->>'media' and (r->>'allComments'='true' or (length(r->>'keyword')>0 and position(lower(r->>'keyword') in lower(d->>'text'))>0)) order by case when r->>'allComments'='true' then 0 else length(r->>'keyword') end desc limit 1;
 if hit is null then return '{}';end if;
 if not exists(select from (select r->>'rid' rid,uid from (select ig_id uid,ig_rule rules,0 ord from gp.me_tools where site=x.site union all select uid,rules,1 from gp.me_channels where site=x.site) u cross join lateral jsonb_array_elements(coalesce(u.rules->'rules',jsonb_build_array(u.rules))) with ordinality rr(r,pos) where r->>'enabled'='true' order by ord,uid,pos limit (array[3,10,20])[lvl+1]) allowed where allowed.uid=d->>'uid' and allowed.rid is not distinct from hit->>'rid') then return '{}';end if;
 if lvl<2 and position(E'나도 무료 페이지 만들기 · 구조픽 ME\nhttps://gujopick.com/api/account?mevia=' in (hit->>'message'))=0 then
 hit:=jsonb_set(hit,'{message}',to_jsonb((hit->>'message')||E'\n\n구조픽 ME · https://gujopick.com/me'));end if;
 delete from gp.me_ig_events where site=x.site and created<now()-interval '30 days';

 insert into gp.me_ig_events(site,comment_key) values(x.site,extensions.digest(d->>'comment','sha256')) on conflict do nothing;
 if not found then return '{}';end if;
 return jsonb_build_object('token',x.ig_cipher,'message',hit->>'message','publicReply',hit->>'publicReply');
 elsif op='igSent' then
 update gp.me_ig_events set sent=true where site=(select site from gp.me_tools where ig_id=d->>'uid' union select site from gp.me_channels where uid=d->>'uid') and comment_key=extensions.digest(d->>'comment','sha256');
 return '{}';
 end if;
 select s.site into k from gp.me_sites s join gp.members m on s.owner=m.id join gp.sessions z on z.member=m.id where s.handle=h and m.active and z.expires>now() and z.digest=extensions.digest(sid,'sha256') and sid ~ '^[0-9a-f]{64}$';
 if k is null then return '{"error":"페이지 소유자로 로그인해 주세요."}';end if;
 select owner,gp.pick_level(owner) into account_id,lvl from gp.me_sites where site=k;
 if op='domainSet' and coalesce(d->>'host','')<>'' and lvl<2 then return '{"error":"개인 도메인은 프리미엄 전용이에요."}';end if;
 if lvl=0 and op in ('sheet','tag','campaign','offerSet','stripeSet','stripeInit') then return '{"error":"플러스부터 사용할 수 있어요."}';end if;
 insert into gp.me_tools(site) values(k) on conflict do nothing;
 select * into x from gp.me_tools where site=k for update;
 if sel is not null and op in ('settings','igOff','igAuth','igRule') then
 select * into ch from gp.me_channels where site=k and uid=sel;
 if not found then return '{"error":"계정 선택을 확인하세요."}';end if;
 x.ig_rule:=ch.rules;x.ig_id:=ch.uid;x.ig_name:=ch.username;x.ig_exp:=ch.expires;x.ig_cipher:=ch.cipher;x.hook_id:=case when ch.secret<>'' then ch.hook end;
 end if;
 if op in ('billingOwner','studioInfo','campaign') then
 select owner into account_id from gp.me_sites where site=k;
 if op='campaign' then
  if d?'remove' then delete from gp.me_campaign where site=k;
  else
   insert into gp.me_campaign values(k,d->>'title',array(select distinct lower(trim(value)) from jsonb_array_elements_text(d->'keywords')),(d->>'budget')::int,(d->>'expires')::date)
   on conflict(site) do update set title=excluded.title,keywords=excluded.keywords,budget=excluded.budget,expires=excluded.expires;
  end if;
  return '{"ok":true}';
 end if;
 select jsonb_build_object('active',not ended and until_at>extract(epoch from now()),'failed',not ended and failed_at>paid_at,'until',until_at,'ended',ended,'customer',customer,'ongoing',not ended) into hit from gp.me_billing where owner=account_id order by ended,until_at desc,failed_at desc limit 1;
 if op='billingOwner' then return jsonb_build_object('owner',account_id,'plan',hit);end if;
 return jsonb_build_object('plan',hit-'customer','fx',(select coalesce(jsonb_object_agg(ccy,n),'{}') from (select ccy,sum(amount) n from gp.me_fx where site=k group by ccy) f),
 'payments',(select coalesce(jsonb_agg(f),'[]') from (select title,ccy,amount,created from gp.me_fx where site=k order by created desc limit 30)f),
 'campaign',(select to_jsonb(c)-'site' from gp.me_campaign c where site=k),
 'matches',(select coalesce(jsonb_agg(f),'[]') from (
  select s.handle,c.title,c.budget,c.expires,array_agg(w.word order by w.word) tags from gp.me_campaign c join gp.me_sites s on s.site=c.site join gp.members m on m.id=s.owner cross join lateral unnest(c.keywords) w(word) join gp.me_sites me on me.site=k
  where s.visible and m.active and s.owner<>account_id and c.expires>=(now() at time zone 'Asia/Seoul')::date and position(w.word in lower(concat_ws(' ',me.doc->>'tags',me.doc->>'job',me.doc->>'bio')))>0
  group by s.handle,c.title,c.budget,c.expires order by count(*) desc,c.budget desc limit 20)f),
 'queue',(select coalesce(jsonb_agg(q),'[]') from (select advertiser,title,starts,ends,net,status from gp.me_ads where site=k and (status='confirmed' or (status='open' and ends<(now() at time zone 'Asia/Seoul')::date)) order by ends)q));
 end if;
 if op='stripeInit' then update gp.me_tools set stripe_hook=coalesce(stripe_hook,gen_random_uuid()) where site=k returning stripe_hook into k;return jsonb_build_object('hook',k);end if;
 if op='ownerSite' then return jsonb_build_object('site',k);
 elsif op='alertSet' then update gp.me_tools set alert_cipher=d->>'cipher' where site=k;return '{"ok":true}';
 elsif op='stripeSet' then
 update gp.me_tools set stripe_cipher=d->>'cipher',stripe_hook=case when d?'cipher' then coalesce(stripe_hook,gen_random_uuid()) end,sales=case when d?'cipher' then sales else '{}' end where site=k returning stripe_hook into k;
 return jsonb_build_object('hook',k);
 elsif op='offerSet' then
 if d?'link' then
 select p into hit from gp.me_sites s,jsonb_array_elements(s.doc->'blocks') p where s.site=k and p->>'id'=d->>'block' and p->>'kind' in ('digital','goods','vod','globalShop') and p#>>'{data,url}' like 'https://buy.stripe.com/%' and (p->>'kind'='globalShop' or (p#>>'{data,price}')::int>0) and not (p->'data'?'promo');
 if hit is null or x.stripe_hook is null then return '{"error":"Stripe 결제 링크와 정상가를 먼저 저장하세요. 할인 코드는 해제하세요."}';end if;
 if hit->>'kind'='globalShop' and (d?'target' or exists(select 1 from jsonb_each(x.sales) j where j.key<>d->>'block' and j.value->>'link'=d->>'link')) then return '{"error":"전용 결제 링크를 사용하세요."}';end if;
 if exists(select 1 from jsonb_each(x.sales) j where j.key<>d->>'block' and j.value->>'kind'='globalShop' and j.value->>'link'=d->>'link') then return '{"error":"해외 결제 링크는 다른 상품에 사용할 수 없어요."}';end if;
 update gp.me_tools set sales=jsonb_set(sales,array[d->>'block'],d||jsonb_build_object('url',hit#>>'{data,url}','label',hit->>'label','price',hit#>>'{data,price}','amount',hit#>>'{data,amount}','ccy',lower(hit#>>'{data,currency}'),'kind',hit->>'kind')) where site=k;
 else update gp.me_tools set sales=sales-(d->>'block') where site=k;end if;
 return '{"ok":true}';
 end if;
 if op in ('igValidate','igFinish') then
 if x.state_id is null or x.state_id::text is distinct from d->>'state' or x.state_exp is null or x.state_exp<=now() or x.ig_browser is distinct from extensions.digest(sid,'sha256') then return '{"error":"인증이 만료됐어요. 연결을 다시 시작하세요."}';end if;
 if op='igValidate' then return '{"ok":true}';end if;
 update gp.me_tools set state_id=null,state_exp=null,ig_browser=null where site=k;
 end if;
 if op in ('igDirect','igFinish') then
 perform pg_advisory_xact_lock(hashtextextended(d->>'uid',5146));
 if exists(select 1 from gp.me_tools where ig_id=d->>'uid' and site<>k) or exists(select 1 from gp.me_channels where uid=d->>'uid' and site<>k) then return '{"error":"다른 페이지에 연결된 계정이에요."}';end if;
 if x.ig_id is distinct from d->>'uid' and not exists(select from gp.me_channels where site=k and uid=d->>'uid') and
 (select count(*) from gp.me_channels where site=k)+(x.ig_id is not null)::int >=(array[1,2,20])[lvl+1] then return '{"error":"페이지별 인스타 계정 한도는 무료 1개 · 플러스 2개 · 프리미엄 20개예요."}';end if;
 if (x.ig_id is not null and x.ig_id<>d->>'uid') or exists(select 1 from gp.me_channels where uid=d->>'uid') then

  insert into gp.me_channels(site,uid,username,cipher,secret,expires) values(k,d->>'uid',d->>'name',d->>'cipher',coalesce(d->>'secret',''),now()+make_interval(secs=>least(coalesce((d->>'seconds')::int,5097600),5184000)))
  on conflict(uid) do update set username=excluded.username,cipher=excluded.cipher,secret=excluded.secret,hook=excluded.hook,expires=excluded.expires returning hook into ch.hook;
  if op='igFinish' then return jsonb_build_object('ok',true,'channel',d->>'uid');end if;
  return jsonb_build_object('hook',ch.hook);
 end if;
 update gp.me_tools set ig_id=d->>'uid',ig_name=d->>'name',ig_exp=now()+make_interval(secs=>least(coalesce((d->>'seconds')::int,5097600),5184000)),ig_cipher=d->>'cipher',hook_cipher=d->>'secret',hook_id=case when op='igDirect' then gen_random_uuid() end,state_id=null where site=k returning jsonb_build_object('hook',hook_id) into ans;
 if op='igFinish' then return jsonb_build_object('ok',true,'channel','');end if;
 return ans;
 elsif op='planMail' then
 delete from gp.me_dispatch where due<now()-interval '2 days';
 select array_agg(id) into chosen from gp.me_letters where site=k and kind='subscribe' and status='new' and created>now()-interval '30 days' and id in (select jsonb_array_elements_text(d->'ids')::uuid);
 if chosen is null or (select count(*) from gp.me_dispatch where site=k and due>now()-interval '24 hours')>=10 then return '{"error":"구독자 또는 예약 한도를 확인하세요."}';end if;
 due_month:=date_trunc('month',(d->>'due')::timestamptz at time zone 'Asia/Seoul')::date;
 quota:=(array[100,1000,2147483647])[lvl+1];
 if cardinality(chosen)>quota then return '{"error":"이메일 월 한도를 초과했어요."}';end if;
 insert into gp.me_mail_usage values(account_id,due_month,cardinality(chosen))
 on conflict(owner,month_key) do update set qty=gp.me_mail_usage.qty+excluded.qty where gp.me_mail_usage.qty+excluded.qty<=quota;
 if not found then return '{"error":"이번 발송 월의 이메일 한도를 초과했어요. 모든 페이지의 예약을 합산해요."}';end if;
 insert into gp.me_dispatch(site,ids,digest,due,title) values(k,chosen,extensions.digest(d->>'token','sha256'),(d->>'due')::timestamptz,d->>'title');
 return '{"ok":true}';
 elsif op='cancelMail' then
 delete from gp.me_dispatch where site=k and id=(d->>'id')::uuid and claimed is null returning date_trunc('month',due at time zone 'Asia/Seoul')::date,ids into due_month,chosen;
 if not found then return '{"error":"이미 처리되었어요."}';end if;
 update gp.me_mail_usage set qty=greatest(0,qty-cardinality(chosen)) where owner=account_id and month_key=due_month;
 return '{"ok":true}';
 elsif op='notifyClaim' then
 update gp.me_letters set notice_at=now() where site=k and id=(d->>'id')::uuid and kind in ('goods','digital','vod','reservation') and status=d->>'status' and created>now()-interval '30 days' and (notice_at is null or notice_at<now()-interval '5 minutes') returning * into a;
 if not found then return '{"error":"처리 상태 또는 최근 5분 발송 내역을 확인해 주세요."}';end if;
 return jsonb_build_object('phone',a.payload->>'contact');
 elsif op='domainSet' then
 update gp.me_tools set domain=nullif(d->>'host',''),proof=gen_random_uuid(),linked=false where site=k;
 elsif op='domainLive' then
 update gp.me_tools set linked=true where site=k and domain=d->>'host' and proof=(d->>'proof')::uuid;
 if not found then return '{"error":"도메인 정보를 다시 확인해 주세요."}';end if;
 elsif op='tag' then
 select * into a from gp.me_letters where id=(d->>'id')::uuid and site=k and created>now()-interval '30 days';
 if not found or coalesce(a.payload->>'contact','')='' then return '{"error":"고객을 찾을 수 없어요."}';end if;
 update gp.me_letters set payload=payload||jsonb_build_object('tags',d->'tags') where site=k and lower(payload->>'contact')=lower(a.payload->>'contact') and created>now()-interval '30 days';
 return '{"ok":true}';
 elsif op='grant' then
 select * into a from gp.me_letters where id=(d->>'id')::uuid and site=k and kind in ('digital','vod') and created>now()-interval '30 days' for update;
 if not found then return '{"error":"접수 내역을 확인해 주세요."}';end if;
 if d->>'target' is null then delete from gp.me_access where letter=a.id;return '{"ok":true}';end if;
 if a.status not in ('active','done') then return '{"error":"결제 확인 후 발급하세요."}';end if;
 insert into gp.me_access as g(letter,target,token_hash,expires) values(a.id,d->>'target',extensions.digest(d->>'token','sha256'),least(now()+interval '7 days',a.created+interval '30 days')) on conflict(letter) do update set target=excluded.target,token_hash=excluded.token_hash,expires=excluded.expires returning jsonb_build_object('expires',g.expires) into ans;
 return ans;
 elsif op='sheet' then
 update gp.me_tools set sheet_hash=extensions.digest(d->>'token','sha256') where site=k;
 elsif op='igStart' then
 update gp.me_tools set ig_browser=extensions.digest(sid,'sha256'),state_id=gen_random_uuid(),state_exp=now()+interval '10 minutes' where site=k returning jsonb_build_object('state',state_id) into ans;return ans;
 elsif op='igOff' then
 if sel is not null then delete from gp.me_channels where site=k and uid=sel;return '{"ok":true}';end if;

 update gp.me_tools set hook_id=null,hook_cipher=null,ig_id=null,ig_name=null,ig_cipher=null,ig_exp=null,state_id=null,ig_rule='{}' where site=k;
 elsif op='igRule' then
 if d->>'enabled'='true' and (x.ig_cipher is null or x.ig_exp<=now()) then return '{"error":"인스타그램 연결이 필요해요."}';end if;
 if d->>'enabled'='true' and d->>'uid' is distinct from x.ig_id then return '{"error":"계정을 다시 확인하세요."}';end if;
 select coalesce(jsonb_agg(r),'[]') into hit from jsonb_array_elements(coalesce(x.ig_rule->'rules',jsonb_build_array(x.ig_rule))) r where r?'post' and coalesce(r->>'rid','legacy')<>d->>'rid';
 if not (d?'remove') then hit:=jsonb_build_array(d)||hit;end if;
 if d->>'enabled'='true' and (select count(*) from (
 select hit rules union all select rules from gp.me_channels where site=k and uid is distinct from sel union all select ig_rule from gp.me_tools where site=k and sel is not null
 ) u cross join lateral jsonb_array_elements(coalesce(u.rules->'rules',case when jsonb_typeof(u.rules)='array' then u.rules else jsonb_build_array(u.rules) end)) r where r->>'enabled'='true')>(array[3,10,20])[lvl+1] then return '{"error":"활성 DM 규칙은 무료 3개 · 플러스 10개 · 프리미엄 20개예요."}';end if;
 if jsonb_array_length(hit)+(select coalesce(sum(jsonb_array_length(coalesce(c.rules->'rules','[]'))),0) from gp.me_channels c where c.site=k and c.uid is distinct from sel)+(case when sel is null then 0 else (select jsonb_array_length(coalesce(ig_rule->'rules',case when ig_rule?'post' then '[{}]'::jsonb else '[]'::jsonb end)) from gp.me_tools where site=k) end) >20 then return '{"error":"페이지별 최대 20개 규칙까지 저장돼요."}';end if;
 if sel is not null then update gp.me_channels set rules=coalesce(hit->0,'{}')||jsonb_build_object('rules',hit) where site=k and uid=sel;return '{"ok":true}';end if;
 update gp.me_tools set ig_rule=coalesce(hit->0,'{}')||jsonb_build_object('rules',hit) where site=k;
 elsif op='igAuth' then
 return jsonb_build_object('uid',x.ig_id,'token',x.ig_cipher);
 end if;
 return jsonb_build_object('primaryName',(select ig_name from gp.me_tools where site=k),'accounts',(select coalesce(jsonb_agg(jsonb_build_object('id',uid,'name',username) order by username),'[]') from gp.me_channels where site=k),'alerts',x.alert_cipher is not null,'stripe',x.stripe_hook,'stripeOn',x.stripe_cipher is not null,'offers',(select coalesce(jsonb_agg(jsonb_build_object('block',key,'label',value->>'label','link',value->>'link','auto',value?'target')),'[]') from jsonb_each(x.sales)),'products',(select coalesce(jsonb_agg(jsonb_build_object('block',p->>'id','label',p->>'label','price',coalesce(p#>>'{data,price}',p#>>'{data,amount}'),'ccy',p#>>'{data,currency}','url',p#>>'{data,url}','kind',p->>'kind')),'[]') from gp.me_sites s,jsonb_array_elements(s.doc->'blocks') p where s.site=k and p->>'kind' in ('goods','digital','vod','globalShop')),'hook',x.hook_id,'plans',(select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'title',p.title,'due',p.due,'claimed',p.claimed) order by due desc),'[]'::jsonb) from gp.me_dispatch p where p.site=k and p.due>now()-interval '1 day'),'domain',x.domain,'proof',x.proof,'linked',x.linked,'account',x.ig_name,'expiry',x.ig_exp,'rule',x.ig_rule,'sent',(select count(*) from gp.me_ig_events where site=k and sent and created>now()-interval '30 days'),'sheet',x.sheet_hash is not null);
exception when unique_violation then return '{"error":"이미 연결된 계정이나 도메인이에요."}';
end $function$;
CREATE OR REPLACE FUNCTION public.gp_me_premium(op text, sid text, h text, d jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare chosen text:=coalesce(d->>'tier','premium'); who uuid; boss boolean; ends timestamptz; target uuid; n int;
begin
 -- 손님이 페이지를 열 때: 페이지 주인의 이용권만 본다
 if op='page' then
  select s.owner into who from gp.me_sites s join gp.members m on m.id=s.owner and m.active where s.handle=h;
  return jsonb_build_object('on',coalesce(gp.me_premium_until(who)>now(),false));
 end if;
 select m.id,m.owner into who,boss from gp.sessions s join gp.members m on m.id=s.member where s.digest=extensions.digest(sid,'sha256') and s.expires>now() and m.active and sid ~ '^[0-9a-f]{64}$';
 if who is null then return '{"login":true}';end if;
 if op='mine' then
  -- 팀원이 열었으면 페이지 주인의 이용권을 따른다
  if h<>'' then select s.owner into target from gp.me_sites s left join gp.me_team t on t.site=s.site and t.member=who where s.handle=h and (s.owner=who or t.member is not null);end if;
  ends:=gp.me_premium_until(coalesce(target,who));
  return jsonb_build_object('level',gp.pick_level(coalesce(target,who)),'ownLevel',gp.pick_level(who),'on',gp.pick_level(coalesce(target,who))=2,'until',ends);
 end if;
 if not coalesce(boss,false) then return '{"error":"총관리자만 볼 수 있어요."}';end if;
 if op='list' then
  return jsonb_build_object('rows',coalesce((select jsonb_agg(q) from (select m.id,m.name,m.email,gp.pick_level(m.id) as level,p.until,p.note,(select string_agg('@'||s.handle,' ' order by s.updated desc) from gp.me_sites s where s.owner=m.id) handles from gp.me_premium p join gp.members m on m.id=p.owner order by p.until desc limit 200) q),'[]'));
 elsif op='find' then
  if length(coalesce(d->>'q',''))<2 then return '{"rows":[]}';end if;
  return jsonb_build_object('rows',coalesce((select jsonb_agg(q) from (select m.id,m.name,m.email,gp.pick_level(m.id) as level,gp.me_premium_until(m.id) until,(select string_agg('@'||s.handle,' ' order by s.updated desc) from gp.me_sites s where s.owner=m.id) handles from gp.members m where m.active and (position(lower(d->>'q') in lower(concat_ws(' ',m.name,m.email,m.shop)))>0 or exists(select 1 from gp.me_sites s where s.owner=m.id and s.handle=lower(ltrim(d->>'q','@')))) order by m.created desc limit 10) q),'[]'));
 elsif op='give' then
  if chosen not in ('plus','premium') then return '{"error":"이용권을 확인하세요."}';end if;
  n:=(d->>'months')::int;
  if n not between 0 and 24 then return '{"error":"0~24개월 사이로 골라 주세요."}';end if;
  if not exists(select 1 from gp.members where id=(d->>'member')::uuid and active) then return '{"error":"회원을 다시 골라 주세요."}';end if;
  -- 남은 기간이 있으면 그 뒤에 이어 붙인다. 0개월은 바로 끄기
  insert into gp.me_premium(tier,owner,until,note,given_by) values(chosen,(d->>'member')::uuid,case when n=0 then now() else now()+make_interval(months=>n) end,left(coalesce(d->>'note',''),80),who)
  on conflict(owner) do update set tier=excluded.tier,until=case when n=0 then now() when excluded.tier<>gp.me_premium.tier then now()+make_interval(months=>n) else greatest(gp.me_premium.until,now())+make_interval(months=>n) end,note=excluded.note,given_by=excluded.given_by,updated=now() returning until into ends;
  return jsonb_build_object('ok',true,'until',ends);
 end if;
 return '{"error":"잘못된 요청이에요."}';
end$function$;
CREATE OR REPLACE FUNCTION public.gp_me_revenue(op text, sid text, h text, d jsonb, v bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare k uuid; doc1 jsonb; b jsonb; a gp.me_ads; dt date:=(now() at time zone 'Asia/Seoul')::date;
begin
 if op='cycle' then
  select t.site into k from gp.me_tools t where t.stripe_hook=(d->>'hook')::uuid and t.stripe_cipher=d->>'cipher' for share;
  if k is null then return '{"ignored":true}'; end if;
  if d->>'type'='ended' then
   if not exists(select 1 from gp.me_plans where site=k) then return '{"ignored":true}';end if;
  elsif not exists(select 1 from gp.me_plans where site=k and price_id=d->>'price') then return '{"ignored":true}';end if;
  insert into gp.me_cycles(site,event_id,sub_id,event_type,invoice,price_id,amount,happened,period_end)
  values(k,d->>'event',d->>'sub',d->>'type',d->>'invoice',d->>'price',(d->>'amount')::bigint,(d->>'at')::bigint,(d->>'until')::bigint)
  on conflict do nothing;
  return jsonb_build_object('recorded',found);
 end if;
 select s.site,s.doc into k,doc1 from gp.me_sites s join gp.members m on s.owner=m.id join gp.sessions z on z.member=m.id
 where s.handle=h and m.active and z.expires>now() and z.digest=extensions.digest(sid,'sha256') and sid ~ '^[0-9a-f]{64}$' for share of s;
 if k is null then return '{"error":"소유자로 로그인해 주세요."}'; end if;
 if gp.pick_site(k)=0 and op<>'revenue' then return '{"error":"플러스부터 이용할 수 있어요."}';end if;
 if op='revenue' then
  return jsonb_build_object(
   'blocks',coalesce((select jsonb_agg(jsonb_build_object('id',p->>'id','kind',p->>'kind','label',p->>'label','url',p#>>'{data,url}','portal',p#>>'{data,portal}')) from jsonb_array_elements(doc1->'blocks') p where p->>'kind' in ('membership','sponsor')),'[]'),
   'plans',coalesce((select jsonb_agg(to_jsonb(p)-'site') from gp.me_plans p where site=k),'[]'),
   'members',coalesce((with sub as (
     select distinct on (sub_id) * from gp.me_cycles where site=k and price_id is not null
     order by sub_id,period_end desc nulls last,happened desc,(event_type='paid') desc),
   recent as (select s.sub_id,s.price_id,s.period_end,s.happened,
    case when exists(select 1 from gp.me_cycles e where e.site=k and e.sub_id=s.sub_id and e.event_type='ended') then '해지'
    when s.event_type='failed' and not exists(select 1 from gp.me_cycles e where e.site=k and e.invoice=s.invoice and e.event_type='paid') then '결제 실패'
    when s.period_end<=extract(epoch from now()) then '기간 종료' else '납부 확인' end state
    from sub s order by happened desc limit 100)
    select jsonb_agg(recent) from recent),'[]'),
   'paid', (select coalesce(sum(amount),0) from gp.me_cycles where site=k and event_type='paid'),
   'ads',coalesce((select jsonb_agg(q) from (select id,advertiser,block,title,starts,ends,gross,bps,net,status,reference,paid_at from gp.me_ads where site=k order by created desc limit 100)q),'[]'),
   'pending',(select coalesce(sum(net),0) from gp.me_ads where site=k and status='confirmed'),
   'received',(select coalesce(sum(net),0) from gp.me_ads where site=k and status='paid'));
 end if;
 select p into b from jsonb_array_elements(doc1->'blocks') p where p->>'id'=d->>'block';
 if op='plan' then
  if b->>'kind' is distinct from 'membership' or b#>>'{data,url}' not like 'https://buy.stripe.com/%' or coalesce(b#>>'{data,portal}','') not like 'https://billing.stripe.com/%'
    or not exists(select 1 from gp.me_tools where site=k and stripe_cipher is not null) then return '{"error":"Stripe 웹훅, 정기결제 링크와 구독 관리 포털을 먼저 연결해 주세요."}';end if;
  if exists(select 1 from gp.me_plans where site=k and price_id=d->>'price' and block<>d->>'block') then return '{"error":"다른 멤버십에 연결된 요금 ID예요."}';end if;
  update gp.me_plans set enabled=false where site=k and block=d->>'block';
  insert into gp.me_plans(site,block,price_id,title,href) values(k,d->>'block',d->>'price',b->>'label',b#>>'{data,url}')
  on conflict(site,price_id) do update set enabled=true,title=excluded.title,href=excluded.href;
 elsif op='adNew' then
  if b->>'kind' is distinct from 'sponsor' then return '{"error":"스폰서 배너를 먼저 저장해 주세요."}';end if;
  insert into gp.me_ads(site,advertiser,block,title,starts,ends,gross,bps) values(k,d->>'advertiser',d->>'block',b->>'label',(d->>'starts')::date,(d->>'ends')::date,(d->>'gross')::bigint,(d->>'bps')::int);
 elsif op='adState' then
  select * into a from gp.me_ads where site=k and id=(d->>'id')::uuid for update;
  if not found then return '{"error":"계약을 찾을 수 없어요."}';end if;
  if d->>'state'='confirmed' and a.status='open' and a.ends<dt then
   update gp.me_ads set status='confirmed',confirmed_at=now() where id=a.id;
  elsif d->>'state'='paid' and a.status='confirmed' and length(trim(d->>'ref')) between 1 and 60 then
   update gp.me_ads set status='paid',paid_at=now(),reference=trim(d->>'ref') where id=a.id;
  elsif d->>'state'='void' and a.status in ('open','confirmed') then update gp.me_ads set status='void' where id=a.id;
  else return '{"error":"종료일 다음 날부터 확정 가능해요. 현재 정산 상태와 입금 식별번호를 확인하세요."}';end if;
 else return '{"error":"작업을 확인해 주세요."}';end if;
 return '{"ok":true}';
exception when unique_violation then return '{"error":"이미 등록된 계약, 요금 또는 입금 식별번호예요."}';
end$function$;
CREATE OR REPLACE FUNCTION public.gp_me_metrics(op text, sid text, h text, d jsonb, v bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare paid boolean;actor uuid; target uuid; today date:=(now() at time zone 'Asia/Seoul')::date; first_day date;
 token bytea; ref text:=d->>'channel'; link text:=d->>'link'; lbl text; content jsonb;
begin
 if sid ~ '^[0-9a-f]{64}$' then
 select m.id into actor from gp.sessions s join gp.members m on s.member=m.id where s.digest=extensions.digest(sid,'sha256') and s.expires>now() and m.active;
 end if;
 if op='stats' then
 if actor is null then return '{"login":true}';end if;
 paid:=exists(select from gp.me_sites a left join gp.me_team t on t.site=a.site and t.member=actor where (a.owner=actor or t.member=actor and gp.pick_level(a.owner)=2) and (a.handle=h or h='' and a.owner=actor) and gp.pick_level(a.owner)>0);
 first_day:=today-(case when v between 1 and (case when paid then 366 else 30 end) then v::int else 7 end)+1;
 return (with a as materialized (select * from gp.me_counts where site in (select a.site from gp.me_sites a left join gp.me_team t on t.site=a.site and t.member=actor where (a.owner=actor or t.member=actor and gp.pick_level(a.owner)=2) and (a.handle=h or h='' and a.owner=actor)) and day between first_day and today),
 daily as (select day,count(*) filter(where views>0) visitors,sum(views) views,sum((select coalesce(sum(value::int),0) from jsonb_each_text(clicks))) taps from a group by day),
 links as (select k,sum(val::int) n from a cross join lateral jsonb_each_text(clicks) as entries(k,val) group by k),
 channels as (select channel,sum(views) n,sum(taps) taps,count(*) filter(where days>1) repeats from (select channel,visitor,count(distinct day) days,sum(views) views,sum((select coalesce(sum(value::int),0) from jsonb_each_text(clicks))) taps from a where views>0 group by channel,visitor) grouped group by channel)
 select jsonb_build_object('visitors',(select count(distinct visitor) from a where views>0),
 'returning',(select count(*) from (select visitor from a where views>0 group by visitor having count(distinct day)>1) rep),'views',coalesce((select sum(views) from a),0),'clicks',coalesce((select sum(n) from links),0),
  'clicked',(select count(distinct visitor) from a where clicks<>'{}'::jsonb),
 'campaigns',coalesce((select jsonb_agg(q) from (select campaign name,sum(views) n from a where paid and campaign<>'' group by 1 order by 2 desc limit 30)q),'[]'),
 'countries',coalesce((select jsonb_agg(q) from (select country name,sum(views) n from a where paid and country<>'' group by 1 order by 2 desc limit 50)q),'[]'),
 'cities',coalesce((select jsonb_agg(q) from (select city name,sum(views) n,sum((select coalesce(sum(value::int),0) from jsonb_each_text(clicks))) clicks from a where views>0 group by 1 order by 2 desc,1 limit 50)q),'[]'),
 'devices',coalesce((select jsonb_agg(q) from (select device name,sum(views) n,sum((select coalesce(sum(value::int),0) from jsonb_each_text(clicks))) clicks from a where views>0 group by 1 order by 2 desc,1 limit 50)q),'[]'),
 'daily',(select jsonb_agg(jsonb_build_object('date',first_day+i,'taps',coalesce(taps,0),'visitors',coalesce(visitors,0),'views',coalesce(views,0)) order by i) from generate_series(0,today-first_day) i left join daily on day=first_day+i),
 'links',coalesce((select jsonb_agg(jsonb_build_object('name',k,'n',n) order by n desc) from links),'[]'),
 'channels',coalesce((select jsonb_agg(jsonb_build_object('name',channel,'n',n,'taps',taps,'repeats',repeats) order by n desc) from channels),'[]')));
 end if;
 if op not in ('view','click') or coalesce(d->>'visitor','') !~ '^[a-f0-9]{32}$' or coalesce(ref,'') not in ('instagram','threads','naver','kakao','google','youtube','direct','other','share') then return '{}';end if;
 select a.site,case when op='click' then a.doc end into target,content from gp.me_sites a join gp.members m on a.owner=m.id and m.active where a.handle=h and a.visible and a.owner is distinct from actor;
 if target is null then return '{}';end if;
 token:=extensions.digest(target::text||(d->>'visitor'),'sha256');
 if op='view' then
 insert into gp.me_counts(site,day,visitor,channel,views,country,campaign,city,device) values(target,today,token,ref,1,coalesce(d->>'country',''),coalesce(d->>'campaign',''),coalesce(nullif(d->>'city',''),'미상'),coalesce(nullif(d->>'device',''),'미상'))
 on conflict(site,day,visitor) do update set views=me_counts.views+1,last_hit=now() where me_counts.views<500 and me_counts.last_hit<now()-interval '2 seconds';
 else
 if link='ig' and coalesce(content->>'ig','')<>'' then lbl:='Instagram';
 elsif link ~ '^old[0-4]$' then lbl:=content->'links'->(right(link,1)::int)->>'label';
 else select b->>'label' into lbl from jsonb_array_elements(content->'blocks') b where b->>'id'=link  and b->>'hidden'='false';end if;
 if lbl is not null and length(lbl) between 1 and 100 then
 update gp.me_counts set clicks=jsonb_set(clicks,array[lbl],to_jsonb(1+coalesce((clicks->>lbl)::int,0))) where site=target and day=today and visitor=token and coalesce((clicks->>lbl)::int,0)<100;
 end if;
 end if;
 return '{}';
end$function$;

do $$begin perform cron.alter_job(job_id:=jobid,command:=$task$delete from gp.me_counts where day < (now() at time zone 'Asia/Seoul')::date - 29 and gp.pick_site(site)=0$task$) from cron.job where jobname='gp-me-expire-counts';end$$;

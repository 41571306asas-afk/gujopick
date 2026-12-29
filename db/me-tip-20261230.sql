-- 구조픽 ME 후원: 손님이 금액을 고르고 카드로 바로 낸다. 결제한 사람의 이름과 공개 메시지를 페이지에 보여 준다.
-- 지금 있는 함수의 정해진 자리만 바꾼다. 자리를 찾지 못하면 아무것도 바꾸지 않고 멈춘다. 되돌리기: db/me-tip-20261230-rollback.sql
-- 결제창만 열고 내지 않은 예약과 주문은 90분 뒤 취소해 자리와 재고를 돌려준다. 결제를 확인하는 중인 것은 건드리지 않는다
create or replace function gp.me_lapse(u uuid) returns void language plpgsql set search_path to '' as $$
declare e gp.me_letters;
begin
 for e in select l.* from gp.me_letters l where l.site=u and l.status='new' and l.stripe_session is null and l.payload->>'pay'='true' and l.created<now()-interval '90 minutes'
  and not exists(select 1 from gp.settle_orders o join gp.settle_tries t on t.ref=o.id where o.letter=l.id and t.state in('approving','unknown','paid')) for update skip locked loop
  update gp.me_letters set status='cancelled',payload=payload||'{"lapsed":true}' where id=e.id;
  if e.payload->>'counted'='true' then update gp.me_stock_used set used=greatest(0,used-(e.payload->>'qty')::int) where site=u and block=e.block;end if;
 end loop;
end $$;
revoke all on function gp.me_lapse(uuid) from public,anon,authenticated;
do $do$
declare r record; src text;
begin
 for r in select * from (values
  -- 후원한 사람 목록. 비공개 메시지와 연락처는 내보내지 않는다. 전액 환불한 후원은 빠진다
  ('public.gp_me(text,text,text,jsonb,bigint)',$a$  if op<>'submit' or d->>'visitor' !~$a$,$b$  if op='board' and item->>'kind'='tip' then
   if item#>>'{data,wall}'='false' then return '{"rows":[],"count":0}';end if;
   return jsonb_build_object('count',(select count(*) from gp.settle_orders o where o.site=rowdata.site and o.block=d->>'block' and o.kind='tip' and o.paid_at is not null and (select coalesce(sum(e.amount),0) from gp.checkout_events e where e.request_id=o.id)>0)
     +(select count(*) from gp.me_letters where site=rowdata.site and block=d->>'block' and kind='tip' and status in('active','done') and stripe_session is null and created>now()-interval '30 days'),
    'rows',coalesce((select jsonb_agg(t) from (select payload->>'name' as name,payload->>'message' as message,case when item#>>'{data,hideWon}' is distinct from 'true' then (payload->>'amount')::bigint end as amount,created from gp.me_letters l where site=rowdata.site and block=d->>'block' and kind='tip' and status in('active','done') and created>now()-interval '30 days' and (stripe_session is null or exists(select 1 from gp.settle_orders o where o.letter=l.id and (select coalesce(sum(e.amount),0) from gp.checkout_events e where e.request_id=o.id)>0)) order by created desc limit 20)t),'[]'));
  end if;
  if op<>'submit' or d->>'visitor' !~$b$),
  ('public.gp_settle_work(text,jsonb)',$a$  if not found or l.kind not in('goods','digital','vod','reservation') then return '{"error":"주문을 찾을 수 없어요."}'$a$,$b$  if not found or l.kind not in('goods','digital','vod','reservation','tip') then return '{"error":"주문을 찾을 수 없어요."}'$b$),
  ('public.gp_settle(text,text,jsonb)',$a$   if not found or l.kind not in('goods','digital','vod','reservation') then return '{"error":"주문을 찾을 수 없어요. 접수하고$a$,$b$   if not found or l.kind not in('goods','digital','vod','reservation','tip') then return '{"error":"주문을 찾을 수 없어요. 접수하고$b$),
  -- 누르기 전에 이 페이지가 카드 결제를 받는지 확인한다. 판매자 표시 정보도 함께 준다(결제 화면에 보이는 것과 같다)
  ('public.gp_settle(text,text,jsonb)',$a$ select * into p from gp.settle_policy;
 if op in('order','ask') then$a$,$b$ select * into p from gp.settle_policy;
 if op='can' then
  select * into s from gp.me_sites where handle=d->>'handle' and visible;
  if not found then return '{"open":false}';end if;
  select * into x from gp.settle_sellers where member=s.owner;
  if not(p.open and p.pg_bps is not null and x.verified is not null and exists(select 1 from gp.members where id=s.owner and active) and gp.settle_owed(s.owner)=0) then return '{"open":false}';end if;
  return jsonb_build_object('open',true,'shop',coalesce(nullif(x.company,''),left(s.doc->>'name',40)),'seller',gp.settle_who(s.owner));
 end if;
 if op in('order','ask') then$b$),
  ('public.gp_settle_work(text,jsonb)',$a$  return jsonb_build_object('ok',true,'letter',l.id);$a$,$b$  return jsonb_build_object('ok',true,'letter',l.id,'tip',l.kind='tip');$b$),
  ('public.gp_me(text,text,text,jsonb,bigint)',$a$  if op='capacity' then
   if item->>'kind' in ('goods','digital')$a$,$b$  if op='capacity' then
   perform gp.me_lapse(rowdata.site);
   if item->>'kind' in ('goods','digital')$b$),
  ('public.gp_me(text,text,text,jsonb,bigint)',$a$  perform pg_advisory_xact_lock(hashtextextended(rowdata.site::text,558));
  perform 1 from gp.me_sites$a$,$b$  perform pg_advisory_xact_lock(hashtextextended(rowdata.site::text,558));
  perform gp.me_lapse(rowdata.site);
  perform 1 from gp.me_sites$b$),
  -- 바로 결제하는 주문은 30분 안에 결제를 시작해야 한다
  ('public.gp_settle_work(text,jsonb)',$a$  select * into s from gp.me_sites where site=l.site;
  select * into o from gp.settle_orders where letter=l.id;$a$,$b$  if l.payload->>'pay'='true' and l.kind<>'tip' and l.created<now()-interval '30 minutes' then return '{"error":"결제 시간이 지났어요. 페이지에서 다시 주문해 주세요."}';end if;
  select * into s from gp.me_sites where site=l.site;
  select * into o from gp.settle_orders where letter=l.id;$b$),
  ('public.gp_settle(text,text,jsonb)',$a$'state',l.status,
    'open',p.open$a$,$b$'state',l.status,'late',l.payload->>'pay'='true' and l.kind<>'tip' and l.created<now()-interval '30 minutes',
    'open',(l.payload->>'pay' is distinct from 'true' or l.kind='tip' or l.created>=now()-interval '30 minutes') and p.open$b$)
 ) v(fn,was,want) loop
  src:=pg_get_functiondef(r.fn::regprocedure);
  if (length(src)-length(replace(src,r.was,'')))/length(r.was)<>1 then raise exception '% 에서 바꿀 자리를 찾지 못했습니다',r.fn;end if;
  execute replace(src,r.was,r.want);
 end loop;
end $do$;

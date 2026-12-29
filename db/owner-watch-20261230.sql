-- 총관리자가 고객 한 사람의 주문과 매출을 보는 조회 함수. 읽기만 한다. 표를 만들거나 고치지 않고 돈 기록도 건드리지 않는다.
-- 기존 함수 gp_checkout_commerce_v1 의 목록 조회에 한 줄을 더해, 총관리자가 member 를 적어 물을 때만 여기로 온다. 되돌리기: owner-watch-20261230-rollback.sql
begin;
create function gp.owner_watch(who uuid) returns jsonb language sql stable security definer set search_path to '' as $$
 with o as materialized(
  select r.id,r.channel,coalesce(r.cart_source,r.source) place,r.lines,r.amount,r.created,r.fulfillment,r.carrier,r.buyer,
   case when r.channel='me' and r.cart_source is null and coalesce(e.gross,0)=0 and not exists(select 1 from gp.me_letters ml where ml.id::text=r.source and ml.status<>'cancelled') then 'cancelled' else r.state end state,
   coalesce(e.gross,0) gross,coalesce(e.net,0) net,e.paid_at
  from gp.checkout_requests r
  left join lateral(select sum(amount) net,sum(amount) filter(where amount>0) gross,min(created) filter(where amount>0) paid_at from gp.checkout_events where request_id=r.id) e on true
  where r.seller=who)
 select jsonb_build_object('watch',true,
  'total',(select jsonb_build_object('orders',count(*) filter(where state='requested'),'cancelled',count(*) filter(where state='cancelled'),'asked',coalesce(sum(amount) filter(where state='requested'),0),
   'paid',count(*) filter(where gross>0),'gross',coalesce(sum(gross),0),'refunds',coalesce(sum(gross-net),0),'fee',(select coalesce(sum(platform),0) from gp.checkout_fees where seller=who)) from o),
  'months',coalesce((select jsonb_agg(to_jsonb(m) order by m.month desc) from (select to_char(created at time zone 'Asia/Seoul','YYYY-MM') as month,coalesce(sum(delta) filter(where delta>0),0) gross,coalesce(-sum(delta) filter(where delta<0),0) refunds,sum(platform) fee
   from gp.checkout_fees where seller=who group by 1) m),'[]'),
  'orders',coalesce((select jsonb_agg(z) from (select jsonb_build_object('id',o.id,'channel',o.channel,'place',o.place,'lines',(select coalesce(jsonb_agg(jsonb_build_object('label',l->>'label','qty',coalesce((l->>'qty')::int,1))),'[]') from jsonb_array_elements(o.lines) l),
    'amount',o.amount,'created',o.created,'state',o.state,'step',o.fulfillment,'carrier',o.carrier,'gross',o.gross,'back',o.gross-o.net,'paidAt',o.paid_at,'name',b.name,'email',b.email,
    'refunds',coalesce((select jsonb_agg(jsonb_build_object('amount',f.amount,'state',f.state,'reason',f.reason,'at',f.created) order by f.created desc) from gp.commerce_refunds f where f.request_id=o.id),'[]')) z
   from o left join gp.members b on b.id=o.buyer order by o.created desc limit 200) y),'[]'),
  'items',(select count(*) from gp.shop_items where seller=who and visible),
  'me',coalesce((select jsonb_agg(handle order by handle) from gp.me_sites where owner=who),'[]'),
  'payouts',coalesce((select jsonb_agg(jsonb_build_object('day',payday,'amount',amount,'state',state) order by payday desc) from (select * from gp.settle_payouts where seller=who order by payday desc limit 12) q),'[]'))
$$;
-- 고객 목록에 적을 합계. 결제가 확인된 금액에서 환불을 뺀 값이다.
create function gp.owner_watch_all() returns jsonb language sql stable security definer set search_path to '' as $$
 select jsonb_build_object('watch',true,'rows',coalesce(jsonb_agg(jsonb_build_object('who',seller,'month',m,'all',n)),'[]')) from (
  select seller,coalesce(sum(delta) filter(where to_char(created at time zone 'Asia/Seoul','YYYY-MM')=to_char(now() at time zone 'Asia/Seoul','YYYY-MM')),0) m,sum(delta) n from gp.checkout_fees group by seller) z
$$;
revoke all on function gp.owner_watch(uuid),gp.owner_watch_all() from public,anon,authenticated,service_role;
do $patch$
declare body text; a text:=$a$ if op='list' then
  d:=public.gp_checkout_manage_v1(sid,p);$a$; b text:=$b$ if op='list' and p?'member' then
  if admin is not true then raise exception 'owner only';end if;
  if p->>'member'='all' then return gp.owner_watch_all();end if;
  return gp.owner_watch((p->>'member')::uuid);
 end if;
 if op='list' then
  d:=public.gp_checkout_manage_v1(sid,p);$b$;
begin
 body:=pg_get_functiondef('public.gp_checkout_commerce_v1(text,jsonb)'::regprocedure);
 if (length(body)-length(replace(body,a,'')))/length(a)<>1 then raise exception 'unexpected function body';end if;
 execute replace(body,a,b);
end $patch$;
commit;

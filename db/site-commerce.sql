-- Additive seller fulfillment workflow. Does not fabricate a payment or write
-- checkout_events, fees, stock or balances. Apply only after isolated SQL tests.
begin;
alter table gp.checkout_requests
 add column if not exists fulfillment text not null default 'new'
 check (fulfillment in ('new','accepted','shipped','completed')),
 add column if not exists fulfillment_rev int not null default 0,
 add column if not exists carrier text,
 add column if not exists tracking text;
create or replace function public.gp_checkout_manage_v1(sid text,p jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid; admin boolean; o gp.checkout_requests; op text:=p->>'op';
 d jsonb; requests jsonb; gross bigint; net bigint; next text;
begin
 if length(p::text)>16000 then raise exception 'invalid';end if;
 select m.id,m.owner into actor,admin from gp.sessions s join gp.members m on s.member=m.id
 where s.digest=extensions.digest(sid,'sha256') and s.expires>now() and m.active and sid ~ '^[0-9a-f]{64}$';
 if actor is null then return '{"login":true}';end if;
 if op='list' then
  d:=public.gp_checkout_v2(sid,p);
  select coalesce(jsonb_agg(x||jsonb_build_object('fulfillment',r.fulfillment,'fulfillmentRev',r.fulfillment_rev,
   'carrier',r.carrier,'tracking',r.tracking,'paid',coalesce(e.net,0),'captured',coalesce(e.gross,0)>0) order by x->>'created' desc),'[]')
  into requests
  from jsonb_array_elements(d->'requests') z(x)
  join gp.checkout_requests r on r.id=(x->>'id')::uuid
  left join lateral(select sum(amount) net,sum(amount) filter(where amount>0) gross from gp.checkout_events where request_id=r.id)e on true
  where actor in (r.buyer,r.seller) or admin;
  return jsonb_set(d,'{requests}',requests);
 end if;
 if op not in ('sellerAccept','sellerReject','sellerShip','sellerComplete') then raise exception 'invalid';end if;
 select * into strict o from gp.checkout_requests where id=(p->>'id')::uuid and seller=actor and channel='shop' for update;
 if o.state<>'requested' or o.fulfillment_rev is distinct from (p->>'rev')::int then raise exception 'changed';end if;
 select coalesce(sum(amount) filter(where amount>0),0),coalesce(sum(amount),0) into gross,net from gp.checkout_events where request_id=o.id;
 if op='sellerAccept' then
  if o.fulfillment<>'new' then raise exception 'state';end if;
  next:='accepted';
 elsif op='sellerReject' then
  if gross<>0 or o.fulfillment not in ('new','accepted') then raise exception 'payment';end if;
  update gp.checkout_requests set state='cancelled',delivery=null,fulfillment_rev=fulfillment_rev+1 where id=o.id;
  return '{"ok":true}';
 elsif op='sellerShip' then
  -- A request is not a payment. Shipping requires captured exact amount and no refund.
  if gross<>o.amount or net<>o.amount or o.fulfillment<>'accepted'
     or length(trim(coalesce(p->>'carrier',''))) not between 1 and 40
     or coalesce(p->>'tracking','') !~ '^[A-Za-z0-9-]{4,60}$' then raise exception 'payment or shipping';end if;
  next:='shipped';
 elsif op='sellerComplete' then
  if o.fulfillment<>'shipped' or net<>o.amount then raise exception 'state';end if;
  next:='completed';
 end if;
 update gp.checkout_requests set fulfillment=next,fulfillment_rev=fulfillment_rev+1,
 carrier=case when op='sellerShip' then trim(p->>'carrier') else carrier end,
 tracking=case when op='sellerShip' then p->>'tracking' else tracking end where id=o.id;
 return '{"ok":true}';
end $$;
revoke all on function public.gp_checkout_manage_v1(text,jsonb) from public,anon,authenticated;
grant execute on function public.gp_checkout_manage_v1(text,jsonb) to service_role;
commit;

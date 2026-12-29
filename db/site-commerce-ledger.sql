-- Payment preparation. No live provider, payouts, card information or synthetic
-- production events. Only an independently verified provider adapter may later
-- be allowed to call the private stock/event functions.
begin;
create table gp.commerce_stock (
 request_id uuid not null references gp.checkout_requests(id), item_id uuid not null references gp.shop_items(id),
 qty int not null check(qty between 1 and 99), state text not null check(state in ('held','captured','released','returned','restock_pending')),
 primary key(request_id,item_id), created timestamptz not null default now()
);
create table gp.commerce_refunds (
 id uuid primary key default gen_random_uuid(),request_id uuid not null references gp.checkout_requests(id),
 amount bigint not null check(amount>0), state text not null default 'requested' check(state in ('requested','approved','rejected','completed')),
 reason text not null check(length(reason) between 1 and 200),created timestamptz not null default now(),
 event_id uuid unique references gp.checkout_events(id)
);
create unique index commerce_refund_open on gp.commerce_refunds(request_id) where state in ('requested','approved');
create index commerce_fees_month on gp.checkout_fees(seller,channel,created);
alter table gp.commerce_stock enable row level security;
alter table gp.commerce_refunds enable row level security;
revoke all on gp.commerce_stock,gp.commerce_refunds from public,anon,authenticated,service_role;
-- Reserve before the provider is contacted. Never assume a timed-out payment failed.
create function gp.commerce_hold_stock(oid uuid) returns void language plpgsql set search_path='' as $$
declare o gp.checkout_requests; x jsonb; i gp.shop_items; q int;
begin
 select * into strict o from gp.checkout_requests where id=oid for update;
 if o.channel<>'shop' or o.state<>'requested' or o.seller is null or exists(select 1 from gp.checkout_events where request_id=oid) then raise exception 'order state';end if;
 if exists(select 1 from gp.commerce_stock where request_id=oid and state='held') then return;end if;
 if exists(select 1 from gp.commerce_stock where request_id=oid) then raise exception 'stock already released';end if;
 if not exists(select 1 from jsonb_array_elements(o.lines) z where not coalesce((z->>'shipping')::boolean,false)) then raise exception 'empty order';end if;
 for x in select value from jsonb_array_elements(o.lines) where not coalesce((value->>'shipping')::boolean,false) order by value->>'id' loop
  q:=(x->>'qty')::int;
  select * into strict i from gp.shop_items where id=(x->>'id')::uuid and seller=o.seller and project=coalesce(o.cart_source,o.source) and visible for update;
  if q is null or q not between 1 and least(i.available,99) or i.price is distinct from (x->>'price')::int or i.label is distinct from x->>'label' then raise exception 'stock or price changed';end if;
  update gp.shop_items set available=available-q,rev=rev+1 where id=i.id;
  insert into gp.commerce_stock(request_id,item_id,qty,state) values(oid,i.id,q,'held');
 end loop;
end $$;
-- Only call after a definitive provider failure/no-payment result, never on a timeout.
create function gp.commerce_release_stock(oid uuid) returns void language plpgsql set search_path='' as $$
declare x gp.commerce_stock;
begin
 perform 1 from gp.checkout_requests where id=oid for update;
 if exists(select 1 from gp.checkout_events where request_id=oid) then raise exception 'provider capture exists';end if;
 for x in select * from gp.commerce_stock where request_id=oid and state='held' order by item_id for update loop
  update gp.shop_items set available=available+x.qty,rev=rev+1 where id=x.item_id and available<=100000-x.qty;
  update gp.commerce_stock set state=case when found then 'released' else 'restock_pending' end where request_id=oid and item_id=x.item_id;
 end loop;
 update gp.checkout_requests set state='cancelled',delivery=null where id=oid and state='requested';
end $$;
create function gp.commerce_protect_order() returns trigger language plpgsql set search_path='' as $$
begin
 if new.state='cancelled' and old.state<>'cancelled' and exists(select 1 from gp.commerce_stock where request_id=old.id and state='held') then raise exception 'payment confirmation pending';end if;
 if new.fulfillment='shipped' and old.fulfillment<>'shipped' and exists(select 1 from gp.commerce_refunds where request_id=old.id and state in ('requested','approved')) then raise exception 'refund review pending';end if;
 return new;
end $$;
create trigger commerce_protect_order before update of state,fulfillment on gp.checkout_requests for each row execute function gp.commerce_protect_order();
-- Keep existing fee curve and original capture base for refunds. New capture
-- volume is per Korean calendar month, per seller and channel. Refunds reduce
-- volume of the original capture month; the cash ledger uses event month.
create or replace function gp.checkout_post_event() returns trigger language plpgsql security definer set search_path='' as $$
declare o gp.checkout_requests; before_sum bigint; opening bigint; net bigint; charge bigint; x gp.commerce_stock; capture_month timestamptz; next_month timestamptz;
begin
 select * into strict o from gp.checkout_requests where id=new.request_id for update;
 if o.channel not in ('me','shop') or o.seller is null or o.state<>'requested' then raise exception 'invalid source';end if;
 perform pg_advisory_xact_lock(hashtextextended(o.seller::text||'/'||o.channel,9));
 select coalesce(sum(delta),0),min(base) into net,opening from gp.checkout_fees where request_id=o.id;
 if new.amount>0 then
  if opening is not null or new.amount<>o.amount then raise exception 'duplicate or invalid capture';end if;
  capture_month:=date_trunc('month',new.created at time zone 'Asia/Seoul') at time zone 'Asia/Seoul';
  next_month:=(date_trunc('month',new.created at time zone 'Asia/Seoul')+interval '1 month') at time zone 'Asia/Seoul';
  select coalesce(sum(f.delta),0) into before_sum from gp.checkout_fees f where f.seller=o.seller and f.channel=o.channel
   and exists(select 1 from gp.checkout_fees c where c.request_id=f.request_id and c.delta>0 and c.created>=capture_month and c.created<next_month);
  opening:=greatest(0,before_sum);
  if o.channel='shop' then
   if not exists(select 1 from gp.commerce_stock where request_id=o.id and state='held') then raise exception 'stock must be held before capture';end if;
   update gp.commerce_stock set state='captured' where request_id=o.id and state='held';
  end if;
 elsif opening is null or net+new.amount<0 then raise exception 'refund exceeds capture';end if;
 charge:=gp.checkout_fee(opening,net+new.amount)-gp.checkout_fee(opening,net);
 insert into gp.checkout_fees(event_id,seller,channel,request_id,base,delta,platform,created)
 values(new.id,o.seller,o.channel,o.id,opening,new.amount,charge,new.created);
 if new.amount<0 then
  update gp.commerce_refunds set state='completed',event_id=new.id where request_id=o.id and state='approved' and amount=-new.amount;
  -- Full cancellation before dispatch restores the original quantities once.
  -- Partial refunds and shipped returns need physical inspection, not auto-restock.
  if net+new.amount=0 and o.channel='shop' and o.fulfillment in ('new','accepted') then
   for x in select * from gp.commerce_stock where request_id=o.id and state='captured' order by item_id for update loop
    update gp.shop_items set available=available+x.qty,rev=rev+1 where id=x.item_id and available<=100000-x.qty;
    update gp.commerce_stock set state=case when found then 'returned' else 'restock_pending' end where request_id=o.id and item_id=x.item_id;
   end loop;
  end if;
 end if;
 return new;
end $$;
-- Idempotent trusted event insertion, private by design (no public RPC).
create function gp.commerce_record_event(oid uuid,won bigint,ref text) returns uuid language plpgsql set search_path='' as $$
declare e gp.checkout_events;
begin
 if won is null or won=0 or length(ref) not between 1 and 200 then raise exception 'invalid event';end if;
 insert into gp.checkout_events(request_id,amount,reference) values(oid,won,ref) on conflict(reference) do nothing returning * into e;
 if e.id is null then select * into strict e from gp.checkout_events where reference=ref;
  if e.request_id<>oid or e.amount<>won then raise exception 'reference conflict';end if;
 end if;
 return e.id;
end $$;
revoke all on function gp.commerce_hold_stock(uuid),gp.commerce_release_stock(uuid),gp.commerce_protect_order(),gp.commerce_record_event(uuid,bigint,text),gp.checkout_post_event() from public,anon,authenticated,service_role;
-- Seller/owner dashboard uses existing signed-session wrapper; no financial write
-- is reachable from the browser beyond requesting or approving a pending refund.
create function public.gp_checkout_commerce_v1(sid text,p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid; admin boolean; o gp.checkout_requests; r gp.commerce_refunds; op text:=p->>'op'; d jsonb; outrows jsonb; totals jsonb; net bigint; amount bigint;
begin
 if length(p::text)>16000 then raise exception 'invalid';end if;
 select m.id,m.owner into actor,admin from gp.sessions s join gp.members m on s.member=m.id
 where s.digest=extensions.digest(sid,'sha256') and s.expires>now() and m.active and sid ~ '^[0-9a-f]{64}$';
 if actor is null then return '{"login":true}';end if;
 if op='list' then
  d:=public.gp_checkout_manage_v1(sid,p);
  select coalesce(jsonb_agg(x||jsonb_build_object('refunds',coalesce((select jsonb_agg(jsonb_build_object('id',f.id,'amount',f.amount,'state',f.state,'reason',f.reason,'created',f.created) order by f.created desc) from gp.commerce_refunds f where f.request_id=req.id),'[]'),'stockHeld',exists(select 1 from gp.commerce_stock z where z.request_id=req.id and z.state='held'),'stockAttention',exists(select 1 from gp.commerce_stock z where z.request_id=req.id and z.state='restock_pending')) order by x->>'created' desc),'[]') into outrows
  from jsonb_array_elements(d->'requests') z(x) join gp.checkout_requests req on req.id=(x->>'id')::uuid where actor in(req.buyer,req.seller) or admin;
  select coalesce(jsonb_agg(to_jsonb(t) order by "month" desc,channel),'[]') into totals from (
   select to_char(date_trunc('month',f.created at time zone 'Asia/Seoul'),'YYYY-MM') as "month",f.channel,
   coalesce(sum(f.delta) filter(where f.delta>0),0) gross,coalesce(-sum(f.delta) filter(where f.delta<0),0) refunds,
   sum(f.platform) platform,sum(f.delta)-sum(f.platform) as before_pg
   from gp.checkout_fees f where f.seller=actor and f.created>=now()-interval '13 months' group by 1,2
  ) t;
  return jsonb_set(d,'{requests}',outrows)||jsonb_build_object('settlement',totals);
 end if;
 if op='refundRequest' then
  select * into strict o from gp.checkout_requests where id=(p->>'id')::uuid and actor in(buyer,seller) and state='requested' for update;
  select coalesce(sum(e.amount),0) into net from gp.checkout_events e where request_id=o.id;
  amount:=(p->>'amount')::bigint;
  if amount is null or amount not between 1 and net or length(trim(coalesce(p->>'reason',''))) not between 1 and 200 then raise exception 'invalid refund';end if;
  insert into gp.commerce_refunds(request_id,amount,reason) values(o.id,amount,trim(p->>'reason')) returning * into r;
  return jsonb_build_object('id',r.id,'state',r.state);
 elsif op='refundDecision' then
  -- Lock order first, same lock order as provider event trigger.
  select * into strict o from gp.checkout_requests where id=(select request_id from gp.commerce_refunds where id=(p->>'id')::uuid) and seller=actor for update;
  select * into strict r from gp.commerce_refunds where id=(p->>'id')::uuid and state='requested' for update;
  if p->'approve' is distinct from 'true'::jsonb and p->'approve' is distinct from 'false'::jsonb then raise exception 'decision';end if;
  select coalesce(sum(e.amount),0) into net from gp.checkout_events e where request_id=o.id;
  if (p->>'approve')::boolean and r.amount>net then raise exception 'refund changed';end if;
  update gp.commerce_refunds set state=case when (p->>'approve')::boolean then 'approved' else 'rejected' end where id=r.id;
  return '{"ok":true}';
 end if;
 raise exception 'invalid';
end $$;
revoke all on function public.gp_checkout_commerce_v1(text,jsonb) from public,anon,authenticated;
grant execute on function public.gp_checkout_commerce_v1(text,jsonb) to service_role;
commit;

begin;
alter table gp.checkout_fees add column if not exists shop_flat boolean not null default false;
create or replace function gp.checkout_post_event() returns trigger language plpgsql security definer set search_path='' as $$
declare o gp.checkout_requests; before_sum bigint; opening bigint; net bigint; charge bigint; x gp.commerce_stock;
begin
 select * into strict o from gp.checkout_requests where id=new.request_id for update;
 if o.channel not in ('me','shop') or o.seller is null or o.state<>'requested' then raise exception 'invalid source';end if;
 perform pg_advisory_xact_lock(hashtextextended(o.seller::text||'/'||o.channel,9));
 select coalesce(sum(delta),0),min(base) into net,opening from gp.checkout_fees where request_id=o.id;
 if new.amount>0 then
  if opening is not null or new.amount<>o.amount then raise exception 'duplicate or invalid capture';end if;
  select coalesce(sum(f.delta),0) into before_sum from gp.checkout_fees f where f.seller=o.seller and f.channel=o.channel;
  opening:=greatest(0,before_sum);
  if o.channel='shop' then
   if not exists(select 1 from gp.commerce_stock where request_id=o.id and state='held') then raise exception 'stock must be held before capture';end if;
   update gp.commerce_stock set state='captured' where request_id=o.id and state='held';
  end if;
 elsif opening is null or net+new.amount<0 then raise exception 'refund exceeds capture';end if;
 charge:=case when o.channel='shop' and (new.amount>0 or exists(select 1 from gp.checkout_fees f where f.request_id=o.id and f.delta>0 and f.shop_flat))
   then round((net+new.amount)::numeric*3/1000)::bigint-round(net::numeric*3/1000)::bigint
   else gp.checkout_fee(opening,net+new.amount)-gp.checkout_fee(opening,net) end;
 insert into gp.checkout_fees(event_id,seller,channel,request_id,base,delta,shop_flat,platform,created)
 values(new.id,o.seller,o.channel,o.id,opening,new.amount,o.channel='shop' and new.amount>0,charge,new.created);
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
commit;

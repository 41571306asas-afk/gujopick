-- Additive. No payment capture, wallet writes, stock changes or remittance.
create table gp.shop_items(
 id uuid primary key default gen_random_uuid(),seller uuid not null references gp.members(id),
 project text not null,label text not null check(length(label) between 1 and 80),
 price int not null check(price between 1 and 100000000),available int not null check(available between 0 and 100000),
 visible boolean not null default false,rev int not null default 1,created timestamptz default now()
);
create index shop_items_project on gp.shop_items(project,visible);
create table gp.checkout_requests(
 id uuid primary key default gen_random_uuid(),buyer uuid not null references gp.members(id),
 seller uuid references gp.members(id),channel text not null check(channel in ('main','me','shop')),
 source text not null, request_id uuid not null, lines jsonb not null,amount bigint not null check(amount between 1 and 1000000000),
 state text default 'requested' not null check(state in ('requested','cancelled')),
 created timestamptz default now() not null, unique(buyer,request_id)
);
create index checkout_seller on gp.checkout_requests(seller,created desc);
create unique index checkout_active on gp.checkout_requests(channel,source) where state='requested' and channel in ('main','me');
create table gp.checkout_events(
 id uuid primary key default gen_random_uuid(),request_id uuid not null references gp.checkout_requests(id),
 amount bigint not null check(amount<>0),reference text not null unique,created timestamptz not null default now()
);
alter table gp.shop_items enable row level security;
alter table gp.checkout_requests enable row level security;
alter table gp.checkout_events enable row level security;
revoke all on gp.shop_items,gp.checkout_requests,gp.checkout_events from public,anon,authenticated;
create function gp.checkout_fee(base bigint,won bigint) returns bigint language sql immutable strict set search_path='' as $$
 select round(sum(greatest(0,least(base::numeric+won,hi)-greatest(base,lo))*bps)/10000)::bigint
 from (values(0,10000000,350),(10000000,100000000,300),(100000000,1000000000,200),(1000000000,3000000000,150),(3000000000,1e30,100)) t(lo,hi,bps)
$$;
revoke all on function gp.checkout_fee(bigint,bigint) from public,anon,authenticated;
create function gp.checkout_site(keytext text) returns uuid language sql stable set search_path='' as $$
 select m.id from public.gp_studio_live_rows r join gp.members m on m.id::text=r.body->>'uid' and m.active
 where r.category='orders' and r.identity_key=keytext and r.body->>'kind'='service'
 and r.body->>'status'='정식 운영' and coalesce(r.body->>'paid','false') not in ('false','')
 and coalesce(r.body->>'test','false')='false' and r.body->'profile' is not null
 and coalesce((r.body->>'expired')::boolean,false)=false
$$;
revoke all on function gp.checkout_site(text) from public,anon,authenticated;
create function public.gp_checkout_v2(sid text, p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid; admin boolean; op text:=p->>'op'; ch text:=p->>'channel'; src text:=p->>'source';
 vendor uuid; l gp.me_letters; r gp.checkout_requests; i gp.shop_items; j jsonb; x jsonb; record_body jsonb;
 items jsonb:='[]'; total bigint:=0; qty int; prev bigint; result jsonb; k uuid;
begin
 if length(p::text)>16000 then raise exception 'invalid';end if;
 if op='store' then
  vendor:=gp.checkout_site(src);
  if vendor is null then return '{"error":"운영 중인 상점을 찾을 수 없습니다."}';end if;
  return jsonb_build_object('items',coalesce((select jsonb_agg(jsonb_build_object('id',id,'label',label,'price',price,'available',available,'rev',rev) order by created) from gp.shop_items where seller=vendor and project=src and visible),'[]'));
 end if;
 select m.id,m.owner into actor,admin from gp.sessions s join gp.members m on s.member=m.id
 where s.digest=extensions.digest(sid,'sha256') and s.expires>now() and m.active and sid ~ '^[0-9a-f]{64}$';
 if actor is null then return '{"login":true}';end if;
 if op='list' then
  return jsonb_build_object('admin',admin,
   'projects',coalesce((select jsonb_agg(jsonb_build_object('id',identity_key,'label',body1->>'shop')) from (select identity_key,a.body body1 from public.gp_studio_live_rows a where a.category='orders' and a.body->>'uid'=actor::text and gp.checkout_site(identity_key)=actor) z),'[]'),
   'main',coalesce((select jsonb_agg(jsonb_build_object('id',a.identity_key,'label',coalesce(a.body->>'service',a.body->>'plan'),'price',coalesce(a.body#>>'{quote,price}',a.body->>'price'),'status',a.body->>'status','renew',a.body#>>'{plan,price}','end',a.body#>>'{plan,end}','stop',a.body#>>'{plan,stop}')) from public.gp_studio_live_rows a where a.category in ('creditOrders','orders') and (a.category='creditOrders' or a.body->>'kind'='service') and a.body->>'uid'=actor::text and coalesce(a.body->>'test','false')='false' and (a.body->>'status'='입금 대기' or a.body?'plan')),'[]'),
   'catalog',coalesce((select jsonb_agg(to_jsonb(c) order by c.created desc) from gp.shop_items c where c.seller=actor),'[]'),
   'requests',coalesce((select jsonb_agg(to_jsonb(t)) from (select a.id,a.channel,a.amount,a.lines,a.created,case when a.channel='me' and not exists(select 1 from gp.me_letters ml where ml.id::text=a.source and ml.status<>'cancelled') then 'cancelled' else a.state end state,a.buyer=actor mine,a.seller=actor selling from gp.checkout_requests a where a.buyer=actor or a.seller=actor or admin order by created desc limit 150)t),'[]'),
   'volume',(select jsonb_build_object('me',coalesce(sum(e.amount) filter(where a.channel='me'),0),'shop',coalesce(sum(e.amount) filter(where a.channel='shop'),0)) from gp.checkout_events e join gp.checkout_requests a on a.id=e.request_id where a.seller=actor));
 end if;
 if op='save' then
  if gp.checkout_site(src) is distinct from actor or coalesce(trim(p->>'label'),'')='' or jsonb_typeof(p->'visible') is distinct from 'boolean' then raise exception 'invalid';end if;
  perform pg_advisory_xact_lock(hashtextextended(actor::text,1));
  if p->>'id' is null then
   if (select count(*) from gp.shop_items where seller=actor)>=200 then raise exception 'limit';end if;
   insert into gp.shop_items(seller,project,label,price,available,visible) values(actor,src,trim(p->>'label'),(p->>'price')::int,(p->>'available')::int,(p->>'visible')::boolean) returning * into i;
  else
   update gp.shop_items set label=trim(p->>'label'),price=(p->>'price')::int,available=(p->>'available')::int,visible=(p->>'visible')::boolean,rev=rev+1 where id=(p->>'id')::uuid and seller=actor and project=src and rev=(p->>'rev')::int returning * into strict i;
  end if;
  return jsonb_build_object('id',i.id);
 end if;
 if op='cancel' then
  update gp.checkout_requests set state='cancelled' where id=(p->>'id')::uuid and buyer=actor and state='requested' and channel='shop' and not exists(select 1 from gp.checkout_events where request_id=gp.checkout_requests.id) returning * into strict r;
  return jsonb_build_object('id',r.id);
 end if;
 if op is null or op not in ('quote','request') then raise exception 'invalid';end if;
 if op='request' then
  perform pg_advisory_xact_lock(hashtextextended(actor::text,2));
  k:=(p->>'key')::uuid;
  select * into r from gp.checkout_requests where buyer=actor and request_id=k;
  if found then
   if r.channel is distinct from ch or r.amount is distinct from (p->>'amount')::bigint or r.lines is distinct from p->'expected' then raise exception 'conflict';end if;
   return jsonb_build_object('id',r.id,'state',r.state);
  end if;
  if (select count(*) from gp.checkout_requests where buyer=actor and created>now()-interval '1 hour')>=30 then raise exception 'limit';end if;
 end if;
 if ch='main' then
  select a.body into strict record_body from public.gp_studio_live_rows a where a.category in ('orders','creditOrders') and (a.category='creditOrders' or a.body->>'kind'='service' and a.body?'contract') and a.identity_key=src and a.body->>'uid'=actor::text and a.body->>'status'='입금 대기' and coalesce(a.body->>'paid','false')='false' and coalesce(a.body->>'test','false')='false' for share;
  total:=coalesce(record_body#>>'{quote,price}',record_body->>'price')::bigint;
  items:=jsonb_build_array(jsonb_build_object('label',coalesce(record_body->>'service',record_body->>'plan'),'qty',1,'price',total,'id',src));
  -- Existing accepted contract/credit order is the sole primary record.
  if op='request' then raise exception 'existing';end if;
  result:=(select jsonb_build_object('bank',a.body->>'bank','account',a.body->>'account','holder',a.body->>'holder','code',record_body->>'bankCode') from public.gp_studio_live_rows a where a.category='_meta' and a.identity_key='bank' and (record_body?'bankCode' or record_body?'profile'));
 elsif ch='me' then
  select a.* into strict l from gp.me_letters a join gp.me_sites s on a.site=s.site and s.visible join gp.members m on s.owner=m.id and m.active
   where src ~ '^[a-f0-9]{64}$' and a.receipt=extensions.digest(src,'sha256') and a.kind in ('digital','vod','goods','reservation') and a.status='new' and a.payment_ref is null and a.stripe_session is null and a.created>now()-interval '30 days'
   and exists(select 1 from jsonb_array_elements(s.doc->'blocks') b where b->>'id'=a.block and b->>'kind'=a.kind and coalesce(b#>>'{data,url}','')='' and not coalesce((b->>'hidden')::boolean,false)) for share of a,s;
  select owner into strict vendor from gp.me_sites where site=l.site;
  src:=l.id::text; total:=(l.payload->>'amount')::bigint;
  items:=jsonb_build_array(jsonb_build_object('id',src,'label',l.label,'qty',coalesce((l.payload->>'qty')::int,1),'lineTotal',total));
 elsif ch='shop' then
  vendor:=gp.checkout_site(src);
  if vendor is null or jsonb_array_length(p->'items') not between 1 and 30 then raise exception 'cart';end if;
  for j in select value from jsonb_array_elements(p->'items') order by value->>'id' loop
   select * into strict i from gp.shop_items where id=(j->>'id')::uuid and seller=vendor and project=src and visible for share;
   qty:=(j->>'qty')::int;
   if qty is null or qty not between 1 and least(i.available,99) or items @> jsonb_build_array(jsonb_build_object('id',i.id)) then raise exception 'stock';end if;
   total:=total+i.price::bigint*qty;
   items:=items||jsonb_build_array(jsonb_build_object('id',i.id,'label',i.label,'price',i.price,'qty',qty,'rev',i.rev));
  end loop;
 else raise exception 'invalid channel';end if;
 if total is null or total not between 1 and 1000000000 or vendor=actor then raise exception 'invalid amount';end if;
 if op='quote' then return jsonb_build_object('lines',items,'amount',total,'deposit',result);end if;
 if p->'consent' is distinct from 'true'::jsonb or (p->>'amount')::bigint is distinct from total or p->'expected' is distinct from items then raise exception 'changed';end if;
 if ch='me' then
  select * into r from gp.checkout_requests where channel=ch and source=src and state='requested';
  if found then
   if r.buyer<>actor then raise exception 'conflict';end if;
   return jsonb_build_object('id',r.id,'state',r.state);
  end if;
 end if;
 insert into gp.checkout_requests(buyer,seller,channel,source,request_id,lines,amount) values(actor,vendor,ch,src,k,items,total) returning * into r;
 return jsonb_build_object('id',r.id,'state',r.state);
end $$;
revoke all on function public.gp_checkout_v2(text,jsonb) from public,anon,authenticated;
grant execute on function public.gp_checkout_v2(text,jsonb) to service_role;
-- Only a separately approved capture / refund processor can append these events.
create table gp.checkout_fees(
 event_id uuid primary key references gp.checkout_events(id),seller uuid not null,channel text not null,
 request_id uuid not null references gp.checkout_requests(id),base bigint not null,delta bigint not null,
 shop_flat boolean not null default false,platform bigint not null,created timestamptz not null default now()
);
alter table gp.checkout_fees enable row level security;
revoke all on gp.checkout_fees from public,anon,authenticated;
create index checkout_fee_account on gp.checkout_fees(seller,channel);
create function gp.checkout_post_event() returns trigger language plpgsql security definer set search_path='' as $$
declare o gp.checkout_requests;before_sum bigint;opening bigint;net bigint;charge bigint;
begin
 select * into strict o from gp.checkout_requests where id=new.request_id for update;
 if o.channel not in ('me','shop') or o.seller is null or o.state<>'requested' then raise exception 'invalid source';end if;
 perform pg_advisory_xact_lock(hashtextextended(o.seller::text||'/'||o.channel,9));
 select coalesce(sum(delta),0) into before_sum from gp.checkout_fees where seller=o.seller and channel=o.channel;
 select coalesce(sum(delta),0),min(base) into net,opening from gp.checkout_fees where request_id=o.id;
 if new.amount>0 then
  if opening is not null or new.amount<>o.amount then raise exception 'duplicate or invalid capture';end if;
  opening:=before_sum;
 elsif net+new.amount<0 then raise exception 'refund exceeds capture';end if;
 charge:=case when o.channel='shop' and (new.amount>0 or exists(select 1 from gp.checkout_fees f where f.request_id=o.id and f.delta>0 and f.shop_flat))
   then round((net+new.amount)::numeric*3/1000)::bigint-round(net::numeric*3/1000)::bigint
   else gp.checkout_fee(opening,net+new.amount)-gp.checkout_fee(opening,net) end;
 insert into gp.checkout_fees(event_id,seller,channel,request_id,base,delta,shop_flat,platform)
 values(new.id,o.seller,o.channel,o.id,opening,new.amount,o.channel='shop' and new.amount>0,charge);
 return new;
end $$;
revoke all on function gp.checkout_post_event() from public,anon,authenticated;
create trigger checkout_post after insert on gp.checkout_events for each row execute function gp.checkout_post_event();

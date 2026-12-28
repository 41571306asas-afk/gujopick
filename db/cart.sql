alter table gp.shop_items add column photo text not null default '',add column description text not null default '';
alter table gp.checkout_requests add column delivery jsonb,add column cart_source text;
create table gp.freight(seller uuid references gp.members(id), channel text check(channel in ('me','shop')), source text, fee int not null check(fee between 0 and 1000000), threshold int not null check(threshold between 0 and 1000000000),primary key(seller,channel,source));
-- Temporary, staff-provisioned test stores. No paid contract or public listing.
create table gp.test_store(project text primary key check(project like 'QA-%'),seller uuid references gp.members(id),buyer uuid references gp.members(id),expires timestamptz not null);
alter table gp.freight enable row level security;
alter table gp.test_store enable row level security;
revoke all on gp.test_store,gp.freight from anon,authenticated,public;
create index checkout_delivery_expiry on gp.checkout_requests(created) where delivery is not null;
create or replace function public.gp_checkout_v2(sid text, p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid; admin boolean; op text:=p->>'op'; ch text:=p->>'channel'; src text:=p->>'source';
 vendor uuid; l gp.me_letters; r gp.checkout_requests; i gp.shop_items; j jsonb; x jsonb; record_body jsonb;
 items jsonb:='[]'; total bigint:=0; qty int; prev bigint; result jsonb; k uuid;
 cart boolean:=coalesce(p->>'cart'='v3',false); policy gp.freight; freight int; catalog jsonb; addr jsonb; block jsonb; siteid uuid; src0 text:=src;
begin
 if length(p::text)>16000 then raise exception 'invalid';end if;
 select m.id,m.owner into actor,admin from gp.sessions s join gp.members m on s.member=m.id
 where s.digest=extensions.digest(sid,'sha256') and s.expires>now() and m.active and sid ~ '^[0-9a-f]{64}$';
 if ch='shop' or op in ('save','store') and ch is null then
  vendor:=gp.checkout_site(src);
  if vendor is null then select t.seller into vendor from gp.test_store t where project=src and actor in (t.seller,t.buyer) and expires>now();end if;
 elsif ch='me' and cart then
  select s.owner,s.site into vendor,siteid from gp.me_sites s join gp.members m on s.owner=m.id and m.active where s.handle=src and s.visible for share of s;
 end if;
 if op='store' or (cart and op in ('quote','request','save')) then
  if vendor is null then return '{"error":"운영 중인 상점을 찾을 수 없습니다."}';end if;
  if cart and op='save' and p?'fee' then
   if actor is distinct from vendor then raise exception 'seller';end if;
   insert into gp.freight values(actor,ch,src,(p->>'fee')::int,(p->>'threshold')::int)
   on conflict(seller,channel,source) do update set fee=excluded.fee,threshold=excluded.threshold;
   return '{"ok":true}';
  end if;
  select * into policy from gp.freight where seller=vendor and channel=coalesce(ch,'shop') and source=src for share;
  if ch='me' then
   select jsonb_agg(jsonb_build_object('id',b->>'id','label',b->>'label','price',(b#>>'{data,price}')::int,
    'photo',b#>>'{data,photo}','description',b#>>'{data,description}','options',coalesce(nullif(b#>'{data,options}','null'),'[]'),'rev',s.rev,
    'available',greatest(0,coalesce((b#>>'{data,stock}')::int,99)-coalesce(u.used,0))) order by n)
   into catalog from gp.me_sites s cross join lateral jsonb_array_elements(s.doc->'blocks') with ordinality a(b,n)
   left join gp.me_stock_used u on u.site=s.site and u.block=b->>'id'
   where s.site=siteid and b->>'kind'='goods' and b->>'hidden'='false' and coalesce(b#>>'{data,url}','')=''
   and coalesce(b#>>'{data,promo}','')='' and coalesce(jsonb_array_length(b#>'{data,extra}'),0)=0
   and coalesce((b#>>'{data,price}')::int,0)>0 and coalesce((b->>'from')::bigint,0)<=extract(epoch from now())*1000
   and coalesce((b->>'until')::bigint,9999999999999)>extract(epoch from now())*1000;
  elsif op='store' then
   select jsonb_agg(jsonb_build_object('id',id,'label',label,'price',price,'available',available,'rev',rev,'photo',photo,'description',description) order by created,id) into catalog from gp.shop_items where seller=vendor and project=src and visible;
  end if;
  if op='store' then return jsonb_build_object('items',coalesce(catalog,'[]'),'fee',policy.fee,'threshold',policy.threshold);end if;
 end if;
 if actor is null then return '{"login":true}';end if;
 if op='list' then
  return jsonb_build_object('admin',admin,
   'stores',coalesce((select jsonb_agg(handle) from gp.me_sites where owner=actor and visible),'[]'),
   'policies',coalesce((select jsonb_agg(to_jsonb(f)) from gp.freight f where seller=actor),'[]'),
   'projects',coalesce((select jsonb_agg(jsonb_build_object('id',identity_key,'label',body1->>'shop')) from (select identity_key,a.body body1 from public.gp_studio_live_rows a where a.category='orders' and a.body->>'uid'=actor::text and gp.checkout_site(identity_key)=actor) z),'[]')||coalesce((select jsonb_agg(jsonb_build_object('id',project,'label','비공개 테스트')) from gp.test_store where seller=actor and expires>now()),'[]'),
   'main',coalesce((select jsonb_agg(jsonb_build_object('id',a.identity_key,'label',coalesce(a.body->>'service',a.body->>'plan'),'price',coalesce(a.body#>>'{quote,price}',a.body->>'price'),'status',a.body->>'status','renew',a.body#>>'{plan,price}','end',a.body#>>'{plan,end}','stop',a.body#>>'{plan,stop}')) from public.gp_studio_live_rows a where a.category in ('creditOrders','orders') and (a.category='creditOrders' or a.body->>'kind'='service') and a.body->>'uid'=actor::text and coalesce(a.body->>'test','false')='false' and (a.body->>'status'='입금 대기' or a.body?'plan')),'[]'),
   'catalog',coalesce((select jsonb_agg(to_jsonb(c) order by c.created desc) from gp.shop_items c where c.seller=actor),'[]'),
   'requests',coalesce((select jsonb_agg(to_jsonb(t)) from (select a.id,a.channel,a.amount,a.lines,a.created,case when a.created>now()-interval '30 days' and a.state='requested' and actor in (a.seller,a.buyer) then a.delivery end delivery, a.cart_source,case when a.channel='me' and a.cart_source is null and not exists(select 1 from gp.me_letters ml where ml.id::text=a.source and ml.status<>'cancelled') then 'cancelled' else a.state end state,a.buyer=actor mine,a.seller=actor selling from gp.checkout_requests a where a.buyer=actor or a.seller=actor or admin order by created desc limit 150)t),'[]'),
   'volume',(select jsonb_build_object('me',coalesce(sum(e.amount) filter(where a.channel='me'),0),'shop',coalesce(sum(e.amount) filter(where a.channel='shop'),0)) from gp.checkout_events e join gp.checkout_requests a on a.id=e.request_id where a.seller=actor));
 end if;
 if op='save' then
  if coalesce(ch,'shop')<>'shop' or vendor is distinct from actor or coalesce(trim(p->>'label'),'')='' or jsonb_typeof(p->'visible') is distinct from 'boolean' then raise exception 'invalid';end if;
  perform pg_advisory_xact_lock(hashtextextended(actor::text,1));
  if p->>'id' is null then
   if (select count(*) from gp.shop_items where seller=actor)>=200 then raise exception 'limit';end if;
   insert into gp.shop_items(seller,project,label,price,available,visible) values(actor,src,trim(p->>'label'),(p->>'price')::int,(p->>'available')::int,(p->>'visible')::boolean) returning * into i;
  else
   update gp.shop_items set label=trim(p->>'label'),price=(p->>'price')::int,available=(p->>'available')::int,visible=(p->>'visible')::boolean,rev=rev+1 where id=(p->>'id')::uuid and seller=actor and project=src and rev=(p->>'rev')::int returning * into strict i;
  end if;
  if length(p->>'description')>2000 or length(p->>'photo')>1800 or coalesce(p->>'photo','') !~ '^(https://[^[:space:]]+|/assets/[^[:space:]]+|)$' then raise exception 'detail';end if;
  update gp.shop_items set photo=coalesce(p->>'photo',photo),description=coalesce(p->>'description',description) where id=i.id;
  return jsonb_build_object('id',i.id);
 end if;
 if op='cancel' then
  update gp.checkout_requests set state='cancelled',delivery=null where id=(p->>'id')::uuid and buyer=actor and state='requested' and (channel='shop' or cart_source is not null) and not exists(select 1 from gp.checkout_events where request_id=gp.checkout_requests.id) returning * into strict r;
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
 elsif ch='me' and cart then
  if jsonb_typeof(p->'items') is distinct from 'array' or jsonb_array_length(p->'items') not between 1 and 30 then raise exception 'cart';end if;
  for j in select value from jsonb_array_elements(p->'items') order by value->>'id' loop
   select value into strict block from jsonb_array_elements(catalog) where value->>'id'=j->>'id';
   qty:=(j->>'qty')::int;
   if qty is null or qty not between 1 and least(99,(block->>'available')::int) or items @> jsonb_build_array(jsonb_build_object('id',j->>'id')) then raise exception 'qty';end if;
   if jsonb_array_length(block->'options')>0 and not coalesce((block->'options') ? (j->>'choice'),false) then raise exception 'option';end if;
   items:=items||jsonb_build_array(jsonb_build_object('id',j->>'id','qty',qty,'price',block->'price','rev',block->'rev','label',(block->>'label')||case when jsonb_array_length(block->'options')>0 then ' · '||(j->>'choice') else '' end));
   total:=total+qty*(block->>'price')::bigint;
  end loop;
  src:='cart-'||gen_random_uuid();
 elsif ch='me' then
  select a.* into strict l from gp.me_letters a join gp.me_sites s on a.site=s.site and s.visible join gp.members m on s.owner=m.id and m.active
   where src ~ '^[a-f0-9]{64}$' and a.receipt=extensions.digest(src,'sha256') and a.kind in ('digital','vod','goods','reservation') and a.status='new' and a.payment_ref is null and a.stripe_session is null and a.created>now()-interval '30 days'
   and exists(select 1 from jsonb_array_elements(s.doc->'blocks') b where b->>'id'=a.block and b->>'kind'=a.kind and coalesce(b#>>'{data,url}','')='' and not coalesce((b->>'hidden')::boolean,false)) for share of a,s;
  select owner into strict vendor from gp.me_sites where site=l.site;
  src:=l.id::text; total:=(l.payload->>'amount')::bigint;
  items:=jsonb_build_array(jsonb_build_object('id',src,'label',l.label,'qty',coalesce((l.payload->>'qty')::int,1),'lineTotal',total));
 elsif ch='shop' then
  if not cart and (src like 'QA-%' or exists(select 1 from gp.freight where seller=vendor and channel='shop' and source=src)) then raise exception 'refresh';end if;
  if vendor is null or jsonb_typeof(p->'items') is distinct from 'array' or jsonb_array_length(p->'items') not between 1 and 30 then raise exception 'cart';end if;
  for j in select value from jsonb_array_elements(p->'items') order by value->>'id' loop
   select * into strict i from gp.shop_items where id=(j->>'id')::uuid and seller=vendor and project=src and visible for share;
   qty:=(j->>'qty')::int;
   if qty is null or qty not between 1 and least(i.available,99) or items @> jsonb_build_array(jsonb_build_object('id',i.id)) then raise exception 'stock';end if;
   total:=total+i.price::bigint*qty;
   items:=items||jsonb_build_array(jsonb_build_object('id',i.id,'label',i.label,'price',i.price,'qty',qty,'rev',i.rev));
  end loop;
 else raise exception 'invalid channel';end if;
 if cart and ch in ('shop','me') then
  if policy.fee is null then return '{"error":"판매자가 배송비를 설정한 후 주문할 수 있습니다."}';end if;
  freight:=case when policy.threshold>0 and total>=policy.threshold then 0 else policy.fee end;
  items:=items||jsonb_build_array(jsonb_build_object('label','배송비','price',freight,'qty',1,'shipping',true));
  total:=total+freight;
  if op='request' then
   addr:=p->'delivery';
   if not coalesce(length(trim(addr->>'name')) between 1 and 40 and addr->>'phone' ~ '^0[0-9]{8,10}$' and addr->>'zip' ~ '^[0-9]{5}$' and length(trim(addr->>'street')) between 5 and 150 and length(addr->>'detail')<=100,false) then raise exception 'delivery';end if;
   addr:=jsonb_build_object('name',addr->>'name','phone',addr->>'phone','zip',addr->>'zip','street',addr->>'street','detail',addr->>'detail');
  end if;
 end if;
 if total is null or total not between 1 and 1000000000 or vendor=actor then raise exception 'invalid amount';end if;
 if op='quote' then return jsonb_build_object('lines',items,'amount',total,'deposit',result);end if;
 if p->'consent' is distinct from 'true'::jsonb or (p->>'amount')::bigint is distinct from total or p->'expected' is distinct from items then raise exception 'changed';end if;
 if ch='me' and not cart then
  select * into r from gp.checkout_requests where channel=ch and source=src and state='requested';
  if found then
   if r.buyer<>actor then raise exception 'conflict';end if;
   return jsonb_build_object('id',r.id,'state',r.state);
  end if;
 end if;
 insert into gp.checkout_requests(buyer,seller,channel,source,request_id,lines,amount,delivery,cart_source) values(actor,vendor,ch,src,k,items,total,addr,case when addr is not null then src0 end) returning * into r;
 return jsonb_build_object('id',r.id,'state',r.state);
end $$;
revoke all on function public.gp_checkout_v2(text,jsonb) from public,anon,authenticated;
grant execute on function public.gp_checkout_v2(text,jsonb) to service_role;
select cron.schedule('gp-cart-address-expiry','17 * * * *',$job$update gp.checkout_requests set delivery=null where delivery is not null and created<=now()-interval '30 days'$job$);
-- Extend only the public read projection. Sellers opt in when saving freight.
do $patch$
declare
 original text:=pg_get_functiondef('public.gp_me(text,text,text,jsonb,bigint)'::regprocedure);
 marker text:=$before$rowdata.doc||jsonb_build_object('verifiedDomain',$before$;
 replacement text:=$after$rowdata.doc||jsonb_build_object('cartEnabled',exists(select 1 from gp.freight f where f.seller=rowdata.owner and f.channel='me' and f.source=rowdata.handle),'verifiedDomain',$after$;
begin
 if strpos(original,marker)=0 then raise exception 'ME projection changed';end if;
 execute replace(original,marker,replacement);
end $patch$;

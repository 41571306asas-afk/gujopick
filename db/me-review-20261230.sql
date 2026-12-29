-- 구조픽 ME 구매 후기와 구매 수. 산 사람만 접수증 주소로 쓰고, 판매자는 답글과 가리기만 할 수 있다.
-- 되돌리기: db/me-review-20261230-rollback.sql
begin;
create table gp.me_reviews(
 id uuid primary key default gen_random_uuid(),
 site uuid not null references gp.me_sites(site) on delete cascade,
 block text not null,kind text not null,label text not null,
 letter uuid not null unique,receipt bytea not null, -- 접수 기록이 30일 뒤 지워져도 쓴 사람이 자기 후기를 찾아 지울 수 있게 접수증의 해시를 남긴다
 name text not null,stars smallint not null check(stars between 1 and 5),
 body text not null check(length(body) between 2 and 500),choice text not null default '',
 paid boolean not null default false,          -- 카드 결제가 확인된 주문인지
 reply text,replied timestamptz,
 hidden boolean not null default false,        -- 판매자가 글을 가렸는지. 별점 평균에는 그대로 들어간다
 created timestamptz not null default now(),updated timestamptz not null default now());
create index me_reviews_block on gp.me_reviews(site,block,created desc);create index me_reviews_receipt on gp.me_reviews(receipt);
alter table gp.me_reviews enable row level security;
revoke all on gp.me_reviews from public,anon,authenticated,service_role;

-- 접수증 주소로 찾은 주문. 후기를 쓸 수 있는지도 함께 정한다
create function gp.me_review_slip(token text) returns table(site uuid,letter uuid,handle text,block text,kind text,label text,choice text,paid boolean,ok boolean,why text) language plpgsql stable set search_path to '' as $$
declare k bytea; l gp.me_letters; o gp.settle_orders; s gp.me_sites; b jsonb; day date:=(now() at time zone 'Asia/Seoul')::date;
begin
 if coalesce(token,'') !~ '^[a-f0-9]{64}$' then return;end if;
 k:=extensions.digest(token,'sha256');
 select * into l from gp.me_letters x where x.receipt=k;
 select * into o from gp.settle_orders x where x.receipt=k and x.paid_at is not null;
 if l.id is null and o.id is null then return;end if;
 select * into s from gp.me_sites x where x.site=coalesce(l.site,o.site);
 if s.site is null then return;end if;
 site:=s.site;letter:=coalesce(l.id,o.letter);handle:=s.handle;block:=coalesce(l.block,o.block);kind:=coalesce(l.kind,o.kind);label:=coalesce(l.label,o.label);choice:=case when kind='reservation' then '' else coalesce(l.payload->>'choice','') end;
 paid:=case when o.id is not null then coalesce((select sum(e.amount) from gp.checkout_events e where e.request_id=o.id),0)>0 else l.stripe_session is not null end;
 ok:=false;why:='';
 select z into b from jsonb_array_elements(s.doc->'blocks') z where z->>'id'=block;
 if kind not in('goods','digital','vod','reservation') or b is null or b#>>'{data,reviews}'='false' or not s.visible then why:='off';
 elsif o.id is not null and not paid then why:='환불된 주문에는 후기를 쓸 수 없어요.';
 elsif not paid and coalesce(l.status,'') not in('active','done') then why:=case when l.status='cancelled' then '취소된 주문이에요.' else '판매자가 주문을 확인한 뒤에 쓸 수 있어요.' end;
 elsif kind='reservation' and coalesce(nullif(l.payload->>'date','')::date,o.use_day,day)>day then why:='이용한 뒤에 쓸 수 있어요.';
 elsif coalesce(o.paid_at,l.created)<now()-interval '180 days' then why:='후기를 쓸 수 있는 기간이 지났어요.';
 else ok:=true;end if;
 return next;
end $$;

create function public.gp_me_reviews(op text,sid text,h text,d jsonb,v bigint default 0) returns jsonb language plpgsql security definer set search_path to '' as $function$
declare s gp.me_sites; x record; r gp.me_reviews; actor uuid; b jsonb; n int; page int;
begin
 if op='sum' then -- 상품 카드에 보일 별점과 구매 수
  select a.* into s from gp.me_sites a join gp.members m on m.id=a.owner and m.active where a.handle=h and a.visible;
  if not found then return '{}';end if;
  return jsonb_build_object('stars',coalesce((select jsonb_object_agg(q.block,jsonb_build_array(q.n,q.avg)) from (select t.block,count(*) n,round(avg(t.stars),1) avg from gp.me_reviews t where t.site=s.site and exists(select 1 from jsonb_array_elements(s.doc->'blocks') z where z->>'id'=t.block and z#>>'{data,reviews}' is distinct from 'false') group by 1) q),'{}'),
   'sold',coalesce((select jsonb_object_agg(q.block,q.n) from (select o.block,count(*) n from gp.settle_orders o where o.site=s.site and o.paid_at is not null and exists(select 1 from jsonb_array_elements(s.doc->'blocks') z where z->>'id'=o.block and z#>>'{data,sold}'='true') and (select coalesce(sum(e.amount),0) from gp.checkout_events e where e.request_id=o.id)>0 group by 1) q),'{}'));
 elsif op='look' then
  select a.* into s from gp.me_sites a join gp.members m on m.id=a.owner and m.active where a.handle=h and a.visible;
  select z into b from jsonb_array_elements(s.doc->'blocks') z where z->>'id'=d->>'block' and z->>'hidden'='false';
  if s.site is null or b is null or b#>>'{data,reviews}'='false' then return '{"off":true}';end if;
  page:=least(greatest(coalesce((d->>'page')::int,0),0),500);
  return jsonb_build_object('count',(select count(*) from gp.me_reviews t where t.site=s.site and t.block=d->>'block'),
   'avg',(select round(avg(t.stars),1) from gp.me_reviews t where t.site=s.site and t.block=d->>'block'),
   'spread',(select jsonb_agg((select count(*) from gp.me_reviews t where t.site=s.site and t.block=d->>'block' and t.stars=k) order by k desc) from generate_series(1,5) k),
   'hidden',(select count(*) from gp.me_reviews t where t.site=s.site and t.block=d->>'block' and t.hidden),
   'rows',coalesce((select jsonb_agg(to_jsonb(q)) from (select t.id,t.name,t.stars,t.body,t.choice,t.paid,t.reply,t.created from gp.me_reviews t where t.site=s.site and t.block=d->>'block' and not t.hidden order by t.created desc,t.id offset page*10 limit 10) q),'[]'));
 elsif op in('slip','write','drop') then -- 접수증 주소를 가진 손님
  select * into x from gp.me_review_slip(d->>'token');
  select * into r from gp.me_reviews where letter=x.letter or receipt=extensions.digest(coalesce(d->>'token',''),'sha256') limit 1;
  if x.site is null then
   if r.id is null then return case op when 'slip' then '{"off":true}'::jsonb else '{"error":"주문을 찾을 수 없어요."}'::jsonb end;end if;
   if op='slip' then return jsonb_build_object('ok',false,'old',true,'label',r.label,'mine',jsonb_build_object('stars',r.stars,'body',r.body,'name',r.name,'reply',r.reply,'hidden',r.hidden));end if;
   if op='write' then return '{"error":"주문 기록이 지워져 고칠 수 없어요. 지우기는 할 수 있어요."}';end if;
  end if;
  if op='slip' then
   if x.why='off' and r.id is null then return '{"off":true}';end if;
   return jsonb_build_object('ok',x.ok or r.id is not null and x.why<>'off','why',case when x.why<>'off' then x.why end,'label',x.label,'handle',x.handle,'mine',case when r.id is not null then jsonb_build_object('stars',r.stars,'body',r.body,'name',r.name,'reply',r.reply,'hidden',r.hidden) end);
  end if;
  if op='drop' then delete from gp.me_reviews where id=r.id;return jsonb_build_object('ok',found);end if;
  if not x.ok and (r.id is null or x.why='off') then return jsonb_build_object('error',case when x.why='off' then '지금은 후기를 받지 않는 상품이에요.' else x.why end);end if;
  if coalesce((d->>'stars')::int,0) not between 1 and 5 or length(coalesce(d->>'body','')) not between 2 and 500 or length(coalesce(d->>'name','')) not between 1 and 24 then return '{"error":"별점과 후기 내용을 확인해 주세요."}';end if;
  insert into gp.me_reviews as t(site,block,kind,label,letter,receipt,name,stars,body,choice,paid) values(x.site,x.block,x.kind,x.label,x.letter,extensions.digest(d->>'token','sha256'),d->>'name',(d->>'stars')::int,d->>'body',x.choice,x.paid)
  on conflict(letter) do update set name=excluded.name,stars=excluded.stars,body=excluded.body,paid=t.paid or excluded.paid,updated=now();
  return jsonb_build_object('ok',true,'noticeId',case when r.id is null then (select l.id from gp.me_letters l where l.id=x.letter) end);
 end if;

 select m.id into actor from gp.sessions c join gp.members m on c.member=m.id where c.digest=extensions.digest(sid,'sha256') and c.expires>now() and m.active and sid ~ '^[0-9a-f]{64}$';
 if actor is null then return '{"login":true}';end if;
 select a.* into s from gp.me_sites a left join gp.me_team t on t.site=a.site and t.member=actor where a.handle=h and (a.owner=actor or t.level='editor' and gp.pick_level(a.owner)=2);
 if not found then return '{"error":"소유자만 이용할 수 있어요."}';end if;
 if op='desk' then
  page:=least(greatest(coalesce((d->>'page')::int,0),0),500);
  return jsonb_build_object('count',(select count(*) from gp.me_reviews t where t.site=s.site),'avg',(select round(avg(t.stars),1) from gp.me_reviews t where t.site=s.site),'wait',(select count(*) from gp.me_reviews t where t.site=s.site and t.reply is null),
   'rows',coalesce((select jsonb_agg(to_jsonb(q)) from (select t.id,t.label,t.name,t.stars,t.body,t.choice,t.paid,t.reply,t.hidden,t.created from gp.me_reviews t where t.site=s.site order by t.created desc,t.id offset page*20 limit 20) q),'[]'));
 elsif op='reply' then
  if length(coalesce(d->>'text',''))>300 then return '{"error":"답글은 300자까지 쓸 수 있어요."}';end if;
  update gp.me_reviews set reply=nullif(trim(coalesce(d->>'text','')),''),replied=now() where id=(d->>'id')::uuid and site=s.site;
 elsif op='hide' then
  update gp.me_reviews set hidden=d->'on'='true'::jsonb where id=(d->>'id')::uuid and site=s.site;
 else return '{"error":"잘못된 요청이에요."}';end if;
 return case when found then '{"ok":true}'::jsonb else '{"error":"후기를 찾을 수 없어요."}'::jsonb end;
end $function$;
revoke all on function gp.me_review_slip(text),public.gp_me_reviews(text,text,text,jsonb,bigint) from public,anon,authenticated,service_role;
grant execute on function public.gp_me_reviews(text,text,text,jsonb,bigint) to service_role;
commit;

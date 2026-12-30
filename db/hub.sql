-- 웹플랫폼 저장소. 플랫폼 하나의 줄을 (hub, 종류 t, 이름 id) 로 둔다. 손님과 사장은 이 표에 직접 닿지 못하고 gp-hub 함수만 쓴다.
-- 되돌리기: db/hub-rollback.sql
create table if not exists public.gp_hub_rows(
 hub text not null check(length(hub) between 1 and 40),
 t text not null check(t ~ '^[a-z]{2,20}$'),
 id text not null check(length(id) between 1 and 120),
 rev bigint not null default 1,
 at bigint not null default 0,
 k jsonb not null default '{}',
 body jsonb not null,
 updated_at timestamptz not null default now(),
 primary key(hub,t,id)
);
create index if not exists gp_hub_rows_at on public.gp_hub_rows(hub,t,at desc);
create index if not exists gp_hub_rows_k on public.gp_hub_rows using gin(k jsonb_path_ops);
alter table public.gp_hub_rows enable row level security;
revoke all on public.gp_hub_rows from public,anon,authenticated;
grant select,insert,update,delete on public.gp_hub_rows to service_role;

-- 한 화면이 물은 것을 한 번에 읽는다. get 한 줄, list 여러 줄, count 개수, sum 더하기, days 날짜별 개수(한국 시각)
create or replace function public.gp_hub_read(h text,q jsonb) returns jsonb language plpgsql stable set search_path to '' as $$
declare x jsonb; v jsonb; r jsonb:='[]'; w jsonb; n int; b bigint;
begin
 for x in select value from jsonb_array_elements(q) with ordinality order by ordinality loop
  v:=null; w:=coalesce(x->'w','{}'::jsonb); n:=least(coalesce((x->>'n')::int,500),5000); b:=(x->>'b')::bigint;
  if x->>'o'='get' then
   select jsonb_build_object('rev',g.rev,'body',g.body) into v from public.gp_hub_rows g where g.hub=h and g.t=x->>'t' and g.id=x->>'id';
  elsif x->>'o'='list' then
   if x->>'a'='1' then
    select coalesce(jsonb_agg(jsonb_build_object('rev',l.rev,'body',l.body) order by l.at),'[]') into v from (select g.rev,g.body,g.at from public.gp_hub_rows g where g.hub=h and g.t=x->>'t' and g.k @> w and (b is null or g.at<b) order by g.at limit n) l;
   else
    select coalesce(jsonb_agg(jsonb_build_object('rev',l.rev,'body',l.body) order by l.at desc),'[]') into v from (select g.rev,g.body,g.at from public.gp_hub_rows g where g.hub=h and g.t=x->>'t' and g.k @> w and (b is null or g.at<b) order by g.at desc limit n) l;
   end if;
  elsif x->>'o'='count' then
   select to_jsonb(count(*)) into v from public.gp_hub_rows g where g.hub=h and g.t=x->>'t' and g.k @> w;
  elsif x->>'o'='sum' then
   select to_jsonb(coalesce(sum(case when jsonb_typeof(g.body->(x->>'f'))='number' then (g.body->>(x->>'f'))::numeric end),0)) into v from public.gp_hub_rows g where g.hub=h and g.t=x->>'t' and g.k @> w;
  elsif x->>'o'='days' then
   select coalesce(jsonb_object_agg(d.day,d.c),'{}') into v from (select to_char(to_timestamp(g.at/1000.0) at time zone 'Asia/Seoul','YYYY-MM-DD') as day,count(*) as c from public.gp_hub_rows g where g.hub=h and g.t=x->>'t' and g.k @> w and g.at>=coalesce((x->>'s')::bigint,0) group by 1) d;
  end if;
  r:=r||jsonb_build_array(v);
 end loop;
 return r;
end $$;

-- 읽은 뒤로 아무도 바꾸지 않았을 때만 한꺼번에 쓴다. 하나라도 바뀌었으면 아무것도 쓰지 않고 false 를 준다. 같은 플랫폼의 쓰기는 차례로 한다
create or replace function public.gp_hub_commit(h text,reads jsonb,writes jsonb) returns boolean language plpgsql set search_path to '' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended('gp_hub|'||h,0));
 if exists(
  select 1 from (select e->>'t' as t,e->>'id' as id,(e->>'rev')::bigint as rev from jsonb_array_elements(reads||writes) e) c
  left join public.gp_hub_rows g on g.hub=h and g.t=c.t and g.id=c.id where coalesce(g.rev,0)<>c.rev
 ) then return false; end if;
 delete from public.gp_hub_rows g using jsonb_array_elements(writes) e where g.hub=h and g.t=e->>'t' and g.id=e->>'id' and jsonb_typeof(e->'body')='null';
 insert into public.gp_hub_rows(hub,t,id,rev,at,k,body)
  select h,e->>'t',e->>'id',(e->>'rev')::bigint+1,coalesce((e->>'at')::bigint,0),coalesce(e->'k','{}'),e->'body' from jsonb_array_elements(writes) e where jsonb_typeof(e->'body')='object'
  on conflict(hub,t,id) do update set rev=excluded.rev,at=excluded.at,k=excluded.k,body=excluded.body,updated_at=now();
 return true;
end $$;
revoke all on function public.gp_hub_read(text,jsonb),public.gp_hub_commit(text,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.gp_hub_read(text,jsonb),public.gp_hub_commit(text,jsonb,jsonb) to service_role;

-- 검색 성적표. 월 구독 고객의 플레이스 조회, 홈페이지 방문, 문의를 담당자가 매달 적으면 고객 마이페이지에 나온다.
-- 지금 운영 중인 함수의 원문에서 정해 둔 자리만 바꾼다. 자리가 정확히 하나가 아니면 멈추고 아무것도 바꾸지 않는다.
-- 되돌리기: db/score-20270101-rollback.sql (적어 둔 성적표도 함께 지워진다)
begin;
-- 재지 않은 값은 0이 아니라 비워 둔다. 한 고객이 가게를 여러 개 맡길 수 있어 가게 이름까지 묶어 한 달에 한 장이다.
create table gp.scores(
 id bigint generated always as identity primary key,
 member uuid not null references gp.members(id) on delete cascade,
 shop text not null default '' check(char_length(shop)<=80),
 period text not null check(period ~ '^20[0-9]{2}-(0[1-9]|1[0-2])$'),
 place int check(place between 0 and 100000000),
 home int check(home between 0 and 100000000),
 asks int check(asks between 0 and 100000000),
 memo text not null default '' check(char_length(memo)<=500),
 made timestamptz not null default now(),updated timestamptz not null default now(),
 unique(member,shop,period),check(num_nonnulls(place,home,asks)>0)
);
alter table gp.scores enable row level security;
revoke all on gp.scores from public,anon,authenticated,service_role;

-- 고객에게는 자기 것만, 총관리자에게는 전부. who 가 비면 아무것도 주지 않는다
create function gp.score_rows(who uuid,every boolean) returns jsonb language sql stable security definer set search_path to '' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'period',s.period,'shopName',s.shop,'placeViews',s.place,'homepageVisits',s.home,'inquiries',s.asks,'memo',s.memo,'updatedAt',s.updated)
  ||case when every then jsonb_build_object('userId',s.member) else '{}' end order by s.period desc,s.shop,s.id),'[]')
 from gp.scores s where every is true or s.member=who
$$;

-- 적기, 고치기, 지우기. 총관리자인지는 gp_call 이 먼저 확인한다
create function gp.score_act(op text,p jsonb,boss uuid) returns jsonb language plpgsql security definer set search_path to '' as $$
declare who uuid; k bigint; name text:=trim(coalesce(p->>'shopName','')); note text:=trim(coalesce(p->>'memo','')); x text; n int[]:=array[null,null,null]::int[]; i int:=0;
begin
 if coalesce(p->>'id','') !~ '^[0-9]{0,15}$' then return '{"error":"기록을 확인해 주세요."}';end if;
 k:=nullif(p->>'id','')::bigint;
 if op='scoreDrop' then
  delete from gp.scores where id=k returning member into who;
  if not found then return '{"error":"이미 지운 기록이에요."}';end if;
 else
  if coalesce(p->>'userId','') !~ '^[0-9a-f-]{36}$' or not exists(select 1 from gp.profiles where id=(p->>'userId')::uuid) then return '{"error":"고객을 골라 주세요."}';end if;
  who:=(p->>'userId')::uuid;
  if coalesce(p->>'period','') !~ '^20[0-9]{2}-(0[1-9]|1[0-2])$' or p->>'period'>to_char(now() at time zone 'Asia/Seoul','YYYY-MM') then return '{"error":"지난달이나 이번 달을 골라 주세요."}';end if;
  if char_length(name)>80 or char_length(note)>500 then return '{"error":"가게 이름은 80자, 한마디는 500자까지 적을 수 있어요."}';end if;
  foreach x in array array['placeViews','homepageVisits','inquiries'] loop
   i:=i+1;
   if coalesce(p->>x,'')<>'' then
    if p->>x !~ '^[0-9]{1,8}$' then return '{"error":"숫자는 0 이상으로 적어 주세요."}';end if;
    n[i]:=(p->>x)::int;
   end if;
  end loop;
  if num_nonnulls(n[1],n[2],n[3])=0 then return '{"error":"숫자를 하나는 적어 주세요."}';end if;
  begin
   if k is null then
    insert into gp.scores(member,shop,period,place,home,asks,memo) values(who,name,p->>'period',n[1],n[2],n[3],note) returning id into k;
   else
    update gp.scores set shop=name,period=p->>'period',place=n[1],home=n[2],asks=n[3],memo=note,updated=now() where id=k and member=who;
    if not found then return '{"error":"이미 지운 기록이에요."}';end if;
   end if;
  exception when unique_violation then return '{"error":"이 가게의 그 달 기록이 이미 있어요. 목록에서 골라 고쳐 주세요."}';end;
 end if;
 insert into gp.events(actor,action,ref) values(boss,op,k::text);
 return jsonb_build_object('rows',gp.score_rows(null,true));
end $$;
revoke all on function gp.score_rows(uuid,boolean),gp.score_act(text,jsonb,uuid) from public,anon,authenticated,service_role;

do $do$
declare r record; src text;
begin
 for r in select * from (values
  ('public.gp_call(text,jsonb,text,text)',$a$"performanceRecords":[],"managers":[],"photoRequests":[]}';$a$,$b$"managers":[],"photoRequests":[]}'||jsonb_build_object('performanceRecords',gp.score_rows(actor,admin));$b$),
  ('public.gp_call(text,jsonb,text,text)',$a$ if not admin then return '{"error":"관리자 권한이 필요합니다."}';end if;$a$,$b$ if not admin then return '{"error":"관리자 권한이 필요합니다."}';end if;
 if op in ('scoreSave','scoreDrop') then return gp.score_act(op,p,actor);end if;$b$),
  ('public.gp_leave(text,jsonb)',$a$ delete from gp.revisions where member=u.id;$a$,$b$ delete from gp.revisions where member=u.id;
 delete from gp.scores where member=u.id;$b$)
 ) v(f,a,b) loop
  src:=pg_get_functiondef(r.f::regprocedure);
  if length(src)-length(replace(src,r.a,''))<>length(r.a) then raise exception '바꿀 자리가 하나가 아닙니다: % %',r.f,left(r.a,40);end if;
  execute replace(src,r.a,r.b);
 end loop;
end $do$;
commit;

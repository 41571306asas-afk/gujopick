-- 구조픽 ME 프리미엄 이용권. 새 표와 새 함수만 더하고 기존 것은 건드리지 않는다.
-- 구독(gp.me_billing)으로 결제한 회원과 관리자가 직접 켜 준 회원을 한곳에서 확인한다.
begin;
create table if not exists gp.me_premium(
 owner uuid primary key references gp.members(id) on delete cascade,
 until timestamptz not null,
 note text not null default '' check(length(note)<=80),
 given_by uuid references gp.members(id) on delete set null,
 updated timestamptz not null default now()
);
alter table gp.me_premium enable row level security;
revoke all on gp.me_premium from public,anon,authenticated;

create or replace function gp.me_premium_until(who uuid) returns timestamptz language sql stable set search_path to '' as $$
 select greatest((select p.until from gp.me_premium p where p.owner=who),(select max(to_timestamp(b.until_at)) from gp.me_billing b where b.owner=who and not b.ended))
$$;
revoke all on function gp.me_premium_until(uuid) from public,anon,authenticated;

create or replace function public.gp_me_premium(op text,sid text,h text,d jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare who uuid; boss boolean; ends timestamptz; target uuid; n int;
begin
 -- 손님이 페이지를 열 때: 페이지 주인의 이용권만 본다
 if op='page' then
  select s.owner into who from gp.me_sites s join gp.members m on m.id=s.owner and m.active where s.handle=h;
  return jsonb_build_object('on',coalesce(gp.me_premium_until(who)>now(),false));
 end if;
 select m.id,m.owner into who,boss from gp.sessions s join gp.members m on m.id=s.member where s.digest=extensions.digest(sid,'sha256') and s.expires>now() and m.active and sid ~ '^[0-9a-f]{64}$';
 if who is null then return '{"login":true}';end if;
 if op='mine' then
  -- 팀원이 열었으면 페이지 주인의 이용권을 따른다
  if h<>'' then select s.owner into target from gp.me_sites s left join gp.me_team t on t.site=s.site and t.member=who where s.handle=h and (s.owner=who or t.member is not null);end if;
  ends:=gp.me_premium_until(coalesce(target,who));
  return jsonb_build_object('on',coalesce(ends>now(),false),'until',ends);
 end if;
 if not coalesce(boss,false) then return '{"error":"총관리자만 볼 수 있어요."}';end if;
 if op='list' then
  return jsonb_build_object('rows',coalesce((select jsonb_agg(q) from (select m.id,m.name,m.email,p.until,p.note,(select string_agg('@'||s.handle,' ' order by s.updated desc) from gp.me_sites s where s.owner=m.id) handles from gp.me_premium p join gp.members m on m.id=p.owner order by p.until desc limit 200) q),'[]'));
 elsif op='find' then
  if length(coalesce(d->>'q',''))<2 then return '{"rows":[]}';end if;
  return jsonb_build_object('rows',coalesce((select jsonb_agg(q) from (select m.id,m.name,m.email,gp.me_premium_until(m.id) until,(select string_agg('@'||s.handle,' ' order by s.updated desc) from gp.me_sites s where s.owner=m.id) handles from gp.members m where m.active and (position(lower(d->>'q') in lower(concat_ws(' ',m.name,m.email,m.shop)))>0 or exists(select 1 from gp.me_sites s where s.owner=m.id and s.handle=lower(ltrim(d->>'q','@')))) order by m.created desc limit 10) q),'[]'));
 elsif op='give' then
  n:=(d->>'months')::int;
  if n not between 0 and 24 then return '{"error":"0~24개월 사이로 골라 주세요."}';end if;
  if not exists(select 1 from gp.members where id=(d->>'member')::uuid and active) then return '{"error":"회원을 다시 골라 주세요."}';end if;
  -- 남은 기간이 있으면 그 뒤에 이어 붙인다. 0개월은 바로 끄기
  insert into gp.me_premium(owner,until,note,given_by) values((d->>'member')::uuid,case when n=0 then now() else now()+make_interval(months=>n) end,left(coalesce(d->>'note',''),80),who)
  on conflict(owner) do update set until=case when n=0 then now() else greatest(gp.me_premium.until,now())+make_interval(months=>n) end,note=excluded.note,given_by=excluded.given_by,updated=now() returning until into ends;
  return jsonb_build_object('ok',true,'until',ends);
 end if;
 return '{"error":"잘못된 요청이에요."}';
end$$;
revoke all on function public.gp_me_premium(text,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.gp_me_premium(text,text,text,jsonb) to service_role;
commit;

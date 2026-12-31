-- 로컬 시험 DB 전용. 운영 gp_call 에서 성적표(db/score-20270101.sql)가 지나가는 길만 옮긴 것이다. 운영에 실행하지 않는다.
create view gp.orders as select id,receipt,member "userId",memo from gp.requests where removed is null;
create view gp.edits as select id,member "userId",content from gp.revisions;
create function public.gp_call(op text,p jsonb,sid text,source_id text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare u gp.members; profile jsonb; actor uuid; admin boolean:=false; result jsonb;
begin
 select m.* into u from gp.sessions s join gp.members m on s.member=m.id where s.digest=extensions.digest(sid,'sha256') and s.expires>now() and m.active;
 actor:=u.id;admin:=coalesce(u.owner,false);
 select to_jsonb(v) into profile from gp.profiles v where v.id=actor;
 if actor is null then return '{"error":"로그인해 주세요."}';end if;
 if op='getMyPage' or (op='getAdminData' and admin) then
  admin:=op='getAdminData';
  select jsonb_build_object('user',profile) into result;
  return result||'{"customers":[],"contracts":[],"payments":[],"performanceRecords":[],"managers":[],"photoRequests":[]}';
 end if;
 if not admin then return '{"error":"관리자 권한이 필요합니다."}';end if;
 return '{"error":"이 작업은 아직 연결되지 않았습니다."}';
end $$;
revoke all on function public.gp_call(text,jsonb,text,text) from public;grant execute on function public.gp_call(text,jsonb,text,text) to service_role;
create table t.was as select oid::regprocedure::text f,pg_get_functiondef(oid) d from pg_proc where oid in('public.gp_call(text,jsonb,text,text)'::regprocedure,'public.gp_leave(text,jsonb)'::regprocedure);

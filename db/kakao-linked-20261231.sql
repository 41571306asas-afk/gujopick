-- 마이페이지의 카카오 계정 연결 단추를 보일지 정한다. 이미 이어진 회원과 카카오를 이을 수 없는 관리자는 true.
create or replace function public.gp_kakao_linked(app_hash text,sid text) returns boolean language sql stable set search_path to '' as $$
 select coalesce((select m.owner or exists(select 1 from gp.kakao_links l where l.member=m.id and l.app_key_hash=gp_kakao_linked.app_hash)
  from gp.sessions s join gp.members m on m.id=s.member where s.digest=extensions.digest(gp_kakao_linked.sid,'sha256') and s.expires>now() and m.active),false)
$$;
revoke all on function public.gp_kakao_linked(text,text) from public,anon,authenticated;
grant execute on function public.gp_kakao_linked(text,text) to service_role;

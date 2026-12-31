-- 회원 탈퇴 기능을 걷어낸다. 이미 탈퇴한 회원의 자료는 돌아오지 않는다. gp.gone 에는 법으로 보관하는 기록이 있어 지우지 않고 남긴다.
begin;
drop function if exists public.gp_leave(text,jsonb);
create or replace view gp.profiles as
 select id,email,name,phone,shop as "shopName",active,case when owner then 'owner'::text else 'customer'::text end as role,created as "createdAt",last_login as "lastLoginAt",nullif(source,''::text) as "discoverySource"
 from gp.members;
commit;

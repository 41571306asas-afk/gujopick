-- 상담 알림 메일. 알림을 켠 기기가 없는 사장님도 손님이 부르거나 연락처를 남기면 알 수 있게, 알릴 때 가입한 이메일을 함께 준다.
-- 상담 하나에 하루 두 통까지. db/talk-20261230.sql 다음에 적용한다. 되돌리기: db/talk-mail-20261230-rollback.sql
do $do$
declare f text:=pg_get_functiondef('public.gp_talk(text,text,jsonb)'::regprocedure);a text:=$a$'why',case op when 'say' then 'say' else op end))$a$;b text:=$b$'why',op,'mail',case when op in('call','want') and (r.kind='site' or not exists(select 1 from gp.me_devices v where v.member=r.owner)) and not gp.talk_busy('mail:'||c.id,2,interval '1 day') then (select m.email from gp.members m where m.id=r.owner) end))$b$;
begin
 if length(f)-length(replace(f,a,''))<>length(a) then raise exception 'gp_talk 모양이 다릅니다';end if;
 execute replace(f,a,b);
end $do$;

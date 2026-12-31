-- 2027-01-01 전체 점검에서 고친 것 두 가지.
-- 1) 관리자가 수정 요청에 적은 ‘고객 안내 메모’가 고객 마이페이지까지 가지 않던 문제
-- 2) 구조픽 ME 새 접수를 휴대폰 알림이 없는 판매자에게 이메일로 알리기 위한 받는 주소
-- 지금 운영 중인 함수의 원문에서 정해 둔 자리만 바꾼다. 자리가 정확히 하나가 아니면 멈추고 아무것도 바꾸지 않는다.
-- 되돌리기: db/fix-20270101-rollback.sql
do $do$
declare r record; src text;
begin
 for r in select * from (values
  ('public.gp_call(text,jsonb,text,text)',$a$jsonb_agg(case when admin then to_jsonb(v) else to_jsonb(v)-'adminNote' end order by v.id desc) from gp.edits v$a$,$b$jsonb_agg(to_jsonb(v) order by v.id desc) from gp.edits v$b$),
  ('public.gp_me_more(text,text,text,jsonb,bigint)',$a$from gp.me_devices where member=s.owner),'[]'));
 elsif op='pushGone' then$a$,$b$from gp.me_devices where member=s.owner),'[]'),
   -- 하루 20건까지만 메일로 알린다. 도배가 들어와도 발송 한도를 다 쓰지 않는다
   'mail',case when a.kind in('inquiry','reservation','application','goods','digital','vod','tip') and (select count(*) from gp.me_letters where site=a.site and created>now()-interval '1 day')<=20 then (select w.email from gp.members w where w.id=s.owner and w.active) end);
 elsif op='pushGone' then$b$)
 ) v(f,a,b) loop
  src:=pg_get_functiondef(r.f::regprocedure);
  if length(src)-length(replace(src,r.a,''))<>length(r.a) then raise exception '바꿀 자리가 하나가 아닙니다: % %',r.f,left(r.a,40);end if;
  execute replace(src,r.a,r.b);
 end loop;
end $do$;

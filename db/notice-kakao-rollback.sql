-- db/notice-kakao.sql 되돌리기. 보낸 기록도 함께 지워진다
drop function if exists public.gp_notice_kakao(text,jsonb,text);
drop table if exists gp.notice_kakao_log;
drop table if exists gp.notice_kakao;

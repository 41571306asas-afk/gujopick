-- 상담 채팅을 없앤다. 상담 내용도 함께 지워진다
begin;
drop function if exists public.gp_talk(text,text,jsonb);
drop table if exists gp.talk_art,gp.talk_blocks,gp.talk_photos,gp.talk_msgs,gp.talks,gp.talk_rooms,gp.talk_owners,gp.talk_gone cascade;
drop function if exists gp.talk_left(),gp.talk_busy(text,int,interval),gp.talk_new(uuid,bigint),gp.talk_open(jsonb);
commit;

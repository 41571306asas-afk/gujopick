-- 후기 기능을 되돌린다. 이미 받은 후기도 함께 지워지므로 먼저 보관할지 확인한다
begin;
drop function if exists public.gp_me_reviews(text,text,text,jsonb,bigint);
drop function if exists gp.me_review_slip(text);
drop table if exists gp.me_reviews;
commit;

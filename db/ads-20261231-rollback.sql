-- 이벤트 추적 링크 되돌리기. main 을 먼저 되돌린 뒤 실행한다. 방문 기록과 혜택 연결이 지워진다.
-- 이미 평생 무료로 연 홈페이지는 주문에 따로 적혀 있어 그대로 열려 있다.
begin;
alter table gp.me_sites drop constraint me_sites_2027_check;
do $$ begin if exists(select 1 from pg_extension where extname='pg_cron') then perform cron.unschedule('gp_ads_daily');end if;end $$;
do $$ declare d text:=pg_get_functiondef('gp.sales_take(text,text,jsonb)'::regprocedure); begin
 execute replace(replace(d,'if coalesce(o#>>''{quote,price}'','''')<>''0'' then insert into','insert into'),'perform gp.sales_record(id);end if;end if;'||chr(10)||'  select * into p','perform gp.sales_record(id);end if;'||chr(10)||'  select * into p');
end $$;
drop function public.gp_ads(text,jsonb,text);
drop function gp.ad_night(),gp.ad_bind(uuid,gp.ad_visit),gp.ad_home(text,text);
drop table gp.ad_gift,gp.ad_member,gp.ad_visit,gp.ad_link,gp.ad_event;
commit;

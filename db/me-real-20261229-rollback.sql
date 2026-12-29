-- db/me-real-20261229.sql을 되돌린다. 기기 알림과 구독 내역은 사라지므로 꼭 필요할 때만 쓴다
begin;
select cron.unschedule('gujopick-me-mail');select cron.unschedule('gujopick-tidy');
drop function if exists public.gp_me_more(text,text,text,jsonb,bigint),public.gp_recover(text,jsonb),gp.me_dispatch_mail();
drop table if exists gp.me_devices,gp.me_joins,gp.recover;
delete from gp.me_plans where href='payapp';alter table gp.me_plans drop column if exists amount;
alter table gp.me_tools drop column if exists pay_cipher,drop column if exists pay_hook,drop column if exists files;
alter table gp.me_dispatch drop column if exists body,drop column if exists reply,drop column if exists ticket,drop column if exists sent,drop column if exists failed;
do $u$ declare body text:=pg_get_functiondef('gp.me_admin'::regproc);begin execute replace(body,$a$'pay',exists(select 1 from gp.me_tools q where q.site=k and q.pay_cipher is not null),$a$,'');end $u$;
commit;

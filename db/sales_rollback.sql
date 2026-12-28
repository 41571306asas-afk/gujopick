-- db/sales.sql 되돌리기. 장부와 정산 기록도 함께 지워지므로 운영에서 쓰기 시작한 뒤에는 먼저 내려받아 보관한다.
begin;
do $$ begin
 if to_regclass('cron.job') is not null then
  if exists(select 1 from cron.job where jobname='gp_sales_daily') then perform cron.unschedule('gp_sales_daily');end if;
 end if;
end $$;
drop trigger if exists sales_watch on public.gp_studio_live_rows;
drop trigger if exists sales_claimed on gp.requests;
drop function if exists public.gp_sales(text,jsonb,text,text);
do $$ declare f regprocedure; begin
 for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='gp' and p.proname like 'sales\_%' loop execute format('drop function if exists %s cascade',f);end loop;
end $$;
drop table gp.sales_payout,gp.sales_statement,gp.sales_ledger,gp.sales_refund,gp.sales_payment,gp.sales_product,gp.sales_policy,gp.sales_owner,gp.sales_visit,gp.sales_click,gp.sales_link,gp.sales_tax,gp.sales_audit,gp.sales_error;
alter table gp.tm_lead drop column staff;
alter table gp.tm_staff drop column contact_phone,drop column contact_email,drop column left_on;
commit;

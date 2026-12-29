-- db/me-settle-20261230.sql을 되돌린다. 실제 판매가 한 건이라도 있으면 멈춘다(돈 기록은 지우지 않는다)
begin;
do $x$ begin if exists(select 1 from gp.settle_lines) or exists(select 1 from gp.settle_payouts) then raise exception '판매 기록이 있어 되돌릴 수 없습니다';end if;end $x$;
drop trigger if exists settle_post on gp.checkout_fees;drop trigger if exists settle_follow on gp.me_letters;drop trigger if exists settle_guard on gp.me_sites;
drop function if exists public.gp_settle(text,text,jsonb),public.gp_settle_work(text,jsonb);
do $x$ declare f regprocedure;begin
 for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='gp' and p.proname like 'settle\_%' loop execute 'drop function '||f||' cascade';end loop;
end $x$;
drop table if exists gp.settle_log,gp.settle_runs,gp.settle_payouts,gp.settle_lines,gp.settle_tries,gp.settle_orders,gp.settle_sellers,gp.settle_policy cascade;
delete from gp.checkout_requests where buyer is null and not exists(select 1 from gp.checkout_events e where e.request_id=gp.checkout_requests.id);
alter table gp.checkout_requests alter column buyer set not null;
commit;

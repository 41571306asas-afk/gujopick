#!/bin/sh
# 로컬 PostgreSQL에 빈 시험 DB를 만들어 장부 규칙을 확인한다. PGHOST/PGPORT는 로컬만 쓴다.
set -e
cd "$(dirname "$0")/.."
node tests/sales-source.mjs
case "${PGHOST:-}" in ""|/*|localhost|127.0.0.1) ;; *) echo "로컬 DB에서만 실행하세요";exit 1;; esac
P="psql -q -v ON_ERROR_STOP=1"
$P -d postgres -c 'drop database if exists gp_sales_back' -c 'drop database if exists gp_sales_partner' -c 'drop database if exists gp_sales_test' -c 'drop role if exists anon' -c 'drop role if exists authenticated' -c 'drop role if exists service_role' -c 'create database gp_sales_test'
T="$P -d gp_sales_test"
$T -f tests/sales-base.sql -f studio/live.sql -f db/tm.sql -f tests/tm-vault.sql -f db/tm_solapi.sql -f db/tm_gateway_target.sql -f db/sales.sql
$T -At -f tests/sales.sql -f tests/sales-rate.sql -f tests/sales-close.sql
# 서로 다른 고객 20명이 기준 건수 경계에서 동시에 결제하고, 같은 요청이 3번씩 온다.
$T >/dev/null <<'S'
insert into gp.tm_staff(id,label) values('9009','동시');
insert into gp.sales_payment(key,receipt,member,product,amount,paid_at) select 'Q'||g,'Q'||g,t.mine('q'||g,'9009'),'홈페이지',99000,now() from generate_series(1,24) g;
select gp.sales_record('Q'||g) from generate_series(1,4) g;
S
for i in $(seq 5 24);do for k in 1 2 3;do $T -c "select gp.sales_record('Q$i')" >/dev/null & done;done;wait
$T -At -c "do \$\$ begin assert (select count(*)=24 and count(distinct payment)=24 and sum(points)=5*27000+19*36000 from gp.sales_ledger where staff='9009');end \$\$" -c "select 'PASS 동시 결제 24건 순서와 비율'"
$T -f db/sales_requests.sql
$T -At -f tests/sales_requests.sql
$T -f db/staff.sql
$T -At -f tests/staff.sql
# 파트너(db/partners.sql)는 지금 상태를 복사한 DB에서 확인한다. 되돌리기는 장부가 있으면 멈추고, 없으면 처음 함수로 돌아온다.
$P -d postgres -c 'drop database if exists gp_sales_partner' -c 'drop database if exists gp_sales_back' -c 'create database gp_sales_partner template gp_sales_test' -c 'create database gp_sales_back template gp_sales_test' 2>/dev/null
F="select p.oid::regprocedure||md5(prosrc) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where (n.nspname='gp' and proname ~ '^(sales|partner)_') or proname in ('gp_sales','gp_tm_v1') order by 1"
$P -d gp_sales_partner -f db/partners.sql
$P -d gp_sales_partner -At -f tests/partners.sql
if $P -d gp_sales_partner -f db/partners_rollback.sql >/dev/null 2>&1;then echo "FAIL 파트너 장부가 있는데 되돌림";exit 1;fi
$P -d gp_sales_back -f db/partners.sql -f db/partners_rollback.sql
[ "$($P -d gp_sales_back -Atc "$F")" = "$($T -Atc "$F")" ] && echo "PASS 파트너 되돌리기" || { echo "FAIL 파트너 되돌리기";exit 1; }
$P -d postgres -c 'drop database gp_sales_back' -c 'drop database gp_sales_partner'
$T -f db/staff_rollback.sql
$T -At -c "select case when bool_and(md5(prosrc) in ('d2860466506bbd66747a5a5508d72750','06a6a55145bdc99c07263a575db4200a')) then 'PASS TM 되돌리기' else 'FAIL TM 되돌리기' end from pg_proc where proname in ('gp_tm_v1','gp_sms_private')"
$T -f db/sales_requests_rollback.sql
$T -At -c "select case when md5(prosrc)='1f3c7fc616ef6b0af1f9f6d5f7fa0966' and to_regprocedure('gp.sales_applied(uuid)') is null then 'PASS 신청 단계 되돌리기' else 'FAIL 신청 단계 되돌리기' end from pg_proc where oid='public.gp_sales(text,jsonb,text,text)'::regprocedure"
$T -f db/sales_rollback.sql
$T -At -c "select case when count(*)=0 then 'PASS 되돌리기' else 'FAIL 되돌리기' end from pg_class c join pg_namespace n on n.oid=c.relnamespace where relname like 'sales\_%'"

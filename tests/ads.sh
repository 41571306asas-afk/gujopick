#!/bin/sh
# 로컬 PostgreSQL에 빈 시험 DB를 만들어 추적 링크 규칙을 확인한다. PGHOST/PGPORT는 로컬만 쓴다.
set -e
cd "$(dirname "$0")/.."
node tests/ads-source.mjs
case "${PGHOST:-}" in ""|/*|localhost|127.0.0.1) ;; *) echo "로컬 DB에서만 실행하세요";exit 1;; esac
P="psql -q -v ON_ERROR_STOP=1"
$P -d postgres -c 'drop database if exists gp_ads_test' -c 'drop role if exists anon' -c 'drop role if exists authenticated' -c 'drop role if exists service_role' -c 'create database gp_ads_test'
T="$P -d gp_ads_test"
$T -f tests/sales-base.sql -f studio/live.sql -f db/tm.sql -f tests/tm-vault.sql -f db/tm_solapi.sql -f db/tm_gateway_target.sql -f db/sales.sql -f db/sales_requests.sql -f db/staff.sql -c "create table if not exists gp.me_sites(handle text)" >/dev/null
WAS=$($T -At -c "select md5(prosrc) from pg_proc where oid='gp.sales_take(text,text,jsonb)'::regprocedure")
$T -f db/ads-20261231.sql
$T -At -f tests/ads.sql >/tmp/gp-ads-test.txt;grep PASS /tmp/gp-ads-test.txt
$T -f db/ads-20261231-rollback.sql
$T -At -c "select case when md5(prosrc)='$WAS' and to_regclass('gp.ad_visit') is null then 'PASS 되돌리기' else 'FAIL 되돌리기' end from pg_proc where oid='gp.sales_take(text,text,jsonb)'::regprocedure"
echo "sales_take $WAS"

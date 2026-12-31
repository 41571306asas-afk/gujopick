#!/bin/sh
# 로컬 PostgreSQL에 빈 시험 DB를 만들어 탈퇴 규칙을 확인한다. PGHOST/PGPORT는 로컬만 쓴다.
set -e
cd "$(dirname "$0")/.."
case "${PGHOST:-}" in ""|/*|localhost|127.0.0.1) ;; *) echo "로컬 DB에서만 실행하세요";exit 1;; esac
P="psql -q -v ON_ERROR_STOP=1"
$P -d postgres -c 'drop database if exists gp_leave_test' -c 'drop database if exists gp_score_test' -c 'drop role if exists anon' -c 'drop role if exists authenticated' -c 'drop role if exists service_role' -c 'create database gp_leave_test'
T="$P -d gp_leave_test"
$T -f tests/leave-base.sql -f db/leave-20261231.sql -f tests/leave.sql -f db/leave-20261231-rollback.sql
$T -At -c "select case when to_regprocedure('public.gp_leave(text,jsonb)') is null and to_regclass('gp.gone') is not null then 'PASS 되돌리기' else 'FAIL 되돌리기' end"

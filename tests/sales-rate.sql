-- 2026-12-28 확정 기준: 첫 결제 누적 50건까지 40%, 51건부터 50%, 같은 고객의 반복 결제 20%. 실제 결제한 금액 전체에 적용한다.
-- 홈페이지 99,000원과 참고 사이트 홈페이지 199,000원의 적립액을 경계에서 확인한다.
\set ON_ERROR_STOP 1
do $$
declare boss text:=t.session((select id from gp.members where owner limit 1)); u uuid; i int; a uuid; b uuid;
begin
 insert into gp.tm_staff(id,label) values('9050','오십');
 perform public.gp_sales('policy','{"staff":"9050","low":40,"high":50,"upto":50,"again":20,"vat":false,"days":30,"reason":"확정 기준"}',boss,'');
 update gp.sales_policy set starts='2026-12-01' where staff='9050';
 a:=t.mine('hp1','9050');perform t.put(t.ord('HP1',a,99000));assert t.pts('HP1')=39600,'99,000원 첫 결제 40%';
 b:=t.mine('hp2','9050');perform t.put(t.ord('HP2',b,199000));assert t.pts('HP2')=79600,'199,000원 첫 결제 40%';
 for i in 3..49 loop u:=t.mine('hp'||i,'9050');perform t.put(t.ord('HP'||i,u,99000));end loop;
 u:=t.mine('hp50','9050');perform t.put(t.ord('HP50',u,199000));assert t.pts('HP50')=79600,'50건째까지 40%';
 u:=t.mine('hp51','9050');perform t.put(t.ord('HP51',u,99000));assert t.pts('HP51')=49500,'51건째 99,000원 50%';
 u:=t.mine('hp52','9050');perform t.put(t.ord('HP52',u,199000));assert t.pts('HP52')=99500,'52건째 199,000원 50%';
 -- 같은 고객의 반복 결제는 횟수 제한 없이 20%
 for i in 1..5 loop perform t.put(t.ord('HPA'||i,a,99000));assert t.pts('HPA'||i)=19800,'99,000원 반복 20%';perform t.put(t.ord('HPB'||i,b,199000));assert t.pts('HPB'||i)=39800,'199,000원 반복 20%';end loop;
 assert (select nth from gp.sales_payment where key='HP52')=52,'반복 결제는 첫 결제 건수에 넣지 않는다';
 -- 부분 환불은 남은 결제액으로 다시 구하고, 전액 환불은 0
 perform t.put(t.ord('HP52',(select member from gp.sales_payment where key='HP52'),199000,more=>'{"refundHistory":[{"date":"2027-01-06T00:00:00Z","amount":100000}]}'));assert t.pts('HP52')=49500,'부분 환불 뒤 99,000원의 50%';
 perform t.put(t.ord('HP51',(select member from gp.sales_payment where key='HP51'),99000,more=>'{"refundHistory":[{"date":"2027-01-06T00:00:00Z","amount":99000}]}'));assert t.pts('HP51')=0,'전액 환불';
 -- 다른 경로 고객과 다른 직원의 고객은 적립하지 않는다
 perform t.put(t.ord('HP60',t.member('hp60'),199000));assert t.pts('HP60')=0,'담당자 없는 고객';
end $$;
select 'PASS 확정 비율 40·50·20%: 99,000원 39,600·49,500·19,800 / 199,000원 79,600·99,500·39,800, 50·51건 경계, 환불';

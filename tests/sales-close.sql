-- 정산서 시험. 날짜를 옮겨 가며 확인하기 위해 "오늘"을 돌려주는 함수만 시험용으로 바꾼다.
\set ON_ERROR_STOP 1
create table t.today(d date);insert into t.today values('2027-01-19');
create or replace function gp.sales_kst() returns date language sql stable set search_path='' as $$ select d from t.today $$;
do $$
declare boss text; u uuid; x gp.sales_statement; y gp.sales_statement; j jsonb; a bigint; me text:=repeat('4',64);
begin
 select id into u from gp.members where owner;boss:=t.session(u);
 insert into gp.tm_staff(id,label,pw,token,expiry) values('9004','정산시험','x',extensions.digest(me,'sha256'),now()+interval '1 hour');
 for i in 1..3 loop perform t.put(t.ord('Z'||i,t.mine('z'||i,'9004'),99000,'2027-01-19T14:59:00Z'));end loop; -- 19일 밤 11시 59분
 perform t.put(t.ord('Z4',t.mine('z4','9004'),99000,'2027-01-19T15:00:00Z')); -- 20일 0시
 perform gp.sales_close();assert not exists(select 1 from gp.sales_statement where staff='9004'),'19일에는 만들지 않는다';
 update t.today set d='2027-01-20';perform gp.sales_night();perform gp.sales_close();
 select * into x from gp.sales_statement where staff='9004';
 assert (select count(*) from gp.sales_statement where staff='9004')=1 and x.period='2027-01-20' and x.payable=81000,'20일 0시 결제는 다음 달';
 assert x.tax=1620 and x.local_tax=160 and x.net=79220,'2027년 지급분은 소득세 2%, 지방소득세 10%';
 assert t.fails(format('select public.gp_sales(%L,%L,%L,%L)','pay',jsonb_build_object('id',x.id,'amount',1000,'date','2027-01-20','reason','입금'),boss,'')) like '%확정한%','확정 전 지급 불가';
 perform public.gp_sales('confirm',jsonb_build_object('id',x.id,'reason','확인'),boss,'');
 perform public.gp_sales('pay',jsonb_build_object('id',x.id,'amount',50000,'date','2027-01-20','reason','1차 이체'),boss,'');
 assert (select state from gp.sales_statement where id=x.id)='confirmed','부분 지급';
 assert t.fails(format('select public.gp_sales(%L,%L,%L,%L)','pay',jsonb_build_object('id',x.id,'amount',50000,'date','2027-01-20','reason','초과'),boss,'')) like '%29220%','초과 지급 불가';
 perform public.gp_sales('pay',jsonb_build_object('id',x.id,'amount',29220,'date','2027-01-21','reason','2차 이체'),boss,'');
 assert (select state from gp.sales_statement where id=x.id)='paid';
 j:=gp.sales_summary('9004');assert (j->>'paidOut')::bigint=79220 and (j->>'balance')::bigint=27000,'지급한 것과 남은 것 구분';
 -- 지급한 뒤 환불: 다음 정산에서 차감, 적립보다 크면 0원 지급하고 이월
 perform t.put(t.ord('Z1',(select id from gp.members where email='z1@t.kr'),99000,'2027-01-19T14:59:00Z','{"refundHistory":[{"date":"2027-01-19T10:00:00Z","amount":99000}]}'));
 perform t.put(t.ord('Z2',(select id from gp.members where email='z2@t.kr'),99000,'2027-01-19T14:59:00Z','{"refundHistory":[{"date":"2027-02-01T10:00:00Z","amount":99000}]}'));
 assert (select bool_and(period='2027-02-20') from gp.sales_ledger where payment in ('Z1','Z2') and kind='refund'),'마감한 달에는 넣지 않는다';
 assert (select payable from gp.sales_statement where id=x.id)=81000,'확정한 정산서는 그대로';
 update t.today set d='2027-02-20';perform gp.sales_close();select * into y from gp.sales_statement where staff='9004' and period='2027-02-20';
 assert y.plus=27000 and y.minus=-54000 and y.payable=0 and y.carry_out=-27000 and y.net=0,'이월';
 perform public.gp_sales('confirm',jsonb_build_object('id',y.id,'reason','확인'),boss,'');
 for i in 5..6 loop perform t.put(t.ord('Z'||i,t.mine('z'||i,'9004'),99000,'2027-03-01T00:00:00Z'));end loop;
 update t.today set d='2027-03-22';perform gp.sales_night(); -- 20일 실행을 놓쳐도 다음에 만든다
 select * into y from gp.sales_statement where staff='9004' and period='2027-03-20';assert y.carry_in=-27000 and y.payable=27000 and y.carry_out=0,'이월분을 뺀다';
 perform public.gp_sales('hold',jsonb_build_object('id',y.id,'reason','확인 중'),boss,'');assert public.gp_sales('sheet',jsonb_build_object('id',y.id),'',me)->>'state'='held';
 perform public.gp_sales('resume',jsonb_build_object('id',y.id,'reason','해제'),boss,'');perform public.gp_sales('confirm',jsonb_build_object('id',y.id,'reason','확인'),boss,'');
 perform public.gp_sales('pay',jsonb_build_object('id',y.id,'amount',y.net,'date','2027-03-22','reason','이체'),boss,'');perform public.gp_sales('payCancel',jsonb_build_object('id',y.id,'reason','계좌 오류'),boss,'');
 assert (select state from gp.sales_statement where id=y.id)='confirmed' and (select sum(amount) from gp.sales_payout where statement=y.id)=0,'지급 취소도 기록으로 남는다';
 perform public.gp_sales('adjust','{"staff":"9004","points":-5000,"reason":"중복 지급 정정"}',boss,'');
 assert exists(select 1 from gp.sales_audit where act='포인트 조정' and reason='중복 지급 정정');
 assert public.gp_sales('sheet',jsonb_build_object('id',x.id),'',repeat('2',64)) ? 'error','다른 직원 정산서';
 -- 장부 합계와 정산서·이월이 맞는지
 for x in select * from gp.sales_statement loop assert x.plus+x.minus=(select sum(points) from gp.sales_ledger where staff=x.staff and period=x.period) and x.payable+x.carry_out=x.plus+x.minus+x.carry_in and x.net+x.tax+x.local_tax=x.payable;end loop;
 assert not exists(select 1 from gp.sales_payment p where state='done' and gp.sales_points(amount,refunded,cost,rate,vat)<>(select sum(points) from gp.sales_ledger where payment=p.key)),'결제별 남은 포인트';
end $$;
select 'PASS 마감, 정산서, 지급, 이월' as result;

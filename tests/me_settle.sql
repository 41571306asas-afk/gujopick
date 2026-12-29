-- 정산 계산 확인. db/me-settle-20261230.sql을 적용한 시험 DB에서만 돌린다
begin;
do $t$
declare u uuid; q uuid; r record;
begin
 assert gp.settle_payday('2026-12-30')='2027-01-08' and gp.settle_payday('2026-12-31')='2027-01-15' and gp.settle_payday('2027-01-06')='2027-01-15';
 for r in select d::date d from generate_series('2026-12-01'::date,'2028-12-31','1 day') d loop
  assert extract(dow from gp.settle_payday(r.d))=5 and gp.settle_payday(r.d)-r.d between 9 and 15,r.d::text;
 end loop;
 select id into u from gp.members limit 1;
 insert into gp.checkout_requests(buyer,seller,channel,source,request_id,lines,amount) values(null,u,'me','t',gen_random_uuid(),'[]',10000) returning id into q;
 insert into gp.settle_orders(id,seller,handle,shop,label,kind,amount,receipt,pg_bps,fee,paid_at) values(q,u,'t','t','t','digital',10000,'\x01',319,true,now());
 perform gp.commerce_record_event(q,10000,gen_random_uuid()::text);
 assert (select net from gp.settle_lines where ord=q)=9296;
 assert gp.settle_share(q,4000)=3718;
 perform gp.commerce_record_event(q,-4000,gen_random_uuid()::text);assert (select sum(net) from gp.settle_lines where ord=q)=5578;
 perform gp.commerce_record_event(q,-6000,gen_random_uuid()::text);assert (select sum(net) from gp.settle_lines where ord=q)=0 and (select sum(fee) from gp.settle_lines where ord=q)=0;
 begin update gp.settle_lines set net=1;assert false;exception when raise_exception then null;end;
 assert not has_function_privilege('anon','public.gp_settle(text,text,jsonb)','execute') and not has_function_privilege('authenticated','public.gp_settle_work(text,jsonb)','execute') and has_function_privilege('service_role','public.gp_settle(text,text,jsonb)','execute');
 assert not has_table_privilege('service_role','gp.settle_lines','select');
end $t$;
rollback;

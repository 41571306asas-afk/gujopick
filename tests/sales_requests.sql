-- 제작 신청 단계: 회원 신청, 비회원 신청, 삭제·종료한 신청, 다른 직원 몫 구분
do $$
declare a uuid; b uuid; c uuid; j jsonb; tok text:=repeat('d',64);
begin
 insert into gp.tm_staff(id,label) values('8101','신청'),('8102','다른');
 insert into gp.sales_link(code,staff) values('aaaaaaaa','8101'),('bbbbbbbb','8102');
 insert into gp.members(email,name,shop) values('ap1@t.kr','가','신청가게') returning id into a;
 insert into gp.members(email,name,shop) values('ap2@t.kr','나','가입가게') returning id into b;
 insert into gp.members(email,name,shop) values('ap3@t.kr','다','다른가게') returning id into c;
 insert into gp.sales_owner(member,staff,state,via,source) values(a,'8101','active','link','qr'),(b,'8101','active','link','kakao'),(c,'8102','active','link','qr');
 insert into gp.requests(receipt,member,info) values('RQ1',a,'{"services":["homepage"],"shop":"신청가게"}'),('RQ2',a,'{"services":["logo"]}'),('RQ3',c,'{"services":["logo"]}');
 insert into gp.requests(receipt,member,info,removed) values('RQ4',b,'{"services":["logo"]}',now());
 insert into gp.requests(receipt,info) values('RQ5','{"services":["homepage"],"shop":"비회원가게","name":"라","phone":"01099990000"}');
 insert into gp.sales_click(digest,code,staff,seen,request,source,used) values('\x01','aaaaaaaa','8101',current_date,'RQ5','sms',null),('\x02','aaaaaaaa','8101',current_date,null,'qr',a);
 j:=gp.sales_summary('8101')->'funnel';
 assert (j->>'joined')::int=2 and (j->>'applied')::int=2,'회원 1명과 비회원 1명, 신청을 두 번 내도 한 명: '||j::text;
 assert (gp.sales_summary('8102')->'funnel'->>'applied')::int=1,'다른 직원 몫은 섞이지 않는다';
 select x into j from jsonb_array_elements(gp.sales_customers('8101')) x where x->>'shop'='신청가게';
 assert j->>'stage'='제작 신청' and jsonb_array_length(j->'applied')=2,j::text;
 select x into j from jsonb_array_elements(gp.sales_customers('8101')) x where x->>'shop'='가입가게';
 assert j->>'stage'='가입' and j->'applied'='[]','삭제한 신청은 세지 않는다';
 j:=gp.sales_sources('8101','2000-01-01','2999-01-01');
 assert (select sum((x->>'applied')::int) from jsonb_array_elements(j->'rows') x)=2 and (select (x->>'applied')::int from jsonb_array_elements(j->'rows') x where x->>'source'='sms')=1,j::text;
 assert (select string_agg(x->>'state',',' order by x->>'source') from jsonb_array_elements(j->'recent') x)='신청,신청' and (select x->>'shop' from jsonb_array_elements(j->'recent') x where x->>'source'='sms')='비회원가게',j->>'recent';
 insert into gp.sales_payment(key,receipt,member,product,amount,paid_at,staff,kind) values('RQP','RQP',a,'홈페이지',99000,now(),'8101','first');
 assert (select x->>'stage' from jsonb_array_elements(gp.sales_customers('8101')) x where x->>'shop'='신청가게')='결제 완료';
 update gp.requests set status='closed' where receipt='RQ5';
 assert (select count(*) from gp.sales_guests('8101','-infinity','infinity'))=0,'종료한 신청은 뺀다';
 -- 신청서만 낸 사람이 같은 휴대폰에서 가입하면 그 회원의 신청으로 이어진다
 update gp.requests set status='new' where receipt='RQ5';update gp.sales_click set used=b where digest='\x01';
 assert (select x->>'stage' from jsonb_array_elements(gp.sales_customers('8101')) x where x->>'shop'='가입가게')='제작 신청' and (gp.sales_summary('8101')->'funnel'->>'applied')::int=2;
 -- 직원 로그인으로는 본인 비회원 신청만 보인다
 update gp.sales_click set used=null where digest='\x01';
 update gp.tm_staff set pw='x',token=extensions.digest(tok,'sha256'),expiry=now()+interval '1 hour' where id='8102';
 assert public.gp_sales('customers','{"staff":"8101"}','',tok)->'guests'='[]' and jsonb_array_length(public.gp_sales('customers','{}','',tok)->'rows')=1,'다른 사번을 보내도 본인 것만';
 update gp.tm_staff set token=null where id='8102';update gp.tm_staff set pw='x',token=extensions.digest(tok,'sha256'),expiry=now()+interval '1 hour' where id='8101';
 j:=public.gp_sales('customers','{}','',tok)->'guests';assert jsonb_array_length(j)=1 and j->0->>'shop'='비회원가게' and not j->0 ? 'staff',j::text;
 raise exception 'ROLLBACK_OK';
exception when others then if sqlerrm<>'ROLLBACK_OK' then raise;end if;
end $$;
select 'PASS 제작 신청 단계';

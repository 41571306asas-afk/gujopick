-- 장부 규칙 시험. 비율과 기준 건수는 시험용 숫자다(신규 30%, 6건째부터 40%, 반복 10%, 부가세 포함가).
-- 실행: sh tests/sales.sh (로컬 시험 DB만 사용)
\set ON_ERROR_STOP 1
create schema t;
create function t.put(o jsonb,cat text default 'orders') returns void language plpgsql as $$
declare v bigint; r jsonb; begin
 v:=(public.gp_studio_live_store('read')->>'rev')::bigint;
 r:=public.gp_studio_live_store('write',v,jsonb_build_object('orders',case when cat='orders' then jsonb_build_array(o) else '[]' end,'creditOrders',case when cat='creditOrders' then jsonb_build_array(o) else '[]' end,'files','[]'::jsonb,'audit','[]'::jsonb,'wallet','{}'::jsonb));
 assert r='true'::jsonb; end $$;
create function t.session(u uuid) returns text language plpgsql as $$ declare s text:=encode(extensions.gen_random_bytes(32),'hex');begin insert into gp.sessions values(extensions.digest(s,'sha256'),u,now()+interval '1 day');return s;end $$;
create function t.member(e text,ph text default '') returns uuid language sql as $$ insert into gp.members(email,phone,shop,name) values(e||'@t.kr',ph,e,e) returning id $$;
create function t.mine(e text,s text default '9001') returns uuid language plpgsql as $$ declare u uuid:=t.member(e);begin insert into gp.sales_owner(member,staff,state,via) values(u,s,'active','link');return u;end $$;
create function t.ord(r text,u uuid,price int,day text default '2027-01-05T03:00:00Z',more jsonb default '{}') returns jsonb language sql as $$
 select jsonb_build_object('receipt',r,'kind','service','test',false,'uid',u,'email','a@t.kr','shop',r,'service','홈페이지','quote',jsonb_build_object('price',price))||case when day is null then '{}' else jsonb_build_object('paid',day) end||more $$;
create function t.fails(q text) returns text language plpgsql as $$begin execute q;return null;exception when others then return sqlerrm;end $$;
create function t.pts(k text) returns bigint language sql as $$ select coalesce(sum(points),0) from gp.sales_ledger where payment=k $$;
insert into gp.tm_staff(id,label,pw,token,expiry) select v,'직원'||v,'x',extensions.digest(repeat(right(v,1),64),'sha256'),now()+interval '1 hour' from unnest(array['9001','9002','9003']) v;
do $$
declare u uuid; v uuid; i int; n bigint; j jsonb; boss text; me text:=repeat('1',64); other text:=repeat('2',64); tk text; tk2 text; code text; code2 text; sid text; x gp.sales_statement; q text; lead1 uuid;
begin
 insert into gp.members(email,owner) values('boss@t.kr',true) returning id into u;boss:=t.session(u);
 -- 1. 비율을 넣기 전 결제는 대기, 넣으면 자동으로 적립
 u:=t.mine('c1');perform t.put(t.ord('P1',u,99000));
 assert (select why from gp.sales_payment where key='P1')='인센티브율 없음';
 perform public.gp_sales('policy','{"low":30,"high":40,"upto":5,"again":10,"vat":true,"days":30,"reason":"시험"}',boss,'');
 assert t.pts('P1')=27000,'99,000원의 부가세 제외 90,000원에 30%';
 -- 2. 5건과 6건 경계, 같은 결제 반복 저장
 for i in 2..7 loop u:=t.mine('c'||i);perform t.put(t.ord('P'||i,u,99000));perform t.put(t.ord('P'||i,u,99000,more=>'{"edited":1}'));end loop;
 assert (select array_agg(points order by id) from gp.sales_ledger)='{27000,27000,27000,27000,27000,36000,36000}','경계';
 -- 3. 반복매출, 월 관리 갱신
 select id into u from gp.members where email='c1@t.kr';
 perform t.put(t.ord('R1',u,200000));assert t.pts('R1')=18181,'반복 10%';
 perform t.put(t.ord('R1',u,200000,more=>'{"plan":{"bills":[{"reference":"b1","price":19900}]}}'));
 perform t.put(t.ord('R1',u,200000,more=>'{"plan":{"bills":[{"reference":"b1","price":19900},{"reference":"b2","price":19900}]}}'));
 assert t.pts('R1:bill:b1')+t.pts('R1:bill:b2')=3618,'갱신';
 perform t.put(t.ord('R1',u,200000,more=>'{"plan":{"bills":[{"reference":"b1","price":19900,"refunds":[{"amount":19900,"date":"2027-01-06T00:00:00Z"}]},{"reference":"b2","price":19900}]}}'));
 assert t.pts('R1:bill:b1')=0,'갱신분 환불';
 -- 4. 소액 사진 충전은 최초 자격을 쓰지 않는다
 u:=t.mine('photo','9002');
 perform t.put(jsonb_build_object('receipt','G1','uid',u,'email','a@t.kr','price',2900,'paid',true,'paidAt','2027-01-04T00:00:00Z','bankCode','G1'),'creditOrders');
 perform t.put(t.ord('G2',u,99000));
 assert t.pts('G1')=263 and t.pts('G2')=27000,'사진 10%, 홈페이지는 최초 30%';
 perform t.put(jsonb_build_object('receipt','G1','uid',u,'email','a@t.kr','price',2900,'paid',true,'paidAt','2027-01-04T00:00:00Z','bankCode','G1','refunded',2900),'creditOrders');
 assert t.pts('G1')=0,'충전 환불';
 -- 5. 적립하면 안 되는 것
 perform t.put(t.ord('N1',t.member('nobody'),99000));
 perform t.put(t.ord('N2',t.mine('tester'),99000,more=>'{"test":true}'));
 perform t.put(jsonb_build_object('receipt','N3','kind','photo','uid',t.mine('credit'),'paid',true,'pay',0));
 perform t.put(jsonb_build_object('receipt','N4','kind','site','uid',t.mine('site'),'paid',true));
 perform t.put(t.ord('N5',t.mine('wait'),99000,null));
 assert not exists(select 1 from gp.sales_ledger where payment like 'N%'),'제외';
 -- 6. 외주비: 확인 전 대기, 확인하면 뺀 금액으로, 나중에 바뀌면 차액만
 u:=t.mine('film','9002');perform t.put(t.ord('F1',u,1100000,more=>'{"service":"영상"}'));
 assert (select why from gp.sales_payment where key='F1')='외주비 확인' and t.pts('F1')=0;
 perform t.put(t.ord('F1',u,1100000,more=>'{"service":"영상","production":{"outside":330000}}'));
 assert t.pts('F1')=210000,'(110만-33만)/1.1 의 30%';
 perform t.put(t.ord('F1',u,1100000,more=>'{"service":"영상","production":{"outside":440000}}'));
 assert t.pts('F1')=180000 and (select count(*) from gp.sales_ledger where payment='F1')=2,'외주비 차액';
 perform public.gp_sales('cost','{"key":"F1","cost":330000,"reason":"견적 정정"}',boss,'');
 perform t.put(t.ord('F1',u,1100000,more=>'{"service":"영상","production":{"outside":440000},"y":1}'));
 assert t.pts('F1')=210000,'대표가 직접 고친 외주비가 우선';
 -- 7. 새 상품 이름은 대기했다가 기준을 정하면 적립
 perform t.put(t.ord('S1',t.mine('newitem','9003'),110000,more=>'{"service":"처음 보는 상품"}'));
 assert (select why from gp.sales_payment where key='S1')='상품 확인';
 perform public.gp_sales('product','{"name":"처음 보는 상품","first":true,"cost":false,"active":true,"reason":"등록"}',boss,'');
 assert t.pts('S1')=30000;
 -- 8. 부분 환불, 세 번 나눈 전액 환불, 환불 후 재결제
 u:=t.mine('back','9003');perform t.put(t.ord('B1',u,110000));
 perform t.put(t.ord('B1',u,110000,more=>'{"refundHistory":[{"date":"2027-01-06T00:00:00Z","amount":55000}]}'));
 assert t.pts('B1')=15000,'부분 환불';
 select id into u from gp.members where email='c6@t.kr'; -- 40%로 적립한 고객
 perform t.put(t.ord('P6',u,99000,more=>'{"refundHistory":[{"date":"2027-01-06T00:00:00Z","amount":33333},{"date":"2027-01-07T00:00:00Z","amount":33333},{"date":"2027-01-08T00:00:00Z","amount":32334}]}'));
 assert t.pts('P6')=0,'끝자리 오차 없음';
 assert (gp.sales_summary('9001')->>'count')::int=6,'전액 환불은 건수에서 빠진다';
 perform t.put(t.ord('P6B',u,99000));
 assert (select (kind,nth,rate)::text from gp.sales_payment where key='P6B')='(first,6,40)','재결제는 처음 순번과 비율 유지';
 select id into u from gp.members where email='c2@t.kr'; -- 30%로 산 고객이 6건 이후 환불하고 다시 사도 30%
 perform t.put(t.ord('P2',u,99000,more=>'{"refundHistory":[{"date":"2027-01-06T00:00:00Z","amount":99000}]}'));
 perform t.put(t.ord('P2B',u,99000));assert t.pts('P2B')=27000,'비율 갈아타기 방지';
 -- 9. 마감 경계(한국시간)
 assert gp.sales_payday('2027-01-19 23:59:59.9+09')='2027-01-20' and gp.sales_payday('2027-01-20 00:00:00+09')='2027-02-20' and gp.sales_payday('2026-12-20 00:00+09')='2027-01-20' and gp.sales_payday('2027-02-28 12:00+09')='2027-03-20' and gp.sales_payday('2027-12-31 23:00+09')='2028-01-20';
 -- 10. 비율을 바꿔도 지난 결제는 그대로
 n:=(select sum(points) from gp.sales_ledger);
 perform public.gp_sales('policy','{"low":1,"high":1,"upto":5,"again":1,"vat":false,"days":30,"reason":"변경 시험"}',boss,'');
 assert n=(select sum(points) from gp.sales_ledger);
 perform t.put(t.ord('P7',(select id from gp.members where email='c7@t.kr'),99000,more=>'{"refundHistory":[{"date":"2027-01-09T00:00:00Z","amount":99000}]}'));
 assert t.pts('P7')=0,'환불은 당시 비율로';
 assert t.fails('update gp.sales_ledger set points=1') like '%고치거나%' and t.fails('delete from gp.sales_audit') like '%고치거나%','장부 잠금';
 perform public.gp_sales('policy','{"low":30,"high":40,"upto":5,"again":10,"vat":true,"days":30,"reason":"원래대로"}',boss,'');
 -- 11. 오류가 나도 입금 확인은 저장
 perform t.put(t.ord('E1',null,99000)||'{"uid":"이상한값"}');
 assert (select body->>'paid' from public.gp_studio_live_rows where identity_key='E1') is not null and exists(select 1 from gp.sales_error where src='E1');

 -- 12. 영업 링크: 유입표, 하루 한 번 집계, 먼저 누른 직원 우선
 code:=public.gp_sales('link','{"staff":"9001","reason":"발급"}',boss,'')->>'code';code2:=public.gp_sales('link','{"staff":"9002","reason":"발급"}',boss,'')->>'code';
 assert code ~ '^[a-hj-kmnp-z2-9]{8}$' and code<>code2;
 tk:=public.gp_sales('click',jsonb_build_object('code',code,'source','kakao','host','','mobile',true),'','')->>'ticket';assert tk ~ '^[a-f0-9]{64}$';
 assert public.gp_sales('click',jsonb_build_object('code',code,'ticket',tk),'','')='{}' and public.gp_sales('click',jsonb_build_object('code',code2,'ticket',tk),'','')='{}','유입표 유지';
 assert (select clicks from gp.sales_visit where staff='9001')=1 and (select clicks from gp.sales_visit where staff='9002')=1;
 assert public.gp_sales('click','{"code":"aaaaaaaa"}','','')='{}','없는 코드';
 u:=t.member('joiner','010-1234-0001');sid:=t.session(u);
 assert public.gp_sales('bind',jsonb_build_object('ticket',tk),sid,'')->>'result'='done';
 assert (select staff||state||via from gp.sales_owner where member=u)='9001activelink';
 -- 유입 경로: 클릭부터 결제까지 이어지고, 이상한 값은 기록하지 않는다
 assert (select source from gp.sales_owner where member=u)='kakao','고객의 유입 경로';
 perform public.gp_sales('click',jsonb_build_object('code',code,'source','<script>','host','blog.naver.com/x?q=1'),'','');
 assert (select source||host from gp.sales_click order by made desc limit 1)='direct','이상한 경로 값';
 perform public.gp_sales('click',jsonb_build_object('code',code,'source','blog','host','blog.naver.com'),'','');perform t.put(t.ord('K1',u,99000));
 j:=public.gp_sales('sources','{"staff":"9002"}','',me);
 assert (select (r->>'clicks')||(r->>'joined')||(r->>'paid')||(r->>'spent') from jsonb_array_elements(j->'rows') r where r->>'source'='kakao')='11199000','카카오톡 클릭 1, 가입 1, 결제 1';
 assert (select sum((r->>'clicks')::int) from jsonb_array_elements(j->'rows') r)=3 and (select sum((r->>'clicks')::int) from jsonb_array_elements(j->'days') r)=3,'경로 합계와 날짜 합계';
 assert j->'recent'->2->>'state'='결제' and j->'recent'->2->>'shop'='joiner' and j->'recent'->0->>'host'='blog.naver.com' and j->'recent'->0->'shop'='null','최근 유입';
 assert (select sum((r->>'clicks')::int) from jsonb_array_elements(public.gp_sales('sources','{"staff":"9001"}','',other)->'rows') r)=1,'다른 직원 유입은 볼 수 없다';
 assert (select sum((r->>'clicks')::int) from jsonb_array_elements(public.gp_sales('sources','{}',boss,'')->'rows') r)=4 and (select r->>'source' from jsonb_array_elements(public.gp_sales('customers','{}','',me)->'rows') r where r->>'shop'='joiner')='kakao','대표는 전체';
 assert public.gp_sales('bind',jsonb_build_object('ticket',tk),sid,'')='{"clear":true}','유입표 재사용 불가';
 -- 이미 가입한 회원, 직원 본인, 같은 번호 재가입, 기간이 지난 클릭
 v:=t.member('old','01099990000');tk:=public.gp_sales('click',jsonb_build_object('code',code),'','')->>'ticket';
 assert public.gp_sales('bind',jsonb_build_object('ticket',tk),t.session(v),'')->>'result'='skip' and not exists(select 1 from gp.sales_owner where member=v),'기존 회원';
 perform public.gp_sales('staff','{"staff":"9001","phone":"010-5555-5555","email":"Me@t.kr","reason":"등록"}',boss,'');
 tk:=public.gp_sales('click',jsonb_build_object('code',code),'','')->>'ticket';v:=t.member('selfy','01055555555');
 perform public.gp_sales('bind',jsonb_build_object('ticket',tk),t.session(v),'');assert (select state||why from gp.sales_owner where member=v)='review직원 본인 정보와 같음';
 perform t.put(t.ord('W1',v,99000));assert (select why from gp.sales_payment where key='W1')='담당자 확인' and t.pts('W1')=0,'검토 중에는 적립 안 함';
 perform public.gp_sales('assign',jsonb_build_object('member',v,'staff','','reason','본인 가입'),boss,'');assert (select state from gp.sales_payment where key='W1')='none';
 tk:=public.gp_sales('click',jsonb_build_object('code',code),'','')->>'ticket';v:=t.member('twin','01012340001');
 perform public.gp_sales('bind',jsonb_build_object('ticket',tk),t.session(v),'');perform t.put(t.ord('W2',v,99000));
 perform public.gp_sales('assign',jsonb_build_object('member',v,'staff','9001','reason','다른 지점 확인'),boss,'');assert t.pts('W2')>0,'승인하면 적립';
 tk:=public.gp_sales('click',jsonb_build_object('code',code),'','')->>'ticket';update gp.sales_click set made=now()-interval '31 days' where digest=extensions.digest(tk,'sha256');
 v:=t.member('late');assert public.gp_sales('bind',jsonb_build_object('ticket',tk),t.session(v),'')='{"clear":true}' and not exists(select 1 from gp.sales_owner where member=v),'30일 경과';
 -- 비회원 신청 후 회원 연결
 tk:=public.gp_sales('click',jsonb_build_object('code',code2),'','')->>'ticket';
 insert into gp.requests(receipt,info) values('GP-GUEST','{}');perform public.gp_sales('request',jsonb_build_object('ticket',tk,'receipt','GP-GUEST'),'','');
 v:=t.member('guest');update gp.requests set member=v where receipt='GP-GUEST';assert (select staff||via from gp.sales_owner where member=v)='9002request','비회원 신청';
 -- 업체 전화번호 일치 후보와 과거 결제 포함
 insert into gp.tm_lead(phone,data,staff) values('01077770000','{"name":"후보상회","sms":"미동의","call":"관심"}','9002') returning id into lead1;
 insert into gp.tm_event values(lead1,1,'x','save','{}',now()-interval '1 hour');
 v:=t.member('cand','010-7777-0000');perform t.put(t.ord('C1',v,99000));
 j:=public.gp_sales('me','{}',boss,'');assert j->'candidates'->0->>'member'=v::text and j->'candidates'->0->>'staff'='9002','후보';
 perform public.gp_sales('assign',jsonb_build_object('member',v,'staff','9002','lead',lead1,'past',true,'reason','통화 확인'),boss,'');assert t.pts('C1')>0,'과거 결제 포함';
 insert into gp.tm_lead(phone,data,staff) values('01077770009','{"name":"아닌상회","sms":"미동의"}','9002') returning id into lead1;insert into gp.tm_event values(lead1,1,'x','save','{}',now()-interval '1 hour');
 u:=t.member('notours','01077770009');perform public.gp_sales('assign',jsonb_build_object('member',u,'staff','','lead',lead1,'reason','다른 경로'),boss,'');
 assert jsonb_array_length(public.gp_sales('me','{}',boss,'')->'candidates')=0 and (select state from gp.sales_owner where member=u)='rejected','후보에서 빼기';
 select t.id into lead1 from gp.tm_lead t where t.phone='01077770000';
 -- 담당자 변경은 앞으로의 결제에만
 perform public.gp_sales('assign',jsonb_build_object('member',v,'staff','9001','reason','담당 교체'),boss,'');perform t.put(t.ord('C2',v,110000));
 assert (select staff from gp.sales_ledger where payment='C1')='9002' and (select staff||kind from gp.sales_ledger where payment='C2')='9001repeat';
 -- 퇴사 후 결제
 perform public.gp_sales('staff','{"staff":"9003","left":"2027-01-10","reason":"퇴사"}',boss,'');
 perform t.put(t.ord('L1',(select id from gp.members where email='back@t.kr'),110000,'2027-01-10T14:59:00Z'));perform t.put(t.ord('L2',(select id from gp.members where email='back@t.kr'),110000,'2027-01-10T15:01:00Z'));
 assert t.pts('L1')>0 and t.pts('L2')=0,'퇴사일 이후 제외';

 -- 13. 권한: 직원은 본인 자료만, 바꾸는 명령은 전부 거부
 j:=public.gp_sales('me','{"staff":"9001"}','',other);assert j->>'who'='직원9002' and j->'staff' is null and j->'policies' is null;
 assert not exists(select 1 from jsonb_array_elements(public.gp_sales('ledger','{"staff":"9001"}','',other)->'rows') r where r->>'receipt' like 'P%'),'다른 직원 내역';
 assert not exists(select 1 from jsonb_array_elements(public.gp_sales('customers','{"staff":"9001"}','',other)->'rows') r where r->>'shop' like 'c%'),'다른 직원 고객';
 foreach q in array array['policy','product','link','linkOff','staff','assign','cost','adjust','confirm','hold','resume','pay','payCancel','close','members'] loop
  assert public.gp_sales(q,'{"staff":"9002","points":1000,"reason":"몰래","low":99,"high":99,"upto":0,"again":99,"vat":false,"days":30,"q":"c1"}','',other)->>'error'='권한이 없습니다.',q;end loop;
 assert public.gp_sales('me','{}','','')->>'auth'='false' and public.gp_sales('me','{}',t.session((select id from gp.members where email='c1@t.kr')),'')->>'auth'='false','고객 계정';
 assert public.gp_sales('leadLink',jsonb_build_object('lead',lead1),'',other)->>'code' is not null and t.fails(format('select public.gp_sales(%L,%L,%L,%L)','leadLink',jsonb_build_object('lead',lead1),'',me)) like '%담당 업체가%';
 assert t.fails('select public.gp_sales(''adjust'',''{"staff":"9001","points":5}'','''||boss||''','''')') like '%사유%','사유 필수';
end $$;
select 'PASS 장부, 링크, 권한' as result;

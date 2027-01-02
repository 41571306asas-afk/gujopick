-- 파트너 규칙 시험. tests/sales.sql 이 만든 도구(t.put, t.ord 등)를 쓴다. 실행: sh tests/sales.sh
\set ON_ERROR_STOP 1
create function t.ask(op text,p jsonb,s text) returns jsonb language sql as $$ select public.gp_sales('partner.'||op,p,s,'') $$;
create function t.self(r text,u uuid,price int,day text default '2027-02-05T03:00:00Z',more jsonb default '{}') returns jsonb language sql as $$ select t.ord(r,u,price,day,'{"way":"sample","site":"ST-none"}'::jsonb||more) $$;
-- 링크를 누르고 새로 가입한다
create function t.come(code text,e text,ph text default '') returns uuid language plpgsql as $$ declare k text;u uuid;begin k:=public.gp_sales('click',jsonb_build_object('code',code),'','')->>'ticket';u:=t.member(e,ph);perform public.gp_sales('bind',jsonb_build_object('ticket',k),t.session(u),'');return u;end $$;
do $$
declare boss text; u uuid; v uuid; w uuid; c uuid; sid text; sid2 text; s text; s2 text; code text; j jsonb; i int; n bigint; x gp.sales_statement; info jsonb:='{"name":"김파트","phone":"010-1111-2222","kind":"person","bank":"국민은행","account":"123-456-7890","holder":"김파트","agree":true}';
begin
 select t.session(id) into boss from gp.members where owner limit 1;
 -- 1. 등록: 로그인해야 하고, 확인할 값이 빠지면 막고, 대표가 정하기 전에는 링크가 없다
 assert t.ask('me','{}','')->>'auth'='false';
 u:=t.member('pa','01011112222');sid:=t.session(u);
 assert t.ask('me','{}',sid)->'partner'='null'::jsonb;
 assert t.fails(format('select t.ask(''save'',%L,%L)',info-'agree',sid)) like '%동의%';
 assert t.fails(format('select t.ask(''save'',%L,%L)',info||'{"account":"12"}',sid)) like '%계좌%';
 assert t.fails(format('select t.ask(''save'',%L,%L)',info||'{"kind":"biz","bizNo":"123"}',sid)) like '%사업자등록번호%';
 assert t.fails(format('select t.ask(''save'',%L,%L)',info,boss)) like '%대표 계정%';
 j:=t.ask('save',info,sid);assert j->>'state'='wait' and j->>'fresh'='true';
 select staff into s from gp.partner where member=u;assert s='P0001',s;
 j:=t.ask('me','{}',sid);assert j#>>'{partner,account}'='••••••7890' and j#>'{partner,now}' is null,'계좌는 끝 네 자리만 보이고, 기다리는 동안 링크는 없다';
 assert t.ask('board','{}',sid)->>'error'='대표 전용입니다.' and t.ask('on',jsonb_build_object('staff',s),sid)->>'error'='대표 전용입니다.';
 j:=t.ask('board','{}',boss);assert j#>>'{partners,0,state}'='wait' and j#>>'{partners,0,account}'='1234567890';
 -- 직원 화면과 TM 화면에는 나오지 않는다
 j:=public.gp_sales('me','{}',boss,'');assert not exists(select 1 from jsonb_array_elements(j->'staff') e where e->>'id' like 'P%');
 assert not exists(select 1 from jsonb_array_elements(public.gp_tm_v1('list','{}',boss,'')->'staff') e where e->>'id' like 'P%');
 perform t.ask('on',jsonb_build_object('staff',s),boss);
 code:=t.ask('me','{}',sid)#>>'{partner,now,link}';assert length(code)=8;
 -- 계좌를 다시 적지 않고 고치면 그대로 남는다
 perform t.ask('save',info||'{"account":"","bank":"신한은행"}',sid);assert (select account||bank from gp.partner where staff=s)='1234567890신한은행';
 -- 2. 링크로 가입한 고객의 결제: 99,000 / 199,000 / 990,000 의 30%. 같은 결제가 다시 저장되어도 한 번만
 c:=t.come(code,'pc1');
 perform t.put(t.self('PA1',c,99000));perform t.put(t.self('PA1',c,99000,more=>'{"edited":1}'));assert t.pts('PA1')=29700;
 perform t.put(t.self('PA2',c,199000,more=>'{"way":"url"}'));assert t.pts('PA2')=59700;
 perform t.put(t.self('PA3',t.come(code,'pc2'),990000,more=>'{"way":"hub","service":"웹플랫폼","site":null,"hub":"h1"}'));assert t.pts('PA3')=297000,'웹플랫폼';
 -- 직원 고객의 웹플랫폼 결제는 예전처럼 상품 확인을 기다린다
 perform t.put(t.self('PZ1',t.mine('pz1'),990000,more=>'{"way":"hub","service":"웹플랫폼","hub":"h2"}'));assert (select why from gp.sales_payment where key='PZ1')='상품 확인';
 -- 구조픽이 맡아서 만든 제작 주문, 월 관리, 사진 충전은 적립하지 않는다
 perform t.put(t.ord('PA4',c,500000,'2027-02-05T03:00:00Z'));assert t.pts('PA4')=0 and (select why from gp.sales_payment where key='PA4')='파트너 적립 대상 아님';
 perform t.put(t.self('PA1',c,99000,more=>'{"plan":{"bills":[{"reference":"b1","price":19900}]}}'));assert t.pts('PA1:bill:b1')=0;
 -- 3. 링크 없이 온 고객, 링크를 누르기 전에 이미 가입한 고객, 파트너 본인은 적립하지 않는다
 perform t.put(t.self('PA5',t.member('free'),99000));assert t.pts('PA5')=0;
 v:=t.member('early');perform pg_sleep(.01);j:=public.gp_sales('click',jsonb_build_object('code',code),'','');perform public.gp_sales('bind',jsonb_build_object('ticket',j->>'ticket'),t.session(v),'');
 perform t.put(t.self('PA6',v,99000));assert t.pts('PA6')=0;
 perform t.put(t.self('PA7',u,99000));assert t.pts('PA7')=0;
 -- 같은 전화번호면 대표가 확인할 때까지 기다린다
 w:=t.come(code,'same','010-1111-2222');perform t.put(t.self('PA8',w,99000));assert (select why from gp.sales_payment where key='PA8')='담당자 확인' and t.pts('PA8')=0;
 j:=t.ask('board','{}',boss);assert jsonb_array_length(j->'reviews')=1;
 assert not exists(select 1 from jsonb_array_elements(public.gp_sales('me','{}',boss,'')->'reviews') e where e->>'staff' like 'P%');
 perform public.gp_sales('assign',jsonb_build_object('member',w,'staff',s,'reason','가족 아님 확인'),boss,'');assert t.pts('PA8')=29700;
 -- 4. 넘긴 홈페이지: 만든 파트너에게 간다. 받은 사장님이 직원 고객이어도 한 번만 적립된다
 v:=t.mine('owner1','9002');
 perform t.put(jsonb_build_object('receipt','ST-g1','kind','site','uid',v,'email','x@t.kr','from',jsonb_build_object('uid',u,'at','2027-02-01T00:00:00Z')));
 perform t.put(t.self('PG1',v,99000,more=>'{"site":"ST-g1"}'));
 assert (select string_agg(staff||':'||points,',') from gp.sales_ledger where payment='PG1')=s||':29700','넘긴 홈페이지';
 perform t.put(t.self('PG2',v,99000,more=>'{"site":"ST-none"}'));assert (select staff from gp.sales_ledger where payment='PG2')='9002','넘기지 않은 것은 직원 몫';
 -- 파트너가 아닌 사람이 넘긴 것은 적립하지 않는다
 v:=t.member('owner2');perform t.put(jsonb_build_object('receipt','ST-g2','kind','site','uid',v,'email','x@t.kr','from',jsonb_build_object('uid',t.member('plain'),'at','2027-02-01T00:00:00Z')));
 perform t.put(t.self('PG3',v,99000,more=>'{"site":"ST-g2"}'));assert t.pts('PG3')=0;
 -- 지금까지 5건(PA1,PA2,PA3,PA8,PG1). 화면에는 상호 첫 글자만, 넘긴 것은 상호가 보인다
 assert (select count(*) from gp.sales_ledger where staff=s and kind in ('first','repeat'))=5;
 j:=gp.partner_items(s,'2027-02-20',false);assert j::text like '%P**%' and j::text like '%"PG1"%' and j::text not like '%"PA1"%',j::text;
 -- 5. 9건까지 30%, 10건째에 모두 40%
 for i in 1..4 loop perform t.put(t.self('PB'||i,t.come(code,'pb'||i),99000));end loop;
 assert t.pts('PA1')=29700 and t.pts('PB4')=29700 and (select max(rate) from gp.sales_payment where staff=s)=30,'9건';
 perform t.put(t.self('PB5',t.come(code,'pb5'),99000));
 assert t.pts('PA1')=39600 and t.pts('PA2')=79600 and t.pts('PA3')=396000 and t.pts('PB5')=39600 and (select min(rate) from gp.sales_payment where staff=s)=40,'10건이면 첫 건부터 40%';
 assert (select sum(points) from gp.sales_ledger where staff=s and period='2027-02-20')=8*39600+79600+396000;
 -- 다음 기간(20일부터)의 결제는 다시 1건부터
 perform t.put(t.self('PC1',t.come(code,'pn1'),99000,'2027-02-19T15:00:00Z'));assert (select rate from gp.sales_payment where key='PC1')=30 and t.pts('PC1')=29700;
 perform t.put(t.self('PC2',t.come(code,'pn2'),99000,'2027-02-19T14:59:59Z'));assert (select rate from gp.sales_payment where key='PC2')=40,'19일 밤 11시 59분은 지난 기간';
 -- 환불로 9건이 되면 30%로 돌아오고, 부분 환불은 건수에 남는다
 perform t.put(t.self('PC2',(select member from gp.sales_payment where key='PC2'),99000,'2027-02-19T14:59:59Z','{"refundHistory":[{"amount":99000,"date":"2027-02-19T14:59:59Z"}]}'));assert t.pts('PC2')=0 and t.pts('PA1')=39600,'아직 10건';
 perform t.put(t.self('PB5',(select member from gp.sales_payment where key='PB5'),99000,more=>'{"refundHistory":[{"amount":99000,"date":"2027-02-10T00:00:00Z"}]}'));assert t.pts('PB5')=0 and t.pts('PA1')=29700 and t.pts('PA3')=297000,'9건으로 줄면 30%';
 perform t.put(t.self('PB6',t.come(code,'pb6'),99000));assert t.pts('PA1')=39600,'다시 10건';
 perform t.put(t.self('PB1',(select member from gp.sales_payment where key='PB1'),99000,more=>'{"refundHistory":[{"amount":49500,"date":"2027-02-11T00:00:00Z"}]}'));assert t.pts('PB1')=19800 and t.pts('PA1')=39600,'부분 환불';
end $$;
select 'PASS 파트너 등록, 링크, 넘긴 홈페이지, 9·10건 경계, 환불';
do $$
declare boss text; s text; sid text; sid2 text; s2 text; j jsonb; x gp.sales_statement; n bigint; u uuid; r jsonb;
begin
 select t.session(id) into boss from gp.members where owner limit 1;select staff,t.session(member) into s,sid from gp.partner where staff='P0001';
 -- 두 번째 파트너는 사업자, 세 번째는 3.3%
 u:=t.member('biz');sid2:=t.session(u);perform t.ask('save','{"name":"박사업","phone":"01033334444","kind":"biz","bizNo":"123-45-67890","bizName":"박디자인","bank":"농협은행","account":"99988877766","holder":"박디자인","agree":true}',sid2);
 perform t.ask('on',jsonb_build_object('member',u),boss);select staff into s2 from gp.partner where member=u;
 perform t.put(t.self('PD1',t.come((select code from gp.sales_link where staff=s2),'pd1'),99000));
 u:=t.member('three');perform t.ask('add',jsonb_build_object('member',u),boss);perform t.ask('percent',jsonb_build_object('staff','P0003','percent','3'),boss);
 perform t.put(t.self('PE1',t.come((select code from gp.sales_link where staff='P0003'),'pe1'),99000));
 assert t.fails(format('select t.ask(''percent'',%L,%L)','{"staff":"P0003","percent":"9"}',boss)) like '%세율%';
 -- 마감: 지난 기간으로 만들기 위해 시각을 바꾸는 대신 마감 함수를 그 날짜로 돌린다
 update t.today set d='2027-02-20';perform gp.sales_close();
 select * into x from gp.sales_statement where staff=s and period='2027-02-20';
 -- 9건 39,600(한 건은 반만 환불) + 79,600 + 396,000
 assert x.payable=7*39600+19800+79600+396000 and x.tax=floor(x.payable*2/1000)*10 and x.local_tax=x.tax/100*10 and x.net=x.payable-x.tax-x.local_tax,x::text;
 select * into x from gp.sales_statement where staff=s2;assert x.payable=29700 and x.tax=0 and x.net=29700,'사업자는 떼지 않는다';
 select * into x from gp.sales_statement where staff='P0003';assert x.tax=890 and x.local_tax=80 and x.net=28730,'3.3%';
 -- 정산서가 나온 뒤 환불은 다음 달에서 40%로 준 만큼 뺀다
 perform t.put(t.self('PB2',(select member from gp.sales_payment where key='PB2'),99000,more=>'{"refundHistory":[{"amount":99000,"date":"2027-02-21T00:00:00Z"}]}'));
 assert (select points||'/'||period from gp.sales_ledger where payment='PB2' and kind='refund')='-39600/2027-03-20' and (select rate from gp.sales_payment where key='PA1')=40;
 -- 직원 화면의 정산서 목록에는 나오지 않고, 파트너 화면에는 본인 것만 나온다
 assert not exists(select 1 from jsonb_array_elements(public.gp_sales('me','{}',boss,'')->'statements') e where e->>'staff' like 'P%');
 j:=t.ask('me','{}',sid2);assert jsonb_array_length(j#>'{partner,statements}')=1;
 select * into x from gp.sales_statement where staff=s;
 assert t.ask('sheet',jsonb_build_object('id',x.id),sid2)->>'error' like '정산서를%' and jsonb_array_length(t.ask('sheet',jsonb_build_object('id',x.id),sid)->'items')>=10;
 -- 보냈어요: 한 번에 확정과 지급. 두 번 누르면 막는다
 perform t.ask('paid',jsonb_build_object('id',x.id,'date','2027-02-20'),boss);
 assert (select state from gp.sales_statement where id=x.id)='paid' and (select sum(amount) from gp.sales_payout where statement=x.id)=x.net;
 assert t.fails(format('select t.ask(''paid'',%L,%L)',jsonb_build_object('id',x.id),boss)) is not null;
 assert t.ask('paid',jsonb_build_object('id',x.id),sid)->>'error'='대표 전용입니다.';
 perform t.ask('paid',jsonb_build_object('id',(select id from gp.sales_statement where staff=s2),'date','2027-02-20'),boss);
 -- 세무 자료: 보낸 달 기준. 나누어 보내도 세금의 합이 정산서와 같다
 perform public.gp_sales('confirm',jsonb_build_object('id',g.id,'reason','시험'),boss,'') from gp.sales_statement g where staff='P0003';
 perform public.gp_sales('pay',jsonb_build_object('id',g.id,'amount',10000,'date','2027-02-22','reason','일부'),boss,'') from gp.sales_statement g where staff='P0003';
 perform public.gp_sales('pay',jsonb_build_object('id',g.id,'amount',18730,'date','2027-03-02','reason','나머지'),boss,'') from gp.sales_statement g where staff='P0003';
 j:=t.ask('tax','{"month":"2027-02"}',boss)->'rows';assert jsonb_array_length(j)=3,j::text;
 assert exists(select 1 from jsonb_array_elements(j) e where e->>'staff'=s and (e->>'gross')::bigint=x.payable and (e->>'tax')::bigint=x.tax and (e->>'local')::bigint=x.local_tax and (e->>'net')::bigint=x.net);
 assert exists(select 1 from jsonb_array_elements(j) e where e->>'kind'='biz' and e->>'bizNo'='1234567890' and (e->>'tax')::int=0);
 j:=t.ask('tax','{"year":"2027"}',boss)->'rows';assert (select sum((e->>'gross')::bigint)||'/'||sum((e->>'tax')::bigint)||'/'||sum((e->>'local')::bigint) from jsonb_array_elements(j) e where e->>'staff'='P0003')='29700/890/80',j::text;
 assert t.fails(format('select t.ask(''tax'',''{}'',%L)',boss)) is not null and t.ask('tax','{"year":"2027"}',sid)->>'error'='대표 전용입니다.';
 -- 종료: 링크가 꺼지고, 쌓인 것은 남는다
 perform t.ask('off',jsonb_build_object('staff',s2),boss);assert not exists(select 1 from gp.sales_link where staff=s2 and active);
 assert public.gp_sales('click',jsonb_build_object('code',(select code from gp.sales_link where staff=s2)),'','')='{}'::jsonb;
 assert t.fails(format('select t.ask(''save'',''{"name":"박사업"}'',%L)',sid2)) like '%끝난 계정%';
 -- 탈퇴해도 장부와 파트너 기록은 남는다
 delete from gp.members where id=(select member from gp.partner where staff=s2);assert exists(select 1 from gp.partner where staff=s2 and member is null and account<>'');
end $$;
select 'PASS 파트너 마감, 2.2%·3.3%·사업자, 지급, 세무 자료, 종료';
-- 보고서: 누가 누구를 데려와 무엇을 결제했는지. 장부와 1원도 다르지 않아야 한다
do $$
declare boss text; sid text; s text:='P0001'; j jsonb; k jsonb; u uuid; c uuid; code text;
begin
 select t.session(id) into boss from gp.members where owner limit 1;select t.session(member) into sid from gp.partner where staff=s;select x.code into code from gp.sales_link x where staff=s and active;
 assert t.ask('report','{}',sid)->>'error'='대표 전용입니다.','파트너는 볼 수 없다';
 j:=t.ask('report',jsonb_build_object('staff',s),boss);
 -- 결제는 장부의 결제와 같고, 적립 합계도 같다
 assert (select count(*) from jsonb_array_elements(j->'orders') e where (e->>'points')::bigint<>0)=(select count(*) from (select payment from gp.sales_ledger where staff=s and payment is not null group by 1 having sum(points)<>0) q);
 assert (select sum((e->>'points')::bigint) from jsonb_array_elements(j->'orders') e)=(select sum(points) from gp.sales_ledger where staff=s and payment is not null),j->>'people';
 assert not exists(select 1 from jsonb_array_elements(j->'orders') e where e->>'staff'<>s) and not exists(select 1 from jsonb_array_elements(j->'customers') e where e->>'staff'<>s);
 -- 모든 주문의 손님이 손님 목록에 있다(링크든 넘긴 홈페이지든)
 assert not exists(select 1 from jsonb_array_elements(j->'orders') e where not exists(select 1 from jsonb_array_elements(j->'customers') z where z->>'id'=e->>'member')),'손님 목록에 없는 주문';
 assert exists(select 1 from jsonb_array_elements(j->'orders') e where e->>'key'='PG1' and (e->>'given')::boolean) and exists(select 1 from jsonb_array_elements(j->'customers') e where e->>'via'='give'),'넘긴 홈페이지';
 assert exists(select 1 from jsonb_array_elements(j->'orders') e where e->>'label'='전액 환불') and exists(select 1 from jsonb_array_elements(j->'orders') e where e->>'label'='일부 환불');
 -- 결제 전 주문과 가입만 한 손님도 보인다. 취소한 주문, 시험 주문은 빼고, 결제하면 같은 주문이 결제로 바뀐다(두 번 세지 않는다)
 c:=t.come(code,'wait1');perform t.put(t.self('PW1',c,99000,null,'{"status":"견적 제안","date":"2027-02-12T00:00:00Z","trial":{"start":"2027-02-12T00:00:00Z","end":"2000-01-01T00:00:00Z"}}'));
 perform t.put(t.self('PW2',c,99000,null,'{"status":"취소됨","date":"2027-02-12T00:00:00Z"}'));perform t.put(t.self('PW3',c,99000,null,'{"status":"입금 대기","date":"2027-02-12T00:00:00Z","test":true}'));
 perform t.come(code,'only1');
 j:=t.ask('report',jsonb_build_object('staff',s),boss);
 assert (select e->>'label' from jsonb_array_elements(j->'orders') e where e->>'key'='PW1')='무료 공개 끝남' and not exists(select 1 from jsonb_array_elements(j->'orders') e where e->>'key' in ('PW2','PW3')),j->>'orders';
 assert (select e->>'stage' from jsonb_array_elements(j->'customers') e where e->>'id'=c::text)='결제 전' and (select e->>'stage' from jsonb_array_elements(j->'customers') e where e->>'shop'='only1')='가입';
 perform t.put(t.self('PW1',c,99000,null,'{"status":"입금 대기","date":"2027-02-12T00:00:00Z"}'));assert (select e->>'label' from jsonb_array_elements(t.ask('report','{}',boss)->'orders') e where e->>'key'='PW1')='입금 확인 전';
 perform t.put(t.self('PW1',c,99000,'2027-02-25T03:00:00Z','{"status":"정식 운영","date":"2027-02-12T00:00:00Z"}'));
 j:=t.ask('report',jsonb_build_object('staff',s),boss);assert (select count(*)||min(e->>'label') from jsonb_array_elements(j->'orders') e where e->>'key'='PW1')='1결제 완료';
 -- 기간: 2월 25일 하루만 보면 그날 결제한 한 건과 그 손님만
 k:=t.ask('report',jsonb_build_object('staff',s,'from','2027-02-25','to','2027-02-25'),boss);assert jsonb_array_length(k->'orders')=1 and exists(select 1 from jsonb_array_elements(k->'customers') e where e->>'id'=c::text);
 -- 모두 보기: 직원, 파트너, 링크 없이 온 결제가 한 번씩만 나온다
 u:=t.member('walkin');perform t.put(t.ord('PZW',u,99000,'2027-02-25T03:00:00Z'));
 j:=t.ask('report','{}',boss);assert (select count(*) from jsonb_array_elements(j->'orders') e where (e->>'paid')::boolean)=(select count(*) from gp.sales_payment),'모든 결제가 한 번씩';
 assert (select e->>'staff' from jsonb_array_elements(j->'orders') e where e->>'key'='PZW')='' and (select count(distinct e->>'key') from jsonb_array_elements(j->'orders') e)=jsonb_array_length(j->'orders');
 assert (select sum((e->>'points')::bigint) from jsonb_array_elements(j->'orders') e)=(select sum(points) from gp.sales_ledger where payment is not null),'적립 합계가 장부와 같다';
end $$;
select 'PASS 보고서: 손님, 주문, 결제, 환불, 기간, 장부와 합계 일치';

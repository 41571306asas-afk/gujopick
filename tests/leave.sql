do $$
declare a uuid;b uuid;c uuid;e uuid;boss uuid;s uuid;r jsonb;q uuid;n int;
begin
 boss:=t.join('boss@x.invalid',true);a:=t.join('a@x.invalid');b:=t.join('b@x.invalid');c:=t.join('c@x.invalid');e:=t.join('e@x.invalid');
 -- a: 카카오로 가입, 돈을 낸 적 없음. ME, 홈페이지, 웹플랫폼, 상담, 문의가 있다
 insert into gp.kakao_links values(repeat('a',64),'123',a);
 insert into gp.me_sites(owner,handle) values(a,'aa') returning site into s;insert into gp.me_letters(site) values(s);insert into gp.me_files(site,key) values(s,'f/1');insert into gp.me_tools(site) values(s);insert into gp.me_past values('2026-12-01',s);
 insert into gp.me_sites(owner,handle) values(b,'bb') returning site into s;insert into gp.me_team values(s,a);insert into gp.me_past values('2026-12-01',s);
 insert into gp.requests(receipt,member,info) values('GP-1',a,'{"name":"홍길동","phone":"010","services":["homepage"],"type":"폼"}'),('GP-2',b,'{"name":"다른이"}');
 insert into gp.revisions(member,content) values(a,'고쳐 주세요');insert into gp.sales_owner values(a,'7127');insert into gp.me_ref_signup values(a,b);insert into gp.limits values('account:a@x.invalid',3,now()+interval '1 hour');
 insert into gp.talk_rooms(owner) values(a) returning id into q;insert into gp.talks(room,tel) values(q,'010');
 insert into public.gp_studio_live_rows(category,identity_key,body) values
  ('orders','ST-1',jsonb_build_object('receipt','ST-1','kind','site','uid',a,'email','a@x.invalid','shop','에이')),('orders','PJ-1',jsonb_build_object('receipt','PJ-1','kind','service','uid',a,'email','a@x.invalid','trial','{"key":"k"}'::jsonb)),
  ('orders','ST-2',jsonb_build_object('receipt','ST-2','kind','site','uid',b,'email','b@x.invalid')),
  ('files','img-1',jsonb_build_object('id','img-1','uid',a)),('files','img-2',jsonb_build_object('id','img-2','uid',b)),('wallet',a::text,'3'),('wallet',b::text,'5'),
  ('audit','x1',jsonb_build_object('uid',a,'email','a@x.invalid','receipt','PJ-1')),('audit','x2',jsonb_build_object('uid',b,'email','b@x.invalid'));
 insert into public.gp_studio_docs(id,rev,body) values(t.doc('site|ST-1'),3,jsonb_build_object('uid',a,'draft','x')),(t.doc('leads|ST-1'),1,'{"rows":[{"phone":"010"}]}'),(t.doc('leads|ST-2'),1,'{"rows":[{"phone":"011"}]}'),(t.doc('order|S1'),1,jsonb_build_object('uid',a,'total',9000,'keys','{"k":1}'::jsonb)),(t.doc('shop|ST-1'),1,'{"account":{"no":"1"},"months":["2026-12"]}');
 insert into public.gp_hub_rows(hub,t,id,body) values('_','hubs','h1',jsonb_build_object('id','h1','owner',a)),('_','slugs','에이','{"id":"에이","hub":"h1"}'),('h1','conf','main','{"logo":"/api/hub?pic=0123456789abcdef0123456789abcdef"}'),('h1','members','m1','{"phone":"010"}'),
  ('_','hubs','h2',jsonb_build_object('id','h2','owner',b)),('_','slugs','비','{"id":"비","hub":"h2"}'),('h2','members','m1','{"phone":"012"}');

 -- 아무나 부르지 못한다
 assert public.gp_leave('look','{}')->>'login'='true','로그인 없이';
 assert public.gp_leave('look',jsonb_build_object('sid',t.sid('b@x.invalid'),'member',a))->>'error'='총관리자만 할 수 있어요.','남의 계정';
 assert public.gp_leave('go',jsonb_build_object('sid',t.sid('boss@x.invalid'),'word','탈퇴'))->>'error' like '총관리자 계정은%','총관리자';
 r:=public.gp_leave('look',jsonb_build_object('sid',t.sid('a@x.invalid')));
 assert r->'stops'='[]' and r#>>'{user,kakao}'='true' and r#>>'{pages,0,handle}'='aa' and r#>>'{pages,0,n}'='1' and r->>'asks'='1','보기 '||r;
 assert public.gp_leave('go',jsonb_build_object('sid',t.sid('a@x.invalid'),'word','네'))->>'error' like '%적어 주세요%','글자 확인';
 assert (select count(*) from gp.members where id=a)=1,'틀리면 그대로';

 r:=public.gp_leave('go',jsonb_build_object('sid',t.sid('a@x.invalid'),'word','탈퇴','why','그냥','docs',jsonb_build_array(t.doc('leads|ST-1'),t.doc('site|ST-1')),'trim',jsonb_build_array(t.doc('shop|ST-1'))));
 assert r->>'ok'='true' and r->>'kept'='false' and r->'pics'='["0123456789abcdef0123456789abcdef"]' and r#>>'{kakao,0,id}'='123','탈퇴 '||r;
 assert not exists(select 1 from gp.members where id=a) and not exists(select 1 from gp.sessions where member=a) and not exists(select 1 from gp.me_sites where handle='aa') and not exists(select 1 from gp.talks) and not exists(select 1 from gp.revisions),'회원 자료';
 assert (select info::text from gp.requests where receipt='GP-1') not like '%홍길동%' and (select removed is not null and member is null from gp.requests where receipt='GP-1') and (select info->>'name' from gp.requests where receipt='GP-2')='다른이','상담신청';
 assert (select array_agg(key) from gp.me_files_gone)='{f/1}' and (select count(*) from gp.me_past)=1,'ME 파일과 통계';
 assert (select array_agg(identity_key order by identity_key) from public.gp_studio_live_rows where category in('orders','wallet','audit'))=(select array_agg(x order by x) from unnest(array['ST-2',b::text,'x2']) x),'홈페이지';
 assert (select body->>'removing' from public.gp_studio_live_rows where identity_key='img-1')='true' and (select body ? 'removing' from public.gp_studio_live_rows where identity_key='img-2')=false,'사진';
 assert (select body->>'rev' from public.gp_studio_live_rows where category='_meta')='8','저장소 번호';
 assert (select count(*) from public.gp_studio_docs where body ? 'gone')=2 and (select body->'rows'->0->>'phone' from public.gp_studio_docs where id=t.doc('leads|ST-2'))='011' and (select body->>'total'='9000' and not body ? 'keys' from public.gp_studio_docs where id=t.doc('order|S1')) and (select body ? 'months' and not body ? 'account' from public.gp_studio_docs where id=t.doc('shop|ST-1')),'홈페이지 글';
 assert (select count(*) from public.gp_hub_rows)=3 and not exists(select 1 from public.gp_hub_rows where body::text like '%h1%' or hub='h1'),'웹플랫폼';
 assert (select g.kept is null and g.why='그냥' and g.boss is null from gp.gone g where g.id=a),'기록';
 assert public.gp_leave('look',jsonb_build_object('sid',t.sid('a@x.invalid')))->>'login'='true','다시 로그인 필요';
 a:=t.join('a@x.invalid');assert a is not null,'같은 이메일로 다시 가입';

 -- b: 비밀번호로 가입하고 돈을 낸 적이 있다
 assert public.gp_leave('go',jsonb_build_object('sid',t.sid('b@x.invalid'),'word','탈퇴'))->>'error'='비밀번호가 맞지 않아요.','비밀번호';
 for n in 1..8 loop r:=public.gp_leave('go',jsonb_build_object('sid',t.sid('b@x.invalid'),'password','틀림'));end loop;
 assert r->>'error' like '%여러 번%','여러 번 틀림 '||r;delete from gp.limits;
 insert into public.gp_studio_live_rows(category,identity_key,body) values('orders','PJ-2',jsonb_build_object('receipt','PJ-2','kind','service','uid',b,'email','b@x.invalid','shop','비가게','paid','2026-12-20T00:00:00Z','quote','{"price":99000}'::jsonb,'service','홈페이지','profile','{"phone":"010"}'::jsonb,'status','정식 운영','plan','{"price":9900,"end":"2027-01-20","bills":[{"price":9900}],"auto":{"on":false,"num":"1234"}}'::jsonb,'contract','{"signer":"홍길동"}'::jsonb,'staff','{"cost":500,"memo":"비밀"}'::jsonb)),('audit','x3',jsonb_build_object('uid',b,'email','b@x.invalid','receipt','PJ-2','label','입금')),('orders','PJ-3',jsonb_build_object('receipt','PJ-3','kind','service','uid',b,'paying',true));
 assert public.gp_leave('go',jsonb_build_object('sid',t.sid('b@x.invalid'),'password','pass1234'))->'stops'='["paying"]','결제 중';
 delete from public.gp_studio_live_rows where identity_key='PJ-3';
 insert into gp.me_billing(owner,sub) values(b,'s1');assert public.gp_leave('look',jsonb_build_object('sid',t.sid('b@x.invalid')))->'stops'='["billing"]','자동결제';update gp.me_billing set ended=true;
 r:=public.gp_leave('go',jsonb_build_object('sid',t.sid('b@x.invalid'),'password','pass1234'));
 assert r->>'kept'='true','보관 '||r;
 assert not exists(select 1 from gp.members where id=b) and (select kept->>'email'='b@x.invalid' and kept#>>'{papers,0,contract,signer}'='홍길동' and until>now()+interval '4 years' from gp.gone where id=b),'5년 보관';
 assert (select body->>'uid'=b::text and body->>'paid' is not null and body#>>'{quote,price}'='99000' and body->>'shop'='탈퇴한 고객' and not body ? 'profile' and body::text !~ 'b@x|비밀|홍길동|1234' and body#>>'{plan,stop}'='true' and body#>>'{plan,bills,0,price}'='9900' and body#>>'{staff,cost}'='500' from public.gp_studio_live_rows where identity_key='PJ-2'),'낸 돈 기록';
 assert (select count(*)=1 and bool_and(not body ? 'email' and identity_key=md5(body::text)) from public.gp_studio_live_rows where category='audit'),'처리 기록';

 -- c: ME에서 팔고 정산까지 받았다
 insert into gp.me_sites(owner,handle) values(c,'cc') returning site into s;insert into gp.checkout_requests(buyer,seller,fulfillment) values(e,c,'new') returning id into q;insert into gp.checkout_events(request_id,amount) values(q,10000);
 insert into gp.settle_orders values(q,c,s,now(),null);insert into gp.settle_lines(seller,ord,net) values(c,q,9000);insert into gp.settle_sellers values(c,'k','1234','010','서울');
 assert public.gp_leave('go',jsonb_build_object('sid',t.sid('c@x.invalid'),'password','pass1234'))->'stops'='["settle", "trade"]','정산 전';
 assert public.gp_leave('look',jsonb_build_object('sid',t.sid('e@x.invalid')))->'stops'='["trade"]','산 사람도 배송 중이면 기다린다';
 update gp.settle_orders set released=current_date;insert into gp.settle_payouts(seller,amount,state) values(c,9000,'sent');update gp.checkout_requests set fulfillment='completed';
 r:=public.gp_leave('go',jsonb_build_object('sid',t.sid('boss@x.invalid'),'member',c,'word','틀림@x.invalid'));assert r->>'error' like '%이메일을%','총관리자 확인';
 r:=public.gp_leave('go',jsonb_build_object('sid',t.sid('boss@x.invalid'),'member',c,'word','C@x.invalid '));assert r->>'ok'='true' and r->>'kept'='true','총관리자 처리 '||r;
 assert (select email like 'gone-%' and name='탈퇴한 회원' and phone='' and not active from gp.members where id=c) and not exists(select 1 from gp.profiles where id=c) and not exists(select 1 from gp.sessions where member=c) and (select tel='' and key is null from gp.settle_sellers where member=c),'비운 회원';
 assert (select g.boss is not null from gp.gone g where id=c) and (select net from gp.settle_lines)=9000,'정산 기록';
 assert public.gp_leave('go',jsonb_build_object('sid',t.sid('boss@x.invalid'),'member',c,'word','x'))->>'error' like '이미 탈퇴%','두 번';
 update gp.gone set until=now()-interval '1 day' where kept is not null;r:=public.gp_leave('sweep','{}');assert r->>'cleared'='2','5년 뒤 '||r;assert not exists(select 1 from gp.gone where kept is not null),'보관 기록 비움';
 raise notice 'PASS 탈퇴 %',(select count(*) from gp.gone);
end $$;

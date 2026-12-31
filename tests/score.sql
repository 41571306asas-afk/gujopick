-- 검색 성적표 규칙. 하나라도 어긋나면 멈춘다. 실행: tests/score.sh
\set QUIET 1
create function t.call(mail text,op text,p jsonb default '{}') returns jsonb language sql as $$ select public.gp_call(op,p,case when mail='' then '' else t.sid(mail) end,'test') $$;
create function t.ok(name text,yes boolean) returns text language plpgsql as $$ begin if yes is distinct from true then raise exception 'FAIL %',name;end if;return 'PASS '||name;end $$;
create function t.save(mail text,who uuid,x jsonb) returns jsonb language sql as $$ select t.call(mail,'scoreSave',jsonb_build_object('userId',who,'shopName','연남로스터리','period','2026-12')||x) $$;
create table t.ids(k text primary key,id uuid);
insert into t.ids values('boss',t.join('boss@x.kr',true)),('a',t.join('a@x.kr')),('b',t.join('b@x.kr'));
\t on
\pset format unaligned
select t.ok('로그인하지 않으면 거절',t.save('',(select id from t.ids where k='a'),'{"placeViews":1}')->>'error' like '로그인%');
select t.ok('고객은 적을 수 없음',t.save('a@x.kr',(select id from t.ids where k='a'),'{"placeViews":1}')->>'error' like '관리자%' and not exists(select 1 from gp.scores));
select t.ok('고객은 지울 수 없음',t.call('a@x.kr','scoreDrop','{"id":1}')->>'error' like '관리자%');
select t.ok('총관리자가 적으면 전체 목록이 돌아옴',jsonb_array_length(t.save('boss@x.kr',(select id from t.ids where k='a'),'{"placeViews":1240,"homepageVisits":"386","inquiries":12,"memo":"  메뉴 글에서 많이 들어왔어요.  "}')->'rows')=1);
select t.ok('재지 않은 값은 비어 있음',(select (x->'placeViews')='null'::jsonb and x->>'homepageVisits'='0' and x->>'userId' is not null from jsonb_array_elements(t.save('boss@x.kr',(select id from t.ids where k='b'),'{"placeViews":"","homepageVisits":0}')->'rows') x where x->>'homepageVisits'='0'));
select t.ok('같은 가게 같은 달은 한 번만',t.save('boss@x.kr',(select id from t.ids where k='a'),'{"placeViews":9}')->>'error' like '%이미 있어요%');
select t.ok('다른 가게는 따로',jsonb_array_length(t.save('boss@x.kr',(select id from t.ids where k='a'),'{"shopName":"연남로스터리 2호점","placeViews":7}')->'rows')=3);
select t.ok('숫자가 하나도 없으면 거절',t.save('boss@x.kr',(select id from t.ids where k='a'),'{"period":"2026-11","memo":"말만"}')->>'error' like '숫자를 하나는%');
select t.ok('음수와 글자는 거절',t.save('boss@x.kr',(select id from t.ids where k='a'),'{"period":"2026-11","placeViews":-3}')->>'error' like '숫자는 0%' and t.save('boss@x.kr',(select id from t.ids where k='a'),'{"period":"2026-11","placeViews":"1,240"}')->>'error' like '숫자는 0%');
select t.ok('다음 달과 잘못된 달은 거절',t.save('boss@x.kr',(select id from t.ids where k='a'),jsonb_build_object('placeViews',1,'period',to_char(now()+interval '40 days','YYYY-MM')))->>'error' like '지난달이나%' and t.save('boss@x.kr',(select id from t.ids where k='a'),'{"period":"2026-13","placeViews":1}')->>'error' like '지난달이나%');
select t.ok('없는 고객은 거절',t.save('boss@x.kr',gen_random_uuid(),'{"placeViews":1}')->>'error' like '고객을%' and t.save('boss@x.kr',null,'{"placeViews":1}')->>'error' like '고객을%');
select t.ok('고치기',(select x->>'placeViews'='1300' and x->>'memo'='메뉴 글에서 많이 들어왔어요.' and x->'inquiries'='null' from jsonb_array_elements(t.save('boss@x.kr',(select id from t.ids where k='a'),jsonb_build_object('id',(select id from gp.scores where place=1240),'placeViews',1300,'memo','메뉴 글에서 많이 들어왔어요.'))->'rows') x where x->>'shopName'='연남로스터리' and x->>'userId'=(select id::text from t.ids where k='a')));
select t.ok('남의 기록 번호로는 못 고침',t.save('boss@x.kr',(select id from t.ids where k='b'),jsonb_build_object('id',(select id from gp.scores where place=1300),'placeViews',5,'shopName','다른 이름'))->>'error' like '이미 지운%' and exists(select 1 from gp.scores where place=1300));
select t.ok('고쳐서 겹치면 거절',t.save('boss@x.kr',(select id from t.ids where k='a'),jsonb_build_object('id',(select id from gp.scores where place=7),'placeViews',7))->>'error' like '%이미 있어요%');
select t.ok('고객은 자기 것만 봄',(select count(*)=2 and bool_and(x->>'userId' is null and x->>'shopName' like '연남로스터리%') from jsonb_array_elements(t.call('a@x.kr','getMyPage')->'performanceRecords') x));
select t.ok('총관리자 마이페이지에는 남의 것이 없음',t.call('boss@x.kr','getMyPage')->'performanceRecords'='[]');
select t.ok('관리자 자료에는 전부',jsonb_array_length(t.call('boss@x.kr','getAdminData')->'performanceRecords')=3 and t.call('boss@x.kr','getAdminData')?&array['customers','contracts','payments','managers','photoRequests']);
select t.ok('최근 달이 먼저',(select t.save('boss@x.kr',(select id from t.ids where k='a'),'{"period":"2026-10","placeViews":900}') is not null) and t.call('a@x.kr','getMyPage')#>>'{performanceRecords,0,period}'='2026-12' and t.call('a@x.kr','getMyPage')#>>'{performanceRecords,2,period}'='2026-10');
select t.ok('지우기',jsonb_array_length(t.call('boss@x.kr','scoreDrop',jsonb_build_object('id',(select id from gp.scores where place=7)))->'rows')=3 and t.call('boss@x.kr','scoreDrop','{"id":999}')->>'error' like '이미 지운%');
select t.ok('한 일이 남음',(select count(*) from gp.events where action='scoreSave')=5 and (select count(*) from gp.events where action='scoreDrop')=1);
select t.ok('바깥에서 직접 부를 수 없음',not has_function_privilege('anon','gp.score_act(text,jsonb,uuid)','execute') and not has_function_privilege('authenticated','gp.score_rows(uuid,boolean)','execute') and not has_table_privilege('authenticated','gp.scores','select') and not has_table_privilege('service_role','gp.scores','select') and has_function_privilege('service_role','public.gp_call(text,jsonb,text,text)','execute') and not has_function_privilege('anon','public.gp_call(text,jsonb,text,text)','execute'));
-- 탈퇴하면 지워진다. 판매 기록이 있어 회원 번호가 남는 고객도 같다
insert into gp.checkout_requests(seller,state,fulfillment) select id,'requested','completed' from t.ids where k='a';
select t.ok('탈퇴 처리',(public.gp_leave('go',jsonb_build_object('sid',t.sid('a@x.kr'),'password','pass1234','docs','[]'::jsonb,'trim','[]'::jsonb))->>'ok')='true');
select t.ok('회원 번호는 남고 성적표는 지워짐',exists(select 1 from gp.members where id=(select id from t.ids where k='a')) and not exists(select 1 from gp.scores where member=(select id from t.ids where k='a')) and (select count(*) from gp.scores)=1);
select t.ok('탈퇴한 회원에게는 적을 수 없음',t.save('boss@x.kr',(select id from t.ids where k='a'),'{"placeViews":1}')->>'error' like '고객을%');

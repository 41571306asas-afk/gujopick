-- 추적 링크: 들어온 방법 구분, 공유 이어짐, 혜택 연결과 개수, 권한, 인센티브 장부와의 관계
create schema if not exists t;
create table t.v(k text,j jsonb,constraint one primary key(k));
create function t.enter(k text,x jsonb,sid text default '') returns jsonb language plpgsql as $$declare r jsonb;begin r:=public.gp_ads('enter',x,sid);insert into t.v values(k,r) on conflict on constraint one do update set j=excluded.j;return r;end $$;
create function t.tk(k text) returns text language sql as $$select j->>'ticket' from t.v where v.k=tk.k$$;
create function t.cd(k text) returns text language sql as $$select j->>'code' from t.v where v.k=cd.k$$;
create function t.is(name text,ok boolean) returns text language plpgsql as $$begin if ok is distinct from true then raise exception 'FAIL %',name;end if;return 'PASS '||name;end $$;
create function t.way(k text) returns text language sql as $$select way from gp.ad_visit where code=t.cd(k)$$;
insert into gp.members(id,email,name,shop,owner,created) values
 ('00000000-0000-0000-0000-0000000000a1','boss@example.com','대표','',true,now()-interval '9 days'),
 ('00000000-0000-0000-0000-0000000000a2','old@example.com','기존','예전가게',false,now()-interval '9 days');
insert into gp.sessions values(extensions.digest(repeat('a',64),'sha256'),'00000000-0000-0000-0000-0000000000a1',now()+interval '1 day'),(extensions.digest(repeat('b',64),'sha256'),'00000000-0000-0000-0000-0000000000a2',now()+interval '1 day');

select t.enter('ig','{"link":"i","source":"instagram","device":"ios","net":"1111111111111111111111111111111111111111111111111111111111111111"}');
select t.is('인스타 앱에서 누르면 광고',t.way('ig')='ad' and length(t.tk('ig'))=64 and length(t.cd('ig'))=8);
select t.enter('meta','{"link":"i","source":"direct","meta":"true","device":"android"}');
select t.is('앱 이름이 없어도 메타 표시가 있으면 광고',t.way('meta')='ad');
select t.enter('plain','{"link":"t","source":"direct","device":"pc"}');
select t.is('어디서 눌렀는지 모르면 따로 센다',t.way('plain')='plain');
select t.enter('moved','{"link":"i","source":"kakao","device":"android"}');
select t.is('추적 링크를 카톡으로 옮기면 옮겨진 링크',t.way('moved')='moved');
select t.enter('th','{"link":"t","source":"threads","device":"ios"}');
select t.is('쓰레드 앱에서 누르면 광고',t.way('th')='ad');

select t.enter('share',jsonb_build_object('share',t.cd('ig'),'source','kakao','device','android','net',repeat('2',64)));
select t.is('공유 번호로 들어오면 공유, 처음 채널을 잇는다',(select way='share' and link='i' and depth=1 and parent=(select digest from gp.ad_visit where code=t.cd('ig')) from gp.ad_visit where code=t.cd('share')));
select t.enter('share2',jsonb_build_object('share',t.cd('share'),'source','sms','device','ios','net',repeat('3',64)));
select t.is('공유의 공유는 두 단계',(select depth=2 and link='i' from gp.ad_visit where code=t.cd('share2')));
select t.enter('again',jsonb_build_object('share',t.cd('ig'),'source','direct','device','ios','net',repeat('1',64)));
select t.is('같은 사람이 사파리로 다시 연 것은 공유가 아니다',t.way('again')='again');
select t.enter('other',jsonb_build_object('share',t.cd('ig'),'source','direct','device','ios','net',repeat('4',64)));
select t.is('다른 회선이면 공유',t.way('other')='share');
select t.is('같은 브라우저가 다시 오면 처음 경로 유지',(select r->>'code'=t.cd('ig') and not r?'ticket' from (select public.gp_ads('enter',jsonb_build_object('share',t.cd('share'),'ticket',t.tk('ig'),'source','kakao'),'') r)x));
select t.is('없는 공유 번호와 없는 링크는 빈 답',public.gp_ads('enter','{"share":"zzzzzzzz"}','')='{}' and public.gp_ads('enter','{"link":"nope"}','')='{}');

select public.gp_ads('step',jsonb_build_object('ticket',t.tk('again'),'step','detail'),'');
select t.is('다시 연 브라우저에서 본 것도 처음 방문에 적는다',(select detail is not null from gp.ad_visit where code=t.cd('ig')));
select t.is('로그인하지 않으면 혜택 없음',public.gp_ads('mine',jsonb_build_object('ticket',t.tk('ig')),'')->>'gift'='false');
select t.is('링크로 오지 않은 회원은 혜택 없음',public.gp_ads('mine','{}',repeat('b',64))->>'gift'='false');
select t.is('링크로 온 회원은 혜택',public.gp_ads('mine',jsonb_build_object('ticket',t.tk('again')),repeat('b',64))->>'gift'='true');
select t.is('쿠키가 없는 PC에서도 같은 회원이면 혜택',public.gp_ads('mine','{}',repeat('b',64))->>'gift'='true');
select t.is('기존 회원은 새 가입으로 세지 않는다',(select not fresh and joined is not null from gp.ad_visit where code=t.cd('ig')));
select t.is('대표는 혜택 대상이 아니다',public.gp_ads('mine',jsonb_build_object('ticket',t.tk('ig')),repeat('a',64))->>'gift'='false');

select t.is('공개 적용',public.gp_ads('claim','{"site":"ST-00000000-0000-0000-0000-000000000001"}',repeat('b',64))->>'gift'='true');
select public.gp_ads('done','{"site":"ST-00000000-0000-0000-0000-000000000001"}',repeat('b',64));
select t.is('공개한 것을 방문에 적는다',(select opened is not null from gp.ad_visit where code=t.cd('ig')));
select t.is('처음부터 한 아이디에 한 개',(select per=1 from gp.ad_event));
select t.is('다 쓴 아이디는 표시를 감춘다',public.gp_ads('enter',jsonb_build_object('ticket',t.tk('ig')),repeat('b',64))->>'full'='true' and not public.gp_ads('enter',jsonb_build_object('ticket',t.tk('ig')),'')?'full');
select t.is('두 번째 홈페이지는 안 된다',public.gp_ads('mine','{"site":"ST-00000000-0000-0000-0000-000000000002"}',repeat('b',64))->>'gift'='false' and public.gp_ads('claim','{"site":"ST-00000000-0000-0000-0000-000000000002"}',repeat('b',64))->>'gift'='false');
select t.is('이미 적용한 홈페이지는 다시 물어도 된다',public.gp_ads('mine','{"site":"ST-00000000-0000-0000-0000-000000000001"}',repeat('b',64))->>'gift'='true' and public.gp_ads('claim','{"site":"ST-00000000-0000-0000-0000-000000000001"}',repeat('b',64))->>'gift'='true');
select public.gp_ads('set','{"event":"2027","per":0,"live":false}',repeat('a',64));
select t.is('끄면 새로 들어온 사람은 받지 않는다',public.gp_ads('enter','{"link":"i","source":"instagram"}','')='{}');
select t.is('끄기 전에 연결된 회원은 계속 받는다',public.gp_ads('mine','{}',repeat('b',64))->>'gift'='true');
select public.gp_ads('set','{"event":"2027","live":true}',repeat('a',64));

select t.is('대표가 아니면 성과를 볼 수 없다',public.gp_ads('report','{}',repeat('b',64))='{"auth":false}' and public.gp_ads('report','{}','')='{"auth":false}' and public.gp_ads('set','{"live":false}',repeat('b',64))='{"auth":false}');
select t.is('새 링크',length(public.gp_ads('link','{"event":"2027","channel":"kakao","name":"카톡 채널"}',repeat('a',64))->>'code')=4);
insert into t.v select 'r',public.gp_ads('report','{}',repeat('a',64));
select t.is('방문자 합계에 다시 연 것은 빠진다',(select sum((x->>'visits')::int)=8 from t.v,jsonb_array_elements(j->'rows') x where k='r') and (select (j->>'again')::int=1 from t.v where k='r'));
select t.is('퍼뜨린 사람',(select j#>>'{spread,0,code}'=t.cd('ig') and (j#>>'{spread,0,people}')::int=3 from t.v where k='r'));
select t.is('링크별로 볼 때',(select sum((x->>'visits')::int)=2 from jsonb_array_elements(public.gp_ads('report','{"link":"t"}',repeat('a',64))->'rows') x));

-- 무료로 연 홈페이지는 인센티브 결제 목록에 넣지 않고, 오류로도 남기지 않는다.
insert into public.gp_studio_live_rows(category,identity_key,body) values('orders','PJ-free',jsonb_build_object('kind','service','receipt','PJ-free','uid','00000000-0000-0000-0000-0000000000a2','email','old@example.com','shop','예전가게','service','홈페이지','quote',jsonb_build_object('price',0),'paid',now())),
 ('orders','PJ-paid',jsonb_build_object('kind','service','receipt','PJ-paid','uid','00000000-0000-0000-0000-0000000000a2','email','old@example.com','shop','예전가게','service','홈페이지','quote',jsonb_build_object('price',99000),'paid',now()));
select t.is('무료는 결제 목록에 없고 유료는 그대로',not exists(select 1 from gp.sales_payment where key='PJ-free') and exists(select 1 from gp.sales_payment where key='PJ-paid') and not exists(select 1 from gp.sales_error where src in ('PJ-free','PJ-paid')));

update gp.ad_visit set made=now()-interval '2 days',seen=now()-interval '181 days' where code=t.cd('plain');
update gp.ad_visit set made=now()-interval '2 days' where code=t.cd('ig');select gp.ad_night();
select t.is('밤마다 정리',not exists(select 1 from gp.ad_visit where code=t.cd('plain')) and (select net is null from gp.ad_visit where code=t.cd('ig')) and (select net is not null from gp.ad_visit where code=t.cd('share')));
select t.is('밖에서 직접 읽거나 부를 수 없다',not has_table_privilege('anon','gp.ad_visit','select') and not has_table_privilege('authenticated','gp.ad_visit','select') and not has_function_privilege('anon','public.gp_ads(text,jsonb,text)','execute') and not has_function_privilege('authenticated','public.gp_ads(text,jsonb,text)','execute') and has_function_privilege('service_role','public.gp_ads(text,jsonb,text)','execute'));

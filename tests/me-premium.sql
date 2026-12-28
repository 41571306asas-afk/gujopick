-- 로컬 시험 전용. tests/sales-base.sql 다음에 필요한 표를 만들고 db/me-premium-20261228.sql을 적용한 뒤 실행한다
create function pg_temp.sess(who uuid) returns text language plpgsql as $$declare t text:=encode(extensions.gen_random_bytes(32),'hex');begin insert into gp.sessions(digest,member,expires) values(extensions.digest(t,'sha256'),who,now()+interval '1 day');return t;end$$;
do $$
declare boss uuid;a uuid;b uuid;sb text;sa text;sbb text;s1 uuid;r jsonb;u1 timestamptz;u2 timestamptz;
begin
 update gp.me_rates set live=true where name='plan'; -- 꺼져 있으면 누구나 연출을 쓴다. tests/me-plans.sql 참고
 insert into gp.members(email,pw,name,phone,shop,owner) values('isk7136@nate.com','x','관리자','','',true) returning id into boss;
 insert into gp.members(email,pw,name,phone,shop) values('a@t.kr','x','하늘','','') returning id into a;
 insert into gp.members(email,pw,name,phone,shop) values('b@t.kr','x','바다','','') returning id into b;
 insert into gp.me_sites(owner,handle,doc) values(a,'haneul','{}') returning site into s1;
 insert into gp.me_team(site,member,level) values(s1,b,'editor');
 sb:=pg_temp.sess(boss);sa:=pg_temp.sess(a);sbb:=pg_temp.sess(b);
 assert (gp_me_premium('page','','haneul','{}')->>'on')='false','처음엔 꺼짐';
 assert (gp_me_premium('page','','nobody','{}')->>'on')='false','없는 주소';
 assert gp_me_premium('mine','x','','{}')?'login','로그인 필요';
 assert gp_me_premium('give',sa,'',jsonb_build_object('member',a,'months',1))?'error','일반 회원은 못 켠다';
 assert gp_me_premium('list',sa,'','{}')?'error' and gp_me_premium('find',sa,'','{"q":"하늘"}')?'error','일반 회원은 못 본다';
 r:=gp_me_premium('find',sb,'','{"q":"@haneul"}');assert r#>>'{rows,0,id}'=a::text,'주소로 찾기';
 r:=gp_me_premium('find',sb,'','{"q":"a@t"}');assert jsonb_array_length(r->'rows')=1,'메일로 찾기';
 r:=gp_me_premium('give',sb,'',jsonb_build_object('member',a,'months',1,'note','시험'));assert r?'ok','켜기';u1:=(r->>'until')::timestamptz;
 assert u1 between now()+interval '27 days' and now()+interval '32 days','한 달';
 assert (gp_me_premium('page','','haneul','{}')->>'on')='true','손님에게 켜짐';
 assert (gp_me_premium('mine',sbb,'haneul','{}')->>'on')='true','팀원은 주인의 이용권';
 assert (gp_me_premium('mine',sbb,'','{}')->>'on')='false','팀원 자신의 것은 꺼짐';
 r:=gp_me_premium('give',sb,'',jsonb_build_object('member',a,'months',2));u2:=(r->>'until')::timestamptz;assert u2>u1+interval '50 days','이어 붙이기';
 assert jsonb_array_length(gp_me_premium('list',sb,'','{}')->'rows')=1,'목록';
 assert gp_me_premium('give',sb,'',jsonb_build_object('member',a,'months',99))?'error','기간 한도';
 perform gp_me_premium('give',sb,'',jsonb_build_object('member',a,'months',0));assert (gp_me_premium('page','','haneul','{}')->>'on')='false','끄기';
 insert into gp.me_billing(owner,sub,customer,until_at,ended,failed_at,paid_at) values(a,'sub_1','cus_1',extract(epoch from now()+interval '20 days')::bigint,false,0,0);
 assert (gp_me_premium('page','','haneul','{}')->>'on')='true','구독 결제 회원';
 update gp.me_billing set ended=true;assert (gp_me_premium('page','','haneul','{}')->>'on')='false','구독 해지';
 update gp.members set active=false where id=a;assert (gp_me_premium('page','','haneul','{}')->>'on')='false','쉬는 회원';
 raise notice 'PASS 프리미엄 이용권 18가지';
end$$;

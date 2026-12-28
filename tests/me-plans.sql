-- 로컬 시험 전용. 운영과 같은 구조에 db/me-premium, db/me-plans를 적용한 뒤 실행한다. 끝나면 되돌린다
begin;
create function pg_temp.sess(who uuid) returns text language plpgsql as $$declare t text:=encode(extensions.gen_random_bytes(32),'hex');begin insert into gp.sessions(digest,member,expires) values(extensions.digest(t,'sha256'),who,now()+interval '1 day');return t;end$$;
create function pg_temp.who(m text,n text,o boolean default false) returns uuid language sql as $$insert into gp.members(email,pw,name,phone,shop,owner) values(m,'x',n,'','',o) returning id$$;
create function pg_temp.sell(vendor uuid,buyer uuid,won bigint,ref text) returns uuid language plpgsql as $$declare r uuid;begin insert into gp.checkout_requests(buyer,seller,channel,source,request_id,lines,amount) values(buyer,vendor,'me',ref,gen_random_uuid(),'[]',won) returning id into r;insert into gp.checkout_events(request_id,amount,reference) values(r,won,ref);return r;end$$;
do $$
declare boss uuid;a uuid;b uuid;c uuid;sb text;sa text;sc text;s1 uuid;s2 uuid;r jsonb;x jsonb;k uuid;i int;today date:=(now() at time zone 'Asia/Seoul')::date;ids jsonb;tok text;q uuid;n int:=0;
begin
 boss:=pg_temp.who('isk7136@nate.com','관리자',true);a:=pg_temp.who('a@t.kr','하늘');b:=pg_temp.who('b@t.kr','바다');c:=pg_temp.who('c@t.kr','손님');
 sb:=pg_temp.sess(boss);sa:=pg_temp.sess(a);sc:=pg_temp.sess(b);
 for i in 1..3 loop r:=gp_me('save',sa,'haneul'||i,'{"style":{"look":{"act":"slot"}},"blocks":[]}',0);assert r?'rev','꺼져 있을 때 페이지 '||i||' '||r;end loop;
 select site into s1 from gp.me_sites where handle='haneul1';select site into s2 from gp.me_sites where handle='haneul2';
 -- 꺼진 상태
 r:=gp_me_premium('rates','','','{}');assert r='{"plan":false,"fee":false}','꺼져 있으면 숫자를 내보내지 않는다 '||r;
 assert gp_me_premium('page','','haneul1','{}')->>'on'='true','지금은 0원: 누구나 연출';
 assert gp_me_premium('page','','nobody','{}')->>'on'='false','없는 주소';
 r:=gp_me_premium('mine',sa,'haneul1','{}');assert r->>'on'='true' and r->>'live'='false' and r#>>'{plan,pages}'='20' and r#>>'{used,pages}'='3' and r->>'until' is null,'내 상태 '||r;
 assert gp_me_metrics('stats',sa,'haneul1','{}',365)?'error','꺼져 있을 때 긴 통계';
 assert gp_me_premium('switch',sa,'','{"name":"plan","live":true}')?'error' and gp_me_premium('state',sa,'','{}')?'error','일반 회원은 스위치를 못 만진다';
 assert gp_me_premium('switch','x','','{"name":"plan","live":true}')?'login','로그인 안 한 사람';
 assert gp_me_premium('switch',sb,'','{"name":"zzz","live":true}')?'error' and gp_me_premium('switch',sb,'','{"name":"plan"}')?'error','잘못된 스위치';
 r:=gp_me_premium('state',sb,'','{}');assert r->>'over'='1' and r->>'acts'='1' and r#>>'{rates,plan,live}'='false','영향 받는 회원 '||r;
 -- 켜기
 r:=gp_me_premium('switch',sb,'','{"name":"plan","live":true}');assert r->>'live'='true','켜기';
 assert (select count(*) from gp.events where action='me-rate' and ref='plan:true' and actor=boss)=1,'기록';
 r:=gp_me_premium('rates','','','{}');assert jsonb_array_length(r->'plans')=3 and not r?'fees' and r->>'fee'='false','요금제만 공개 '||r;
 assert r#>>'{plans,1,won}'='3900' and r#>>'{plans,2,won}'='16900' and r#>>'{plans,0,pages}'='2' and r#>>'{plans,1,pages}'='3' and r#>>'{plans,2,pages}'='8','표와 같다';
 assert gp_me_premium('page','','haneul1','{}')->>'on'='false','무료 회원은 연출이 꺼진다';
 assert (gp_me('read','','haneul1','{}',0)#>>'{doc,style,look,act}')='slot','설정은 남는다';
 r:=gp_me('save',sa,'haneul4','{"blocks":[]}',0);assert r->>'limit'='pages','무료는 새 페이지를 못 만든다 '||r;
 assert gp_me('save',sa,'haneul3','{"blocks":[]}',1)?'rev','이미 있는 셋째 페이지는 계속 고친다';
 assert gp_me('save',sc,'bada1','{"blocks":[]}',0)?'rev' and gp_me('save',sc,'bada2','{"blocks":[]}',0)?'rev' and gp_me('save',sc,'bada3','{"blocks":[]}',0)?'error','무료 2개까지';
 r:=gp_me_premium('give',sb,'',jsonb_build_object('member',b,'months',1,'plan','plus'));assert r->>'plan'='plus','PLUS 켜기';
 assert gp_me('save',sc,'bada3','{"blocks":[]}',0)?'rev' and gp_me('save',sc,'bada4','{"blocks":[]}',0)?'error','PLUS 3개까지';
 assert gp_me_premium('page','','bada1','{}')->>'on'='false','PLUS는 연출 없음';
 r:=gp_me_premium('give',sb,'',jsonb_build_object('member',b,'months',2,'plan','premium'));assert (r->>'until')::timestamptz between now()+interval '58 days' and now()+interval '63 days','요금제를 바꾸면 오늘부터';
 for i in 4..8 loop assert gp_me('save',sc,'bada'||i,'{"blocks":[]}',0)?'rev','PREMIUM '||i;end loop;assert gp_me('save',sc,'bada9','{"blocks":[]}',0)?'error','PREMIUM 8개까지';
 assert gp_me_premium('page','','bada1','{}')->>'on'='true','PREMIUM 연출';
 assert gp_me_premium('give',sb,'',jsonb_build_object('member',b,'months',1,'plan','gold'))?'error' and gp_me_premium('give',sb,'',jsonb_build_object('member',b))?'error','없는 요금제, 빈 기간';
 r:=gp_me_premium('state',sb,'','{}');assert r->>'paid'='1' and r->>'over'='1' and r->>'acts'='1','이용권 받은 회원 빼고 센다 '||r;
 -- 이메일
 insert into gp.me_letters(site,block,kind,label,payload,visitor) select case when g<=150 then s1 else s2 end,'b1','subscribe','소식',jsonb_build_object('contact','u'||g||'@t.kr'),'\x00' from generate_series(1,210) g;
 select jsonb_agg(id) into ids from (select id from gp.me_letters where site=s1 order by id limit 60) z;
 r:=gp_me_tools('planMail',sa,'haneul1',jsonb_build_object('ids',ids,'token','t1','due',now()+interval '1 hour','title','소식'),0);assert r?'ok','60건 '||r;
 r:=gp_me_tools('planMail',sa,'haneul1',jsonb_build_object('ids',ids,'token','t2','due',now()+interval '1 hour','title','소식'),0);assert r->>'limit'='mails' and r->>'error' like '%40건 남%','무료 100건 '||r;
 select jsonb_agg(id) into ids from (select id from gp.me_letters where site=s2 order by id limit 41) z;
 r:=gp_me_tools('planMail',sa,'haneul2',jsonb_build_object('ids',ids,'token','t3','due',now()+interval '1 hour','title','소식'),0);assert r->>'limit'='mails','페이지를 바꿔도 계정 합계';
 r:=gp_me_tools('cancelMail',sa,'haneul1',jsonb_build_object('id',(select id from gp.me_dispatch where site=s1)),0);assert r?'ok' and (select m.n from gp.me_mails m where owner=a)=0,'취소하면 돌려받는다';
 r:=gp_me_premium('give',sb,'',jsonb_build_object('member',a,'months',1,'plan','premium'));
 select jsonb_agg(id) into ids from (select id from gp.me_letters where site=s1 order by id limit 100) z;
 for i in 1..12 loop r:=gp_me_tools('planMail',sa,'haneul1',jsonb_build_object('ids',ids,'token','p'||i,'due',now()+interval '1 hour','title','소식'),0);assert r?'ok','PREMIUM 무제한 '||i||r;end loop;
 assert gp_me_premium('mine',sa,'','{}')#>>'{used,mails}'='1200','쓴 수';
 -- 자동 DM, 알림톡
 update gp.me_tools set ig_id='77',ig_exp=now()+interval '9 days',ig_cipher='c',ig_rule='{"rules":[{"enabled":"true","media":"m","allComments":"true","message":"안녕"}]}',alert_cipher='z' where site=s1;
 insert into gp.me_ig_events(site,comment_key) select s1,extensions.digest('o'||g,'sha256') from generate_series(1,150) g;
 assert gp_me_tools('igMatch','','','{"uid":"77","media":"m","text":"얼마예요","comment":"new1"}',0)?'token','켜면 DM 하루 한도 없음';
 insert into gp.me_letters(site,block,kind,label,payload,visitor,notify_result,created) select s1,'b1','inquiry','문의','{}','\x01','accepted',now()-interval '3 hours' from generate_series(1,40);
 insert into gp.me_letters(site,block,kind,label,payload,visitor,notify_result) values(s1,'b1','inquiry','문의','{}','\x01','accepted');insert into gp.me_letters(site,block,kind,label,payload,visitor) values(s1,'b1','inquiry','문의','{}','\x01') returning id into q;
 assert gp_me_tools('alertTake','','',jsonb_build_object('id',q),0)?'secret','켜면 알림톡 한도 없음';
 perform gp_me_premium('switch',sb,'','{"name":"plan","live":false}');
 assert not gp_me_tools('igMatch','','','{"uid":"77","media":"m","text":"얼마예요","comment":"new2"}',0)?'token','끄면 지금처럼 하루 100건';
 perform gp_me_premium('switch',sb,'','{"name":"plan","live":true}');
 -- 통계: 하루 합계가 원래 통계와 같은지, 오래된 기록이 남는지
 insert into gp.me_counts(site,day,visitor,channel,views,clicks,country,campaign,city,device) select s1,today-(g%25),('\x'||lpad(to_hex(g),8,'0'))::bytea,(array['instagram','kakao','direct'])[1+g%3],1+g%4,case when g%2=0 then jsonb_build_object('예약',1+g%3) else '{}' end,(array['KR','US'])[1+g%2],(array['','봄'])[1+g%2],(array['서울','부산'])[1+g%2],(array['모바일','PC'])[1+g%2] from generate_series(1,200) g;
 x:=gp_me_metrics('stats',sa,'haneul1','{}',30);r:=gp_me_metrics('stats',sa,'haneul1','{}',90);
 assert r->>'views'=x->>'views' and r->>'clicks'=x->>'clicks' and r->'links'=x->'links' and r->'cities'=x->'cities' and r->'devices'=x->'devices' and r->'countries'=x->'countries' and r->'campaigns'=x->'campaigns','옮기기 전에도 같다';
 assert (select jsonb_agg(z-'repeats') from jsonb_array_elements(r->'channels') z)=(select jsonb_agg(z-'repeats') from jsonb_array_elements(x->'channels') z),'유입 경로';
 i:=gp.me_roll();assert i=24,'어제까지 옮긴 날 수 '||i;assert gp.me_roll()=0,'두 번 돌아도 같다';
 assert gp_me_metrics('stats',sa,'haneul1','{}',90)=r,'옮긴 뒤에도 같다';
 update gp.me_daily set day=day-200 where site=s1;delete from gp.me_counts where site=s1 and day<today;
 r:=gp_me_metrics('stats',sa,'haneul1','{}',3650);assert (r->>'views')::int=(x->>'views')::int and r->>'long'='week' and jsonb_array_length(r->'daily') between 28 and 34,'원래 기록이 지워져도 남는다 '||jsonb_array_length(r->'daily');
 assert (select sum((z->>'views')::int) from jsonb_array_elements(r->'daily') z)=(x->>'views')::int,'막대 합계';
 assert not exists(select 1 from gp.me_daily where parts::text like '%\\x%'),'방문자 식별값을 담지 않는다';
 perform gp_me_premium('give',sb,'',jsonb_build_object('member',a,'months',0,'plan','premium'));
 r:=gp_me_metrics('stats',sa,'haneul1','{}',365);assert r->>'limit'='days','무료는 30일';assert gp_me_metrics('stats',sa,'haneul1','{}',30)?'views','무료 30일은 그대로';
 perform gp_me_premium('give',sb,'',jsonb_build_object('member',a,'months',1,'plan','plus'));assert gp_me_metrics('stats',sa,'haneul1','{}',365)?'long','PLUS는 무제한';
 r:=gp_me_metrics('stats',sc,'haneul1','{}',365);assert r->>'views'='0' and r->>'visitors'='0' and r->>'clicks'='0' and r->'links'='[]' and r->'cities'='[]','남의 통계는 못 본다 '||left(r::text,200);
 r:=gp_me_metrics('stats',sc,'nobody','{}',365);assert r->>'views'='0' and r->'channels'='[]','없는 주소';
 -- 수수료
 k:=pg_temp.sell(a,c,9000000,'o1');assert (select platform from gp.checkout_fees where request_id=k)=0,'꺼져 있으면 0원';
 r:=gp_me_premium('switch',sb,'','{"name":"fee","live":true}');assert r->>'live'='true','수수료 켜기';
 assert jsonb_array_length(gp_me_premium('rates','','','{}')->'fees')=5,'켜면 공개';
 q:=pg_temp.sell(a,c,2000000,'o2');assert (select platform from gp.checkout_fees where request_id=q)=1000000*0.035+1000000*0.03,'누적 900만에서 200만: 1,000만까지 3.5%, 넘는 100만은 3%';
 insert into gp.checkout_events(request_id,amount,reference) values(q,-2000000,'r2');assert (select sum(platform) from gp.checkout_fees where request_id=q)=0,'전액 환불이면 수수료도 돌려준다';
 insert into gp.checkout_events(request_id,amount,reference) values(k,-4000000,'r1');assert (select sum(platform) from gp.checkout_fees where request_id=k)=0,'꺼져 있을 때 받은 돈은 켠 뒤 환불해도 0원';
 perform gp_me_premium('switch',sb,'','{"name":"fee","live":false}');q:=pg_temp.sell(b,c,1000000,'o3');assert (select platform from gp.checkout_fees where request_id=q)=0,'다시 끄면 0원';
 -- 계산 함수와 공개하는 표가 같은지
 for x in select t from jsonb_array_elements(gp.me_fees()) t loop i:=(x->>'bps')::int;assert gp.checkout_fee(coalesce((select max((y->>'upto')::bigint) from jsonb_array_elements(gp.me_fees()) y where (y->>'upto')::numeric<coalesce((x->>'upto')::numeric,1e30)),0),1000000)=i*100,'구간 '||x;n:=n+1;end loop;assert n=5;
 raise notice 'PASS 요금제와 수수료';
end$$;
rollback;

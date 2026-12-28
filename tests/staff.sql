-- 여러 직원의 TM 권한 시험. 실행: sh tests/sales.sh (로컬 시험 DB만 사용)
\set ON_ERROR_STOP 1
do $$
declare boss text:=encode(extensions.gen_random_bytes(32),'hex'); t1 text; t2 text; code text; j jsonb; a uuid; b uuid; pw text:='only-for-local-test'; d jsonb:='{"name":"가게","phone":"01000000001","call":"관심","source":"시험","deal":"상담","amount":"0","sms":"미동의"}';
begin
 delete from gp.tm_staff where id in ('9001','9002','9003','9009') and not exists(select 1 from gp.sales_ledger where staff=gp.tm_staff.id);
 insert into gp.sessions select extensions.digest(boss,'sha256'),id,now()+interval '1 day' from gp.members where owner limit 1;
 -- 직원 추가, 코드 발급, 로그인
 assert public.gp_tm_v1('addStaff','{"staff":"12","label":"가나"}',boss,'')?'error','짧은 사번';
 assert public.gp_tm_v1('addStaff','{"staff":"7128","label":"둘째","reason":"채용"}',boss,'')->>'id'='7128' and public.gp_tm_v1('addStaff','{"staff":"7128","label":"둘째"}',boss,'')?'error';
 assert public.gp_tm_v1('issue','{}',boss,'')->>'error'='직원을 고르세요.','여러 명이면 직원을 골라야 한다';
 code:=public.gp_tm_v1('issue','{"staff":"7127"}',boss,'')->>'code';t1:=public.gp_tm_v1('activate',jsonb_build_object('id','7127','code',code,'password',pw),'','')->>'token';
 code:=public.gp_tm_v1('issue','{"staff":"7128"}',boss,'')->>'code';
 assert public.gp_tm_v1('activate',jsonb_build_object('id','7127','code',code,'password',pw),'','')?'error','남의 코드로 로그인 불가';
 t2:=public.gp_tm_v1('activate',jsonb_build_object('id','7128','code',code,'password',pw),'','')->>'token';assert t1<>t2;
 assert public.gp_tm_v1('login',jsonb_build_object('id','0001','password',pw),'','')->>'error'='계정 정보 또는 발급 코드를 확인하세요.','없는 사번';
 assert public.gp_tm_v1('login',jsonb_build_object('id','7128','password','wrong-password-x'),'','')?'error' and public.gp_tm_v1('login',jsonb_build_object('id','7128','password',pw),'','')?'token';
 t2:=public.gp_tm_v1('login',jsonb_build_object('id','7128','password',pw),'','')->>'token';
 -- 각자 등록한 업체는 각자만 본다. 다른 사번을 보내도 무시한다
 a:=(public.gp_tm_v1('save',jsonb_build_object('data',d),'',t1)->>'id')::uuid;b:=(public.gp_tm_v1('save',jsonb_build_object('staff','7127','data',d||'{"phone":"01000000002"}'),'',t2)->>'id')::uuid;
 assert (select staff from gp.tm_lead where id=b)='7128','직원이 보낸 사번은 쓰지 않는다';
 j:=public.gp_tm_v1('list','{"staff":"7127"}','',t2);assert jsonb_array_length(j->'rows')=1 and j#>>'{rows,0,id}'=b::text and j->>'who'='둘째' and not j?'staff','본인 업체만';
 assert public.gp_tm_v1('history',jsonb_build_object('id',a),'',t2)->'events'='[]' and jsonb_array_length(public.gp_tm_v1('history',jsonb_build_object('id',b),'',t2)->'events')=1,'본인 이력만';
 assert public.gp_tm_v1('save',jsonb_build_object('id',a,'version',1,'data',d),'',t2)->>'error'='담당 업체가 아닙니다.','남의 업체 수정 불가';
 assert public.gp_tm_v1('save',jsonb_build_object('data',d),'',t2)->>'error' like '다른 담당자가%';
 foreach code in array array['issue','disable','config','addStaff','move'] loop assert public.gp_tm_v1(code,jsonb_build_object('staff','7127','label','몰래','ids',jsonb_build_array(a)),'',t2)->>'error'='대표만 가능합니다.',code;end loop;
 -- 대표: 전체와 직원별, 담당 변경
 j:=public.gp_tm_v1('list','{}',boss,'');assert jsonb_array_length(j->'rows')>=2 and (select count(*) from jsonb_array_elements(j->'staff') x where x->>'id' in ('7127','7128') and x->>'account'='사용 중')=2;
 assert jsonb_array_length(public.gp_tm_v1('list','{"staff":"7128"}',boss,'')->'rows')=1 and public.gp_tm_v1('list','{"staff":"5555"}',boss,'')?'error';
 assert public.gp_tm_v1('save',jsonb_build_object('data',d||'{"phone":"01000000003"}'),boss,'')->>'error'='담당 직원을 고르세요.' and public.gp_tm_v1('save',jsonb_build_object('staff','7128','data',d||'{"phone":"01000000003"}'),boss,'')?'id';
 assert public.gp_tm_v1('move',jsonb_build_object('staff','7128','ids',jsonb_build_array(a,b)),boss,'')->>'moved'='1';
 assert (select staff||version from gp.tm_lead where id=a)='71282';
 assert public.gp_tm_v1('list','{}','',t1)->'rows'='[]' and jsonb_array_length(public.gp_tm_v1('list','{}','',t2)->'rows')=3,'옮긴 뒤에는 새 담당자만';
 -- 문자: 남의 업체에는 보낼 수 없고 발송 기록도 보이지 않는다
 update gp.tm_gateway set enabled=true,sender='01099999999',synced=now() where id=true;
 update gp.tm_lead set data=data||'{"sms":"1회 동의","call":"관심","proof":"통화 동의"}',phone='01000000009' where id=a;
 insert into gp.tm_sms(lead,consent,month,actor,body) values(a,'x','2000-01','둘째','시험');
 assert public.gp_sms_private('overview','{}','',t1)->'log'='{}' and public.gp_sms_private('overview','{}','',t2)->'log'?a::text and public.gp_sms_private('overview','{}',boss,'')->'log'?a::text,'발송 기록';
 j:=jsonb_build_object('id',a,'version',2,'from','01099999999','body','시험 문자');
 if (now() at time zone 'Asia/Seoul')::time between time '09:00' and time '19:59:59' then
  assert public.gp_sms_private('reserve',j,'',t1)?'error' and public.gp_sms_private('reserve',j,'',t2)?'job','담당 업체에만 발송';end if;
 assert public.gp_sms_private('configure','{"off":"yes"}','',t2)?'error' and public.gp_sms_private('overview','{}','','')?'error';
 -- 정산 화면도 새 직원은 본인 자료만, 퇴사하면 둘 다 막힌다
 assert public.gp_sales('me','{}','',t2)->>'who'='둘째' and public.gp_sales('me','{"staff":"7127"}','',t2)->'staff' is null;
 perform public.gp_sales('staff',jsonb_build_object('staff','7128','left',gp.sales_kst()-1,'reason','퇴사'),boss,'');
 assert public.gp_tm_v1('list','{}','',t2)->>'auth'='false' and public.gp_tm_v1('login',jsonb_build_object('id','7128','password',pw),'','')?'error' and public.gp_sms_private('overview','{}','',t2)?'error','퇴사';
 perform public.gp_tm_v1('disable','{"staff":"7127"}',boss,'');assert public.gp_tm_v1('list','{}','',t1)->>'auth'='false';
end $$;
select 'PASS 여러 직원, 본인 업체만, 문자, 담당 변경, 퇴사' as result;

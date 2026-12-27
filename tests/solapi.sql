begin;
do $$
declare s text:=encode(extensions.gen_random_bytes(32),'hex'); id uuid; r jsonb; x jsonb;
begin
 insert into gp.sessions(digest,member,expires) select extensions.digest(s,'sha256'),m.id,now()+interval '1 minute' from gp.members m where owner and active limit 1;
 assert public.gp_sms_private('credentials','{}','','')?'error';
 assert public.gp_sms_private('configure','{"from":"01000000000","key":"fake-api-key","secret":"fake-api-secret"}',s,'')='{}';
 assert public.gp_sms_private('credentials','{}',s,'')->>'key'='fake-api-key';
 assert not (public.gp_sms_private('overview','{}',s,'')?'secret');
 insert into gp.tm_lead(phone,data) values('01000000000','{"sms":"1회 동의","call":"자료 요청","proof":"test"}') returning gp.tm_lead.id into id;
 x:=jsonb_build_object('id',id,'version',1,'from','01000000000','body','mock');
 assert public.gp_sms_private('reserve',x,s,'')?'error';
 perform public.gp_sms_private('sync','{"from":"01000000000","numbers":[]}',s,'');
 if (now() at time zone 'Asia/Seoul')::time between time '09:00' and time '19:59:59' then
  r:=public.gp_sms_private('reserve',x,s,'');
  assert r?'job';
  assert public.gp_sms_private('reserve',x,s,'')?'error';
  perform public.gp_sms_private('finish',r||'{"gid":"test","state":"접수"}'::jsonb,s,'');
  perform public.gp_sms_private('receipt','{"gid":"test","state":"전송 성공"}',s,'');
  assert public.gp_sms_private('overview','{}',s,'')->'log'->(id::text)->>'state'='전송 성공';
  insert into gp.tm_sms(lead,consent,month,actor,body) select id,i::text,to_char(now() at time zone 'Asia/Seoul','YYYY-MM'),'test','test' from generate_series(1,999)i;
  assert public.gp_sms_private('reserve',x,s,'')->>'error' like '%5만원%';
 end if;
 perform public.gp_sms_private('sync','{"from":"01000000000","numbers":["01000000000"]}',s,'');
 assert (select data->>'sms' from gp.tm_lead where phone='01000000000')='수신거부';
end $$;
select 'ok' as tests;
rollback;
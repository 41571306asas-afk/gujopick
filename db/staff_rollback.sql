-- db/staff.sql 되돌리기. 두 번째 직원이 있으면 업체를 먼저 7127 로 옮긴다. db/sales_rollback.sql 보다 먼저 실행한다.
begin;
create or replace function public.gp_tm_v1(op text,p jsonb,sid text,staff text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 a gp.tm_staff; l gp.tm_lead; olddata jsonb; who text; owner_id uuid;
 k text; secret text; doc jsonb; tel text; pwd text:=p->>'password'; result jsonb;
begin
 if length(p::text)>12000 then return '{"error":"입력값이 너무 깁니다."}'; end if;
 select m.id into owner_id from gp.sessions s join gp.members m on m.id=s.member
 where s.digest=extensions.digest(sid,'sha256') and s.expires>now() and m.active and m.owner;
 select * into a from gp.tm_staff where id='7127' for update;
 if op='logout' then
  update gp.tm_staff set token=null where token=extensions.digest(staff,'sha256');
  return '{}';
 end if;
 if op in ('login','activate') then
  if a.locked_until>now() then return '{"error":"15분 후 다시 시도해 주세요."}'; end if;
  if coalesce(p->>'id'='7127' and case when op='activate' then
    a.deadline>now() and a.activation=extensions.digest(p->>'code','sha256')
    else a.pw is not null and a.pw=extensions.crypt(pwd,a.pw) end,false) is false then
   update gp.tm_staff set failures=(failures+1)%6,locked_until=case when failures>=5 then now()+interval '15 minutes' end where id=a.id;
   return '{"error":"계정 정보 또는 발급 코드를 확인하세요."}';
  end if;
  if coalesce(length(pwd),0)<12 or octet_length(pwd)>72 then return '{"error":"비밀번호는 12자 이상 72바이트 이하로 설정하세요."}'; end if;
  secret:=encode(extensions.gen_random_bytes(32),'hex');
  update gp.tm_staff set token=extensions.digest(secret,'sha256'),expiry=now()+interval '10 hours',
   pw=case when op='activate' then extensions.crypt(pwd,extensions.gen_salt('bf',11)) else pw end,
   activation=null,deadline=null,failures=0,locked_until=null where id=a.id;
  return jsonb_build_object('token',secret);
 end if;
 if owner_id is not null then who:='대표';
 elsif a.token=extensions.digest(staff,'sha256') and a.expiry>now() and a.pw is not null then who:=a.label;
 else return '{"error":"로그인이 필요합니다.","auth":false}'; end if;
 if op in ('issue','disable','config') then
  if owner_id is null then return '{"error":"대표만 가능합니다."}'; end if;
  if op='config' then
   if not coalesce((p->>'sender')~'^0[0-9]{8,10}$' and (p->>'optout')~'^080[0-9]{7,8}$',false) then return '{"error":"실제 발신 번호와 080 번호를 확인하세요."}'; end if;
   update gp.tm_staff set sender=p->>'sender',optout=p->>'optout' where id=a.id;
   return '{}';
  end if;
  if op='issue' then secret:=encode(extensions.gen_random_bytes(12),'hex');end if;
  update gp.tm_staff set pw=null,token=null,activation=extensions.digest(secret,'sha256'),deadline=now()+interval '24 hours',failures=0,locked_until=null where id=a.id;
  return jsonb_build_object('code',secret);
 elsif op='list' then
  return jsonb_build_object('who',who,'owner',owner_id is not null,'sender',a.sender,'optout',a.optout,
   'account',case when a.pw is not null then '사용 중' when a.activation is not null and a.deadline>now() then '코드 발급됨' else '비활성' end,
   'rows',coalesce((select jsonb_agg(to_jsonb(t) order by updated desc) from gp.tm_lead t),'[]'));
 elsif op='history' then
  return jsonb_build_object('events',coalesce((select jsonb_agg(to_jsonb(e) order by version desc) from gp.tm_event e where lead=(p->>'id')::uuid),'[]'));
 elsif op in ('save','sent') then
  if p->>'id' is not null then
   select * into l from gp.tm_lead where id=(p->>'id')::uuid for update;
   if l.version is null or l.version is distinct from (p->>'version')::int then return '{"error":"기록이 변경되었습니다. 새로고침 후 확인하세요."}';end if;
   olddata:=l.data;
  end if;
  if op='sent' then
   if not coalesce(olddata->>'sms'='1회 동의' and olddata->>'call'<>'수신거부' and a.sender<>'' and a.optout<>'' and length(trim(p->>'body')) between 10 and 1500,false) then return '{"error":"문자 동의와 발송 설정을 확인하세요."}';end if;
   doc:=olddata||jsonb_build_object('sms','발송 기록','sentAt',now());
  else
   doc:=p->'data'; tel:=regexp_replace(doc->>'phone','[^0-9]','','g');
   if not coalesce(tel~'^0[0-9]{8,10}$' and length(trim(doc->>'name')) between 1 and 100
    and length(trim(doc->>'source'))>0 and doc->>'call' in ('미통화','부재중','통화 완료','관심','자료 요청','재통화','거절','수신거부')
    and doc->>'sms' in ('미동의','1회 동의','발송 기록','수신거부')
    and doc->>'deal' in ('미정','상담','시안 신청','견적 전달','계약','입금 완료','보류','취소')
    and (doc->>'amount')~'^[0-9]{1,11}$',false) then return '{"error":"업체명, 연락처, 출처, 상태와 금액을 확인하세요."}';end if;
   if l.id is not null and tel<>l.phone then return '{"error":"등록한 번호는 변경할 수 없습니다."}';end if;
   if doc->>'call' in ('수신거부','거절') or doc->>'sms'='수신거부' or olddata->>'sms'='수신거부' then
    doc:=doc||'{"sms":"수신거부","next":"","call":"수신거부"}'::jsonb;
   elsif doc->>'sms'='1회 동의' and (coalesce(length(trim(doc->>'proof')),0)<3 or (olddata->>'sms'='발송 기록' and olddata->>'proof'=doc->>'proof')) then return '{"error":"문자 동의 일시와 경로를 적어 주세요."}';
   elsif doc->>'sms'='발송 기록' and olddata->>'sms' is distinct from '발송 기록' then return '{"error":"발송 확인을 이용하세요."}';end if;
   if doc->>'call'='재통화' and coalesce(doc->>'next','')='' then return '{"error":"재통화 일정을 입력하세요."}';end if;
   if coalesce(doc->>'next','')<>'' then perform (doc->>'next')::timestamptz;end if;
   doc:=doc||jsonb_build_object('phone',tel,'sentAt',olddata->'sentAt');
  end if;
  if l.id is null then
   insert into gp.tm_lead(phone,data) values(tel,doc) on conflict do nothing returning * into l;
   if not found then return '{"error":"이미 등록한 번호입니다. 검색에서 확인하세요."}';end if;
  else
   update gp.tm_lead set data=doc,version=version+1,updated=now() where id=l.id returning * into l;
  end if;
  insert into gp.tm_event values(l.id,l.version,who,op,case when op='sent' then doc||jsonb_build_object('body',p->>'body') else doc end,now());
  return jsonb_build_object('id',l.id);
 end if;
 return '{"error":"지원하지 않는 작업입니다."}';
end $$;

create or replace function public.gp_sms_private(action text,d jsonb,sid text,staff text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 g gp.tm_gateway; a gp.tm_staff; l gp.tm_lead; actor text; job uuid; info jsonb;
 m text:=to_char(now() at time zone 'Asia/Seoul','YYYY-MM'); n int; keyid uuid; proof text;
begin
 select * into a from gp.tm_staff where id='7127' for update;
 if exists(select 1 from gp.sessions s join gp.members u on u.id=s.member where s.digest=extensions.digest(sid,'sha256') and s.expires>now() and u.active and u.owner)
 then actor:='대표';
 elsif a.token=extensions.digest(staff,'sha256') and a.expiry>now() and a.pw is not null then actor:=a.label;
 else return '{"error":"로그인이 필요합니다."}';end if;
 select * into g from gp.tm_gateway for update;
 select count(*) into n from gp.tm_sms where month=m;
 if action='overview' then
  return jsonb_build_object('owner',actor='대표','enabled',g.enabled,'connected',g.cred is not null,'from',g.sender,'used',n*50,'month',m,'sync',g.synced,
   'log',coalesce((select jsonb_object_agg(lead,entry) from
    (select distinct on(lead) lead,jsonb_build_object('state',state,'date',created) entry from gp.tm_sms order by lead,created desc)t),'{}'));
 elsif action='configure' then
  if actor<>'대표' then return '{"error":"대표 전용입니다."}';end if;
  if d->>'off'='yes' then update gp.tm_gateway set enabled=false;return '{}';end if;
  if not coalesce(d->>'from' ~ '^0[0-9]{8,10}$' and length(d->>'key') between 8 and 200 and length(d->>'secret') between 8 and 300,false) then return '{"error":"발신번호와 인증 정보를 확인하세요."}';end if;
  keyid:=g.cred;
  if keyid is null then keyid:=vault.create_secret((d-'from')::text);
  else perform vault.update_secret(keyid,(d-'from')::text); end if;
  update gp.tm_gateway set enabled=true,cred=keyid,sender=d->>'from',synced=null;
  update gp.tm_staff set sender=d->>'from',optout='0805004233' where id=a.id;
  return '{}';
 elsif action='credentials' and g.enabled then
  select decrypted_secret::jsonb into info from vault.decrypted_secrets where id=g.cred;
  return info||jsonb_build_object('from',g.sender,'pending',coalesce((select jsonb_agg(gid) from
   (select gid from gp.tm_sms where gid is not null and state='접수' order by created desc limit 5)t),'[]'));
 elsif action='sync' and g.enabled and d->>'from'=g.sender then
  insert into gp.tm_denied select value from jsonb_array_elements_text(d->'numbers') where value~'^0[0-9]{8,10}$' on conflict do nothing;
  with changed as (
   update gp.tm_lead set version=version+1,updated=now(),data=data||'{"call":"수신거부","sms":"수신거부","next":""}'::jsonb
   where phone in(select phone from gp.tm_denied) and data->>'sms'<>'수신거부' returning *
  ) insert into gp.tm_event select id,version,'솔라피','080',data,now() from changed;
  update gp.tm_gateway set synced=now();
  return '{}';
 elsif action='reserve' then
  if not g.enabled or g.sender is distinct from d->>'from' or g.synced is null or g.synced<now()-interval '1 minute' then return '{"error":"차단 목록 확인이 필요합니다."}';end if;
  if (now() at time zone 'Asia/Seoul')::time not between time '09:00' and time '19:59:59' then return '{"error":"발송 가능 시간은 09~20시입니다."}';end if;
  if n>=1000 then return '{"error":"이번 달 5만원 한도에 도달했습니다."}';end if;
  select * into l from gp.tm_lead where id=(d->>'id')::uuid for update;
  proof:=trim(l.data->>'proof');
  if not coalesce(l.version=(d->>'version')::int and l.phone~'^010[0-9]{8}$' and l.data->>'sms'='1회 동의'
   and l.data->>'call' in ('통화 완료','관심','자료 요청','재통화') and length(proof) between 3 and 300
   and not exists(select 1 from gp.tm_denied where phone=l.phone),false) then return '{"error":"최신 통화 결과, 수신동의와 차단 여부를 확인하세요."}';end if;
  insert into gp.tm_sms(lead,consent,month,actor,body) values(l.id,proof,m,actor,d->>'body')
   on conflict do nothing returning id into job;
  if job is null then return '{"error":"이미 처리한 동의입니다."}';end if;
  update gp.tm_lead set version=version+1,updated=now(),data=data||'{"sms":"미동의","proof":""}'::jsonb where id=l.id returning * into l;
  insert into gp.tm_event values(l.id,l.version,actor,'auto',l.data||jsonb_build_object('body',d->>'body','proof',proof),now());
  return jsonb_build_object('to',l.phone,'job',job);
 elsif action='finish' then
  update gp.tm_sms set state=d->>'state',gid=d->>'gid' where id=(d->>'job')::uuid and state='결과 미확인';
  return '{}';
 elsif action='receipt' then
  update gp.tm_sms set state=d->>'state' where gid=d->>'gid' and state='접수';
  return '{}';
 end if;
 return '{"error":"솔라피 자동 발송이 꺼져 있습니다."}';
end $$;

do $patch$
declare fn text:=pg_get_functiondef('public.gp_sms_private(text,jsonb,text,text)'::regprocedure);
begin
 fn:=replace(fn,'update gp.tm_gateway set enabled=false;','update gp.tm_gateway set enabled=false where id=true;');
 fn:=replace(fn,'synced=null;','synced=null where id=true;');
 fn:=replace(fn,'update gp.tm_gateway set synced=now();','update gp.tm_gateway set synced=now() where id=true;');
 execute fn;
end $patch$;
drop index if exists gp.tm_lead_staff;
commit;

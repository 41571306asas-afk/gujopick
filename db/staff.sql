-- TM 여러 직원: 각 직원은 본인 담당 업체, 활동 이력, 문자 기록만 본다. 직원 추가와 담당 변경은 대표만 한다.
-- db/sales.sql 다음에 적용한다. 화면(main)보다 먼저 적용해도 지금 화면이 그대로 동작한다. 되돌리기는 db/staff_rollback.sql
begin;
-- 다른 작업에서 이 함수들을 먼저 고쳤으면 덮어쓰지 않고 멈춘다.
do $$ begin
 if (select md5(prosrc) from pg_proc where oid='public.gp_tm_v1(text,jsonb,text,text)'::regprocedure)<>'d2860466506bbd66747a5a5508d72750'
 or (select md5(prosrc) from pg_proc where oid='public.gp_sms_private(text,jsonb,text,text)'::regprocedure)<>'06a6a55145bdc99c07263a575db4200a' then raise exception 'TM 함수가 바뀌었습니다. 합친 뒤 적용하세요.';end if;
end $$;
create index if not exists tm_lead_staff on gp.tm_lead(staff,updated desc);
create or replace function public.gp_tm_v1(op text,p jsonb,sid text,staff text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 a gp.tm_staff; l gp.tm_lead; olddata jsonb; who text; owner_id uuid;
 k text; secret text; target text; n int; doc jsonb; tel text; pwd text:=p->>'password'; result jsonb;
begin
 if length(p::text)>12000 then return '{"error":"입력값이 너무 깁니다."}'; end if;
 select m.id into owner_id from gp.sessions s join gp.members m on m.id=s.member
 where s.digest=extensions.digest(sid,'sha256') and s.expires>now() and m.active and m.owner;
 -- 로그인할 때는 입력한 사번, 그 밖에는 로그인한 사람의 사번만 쓴다. 화면에서 보낸 사번은 대표일 때만 본다.
 if op in ('login','activate') then select * into a from gp.tm_staff where id=p->>'id' for update;
 elsif owner_id is null then select * into a from gp.tm_staff where token=extensions.digest(staff,'sha256') and expiry>now() and pw is not null and (left_on is null or left_on>=gp.sales_kst()) for update;
 else
  target:=nullif(p->>'staff','');
  if target is null and (select count(*) from gp.tm_staff)=1 then select id into target from gp.tm_staff;end if;
  select * into a from gp.tm_staff where id=target for update;
  if nullif(p->>'staff','') is not null and a.id is null and op<>'addStaff' then return '{"error":"직원을 확인하세요."}';end if;
 end if;
 if op='logout' then
  update gp.tm_staff set token=null where token=extensions.digest(staff,'sha256');
  return '{}';
 end if;
 if op in ('login','activate') then
  if a.id is null then perform extensions.crypt(left(coalesce(pwd,''),72),extensions.gen_salt('bf',11));return '{"error":"계정 정보 또는 발급 코드를 확인하세요."}';end if;
  if a.locked_until>now() then return '{"error":"15분 후 다시 시도해 주세요."}'; end if;
  if coalesce((a.left_on is null or a.left_on>=gp.sales_kst()) and case when op='activate' then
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
 elsif a.id is not null then who:=a.label;
 else return '{"error":"로그인이 필요합니다.","auth":false}'; end if;
 if op in ('issue','disable','config','addStaff','move') then
  if owner_id is null then return '{"error":"대표만 가능합니다."}'; end if;
  if op='addStaff' then
   if not coalesce(p->>'staff'~'^[0-9]{4,6}$' and length(trim(p->>'label')) between 2 and 20,false) then return '{"error":"사번은 숫자 4~6자리, 이름은 2~20자로 입력하세요."}';end if;
   insert into gp.tm_staff(id,label) values(p->>'staff',trim(p->>'label')) on conflict do nothing;
   if not found then return '{"error":"이미 있는 사번입니다."}';end if;
   perform gp.sales_note(owner_id,'직원 추가',p->>'staff',coalesce(nullif(trim(p->>'reason'),''),'직원 추가'),null,null);
   return jsonb_build_object('id',p->>'staff');
  end if;
  if a.id is null then return '{"error":"직원을 고르세요."}';end if;
  if op='move' then
   if jsonb_typeof(p->'ids') is distinct from 'array' or jsonb_array_length(p->'ids') not between 1 and 300 then return '{"error":"옮길 업체를 고르세요."}';end if;
   with m as (update gp.tm_lead t set staff=a.id,version=t.version+1,updated=now() where t.id in (select value::uuid from jsonb_array_elements_text(p->'ids')) and t.staff is distinct from a.id returning t.*),
    e as (insert into gp.tm_event select id,version,'대표','save',data||jsonb_build_object('memo','담당자 변경: '||a.label),now() from m returning 1) select count(*) into n from e;
   perform gp.sales_note(owner_id,'TM 담당 변경',a.id,n||'개 업체',null,null);
   return jsonb_build_object('moved',n);
  end if;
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
   'rows',coalesce((select jsonb_agg(to_jsonb(t) order by updated desc) from gp.tm_lead t where case when owner_id is null then t.staff=a.id else nullif(p->>'staff','') is null or t.staff=a.id end),'[]'))
   ||case when owner_id is null then '{}' else jsonb_build_object('staff',(select jsonb_agg(jsonb_build_object('id',t.id,'label',t.label,'left',t.left_on,
     'account',case when t.pw is not null then '사용 중' when t.activation is not null and t.deadline>now() then '코드 발급됨' else '로그인 전' end,
     'leads',(select count(*) from gp.tm_lead d where d.staff=t.id)) order by t.id) from gp.tm_staff t)) end;
 elsif op='history' then
  return jsonb_build_object('events',coalesce((select jsonb_agg(to_jsonb(e) order by e.version desc) from gp.tm_event e join gp.tm_lead t on t.id=e.lead where e.lead=(p->>'id')::uuid and (owner_id is not null or t.staff=a.id)),'[]'));
 elsif op in ('save','sent') then
  if p->>'id' is not null then
   select * into l from gp.tm_lead where id=(p->>'id')::uuid for update;
   if l.id is not null and owner_id is null and l.staff is distinct from a.id then return '{"error":"담당 업체가 아닙니다."}';end if;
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
   if a.id is null then return '{"error":"담당 직원을 고르세요."}';end if;
   insert into gp.tm_lead(phone,data,staff) values(tel,doc,a.id) on conflict do nothing returning * into l;
   if not found then
    if owner_id is null and exists(select 1 from gp.tm_lead t where t.phone=tel and t.staff is distinct from a.id) then return '{"error":"다른 담당자가 이미 등록한 번호입니다. 대표에게 확인하세요."}';end if;
    return '{"error":"이미 등록한 번호입니다. 검색에서 확인하세요."}';
   end if;
  else
   update gp.tm_lead set data=doc,version=version+1,updated=now() where id=l.id returning * into l;
  end if;
  insert into gp.tm_event values(l.id,l.version,who,op,case when op='sent' then doc||jsonb_build_object('body',p->>'body') else doc end,now());
  return jsonb_build_object('id',l.id);
 end if;
 return '{"error":"지원하지 않는 작업입니다."}';
end $$;

-- 문자: 직원은 본인 업체에만 보내고 본인 업체의 발송 기록만 본다. 발신 설정과 월 한도는 함께 쓴다.
do $patch$
declare fn text:=pg_get_functiondef('public.gp_sms_private(text,jsonb,text,text)'::regprocedure);
 parts text[]:=array[
  $a$select * into a from gp.tm_staff where id='7127' for update;$a$, $a$select * into a from gp.tm_staff t where t.token=extensions.digest(staff,'sha256') and t.expiry>now() and t.pw is not null and (t.left_on is null or t.left_on>=gp.sales_kst()) for update;$a$,
  $a$then actor:='대표';$a$, $a$then actor:='대표';a:=null;$a$,
  $a$elsif a.token=extensions.digest(staff,'sha256') and a.expiry>now() and a.pw is not null then actor:=a.label;$a$, $a$elsif a.id is not null then actor:=a.label;$a$,
  $a$entry from gp.tm_sms order by lead,created desc)t)$a$, $a$entry from gp.tm_sms where a.id is null or lead in (select d.id from gp.tm_lead d where d.staff=a.id) order by lead,created desc)t)$a$,
  $a$optout='0805004233' where id=a.id;$a$, $a$optout='0805004233' where id is not null;$a$,
  $a$from gp.tm_lead where id=(d->>'id')::uuid for update;$a$, $a$from gp.tm_lead t where t.id=(d->>'id')::uuid and (a.id is null or t.staff=a.id) for update;$a$];
begin
 for i in 1..array_length(parts,1) by 2 loop
  if array_length(string_to_array(fn,parts[i]),1)<>2 then raise exception '문자 함수에서 고칠 곳을 찾지 못했습니다: %',parts[i];end if;
  fn:=replace(fn,parts[i],parts[i+1]);
 end loop;
 execute fn;
end $patch$;
commit;

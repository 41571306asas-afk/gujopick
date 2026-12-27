create table gp.tm_staff (
 id text primary key, label text not null, pw text, activation bytea, deadline timestamptz,
 token bytea, expiry timestamptz, failures int default 0, locked_until timestamptz,
 sender text default '', optout text default ''
);
insert into gp.tm_staff(id,label) values ('7127','유상덕');
create table gp.tm_lead (
 id uuid primary key default gen_random_uuid(), phone text unique not null,
 data jsonb not null, version int not null default 1, updated timestamptz default now()
);
create table gp.tm_event (
 lead uuid references gp.tm_lead, version int, actor text not null, kind text not null,
 data jsonb not null, created timestamptz default now(), primary key(lead,version)
);
alter table gp.tm_staff enable row level security;
alter table gp.tm_lead enable row level security;
alter table gp.tm_event enable row level security;
revoke all on gp.tm_staff,gp.tm_lead,gp.tm_event from public,anon,authenticated;

create function public.gp_tm_v1(op text,p jsonb,sid text,staff text) returns jsonb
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
revoke all on function public.gp_tm_v1(text,jsonb,text,text) from public,anon,authenticated;
grant execute on function public.gp_tm_v1(text,jsonb,text,text) to service_role;
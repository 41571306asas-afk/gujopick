create table gp.tm_gateway (
 id boolean primary key default true check(id), cred uuid, sender text, enabled boolean not null default false, synced timestamptz
);
insert into gp.tm_gateway default values;
create table gp.tm_sms (
 id uuid primary key default gen_random_uuid(), lead uuid not null references gp.tm_lead, consent text not null,
 created timestamptz default now(), month text not null, state text not null default '결과 미확인',
 gid text, actor text not null, body text not null, unique(lead,consent)
);
create index on gp.tm_sms(month);
create table gp.tm_denied(phone text primary key);
alter table gp.tm_gateway enable row level security;
alter table gp.tm_sms enable row level security;
alter table gp.tm_denied enable row level security;
revoke all on gp.tm_gateway,gp.tm_sms,gp.tm_denied from public,anon,authenticated;

create function public.gp_sms_private(action text,d jsonb,sid text,staff text)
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
revoke all on function public.gp_sms_private(text,jsonb,text,text) from public,anon,authenticated;
grant execute on function public.gp_sms_private(text,jsonb,text,text) to service_role;
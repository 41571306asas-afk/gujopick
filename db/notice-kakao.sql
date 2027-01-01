-- 구조픽 카톡(알림톡) 안내. 무료 공개가 끝나기 전과 끝난 뒤에 고객에게 한 번씩 보낸다.
-- 솔라피 인증 정보는 문자 설정(gp.tm_gateway)에 넣어 둔 것을 함께 쓴다. 되돌리기: db/notice-kakao-rollback.sql
create table if not exists gp.notice_kakao(
 id boolean primary key default true check(id),
 channel text, channel_name text,
 templates jsonb not null default '{}'::jsonb, -- {"soon":{"id":"KA01TP…","status":"APPROVED"},"end":{…}}
 enabled boolean not null default false,
 checked timestamptz
);
insert into gp.notice_kakao default values on conflict do nothing;
create table if not exists gp.notice_kakao_log(
 key text primary key check(length(key) between 10 and 200),
 member uuid not null, kind text not null check(kind in('soon','end')),
 state text not null default '결과 미확인', gid text, created timestamptz not null default now()
);
create index if not exists notice_kakao_log_created on gp.notice_kakao_log(created);
alter table gp.notice_kakao enable row level security;
alter table gp.notice_kakao_log enable row level security;
revoke all on gp.notice_kakao,gp.notice_kakao_log from public,anon,authenticated;

-- 서버 기능(gp-tm)만 부른다. look·save·switch 는 대표 로그인을 여기서 다시 확인하고, take·finish·mark 는 우리 사이트 서버의 서명을 확인한 뒤에만 부른다
create or replace function public.gp_notice_kakao(op text, d jsonb, sid text default '') returns jsonb
language plpgsql security definer set search_path to '' as $function$
declare
 s gp.notice_kakao; g gp.tm_gateway; m gp.members; n int; info jsonb;
 cap constant int:=1000; -- 한 달에 보내는 수. 1건 13원 기준 1만 3천 원
begin
 if op in('look','creds','save','switch') and not exists(select 1 from gp.sessions x join gp.members u on u.id=x.member where x.digest=extensions.digest(sid,'sha256') and x.expires>now() and u.active and u.owner) then return '{"error":"대표 전용입니다."}';end if;
 select * into s from gp.notice_kakao for update;
 select * into g from gp.tm_gateway;
 select count(*) into n from gp.notice_kakao_log l where l.created>=date_trunc('month',now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul';
 if op='look' then
  return jsonb_build_object('ready',g.cred is not null,'channel',s.channel_name,'templates',s.templates,'enabled',s.enabled,'checked',s.checked,'used',n,'cap',cap,
   'last',(select jsonb_build_object('state',l.state,'kind',l.kind,'at',l.created) from gp.notice_kakao_log l order by l.created desc limit 1));
 elsif op in('creds','mark') then
  if op='mark' and d?'templates' then update gp.notice_kakao set templates=d->'templates',checked=now() where id;return '{}';end if;
  if g.cred is null then return '{"error":"솔라피 인증 정보를 먼저 넣어 주세요."}';end if;
  select decrypted_secret::jsonb into info from vault.decrypted_secrets where id=g.cred;
  return jsonb_build_object('key',info->>'key','secret',info->>'secret','from',g.sender,'channel',s.channel);
 elsif op='save' then
  if coalesce(d->>'channel','')!~'^[A-Za-z0-9]{8,60}$' or jsonb_typeof(d->'templates') is distinct from 'object' then return '{"error":"채널을 다시 골라 주세요."}';end if;
  update gp.notice_kakao set channel=d->>'channel',channel_name=left(d->>'name',60),templates=d->'templates',checked=now() where id;
  return '{}';
 elsif op='switch' then
  if d->>'on'='yes' and s.channel is null then return '{"error":"구조픽 채널을 먼저 연결해 주세요."}';end if;
  update gp.notice_kakao set enabled=(d->>'on'='yes') where id;
  return '{}';
 elsif op='take' then
  if not s.enabled or s.channel is null or g.cred is null or d->>'kind' not in('soon','end') then return '{"skip":"off"}';end if;
  if s.templates->(d->>'kind')->>'status' is distinct from 'APPROVED' then
   return jsonb_build_object('skip','review','stale',s.checked is null or s.checked<now()-interval '50 minutes');
  end if;
  if n>=cap then return '{"skip":"cap"}';end if;
  select * into m from gp.members x where x.id=(d->>'uid')::uuid and x.active;
  if m.id is null or regexp_replace(coalesce(m.phone,''),'[^0-9]','','g')!~'^010[0-9]{8}$' then return '{"skip":"phone"}';end if;
  insert into gp.notice_kakao_log(key,member,kind) values(d->>'key',m.id,d->>'kind') on conflict do nothing;
  get diagnostics n=row_count;if n=0 then return '{"skip":"sent"}';end if;
  select decrypted_secret::jsonb into info from vault.decrypted_secrets where id=g.cred;
  return jsonb_build_object('to',regexp_replace(m.phone,'[^0-9]','','g'),'from',g.sender,'key',info->>'key','secret',info->>'secret','channel',s.channel,'template',s.templates->(d->>'kind')->>'id');
 elsif op='finish' then
  update gp.notice_kakao_log set state=left(d->>'state',60),gid=left(d->>'gid',80) where key=d->>'key';
  delete from gp.notice_kakao_log where created<now()-interval '400 days';
  return '{}';
 end if;
 return '{"error":"요청을 확인해 주세요."}';
end $function$;
revoke all on function public.gp_notice_kakao(text,jsonb,text) from public,anon,authenticated;
grant execute on function public.gp_notice_kakao(text,jsonb,text) to service_role;

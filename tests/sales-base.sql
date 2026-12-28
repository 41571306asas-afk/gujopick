-- 로컬 시험 DB 전용. 운영과 같은 모양의 회원, 신청, TM 표와 최소한의 가입 함수를 만든다. 운영에 실행하지 않는다.
create role anon;create role authenticated;create role service_role;
create schema extensions;create extension pgcrypto schema extensions;create schema gp;
create table gp.members(id uuid primary key default gen_random_uuid(),email text unique not null,pw text not null default '',name text not null default '',phone text not null default '',shop text not null default '',owner boolean not null default false,active boolean not null default true,created timestamptz default clock_timestamp(),last_login timestamptz);
create table gp.sessions(digest bytea primary key,member uuid not null references gp.members(id) on delete cascade,expires timestamptz not null);
create table gp.requests(id bigint generated always as identity primary key,receipt text unique not null,claim bytea,member uuid references gp.members(id),info jsonb not null,status text not null default 'new',memo text,note text,url text,created timestamptz default clock_timestamp(),removed timestamptz);
create function public.gp_call(op text,p jsonb,sid text,source_id text) returns jsonb language plpgsql security definer set search_path='' as $$
declare u gp.members; token text; no text;
begin
 select m.* into u from gp.sessions s join gp.members m on m.id=s.member where s.digest=extensions.digest(sid,'sha256') and s.expires>now();
 if op in ('register','login') then
  if op='register' then insert into gp.members(email,pw,name,phone,shop) values(lower(p->>'email'),extensions.crypt(p->>'password',extensions.gen_salt('bf',4)),p->>'name',coalesce(p->>'phone',''),coalesce(p->>'shopName','')) returning * into u;
  else select * into u from gp.members where email=lower(p->>'email') and pw=extensions.crypt(p->>'password',pw);if u.id is null then return '{"error":"이메일과 비밀번호를 확인해 주세요."}';end if;end if;
  token:=encode(extensions.gen_random_bytes(32),'hex');insert into gp.sessions values(extensions.digest(token,'sha256'),u.id,now()+interval '7 days');
  return jsonb_build_object('session',token,'user',jsonb_build_object('id',u.id,'email',u.email));
 elsif op='submit' then no:='GP-'||upper(encode(extensions.gen_random_bytes(12),'hex'));insert into gp.requests(receipt,member,info) values(no,u.id,p);return jsonb_build_object('receipt',no);
 elsif op='claimApplication' then update gp.requests set member=u.id where receipt=p->>'code' and member is null;return '{}';
 elsif op='getViewerAccess' then return jsonb_build_object('user',case when u.id is not null then jsonb_build_object('id',u.id,'email',u.email) end,'isOwner',coalesce(u.owner,false));end if;
 return '{"error":"시험용 함수"}';
end $$;

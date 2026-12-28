create table gp.kakao_links(
 app_key_hash text not null check (app_key_hash ~ '^[0-9a-f]{64}$'),
 subject text not null check (subject ~ '^[1-9][0-9]{0,19}$'),
 member uuid not null references gp.members(id) on delete cascade,
 linked_at timestamptz not null default now(),
 primary key(app_key_hash,subject), unique(member)
);
alter table gp.kakao_links enable row level security;
revoke all on gp.kakao_links from public,anon,authenticated;
grant usage on schema gp to service_role;
grant select,insert on gp.kakao_links to service_role;
grant select(id,email,active,owner),update(last_login) on gp.members to service_role;
grant select(digest,member,expires),insert(digest,member,expires) on gp.sessions to service_role;

create table gp.kakao_pending(
 digest bytea primary key, app_hash text not null, sub_id text not null, mail text not null, expires timestamptz not null
);
alter table gp.kakao_pending enable row level security;
revoke all on gp.kakao_pending from public,anon,authenticated;
grant select,insert,delete on gp.kakao_pending to service_role;
create function public.gp_kakao_exchange(app_hash text, sub_id text, verified_mail text, intent text, current_sid text, referral text, request_source text, details jsonb default '{}'::jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
 uid uuid; actor uuid; tok text; data jsonb; mail text:=lower(trim(verified_mail));
begin
 if intent='signup' then
   if (details->>'agree') is distinct from 'true' or length(trim(coalesce(details->>'name',''))) not between 1 and 50
   or coalesce(details->>'phone','') !~ '^[0-9]{9,15}$' or coalesce(details->>'discoverySource','') not in ('네이버 검색','인스타그램','지인 추천','광고','기타') then return '{"error":"profile"}';end if;
   delete from gp.kakao_pending k where k.digest=extensions.digest(details->>'ticket','sha256') and k.expires>now() and k.app_hash=gp_kakao_exchange.app_hash
   returning k.sub_id,k.mail into sub_id,mail;
   if not found then return '{"error":"expired"}';end if;
 end if;
 if app_hash is null or app_hash !~ '^[0-9a-f]{64}$' or sub_id is null or sub_id !~ '^[1-9][0-9]{0,19}$'
 or intent is null or intent not in ('login','link','signup') then return '{"error":"invalid"}';end if;
 select m.id into actor from gp.sessions s join gp.members m on m.id=s.member
 where s.digest=extensions.digest(current_sid,'sha256') and s.expires>now() and m.active and not m.owner;
 select l.member into uid from gp.kakao_links l where l.app_key_hash=app_hash and l.subject=sub_id;
 if intent='link' then
   if actor is null then return '{"error":"signin"}';end if;
   if uid is null then insert into gp.kakao_links(app_key_hash,subject,member) values(app_hash,sub_id,actor);
   elsif uid<>actor then return '{"error":"conflict"}';end if;
   return '{"linked":true}';
 end if;
 if uid is null then
   if mail is null or mail='' then return '{"error":"email"}';end if;
   if exists(select 1 from gp.members where lower(email)=mail) then return '{"error":"existing"}';end if;
   if intent='login' then
     delete from gp.kakao_pending where expires<=now();
     tok:=encode(extensions.gen_random_bytes(32),'hex');
     insert into gp.kakao_pending values(extensions.digest(tok,'sha256'),app_hash,sub_id,mail,now()+interval '10 minutes');
     return jsonb_build_object('ticket',tok);
   end if;
   data:=public.gp_call('register',jsonb_build_object('email',mail,'name',trim(details->>'name'),'phone',details->>'phone','shopName',left(details->>'shopName',80),'discoverySource',details->>'discoverySource','password',encode(extensions.gen_random_bytes(32),'hex'),'meTicket',referral),'',request_source);
   tok:=data->>'session';
   if tok is null then return '{"error":"signup"}';end if;
   select s.member into strict uid from gp.sessions s where s.digest=extensions.digest(tok,'sha256');
   if not exists(select 1 from gp.members where id=uid and active and not owner) then raise exception 'customer only';end if;
   insert into gp.kakao_links(app_key_hash,subject,member) values(app_hash,sub_id,uid);
 else
   if intent='signup' then return '{"error":"conflict"}';end if;
   update gp.members set last_login=now() where id=uid and active and not owner;
   if not found then return '{"error":"blocked"}';end if;
   tok:=encode(extensions.gen_random_bytes(32),'hex');
   insert into gp.sessions(digest,member,expires) values (extensions.digest(tok,'sha256'),uid,now()+interval '7 days');
 end if;
 return jsonb_build_object('session',tok);
exception when unique_violation then return '{"error":"conflict"}';
end $$;
revoke all on function public.gp_kakao_exchange(text,text,text,text,text,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.gp_kakao_exchange(text,text,text,text,text,text,text,jsonb) to service_role;
begin;
create table public.mini_pass(mail text primary key, proof text not null, tries int default 0, sent timestamptz default now());
create table public.mini_limits(id text primary key, n int not null, until_at timestamptz not null);
create table public.mini_people(slug text primary key, mail text unique not null, owner_key text not null, created timestamptz default now(), data jsonb, photo_key text, host text references public.mini_people(slug), duo text);
create index on public.mini_people(photo_key);
alter table public.mini_pass enable row level security;
alter table public.mini_limits enable row level security;
alter table public.mini_people enable row level security;
revoke all on public.mini_people,public.mini_pass,public.mini_limits from public,anon,authenticated;
grant select,insert,update,delete on public.mini_people,public.mini_pass,public.mini_limits to service_role;
create function public.mini_gate(m text, proof_in text, ip text, s text, secret_in text, cap int)
returns text language plpgsql set search_path=public,pg_temp as $$
declare k text; day0 date:=(now() at time zone 'Asia/Seoul')::date;
begin
 perform pg_advisory_xact_lock(7548214);
 delete from mini_pass where sent<now()-interval '10 minutes';
 delete from mini_limits where until_at<now();
 delete from mini_people where data is null and created<now()-interval '6 minutes';
 if s is null then
  if exists(select from mini_pass where mail=m and sent>now()-interval '1 minute') then return 'wait'; end if;
  foreach k in array array['ip:'||ip,'mail:'||m,'global'] loop
   insert into mini_limits values(k,1,now()+interval '1 hour') on conflict(id) do update set n=mini_limits.n+1;
   if (select n from mini_limits where id=k)>(case when k='global' then 300 when k='ip:'||ip then 15 else 5 end) then return 'wait';end if;
  end loop;
  insert into mini_pass(mail,proof) values(m,proof_in) on conflict(mail) do update set proof=proof_in,sent=now(),tries=0;
  return 'ok';
 end if;
 update mini_pass set tries=tries+1 where mail=m;
 if not exists(select from mini_pass where mail=m and tries<=5 and proof=proof_in) then return 'code';end if;
 if exists(select from mini_people where mail=m) then return 'used';end if;
 if exists(select from mini_people where slug=s) then return 'taken';end if;
 k:='daily:'||day0;
 if coalesce((select n from mini_limits where id=k),0)>=cap then return 'limit';end if;
 insert into mini_limits values(k,1,now()+interval '2 days') on conflict(id) do update set n=mini_limits.n+1;
 insert into mini_people(slug,mail,owner_key) values(s,m,secret_in);
 delete from mini_pass where mail=m;
 return 'ok';
end $$;
revoke all on function public.mini_gate(text,text,text,text,text,int) from public,anon,authenticated;
grant execute on function public.mini_gate(text,text,text,text,text,int) to service_role;
insert into storage.buckets(id,name,public) values('mini-public','mini-public',true);
commit;

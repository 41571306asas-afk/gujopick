create table gp.tm_seoul (
 singleton boolean primary key default true check(singleton),
 fingerprint text check(fingerprint ~ '^[0-9a-f]{64}$'),
 last_seen timestamptz
);
insert into gp.tm_seoul default values;
create table gp.tm_seoul_queue (
 id uuid primary key default gen_random_uuid(),
 expires timestamptz default clock_timestamp()+interval '15 seconds',
 request jsonb, claimed boolean not null default false, result jsonb
);
alter table gp.tm_seoul enable row level security;
alter table gp.tm_seoul_queue enable row level security;
revoke all on gp.tm_seoul,gp.tm_seoul_queue from public,anon,authenticated;
create function public.gp_seoul_enqueue(payload jsonb) returns uuid
 language plpgsql security definer set search_path='' as $$
declare j uuid;
begin
 delete from gp.tm_seoul_queue where expires<now();
 if not exists(select from gp.tm_seoul where fingerprint is not null and last_seen>now()-interval '30 seconds') then return null;end if;
 insert into gp.tm_seoul_queue(request) values(payload) returning id into j;
 return j;
end $$;
create function public.gp_seoul_read(task uuid) returns jsonb
 language plpgsql security definer set search_path='' as $$
declare r jsonb;
begin
 delete from gp.tm_seoul_queue where id=task and result is not null returning result into r;
 return r;
end $$;
revoke all on function public.gp_seoul_enqueue(jsonb),public.gp_seoul_read(uuid) from public,anon,authenticated;
grant execute on function public.gp_seoul_enqueue(jsonb),public.gp_seoul_read(uuid) to service_role;
create function public.gp_seoul_poll(token text, task uuid default null, result_body jsonb default null) returns jsonb
 language plpgsql security definer set search_path='' as $$
declare item gp.tm_seoul_queue;
begin
 if not exists(select from gp.tm_seoul where token~'^[0-9a-f]{64}$' and fingerprint=encode(extensions.digest(token,'sha256'),'hex')) then return '{"paired":false}';end if;
 if task is not null then
  update gp.tm_seoul_queue set result=result_body where id=task and claimed and result is null and expires>clock_timestamp();
  return '{"paired":true}';
 end if;
 update gp.tm_seoul set last_seen=now() where last_seen is null or last_seen<now()-interval '6 seconds';
 delete from gp.tm_seoul_queue where expires<=clock_timestamp();
 select * into item from gp.tm_seoul_queue where not claimed and expires>clock_timestamp()+interval '3 seconds' order by expires limit 1 for update skip locked;
 if item.id is null then return '{"paired":true}'; end if;
 update gp.tm_seoul_queue set claimed=true,request=null where id=item.id;
 return jsonb_build_object('paired',true,'task',item.id,'request',item.request);
end $$;
revoke all on function public.gp_seoul_poll(text,uuid,jsonb) from public;
grant execute on function public.gp_seoul_poll(text,uuid,jsonb) to anon;
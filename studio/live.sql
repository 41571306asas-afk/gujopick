begin;
create table public.gp_studio_live_rows(
 category text not null, identity_key text not null, body jsonb not null, seq bigint generated always as identity,
 primary key(category,identity_key)
);
alter table public.gp_studio_live_rows enable row level security;
revoke all on public.gp_studio_live_rows from public,anon,authenticated;
grant select on public.gp_studio_live_rows to service_role;
create function public.gp_studio_live_store(action text,expected bigint default 0,payload jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 v bigint; part text; items jsonb; snapshot jsonb:='{}'; item jsonb; k text;
 kinds text[]:=array['orders','creditOrders','files','audit'];
begin
 select (body->>'rev')::bigint into strict v from public.gp_studio_live_rows where category='_meta' and identity_key='version' for update;
 if action='read' then
  foreach part in array kinds loop
   select coalesce(jsonb_agg(body order by case when part='audit' then seq else -seq end),'[]'::jsonb) into items from public.gp_studio_live_rows where category=part;
   snapshot:=snapshot||jsonb_build_object(part,items);
  end loop;
  select coalesce(jsonb_object_agg(identity_key,body),'{}'::jsonb) into items from public.gp_studio_live_rows where category='wallet';
  return jsonb_build_object('rev',v,'data',(snapshot||jsonb_build_object('wallet',items))::text);
 end if;
 if action is distinct from 'write' or payload is null then raise exception 'invalid';end if;
 if expected is distinct from v then return 'false'::jsonb;end if;
 foreach part in array kinds loop
  for item in select value from jsonb_array_elements(payload->part) with ordinality order by case when part='audit' then ordinality else -ordinality end loop
   k:=case
    when part='audit' then md5(item::text)
    when part in ('files') then item->>'id'
    else item->>'receipt' end;
   insert into public.gp_studio_live_rows as r(category,identity_key,body) values(part,k,item)
    on conflict(category,identity_key) do update set body=excluded.body where r.body is distinct from excluded.body;
  end loop;
 end loop;
 for k,item in select key,value from jsonb_each(payload->'wallet') loop
  if (item::text)::int<0 then raise exception 'negative wallet';end if;
  insert into public.gp_studio_live_rows as r(category,identity_key,body) values('wallet',k,item)
   on conflict(category,identity_key) do update set body=excluded.body where r.body is distinct from excluded.body;
 end loop;
 update public.gp_studio_live_rows set body=jsonb_build_object('rev',v+1) where category='_meta' and identity_key='version';
 return 'true'::jsonb;
end $$;
revoke all on function public.gp_studio_live_store(text,bigint,jsonb) from public,anon,authenticated;
grant execute on function public.gp_studio_live_store(text,bigint,jsonb) to service_role;
create unique index gp_studio_live_codes on public.gp_studio_live_rows ((body->>'bankCode')) where category='creditOrders';
insert into public.gp_studio_live_rows(category,identity_key,body) values('_meta','version','{"rev":0}');
commit;

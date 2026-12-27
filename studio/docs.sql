-- 고객 홈페이지 문서 저장소. 운영 DB에는 아직 적용하지 않았다. 대표 승인 후 gateway.ts 와 함께 적용한다.
begin;
create table public.gp_studio_docs(
 id text primary key check (id ~ '^doc-[0-9a-f]{64}$'),
 rev bigint not null, body jsonb not null, updated_at timestamptz not null default now()
);
alter table public.gp_studio_docs enable row level security;
revoke all on public.gp_studio_docs from public,anon,authenticated;
grant select on public.gp_studio_docs to service_role;
create function public.gp_studio_doc_write(doc text,expected bigint,payload jsonb)
returns boolean language plpgsql security definer set search_path='' as $$
declare n int;
begin
 if expected=0 then
  insert into public.gp_studio_docs(id,rev,body) values(doc,1,payload) on conflict(id) do nothing;
 else
  update public.gp_studio_docs set body=payload,rev=rev+1,updated_at=now() where id=doc and rev=expected;
 end if;
 get diagnostics n=row_count;
 return n=1;
end $$;
revoke all on function public.gp_studio_doc_write(text,bigint,jsonb) from public,anon,authenticated;
grant execute on function public.gp_studio_doc_write(text,bigint,jsonb) to service_role;
commit;
-- 되돌리기: drop function public.gp_studio_doc_write(text,bigint,jsonb); drop table public.gp_studio_docs;

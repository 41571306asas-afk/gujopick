create table public.gp_studio_preview_v1 (
 id text primary key check(length(id) between 1 and 90),
 rev integer not null default 1,
 data text not null check(octet_length(data)<=3500000),
 updated_at timestamptz not null default now()
);
alter table public.gp_studio_preview_v1 enable row level security;
revoke all on public.gp_studio_preview_v1 from public, anon, authenticated;
grant select, insert, update, delete on public.gp_studio_preview_v1 to service_role;

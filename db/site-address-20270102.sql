-- 아이디.gujo.me 로 들어온 홈페이지를 찾는다. studio/site/address.mjs 와 짝이다. 화면보다 먼저 적용해도 지금 화면은 그대로다.
-- 되돌리기: db/studio-site-20261230.sql 의 함수를 다시 적용하고 drop index public.gp_studio_live_addrs;
create index if not exists gp_studio_live_addrs on public.gp_studio_live_rows using gin ((body->'addrs')) where category='orders';
create or replace function public.gp_studio_site(k text default null,h text default null) returns jsonb
 language sql stable security definer set search_path to '' as $function$
 select body from (
  select body,seq from public.gp_studio_live_rows where h is null and category='orders' and body->'trial'->>'key'=k and body->>'kind'='service'
  union all
  select body,seq from public.gp_studio_live_rows where h is null and category='orders' and body->>'publicKey'=k and body->>'kind'='service'
  union all
  select body,seq from public.gp_studio_live_rows where h is not null and category='orders' and body->'custom'->>'host'=h and body->'custom'->'active'='true'::jsonb and body->>'kind'='service'
  union all
  select body,seq from public.gp_studio_live_rows where h ~ '^[a-z0-9-]+[.]gujo[.]me$' and category='orders' and body->'addrs' ? split_part(h,'.',1) and body->>'kind'='service'
 ) x order by seq desc limit 1
$function$;
revoke all on function public.gp_studio_site(text,text) from public,anon,authenticated;
grant execute on function public.gp_studio_site(text,text) to service_role;

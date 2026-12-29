-- 홈페이지를 열 때 전체 주문 목록 대신 그 홈페이지 주문 한 건만 읽는다.
-- 되돌리기: drop function public.gp_studio_site(text,text); drop index 세 개. 화면은 전체 읽기로 되돌아가 그대로 동작한다.
create index if not exists gp_studio_live_trial on public.gp_studio_live_rows((body->'trial'->>'key')) where category='orders';
create index if not exists gp_studio_live_public on public.gp_studio_live_rows((body->>'publicKey')) where category='orders';
create index if not exists gp_studio_live_host on public.gp_studio_live_rows((body->'custom'->>'host')) where category='orders';
create or replace function public.gp_studio_site(k text default null,h text default null) returns jsonb
 language sql stable security definer set search_path to '' as $function$
 select body from (
  select body,seq from public.gp_studio_live_rows where h is null and category='orders' and body->'trial'->>'key'=k and body->>'kind'='service'
  union all
  select body,seq from public.gp_studio_live_rows where h is null and category='orders' and body->>'publicKey'=k and body->>'kind'='service'
  union all
  select body,seq from public.gp_studio_live_rows where h is not null and category='orders' and body->'custom'->>'host'=h and body->'custom'->'active'='true'::jsonb and body->>'kind'='service'
 ) x order by seq desc limit 1
$function$;
revoke all on function public.gp_studio_site(text,text) from public,anon,authenticated;
grant execute on function public.gp_studio_site(text,text) to service_role;

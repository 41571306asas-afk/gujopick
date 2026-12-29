-- owner-watch-20261230.sql 되돌리기. 주문과 매출 기록은 그대로 남는다.
begin;
do $patch$
declare body text; a text:=$a$ if op='list' and p?'member' then
  if admin is not true then raise exception 'owner only';end if;
  if p->>'member'='all' then return gp.owner_watch_all();end if;
  return gp.owner_watch((p->>'member')::uuid);
 end if;
$a$;
begin
 body:=pg_get_functiondef('public.gp_checkout_commerce_v1(text,jsonb)'::regprocedure);
 if position(a in body)=0 then raise exception 'not applied';end if;
 execute replace(body,a,'');
end $patch$;
drop function gp.owner_watch(uuid),gp.owner_watch_all();
commit;

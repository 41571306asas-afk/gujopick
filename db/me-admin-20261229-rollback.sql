-- me-admin-20261229.sql 되돌리기. 새로 만든 칸(created, source)과 하루 합계(me_past)는 자료라서 남긴다.
begin;
do $patch$
declare body text; r record;
begin
 for r in select * from (values
  ('public.gp_call',$b$ if op in ('meOverview','mePages','mePage') then
  if not admin then return '{"error":"총관리자만 볼 수 있어요."}';end if;
  return gp.me_admin(op,p,actor);
 end if;
$b$,''),
  ('public.gp_call',$b$insert into gp.members(source,email,pw,name,phone,shop,owner) values(left(coalesce(p->>'discoverySource',''),20),mail,$b$,$a$insert into gp.members(email,pw,name,phone,shop,owner) values(mail,$a$),
  ('public.gp_me',$b$ or z->>'kit'='point'$b$,''),
  ('public.gp_me',$b$,'fresh',case when rights='owner' then (select count(*) from gp.me_letters where site=sid2 and status='new' and created>now()-interval '30 days') end$b$,''),
  ('public.gp_me_metrics',$b$ elsif link ~ '^b[0-9a-f]{12}[.][0-9]{1,2}$' then
 select left(coalesce(nullif(trim(b#>>array['data','items',split_part(link,'.',2),'label']),''),nullif(b#>>array['data','items',split_part(link,'.',2),'network'],''),nullif(split_part(b#>>array['data','items',split_part(link,'.',2),'alt'],E'\u2028',1),''),b->>'label'),100) into lbl from jsonb_array_elements(content->'blocks') b where b->>'id'=split_part(link,'.',1) and b->>'hidden'='false';
$b$,'')
 ) v(name,old,fresh) loop
  body:=pg_get_functiondef(r.name::regproc);
  if (length(body)-length(replace(body,r.old,'')))/length(r.old)<>1 then raise exception '% 의 되돌릴 자리를 찾지 못했습니다',r.name;end if;
  execute replace(body,r.old,r.fresh);
 end loop;
end $patch$;
drop function gp.me_admin(text,jsonb,uuid);
select cron.schedule('gp-me-expire-counts','17 15 * * *',$$delete from gp.me_counts where day < (now() at time zone 'Asia/Seoul')::date - 29 and gp.pick_site(site)=0$$);
commit;

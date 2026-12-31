-- db/fix-20270101.sql 되돌리기.
do $do$
declare r record; src text;
begin
 for r in select * from (values
  ('public.gp_call(text,jsonb,text,text)',$a$jsonb_agg(to_jsonb(v) order by v.id desc) from gp.edits v$a$,$b$jsonb_agg(case when admin then to_jsonb(v) else to_jsonb(v)-'adminNote' end order by v.id desc) from gp.edits v$b$),
  ('public.gp_me_more(text,text,text,jsonb,bigint)',$a$from gp.me_devices where member=s.owner),'[]'),
   -- 하루 20건까지만 메일로 알린다. 도배가 들어와도 발송 한도를 다 쓰지 않는다
   'mail',case when a.kind in('inquiry','reservation','application','goods','digital','vod','tip') and (select count(*) from gp.me_letters where site=a.site and created>now()-interval '1 day')<=20 then (select w.email from gp.members w where w.id=s.owner and w.active) end);
 elsif op='pushGone' then$a$,$b$from gp.me_devices where member=s.owner),'[]'));
 elsif op='pushGone' then$b$)
 ) v(f,a,b) loop
  src:=pg_get_functiondef(r.f::regprocedure);
  if length(src)-length(replace(src,r.a,''))<>length(r.a) then raise exception '되돌릴 자리가 하나가 아닙니다: % %',r.f,left(r.a,40);end if;
  execute replace(src,r.a,r.b);
 end loop;
end $do$;

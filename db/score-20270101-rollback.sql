-- db/score-20270101.sql 되돌리기. 적어 둔 성적표도 함께 지워진다.
begin;
do $do$
declare r record; src text;
begin
 for r in select * from (values
  ('public.gp_call(text,jsonb,text,text)',$a$"managers":[],"photoRequests":[]}'||jsonb_build_object('performanceRecords',gp.score_rows(actor,admin));$a$,$b$"performanceRecords":[],"managers":[],"photoRequests":[]}';$b$),
  ('public.gp_call(text,jsonb,text,text)',$a$
 if op in ('scoreSave','scoreDrop') then return gp.score_act(op,p,actor);end if;$a$,''),
  ('public.gp_leave(text,jsonb)',$a$
 delete from gp.scores where member=u.id;$a$,'')
 ) v(f,a,b) loop
  src:=pg_get_functiondef(r.f::regprocedure);
  if length(src)-length(replace(src,r.a,''))<>length(r.a) then raise exception '되돌릴 자리가 하나가 아닙니다: % %',r.f,left(r.a,40);end if;
  execute replace(src,r.a,r.b);
 end loop;
end $do$;
drop function gp.score_act(text,jsonb,uuid);
drop function gp.score_rows(uuid,boolean);
drop table gp.scores;
commit;

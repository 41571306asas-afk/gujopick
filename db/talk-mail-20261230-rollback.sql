do $do$
declare f text:=pg_get_functiondef('public.gp_talk(text,text,jsonb)'::regprocedure);b text:=$a$'why',case op when 'say' then 'say' else op end))$a$;a text:=$b$'why',op,'mail',case when op in('call','want') and (r.kind='site' or not exists(select 1 from gp.me_devices v where v.member=r.owner)) and not gp.talk_busy('mail:'||c.id,2,interval '1 day') then (select m.email from gp.members m where m.id=r.owner) end))$b$;
begin
 if length(f)-length(replace(f,a,''))<>length(a) then raise exception 'gp_talk 모양이 다릅니다';end if;
 execute replace(f,a,b);
end $do$;

begin;
do $$
declare t text:=encode(extensions.gen_random_bytes(32),'hex'); j uuid; x jsonb;
begin
 assert not has_function_privilege('anon','public.gp_seoul_enqueue(jsonb)','execute');
 assert not has_function_privilege('anon','public.gp_seoul_read(uuid)','execute');
 assert public.gp_seoul_enqueue('{}') is null;
 update gp.tm_seoul set fingerprint=encode(extensions.digest(t,'sha256'),'hex');
 assert public.gp_seoul_poll(t)->>'paired'='true';
 j:=public.gp_seoul_enqueue('{"path":"test"}');
 assert j is not null;
 assert public.gp_seoul_poll('bad')->>'paired'='false';
 x:=public.gp_seoul_poll(t);
 assert x->>'task'=j::text and x->'request'->>'path'='test';
 assert not (public.gp_seoul_poll(t)?'task');
 perform public.gp_seoul_poll(t,j,'{"ok":true}');
 assert public.gp_seoul_read(j)->>'ok'='true';
 assert public.gp_seoul_read(j) is null;
end $$;
select 'ok' as tests;
rollback;
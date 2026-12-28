begin;
do $qa$
declare h text:='t'||left(replace(gen_random_uuid()::text,'-',''),14);a uuid;x uuid;ss text:=encode(extensions.gen_random_bytes(32),'hex');p jsonb; r jsonb;t text;z jsonb;
begin
insert into gp.members(name,email,phone,shop,pw,active) values('test',h||'@example.invalid','01000001234','QA','disabled',true) returning id into a;
insert into gp.sessions(member,digest,expires) values(a,extensions.digest(ss,'sha256'),now()+interval '5 minutes');
insert into gp.me_sites(handle,owner,doc,visible) values(h,a,'{"config":{"index":true}}',true) returning site into x;
p:=jsonb_build_object('handle',h,'channel','dm');
if public.gp_call('meReferralReport','{}',ss,h)?'rows' or public.gp_call('meReferralReport','{}','',h)?'rows' or public.gp_call('meRefer',p,ss,h)?'ticket' then raise exception 'auth';end if;
if not exists(select from jsonb_array_elements(public.gp_call('meDirectory','{}','',h)->'pages') q where q->>'handle'=h) then raise exception 'directory';end if;
for i in 1..6 loop
if i<>2 then t:=public.gp_call('meRefer',p||jsonb_build_object('channel',case when i=6 then 'profile' else 'dm' end),'',h)->>'ticket';end if;
if t is null then raise exception 'ticket';end if;
if i=3 then update gp.me_ref_click set made=now()-interval '31 days' where digest=extensions.digest(t,'sha256');end if;
if i=5 then update gp.me_sites set visible=false where site=x;end if;
r:=public.gp_call('register',jsonb_build_object('name','test','phone',case when i=4 then '010-0000-1234' else '' end,'email',h||i||'@example.invalid','password',gen_random_uuid()::text,'meTicket',t),'',h);
if not r?'session' then raise exception 'registration failed %',r->>'error';end if;
update gp.me_sites set visible=true where site=x;
end loop;
if (select count(*) from gp.me_ref_signup where promoter=a)<>2 or (select count(*) from gp.me_ref_signup where promoter=a and channel='dm')<>1 then raise exception 'conversion';end if;
if (select sum(clicks) from gp.me_ref_daily where promoter=a)<>5 then raise exception 'clicks';end if;
update gp.me_sites set visible=false where site=x;
if public.gp_call('meRefer',p,'',h)?'ticket' or exists(select from jsonb_array_elements(public.gp_call('meDirectory','{}','',h)->'pages') q where q->>'handle'=h) then raise exception 'private';end if;
end $qa$;
rollback;
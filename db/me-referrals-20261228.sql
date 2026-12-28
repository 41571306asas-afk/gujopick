create table gp.me_ref_click(
 digest bytea primary key, promoter uuid not null references gp.members(id) on delete cascade,
 site uuid not null, channel text not null check(channel in ('profile','dm')),
 made timestamptz not null default now());
create index me_ref_expiry on gp.me_ref_click(made);
create table gp.me_ref_signup(
 member uuid primary key references gp.members(id) on delete cascade,
 promoter uuid not null references gp.members(id) on delete cascade,site uuid not null,
 channel text not null check(channel in ('profile','dm')), joined timestamptz not null default now(),
 check(member<>promoter));
create index me_ref_owner on gp.me_ref_signup(promoter,joined);
create table gp.me_ref_daily(promoter uuid references gp.members(id) on delete cascade,day date,channel text, clicks bigint not null, primary key(promoter,day,channel));
alter table gp.me_ref_click enable row level security;
alter table gp.me_ref_signup enable row level security;
alter table gp.me_ref_daily enable row level security;
revoke all on gp.me_ref_click,gp.me_ref_signup,gp.me_ref_daily from public,anon,authenticated;
do $guard$
declare src text:=pg_get_functiondef('public.gp_call(text,jsonb,text,text)'::regprocedure);begin
if md5(src)<>'dc44f4a860449dcde2eaff9204d9610c' then raise exception 'gp_call changed';end if;
src:=replace(src,$before$ if op='logout' then$before$,$after$
 if op='meDirectory' then
  return jsonb_build_object('pages',coalesce((select jsonb_agg(q) from (select s.handle,s.updated from gp.me_sites s join gp.members m on m.id=s.owner where m.active and s.visible and s.doc#>>'{config,index}'='true' order by s.updated desc limit 45000) q),'[]'));
 end if;
 if op='meRefer' then
  if actor is not null or coalesce(p->>'channel','') not in ('profile','dm') or coalesce(p->>'handle','')!~'^[a-z0-9가-힣][a-z0-9가-힣_-]{1,19}$' then return '{}';end if;
  select s.owner into actor from gp.me_sites s join gp.members m on m.id=s.owner where s.handle=p->>'handle' and s.visible and m.active;
  if actor is null then return '{}';end if;
  insert into gp.limits values('meref:'||source_id,1,now()+interval '10 minutes') on conflict(bucket) do update set n=case when gp.limits.expires<now() then 1 else gp.limits.n+1 end,expires=case when gp.limits.expires<now() then excluded.expires else gp.limits.expires end returning n into limited;
  if limited>300 then return '{}';end if;
  delete from gp.me_ref_click where made<now()-interval '30 days';
  token:=encode(extensions.gen_random_bytes(32),'hex');
  insert into gp.me_ref_click(digest,promoter,site,channel) select extensions.digest(token,'sha256'),actor,site,p->>'channel' from gp.me_sites where handle=p->>'handle' and owner=actor and visible;
  if not found then return '{}';end if;
  insert into gp.me_ref_daily values(actor,(now() at time zone 'Asia/Seoul')::date,p->>'channel',1) on conflict(promoter,day,channel) do update set clicks=gp.me_ref_daily.clicks+1;
  return jsonb_build_object('ticket',token);
 end if;
 if op='meReferralReport' then
  if not admin then return '{"error":"총관리자만 볼 수 있어요."}';end if;
  return (with a as (select promoter,count(*) n,count(*) filter(where channel='dm') dm,count(*) filter(where joined>=now()-interval '30 days') recent,count(*) filter(where exists(select 1 from gp.me_sites s where s.owner=r.member and s.visible)) published from gp.me_ref_signup r group by promoter),
  b as (select promoter,sum(clicks) hits,sum(clicks) filter(where channel='dm') dmclick from gp.me_ref_daily group by promoter),
  c as (select owner,string_agg('@'||handle,', ' order by handle) handles from gp.me_sites group by owner)
  select jsonb_build_object('rows',coalesce(jsonb_agg(jsonb_build_object('id',m.id,'name',m.name,'shop',m.shop,'handles',c.handles,'clicks',coalesce(b.hits,0),'dmClicks',coalesce(b.dmclick,0),'total',coalesce(a.n,0),'dm',coalesce(a.dm,0),'recent',coalesce(a.recent,0),'published',coalesce(a.published,0)) order by a.n desc nulls last,b.hits desc nulls last,m.created),'[]')) from gp.members m left join a on a.promoter=m.id left join b on b.promoter=m.id left join c on c.owner=m.id);
 end if;
 if op='logout' then$after$);
src:=replace(src,$before$returning * into u;
   else$before$,$after$returning * into u;
    if actor is null and coalesce(p->>'meTicket','') ~ '^[a-f0-9]{64}$' then
      with hit as (delete from gp.me_ref_click where digest=extensions.digest(p->>'meTicket','sha256') and made>=now()-interval '30 days' returning *)
      insert into gp.me_ref_signup(member,promoter,site,channel)
      select u.id,q.promoter,q.site,q.channel from hit q join gp.members m on m.id=q.promoter and m.active
      join gp.me_sites s on s.site=q.site and s.owner=q.promoter and s.visible
      where m.id<>u.id and lower(m.email)<>lower(u.email) and (length(regexp_replace(u.phone,'[^0-9]','','g'))<9 or regexp_replace(m.phone,'[^0-9]','','g')<>regexp_replace(u.phone,'[^0-9]','','g')) on conflict do nothing;
    end if;
   else$after$);
if strpos(src,'meReferralReport')=0 or strpos(src,'meTicket')=0 then raise exception 'missing injection';end if;
execute src;end $guard$;
-- 이벤트 추적 링크(gujo.me/2027/i 인스타, /2027/t 쓰레드)와 평생 무료 적용 기록
-- 되돌리기는 db/ads-20261231-rollback.sql
-- 전체 주소, 검색어, IP는 저장하지 않는다. net 은 같은 사람이 다른 브라우저로 다시 연 것인지 볼 때만 쓰는 하루짜리 값이고 매일 지운다.
begin;
-- gujo.me/2027 은 이벤트 주소로 쓴다. 구조픽 ME 아이디로 만들지 못하게 한다.
alter table gp.me_sites add constraint me_sites_2027_check check(lower(handle)<>'2027');
create table gp.ad_event(
 id text primary key check(id ~ '^[a-z0-9]{1,12}$'), title text not null,
 live boolean not null default true,                         -- 끄면 새로 들어온 사람에게 배너와 혜택을 주지 않는다
 per int not null default 1 check(per between 0 and 100),    -- 한 아이디가 무료로 열 수 있는 홈페이지 수. 0은 제한 없음
 made timestamptz not null default now());
insert into gp.ad_event(id,title) values('2027','2027 신년 이벤트');

create table gp.ad_link(
 code text primary key check(code ~ '^[a-z0-9]{1,12}$'), event text not null references gp.ad_event,
 channel text not null check(channel in ('instagram','threads','kakao','sms','naver','blog','cafe','youtube','facebook','daangn','google','email','qr','etc')),
 name text not null check(length(name) between 1 and 30), active boolean not null default true, made timestamptz not null default clock_timestamp());
insert into gp.ad_link(code,event,channel,name) values('i','2027','instagram','인스타 광고'),('t','2027','threads','쓰레드 광고');

-- 브라우저 하나가 한 줄. 쿠키 값은 해시로만 남긴다.
create table gp.ad_visit(
 digest bytea primary key, code text not null unique check(code ~ '^[a-hj-kmnp-z2-9]{8}$'),  -- code: 이 사람 주소창에 붙는 공유 번호
 link text not null references gp.ad_link, parent bytea references gp.ad_visit on delete set null, depth int not null default 0,
 -- ad: 광고에서 바로, plain: 추적 링크인데 누른 앱을 알 수 없음, moved: 추적 링크가 다른 곳으로 옮겨짐, share: 공유받음, again: 같은 사람이 다른 브라우저로 다시 엶
 way text not null check(way in ('ad','plain','moved','share','again')),
 source text not null default 'direct', host text not null default '', device text not null default '' check(device in ('','ios','android','pc')),
 made timestamptz not null default clock_timestamp(), seen timestamptz not null default clock_timestamp(), hits int not null default 1, net bytea,
 detail timestamptz, start timestamptz, shares int not null default 0,
 member uuid references gp.members(id) on delete set null, joined timestamptz, fresh boolean, opened timestamptz);
create index ad_visit_made on gp.ad_visit(made);
create index ad_visit_parent on gp.ad_visit(parent) where parent is not null;
create index ad_visit_net on gp.ad_visit(net,made) where net is not null;

-- 혜택을 받을 회원. 휴대폰에서 링크를 누르고 가입하면 PC에서 만들어도 적용된다. 방문 기록이 지워져도 남는다.
create table gp.ad_member(
 member uuid not null references gp.members(id) on delete cascade, event text not null references gp.ad_event,
 link text not null references gp.ad_link, way text not null, at timestamptz not null default clock_timestamp(), primary key(member,event));
-- 평생 무료로 연 홈페이지
create table gp.ad_gift(
 site text primary key, member uuid not null, event text not null references gp.ad_event, link text not null references gp.ad_link, way text not null,
 made timestamptz not null default clock_timestamp(), opened timestamptz);
create index ad_gift_member on gp.ad_gift(member,event);

-- 채널별로 광고에서 바로 온 것으로 볼 수 있는 앱과 사이트
create function gp.ad_home(channel text,source text) returns boolean language sql immutable set search_path='' as $$
 select case channel when 'instagram' then source in ('instagram','facebook') when 'threads' then source in ('threads','instagram')
  when 'qr' then source='direct' when 'etc' then true else channel=source end $$;

-- 로그인한 회원에게 혜택을 연결한다. 이벤트가 켜져 있는 동안 들어온 사람만 새로 연결한다.
create function gp.ad_bind(u uuid,v gp.ad_visit) returns void language plpgsql security definer set search_path='' as $$
declare m gp.members; e gp.ad_event; own bytea;
begin
 select * into m from gp.members where id=u and active and not owner;
 if m.id is null or v.digest is null then return;end if;
 select x.* into e from gp.ad_event x join gp.ad_link l on l.event=x.id where l.code=v.link;
 if e.live then insert into gp.ad_member(member,event,link,way) values(u,e.id,v.link,v.way) on conflict do nothing;end if;
 own:=case when v.way='again' then coalesce(v.parent,v.digest) else v.digest end;
 update gp.ad_visit set member=u,joined=coalesce(joined,clock_timestamp()),fresh=coalesce(fresh,m.created>=made) where digest in (own,v.digest) and member is null;
end $$;

create function public.gp_ads(op text,p jsonb,sid text) returns jsonb language plpgsql security definer set search_path='' as $$
#variable_conflict use_variable
declare
 u gp.members; v gp.ad_visit; w gp.ad_visit; l gp.ad_link; e gp.ad_event; g gp.ad_gift; own bytea; nets bytea;
 token text; mark text; src text; dev text; kind text; n int; a timestamptz; b timestamptz; abc text:='abcdefghjkmnpqrstuvwxyz23456789';
begin
 if length(p::text)>6000 then raise exception '입력값이 너무 깁니다.';end if;
 if sid ~ '^[a-f0-9]{64}$' then select m.* into u from gp.sessions s join gp.members m on m.id=s.member where s.digest=extensions.digest(sid,'sha256') and s.expires>now() and m.active;end if;
 if p->>'ticket' ~ '^[a-f0-9]{64}$' then select * into v from gp.ad_visit where digest=extensions.digest(p->>'ticket','sha256');end if;

 -- 링크나 공유 주소로 들어옴. 이미 들어온 브라우저면 처음 경로를 그대로 둔다.
 if op='enter' then
  if v.digest is null then
   if p->>'link' is not null then
    select * into l from gp.ad_link t where t.code=lower(p->>'link') and t.active;
   else
    select * into w from gp.ad_visit t where t.code=lower(p->>'share');
    select * into l from gp.ad_link t where t.code=w.link;
   end if;
   if l.code is null then return '{}';end if;
   select * into e from gp.ad_event where id=l.event;
   if not e.live then return '{}';end if;
   src:=case when p->>'source' ~ '^[a-z]{2,12}$' then p->>'source' else 'direct' end;
   dev:=case when p->>'device' in ('ios','android','pc') then p->>'device' else '' end;
   nets:=case when p->>'net' ~ '^[a-f0-9]{64}$' then decode(p->>'net','hex') end;
   if w.digest is null then
    kind:=case when p->>'meta'='true' and l.channel in ('instagram','threads','facebook') and src in ('direct','web') or gp.ad_home(l.channel,src) then 'ad' when src='direct' then 'plain' else 'moved' end;
   else
    -- 앱 안에서 연 뒤 30분 안에 같은 회선, 같은 기기 종류의 일반 브라우저로 다시 연 것은 같은 사람으로 본다.
    kind:=case when src='direct' and nets is not null and w.net=nets and w.device=dev and w.source<>'direct' and w.made>now()-interval '30 minutes' then 'again' else 'share' end;
   end if;
   -- 한 회선에서 쏟아지는 요청은 막는다. 통신사 회선은 여러 사람이 함께 쓰므로 넉넉하게 둔다.
   if nets is not null then select count(*) into n from gp.ad_visit t where t.net=nets and t.made>now()-interval '1 hour';if n>=1000 then return '{}';end if;end if;
   token:=encode(extensions.gen_random_bytes(32),'hex');
   loop
    mark:=(select string_agg(substr(abc,1+get_byte(r,i)%31,1),'') from (select extensions.gen_random_bytes(8) r) x,generate_series(0,7) i);
    exit when not exists(select 1 from gp.ad_visit t where t.code=mark);
   end loop;
   insert into gp.ad_visit(digest,code,link,parent,depth,way,source,host,device,net)
    values(extensions.digest(token,'sha256'),mark,l.code,w.digest,case when w.digest is null then 0 when kind='again' then w.depth else least(w.depth+1,99) end,kind,src,
     case when p->>'host' ~ '^[a-z0-9.-]{1,80}$' then p->>'host' else '' end,dev,nets) returning * into v;
  else
   update gp.ad_visit set hits=hits+1,seen=clock_timestamp() where digest=v.digest;
  end if;
  if u.id is not null then perform gp.ad_bind(u.id,v);end if;
  select x.* into e from gp.ad_event x join gp.ad_link t on t.event=x.id where t.code=v.link;
  return jsonb_build_object('code',v.code,'live',e.live or exists(select 1 from gp.ad_member t where t.member=u.id and t.event=e.id),'way',v.way)||case when token is null then '{}' else jsonb_build_object('ticket',token) end
   -- 이미 무료 개수를 다 쓴 아이디. 화면에서 '평생 무료' 표시를 감춘다.
   ||case when u.id is not null and e.per>0 and (select count(*) from gp.ad_gift t where t.member=u.id and t.event=e.id and t.opened is not null)>=e.per then '{"full":true}'::jsonb else '{}' end;
 end if;

 if op='step' then
  if v.digest is null then return '{}';end if;
  own:=case when v.way='again' then coalesce(v.parent,v.digest) else v.digest end;
  update gp.ad_visit set seen=clock_timestamp(),
   detail=case when p->>'step'='detail' then coalesce(detail,clock_timestamp()) else detail end,
   start=case when p->>'step'='start' then coalesce(start,clock_timestamp()) else start end,
   shares=shares+case when p->>'step'='share' then 1 else 0 end where digest in (own,v.digest);
  return '{"ok":true}';
 end if;

 if op='bind' then
  if u.id is null or v.digest is null then return '{}';end if;
  perform gp.ad_bind(u.id,v);return '{"ok":true}';
 end if;

 -- 평생 무료를 받을 수 있는지(mine), 이 홈페이지에 쓰기(claim), 공개를 마쳤음(done)
 if op in ('mine','claim','done') then
  if u.id is null or u.owner then return '{"gift":false}';end if;
  if v.digest is not null then perform gp.ad_bind(u.id,v);end if;
  if op='done' then
   update gp.ad_gift set opened=coalesce(opened,clock_timestamp()) where site=p->>'site' and member=u.id returning * into g;
   if g.site is not null then update gp.ad_visit set opened=coalesce(opened,clock_timestamp()) where member=u.id and link=g.link and opened is null;end if;
   return '{"ok":true}';
  end if;
  select x.* into e from gp.ad_event x join gp.ad_member t on t.event=x.id where t.member=u.id order by t.at desc limit 1;
  if e.id is null then return '{"gift":false}';end if;
  perform 1 from gp.ad_member where member=u.id and event=e.id for update;
  -- 이미 적용한 홈페이지이거나, 남은 개수가 있어야 한다. 공개까지 가지 못한 것은 한 시간 뒤부터 세지 않는다.
  select count(*) into n from gp.ad_gift t where t.member=u.id and t.event=e.id and t.site is distinct from p->>'site' and (t.opened is not null or t.made>now()-interval '1 hour');
  if e.per>0 and n>=e.per then return jsonb_build_object('gift',false,'used',n,'per',e.per);end if;
  if op='claim' then
   if coalesce(p->>'site','') !~ '^ST-[a-f0-9-]{36}$' then raise exception '홈페이지를 확인해 주세요.';end if;
   insert into gp.ad_gift(site,member,event,link,way) select p->>'site',u.id,e.id,t.link,t.way from gp.ad_member t where t.member=u.id and t.event=e.id on conflict(site) do nothing;
   if not exists(select 1 from gp.ad_gift where site=p->>'site' and member=u.id) then return '{"gift":false}';end if;
  end if;
  return jsonb_build_object('gift',true,'event',e.id,'title',e.title,'per',e.per);
 end if;

 -- 여기부터 대표 전용
 if u.id is null or not u.owner then return '{"auth":false}';end if;
 if op='set' then
  update gp.ad_event set live=coalesce((p->>'live')::boolean,live),per=coalesce((p->>'per')::int,per) where id=p->>'event';
  if not found then raise exception '이벤트를 찾을 수 없습니다.';end if;return '{"ok":true}';
 elsif op='link' then
  if length(trim(coalesce(p->>'name',''))) not between 1 and 30 then raise exception '이름을 1~30자로 적어 주세요.';end if;
  if (select count(*) from gp.ad_link where event=p->>'event')>=40 then raise exception '링크는 40개까지 만들 수 있습니다.';end if;
  loop mark:=(select string_agg(substr(abc,1+get_byte(r,i)%31,1),'') from (select extensions.gen_random_bytes(4) r) x,generate_series(0,3) i);exit when not exists(select 1 from gp.ad_link t where t.code=mark);end loop;
  insert into gp.ad_link(code,event,channel,name) values(mark,p->>'event',p->>'channel',trim(p->>'name'));
  return jsonb_build_object('code',mark);
 elsif op='edit' then
  update gp.ad_link set name=coalesce(nullif(left(trim(p->>'name'),30),''),name),active=coalesce((p->>'active')::boolean,active) where code=p->>'code';
  if not found then raise exception '링크를 찾을 수 없습니다.';end if;return '{"ok":true}';
 elsif op='report' then
  select * into e from gp.ad_event where id=coalesce(p->>'event','2027');
  a:=coalesce((p->>'from')::date::timestamp at time zone 'Asia/Seoul','-infinity');b:=coalesce(((p->>'to')::date+1)::timestamp at time zone 'Asia/Seoul','infinity');
  return (with x as (select t.* from gp.ad_visit t join gp.ad_link k on k.code=t.link where k.event=e.id and t.made>=a and t.made<b and (p->>'link' is null or t.link=p->>'link')),
   people as (select * from x where way<>'again'),
   sum as (select link,way,count(*) visits,count(detail) detail,count(start) start,count(joined) joined,count(*) filter(where fresh) fresh,count(opened) opened,sum(shares) shares from people group by link,way)
  select jsonb_build_object('event',jsonb_build_object('id',e.id,'title',e.title,'live',e.live,'per',e.per),
   'links',(select jsonb_agg(jsonb_build_object('code',k.code,'channel',k.channel,'name',k.name,'active',k.active) order by k.made,k.code='t',k.code) from gp.ad_link k where k.event=e.id),
   'rows',coalesce((select jsonb_agg(s) from sum s),'[]'),
   'again',(select count(*) from x where way='again'),
   'days',coalesce((select jsonb_agg(d order by d.day) from (select (made at time zone 'Asia/Seoul')::date as day,count(*) filter(where way='ad') ad,count(*) filter(where way='share') share,count(*) filter(where way='moved') moved,count(*) filter(where way='plain') plain from people group by 1)d),'[]'),
   'places',coalesce((select jsonb_agg(s order by s.n desc) from (select way,source,count(*) n from people where way in ('share','moved') group by way,source)s),'[]'),
   'devices',coalesce((select jsonb_object_agg(device,n) from (select device,count(*) n from people group by device)s),'{}'),
   'depth',coalesce((select jsonb_object_agg(d,n) from (select least(depth,4) as d,count(*) n from people where way='share' group by 1)s),'{}'),
   'gifts',(select count(*) from gp.ad_gift q where q.event=e.id and q.opened>=a and q.opened<b and (p->>'link' is null or q.link=p->>'link')),
   'members',(select count(*) from gp.ad_member q where q.event=e.id and q.at>=a and q.at<b and (p->>'link' is null or q.link=p->>'link')),
   'spread',coalesce((select jsonb_agg(s order by s.people desc,s.at) from (
     with recursive tree(root,digest) as (select q.digest,c.digest from people q join gp.ad_visit c on c.parent=q.digest and c.way in ('share','again') union select tree.root,c.digest from tree join gp.ad_visit c on c.parent=tree.digest and c.way in ('share','again'))
     select r.code,r.link,r.way,r.source,coalesce(nullif(m.shop,''),m.name,'') shop,count(*) people,count(c.opened) opened,min(c.made) at from tree join gp.ad_visit r on r.digest=tree.root join gp.ad_visit c on c.digest=tree.digest and c.way='share' left join gp.members m on m.id=r.member group by r.code,r.link,r.way,r.source,m.shop,m.name order by count(*) desc limit 10)s),'[]'),
   'recent',coalesce((select jsonb_agg(s order by s.at desc) from (select q.made at,q.code,q.link,q.way,q.source,q.host,q.device,q.depth,z.code "from",q.hits,q.detail,q.start,q.joined,q.fresh,q.opened,coalesce(nullif(m.shop,''),m.name,'') shop from x q left join gp.ad_visit z on z.digest=q.parent left join gp.members m on m.id=q.member order by q.made desc limit 60)s),'[]')));
 end if;
 raise exception '지원하지 않는 작업입니다.';
end $$;

-- 매일: 회선 구분 값은 하루, 방문 기록은 180일 뒤 지운다. 공개까지 가지 못한 적용 기록도 하루 뒤 지운다.
create function gp.ad_night() returns void language sql security definer set search_path='' as $$
 update gp.ad_visit set net=null where net is not null and made<now()-interval '1 day';
 delete from gp.ad_visit where seen<now()-interval '180 days';
 delete from gp.ad_gift where opened is null and made<now()-interval '1 day';
$$;

-- 무료로 연 홈페이지는 받은 돈이 없으므로 인센티브 결제 목록에 넣지 않는다. 나머지는 전과 같다.
do $$ declare d text:=pg_get_functiondef('gp.sales_take(text,text,jsonb)'::regprocedure); x text:='insert into gp.sales_payment(key,receipt,member,shop,product,amount,cost,paid_at) values(id,id,(o->>''uid'')::uuid,who,o->>''service'',(o#>>''{quote,price}'')::bigint,n,(o->>''paid'')::timestamptz) on conflict do nothing;'||chr(10)||'  if found then perform gp.sales_record(id);end if;'; begin
 if (length(d)-length(replace(d,x,'')))/length(x)<>1 then raise exception 'sales_take 가 예상과 다릅니다. 적용을 멈춥니다.';end if;
 execute replace(d,x,'if coalesce(o#>>''{quote,price}'','''')<>''0'' then '||replace(x,'perform gp.sales_record(id);end if;','perform gp.sales_record(id);end if;end if;'));
end $$;

do $$ declare t text; f regprocedure; begin
 for t in select tablename from pg_tables where schemaname='gp' and tablename like 'ad\_%' loop
  execute format('alter table gp.%I enable row level security',t);execute format('revoke all on gp.%I from public,anon,authenticated',t);
 end loop;
 for f in select q.oid::regprocedure from pg_proc q join pg_namespace s on s.oid=q.pronamespace where (s.nspname='gp' and q.proname like 'ad\_%') or (s.nspname='public' and q.proname='gp_ads') loop
  execute format('revoke all on function %s from public,anon,authenticated',f);
 end loop;
 if exists(select 1 from pg_extension where extname='pg_cron') then perform cron.schedule('gp_ads_daily','12 15 * * *','select gp.ad_night()');end if;
end $$;
grant execute on function public.gp_ads(text,jsonb,text) to service_role;
commit;

-- 상담 채팅. 손님이 남긴 말에 정해 둔 답으로 먼저 안내하고, 사장님이 이어받아 직접 답한다. 인공지능을 부르지 않는다.
-- 구조픽 ME 페이지와 홈페이지가 함께 쓴다. 브라우저는 이 함수를 직접 부를 수 없고, 운영 서버(gp-talk)만 부른다.
-- 되돌리기: db/talk-20261230-rollback.sql
begin;
-- 상담창이 붙은 곳. kind me 는 구조픽 ME 페이지(site), site 는 홈페이지(접수 번호)
create table gp.talk_rooms(id uuid primary key default gen_random_uuid(),kind text not null check(kind in('me','site')),ref text not null,owner uuid not null references gp.members(id) on delete cascade,
 name text not null default '',conf jsonb not null default '{}',facts jsonb not null default '{}',fresh timestamptz,created timestamptz not null default now(),unique(kind,ref));
create index talk_rooms_owner on gp.talk_rooms(owner);
create table gp.talks(id uuid primary key default gen_random_uuid(),room uuid not null references gp.talk_rooms(id) on delete cascade,key bytea not null unique,visitor bytea not null,
 mode text not null default 'auto' check(mode in('auto','wait','staff','end')),who text not null default '',tel text not null default '',want jsonb,src jsonb not null default '{}',memo text not null default '',
 last text not null default '',last_r text not null default '',n int not null default 0,unread int not null default 0,wait_at timestamptz,rung timestamptz,seen_guest timestamptz,created timestamptz not null default now(),updated timestamptz not null default now());
create index talks_room on gp.talks(room,updated desc);
create index talks_visitor on gp.talks(room,visitor,created);
-- r: u 손님, a 자동 안내, s 사장님, n 알림줄
create table gp.talk_msgs(id bigint generated always as identity primary key,talk uuid not null references gp.talks(id) on delete cascade,r text not null check(r in('u','a','s','n')),t text not null default '' check(length(t)<=1200),x jsonb,at timestamptz not null default now());
create index talk_msgs_talk on gp.talk_msgs(talk,id);
create table gp.talk_photos(id uuid primary key default gen_random_uuid(),talk uuid not null references gp.talks(id) on delete cascade,key text not null unique,size int not null check(size between 1 and 3000000),created timestamptz not null default now());
create index talk_photos_talk on gp.talk_photos(talk);
-- 지운 사진의 저장소 주소. 매일 작업이 실제 파일까지 지우고 이 줄을 없앤다
create table gp.talk_gone(key text primary key,at timestamptz not null default now());
create function gp.talk_left() returns trigger language plpgsql security definer set search_path to '' as $$ begin insert into gp.talk_gone(key) values(old.key) on conflict do nothing;return old;end $$;
create trigger talk_left after delete on gp.talk_photos for each row execute function gp.talk_left();
create table gp.talk_blocks(room uuid not null references gp.talk_rooms(id) on delete cascade,visitor bytea not null,until timestamptz not null,primary key(room,visitor));
-- 사장님 한 사람의 설정: 자주 쓰는 답, 알림을 받는 때, 짧은 답장 다듬기
create table gp.talk_owners(member uuid primary key references gp.members(id) on delete cascade,conf jsonb not null default '{}',seen timestamptz);
-- 상담창에 넣은 사진(프로필, 배경). 손님에게 그대로 보이는 그림이라 작게 줄여 여기에 둔다. 바꾸면 앞의 것은 지운다
create table gp.talk_art(id uuid primary key,room uuid not null references gp.talk_rooms(id) on delete cascade,body text not null check(length(body)<600000),created timestamptz not null default now());
create index talk_art_room on gp.talk_art(room);
do $x$ declare t text;begin
 foreach t in array array['talk_rooms','talks','talk_msgs','talk_photos','talk_gone','talk_blocks','talk_owners','talk_art'] loop
  execute format('alter table gp.%I enable row level security',t);execute format('revoke all on gp.%I from public,anon,authenticated,service_role',t);
 end loop;
end $x$;

-- 한 번에 많이 보내는 것을 막는다. 넘으면 true
create function gp.talk_busy(b text,cap int,span interval) returns boolean language plpgsql set search_path to '' as $$
declare k int;begin
 insert into gp.limits as l(bucket,n,expires) values('talk:'||b,1,now()+span) on conflict(bucket) do update set n=case when l.expires<now() then 1 else l.n+1 end,expires=case when l.expires<now() then excluded.expires else l.expires end returning l.n into k;
 return k>cap;
end $$;
-- 말 한 줄을 적고 목록에 보일 값도 함께 고친다
create function gp.talk_add(c gp.talks,r text,t text,x jsonb) returns bigint language plpgsql set search_path to '' as $$
declare i bigint;begin
 insert into gp.talk_msgs(talk,r,t,x) values(c.id,talk_add.r,left(coalesce(talk_add.t,''),1200),nullif(talk_add.x,'{}'::jsonb)) returning id into i;
 update gp.talks z set n=z.n+1,updated=now(),unread=case when talk_add.r='u' then z.unread+1 when talk_add.r='s' then 0 else z.unread end,
  last=case when talk_add.r='n' then z.last else left(coalesce(nullif(talk_add.t,''),case when talk_add.x?'ph' then '사진' else '' end),90) end,last_r=case when talk_add.r='n' then z.last_r else talk_add.r end where z.id=c.id;
 return i;
end $$;
-- 손님에게 보일 새 말. 한 번에 200줄까지
create function gp.talk_new(c uuid,after bigint) returns jsonb language sql stable set search_path to '' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',q.id,'r',q.r,'t',q.t,'x',q.x,'at',q.at) order by q.id),'[]') from (select * from gp.talk_msgs m where m.talk=c and m.id>after order by m.id desc limit 200) q
$$;
-- 지금 답하는 시간인지. 정하지 않았으면 언제나 답하는 시간으로 본다. 날짜와 시각은 한국 시간이다
create function gp.talk_open(conf jsonb) returns boolean language plpgsql stable set search_path to '' as $$
declare k timestamp:=now() at time zone 'Asia/Seoul';a text:=conf#>>'{time,from}';b text:=conf#>>'{time,to}';h text:=to_char(k,'HH24:MI');begin
 if jsonb_typeof(conf->'time') is distinct from 'object' then return true;end if;
 if jsonb_typeof(conf#>'{time,days}')='array' and jsonb_array_length(conf#>'{time,days}')>0 and not (conf#>'{time,days}') @> to_jsonb(extract(dow from k)::int) then return false;end if;
 if a is null or b is null or a=b then return true;end if;
 return case when a<b then h>=a and h<b else h>=a or h<b end;
end $$;

-- 이 상담창을 볼 수 있는 사람: 주인, 그리고 프리미엄 페이지의 편집자
create function gp.talk_may(b gp.talk_rooms,actor uuid) returns boolean language sql stable set search_path to '' as $$
 select b.owner=actor or b.kind='me' and exists(select 1 from gp.me_team e where e.site::text=b.ref and e.member=actor and e.level='editor') and gp.pick_level(b.owner)=2
$$;

create function public.gp_talk(op text,sid text,d jsonb) returns jsonb language plpgsql security definer set search_path to '' as $function$
declare c gp.talks; r gp.talk_rooms; s gp.me_sites; actor uuid; ow jsonb; k bytea; v bytea; i bigint; ring boolean:=false; L jsonb; opened boolean; o_seen timestamptz; q text; p jsonb;
begin
 -- ── 운영 서버가 하는 일. 서버 함수가 붙이는 trust 가 있어야 한다
 if op='room' then -- ME 페이지의 상담창. 공개한 페이지만
  select * into s from gp.me_sites z where z.handle=d->>'handle' and z.visible;
  if not found then return '{"off":true}';end if;
  select * into r from gp.talk_rooms z where z.kind='me' and z.ref=s.site::text;
  if not found or r.conf->'on' is distinct from 'true'::jsonb then return '{"off":true}';end if;
  return jsonb_build_object('ref',s.site,'owner',s.owner,'name',s.doc->>'name','conf',r.conf,'doc',s.doc);
 elsif op='art' then
  select z.body into q from gp.talk_art z where z.id::text=d->>'id';return jsonb_build_object('body',q);
 elsif op='sweep' then -- 매일: 마지막 대화에서 30일이 지난 상담을 지운다. 연락처를 남긴 상담은 90일 동안 둔다
  if d->'trust' is distinct from 'true'::jsonb then return '{}';end if;
  if d?'done' then delete from gp.talk_gone where key in(select jsonb_array_elements_text(d->'done'));return '{"ok":true}';end if;
  delete from gp.talks z where z.updated<now()-case when z.want is null and z.tel='' then interval '30 days' else interval '90 days' end;
  update gp.talks z set mode='end' where z.mode<>'end' and z.updated<now()-interval '2 days';
  delete from gp.talk_blocks where until<now();delete from gp.limits where expires<now();
  return jsonb_build_object('keys',coalesce((select jsonb_agg(key) from (select key from gp.talk_gone order by at limit 300) z),'[]'));
 end if;

 -- ── 손님. 브라우저가 만든 64자리 열쇠를 가진 사람만 그 대화를 본다
 if op in('start','say','auto','facts','poll','call','want','bye','photo') then
  if coalesce(d->>'key','') !~ '^[a-f0-9]{64}$' then return '{"error":"상담창을 닫았다가 다시 열어주세요."}';end if;
  k:=extensions.digest(d->>'key','sha256');
  if op='start' then
   v:=extensions.digest(coalesce(d->>'visitor',''),'sha256');
   insert into gp.talk_rooms as z(kind,ref,owner,name,fresh,facts,conf) values(d->>'kind',d->>'ref',(d->>'owner')::uuid,left(coalesce(d->>'name',''),60),now(),coalesce(d->'facts','{}'),coalesce(d->'conf','{}'))
    on conflict(kind,ref) do update set owner=excluded.owner,name=excluded.name,facts=excluded.facts,fresh=now(),conf=case when excluded.kind='site' then excluded.conf else z.conf end returning * into r;
   if exists(select 1 from gp.talk_blocks z where z.room=r.id and z.visitor=v and z.until>now()) then return '{"error":"지금은 상담을 할 수 없어요. 전화로 문의해 주세요."}';end if;
   if (select count(*) from gp.talks z where z.room=r.id and z.visitor=v and z.created>now()-interval '1 hour')>=8 or gp.talk_busy('room:'||r.id,300,interval '1 day') then return '{"error":"상담이 많아서 잠깐 멈췄어요. 전화로 문의해 주세요."}';end if;
   insert into gp.talks(room,key,visitor,src) values(r.id,k,v,coalesce(d->'src','{}')) on conflict(key) do nothing;
   return '{"ok":true}';
  end if;
  select * into c from gp.talks z where z.key=k for update;
  if not found then return '{"none":true}';end if;
  select * into r from gp.talk_rooms z where z.id=c.room;
  select z.conf,z.seen into ow,o_seen from gp.talk_owners z where z.member=r.owner;ow:=coalesce(ow,'{}');
  opened:=gp.talk_open(r.conf);i:=coalesce((d->>'after')::bigint,0);
  if op='photo' then return jsonb_build_object('path',(select z.key from gp.talk_photos z where z.id=(d->>'id')::uuid and z.talk=c.id));end if;
  if op='facts' then update gp.talk_rooms z set facts=coalesce(d->'facts',z.facts),name=left(coalesce(d->>'name',z.name),60),fresh=now(),conf=case when z.kind='site' then coalesce(d->'conf','{}') else z.conf end where z.id=r.id;return '{"ok":true}';end if;
  if op='poll' then
   update gp.talks z set seen_guest=now() where z.id=c.id;
   return jsonb_build_object('mode',c.mode,'wait',c.wait_at,'want',c.want is not null,'msgs',gp.talk_new(c.id,i));
  end if;
  if exists(select 1 from gp.talk_blocks z where z.room=c.room and z.visitor=c.visitor and z.until>now()) then return '{"error":"지금은 상담을 할 수 없어요. 전화로 문의해 주세요."}';end if;
  if op='auto' then
   if c.mode in('auto','wait') then perform gp.talk_add(c,'a',d->>'t',coalesce(d->'x','{}'));end if;
   return jsonb_build_object('mode',c.mode,'wait',c.wait_at,'want',c.want is not null,'msgs',gp.talk_new(c.id,i));
  end if;
  if gp.talk_busy('say:'||c.id,25,interval '1 minute') or c.n>=600 then return '{"error":"조금 천천히 보내주세요. 잠시 뒤에 다시 보낼 수 있어요."}';end if;
  if op='bye' then
   if c.mode<>'end' then update gp.talks z set mode='end',wait_at=null where z.id=c.id;perform gp.talk_add(c,'n','손님이 상담을 끝냈어요','{}');end if;
   return jsonb_build_object('mode','end','msgs',gp.talk_new(c.id,i));
  end if;
  -- 사장님이 끝냈거나 반나절 넘게 조용했던 상담에 다시 말을 걸면 자동 안내부터 다시 한다
  if c.mode='end' or c.mode in('staff','wait') and c.updated<now()-interval '12 hours' then update gp.talks z set mode='auto',wait_at=null where z.id=c.id returning * into c;end if;
  if op='say' then
   L:=coalesce(d->'photos','[]');
   if coalesce(d->>'t','')='' and jsonb_array_length(L)=0 then return '{"error":"내용을 적어주세요."}';end if;
   if jsonb_array_length(L)>5 or (select count(*) from gp.talk_photos z where z.talk=c.id)+jsonb_array_length(L)>40 then return '{"error":"사진은 한 번에 5장, 상담 하나에 40장까지 보낼 수 있어요."}';end if;
   p:='[]';for q in select x->>'id' from jsonb_array_elements(L) x loop p:=p||to_jsonb(q);end loop;
   insert into gp.talk_photos(id,talk,key,size) select (x->>'id')::uuid,c.id,x->>'key',(x->>'size')::int from jsonb_array_elements(L) x;
   perform gp.talk_add(c,'u',d->>'t',case when jsonb_array_length(p)>0 then jsonb_build_object('ph',p) else '{}' end);
   ring:=c.mode in('staff','wait') or c.n=0 and ow->>'ring'='all';
  elsif op='call' then
   if c.mode in('auto') then
    update gp.talks z set mode='wait',wait_at=now() where z.id=c.id returning * into c;
    perform gp.talk_add(c,'n','상담을 요청했어요','{}');
   end if;
   ring:=true;
  elsif op='want' then
   if coalesce(d->>'who','')='' or coalesce(d->>'tel','') !~ '^[0-9 +()-]{8,20}$' or d->'consent' is distinct from 'true'::jsonb then return '{"error":"이름과 연락처, 동의를 확인해 주세요."}';end if;
   update gp.talks z set who=left(d->>'who',30),tel=left(d->>'tel',20),want=jsonb_build_object('t',left(coalesce(d->>'t',''),400),'at',now()),unread=z.unread+1 where z.id=c.id returning * into c;
   perform gp.talk_add(c,'n','연락처를 남겼어요. 확인하고 연락드릴게요!','{}');ring:=true;
  end if;
  select * into c from gp.talks z where z.id=c.id;
  -- 상담함을 보고 있거나 방금 알렸으면 다시 울리지 않는다
  if ring and (o_seen>now()-interval '25 seconds' or op in('say','call') and c.rung>now()-interval '60 seconds') then ring:=false;end if;
  if ring then update gp.talks z set rung=now() where z.id=c.id;end if;
  return jsonb_build_object('id',c.id,'mode',c.mode,'wait',c.wait_at,'want',c.want is not null,'open',opened,'facts',case when op='say' and c.mode in('auto','wait') then r.facts end,'old',coalesce(r.fresh,'-infinity')<now()-interval '1 minute','turn',c.n,'msgs',gp.talk_new(c.id,i))
   ||case when ring then jsonb_build_object('ring',jsonb_build_object('id',c.id,'member',r.owner,'kind',r.kind,'name',r.name,'why',case op when 'say' then 'say' else op end)) else '{}' end;
 end if;

 -- ── 사장님. 로그인한 회원이 가진 곳의 상담만
 select m.id into actor from gp.sessions z join gp.members m on z.member=m.id where z.digest=extensions.digest(sid,'sha256') and z.expires>now() and m.active and sid ~ '^[0-9a-f]{64}$';
 if actor is null then return '{"login":true}';end if;
 if op='who_am_i' then return jsonb_build_object('id',actor);end if;
 if op='inbox' then
  insert into gp.talk_owners as z(member,seen) values(actor,now()) on conflict(member) do update set seen=now() returning z.conf into ow;
  return jsonb_build_object('now',now(),'conf',ow,
   'rooms',(select coalesce(jsonb_agg(z order by z->>'kind',z->>'name'),'[]') from (
     select jsonb_build_object('kind','me','handle',a.handle,'name',coalesce(a.doc->>'name',a.handle),'visible',a.visible,'id',b.id,'conf',coalesce(b.conf,'{}'),'job',a.doc->>'job') z from gp.me_sites a left join gp.talk_rooms b on b.kind='me' and b.ref=a.site::text where a.owner=actor or exists(select 1 from gp.me_team t where t.site=a.site and t.member=actor and t.level='editor') and gp.pick_level(a.owner)=2
     union all select jsonb_build_object('kind','site','ref',b.ref,'name',b.name,'id',b.id,'conf',b.conf) from gp.talk_rooms b where b.kind='site' and b.owner=actor) y),
   'talks',(select coalesce(jsonb_agg(jsonb_build_object('id',z.id,'room',z.room,'mode',z.mode,'who',z.who,'tel',z.tel<>'','want',case when z.want is not null then jsonb_build_object('done',z.want->'done','at',z.want->'at') end,'last',z.last,'r',z.last_r,'unread',z.unread,'wait',z.wait_at,'created',z.created,'updated',z.updated)),'[]')
     from (select t.* from gp.talks t where t.n>0 and t.room in(select b.id from gp.talk_rooms b where gp.talk_may(b,actor)) order by t.updated desc limit 200) z));
 elsif op='mine' then -- 설정. 자주 쓰는 답과 알림을 받는 때
  p:=jsonb_strip_nulls(jsonb_build_object('quick',(select jsonb_agg(left(x,300)) from (select x from jsonb_array_elements_text(case when jsonb_typeof(d->'quick')='array' then d->'quick' else '[]' end) x where btrim(x)<>'' limit 20) y),'ring',case when d->>'ring'='all' then 'all' else 'call' end,'plain',case when d->'plain'='true'::jsonb then true end));
  insert into gp.talk_owners as z(member,conf) values(actor,p) on conflict(member) do update set conf=excluded.conf;
  return jsonb_build_object('conf',p);
 elsif op='page' then -- 설정 화면에서 페이지에 적힌 가격을 보여 줄 때
  select a.* into s from gp.me_sites a where a.handle=d->>'handle' and (a.owner=actor or exists(select 1 from gp.me_team t where t.site=a.site and t.member=actor and t.level='editor') and gp.pick_level(a.owner)=2);
  if not found then return '{"error":"페이지를 찾을 수 없어요."}';end if;return jsonb_build_object('doc',s.doc);
 elsif op='conf' then -- ME 페이지의 상담창 설정. 홈페이지는 편집기에서 고친다. 값은 운영 서버가 먼저 정리해서 준다
  select a.* into s from gp.me_sites a where a.handle=d->>'handle' and (a.owner=actor or exists(select 1 from gp.me_team t where t.site=a.site and t.member=actor and t.level='editor') and gp.pick_level(a.owner)=2);
  if not found then return '{"error":"페이지를 먼저 공개해 주세요."}';end if;
  if jsonb_typeof(d->'conf')<>'object' or pg_column_size(d->'conf')>60000 then return '{"error":"내용이 너무 길어요."}';end if;
  insert into gp.talk_rooms as z(kind,ref,owner,name,conf) values('me',s.site::text,s.owner,left(coalesce(s.doc->>'name',s.handle),60),d->'conf') on conflict(kind,ref) do update set conf=excluded.conf,owner=excluded.owner,name=excluded.name,fresh=null returning * into r;
  insert into gp.talk_art(id,room,body) select (z->>'id')::uuid,r.id,z->>'body' from jsonb_array_elements(case when jsonb_typeof(d->'art')='array' then d->'art' else '[]' end) z on conflict do nothing;
  delete from gp.talk_art z where z.room=r.id and z.id::text not in (coalesce(r.conf#>>'{look,photo}',''),coalesce(r.conf#>>'{look,cover}',''));
  return jsonb_build_object('id',r.id,'conf',r.conf);
 end if;
 -- 아래는 상담 한 건을 다룬다
 if coalesce(d->>'id','') !~ '^[0-9a-f-]{36}$' then return '{"error":"상담을 찾을 수 없어요."}';end if;
 select t.* into c from gp.talks t join gp.talk_rooms b on b.id=t.room where t.id=(d->>'id')::uuid and gp.talk_may(b,actor) for update of t;
 if not found then return '{"error":"상담을 찾을 수 없어요."}';end if;
 i:=coalesce((d->>'after')::bigint,0);
 if op='view' then return jsonb_build_object('path',(select z.key from gp.talk_photos z where z.id=(d->>'photo')::uuid and z.talk=c.id));
 elsif op='open' then
  if d->'look'='true'::jsonb and c.unread>0 then update gp.talks z set unread=0 where z.id=c.id;end if;
 elsif op='take' then
  if c.mode<>'staff' then update gp.talks z set mode='staff',wait_at=null where z.id=c.id;perform gp.talk_add(c,'n','상담이 연결됐어요','{}');end if;
 elsif op='reply' then
  if btrim(coalesce(d->>'t',''))='' then return '{"error":"답장을 적어주세요."}';end if;
  if gp.talk_busy('reply:'||c.id,40,interval '1 minute') then return '{"error":"조금 천천히 보내주세요."}';end if;
  if c.mode<>'staff' then update gp.talks z set mode='staff',wait_at=null where z.id=c.id;perform gp.talk_add(c,'n','상담이 연결됐어요','{}');end if;
  perform gp.talk_add(c,'s',d->>'t',case when d->>'ask'='contact' then '{"ask":"contact"}' else '{}' end::jsonb);
 elsif op='auto_on' then
  if c.mode in('staff','wait') then update gp.talks z set mode='auto',wait_at=null where z.id=c.id;perform gp.talk_add(c,'n','지금부터는 자동으로 답해드려요','{}');end if;
 elsif op='end' then
  if c.mode<>'end' then update gp.talks z set mode='end',wait_at=null,unread=0 where z.id=c.id;perform gp.talk_add(c,'n','상담이 끝났어요. 다시 말 걸면 이어져요','{}');end if;
 elsif op='memo' then update gp.talks z set memo=left(coalesce(d->>'t',''),600) where z.id=c.id;
 elsif op='who' then
  if coalesce(d->>'tel','')<>'' and d->>'tel' !~ '^[0-9 +()-]{8,20}$' then return '{"error":"연락처를 확인해 주세요."}';end if;
  update gp.talks z set who=left(coalesce(d->>'who',''),30),tel=left(coalesce(d->>'tel',''),20) where z.id=c.id;
 elsif op='done' then update gp.talks z set want=case when z.want is null then null when d->'on'='true'::jsonb then z.want||'{"done":true}' else z.want-'done' end where z.id=c.id;
 elsif op='block' then
  insert into gp.talk_blocks(room,visitor,until) values(c.room,c.visitor,now()+interval '30 days') on conflict(room,visitor) do update set until=excluded.until;
  update gp.talks z set mode='end',wait_at=null,unread=0 where z.id=c.id;
 elsif op='drop' then delete from gp.talks z where z.id=c.id;return '{"ok":true}';
 else return '{"error":"지원하지 않는 작업이에요."}';end if;
 select * into c from gp.talks z where z.id=c.id;
 return jsonb_build_object('talk',jsonb_build_object('id',c.id,'room',c.room,'mode',c.mode,'who',c.who,'tel',c.tel,'want',c.want,'src',c.src,'memo',c.memo,'wait',c.wait_at,'created',c.created,'updated',c.updated,'seen',c.seen_guest,'unread',c.unread,'blocked',exists(select 1 from gp.talk_blocks z where z.room=c.room and z.visitor=c.visitor and z.until>now())),'msgs',gp.talk_new(c.id,i));
end $function$;
revoke all on function public.gp_talk(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.gp_talk(text,text,jsonb) to service_role;
revoke all on function gp.talk_left(),gp.talk_busy(text,int,interval),gp.talk_add(gp.talks,text,text,jsonb),gp.talk_new(uuid,bigint),gp.talk_open(jsonb),gp.talk_may(gp.talk_rooms,uuid) from public,anon,authenticated,service_role;
commit;

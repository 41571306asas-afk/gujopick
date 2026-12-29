-- 구조픽 ME 총관리자 현황과 아이디 조회, 그리고 회귀 점검에서 나온 DB 쪽 수정.
-- 지금 운영 중인 함수의 원문에서 정해 둔 자리만 바꾼다. 자리가 정확히 하나가 아니면 멈추고 아무것도 바꾸지 않는다.
begin;

-- 1. 페이지를 만든 날. 지금까지는 마지막 수정일만 있었다. 이미 있는 페이지는 남아 있는 저장·방문 기록 중 가장 이른 날로 채운다.
alter table gp.me_sites add column if not exists created timestamptz;
update gp.me_sites s set created=least(s.updated,coalesce((select min(r.saved) from gp.me_revisions r where r.site=s.site),s.updated),coalesce((select min(c.day)::timestamp at time zone 'Asia/Seoul' from gp.me_counts c where c.site=s.site),s.updated)) where created is null;
alter table gp.me_sites alter column created set default now(),alter column created set not null;

-- 2. 회원가입 때 꼭 묻는 '구조픽을 찾은 이유'. 묻기만 하고 저장하지 않고 있었다.
alter table gp.members add column if not exists source text not null default '';
create or replace view gp.profiles as select id,email,name,phone,shop as "shopName",active,case when owner then 'owner'::text else 'customer'::text end as role,created as "createdAt",last_login as "lastLoginAt",nullif(source,'') as "discoverySource" from gp.members;

-- 3. 방문 기록은 30일이 지나면 지워진다(유료 제외). 개인을 알 수 없는 하루 합계만 남겨 총방문자를 셀 수 있게 한다.
create table if not exists gp.me_past(day date not null,site uuid not null,visitors int not null,views int not null,clicks int not null,primary key(day,site));
alter table gp.me_past enable row level security;
revoke all on gp.me_past from public,anon,authenticated,service_role;
create or replace function gp.me_live() returns table(day date,site uuid,visitors int,views int,clicks int) language sql stable set search_path to '' as $$
 select c.day,c.site,count(*) filter(where c.views>0)::int,coalesce(sum(c.views),0)::int,coalesce(sum((select coalesce(sum(value::int),0) from jsonb_each_text(c.clicks))),0)::int
 from gp.me_counts c where c.device<>'로봇' group by 1,2
$$;
create or replace function gp.me_rollup() returns void language sql security definer set search_path to '' as $$
 insert into gp.me_past select * from gp.me_live() l where l.day<(now() at time zone 'Asia/Seoul')::date
 on conflict(day,site) do update set visitors=excluded.visitors,views=excluded.views,clicks=excluded.clicks
$$;
create or replace function gp.me_traffic() returns table(day date,site uuid,visitors int,views int,clicks int) language sql stable set search_path to '' as $$
 select coalesce(l.day,p.day),coalesce(l.site,p.site),coalesce(l.visitors,p.visitors),coalesce(l.views,p.views),coalesce(l.clicks,p.clicks) from gp.me_live() l full join gp.me_past p on p.day=l.day and p.site=l.site
$$;
revoke all on function gp.me_live(),gp.me_rollup(),gp.me_traffic() from public,anon,authenticated,service_role;
select gp.me_rollup();
select cron.schedule('gp-me-expire-counts','17 15 * * *',$$select gp.me_rollup();delete from gp.me_counts where day < (now() at time zone 'Asia/Seoul')::date - 29 and gp.pick_site(site)=0$$);

-- 4. 총관리자만 부르는 조회. 권한은 gp_call이 먼저 확인한다. 손님이 남긴 내용과 연락처는 돌려주지 않고 건수와 금액만 준다.
create or replace function gp.me_admin(op text,p jsonb,boss uuid) returns jsonb language plpgsql security definer set search_path to '' as $function$
declare today date:=(now() at time zone 'Asia/Seoul')::date; h text; k uuid; s gp.me_sites; q text; pg int; mode text; sort text;
begin
 if op='meOverview' then
  return (with t as materialized(select * from gp.me_traffic()),
   made as (select (created at time zone 'Asia/Seoul')::date d,owner,site,visible from gp.me_sites),
   ev as (select e.amount from gp.checkout_events e join gp.checkout_requests r on r.id=e.request_id and r.channel='me'),
   l as (select kind,status,stripe_session is not null paid,coalesce((payload->>'amount')::bigint,0) won from gp.me_letters where created>now()-interval '30 days'),
   lv as (select m.id,gp.pick_level(m.id) level,gp.me_premium_until(m.id) until from gp.members m where m.active)
  select jsonb_build_object('today',today,
   'members',(select count(*) from gp.members where not owner),
   'makers',(select count(distinct owner) from made),'pages',(select count(*) from made),'open',(select count(*) from made where visible),
   'made',jsonb_build_object('today',(select count(*) from made where d=today),'week',(select count(*) from made where d>today-7),'month',(select count(*) from made where d>today-30)),
   'traffic',(select jsonb_object_agg(name,(select jsonb_build_object('visitors',coalesce(sum(visitors),0),'views',coalesce(sum(views),0),'clicks',coalesce(sum(clicks),0)) from t where t.day>since)) from (values('today',today-1),('week',today-7),('month',today-30),('all','2000-01-01'::date)) w(name,since)),
   'since',(select min(day) from t),
   'daily',(select jsonb_agg(jsonb_build_object('day',today-29+i,'visitors',coalesce((select sum(visitors) from t where day=today-29+i),0),'views',coalesce((select sum(views) from t where day=today-29+i),0),'made',(select count(*) from made where d=today-29+i)) order by i) from generate_series(0,29) i),
   'money',jsonb_build_object('count',(select count(*) from ev where amount>0),'gross',(select coalesce(sum(amount),0) from ev where amount>0),'refund',(select -coalesce(sum(amount),0) from ev where amount<0),
    'fee',(select coalesce(sum(platform),0) from gp.checkout_fees where channel='me'),
    'stripe',(select coalesce(sum(won),0) from l where paid and status<>'cancelled')+(select coalesce(sum(amount),0) from gp.me_cycles where event_type='paid'),
    'marked',(select coalesce(sum(won),0) from l where not paid and status in ('active','done') and kind in ('goods','digital','vod','tip')),'markedCount',(select count(*) from l where not paid and status in ('active','done') and kind in ('goods','digital','vod','tip') and won>0),
    'asked',(select coalesce(sum(won),0) from l where status<>'cancelled' and kind in ('goods','digital','vod','tip'))),
   'plans',jsonb_build_object('plus',(select count(*) from lv where level=1),'premium',(select count(*) from lv where level=2),'ending',(select count(*) from lv where level>0 and until<now()+interval '7 days'),'billing',(select count(*) from gp.me_billing where not ended)),
   'inbox',jsonb_build_object('total',(select count(*) from l),'fresh',(select count(*) from l where status='new'),'kinds',(select coalesce(jsonb_object_agg(kind,c),'{}') from (select kind,count(*) c from l group by 1) z)),
   'top',coalesce((select jsonb_agg(z) from (select x.handle,x.doc->>'name' as name,sum(t.visitors) visitors,sum(t.views) views,sum(t.clicks) clicks from t join gp.me_sites x using(site) where t.day>today-30 group by x.site,1,2 having sum(t.visitors)>0 order by 3 desc,4 desc limit 10) z),'[]')));
 end if;
 if op='mePages' then
  q:=lower(regexp_replace(normalize(trim(coalesce(p->>'q','')),NFC),'^(https?://)?((www[.])?(gujo[.]me|gujopick[.]com)/)?@?',''));mode:=coalesce(p->>'show','all');sort:=coalesce(p->>'sort','new');pg:=greatest(0,least(100000,coalesce((p->>'page')::int,0)));
  if length(q)>60 or mode not in ('all','open','hidden','paid','quiet') or sort not in ('new','visits','edited') then return '{"error":"검색 조건을 확인해 주세요."}';end if;
  return (with t as materialized(select site,sum(visitors) filter(where day>today-30) as recent,sum(visitors) as total from gp.me_traffic() group by 1),
   a as materialized(select x.site,x.handle,left(x.doc->>'name',40) as name,x.visible,x.created,x.updated,m.name as owner,m.email,m.active,gp.pick_level(x.owner) as level,coalesce(t.recent,0) as recent,coalesce(t.total,0) as total from gp.me_sites x join gp.members m on m.id=x.owner left join t using(site)),
   f as (select * from a where (q='' or position(q in lower(concat_ws(' ',handle,name,owner,email)))>0) and case mode when 'open' then visible when 'hidden' then not visible when 'paid' then level>0 when 'quiet' then visible and recent=0 else true end)
   select jsonb_build_object('total',(select count(*) from f),'page',pg,'rows',coalesce((select jsonb_agg(to_jsonb(z)-'site') from (select * from f order by (handle=q) desc,case sort when 'visits' then recent end desc nulls last,case sort when 'edited' then updated end desc nulls last,created desc limit 20 offset pg*20) z),'[]')));
 end if;
 if op='mePage' then
  h:=lower(regexp_replace(normalize(trim(coalesce(p->>'handle','')),NFC),'^(https?://)?((www[.])?(gujo[.]me|gujopick[.]com)/)?@?',''));h:=regexp_replace(h,'[/?#].*$','');
  select * into s from gp.me_sites where handle=h;
  if not found then return jsonb_build_object('missing',true,'handle',left(h,40));end if;
  insert into gp.events(actor,action,ref) values(boss,'mePage',h);
  k:=s.site;
  return (with t as materialized(select * from gp.me_traffic() where site=k),
   c as materialized(select * from gp.me_counts where site=k and day>today-30 and device<>'로봇'),
   l as materialized(select kind,status,stripe_session is not null paid,coalesce((payload->>'amount')::bigint,0) won,created from gp.me_letters where site=k and created>now()-interval '30 days')
  select jsonb_build_object('handle',s.handle,'name',s.doc->>'name','job',s.doc->>'job','visible',s.visible,'created',s.created,'updated',s.updated,'rev',s.rev,'size',octet_length(s.doc::text),
   'blocks',(select count(*) from jsonb_array_elements(s.doc->'blocks')),'hiddenBlocks',(select count(*) from jsonb_array_elements(s.doc->'blocks') b where b->>'hidden'='true'),
   'kinds',coalesce((select jsonb_agg(z order by z.n desc) from (select b->>'kind' as kind,count(*) n from jsonb_array_elements(s.doc->'blocks') b group by 1) z),'[]'),
   'index',s.doc#>>'{config,index}'='true','act',s.doc#>>'{style,look,act}',
   'owner',(select jsonb_build_object('id',m.id,'name',m.name,'email',m.email,'phone',m.phone,'shop',m.shop,'active',m.active,'joined',m.created,'seen',m.last_login,'source',m.source,'boss',m.owner,'kakao',exists(select 1 from gp.kakao_links kl where kl.member=m.id)) from gp.members m where m.id=s.owner),
   'level',gp.pick_level(s.owner),'until',gp.me_premium_until(s.owner),
   'others',coalesce((select jsonb_agg(jsonb_build_object('handle',o.handle,'visible',o.visible) order by o.updated desc) from gp.me_sites o where o.owner=s.owner and o.site<>k),'[]'),
   'team',(select count(*) from gp.me_team where site=k),
   'traffic',(select jsonb_object_agg(name,(select jsonb_build_object('visitors',coalesce(sum(visitors),0),'views',coalesce(sum(views),0),'clicks',coalesce(sum(clicks),0)) from t where t.day>w.since)) from (values('today',today-1),('week',today-7),('month',today-30),('all','2000-01-01'::date)) w(name,since)),
   'since',(select min(day) from t),'last',(select max(last_hit) from gp.me_counts where site=k and device<>'로봇'),
   'daily',(select jsonb_agg(jsonb_build_object('day',today-29+i,'visitors',coalesce((select visitors from t where day=today-29+i),0),'views',coalesce((select views from t where day=today-29+i),0)) order by i) from generate_series(0,29) i),
   'links',coalesce((select jsonb_agg(z) from (select key as name,sum(value::int) n from c cross join lateral jsonb_each_text(c.clicks) group by 1 order by 2 desc limit 8) z),'[]'),
   'channels',coalesce((select jsonb_agg(z) from (select channel as name,count(*) filter(where views>0) n from c group by 1 having count(*) filter(where views>0)>0 order by 2 desc) z),'[]'),
   'inbox',jsonb_build_object('total',(select count(*) from l),'fresh',(select count(*) from l where status='new'),'last',(select max(created) from l),'kinds',(select coalesce(jsonb_object_agg(kind,n),'{}') from (select kind,count(*) n from l group by 1) z)),
   'money',jsonb_build_object('count',(select count(*) from gp.checkout_events e join gp.checkout_requests r on r.id=e.request_id where r.channel='me' and e.amount>0 and (r.cart_source=s.handle or exists(select 1 from gp.me_letters ml where ml.id::text=r.source and ml.site=k))),
    'net',(select coalesce(sum(e.amount),0) from gp.checkout_events e join gp.checkout_requests r on r.id=e.request_id where r.channel='me' and (r.cart_source=s.handle or exists(select 1 from gp.me_letters ml where ml.id::text=r.source and ml.site=k))),
    'stripe',(select coalesce(sum(won),0) from l where paid and status<>'cancelled')+(select coalesce(sum(amount),0) from gp.me_cycles where site=k and event_type='paid'),
    'marked',(select coalesce(sum(won),0) from l where not paid and status in ('active','done') and kind in ('goods','digital','vod','tip')),
    'asked',(select coalesce(sum(won),0) from l where status<>'cancelled' and kind in ('goods','digital','vod','tip'))),
   'tools',coalesce((select jsonb_build_object('domain',x.domain,'linked',x.linked,'instagram',x.ig_id is not null,'sheet',x.sheet_hash is not null,'alert',x.alert_cipher is not null,'stripe',x.stripe_cipher is not null) from gp.me_tools x where x.site=k),'{}'),
   'cart',exists(select 1 from gp.freight f where f.seller=s.owner and f.channel='me' and f.source=s.handle)));
 end if;
 return '{"error":"잘못된 요청이에요."}';
end $function$;
revoke all on function gp.me_admin(text,jsonb,uuid) from public,anon,authenticated,service_role;

-- 5. 이미 있는 함수에서 정해 둔 자리만 바꾼다.
do $patch$
declare fn text; body text; r record;
begin
 for r in select * from (values
  -- 총관리자 조회 연결
  ('public.gp_call',$a$ if op='meReferralReport' then$a$,$b$ if op in ('meOverview','mePages','mePage') then
  if not admin then return '{"error":"총관리자만 볼 수 있어요."}';end if;
  return gp.me_admin(op,p,actor);
 end if;
 if op='meReferralReport' then$b$),
  -- 가입 경로 저장
  ('public.gp_call',$a$insert into gp.members(email,pw,name,phone,shop,owner) values(mail,$a$,$b$insert into gp.members(source,email,pw,name,phone,shop,owner) values(left(coalesce(p->>'discoverySource',''),20),mail,$b$),
  -- 무료에서도 기본 스티커(포인트)는 보이게
  ('public.gp_me',$a$where z->>'glyph' in ('💛','💜','⚡','🌼')),'[]'))$a$,$b$where z->>'glyph' in ('💛','💜','⚡','🌼') or z->>'kit'='point'),'[]'))$b$),
  -- 편집기를 열면 아직 안 본 접수가 몇 건인지 알려 준다
  ('public.gp_me',$a$'visible',rowdata.visible,'rev',coalesce(rowdata.rev,0));$a$,$b$'visible',rowdata.visible,'rev',coalesce(rowdata.rev,0),'fresh',case when rights='owner' then (select count(*) from gp.me_letters where site=sid2 and status='new' and created>now()-interval '30 days') end);$b$),
  -- 링크 모음, SNS 모음처럼 한 블록에 링크가 여럿이면 어느 것을 눌렀는지까지 센다
  ('public.gp_me_metrics',$a$ else select b->>'label' into lbl from jsonb_array_elements(content->'blocks') b where b->>'id'=link$a$,$b$ elsif link ~ '^b[0-9a-f]{12}[.][0-9]{1,2}$' then
 select left(coalesce(nullif(trim(b#>>array['data','items',split_part(link,'.',2),'label']),''),nullif(b#>>array['data','items',split_part(link,'.',2),'network'],''),nullif(split_part(b#>>array['data','items',split_part(link,'.',2),'alt'],E'\u2028',1),''),b->>'label'),100) into lbl from jsonb_array_elements(content->'blocks') b where b->>'id'=split_part(link,'.',1) and b->>'hidden'='false';
 else select b->>'label' into lbl from jsonb_array_elements(content->'blocks') b where b->>'id'=link$b$)
 ) v(name,old,fresh) loop
  body:=pg_get_functiondef(r.name::regproc);
  if position(r.fresh in body)>0 then continue;end if;
  if (length(body)-length(replace(body,r.old,'')))/length(r.old)<>1 then raise exception '% 의 바꿀 자리를 찾지 못했습니다',r.name;end if;
  execute replace(body,r.old,r.fresh);
 end loop;
end $patch$;
commit;

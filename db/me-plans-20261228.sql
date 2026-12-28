-- 구조픽 ME 요금제(FREE·PLUS·PREMIUM)와 판매 수수료 스위치.
-- 둘 다 꺼진 채로 들어간다. 꺼져 있는 동안은 지금과 똑같이 전부 0원이고, 관리자가 켜는 순간 한도·요금 화면·수수료 계산이 함께 바뀐다.
-- 먼저 db/me-premium-20261228.sql 이 적용돼 있어야 한다. 다시 실행해도 된다.
begin;
create table if not exists gp.me_rates(
 name text primary key check(name in ('plan','fee')),
 live boolean not null default false,
 changed timestamptz not null default now(),
 changed_by uuid references gp.members(id) on delete set null
);
insert into gp.me_rates(name) values('plan'),('fee') on conflict do nothing;
alter table gp.me_premium add column if not exists plan text not null default 'premium' check(plan in ('plus','premium'));
alter table gp.me_billing add column if not exists plan text not null default 'premium' check(plan in ('plus','premium'));
-- 이달에 예약한 메일 수
create table if not exists gp.me_mails(owner uuid not null references gp.members(id) on delete cascade,month date not null,n int not null default 0 check(n>=0),primary key(owner,month));
-- 하루치 합계. 방문자를 구분하는 값은 담지 않아 30일이 지나도 남길 수 있다
create table if not exists gp.me_daily(site uuid not null references gp.me_sites(site) on delete cascade,day date not null,visitors int not null,views int not null,clicks int not null,clicked int not null,parts jsonb not null,primary key(site,day));
alter table gp.me_rates enable row level security;alter table gp.me_mails enable row level security;alter table gp.me_daily enable row level security;
revoke all on gp.me_rates,gp.me_mails,gp.me_daily from public,anon,authenticated;
-- 수수료를 매긴 거래인지. 꺼져 있을 때 받은 돈은 나중에 켜도 매기지 않고, 환불도 처음 받은 때의 기준을 따른다
alter table gp.checkout_fees add column if not exists charged boolean not null default true;

create or replace function gp.me_live(k text) returns boolean language sql stable set search_path to '' as $$select coalesce((select r.live from gp.me_rates r where r.name=k),false)$$;
-- 요금표는 여기 한 곳. null은 무제한
create or replace function gp.me_plans() returns jsonb language sql immutable set search_path to '' as $$
 select '[{"id":"free","name":"FREE","won":0,"pages":2,"mails":100,"days":30,"act":false},
 {"id":"plus","name":"PLUS","won":3900,"pages":3,"mails":300,"days":null,"act":false},
 {"id":"premium","name":"PREMIUM","won":16900,"pages":8,"mails":null,"days":null,"act":true}]'::jsonb
$$;
-- 누적 거래액 구간과 수수료율(만분율). 실제 계산은 gp.checkout_fee, 값이 같은지는 tests/me-plans.sql이 본다
create or replace function gp.me_fees() returns jsonb language sql immutable set search_path to '' as $$
 select '[{"upto":10000000,"bps":350},{"upto":100000000,"bps":300},{"upto":1000000000,"bps":200},{"upto":3000000000,"bps":150},{"upto":null,"bps":100}]'::jsonb
$$;
create or replace function gp.me_plan(who uuid) returns jsonb language sql stable set search_path to '' as $$
 select case when gp.me_live('plan') then (select p from jsonb_array_elements(gp.me_plans()) p where p->>'id'=coalesce(
  (select q.plan from (select x.plan from gp.me_premium x where x.owner=who and x.until>now() union all select b.plan from gp.me_billing b where b.owner=who and not b.ended and b.until_at>extract(epoch from now())) q order by q.plan='premium' desc limit 1),'free'))
 else '{"id":"open","name":"지금은 0원","won":0,"pages":20,"mails":null,"days":30,"act":true}'::jsonb end
$$;
-- 메일 예약 수를 더하거나(취소하면 뺀다) 한도를 넘으면 안내를 돌려준다
create or replace function gp.me_mail_use(target uuid,cnt int) returns jsonb language plpgsql volatile set search_path to '' as $$
declare who uuid;p jsonb;used int;m date:=date_trunc('month',now() at time zone 'Asia/Seoul')::date;
begin
 select owner into who from gp.me_sites where site=target;
 insert into gp.me_mails(owner,month) values(who,m) on conflict do nothing;
 select n into used from gp.me_mails where owner=who and month=m for update;
 p:=gp.me_plan(who);
 if cnt>0 and p->>'mails' is not null and used+cnt>(p->>'mails')::int then
  return jsonb_build_object('error',(p->>'name')||' 요금제는 이메일을 한 달에 '||(p->>'mails')||'건까지 보낼 수 있어요. 이번 달에 '||greatest(0,(p->>'mails')::int-used)||'건 남았어요.','limit','mails');
 end if;
 update gp.me_mails set n=greatest(0,n+cnt) where owner=who and month=m;
 return null;
end$$;

-- 방문 기록에서 하루치 합계를 만든다
create or replace function gp.me_day(a date,b date,only_sites uuid[]) returns setof gp.me_daily language sql stable set search_path to '' as $$
 with r as materialized (select c.site,c.day,c.views,c.clicks,c.channel,c.city,c.device,c.campaign,c.country,case when c.clicks='{}'::jsonb then 0 else (select coalesce(sum(value::int),0)::int from jsonb_each_text(c.clicks)) end taps from gp.me_counts c where c.day between a and b and (only_sites is null or c.site=any(only_sites))),
 -- 한 번 훑어서 항목별로 묶는다
 g as (select site,day,case when grouping(channel)=0 then 'channels' when grouping(city)=0 then 'cities' when grouping(device)=0 then 'devices' when grouping(campaign)=0 then 'campaigns' else 'countries' end part,coalesce(channel,city,device,campaign,country) nm,sum(views) n,sum(taps) c
   from r group by grouping sets((site,day,channel),(site,day,city),(site,day,device),(site,day,campaign),(site,day,country))),
 l as (select r.site,r.day,e.k nm,sum(e.v::int) n from r cross join lateral jsonb_each_text(r.clicks) e(k,v) where r.taps>0 group by 1,2,3),
 q as (select site,day,part,jsonb_object_agg(nm,jsonb_build_array(n,case when part in ('campaigns','countries') then 0 else c end)) v from g where nm<>'' group by 1,2,3
   union all select site,day,'links',jsonb_object_agg(nm,n) from l group by 1,2),
 t as (select site,day,(count(*) filter(where views>0))::int visitors,sum(views)::int views,sum(taps)::int taps,(count(*) filter(where clicks<>'{}'::jsonb))::int clicked from r group by 1,2)
 select t.site,t.day,t.visitors,t.views,t.taps,t.clicked,coalesce((select jsonb_object_agg(q.part,q.v) from q where q.site=t.site and q.day=t.day),'{}') from t
$$;
-- 매일 자정이 지나면 어제까지를 옮겨 둔다. 원래 기록은 지금처럼 30일 뒤에 지워진다
create or replace function gp.me_roll() returns int language plpgsql set search_path to '' as $$
declare k int;today date:=(now() at time zone 'Asia/Seoul')::date;
begin insert into gp.me_daily select * from gp.me_day(today-29,today-1,null) on conflict do nothing;get diagnostics k=row_count;return k;end$$;
-- 30일보다 긴 통계. 하루 합계를 더하므로 방문자는 날마다 센 수의 합이다
create or replace function gp.me_long(actor uuid,h text,v int) returns jsonb language plpgsql stable set search_path to '' as $$
declare picks uuid[];boss uuid;p jsonb;today date:=(now() at time zone 'Asia/Seoul')::date;since date;step text;
begin
 select array_agg(a.site),(array_agg(a.owner))[1] into picks,boss from gp.me_sites a left join gp.me_team t on t.site=a.site and t.member=actor where (a.owner=actor or t.member=actor) and (a.handle=h or h='' and a.owner=actor);
 picks:=coalesce(picks,'{}'); -- 권한이 없으면 아무것도 고르지 않는다. null을 넘기면 me_day가 전체를 센다
 p:=gp.me_plan(coalesce(boss,actor));
 if p->>'days' is not null and v>(p->>'days')::int then return jsonb_build_object('error','지금은 최근 '||(p->>'days')||'일까지 볼 수 있어요.','limit','days');end if;
 select greatest(today-least(v,3650)+1,coalesce(min(x.day),today-29)) into since from (select day from gp.me_daily where site=any(picks) union all select day from gp.me_counts where site=any(picks)) x;
 since:=least(since,today-29);
 step:=case when today-since>400 then 'month' when today-since>92 then 'week' else 'day' end;
 return (with a as materialized (select * from gp.me_daily where site=any(picks) and day between since and today
   union all select n.* from gp.me_day(greatest(since,today-29),today,picks) n where not exists(select 1 from gp.me_daily o where o.site=n.site and o.day=n.day)),
  e as materialized (select g.key part,i.key nm,i.value val from a cross join lateral jsonb_each(a.parts) g cross join lateral jsonb_each(g.value) i),
  s as (select part,nm,sum(case when jsonb_typeof(val)='array' then (val->>0)::bigint else (val#>>'{}')::bigint end) n,sum(case when jsonb_typeof(val)='array' then (val->>1)::bigint else 0 end) c from e group by 1,2),
  z as (select *,row_number() over(partition by part order by n desc,nm) rk from s)
  select jsonb_build_object('long',step,'visitors',coalesce((select sum(visitors) from a),0),'returning',null,'views',coalesce((select sum(views) from a),0),'clicks',coalesce((select sum(clicks) from a),0),'clicked',coalesce((select sum(clicked) from a),0),
   'daily',(select jsonb_agg(jsonb_build_object('date',to_char(b.d,case when step='month' then 'YYYY-MM' else 'YYYY-MM-DD' end),'visitors',coalesce(m.visitors,0),'views',coalesce(m.views,0),'taps',coalesce(m.clicks,0)) order by b.d) from generate_series(date_trunc(step,since::timestamp),date_trunc(step,today::timestamp),('1 '||step)::interval) b(d) left join (select date_trunc(step,day::timestamp) d,sum(visitors) visitors,sum(views) views,sum(clicks) clicks from a group by 1) m on m.d=b.d),
   'links',coalesce((select jsonb_agg(jsonb_build_object('name',nm,'n',n) order by rk) from z where part='links'),'[]'),
   'channels',coalesce((select jsonb_agg(jsonb_build_object('name',nm,'n',n,'taps',c,'repeats',0) order by rk) from z where part='channels'),'[]'),
   'campaigns',coalesce((select jsonb_agg(jsonb_build_object('name',nm,'n',n) order by rk) from z where part='campaigns' and rk<=30),'[]'),
   'countries',coalesce((select jsonb_agg(jsonb_build_object('name',nm,'n',n) order by rk) from z where part='countries' and rk<=50),'[]'),
   'cities',coalesce((select jsonb_agg(jsonb_build_object('name',nm,'n',n,'clicks',c) order by rk) from z where part='cities' and rk<=50),'[]'),
   'devices',coalesce((select jsonb_agg(jsonb_build_object('name',nm,'n',n,'clicks',c) order by rk) from z where part='devices' and rk<=50),'[]')));
end$$;

-- 이용권, 요금제, 스위치
create or replace function public.gp_me_premium(op text,sid text,h text,d jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare who uuid; boss boolean; ends timestamptz; target uuid; n int; p jsonb; kind text; old gp.me_premium;
begin
 -- 누구나: 지금 켜져 있는 요금 정보만. 꺼져 있으면 숫자를 내보내지 않는다
 if op='rates' then
  return jsonb_build_object('plan',gp.me_live('plan'),'fee',gp.me_live('fee'))
   ||case when gp.me_live('plan') then jsonb_build_object('plans',gp.me_plans()) else '{}'::jsonb end
   ||case when gp.me_live('fee') then jsonb_build_object('fees',gp.me_fees()) else '{}'::jsonb end;
 end if;
 -- 손님이 페이지를 열 때: 페이지 주인의 요금제만 본다
 if op='page' then
  select s.owner into who from gp.me_sites s join gp.members m on m.id=s.owner and m.active where s.handle=h;
  return jsonb_build_object('on',who is not null and (gp.me_plan(who)->>'act')::boolean);
 end if;
 select m.id,m.owner into who,boss from gp.sessions s join gp.members m on m.id=s.member where s.digest=extensions.digest(sid,'sha256') and s.expires>now() and m.active and sid ~ '^[0-9a-f]{64}$';
 if who is null then return '{"login":true}';end if;
 if op='mine' then
  -- 팀원이 열었으면 페이지 주인의 요금제를 따른다
  if h<>'' then select s.owner into target from gp.me_sites s left join gp.me_team t on t.site=s.site and t.member=who where s.handle=h and (s.owner=who or t.member is not null);end if;
  target:=coalesce(target,who);p:=gp.me_plan(target);ends:=gp.me_premium_until(target);
  return jsonb_build_object('on',(p->>'act')::boolean,'until',case when ends>now() then ends end,'live',gp.me_live('plan'),'plan',p,
   'used',jsonb_build_object('pages',(select count(*) from gp.me_sites where owner=target),'mails',coalesce((select x.n from gp.me_mails x where x.owner=target and x.month=date_trunc('month',now() at time zone 'Asia/Seoul')::date),0)));
 end if;
 if not coalesce(boss,false) then return '{"error":"총관리자만 볼 수 있어요."}';end if;
 if op='state' then
  return jsonb_build_object('rates',(select jsonb_object_agg(r.name,jsonb_build_object('live',r.live,'changed',r.changed)) from gp.me_rates r),'plans',gp.me_plans(),'fees',gp.me_fees(),
   'members',(select count(distinct owner) from gp.me_sites),
   'paid',(select count(*) from gp.me_premium where until>now()),
   -- 지금 요금제를 켜면 영향을 받는 회원. 이용권을 받은 회원은 받은 한도로 센다
   'over',(select count(*) from (select s.owner,count(*) c from gp.me_sites s group by 1) q where q.c>(select (x->>'pages')::int from jsonb_array_elements(gp.me_plans()) x where x->>'id'=coalesce((select m.plan from gp.me_premium m where m.owner=q.owner and m.until>now()),'free'))),
   'acts',(select count(distinct s.owner) from gp.me_sites s where s.doc#>>'{style,look,act}' is not null and not exists(select 1 from gp.me_premium m where m.owner=s.owner and m.until>now() and m.plan='premium')),
   'sold',(select coalesce(sum(f.delta),0) from gp.checkout_fees f),'taken',(select coalesce(sum(f.platform),0) from gp.checkout_fees f));
 elsif op='switch' then
  kind:=d->>'name';
  if kind is null or kind not in ('plan','fee') or jsonb_typeof(d->'live') is distinct from 'boolean' then return '{"error":"스위치를 다시 골라 주세요."}';end if;
  update gp.me_rates set live=(d->>'live')::boolean,changed=now(),changed_by=who where name=kind and live is distinct from (d->>'live')::boolean;
  if found then insert into gp.events(actor,action,ref) values(who,'me-rate',kind||':'||(d->>'live'));end if;
  return jsonb_build_object('ok',true,'live',gp.me_live(kind));
 elsif op='list' then
  return jsonb_build_object('rows',coalesce((select jsonb_agg(q) from (select m.id,m.name,m.email,p.until,p.plan,p.note,(select string_agg('@'||s.handle,' ' order by s.updated desc) from gp.me_sites s where s.owner=m.id) handles from gp.me_premium p join gp.members m on m.id=p.owner order by p.until desc limit 200) q),'[]'));
 elsif op='find' then
  if length(coalesce(d->>'q',''))<2 then return '{"rows":[]}';end if;
  return jsonb_build_object('rows',coalesce((select jsonb_agg(q) from (select m.id,m.name,m.email,gp.me_premium_until(m.id) until,(select x.plan from gp.me_premium x where x.owner=m.id) plan,(select string_agg('@'||s.handle,' ' order by s.updated desc) from gp.me_sites s where s.owner=m.id) handles from gp.members m where m.active and (position(lower(d->>'q') in lower(concat_ws(' ',m.name,m.email,m.shop)))>0 or exists(select 1 from gp.me_sites s where s.owner=m.id and s.handle=lower(ltrim(d->>'q','@')))) order by m.created desc limit 10) q),'[]'));
 elsif op='give' then
  n:=(d->>'months')::int;kind:=coalesce(d->>'plan','premium');
  if n is null or n not between 0 and 24 then return '{"error":"0~24개월 사이로 골라 주세요."}';end if;
  if kind not in ('plus','premium') then return '{"error":"요금제를 다시 골라 주세요."}';end if;
  target:=(d->>'member')::uuid;
  if not exists(select 1 from gp.members where id=target and active) then return '{"error":"회원을 다시 골라 주세요."}';end if;
  select * into old from gp.me_premium where owner=target for update;
  -- 같은 요금제는 남은 기간 뒤에 이어 붙이고, 다른 요금제로 바꾸면 오늘부터 다시 센다. 0개월은 바로 끄기
  ends:=case when n=0 then now() else (case when old.plan=kind then greatest(old.until,now()) else now() end)+make_interval(months=>n) end;
  insert into gp.me_premium(owner,until,note,given_by,plan) values(target,ends,left(coalesce(d->>'note',''),80),who,kind)
  on conflict(owner) do update set until=excluded.until,plan=excluded.plan,note=excluded.note,given_by=excluded.given_by,updated=now();
  return jsonb_build_object('ok',true,'until',ends,'plan',kind);
 end if;
 return '{"error":"잘못된 요청이에요."}';
end$$;

-- 결제가 들어오거나 환불될 때 수수료를 적는다. 스위치가 꺼져 있으면 0원으로 적고, 누적 거래액은 계속 센다
create or replace function gp.checkout_post_event() returns trigger language plpgsql security definer set search_path to '' as $$
declare o gp.checkout_requests;before_sum bigint;opening bigint;net bigint;charge bigint;take boolean;
begin
 select * into strict o from gp.checkout_requests where id=new.request_id for update;
 if o.channel not in ('me','shop') or o.seller is null or o.state<>'requested' then raise exception 'invalid source';end if;
 perform pg_advisory_xact_lock(hashtextextended(o.seller::text||'/'||o.channel,9));
 select coalesce(sum(delta),0) into before_sum from gp.checkout_fees where seller=o.seller and channel=o.channel;
 select coalesce(sum(delta),0),min(base),bool_or(charged) into net,opening,take from gp.checkout_fees where request_id=o.id;
 if new.amount>0 then
  if opening is not null or new.amount<>o.amount then raise exception 'duplicate or invalid capture';end if;
  opening:=before_sum;take:=gp.me_live('fee');
 elsif net+new.amount<0 then raise exception 'refund exceeds capture';end if;
 charge:=case when take then gp.checkout_fee(opening,net+new.amount)-gp.checkout_fee(opening,net) else 0 end;
 insert into gp.checkout_fees(event_id,seller,channel,request_id,base,delta,platform,charged)
 values(new.id,o.seller,o.channel,o.id,opening,new.amount,charge,take);
 return new;
end $$;

-- 큰 함수는 운영에 있는 그대로를 읽어 필요한 줄만 바꾼다. 바꿀 자리가 정확히 한 곳이 아니면 전부 취소된다
do $patch$
declare f text;x record;
begin
 for x in select * from (values
  ('public.gp_me(text,text,text,jsonb,bigint)',
   $a$if (select count(*) from gp.me_sites where owner=actor)>=20 then return '{"error":"사이트는 계정당 20개까지 만들 수 있어요."}';end if;$a$,
   $b$if (select count(*) from gp.me_sites where owner=actor)>=(gp.me_plan(actor)->>'pages')::int then return jsonb_build_object('error','페이지를 '||(gp.me_plan(actor)->>'pages')||'개까지 만들 수 있어요. 지금 있는 페이지는 그대로 유지돼요.','limit','pages');end if;$b$),
  ('public.gp_me_metrics(text,text,text,jsonb,bigint)',
   $a$if actor is null then return '{"login":true}';end if;
 first_day:=$a$,
   $b$if actor is null then return '{"login":true}';end if;
 if v>30 then return gp.me_long(actor,h,least(v,3650)::int);end if;
 first_day:=$b$),
  ('public.gp_me_tools(text,text,text,jsonb,bigint)',
   $a$if (select count(*) from gp.me_ig_events where site=x.site and created>now()-interval '1 day')>=100 then$a$,
   $b$if not gp.me_live('plan') and (select count(*) from gp.me_ig_events where site=x.site and created>now()-interval '1 day')>=100 then$b$),
  ('public.gp_me_tools(text,text,text,jsonb,bigint)',
   $a$if not found or exists(select 1 from gp.me_letters where site=x.site and notify_result is not null and created>now()-interval '1 minute') or (select count(*) from gp.me_letters where site=x.site and notify_result is not null and created>now()-interval '24 hours')>=30 then$a$,
   $b$if not found or (case when gp.me_live('plan') then (select count(*) from gp.me_letters where site=x.site and notify_result is not null and created>now()-interval '1 minute')>=20 else exists(select 1 from gp.me_letters where site=x.site and notify_result is not null and created>now()-interval '1 minute') or (select count(*) from gp.me_letters where site=x.site and notify_result is not null and created>now()-interval '24 hours')>=30 end) then$b$),
  ('public.gp_me_tools(text,text,text,jsonb,bigint)',
   $a$if chosen is null or (select count(*) from gp.me_dispatch where site=k and due>now()-interval '24 hours')>=10 then return '{"error":"구독자 또는 예약 한도를 확인하세요."}';end if;$a$,
   $b$if chosen is null or (not gp.me_live('plan') and (select count(*) from gp.me_dispatch where site=k and due>now()-interval '24 hours')>=10) then return '{"error":"구독자 또는 예약 한도를 확인하세요."}';end if;
 hit:=gp.me_mail_use(k,cardinality(chosen));if hit is not null then return hit;end if;$b$),
  ('public.gp_me_tools(text,text,text,jsonb,bigint)',
   $a$delete from gp.me_dispatch where site=k and id=(d->>'id')::uuid and claimed is null;
 if not found then return '{"error":"이미 처리되었어요."}';end if;$a$,
   $b$delete from gp.me_dispatch where site=k and id=(d->>'id')::uuid and claimed is null returning ids into chosen;
 if not found then return '{"error":"이미 처리되었어요."}';end if;
 perform gp.me_mail_use(k,-cardinality(chosen));$b$)
 ) t(fn,a,b) loop
  f:=pg_get_functiondef(x.fn::regprocedure);
  if position(x.b in f)>0 then continue;end if; -- 이미 바꿨다
  if (length(f)-length(replace(f,x.a,'')))<>length(x.a) then raise exception '% 에서 바꿀 자리를 찾지 못했습니다: %',x.fn,left(x.a,70);end if;
  execute replace(f,x.a,x.b);
 end loop;
end$patch$;

revoke all on function gp.me_live(text),gp.me_plans(),gp.me_fees(),gp.me_plan(uuid),gp.me_mail_use(uuid,int),gp.me_day(date,date,uuid[]),gp.me_roll(),gp.me_long(uuid,text,int),gp.checkout_post_event() from public,anon,authenticated;
revoke all on function public.gp_me_premium(text,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.gp_me_premium(text,text,text,jsonb) to service_role;
-- 한국 시간 00:07. 지난 기록을 지우는 일(00:17)보다 먼저 돈다
select cron.schedule('gp-me-daily','7 15 * * *','select gp.me_roll()');
commit;

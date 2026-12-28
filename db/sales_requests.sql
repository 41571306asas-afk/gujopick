-- 영업 화면에 ‘제작 신청’ 단계를 더한다. 자료는 바꾸지 않고 조회 함수만 고친다.
-- db/sales.sql 다음에 적용한다. 화면(main)보다 먼저 적용해도 지금 화면이 그대로 동작한다. 되돌리기는 db/sales_requests_rollback.sql
begin;
-- 다른 작업에서 이 함수들을 먼저 고쳤으면 덮어쓰지 않고 멈춘다.
do $$ begin
 if (select md5(prosrc) from pg_proc where oid='public.gp_sales(text,jsonb,text,text)'::regprocedure)<>'1f3c7fc616ef6b0af1f9f6d5f7fa0966'
 or (select md5(prosrc) from pg_proc where oid='gp.sales_summary(text)'::regprocedure)<>'b12a83a0e1580c5734a416315b49082d'
 or (select md5(prosrc) from pg_proc where oid='gp.sales_customers(text)'::regprocedure)<>'91b5a6221675906142ca881d5704bb96'
 or (select md5(prosrc) from pg_proc where oid='gp.sales_sources(text,date,date)'::regprocedure)<>'4b6932ede929a7994635a730a4268e7c' then raise exception '영업 함수가 바뀌었습니다. 합친 뒤 적용하세요.';end if;
end $$;
create index if not exists sales_click_used on gp.sales_click(used) where used is not null;
-- 회원이 낸 상담·제작 신청서, 또는 내 프로젝트에서 만든 서비스 신청. 관리자가 삭제하거나 종료한 신청은 뺀다.
create function gp.sales_applied(u uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from gp.requests q where (q.member=u or q.member is null and q.receipt in (select c.request from gp.sales_click c where c.used=u)) and q.removed is null and q.status<>'closed')
  or exists(select 1 from public.gp_studio_live_rows r where r.category='orders' and r.body->>'uid'=u::text and r.body->>'kind'='service' and r.body->>'status'<>'취소됨') $$;
-- 직원 링크로 들어와 가입하지 않고 신청서만 낸 고객. s가 비면 전체 직원.
create function gp.sales_guests(s text,a timestamptz,b timestamptz) returns table(staff text,source text,host text,shop text,name text,phone text,at timestamptz,services jsonb,status text)
language sql stable security definer set search_path='' as $$
 select c.staff,c.source,c.host,coalesce(q.info->>'shop',''),coalesce(q.info->>'name',''),coalesce(q.info->>'phone',''),q.created,q.info->'services',q.status
 from gp.sales_click c join gp.requests q on q.receipt=c.request
 where (s is null or c.staff=s) and c.used is null and q.member is null and q.removed is null and q.status<>'closed' and c.made>=a and c.made<b $$;
revoke all on function gp.sales_applied(uuid),gp.sales_guests(text,timestamptz,timestamptz) from public,anon,authenticated;
create or replace function gp.sales_summary(s text) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare rule gp.sales_policy:=gp.sales_rule(s,now()); d date; n int; carry bigint; open_sum bigint; total bigint; gone bigint;
begin
 d:=gp.sales_period(s,now());
 select count(distinct member) into n from gp.sales_payment where staff=s and kind='first' and refunded<amount;
 select coalesce((select carry_out from gp.sales_statement where staff=s order by period desc limit 1),0) into carry;
 select coalesce(sum(points),0) into open_sum from gp.sales_ledger where staff=s and period=d;
 select coalesce(sum(points),0) into total from gp.sales_ledger where staff=s;
 select coalesce(sum(case when x.state='paid' then x.payable when x.net>0 then x.payable*q.paid/x.net else 0 end),0) into gone from gp.sales_statement x cross join lateral (select coalesce(sum(amount),0) paid from gp.sales_payout where statement=x.id) q where x.staff=s;
 return jsonb_build_object('payday',d,'from',(d-interval '1 month')::date,'to',d-1,'expected',open_sum+carry,'carry',carry,'balance',total-gone,
  'paidOut',(select coalesce(sum(o.amount),0) from gp.sales_payout o join gp.sales_statement x on x.id=o.statement where x.staff=s),
  'firstNow',(select count(*) from gp.sales_ledger where staff=s and period=d and kind='first'),
  'repeatNow',(select coalesce(sum(g.points),0) from gp.sales_ledger g join gp.sales_payment p on p.key=g.payment where g.staff=s and g.period=d and p.kind='repeat'),
  'count',n,'rule',case when rule.id is null then null else jsonb_build_object('low',rule.low,'high',rule.high,'upto',rule.upto,'again',rule.again,'vat',rule.vat,'days',rule.days) end,
  'rate',case when rule.id is null then null when n+1<=rule.upto then rule.low else rule.high end,
  'holds',(select count(*) from gp.sales_payment p left join gp.sales_owner o on o.member=p.member where p.state='hold' and coalesce(p.staff,o.staff)=s),
  'link',(select jsonb_build_object('code',code,'hits',hits) from gp.sales_link where staff=s and lead is null and active),
  'funnel',jsonb_build_object('clicks',(select coalesce(sum(clicks),0) from gp.sales_visit where staff=s),
   'joined',(select count(*) from gp.sales_owner where staff=s and state<>'rejected'),
   'applied',(select count(*) from gp.sales_owner w where w.staff=s and w.state<>'rejected' and gp.sales_applied(w.member))+(select count(*) from gp.sales_guests(s,'-infinity','infinity')),
   'started',(select count(*) from gp.sales_owner w where w.staff=s and w.state<>'rejected' and exists(select 1 from public.gp_studio_live_rows r where r.category='orders' and r.body->>'uid'=w.member::text and r.body->>'kind' in ('site','service'))),
   'paid',(select count(*) from gp.sales_owner w where w.staff=s and w.state<>'rejected' and exists(select 1 from gp.sales_payment p where p.member=w.member and p.refunded<p.amount))));
end $$;
create or replace function gp.sales_customers(s text) returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(q order by joined desc),'[]') from (
  select w.member id,m.shop,m.name,m.phone,w.at joined,w.state,w.via,coalesce(nullif(w.source,''),w.via) source,w.host,l.data->>'call' "call",l.data->>'next' "next",l.data->>'deal' deal,coalesce(l.data->>'memo','') memo,
   (select coalesce(sum(p.amount-p.refunded),0) from gp.sales_payment p where p.member=w.member) spent,
   case when exists(select 1 from gp.sales_payment p where p.member=w.member and p.refunded<p.amount) then '결제 완료'
    when exists(select 1 from public.gp_studio_live_rows r where r.category='orders' and r.body->>'uid'=w.member::text and r.body->>'kind'='service' and r.body->>'status' in ('입금 대기','견적 제안','시안 선택','신청 접수')) then '미결제'
    when exists(select 1 from gp.requests q where (q.member=w.member or q.member is null and q.receipt in (select c.request from gp.sales_click c where c.used=w.member)) and q.removed is null and q.status<>'closed') then '제작 신청'
    when exists(select 1 from public.gp_studio_live_rows r where r.category='orders' and r.body->>'uid'=w.member::text and r.body->>'kind'='site') then '제작 중' else '가입' end stage,
   (select coalesce(jsonb_agg(jsonb_build_object('at',q.created,'services',q.info->'services','status',q.status) order by q.created desc),'[]') from gp.requests q where (q.member=w.member or q.member is null and q.receipt in (select c.request from gp.sales_click c where c.used=w.member)) and q.removed is null) applied
  from gp.sales_owner w join gp.members m on m.id=w.member left join gp.tm_lead l on l.staff=w.staff and (l.id=w.lead or (w.lead is null and l.phone=gp.sales_digits(m.phone)))
  where w.staff=s and w.state<>'rejected') q $$;
create or replace function gp.sales_sources(s text,a date,b date) returns jsonb language sql stable security definer set search_path='' as $$
 with v as (select source,sum(clicks) n from gp.sales_visit where (s is null or staff=s) and day between a and b group by 1),
 w as (select o.member,o.staff,case when o.via in ('link','request') then coalesce(nullif(o.source,''),'direct') else o.via end source,
   (select coalesce(sum(p.amount-p.refunded),0) from gp.sales_payment p where p.member=o.member and p.staff=o.staff) spent
  from gp.sales_owner o where (s is null or o.staff=s) and o.state<>'rejected' and (o.at at time zone 'Asia/Seoul')::date between a and b),
 h as (select case when source='' then 'direct' else source end source,count(*) n from gp.sales_guests(s,(a::timestamp at time zone 'Asia/Seoul'),((b+1)::timestamp at time zone 'Asia/Seoul')) group by 1),
 g as (select source,count(*) n,count(*) filter(where gp.sales_applied(member)) asked,count(*) filter(where spent>0) paid,sum(spent) spent from w group by 1)
 select jsonb_build_object(
  'rows',coalesce((select jsonb_agg(jsonb_build_object('source',source,'clicks',coalesce(v.n,0),'joined',coalesce(g.n,0),'applied',coalesce(g.asked,0)+coalesce(h.n,0),'paid',coalesce(g.paid,0),'spent',coalesce(g.spent,0)) order by coalesce(v.n,0) desc,coalesce(g.n,0) desc,source) from v full join g using(source) full join h using(source)),'[]'),
  'days',coalesce((select jsonb_agg(jsonb_build_object('day',day,'clicks',n) order by day) from (select day,sum(clicks) n from gp.sales_visit where (s is null or staff=s) and day between a and b group by 1) q),'[]'),
  'recent',coalesce((select jsonb_agg(jsonb_build_object('at',q.made,'source',q.source,'host',q.host,'mobile',q.mobile,'staff',q.staff,'lead',l.data->>'name','shop',case when o.member is not null then m.shop else (select nullif(t.info->>'shop','') from gp.requests t where t.receipt=q.request and t.removed is null) end,
    'state',case when o.member is null and q.request is not null then '신청' when o.member is null then '방문' when exists(select 1 from gp.sales_payment p where p.member=o.member and p.staff=o.staff and p.refunded<p.amount) then '결제' when gp.sales_applied(o.member) then '신청' else '가입' end) order by q.made desc)
   from (select * from gp.sales_click c where (s is null or c.staff=s) and (c.made at time zone 'Asia/Seoul')::date between a and b order by c.made desc limit 60) q
   left join gp.tm_lead l on l.id=q.lead left join gp.sales_owner o on o.member=q.used and o.staff=q.staff and o.state<>'rejected' left join gp.members m on m.id=o.member),'[]')) $$;
create or replace function public.gp_sales(op text,p jsonb,sid text,staff text) returns jsonb language plpgsql security definer set search_path='' as $$
#variable_conflict use_variable
declare
 me gp.tm_staff; boss uuid; u gp.members; c gp.sales_click; l gp.sales_link; x gp.sales_statement; w gp.sales_owner; f gp.sales_payment; q gp.sales_policy; z gp.sales_product;
 token text; code text; k text; why text:=left(trim(coalesce(p->>'reason','')),300); n bigint; d date; days int; src text; today date:=gp.sales_kst(); alphabet text:='abcdefghjkmnpqrstuvwxyz23456789';
begin
 if length(p::text)>12000 then raise exception '입력값이 너무 깁니다.';end if;
 if op='click' then
  select * into l from gp.sales_link t where t.code=p->>'code' and t.active;
  if l.code is null or not exists(select 1 from gp.tm_staff t where t.id=l.staff and (t.left_on is null or t.left_on>=today)) then return '{}';end if;
  days:=coalesce((gp.sales_rule(l.staff,now())).days,30);
  if p->>'ticket' ~ '^[a-f0-9]{64}$' then select * into c from gp.sales_click where digest=extensions.digest(p->>'ticket','sha256') and used is null and made>now()-make_interval(days=>days);end if;
  -- 먼저 누른 직원의 유입표가 살아 있으면 바꾸지 않는다. 같은 사람은 하루 한 번만 센다.
  if c.digest is not null and c.staff=l.staff and c.seen=today then return '{}';end if;
  src:=case when p->>'source' ~ '^[a-z]{2,12}$' then p->>'source' else 'direct' end;
  insert into gp.sales_visit values(l.staff,today,src,1) on conflict on constraint sales_visit_pkey do update set clicks=gp.sales_visit.clicks+1;
  update gp.sales_link t set hits=t.hits+1,last=now() where t.code=l.code;
  if c.digest is not null then
   if c.staff=l.staff then update gp.sales_click t set seen=today,lead=coalesce(t.lead,l.lead) where t.digest=c.digest;end if;
   return '{}';
  end if;
  token:=encode(extensions.gen_random_bytes(32),'hex');
  insert into gp.sales_click(digest,code,staff,lead,seen,source,host,mobile) values(extensions.digest(token,'sha256'),l.code,l.staff,l.lead,today,src,
   case when p->>'host' ~ '^[a-z0-9.-]{1,80}$' then p->>'host' else '' end,coalesce((p->>'mobile')::boolean,false));
  return jsonb_build_object('ticket',token,'days',days);
 end if;
 select m.* into u from gp.sessions s join gp.members m on m.id=s.member where s.digest=extensions.digest(sid,'sha256') and s.expires>now() and m.active;
 if op in ('bind','request') then
  if coalesce(p->>'ticket','') !~ '^[a-f0-9]{64}$' then return '{"clear":true}';end if;
  select * into c from gp.sales_click where digest=extensions.digest(p->>'ticket','sha256');
  if c.digest is null or c.used is not null or c.made<now()-make_interval(days=>coalesce((gp.sales_rule(c.staff,now())).days,30)) then return '{"clear":true}';end if;
  if op='request' then
   update gp.sales_click t set request=p->>'receipt' where t.digest=c.digest and exists(select 1 from gp.requests r where r.receipt=p->>'receipt' and r.member is null and r.created>c.made and r.created>now()-interval '10 minutes');
   return '{}';
  end if;
  if u.id is null then return '{}';end if;
  return jsonb_build_object('clear',true,'result',gp.sales_bind(u.id,c,'link'));
 end if;
 if u.owner then boss:=u.id;
 else select * into me from gp.tm_staff t where t.token=extensions.digest(staff,'sha256') and t.expiry>now() and t.pw is not null and (t.left_on is null or t.left_on>=today);end if;
 if boss is null and me.id is null then return '{"auth":false,"error":"로그인이 필요합니다."}';end if;

 -- 직원: 로그인한 본인 자료만. 다른 사번을 보내도 쓰지 않는다. 금액·비율·담당자를 바꾸는 명령은 없다.
 if boss is null then
  if op='me' then return jsonb_build_object('who',me.label,'summary',gp.sales_summary(me.id),'holds',gp.sales_holds(me.id),
   'statements',coalesce((select jsonb_agg(to_jsonb(t)-'note'||jsonb_build_object('paid',(select coalesce(sum(amount),0) from gp.sales_payout where statement=t.id)) order by t.period desc) from gp.sales_statement t where t.staff=me.id),'[]'));
  elsif op='ledger' then return jsonb_build_object('rows',gp.sales_rows(me.id,coalesce((p->>'from')::date,'2000-01-01'),coalesce((p->>'to')::date,'2999-01-01')));
  elsif op='sources' then return gp.sales_sources(me.id,coalesce((p->>'from')::date,'2000-01-01'),coalesce((p->>'to')::date,'2999-01-01'));
  elsif op='customers' then return jsonb_build_object('rows',gp.sales_customers(me.id),'guests',(select coalesce(jsonb_agg(to_jsonb(g)-'staff' order by g.at desc),'[]') from gp.sales_guests(me.id,'-infinity','infinity') g),
   'visits',coalesce((select jsonb_agg(jsonb_build_object('shop',t.data->>'name','phone',t.phone,'last',g.last,'hits',g.hits,'call',t.data->>'call','next',t.data->>'next') order by g.last desc) from gp.sales_link g join gp.tm_lead t on t.id=g.lead where g.staff=me.id and g.last is not null and t.data->>'sms'<>'수신거부' and not exists(select 1 from gp.sales_owner o where o.staff=me.id and o.lead=t.id)),'[]'));
  elsif op='leads' then return jsonb_build_object('rows',coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'name',t.data->>'name','phone',t.phone,'code',g.code) order by t.updated desc) from (select * from gp.tm_lead where gp.tm_lead.staff=me.id and data->>'sms'<>'수신거부' and (data->>'name' ilike '%'||replace(coalesce(p->>'q',''),'%','')||'%' or phone like '%'||nullif(gp.sales_digits(p->>'q'),'')||'%') order by updated desc limit 20) t left join gp.sales_link g on g.staff=me.id and g.lead=t.id),'[]'));
  elsif op='sheet' then return coalesce(gp.sales_sheet((p->>'id')::bigint,me.id),'{"error":"정산서를 찾을 수 없습니다."}');
  elsif op='leadLink' then
   if not exists(select 1 from gp.tm_lead t where t.id=(p->>'lead')::uuid and t.staff=me.id) then raise exception '담당 업체가 아닙니다.';end if;
   select t.code into code from gp.sales_link t where t.staff=me.id and t.lead=(p->>'lead')::uuid;
   if code is null then
    select string_agg(substr(alphabet,get_byte(b,i)%31+1,1),'') into code from (select extensions.gen_random_bytes(8) b) r,generate_series(0,7) i;
    insert into gp.sales_link(code,staff,lead) values(code,me.id,(p->>'lead')::uuid);
   end if;
   return jsonb_build_object('code',code);
  end if;
  return '{"error":"권한이 없습니다."}';
 end if;

 -- 총관리자
 if op='me' then return jsonb_build_object('owner',true,'who','대표',
   'staff',coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'label',t.label,'left',t.left_on,'phone',t.contact_phone,'email',t.contact_email,'ready',t.pw is not null)||gp.sales_summary(t.id) order by t.id) from gp.tm_staff t),'[]'),
   'holds',gp.sales_holds(null),
   'reviews',coalesce((select jsonb_agg(jsonb_build_object('member',o.member,'shop',m.shop,'name',m.name,'staff',o.staff,'why',o.why,'at',o.at) order by o.at) from gp.sales_owner o join gp.members m on m.id=o.member where o.state='review'),'[]'),
   'candidates',coalesce((select jsonb_agg(jsonb_build_object('member',m.id,'shop',m.shop,'name',m.name,'phone',m.phone,'joined',m.created,'staff',t.staff,'lead',t.id,'leadName',t.data->>'name') order by m.created desc) from gp.members m join gp.tm_lead t on t.phone=gp.sales_digits(m.phone) and t.staff is not null
     where not m.owner and m.active and not exists(select 1 from gp.sales_owner o where o.member=m.id) and m.created>=(select min(e.created) from gp.tm_event e where e.lead=t.id)),'[]'),
   'statements',coalesce((select jsonb_agg(to_jsonb(t)||jsonb_build_object('paid',(select coalesce(sum(amount),0) from gp.sales_payout where statement=t.id)) order by t.period desc,t.staff) from gp.sales_statement t),'[]'),
   'policies',coalesce((select jsonb_agg(to_jsonb(t) order by t.id desc) from gp.sales_policy t),'[]'),'products',(select jsonb_agg(to_jsonb(t) order by t.first desc,t.name) from gp.sales_product t),
   'links',coalesce((select jsonb_agg(to_jsonb(t) order by t.made desc) from gp.sales_link t where t.lead is null),'[]'),
   'audit',coalesce((select jsonb_agg(to_jsonb(t)-'actor' order by t.id desc) from (select * from gp.sales_audit order by id desc limit 60) t),'[]'),
   'errors',coalesce((select jsonb_agg(to_jsonb(t) order by t.id desc) from (select * from gp.sales_error where at>now()-interval '14 days' order by id desc limit 20) t),'[]'));
 elsif op='ledger' then return jsonb_build_object('rows',gp.sales_rows(p->>'staff',coalesce((p->>'from')::date,'2000-01-01'),coalesce((p->>'to')::date,'2999-01-01')));
 elsif op='customers' then return jsonb_build_object('rows',gp.sales_customers(p->>'staff'),'guests',(select coalesce(jsonb_agg(to_jsonb(g)-'staff' order by g.at desc),'[]') from gp.sales_guests(p->>'staff','-infinity','infinity') g));
 elsif op='sources' then return gp.sales_sources(nullif(p->>'staff',''),coalesce((p->>'from')::date,'2000-01-01'),coalesce((p->>'to')::date,'2999-01-01'));
 elsif op='sheet' then return coalesce(gp.sales_sheet((p->>'id')::bigint,null),'{"error":"정산서를 찾을 수 없습니다."}');
 elsif op='members' then return jsonb_build_object('rows',coalesce((select jsonb_agg(t) from (select m.id,m.shop,m.name,m.phone,m.created joined,o.staff,o.state from gp.members m left join gp.sales_owner o on o.member=m.id where not m.owner and length(trim(coalesce(p->>'q','')))>=2 and (m.shop ilike '%'||(p->>'q')||'%' or m.name ilike '%'||(p->>'q')||'%' or m.email ilike '%'||(p->>'q')||'%' or gp.sales_digits(m.phone) like '%'||nullif(gp.sales_digits(p->>'q'),'')||'%') order by m.created desc limit 20) t),'[]'));
 elsif op='close' then return jsonb_build_object('made',gp.sales_close());
 end if;
 if length(why)<2 then raise exception '사유를 적어 주세요.';end if;
 if op='policy' then
  if p->>'staff' is not null and not exists(select 1 from gp.tm_staff t where t.id=p->>'staff') then raise exception '직원을 확인하세요.';end if;
  -- 이미 지난 결제에 새 비율이 소급되지 않게, 첫 등록이 아니면 지금부터만 적용한다.
  insert into gp.sales_policy(staff,starts,low,high,upto,again,vat,days) values(p->>'staff',case when exists(select 1 from gp.sales_policy t where t.staff is not distinct from p->>'staff') or p->>'staff' is not null then now() else '2000-01-01' end,
   (p->>'low')::int,(p->>'high')::int,(p->>'upto')::int,(p->>'again')::int,(p->>'vat')::boolean,(p->>'days')::int) returning * into q;
  perform gp.sales_note(boss,'인센티브율 변경',coalesce(p->>'staff','전체'),why,(select to_jsonb(t) from gp.sales_policy t where t.staff is not distinct from p->>'staff' and t.id<q.id order by t.id desc limit 1),to_jsonb(q));
  for k in select t.key from gp.sales_payment t where t.state='hold' and t.why='인센티브율 없음' order by t.seq loop perform gp.sales_record(k);end loop;
 elsif op='product' then
  select * into z from gp.sales_product t where t.name=p->>'name';
  insert into gp.sales_product values(left(trim(p->>'name'),40),(p->>'first')::boolean,(p->>'cost')::boolean,(p->>'active')::boolean) on conflict(name) do update set first=excluded.first,cost=excluded.cost,active=excluded.active;
  perform gp.sales_note(boss,'상품 기준 변경',p->>'name',why,to_jsonb(z),(select to_jsonb(t) from gp.sales_product t where t.name=p->>'name'));
  for k in select t.key from gp.sales_payment t where t.state='hold' and t.product=p->>'name' and t.why in ('상품 확인','외주비 확인') order by t.seq loop perform gp.sales_record(k);end loop;
 elsif op='link' then
  if not exists(select 1 from gp.tm_staff t where t.id=p->>'staff') then raise exception '직원을 확인하세요.';end if;
  update gp.sales_link t set active=false where t.staff=p->>'staff' and t.lead is null and t.active;
  select string_agg(substr(alphabet,get_byte(b,i)%31+1,1),'') into code from (select extensions.gen_random_bytes(8) b) r,generate_series(0,7) i;
  insert into gp.sales_link(code,staff) values(code,p->>'staff');
  perform gp.sales_note(boss,'영업 링크 발급',p->>'staff',why,null,jsonb_build_object('code',code));
  return jsonb_build_object('code',code);
 elsif op='linkOff' then
  update gp.sales_link t set active=false where t.code=p->>'code' and t.active;if not found then raise exception '링크를 확인하세요.';end if;
  perform gp.sales_note(boss,'영업 링크 중지',p->>'code',why,null,null);
 elsif op='staff' then
  select * into me from gp.tm_staff t where t.id=p->>'staff' for update;if me.id is null then raise exception '직원을 확인하세요.';end if;
  update gp.tm_staff t set contact_phone=left(coalesce(p->>'phone',''),20),contact_email=left(coalesce(p->>'email',''),120),left_on=nullif(p->>'left','')::date where t.id=me.id;
  perform gp.sales_note(boss,'직원 정보 변경',me.id,why,jsonb_build_object('left',me.left_on,'phone',me.contact_phone,'email',me.contact_email),jsonb_build_object('left',p->>'left','phone',p->>'phone','email',p->>'email'));
 elsif op='assign' then
  select * into u from gp.members t where t.id=(p->>'member')::uuid and not t.owner;if u.id is null then raise exception '회원을 확인하세요.';end if;
  select * into w from gp.sales_owner t where t.member=u.id for update;
  if nullif(p->>'staff','') is null then
   if w.member is null then -- 전화번호 후보에서 빼기
    insert into gp.sales_owner(member,staff,state,via,why,lead) select u.id,t.staff,'rejected','phone',why,t.id from gp.tm_lead t where t.id=(p->>'lead')::uuid and t.staff is not null;
    if not found then raise exception '지정된 담당자가 없습니다.';end if;
   end if;
   update gp.sales_owner t set state='rejected',why=why where t.member=u.id;
   for k in select t.key from gp.sales_payment t where t.member=u.id and t.state='hold' and t.why='담당자 확인' order by t.seq loop perform gp.sales_record(k);end loop;
  else
   if not exists(select 1 from gp.tm_staff t where t.id=p->>'staff') then raise exception '직원을 확인하세요.';end if;
   insert into gp.sales_owner(member,staff,state,via,why,lead) values(u.id,p->>'staff','active',case when p->>'lead' is null then 'manual' else 'phone' end,why,(p->>'lead')::uuid)
    on conflict(member) do update set staff=excluded.staff,state='active',via=excluded.via,why=excluded.why,lead=coalesce(excluded.lead,gp.sales_owner.lead);
   for k in select t.key from gp.sales_payment t where t.member=u.id and ((t.state='hold' and t.why='담당자 확인') or (coalesce((p->>'past')::boolean,false) and t.state='none' and t.why='담당자 없음')) order by t.seq loop perform gp.sales_record(k);end loop;
  end if;
  perform gp.sales_note(boss,'담당자 지정',u.id::text,why,case when w.member is not null then to_jsonb(w) end,(select to_jsonb(t) from gp.sales_owner t where t.member=u.id)||jsonb_build_object('shop',u.shop));
 elsif op='cost' then
  select * into f from gp.sales_payment t where t.key=p->>'key' for update;n:=(p->>'cost')::bigint;
  if f.key is null or n is null or n<0 or n>f.amount then raise exception '결제와 외주비를 확인하세요.';end if;
  update gp.sales_payment t set cost=n,manual_cost=true where t.key=f.key;
  if f.state='hold' then perform gp.sales_record(f.key);else perform gp.sales_settle(f.key,'cost',null,clock_timestamp(),why,'대표');end if;
  perform gp.sales_note(boss,'외주비 확인',f.key,why,jsonb_build_object('cost',f.cost),jsonb_build_object('cost',n));
 elsif op='adjust' then
  n:=(p->>'points')::bigint;select * into me from gp.tm_staff t where t.id=p->>'staff' for update;
  if me.id is null or n is null or n=0 or abs(n)>100000000 then raise exception '직원과 포인트를 확인하세요.';end if;
  insert into gp.sales_ledger(staff,kind,points,at,period,reason,actor) values(me.id,'adjust',n,now(),gp.sales_period(me.id,now()),why,'대표');
  perform gp.sales_note(boss,'포인트 조정',me.id,why,null,jsonb_build_object('points',n));
 elsif op in ('confirm','hold','resume','pay','payCancel') then
  select * into x from gp.sales_statement t where t.id=(p->>'id')::bigint for update;
  if x.id is null then raise exception '정산서를 확인하세요.';end if;
  select coalesce(sum(amount),0) into n from gp.sales_payout where statement=x.id;
  if op='confirm' then
   if x.state<>'draft' then raise exception '정산 예정인 정산서만 확정할 수 있습니다.';end if;
   update gp.sales_statement t set state=case when t.net=0 then 'paid' else 'confirmed' end,confirmed=now() where t.id=x.id;
  elsif op='hold' then
   if x.state not in ('draft','confirmed') then raise exception '이미 지급했거나 보류 중입니다.';end if;
   update gp.sales_statement t set state='held',note=why where t.id=x.id;
  elsif op='resume' then
   if x.state<>'held' then raise exception '보류 중인 정산서가 아닙니다.';end if;
   update gp.sales_statement t set state=case when t.confirmed is null then 'draft' else 'confirmed' end,note='' where t.id=x.id;
  elsif op='pay' then
   if x.state<>'confirmed' then raise exception '확정한 정산서만 지급 처리할 수 있습니다.';end if;
   if coalesce((p->>'amount')::bigint,0) not between 1 and x.net-n then raise exception '남은 금액 %원 안에서 입력하세요.',x.net-n;end if;
   insert into gp.sales_payout(statement,amount,paid_on,memo) values(x.id,(p->>'amount')::bigint,(p->>'date')::date,why);
   if n+(p->>'amount')::bigint=x.net then update gp.sales_statement t set state='paid' where t.id=x.id;end if;
  else
   if n<=0 then raise exception '취소할 지급 기록이 없습니다.';end if;
   insert into gp.sales_payout(statement,amount,paid_on,memo) values(x.id,-n,today,'지급 처리 취소 · '||why);
   update gp.sales_statement t set state='confirmed' where t.id=x.id;
  end if;
  perform gp.sales_note(boss,case op when 'confirm' then '정산 확정' when 'hold' then '지급 보류' when 'resume' then '보류 해제' when 'pay' then '지급 처리' else '지급 처리 취소' end,x.staff||' '||x.period,why,jsonb_build_object('state',x.state,'paid',n),(select jsonb_build_object('state',t.state,'paid',(select coalesce(sum(amount),0) from gp.sales_payout where statement=t.id)) from gp.sales_statement t where t.id=x.id));
 else raise exception '지원하지 않는 작업입니다.';end if;
 return '{"ok":true}';
end $$;
commit;

-- 파트너: 링크 소개와 넘긴 홈페이지의 결제를 건마다 적립하고, 매달 20일 정산서와 세무 자료를 만든다.
-- 직원 영업 장부(db/sales.sql)를 그대로 쓴다. 한 결제는 한 사람에게만 적립되므로 직원과 파트너에게 겹쳐 나가지 않는다.
-- db/staff.sql 다음에 적용한다. 화면(main)보다 먼저 적용해도 지금 화면이 그대로 동작한다. 되돌리기는 db/partners_rollback.sql
begin;
-- 다른 작업에서 이 함수들을 먼저 고쳤으면 덮어쓰지 않고 멈춘다.
do $$ declare r record; begin
 for r in select * from (values
  ('public.gp_sales(text,jsonb,text,text)','89af9d95f314dd76790467be78be184c'),('public.gp_tm_v1(text,jsonb,text,text)','c28317d4523b34114578ec5b30a76bec'),
  ('gp.sales_take(text,text,jsonb)','3700580530064634579189f0f08a2386'),('gp.sales_record(text)','96970773aa0ab3f01c135e9aee2b6b3b'),
  ('gp.sales_back(text,text,bigint,timestamptz)','8a3207cdc45a4dee00eecafe03983d71'),('gp.sales_close()','af6d7858db5bce60e5dc190bcf1037f9'),
  ('gp.sales_holds(text)','c2e549d2249152c38935bbb18046ef09'),('gp.sales_sources(text,date,date)','b294487c151ccf87f4e99446124075b6')) v(f,h) loop
  if (select md5(prosrc) from pg_proc where oid=r.f::regprocedure)<>r.h then raise exception '영업 함수가 바뀌었습니다. 합친 뒤 적용하세요: %',r.f;end if;
 end loop;
end $$;

-- 파트너의 사번은 P로 시작한다. 직원 사번은 숫자뿐이라 서로 섞이지 않는다.
create table gp.partner(
 staff text primary key references gp.tm_staff check(staff ~ '^P[0-9]{4,}$'), member uuid unique references gp.members(id) on delete set null,
 state text not null default 'wait' check(state in ('wait','on','off')),
 kind text not null default 'person' check(kind in ('person','biz')), name text not null default '', phone text not null default '',
 bank text not null default '', account text not null default '', holder text not null default '', biz_no text not null default '', biz_name text not null default '',
 percent numeric check(percent in (2,3)), -- 비워 두면 gp.sales_tax 를 따른다. 세무사가 다른 세율을 알려 준 사람만 넣는다
 agreed timestamptz, made timestamptz not null default now(), decided timestamptz);
create sequence gp.partner_no;
-- 비율: 한 정산 기간에 many 건 이상이면 그 기간의 모든 건을 high 로 계산한다. 2027-01-02 대표 결정
create table gp.partner_rule(starts timestamptz primary key, low int not null check(low between 0 and 100), high int not null check(high between 0 and 100), many int not null check(many>1));
insert into gp.partner_rule values('2000-01-01',30,40,10);
-- way: 고객이 직접 만들고 결제한 상품(trade, sample, shot, url, hub). giver: 홈페이지를 만들어 넘긴 파트너
alter table gp.sales_payment add column way text, add column giver text references gp.tm_staff;
alter table gp.sales_ledger drop constraint sales_ledger_kind_check;
alter table gp.sales_ledger add constraint sales_ledger_kind_check check(kind in ('first','repeat','refund','cost','adjust','tier'));

-- 정산 기간의 건수를 다시 세어 비율이 달라졌으면 결제마다 차액만 새 줄로 적는다. 정산서가 나온 뒤에는 바꾸지 않는다.
create function gp.partner_tier(s text,d date) returns void language plpgsql security definer set search_path='' as $$
declare rule gp.partner_rule; r record; n int; want int; diff bigint;
begin
 if left(s,1)<>'P' or exists(select 1 from gp.sales_statement where staff=s and period>=d) then return;end if;
 perform 1 from gp.tm_staff where id=s for update;
 select * into rule from gp.partner_rule where starts<=(d::timestamp at time zone 'Asia/Seoul') order by starts desc limit 1;
 select count(*) into n from gp.sales_ledger g join gp.sales_payment p on p.key=g.payment where g.staff=s and g.period=d and g.kind in ('first','repeat') and p.refunded<p.amount;
 want:=case when n>=rule.many then rule.high else rule.low end;
 for r in select p.key,p.amount,p.refunded from gp.sales_ledger g join gp.sales_payment p on p.key=g.payment where g.staff=s and g.period=d and g.kind in ('first','repeat') and p.state='done' and p.rate<>want order by p.seq loop
  update gp.sales_payment set rate=want where key=r.key;
  select gp.sales_points(r.amount,r.refunded,null,want,false)-coalesce(sum(points),0) into diff from gp.sales_ledger where payment=r.key;
  if diff<>0 then insert into gp.sales_ledger(staff,payment,kind,rate,points,at,period,reason) values(s,r.key,'tier',want,diff,clock_timestamp(),d,'한 달 '||n||'건 · '||want||'% 적용');end if;
 end loop;
end $$;
-- 환불로 건수가 줄면 아직 열려 있는 기간의 비율을 다시 맞춘다.
create function gp.partner_recount(k text) returns void language plpgsql security definer set search_path='' as $$
declare g gp.sales_ledger;
begin
 select * into g from gp.sales_ledger where payment=k and kind in ('first','repeat') limit 1;
 if left(g.staff,1)='P' then perform gp.partner_tier(g.staff,g.period);end if;
end $$;
-- 파트너 몫의 결제 한 건. 넘긴 사람이 있으면 그 사람, 없으면 링크로 데려온 사람에게 적립한다.
create function gp.partner_record(k text) returns void language plpgsql security definer set search_path='' as $$
declare p gp.sales_payment; o gp.sales_owner; s gp.tm_staff; b gp.partner; rule gp.partner_rule; d date; what text;
begin
 select * into p from gp.sales_payment where key=k for update;
 if p.state in ('done','void') then return;end if;
 select * into o from gp.sales_owner where member=p.member and state<>'rejected' and left(staff,1)='P';
 select * into s from gp.tm_staff where id=coalesce(p.giver,o.staff) for update;
 select * into b from gp.partner where staff=s.id;
 if p.way is null then update gp.sales_payment set state='none',why='파트너 적립 대상 아님' where key=k;return;end if;
 if b.member=p.member then update gp.sales_payment set state='none',why='파트너 본인 결제' where key=k;return;end if;
 if (p.paid_at at time zone 'Asia/Seoul')::date>s.left_on then update gp.sales_payment set state='none',why='파트너 종료 뒤 결제' where key=k;return;end if;
 if p.refunded>=p.amount then update gp.sales_payment set state='void',why='전액 환불' where key=k;return;end if;
 if p.giver is null and o.state='review' then update gp.sales_payment set state='hold',why='담당자 확인' where key=k;return;end if;
 select * into rule from gp.partner_rule where starts<=p.paid_at order by starts desc limit 1;
 what:=case when exists(select 1 from gp.sales_payment x where x.member=p.member and x.seq<p.seq and x.state='done') then 'repeat' else 'first' end;
 d:=gp.sales_period(s.id,p.paid_at);
 update gp.sales_payment set staff=s.id,kind=what,rate=rule.low,vat=false,state='done',why='' where key=k;
 insert into gp.sales_ledger(staff,payment,kind,rate,points,at,period) values(s.id,k,what,rule.low,gp.sales_points(p.amount,p.refunded,null,rule.low,false),p.paid_at,d) on conflict do nothing;
 perform gp.partner_tier(s.id,d);
end $$;

-- 있던 함수에서 파트너가 걸리는 자리만 고친다. 고칠 곳이 한 군데가 아니면 멈춘다.
do $patch$
declare jobs text[]:=array[
 ['gp.sales_take(text,text,jsonb)',
  $a$insert into gp.sales_payment(key,receipt,member,shop,product,amount,cost,paid_at) values(id,id,(o->>'uid')::uuid,who,o->>'service',(o#>>'{quote,price}')::bigint,n,(o->>'paid')::timestamptz) on conflict do nothing;$a$,
  $a$insert into gp.sales_payment(key,receipt,member,shop,product,amount,cost,paid_at,way,giver) values(id,id,(o->>'uid')::uuid,who,o->>'service',(o#>>'{quote,price}')::bigint,n,(o->>'paid')::timestamptz,
   case when (o->>'site' is not null or o->>'hub' is not null) and o->>'way' in ('trade','sample','shot','url','hub') then o->>'way' end,
   (select b.staff from public.gp_studio_live_rows r join gp.partner b on b.member::text=r.body#>>'{from,uid}' where r.category='orders' and r.identity_key=o->>'site')) on conflict do nothing;$a$],
 ['gp.sales_record(text)',
  $a$if p.state in ('done','void') then return;end if;$a$,
  $a$if p.state in ('done','void') then return;end if;
 if p.giver is not null or exists(select 1 from gp.sales_owner w where w.member=p.member and w.state<>'rejected' and left(w.staff,1)='P') then perform gp.partner_record(k);return;end if;$a$],
 ['gp.sales_back(text,text,bigint,timestamptz)',
  $a$perform gp.sales_settle(k,'refund',ref,t,'고객 환불','자동');$a$,
  $a$perform gp.sales_settle(k,'refund',ref,t,'고객 환불','자동');perform gp.partner_recount(k);$a$],
 ['gp.sales_close()',
  $a$select coalesce(sum(points) filter(where points>0),0)$a$,
  $a$perform gp.partner_tier(r.staff,r.period);
  select coalesce(sum(points) filter(where points>0),0)$a$],
 ['gp.sales_close()',
  $a$select floor(pay*percent/1000)*10 into t from gp.sales_tax where starts<=r.period order by starts desc limit 1;$a$,
  $a$select floor(pay*case when b.kind='biz' then 0 else coalesce(b.percent,x.percent) end/1000)*10 into t from gp.sales_tax x left join gp.partner b on b.staff=r.staff where x.starts<=r.period order by x.starts desc limit 1;$a$],
 ['gp.sales_holds(text)',
  $a$(s is null or coalesce(p.staff,o.staff)=s)$a$,
  $a$(s is null and left(coalesce(p.staff,o.staff),1)<>'P' or coalesce(p.staff,o.staff)=s)$a$],
 ['public.gp_sales(text,jsonb,text,text)',
  $a$ if op='click' then$a$,
  $a$ if op like 'partner.%' then return gp.partner_call(substr(op,9),p,sid);end if;
 if op='click' then$a$],
 ['public.gp_sales(text,jsonb,text,text)',
  $a$return jsonb_build_object('owner',true,'who','대표',$a$,
  $a$return jsonb_build_object('owner',true,'who','대표','partnerTodo',gp.partner_todo(),$a$],
 ['public.gp_sales(text,jsonb,text,text)',
  $a$||gp.sales_summary(t.id) order by t.id) from gp.tm_staff t),'[]'),$a$,
  $a$||gp.sales_summary(t.id) order by t.id) from gp.tm_staff t where left(t.id,1)<>'P'),'[]'),$a$],
 ['public.gp_sales(text,jsonb,text,text)',
  $a$join gp.members m on m.id=o.member where o.state='review'),'[]'),$a$,
  $a$join gp.members m on m.id=o.member where o.state='review' and left(o.staff,1)<>'P'),'[]'),$a$],
 ['public.gp_sales(text,jsonb,text,text)',
  $a$order by t.period desc,t.staff) from gp.sales_statement t),'[]'),$a$,
  $a$order by t.period desc,t.staff) from gp.sales_statement t where left(t.staff,1)<>'P'),'[]'),$a$],
 ['public.gp_sales(text,jsonb,text,text)',
  $a$from gp.sales_link t where t.lead is null),'[]'),$a$,
  $a$from gp.sales_link t where t.lead is null and left(t.staff,1)<>'P'),'[]'),$a$],
 ['public.gp_tm_v1(text,jsonb,text,text)',
  $a$if target is null and (select count(*) from gp.tm_staff)=1 then select id into target from gp.tm_staff;end if;$a$,
  $a$if target is null and (select count(*) from gp.tm_staff t where left(t.id,1)<>'P')=1 then select t.id into target from gp.tm_staff t where left(t.id,1)<>'P';end if;$a$],
 ['public.gp_tm_v1(text,jsonb,text,text)',
  $a$order by t.id) from gp.tm_staff t)) end;$a$,
  $a$order by t.id) from gp.tm_staff t where left(t.id,1)<>'P')) end;$a$]];
 fn text;j int;
begin
 for j in 1..array_length(jobs,1) loop
  fn:=pg_get_functiondef(jobs[j][1]::regprocedure);
  if array_length(string_to_array(fn,jobs[j][2]),1)<>2 then raise exception '% 에서 고칠 곳을 찾지 못했습니다: %',jobs[j][1],left(jobs[j][2],80);end if;
  execute replace(fn,jobs[j][2],jobs[j][3]);
 end loop;
 -- 직원 전체 유입에는 파트너 링크를 넣지 않는다.
 fn:=pg_get_functiondef('gp.sales_sources(text,date,date)'::regprocedure);
 fn:=regexp_replace(fn,'\(s is null or ((?:[a-z]\.)?staff)=s\)','(s is null and left(\1,1)<>''P'' or \1=s)','g');
 if fn !~ 'left\(staff,1\)' or fn ~ 's is null or ' then raise exception '유입 함수에서 고칠 곳을 찾지 못했습니다.';end if;
 execute fn;
end $patch$;

-- 한 파트너의 한 정산 기간. 결제마다 한 줄로 모은다. 링크로 온 고객의 상호는 첫 글자만 보여 준다.
create function gp.partner_items(s text,d date,open_shop boolean) returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(q order by at desc),'[]') from (
  select min(g.at) at,coalesce(p.product,'') product,p.way,p.amount,p.refunded,max(p.rate) rate,sum(g.points) points,p.giver is not null given,
   case when p.key is null then '' when open_shop or p.giver is not null then p.shop else left(coalesce(nullif(p.shop,''),'손님'),1)||'**' end shop,
   bool_or(g.kind in ('first','repeat')) earned,case when p.key is null then min(g.reason) else '' end reason
  from gp.sales_ledger g left join gp.sales_payment p on p.key=g.payment where g.staff=s and g.period=d
  group by p.key,p.product,p.way,p.amount,p.refunded,p.giver,p.shop,case when p.key is null then g.id end limit 500) q $$;
create function gp.partner_now(s text) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare d date:=gp.sales_period(s,now()); rule gp.partner_rule; b gp.partner; n int; gross bigint; carry bigint; pct numeric; t bigint; l bigint;
begin
 select * into b from gp.partner where staff=s;
 select * into rule from gp.partner_rule where starts<=now() order by starts desc limit 1;
 select count(*) into n from gp.sales_ledger g join gp.sales_payment p on p.key=g.payment where g.staff=s and g.period=d and g.kind in ('first','repeat') and p.refunded<p.amount;
 select coalesce((select carry_out from gp.sales_statement where staff=s order by period desc limit 1),0) into carry;
 select coalesce(sum(points),0)+carry into gross from gp.sales_ledger where staff=s and period=d;
 select case when b.kind='biz' then 0 else coalesce(b.percent,percent) end into pct from gp.sales_tax where starts<=d order by starts desc limit 1;
 t:=floor(greatest(gross,0)*pct/1000)*10;l:=t/100*10;
 return jsonb_build_object('payday',d,'from',(d-interval '1 month')::date,'to',d-1,'count',n,'gross',gross,'carry',carry,'percent',pct*1.1,'tax',t,'local',l,'net',greatest(gross,0)-t-l,
  'rule',jsonb_build_object('low',rule.low,'high',rule.high,'many',rule.many),
  'link',(select code from gp.sales_link where staff=s and lead is null and active),
  'clicks',(select coalesce(sum(clicks),0) from gp.sales_visit where staff=s),'joined',(select count(*) from gp.sales_owner where staff=s and state='active'),
  'paidOut',(select coalesce(sum(o.amount),0) from gp.sales_payout o join gp.sales_statement x on x.id=o.statement where x.staff=s));
end $$;
create function gp.partner_statements(s text) returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'period',x.period,'from',(x.period-interval '1 month')::date,'to',x.period-1,'payable',x.payable,'carry',x.carry_out,'tax',x.tax,'local',x.local_tax,'net',x.net,'state',x.state,
  'paid',(select coalesce(sum(amount),0) from gp.sales_payout where statement=x.id),'on',(select max(paid_on) from gp.sales_payout where statement=x.id and amount>0)) order by x.period desc),'[]')
 from gp.sales_statement x where x.staff=s $$;

create function gp.partner_todo() returns bigint language sql stable security definer set search_path='' as $$
 select (select count(*) from gp.partner where state='wait')+(select count(*) from gp.sales_owner where state='review' and left(staff,1)='P')+(select count(*) from gp.sales_statement where state in ('draft','confirmed') and left(staff,1)='P') $$;
-- 보고서와 사람별 화면: 누가 어떤 손님을 데려왔고, 그 손님이 무엇을 주문하고 얼마를 결제했는지. s 가 비면 직원과 파트너 모두와, 링크 없이 온 결제까지.
-- 손님은 가입한 날(넘긴 홈페이지는 받은 날), 결제는 결제한 날, 결제 전 주문은 주문한 날이 기간에 들면 넣는다. 기간 전에 온 손님도 기간 안에 결제했으면 넣는다.
create function gp.partner_report(s text,a date,b date) returns jsonb language sql stable security definer set search_path='' as $$
 with who as (select t.id,t.label,left(t.id,1)='P' partner,t.left_on is not null gone,g.member self from gp.tm_staff t left join gp.partner g on g.staff=t.id where (s is null or t.id=s) and coalesce(g.state,'on')<>'wait'),
 gives as (select w.id staff,(r.body->>'uid')::uuid member,min((r.body#>>'{from,at}')::timestamptz) at from public.gp_studio_live_rows r join who w on w.self::text=r.body#>>'{from,uid}'
  where r.category='orders' and r.body->>'kind'='site' group by 1,2),
 ties as (select distinct on (staff,member) * from (
   select o.staff,o.member,o.via,coalesce(nullif(o.source,''),o.via) source,o.host,o.at,o.state from gp.sales_owner o join who w on w.id=o.staff where o.state<>'rejected'
   union all select staff,member,'give','give','',at,'active' from gives) q order by staff,member,at),
 paid as (select p.*,coalesce(p.staff,p.giver,case when p.why<>'담당자 없음' then o.staff end,'') person from gp.sales_payment p left join gp.sales_owner o on o.member=p.member and o.state<>'rejected'),
 sites as (select r.body doc from public.gp_studio_live_rows r where r.category='orders' and r.body->>'kind'='site' and r.body->>'expired' is null),
 asks as (select r.identity_key key,(r.body->>'uid')::uuid member,r.body doc,coalesce((select w.id from sites x join who w on w.self::text=x.doc#>>'{from,uid}' where x.doc->>'receipt'=r.body->>'site' limit 1),(select o.staff from gp.sales_owner o where o.member::text=r.body->>'uid' and o.state<>'rejected'),'') person
  from public.gp_studio_live_rows r where r.category='orders' and r.body->>'kind'='service' and coalesce(r.body->>'paid','false')='false' and r.body->>'status'<>'취소됨' and coalesce(r.body->>'test','')<>'true' and coalesce(r.body->>'email','') not like '%@example.invalid'),
 orders as (
  select p.key,p.member,p.person staff,p.shop,p.product,p.way,p.amount,p.refunded,p.paid_at at,true paid,case when p.refunded>=p.amount then '전액 환불' when p.refunded>0 then '일부 환불' else '결제 완료' end label,
   p.giver is not null and p.giver=p.person given,p.rate,coalesce((select sum(g.points) from gp.sales_ledger g where g.payment=p.key),0) points,case when p.person='' or p.state in ('done','void') then '' when p.state='hold' then '적립 대기: '||p.why else '적립 안 됨: '||p.why end note,p.receipt
  from paid p where (s is null or p.person=s) and (p.paid_at at time zone 'Asia/Seoul')::date between a and b
  union all
  select k.key,k.member,k.person,coalesce(k.doc->>'shop',''),coalesce(k.doc->>'service',''),case when k.doc->>'site' is not null or k.doc->>'hub' is not null then k.doc->>'way' end,coalesce((k.doc#>>'{quote,price}')::bigint,0),0,(k.doc->>'date')::timestamptz,false,
   case when k.doc->>'status'='입금 대기' then '입금 확인 전' when (k.doc#>>'{trial,end}')::timestamptz>now() then '무료 공개 중' when k.doc#>>'{trial,start}' is not null then '무료 공개 끝남' when k.doc->>'status'='견적 제안' then '결제 전' else k.doc->>'status' end,
   exists(select 1 from sites x join who w on w.self::text=x.doc#>>'{from,uid}' where x.doc->>'receipt'=k.doc->>'site' and w.id=k.person),null,0,'',k.key
  from asks k where k.person<>'' and (s is null or k.person=s) and ((k.doc->>'date')::timestamptz at time zone 'Asia/Seoul')::date between a and b)
 select jsonb_build_object(
  'people',coalesce((select jsonb_agg(jsonb_build_object('id',w.id,'label',w.label,'partner',w.partner,'gone',w.gone,'clicks',(select coalesce(sum(v.clicks),0) from gp.sales_visit v where v.staff=w.id and v.day between a and b)) order by w.partner,w.id) from who w),'[]'),
  'customers',coalesce((select jsonb_agg(q order by at desc) from (select t.staff,t.member id,t.via,t.source,t.host,t.at,t.state,coalesce(m.shop,'') shop,coalesce(m.name,'탈퇴한 회원') name,coalesce(m.phone,'') phone,(t.at at time zone 'Asia/Seoul')::date between a and b fresh,
    case when exists(select 1 from gp.sales_payment p where p.member=t.member and p.refunded<p.amount) then '결제 완료' when exists(select 1 from asks k where k.member=t.member) then '결제 전'
     when exists(select 1 from gp.requests r where r.member=t.member and r.removed is null and r.status<>'closed') then '제작 신청' when exists(select 1 from sites x where x.doc->>'uid'=t.member::text) then '만드는 중' else '가입' end stage
   from ties t left join gp.members m on m.id=t.member where (t.at at time zone 'Asia/Seoul')::date between a and b or exists(select 1 from orders o where o.member=t.member and o.staff=t.staff) order by t.at desc limit 3000) q),'[]'),
  'orders',coalesce((select jsonb_agg(q order by at desc) from (select * from orders order by at desc limit 5000) q),'[]')) $$;
-- sid 는 gujo.me 로그인. 파트너는 본인 것만, 대표는 모두 본다.
create function gp.partner_call(op text,p jsonb,sid text) returns jsonb language plpgsql security definer set search_path='' as $$
#variable_conflict use_variable
declare u gp.members; b gp.partner; x gp.sales_statement; code text; no text; acc text; f date; t date; alphabet text:='abcdefghjkmnpqrstuvwxyz23456789'; r jsonb;
begin
 select m.* into u from gp.sessions s join gp.members m on m.id=s.member where s.digest=extensions.digest(sid,'sha256') and s.expires>now() and m.active;
 if u.id is null then return '{"auth":false,"error":"로그인이 필요합니다."}';end if;
 select * into b from gp.partner g where g.member=u.id;
 if op='me' then
  return jsonb_build_object('uid',u.id,'owner',u.owner,'email',u.email,'percent',(select percent*1.1 from gp.sales_tax where starts<=gp.sales_payday(now()) order by starts desc limit 1),'start',jsonb_build_object('name',u.name,'phone',u.phone),
   'partner',case when b.staff is not null then jsonb_build_object('state',b.state,'began',exists(select 1 from gp.sales_link g where g.staff=b.staff),'kind',b.kind,'name',b.name,'phone',b.phone,'bank',b.bank,'account',case when b.account='' then '' else repeat('•',greatest(length(b.account)-4,0))||right(b.account,4) end,'holder',b.holder,'bizNo',b.biz_no,'bizName',b.biz_name)||
    case when b.state='wait' then '{}' else jsonb_build_object('now',gp.partner_now(b.staff),'items',gp.partner_items(b.staff,gp.sales_period(b.staff,now()),false),'statements',gp.partner_statements(b.staff)) end end);
 elsif op='sheet' then
  select * into x from gp.sales_statement g where g.id=(p->>'id')::bigint and (u.owner or g.staff=b.staff);
  if x.id is null then return '{"error":"정산서를 찾을 수 없습니다."}';end if;
  return jsonb_build_object('items',gp.partner_items(x.staff,x.period,u.owner));
 elsif op='save' then
  if u.owner then raise exception '대표 계정은 파트너로 등록할 수 없습니다.';end if;
  if b.state='off' then raise exception '파트너 활동이 끝난 계정입니다. 구조픽에 문의해 주세요.';end if;
  acc:=gp.sales_digits(p->>'account');
  if acc='' and b.account<>'' then acc:=b.account;end if; -- 계좌를 다시 적지 않으면 그대로 둔다
  if length(trim(coalesce(p->>'name',''))) not between 2 and 30 then raise exception '이름을 확인해 주세요.';end if;
  if length(gp.sales_digits(p->>'phone')) not between 9 and 11 then raise exception '연락처를 확인해 주세요.';end if;
  if coalesce(p->>'kind','') not in ('person','biz') then raise exception '개인인지 사업자인지 골라 주세요.';end if;
  if p->>'kind'='biz' and (length(gp.sales_digits(p->>'bizNo'))<>10 or length(trim(coalesce(p->>'bizName','')))<1) then raise exception '상호와 사업자등록번호 열 자리를 적어 주세요.';end if;
  if length(trim(coalesce(p->>'bank','')))<2 or length(acc) not between 8 and 20 or length(trim(coalesce(p->>'holder','')))<2 then raise exception '은행, 계좌번호, 예금주를 확인해 주세요.';end if;
  if b.agreed is null and p->>'agree' is distinct from 'true' then raise exception '정산 조건과 개인정보 이용에 동의해 주세요.';end if;
  if b.staff is null then
   no:='P'||lpad(nextval('gp.partner_no')::text,4,'0');
   insert into gp.tm_staff(id,label) values(no,left(trim(p->>'name'),30));
   insert into gp.partner(staff,member) values(no,u.id) returning * into b;
  end if;
  update gp.tm_staff g set label=left(trim(p->>'name'),30),contact_phone=gp.sales_digits(p->>'phone'),contact_email=u.email where g.id=b.staff;
  update gp.partner g set kind=p->>'kind',name=left(trim(p->>'name'),30),phone=gp.sales_digits(p->>'phone'),bank=left(trim(p->>'bank'),20),account=acc,holder=left(trim(p->>'holder'),30),
   biz_no=case when p->>'kind'='biz' then gp.sales_digits(p->>'bizNo') else '' end,biz_name=case when p->>'kind'='biz' then left(trim(p->>'bizName'),40) else '' end,agreed=coalesce(g.agreed,now()) where g.staff=b.staff;
  return jsonb_build_object('ok',true,'fresh',b.agreed is null,'state',b.state);
 end if;
 if not u.owner then return '{"error":"대표 전용입니다."}';end if;

 if op='board' then return jsonb_build_object(
  'partners',coalesce((select jsonb_agg(to_jsonb(g)||jsonb_build_object('email',m.email,'began',exists(select 1 from gp.sales_link k where k.staff=g.staff))||case when g.state='wait' then '{}' else jsonb_build_object('now',gp.partner_now(g.staff)) end order by (g.state='wait') desc,(g.state='off'),g.made) from gp.partner g left join gp.members m on m.id=g.member),'[]'),
  'statements',coalesce((select jsonb_agg(jsonb_build_object('staff',g.staff)||e order by e->>'period' desc,g.staff) from gp.partner g cross join lateral jsonb_array_elements(gp.partner_statements(g.staff)) e),'[]'),
  'reviews',coalesce((select jsonb_agg(jsonb_build_object('member',o.member,'shop',m.shop,'name',m.name,'staff',o.staff,'why',o.why,'at',o.at) order by o.at) from gp.sales_owner o join gp.members m on m.id=o.member where o.state='review' and left(o.staff,1)='P'),'[]'),
  'months',coalesce((select jsonb_agg(v order by v desc) from (select distinct to_char(paid_on,'YYYY-MM') v from gp.sales_payout) q),'[]'));
 elsif op='report' then
  return gp.partner_report(nullif(p->>'staff',''),coalesce((p->>'from')::date,'2000-01-01'),coalesce((p->>'to')::date,'2999-01-01'));
 elsif op='add' then -- 고객별 홈페이지 화면에서 대표가 바로 정할 때
  select * into u from gp.members m where m.id=(p->>'member')::uuid and m.active and not m.owner;
  if u.id is null then raise exception '회원을 찾을 수 없습니다.';end if;
  select * into b from gp.partner g where g.member=u.id;
  if b.staff is null then
   no:='P'||lpad(nextval('gp.partner_no')::text,4,'0');
   insert into gp.tm_staff(id,label,contact_phone,contact_email) values(no,coalesce(nullif(left(trim(u.name),30),''),no),gp.sales_digits(u.phone),u.email);
   insert into gp.partner(staff,member,name,phone) values(no,u.id,left(trim(u.name),30),gp.sales_digits(u.phone)) returning * into b;
  end if;
  return gp.partner_call('on',jsonb_build_object('staff',b.staff),sid);
 elsif op in ('on','off','percent') then
  select * into b from gp.partner g where case when p->>'member' is not null then g.member=(p->>'member')::uuid else g.staff=p->>'staff' end for update;
  if b.staff is null then if op='off' then return '{"ok":true}';end if;raise exception '파트너를 찾을 수 없습니다.';end if;
  if op='percent' then
   if coalesce(p->>'percent','') not in ('','2','3') then raise exception '세율을 확인해 주세요.';end if;
   update gp.partner g set percent=nullif(p->>'percent','')::numeric where g.staff=b.staff;
  elsif op='on' then
   update gp.partner g set state='on',decided=now() where g.staff=b.staff;update gp.tm_staff g set left_on=null where g.id=b.staff;
   if not exists(select 1 from gp.sales_link g where g.staff=b.staff and g.lead is null and g.active) then
    select string_agg(substr(alphabet,get_byte(v.b,i)%31+1,1),'') into code from (select extensions.gen_random_bytes(8) b) v,generate_series(0,7) i;
    insert into gp.sales_link(code,staff) values(code,b.staff);
   end if;
  else -- 오늘까지의 결제는 적립하고, 내일부터의 결제는 적립하지 않는다. 쌓인 금액은 그대로 정산한다.
   update gp.partner g set state='off',decided=now() where g.staff=b.staff;update gp.tm_staff g set left_on=gp.sales_kst() where g.id=b.staff;
   update gp.sales_link g set active=false where g.staff=b.staff and g.active;
  end if;
  perform gp.sales_note(u.id,case op when 'on' then '파트너 등록' when 'off' then '파트너 종료' else '파트너 세율' end,b.staff,coalesce(p->>'percent','-'),jsonb_build_object('state',b.state,'percent',b.percent),null);
  return jsonb_build_object('ok',true,'member',b.member,'name',b.name,'email',(select m.email from gp.members m where m.id=b.member and m.active),'was',b.state);
 elsif op='paid' then -- 이체한 뒤 한 번 누르면 확정과 지급 기록을 함께 남긴다
  select * into x from gp.sales_statement g where g.id=(p->>'id')::bigint and left(g.staff,1)='P';
  if x.id is null then raise exception '정산서를 확인하세요.';end if;
  if x.state='draft' then r:=public.gp_sales('confirm',jsonb_build_object('id',x.id,'reason','파트너 정산'),sid,'');end if;
  if x.net>0 then r:=public.gp_sales('pay',jsonb_build_object('id',x.id,'amount',x.net-(select coalesce(sum(amount),0) from gp.sales_payout where statement=x.id),'date',coalesce(nullif(p->>'date',''),gp.sales_kst()::text),'reason','계좌 이체'),sid,'');end if;
  return jsonb_build_object('ok',true,'net',x.net,'period',x.period,'email',(select m.email from gp.partner g join gp.members m on m.id=g.member and m.active where g.staff=x.staff));
 elsif op='tax' then -- 세무사에게 줄 자료: 그 기간에 실제로 보낸 돈. 나누어 보냈으면 세금도 그만큼 나눈다
  if coalesce(p->>'month','') ~ '^20\d\d-(0[1-9]|1[0-2])$' then f:=(p->>'month'||'-01')::date;t:=(f+interval '1 month')::date;
  elsif coalesce(p->>'year','') ~ '^20\d\d$' then f:=(p->>'year'||'-01-01')::date;t:=(f+interval '1 year')::date;
  else raise exception '달이나 해를 골라 주세요.';end if;
  return jsonb_build_object('rows',coalesce((select jsonb_agg(jsonb_build_object('staff',q.staff,'name',coalesce(nullif(g.name,''),s.label),'partner',g.staff is not null,'kind',coalesce(g.kind,'person'),'phone',coalesce(nullif(g.phone,''),s.contact_phone),'bizNo',coalesce(g.biz_no,''),'bizName',coalesce(g.biz_name,''),
    'bank',trim(coalesce(g.bank,'')||' '||coalesce(g.account,'')||' '||coalesce(g.holder,'')),
    'period',q.period,'on',q.paid_on,'net',q.amount,'tax',q.tax_to-q.tax_from,'local',q.local_to-q.local_from,'gross',q.amount+q.tax_to-q.tax_from+q.local_to-q.local_from) order by q.paid_on,q.id)
   from (select o.id,y.staff,y.period,o.paid_on,o.amount,y.tax*o.upto/y.net tax_to,y.tax*(o.upto-o.amount)/y.net tax_from,y.local_tax*o.upto/y.net local_to,y.local_tax*(o.upto-o.amount)/y.net local_from
    from (select z.*,sum(z.amount) over(partition by z.statement order by z.id)::bigint upto from gp.sales_payout z) o join gp.sales_statement y on y.id=o.statement where o.paid_on>=f and o.paid_on<t) q
   join gp.tm_staff s on s.id=q.staff left join gp.partner g on g.staff=q.staff),'[]'));
 end if;
 return '{"error":"지원하지 않는 작업입니다."}';
end $$;

do $$ declare t text; f regprocedure; begin
 foreach t in array array['partner','partner_rule'] loop execute format('alter table gp.%I enable row level security',t);execute format('revoke all on gp.%I from public,anon,authenticated',t);end loop;
 revoke all on sequence gp.partner_no from public,anon,authenticated;
 for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='gp' and p.proname like 'partner\_%' loop execute format('revoke all on function %s from public,anon,authenticated',f);end loop;
end $$;
commit;

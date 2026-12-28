-- 직원 영업 링크 · 고객 담당자 · 인센티브 장부 · 월 정산
-- 운영 DB에는 아직 적용하지 않았다. 대표 승인 후 적용한다. 되돌리기는 db/sales_rollback.sql
-- 기존 가입 함수(gp_call), 카카오 함수, 주문 저장 함수(gp_studio_live_store)는 고치지 않는다.
-- 인센티브율과 직원 정보는 이 파일에 적지 않는다. 적용 후 관리자 화면에서 넣는다.
begin;
alter table gp.tm_staff add column contact_phone text not null default '', add column contact_email text not null default '', add column left_on date;
alter table gp.tm_lead add column staff text references gp.tm_staff;
do $$ declare only_one text; begin
 -- 지금은 TM 화면이 직원 한 명용이다. 직원이 한 명이면 기존 업체를 모두 그 직원 담당으로 둔다.
 select min(id) into only_one from gp.tm_staff having count(*)=1;
 if only_one is not null then
  update gp.tm_lead set staff=only_one;
  execute format('alter table gp.tm_lead alter staff set default %L',only_one);
 end if;
end $$;

create table gp.sales_link(
 code text primary key check(code ~ '^[a-hj-kmnp-z2-9]{8}$'), staff text not null references gp.tm_staff,
 lead uuid references gp.tm_lead, active boolean not null default true,
 hits int not null default 0, last timestamptz, made timestamptz not null default now());
create unique index sales_link_basic on gp.sales_link(staff) where lead is null and active;
create unique index sales_link_lead on gp.sales_link(staff,lead) where lead is not null;
create table gp.sales_click(
 digest bytea primary key, code text not null references gp.sales_link, staff text not null references gp.tm_staff,
 lead uuid, made timestamptz not null default clock_timestamp(), seen date not null, request text unique, used uuid,
 source text not null default 'direct', host text not null default '', mobile boolean not null default false); -- 처음 누른 경로. 전체 주소와 IP는 받지 않는다
create index sales_click_made on gp.sales_click(made);
create index sales_click_staff on gp.sales_click(staff,made);
create table gp.sales_visit(staff text not null references gp.tm_staff, day date not null, source text not null, clicks int not null default 0, primary key(staff,day,source));
create table gp.sales_owner(
 member uuid primary key references gp.members(id) on delete cascade, staff text not null references gp.tm_staff,
 state text not null check(state in ('active','review','rejected')), via text not null check(via in ('link','request','phone','manual')),
 why text not null default '', lead uuid, at timestamptz not null default now(), source text not null default '', host text not null default '');
create index sales_owner_staff on gp.sales_owner(staff,at);
create table gp.sales_policy(
 id int generated always as identity primary key, staff text references gp.tm_staff, starts timestamptz not null,
 low int not null check(low between 0 and 100), high int not null check(high between 0 and 100), upto int not null check(upto>=0),
 again int not null check(again between 0 and 100), vat boolean not null, days int not null check(days between 1 and 180), made timestamptz not null default now());
-- first: 최초 계약으로 세는 상품, cost: 외주비를 확인한 뒤 적립, active: 인센티브 대상
create table gp.sales_product(name text primary key, first boolean not null, cost boolean not null, active boolean not null default true);
insert into gp.sales_product(name,first,cost) values
 ('홈페이지',true,false),('쇼핑몰',true,false),('랜딩페이지',true,false),('로고',true,true),('상세페이지',true,true),('영상',true,true),
 ('메뉴 사진',false,false),('플레이스',false,false),('유지관리',false,false),('월 관리',false,false),('추가 기능',false,false),('광고',false,true);
create table gp.sales_payment(
 seq bigint generated always as identity unique, key text primary key, receipt text not null, member uuid not null, shop text not null default '',
 product text not null, amount bigint not null check(amount>0), refunded bigint not null default 0, cost bigint check(cost>=0), manual_cost boolean not null default false,
 paid_at timestamptz not null, staff text references gp.tm_staff, kind text check(kind in ('first','repeat')), nth int, rate int, vat boolean,
 state text not null default 'none' check(state in ('none','hold','done','void')), why text not null default '');
create index sales_payment_member on gp.sales_payment(member,seq);
create index sales_payment_staff on gp.sales_payment(staff,state);
create table gp.sales_refund(key text primary key, payment text not null references gp.sales_payment, amount bigint not null check(amount>0), at timestamptz not null);
create table gp.sales_ledger(
 id bigint generated always as identity primary key, staff text not null references gp.tm_staff, payment text references gp.sales_payment,
 refund text unique references gp.sales_refund, kind text not null check(kind in ('first','repeat','refund','cost','adjust')),
 rate int, points bigint not null, at timestamptz not null, period date not null, reason text not null default '', actor text not null default '자동',
 made timestamptz not null default clock_timestamp());
create unique index sales_ledger_once on gp.sales_ledger(payment) where kind in ('first','repeat');
create index sales_ledger_period on gp.sales_ledger(staff,period);
create table gp.sales_statement(
 id bigint generated always as identity primary key, staff text not null references gp.tm_staff, period date not null,
 plus bigint not null, minus bigint not null, carry_in bigint not null, payable bigint not null, carry_out bigint not null,
 tax bigint not null, local_tax bigint not null, net bigint not null,
 state text not null default 'draft' check(state in ('draft','confirmed','held','paid')), note text not null default '', confirmed timestamptz,
 made timestamptz not null default now(), unique(staff,period));
create table gp.sales_payout(id bigint generated always as identity primary key, statement bigint not null references gp.sales_statement, amount bigint not null check(amount<>0), paid_on date not null, memo text not null, made timestamptz not null default now());
-- 프리랜서(인적용역) 원천징수. 소득세법 개정으로 2027-01-01 지급분부터 3% -> 2%. 지방소득세는 소득세의 10%.
create table gp.sales_tax(starts date primary key, percent numeric not null);
insert into gp.sales_tax values('2000-01-01',3),('2027-01-01',2);
create table gp.sales_audit(id bigint generated always as identity primary key, act text not null, target text not null, reason text not null, before jsonb, after jsonb, actor uuid, at timestamptz not null default clock_timestamp());
create table gp.sales_error(id bigint generated always as identity primary key, src text not null, msg text not null, at timestamptz not null default clock_timestamp());

-- 장부와 변경 이력은 고치거나 지울 수 없다. 틀린 것은 새 줄로 바로잡는다.
create function gp.sales_frozen() returns trigger language plpgsql set search_path='' as $$begin raise exception '장부 기록은 고치거나 지울 수 없습니다.';end $$;
create trigger frozen before update or delete on gp.sales_ledger for each row execute function gp.sales_frozen();
create trigger frozen before update or delete on gp.sales_audit for each row execute function gp.sales_frozen();
create trigger frozen before update or delete on gp.sales_payout for each row execute function gp.sales_frozen();

create function gp.sales_kst() returns date language sql stable set search_path='' as $$ select (now() at time zone 'Asia/Seoul')::date $$;
-- 한국시간 20일 0시부터 다음 달 19일 끝까지가 한 달. 돌려주는 값은 정산 지급일(20일).
create function gp.sales_payday(t timestamptz) returns date language sql immutable set search_path='' as $$
 select (date_trunc('month',(t at time zone 'Asia/Seoul')-interval '19 days')+interval '1 month 19 days')::date $$;
-- 이미 정산서가 나온 달에는 더 넣지 않고 다음 달로 보낸다.
create function gp.sales_period(s text,t timestamptz) returns date language plpgsql stable set search_path='' as $$
declare d date:=gp.sales_payday(t);
begin
 if exists(select 1 from gp.sales_statement where staff=s and period>=d) then
  d:=greatest(d,gp.sales_payday(now()));
  while exists(select 1 from gp.sales_statement where staff=s and period>=d) loop d:=(d+interval '1 month')::date;end loop;
 end if;
 return d;
end $$;
-- 결제액에서 환불액과 외주비를 빼고, 부가세 포함가면 1.1로 나눈 뒤 비율을 곱한다. 원 미만은 버린다.
create function gp.sales_points(amount bigint,refunded bigint,cost bigint,rate int,vat boolean) returns bigint language sql immutable set search_path='' as $$
 select case when vat then greatest(amount-refunded-coalesce(cost,0),0)*10*rate/1100 else greatest(amount-refunded-coalesce(cost,0),0)*rate/100 end $$;
create function gp.sales_digits(t text) returns text language sql immutable set search_path='' as $$ select regexp_replace(coalesce(t,''),'[^0-9]','','g') $$;
create function gp.sales_rule(s text,t timestamptz) returns gp.sales_policy language sql stable set search_path='' as $$
 select * from gp.sales_policy where (staff=s or staff is null) and starts<=t order by (staff is null),starts desc,id desc limit 1 $$;

-- 결제 한 건의 담당자, 신규·반복, 적용률을 정하고 장부에 적는다. 같은 결제는 몇 번을 불러도 한 번만 적립된다.
create function gp.sales_record(k text) returns void language plpgsql security definer set search_path='' as $$
declare p gp.sales_payment; o gp.sales_owner; s gp.tm_staff; rule gp.sales_policy; item gp.sales_product; old gp.sales_payment; n int;
begin
 select * into p from gp.sales_payment where key=k for update;
 if p.state in ('done','void') then return;end if;
 select * into o from gp.sales_owner where member=p.member and state<>'rejected';
 if o.member is null then update gp.sales_payment set state='none',why='담당자 없음' where key=k;return;end if;
 select * into s from gp.tm_staff where id=coalesce(p.staff,o.staff) for update; -- 직원별로 한 건씩 차례대로
 if (p.paid_at at time zone 'Asia/Seoul')::date>s.left_on then update gp.sales_payment set state='none',why='퇴사일 이후 결제' where key=k;return;end if;
 if p.refunded>=p.amount then update gp.sales_payment set state='void',why='전액 환불' where key=k;return;end if;
 if o.state='review' then update gp.sales_payment set state='hold',why='담당자 확인' where key=k;return;end if;
 select * into item from gp.sales_product where name=p.product;
 if item.name is null then update gp.sales_payment set state='hold',why='상품 확인',staff=s.id where key=k;return;end if;
 if not item.active then update gp.sales_payment set state='none',why='지급 제외 상품' where key=k;return;end if;
 if p.kind is null then
  rule:=gp.sales_rule(s.id,p.paid_at);
  if rule.id is null then update gp.sales_payment set state='hold',why='인센티브율 없음',staff=s.id where key=k;return;end if;
  if item.first and not exists(select 1 from gp.sales_payment x join gp.sales_product i on i.name=x.product and i.first where x.member=p.member and x.seq<p.seq and x.refunded<x.amount) then
   -- 전액 환불했던 고객이 다시 결제하면 처음 순번과 적용률을 그대로 쓴다.
   select * into old from gp.sales_payment x where x.member=p.member and x.seq<p.seq and x.kind='first' and x.staff=s.id order by x.seq limit 1;
   if old.key is not null then p.nth:=old.nth;p.rate:=old.rate;
   else
    select count(distinct member) into n from gp.sales_payment where staff=s.id and kind='first' and refunded<amount;
    p.nth:=n+1;p.rate:=case when p.nth<=rule.upto then rule.low else rule.high end;
   end if;
   p.kind:='first';
  else p.kind:='repeat';p.nth:=null;p.rate:=rule.again;end if;
  p.vat:=rule.vat;
  update gp.sales_payment set staff=s.id,kind=p.kind,nth=p.nth,rate=p.rate,vat=p.vat where key=k;
 end if;
 if item.cost and p.cost is null then update gp.sales_payment set state='hold',why='외주비 확인' where key=k;return;end if;
 update gp.sales_payment set state='done',why='' where key=k;
 insert into gp.sales_ledger(staff,payment,kind,rate,points,at,period)
 values(s.id,k,p.kind,p.rate,gp.sales_points(p.amount,p.refunded,p.cost,p.rate,p.vat),p.paid_at,gp.sales_period(s.id,p.paid_at)) on conflict do nothing;
end $$;
-- 환불이나 외주비 변경 뒤 남아야 할 포인트를 다시 구해 차액만 새 줄로 적는다.
create function gp.sales_settle(k text,cause text,ref text,t timestamptz,why text,who text) returns void language plpgsql security definer set search_path='' as $$
declare p gp.sales_payment; diff bigint;
begin
 select * into p from gp.sales_payment where key=k for update;
 if p.state='hold' then
  if p.refunded>=p.amount then update gp.sales_payment set state='void',why='전액 환불' where key=k;end if;return;
 elsif p.state<>'done' then return;end if;
 perform 1 from gp.tm_staff where id=p.staff for update;
 select gp.sales_points(p.amount,p.refunded,p.cost,p.rate,p.vat)-coalesce(sum(points),0) into diff from gp.sales_ledger where payment=k;
 if diff=0 and cause='cost' then return;end if;
 insert into gp.sales_ledger(staff,payment,refund,kind,rate,points,at,period,reason,actor)
 values(p.staff,k,ref,cause,p.rate,diff,t,gp.sales_period(p.staff,t),why,who) on conflict do nothing;
end $$;
create function gp.sales_back(k text,ref text,won bigint,t timestamptz) returns void language plpgsql security definer set search_path='' as $$
begin
 insert into gp.sales_refund values(ref,k,won,t) on conflict do nothing;
 if found then
  update gp.sales_payment set refunded=least(amount,refunded+won) where key=k;
  perform gp.sales_settle(k,'refund',ref,t,'고객 환불','자동');
 end if;
end $$;
-- 주문 저장소의 한 줄에서 결제와 환불을 읽는다. 여기 적힌 종류가 아니면 장부에 들어오지 않는다(ME, 고객 쇼핑몰 거래 제외).
create function gp.sales_take(part text,id text,o jsonb) returns void language plpgsql security definer set search_path='' as $$
declare b jsonb; r jsonb; i int; k text; n bigint; prev bigint; p gp.sales_payment; who text:=coalesce(o->>'shop','');
begin
 if coalesce(o->>'test','')='true' or o->>'email' like '%@example.invalid' then return;end if;
 if part='orders' and o->>'kind'='service' and coalesce(o->>'paid','false')<>'false' then
  n:=case when o->>'production' is not null and coalesce(o#>>'{production,outside}','')~'^[0-9]+$' then (o#>>'{production,outside}')::bigint end;
  insert into gp.sales_payment(key,receipt,member,shop,product,amount,cost,paid_at) values(id,id,(o->>'uid')::uuid,who,o->>'service',(o#>>'{quote,price}')::bigint,n,(o->>'paid')::timestamptz) on conflict do nothing;
  if found then perform gp.sales_record(id);end if;
  select * into p from gp.sales_payment where key=id;
  if not p.manual_cost and n is not null and n is distinct from p.cost then
   update gp.sales_payment set cost=n where key=id;
   if p.why='외주비 확인' then perform gp.sales_record(id);else perform gp.sales_settle(id,'cost',null,clock_timestamp(),'외주비 '||n||'원 반영','자동');end if;
  end if;
  for r,i in select value,ordinality from jsonb_array_elements(coalesce(o->'refundHistory','[]')) with ordinality loop
   perform gp.sales_back(id,id||':refund:'||i,(r->>'amount')::bigint,(r->>'date')::timestamptz);
  end loop;
  for b in select value from jsonb_array_elements(coalesce(o#>'{plan,bills}','[]')) loop
   k:=id||':bill:'||(b->>'reference');
   insert into gp.sales_payment(key,receipt,member,shop,product,amount,paid_at) values(k,id,(o->>'uid')::uuid,who,'월 관리',(b->>'price')::bigint,clock_timestamp()) on conflict do nothing;
   if found then perform gp.sales_record(k);end if;
   for r,i in select value,ordinality from jsonb_array_elements(coalesce(b->'refunds','[]')) with ordinality loop
    perform gp.sales_back(k,k||':refund:'||i,(r->>'amount')::bigint,(r->>'date')::timestamptz);
   end loop;
  end loop;
 elsif part='creditOrders' and coalesce(o->>'paid','false')='true' and coalesce(o->>'price','')~'^[1-9][0-9]*$' then
  insert into gp.sales_payment(key,receipt,member,shop,product,amount,paid_at) values(id,id,(o->>'uid')::uuid,who,'메뉴 사진',(o->>'price')::bigint,(o->>'paidAt')::timestamptz) on conflict do nothing;
  if found then perform gp.sales_record(id);end if;
  n:=coalesce((o->>'refunded')::bigint,0);
  select coalesce(sum(amount),0) into prev from gp.sales_refund where payment=id;
  if n>prev then perform gp.sales_back(id,id||':refund:'||n,n-prev,clock_timestamp());end if;
 end if;
end $$;
-- 장부에 문제가 생겨도 대표의 입금 확인은 막지 않는다. 오류를 적어 두고 매일 밤 다시 맞춘다.
create function gp.sales_watch() returns trigger language plpgsql security definer set search_path='' as $$
begin
 begin perform gp.sales_take(new.category,new.identity_key,new.body);
 exception when others then insert into gp.sales_error(src,msg) values(new.identity_key,left(sqlerrm,300));end;
 return new;
end $$;
create trigger sales_watch after insert or update on public.gp_studio_live_rows for each row when (new.category in ('orders','creditOrders')) execute function gp.sales_watch();

-- 유입표로 새 회원에게 담당자를 연결한다. 클릭하기 전에 이미 가입한 회원은 연결하지 않는다.
create function gp.sales_bind(u uuid,c gp.sales_click,via text) returns text language plpgsql security definer set search_path='' as $$
declare m gp.members; s gp.tm_staff; why text:=''; tel text; k text;
begin
 select * into m from gp.members where id=u and active and not owner;
 select * into s from gp.tm_staff where id=c.staff and (left_on is null or left_on>=gp.sales_kst());
 if m.id is null or s.id is null or exists(select 1 from gp.sales_owner where member=u) or m.created<c.made then return 'skip';end if;
 tel:=gp.sales_digits(m.phone);
 if lower(m.email)=lower(nullif(trim(s.contact_email),'')) or (length(tel)>=9 and tel=gp.sales_digits(s.contact_phone)) then why:='직원 본인 정보와 같음';
 elsif length(tel)>=9 and exists(select 1 from gp.members x where x.id<>u and x.created<m.created and gp.sales_digits(x.phone)=tel) then why:='같은 전화번호로 먼저 가입한 회원이 있음';end if;
 insert into gp.sales_owner(member,staff,state,via,why,lead,source,host) values(u,s.id,case when why='' then 'active' else 'review' end,via,why,c.lead,c.source,c.host) on conflict do nothing;
 update gp.sales_click set used=u where digest=c.digest;
 for k in select t.key from gp.sales_payment t where t.member=u and t.state='none' and t.why='담당자 없음' and t.paid_at>=c.made order by t.seq loop perform gp.sales_record(k);end loop;
 return 'done';
end $$;
-- 비회원으로 신청한 고객이 나중에 회원과 연결되면 그때 담당자를 붙인다.
create function gp.sales_claimed() returns trigger language plpgsql security definer set search_path='' as $$
declare c gp.sales_click;
begin
 begin
  select * into c from gp.sales_click where request=new.receipt and used is null;
  if c.digest is not null then perform gp.sales_bind(new.member,c,'request');end if;
 exception when others then insert into gp.sales_error(src,msg) values(new.receipt,left(sqlerrm,300));end;
 return new;
end $$;
create trigger sales_claimed after update of member on gp.requests for each row when (new.member is not null and old.member is null) execute function gp.sales_claimed();

-- 19일에 끝난 달의 정산서를 만든다. 여러 번 실행해도 직원별 한 장이고, 실행을 놓친 날이 있어도 다음 실행 때 만든다.
create function gp.sales_close() returns int language plpgsql security definer set search_path='' as $$
declare r record; a bigint; b bigint; c bigint; pay bigint; t bigint; l bigint; made int:=0;
begin
 for r in select distinct g.staff,g.period from gp.sales_ledger g where g.period<=gp.sales_kst() and not exists(select 1 from gp.sales_statement x where x.staff=g.staff and x.period=g.period) order by g.period,g.staff loop
  perform 1 from gp.tm_staff where id=r.staff for update;
  if exists(select 1 from gp.sales_statement where staff=r.staff and period=r.period) then continue;end if;
  select coalesce(sum(points) filter(where points>0),0),coalesce(sum(points) filter(where points<0),0) into a,b from gp.sales_ledger where staff=r.staff and period=r.period;
  select coalesce((select carry_out from gp.sales_statement where staff=r.staff and period<r.period order by period desc limit 1),0) into c;
  pay:=greatest(a+b+c,0);
  select floor(pay*percent/1000)*10 into t from gp.sales_tax where starts<=r.period order by starts desc limit 1; -- 10원 미만 버림
  l:=t/100*10;
  insert into gp.sales_statement(staff,period,plus,minus,carry_in,payable,carry_out,tax,local_tax,net) values(r.staff,r.period,a,b,c,pay,least(a+b+c,0),t,l,pay-t-l);
  made:=made+1;
 end loop;
 return made;
end $$;
create function gp.sales_night() returns void language plpgsql security definer set search_path='' as $$
declare r record;
begin
 for r in select category,identity_key,body from public.gp_studio_live_rows where category in ('orders','creditOrders') order by seq loop
  begin perform gp.sales_take(r.category,r.identity_key,r.body);
  exception when others then
   if not exists(select 1 from gp.sales_error where src=r.identity_key and at>now()-interval '20 hours') then insert into gp.sales_error(src,msg) values(r.identity_key,left(sqlerrm,300));end if;end;
 end loop;
 perform gp.sales_close();
 delete from gp.sales_click where made<now()-interval '180 days' or (used is not null and made<now()-interval '40 days');
end $$;

create function gp.sales_status(state text,points bigint,kind text) returns text language sql immutable set search_path='' as $$
 select case when kind in ('refund','cost') then '취소 및 차감' when state is null then '적립 완료' when state='draft' then '정산 예정' when state='confirmed' then '정산 확정' when state='held' then '지급 보류' else '지급 완료' end $$;
create function gp.sales_rows(s text,a date,b date) returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(q order by at desc,id desc),'[]') from (
  select g.id,g.at,g.kind,g.rate,g.points,g.period,g.reason,p.shop,p.receipt,p.product,p.amount,p.nth,coalesce(x.state,'open') "stage",gp.sales_status(x.state,g.points,g.kind) status
  from gp.sales_ledger g left join gp.sales_payment p on p.key=g.payment left join gp.sales_statement x on x.staff=g.staff and x.period=g.period
  where g.staff=s and (g.at at time zone 'Asia/Seoul')::date between a and b limit 3000) q $$;
create function gp.sales_holds(s text) returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('key',p.key,'at',p.paid_at,'shop',p.shop,'receipt',p.receipt,'product',p.product,'amount',p.amount,'kind',p.kind,'rate',p.rate,'why',p.why,'cost',p.cost,
  'staff',coalesce(p.staff,o.staff)) order by p.seq),'[]') from gp.sales_payment p left join gp.sales_owner o on o.member=p.member where p.state='hold' and (s is null or coalesce(p.staff,o.staff)=s) $$;
create function gp.sales_sheet(i bigint,s text) returns jsonb language sql stable security definer set search_path='' as $$
 select to_jsonb(x)||jsonb_build_object('label',t.label,'from',(x.period-interval '1 month')::date,'to',x.period-1,'paid',coalesce((select sum(amount) from gp.sales_payout where statement=x.id),0),
  'payouts',coalesce((select jsonb_agg(jsonb_build_object('id',id,'amount',amount,'date',paid_on,'memo',memo) order by id) from gp.sales_payout where statement=x.id),'[]'),
  'items',coalesce((select jsonb_agg(jsonb_build_object('at',g.at,'kind',g.kind,'rate',g.rate,'points',g.points,'reason',g.reason,'shop',p.shop,'receipt',p.receipt,'product',p.product,'amount',p.amount) order by g.at,g.id) from gp.sales_ledger g left join gp.sales_payment p on p.key=g.payment where g.staff=x.staff and g.period=x.period),'[]'))
 from gp.sales_statement x join gp.tm_staff t on t.id=x.staff where x.id=i and (s is null or x.staff=s) $$;
create function gp.sales_summary(s text) returns jsonb language plpgsql stable security definer set search_path='' as $$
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
   'started',(select count(*) from gp.sales_owner w where w.staff=s and w.state<>'rejected' and exists(select 1 from public.gp_studio_live_rows r where r.category='orders' and r.body->>'uid'=w.member::text and r.body->>'kind' in ('site','service'))),
   'paid',(select count(*) from gp.sales_owner w where w.staff=s and w.state<>'rejected' and exists(select 1 from gp.sales_payment p where p.member=w.member and p.refunded<p.amount))));
end $$;
create function gp.sales_customers(s text) returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(q order by joined desc),'[]') from (
  select w.member id,m.shop,m.name,m.phone,w.at joined,w.state,w.via,coalesce(nullif(w.source,''),w.via) source,w.host,l.data->>'call' "call",l.data->>'next' "next",l.data->>'deal' deal,coalesce(l.data->>'memo','') memo,
   (select coalesce(sum(p.amount-p.refunded),0) from gp.sales_payment p where p.member=w.member) spent,
   case when exists(select 1 from gp.sales_payment p where p.member=w.member and p.refunded<p.amount) then '결제 완료'
    when exists(select 1 from public.gp_studio_live_rows r where r.category='orders' and r.body->>'uid'=w.member::text and r.body->>'kind'='service' and r.body->>'status' in ('입금 대기','견적 제안','시안 선택','신청 접수')) then '미결제'
    when exists(select 1 from public.gp_studio_live_rows r where r.category='orders' and r.body->>'uid'=w.member::text and r.body->>'kind'='site') then '제작 중' else '가입' end stage
  from gp.sales_owner w join gp.members m on m.id=w.member left join gp.tm_lead l on l.staff=w.staff and (l.id=w.lead or (w.lead is null and l.phone=gp.sales_digits(m.phone)))
  where w.staff=s and w.state<>'rejected') q $$;
-- 유입 경로별 클릭, 가입, 결제. 가입과 결제는 그 기간에 연결된 고객을 기준으로 센다. s가 비면 전체 직원.
create function gp.sales_sources(s text,a date,b date) returns jsonb language sql stable security definer set search_path='' as $$
 with v as (select source,sum(clicks) n from gp.sales_visit where (s is null or staff=s) and day between a and b group by 1),
 w as (select o.member,o.staff,case when o.via in ('link','request') then coalesce(nullif(o.source,''),'direct') else o.via end source,
   (select coalesce(sum(p.amount-p.refunded),0) from gp.sales_payment p where p.member=o.member and p.staff=o.staff) spent
  from gp.sales_owner o where (s is null or o.staff=s) and o.state<>'rejected' and (o.at at time zone 'Asia/Seoul')::date between a and b),
 g as (select source,count(*) n,count(*) filter(where spent>0) paid,sum(spent) spent from w group by 1)
 select jsonb_build_object(
  'rows',coalesce((select jsonb_agg(jsonb_build_object('source',coalesce(v.source,g.source),'clicks',coalesce(v.n,0),'joined',coalesce(g.n,0),'paid',coalesce(g.paid,0),'spent',coalesce(g.spent,0)) order by coalesce(v.n,0) desc,coalesce(g.n,0) desc,coalesce(v.source,g.source)) from v full join g on g.source=v.source),'[]'),
  'days',coalesce((select jsonb_agg(jsonb_build_object('day',day,'clicks',n) order by day) from (select day,sum(clicks) n from gp.sales_visit where (s is null or staff=s) and day between a and b group by 1) q),'[]'),
  'recent',coalesce((select jsonb_agg(jsonb_build_object('at',q.made,'source',q.source,'host',q.host,'mobile',q.mobile,'staff',q.staff,'lead',l.data->>'name','shop',case when o.member is not null then m.shop end,
    'state',case when o.member is null and q.request is not null then '신청' when o.member is null then '방문' when exists(select 1 from gp.sales_payment p where p.member=o.member and p.staff=o.staff and p.refunded<p.amount) then '결제' else '가입' end) order by q.made desc)
   from (select * from gp.sales_click c where (s is null or c.staff=s) and (c.made at time zone 'Asia/Seoul')::date between a and b order by c.made desc limit 60) q
   left join gp.tm_lead l on l.id=q.lead left join gp.sales_owner o on o.member=q.used and o.staff=q.staff and o.state<>'rejected' left join gp.members m on m.id=o.member),'[]')) $$;
create function gp.sales_note(who uuid,act text,target text,why text,a jsonb,b jsonb) returns void language sql security definer set search_path='' as $$
 insert into gp.sales_audit(act,target,reason,before,after,actor) values(act,target,why,a,b,who) $$;

create function public.gp_sales(op text,p jsonb,sid text,staff text) returns jsonb language plpgsql security definer set search_path='' as $$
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
  elsif op='customers' then return jsonb_build_object('rows',gp.sales_customers(me.id),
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
 elsif op='customers' then return jsonb_build_object('rows',gp.sales_customers(p->>'staff'));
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

do $$ declare t text; f regprocedure; begin
 for t in select tablename from pg_tables where schemaname='gp' and tablename like 'sales\_%' loop
  execute format('alter table gp.%I enable row level security',t);execute format('revoke all on gp.%I from public,anon,authenticated',t);
 end loop;
 for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace where (n.nspname='gp' and p.proname like 'sales\_%') or (n.nspname='public' and p.proname='gp_sales') loop
  execute format('revoke all on function %s from public,anon,authenticated',f);
 end loop;
end $$;
grant execute on function public.gp_sales(text,jsonb,text,text) to service_role;
-- 이미 있던 결제를 결제 목록에만 옮겨 둔다. 담당자가 없으므로 적립은 생기지 않는다.
select gp.sales_night();
-- 한국시간 매일 0시 5분. 20일에는 전날 끝난 달의 정산서가 만들어진다.
do $$ begin
 if exists(select 1 from pg_extension where extname='pg_cron') then perform cron.schedule('gp_sales_daily','5 15 * * *','select gp.sales_night()');end if;
end $$;
commit;

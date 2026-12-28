-- 카드 결제가 인센티브 장부로 이어지는지 확인한다. pay/sales-dump.mjs 가 만든 주문(:dump)을 운영과 같은 표에 넣는다.
\set ON_ERROR_STOP 1
create temp table d as select :'dump'::jsonb j;
insert into gp.tm_staff(id,label) values('8301','카드') on conflict do nothing;
insert into gp.members(email,name,shop) values('card@t.kr','카드','카드가게');
insert into gp.sales_owner(member,staff,state,via) select id,'8301','active','link' from gp.members where email='card@t.kr';
create temp table step as select e.ordinality n,e.value->>'step' label,e.value->'rows' rows from d,jsonb_array_elements(j) with ordinality e;
do $$
declare s record;x jsonb;u uuid:=(select id from gp.members where email='card@t.kr');sum bigint;want bigint;
begin
 insert into gp.sales_policy(staff,low,high,upto,again,vat,days,starts) values('8301',40,50,50,20,true,30,now()-interval '1 day');
 for s in select * from step order by n loop
  for x in select * from jsonb_array_elements(s.rows) loop
   insert into public.gp_studio_live_rows(category,identity_key,body,seq) overriding system value values(x->>'cat',x->>'id',jsonb_set(x->'body','{uid}',to_jsonb(u::text)),-9000-(select count(*) from public.gp_studio_live_rows))
   on conflict(category,identity_key) do update set body=excluded.body;
  end loop;
  select coalesce(sum(points),0) into sum from gp.sales_ledger where staff='8301';
  want:=case s.label when '홈페이지 카드 결제' then 36000 when '같은 결제 다시 알림' then 36000 when '월 관리 자동결제' then 36000+3618 when '월 관리 카드 취소' then 36000 when '홈페이지 카드 취소' then 0 when '메뉴 사진 카드 결제' then 3618 end;
  assert sum=want,s.label||': '||sum||' / '||want;
 end loop;
 assert not exists(select 1 from gp.sales_error),(select string_agg(msg,',') from gp.sales_error);
end $$;
select 'PASS 카드 결제, 자동결제, 취소가 인센티브 장부에 반영';

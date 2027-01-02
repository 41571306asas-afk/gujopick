-- db/partners.sql 되돌리기. 파트너 장부가 한 줄이라도 있으면 멈춘다. 그때는 장부를 내려받고 어떻게 남길지 먼저 정한다.
-- db/staff_rollback.sql 보다 먼저 실행한다.
begin;
do $$ begin
 if exists(select 1 from gp.sales_ledger where left(staff,1)='P') or exists(select 1 from gp.sales_statement where left(staff,1)='P') then raise exception '파트너 장부가 있어 되돌리지 않습니다.';end if;
end $$;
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
 for j in reverse array_length(jobs,1)..1 loop
  fn:=pg_get_functiondef(jobs[j][1]::regprocedure);
  if array_length(string_to_array(fn,jobs[j][3]),1)<>2 then raise exception '% 에서 고칠 곳을 찾지 못했습니다: %',jobs[j][1],left(jobs[j][3],80);end if;
  execute replace(fn,jobs[j][3],jobs[j][2]);
 end loop;
 fn:=pg_get_functiondef('gp.sales_sources(text,date,date)'::regprocedure);
 fn:=regexp_replace(fn,'\(s is null and left\(((?:[a-z]\.)?staff),1\)<>''P'' or \1=s\)','(s is null or \1=s)','g');
 execute fn;
end $patch$;
do $$ declare f regprocedure; begin
 for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='gp' and p.proname like 'partner\_%' loop execute 'drop function '||f;end loop;
end $$;
delete from gp.sales_owner where left(staff,1)='P';
delete from gp.sales_click where left(staff,1)='P';
delete from gp.sales_visit where left(staff,1)='P';
delete from gp.sales_link where left(staff,1)='P';
update gp.sales_payment set giver=null where giver is not null;
alter table gp.sales_payment drop column way, drop column giver;
alter table gp.sales_ledger drop constraint sales_ledger_kind_check;
alter table gp.sales_ledger add constraint sales_ledger_kind_check check(kind in ('first','repeat','refund','cost','adjust'));
drop table gp.partner,gp.partner_rule;drop sequence gp.partner_no;
delete from gp.tm_staff where left(id,1)='P';
commit;

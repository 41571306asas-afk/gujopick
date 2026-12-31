-- 회원 탈퇴. 회원, 구조픽 ME, 홈페이지, 웹플랫폼 자료를 한 묶음으로 지운다. 하나라도 걸리면 아무것도 지우지 않는다.
-- 우리 서버(gp-leave 함수)만 부를 수 있다. 되돌리기: db/leave-20261231-rollback.sql (이미 지운 자료는 돌아오지 않는다)
begin;
-- 탈퇴한 기록. 이름과 연락처는 돈을 낸 적이 있는 회원만 전자상거래법이 정한 5년 동안 따로 두고, 날짜가 되면 비운다.
create table gp.gone(
 id uuid primary key, at timestamptz not null default now(), boss uuid, why text not null default '',
 kept jsonb, until timestamptz, check((kept is null)=(until is null))
);
alter table gp.gone enable row level security;
revoke all on gp.gone from public,anon,authenticated;

create function public.gp_leave(op text,d jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare
 me gp.members; u gp.members; byboss boolean:=false; stops jsonb:='[]'; linked boolean; n int; mon record; r record; v bigint; ts text:=to_char(now() at time zone 'utc','YYYY-MM-DD"T"HH24:MI:SS"Z"');
 sites uuid[]; hubs text[]; paid text[]; tied boolean; pics jsonb; subs jsonb;
 -- 돈을 낸 주문에서 남기는 칸. 금액, 날짜, 환불과 영업 장부가 쓰는 값이고, 가게와 사람을 알 수 있는 칸은 없다. cdn 은 남은 사진 파일을 지우는 청소 작업이 읽고 나서 비운다
 keep text[]:=array['receipt','uid','kind','service','source','way','date','paid','paidAt','price','credits','quote','plan','refund','refundHistory','refunded','returned','card','method','bankCode','consentAt','test','count','pay','use','bright','ratio','options','cdn'];
 papers jsonb;
begin
 if op='sweep' then
  update gp.gone set kept=null,until=null where until<now();get diagnostics n=row_count;return jsonb_build_object('ok',true,'cleared',n);
 end if;
 if op not in ('look','go') then return '{"error":"잘못된 요청이에요."}';end if;
 select o.* into me from gp.sessions z join gp.members o on o.id=z.member where d->>'sid' ~ '^[0-9a-f]{64}$' and z.digest=extensions.digest(d->>'sid','sha256') and z.expires>now() and o.active;
 if not found then return '{"login":true,"error":"로그인해 주세요."}';end if;
 if coalesce(d->>'member','')<>'' then
  if not me.owner then return '{"error":"총관리자만 할 수 있어요."}';end if;
  if d->>'member' !~ '^[0-9a-f-]{36}$' then return '{"error":"회원을 확인해 주세요."}';end if;
  byboss:=true;select * into u from gp.members where id=(d->>'member')::uuid;
  if not found or exists(select 1 from gp.gone where id=u.id) then return '{"error":"이미 탈퇴했거나 없는 회원이에요."}';end if;
 else u:=me;end if;
 if u.owner then return '{"error":"총관리자 계정은 탈퇴할 수 없어요."}';end if;
 -- 지우는 동안 같은 회원으로 새 일을 벌이지 못하게 잡아 둔다
 if op='go' then perform 1 from gp.members where id=u.id for update;end if;
 linked:=exists(select 1 from gp.kakao_links where member=u.id);

 -- 먼저 끝내야 하는 돈과 거래
 select * into mon from gp.settle_money(u.id);
 if mon.ready<>0 or mon.coming<>0 or gp.settle_owed(u.id)>0 or exists(select 1 from gp.settle_payouts where seller=u.id and state in('ready','waiting','asked','running','unknown')) then stops:=stops||'["settle"]';end if;
 if exists(select 1 from gp.settle_tries where seller=u.id and state in('approving','unknown')) or exists(select 1 from public.gp_studio_live_rows where category in('orders','creditOrders') and body->>'uid'=u.id::text and coalesce(body->'paying','null') not in('null','false')) then stops:=stops||'["paying"]';end if;
 if exists(select 1 from gp.checkout_requests q where (q.seller=u.id or q.buyer=u.id) and q.state='requested' and q.fulfillment is distinct from 'completed' and (select coalesce(sum(e.amount),0) from gp.checkout_events e where e.request_id=q.id)>0) then stops:=stops||'["trade"]';end if;
 if exists(select 1 from gp.me_joins j join gp.me_sites s on s.site=j.site where s.owner=u.id and j.state='active') then stops:=stops||'["joins"]';end if;
 if exists(select 1 from gp.me_billing where owner=u.id and not coalesce(ended,false)) then stops:=stops||'["billing"]';end if;
 if exists(select 1 from gp.me_tools t join gp.me_sites s on s.site=t.site where s.owner=u.id and coalesce(t.domain,'')<>'') then stops:=stops||'["medomain"]';end if;

 if op='look' then
  return jsonb_build_object('ok',true,'user',jsonb_build_object('id',u.id,'email',u.email,'name',u.name,'kakao',linked),'boss',byboss,'stops',stops,
   'pages',coalesce((select jsonb_agg(jsonb_build_object('handle',s.handle,'n',(select count(*) from gp.me_letters l where l.site=s.site)) order by s.handle) from gp.me_sites s where s.owner=u.id),'[]'),
   'pass',exists(select 1 from gp.me_premium where owner=u.id and until>now()),'asks',(select count(*) from gp.requests where member=u.id and removed is null),
   'tied',exists(select 1 from gp.settle_orders where seller=u.id) or exists(select 1 from gp.checkout_requests where buyer=u.id or seller=u.id));
 end if;

 -- 본인 확인. 카카오로 가입한 사람은 비밀번호를 모르므로 글자를 적게 한다. 총관리자는 그 회원의 이메일을 적는다
 if byboss then
  if lower(trim(coalesce(d->>'word','')))<>lower(u.email) then return '{"error":"회원의 이메일을 똑같이 적어 주세요."}';end if;
 elsif linked then
  if trim(coalesce(d->>'word',''))<>'탈퇴' then return '{"error":"‘탈퇴’라고 적어 주세요."}';end if;
 else
  insert into gp.limits values('leave:'||u.id,1,now()+interval '10 minutes') on conflict(bucket) do update set n=case when gp.limits.expires<now() then 1 else gp.limits.n+1 end,expires=case when gp.limits.expires<now() then excluded.expires else gp.limits.expires end returning gp.limits.n into n;
  if n>8 then return '{"error":"비밀번호를 여러 번 틀렸어요. 10분 뒤에 다시 해 주세요."}';end if;
  if octet_length(coalesce(d->>'password','')) not between 1 and 72 or extensions.crypt(d->>'password',u.pw) is distinct from u.pw then return '{"error":"비밀번호가 맞지 않아요."}';end if;
 end if;
 if stops<>'[]' then return jsonb_build_object('error','먼저 마쳐야 할 일이 있어요.','stops',stops);end if;

 -- 1. 홈페이지, 사진 작업, 크레딧. 돈을 낸 주문은 금액과 날짜만 남기고 나머지는 줄째 지운다.
 -- 저장소는 번호(rev)를 보고 겹쳐 쓰기를 막으므로, 줄을 잡고 번호를 올려야 다른 서버가 옛 자료를 되살리지 않는다
 select (body->>'rev')::bigint into strict v from public.gp_studio_live_rows where category='_meta' and identity_key='version' for update;
 select coalesce(array_agg(identity_key),'{}') into paid from public.gp_studio_live_rows where category in('orders','creditOrders') and body->>'uid'=u.id::text and coalesce(body->>'paid','false')<>'false' and coalesce(body->>'test','false')<>'true';
 delete from public.gp_studio_live_rows where category in('orders','creditOrders') and body->>'uid'=u.id::text and not identity_key=any(paid);
 select jsonb_agg(jsonb_build_object('receipt',identity_key,'contract',body->'contract','accepted',body->'accepted')) into papers from public.gp_studio_live_rows where category='orders' and identity_key=any(paid) and coalesce(body->'contract','null')<>'null';
 update public.gp_studio_live_rows l set body=(select coalesce(jsonb_object_agg(e.key,case when e.key='plan' and jsonb_typeof(e.value)='object' then (e.value-'auto')||'{"stop":true,"request":false}' else e.value end),'{}') from jsonb_each(l.body) e where e.key=any(keep))
   ||jsonb_build_object('email','','shop','탈퇴한 고객','request','','status',case when l.category='creditOrders' or l.body->>'status'='취소됨' then l.body->>'status' else '완료' end,'expired',true,'wiped',true,'gone',ts,'revisions',0,'photos','[]'::jsonb,'log','[]'::jsonb,'staff',jsonb_build_object('manager','','follow','','memo','','cost',coalesce(nullif(l.body#>'{production,cost}','null'),nullif(l.body#>'{staff,cost}','null'),'0')))
  where category in('orders','creditOrders') and identity_key=any(paid);
 update public.gp_studio_live_rows set body=body||'{"removing":true}' where category='files' and body->>'uid'=u.id::text and body->>'deleted' is null;
 delete from public.gp_studio_live_rows where category='wallet' and identity_key=u.id::text;
 delete from public.gp_studio_live_rows where category='audit' and body->>'uid'=u.id::text and not coalesce(body->>'receipt','')=any(paid);
 for r in select identity_key k,body-'email' b from public.gp_studio_live_rows where category='audit' and body->>'uid'=u.id::text and body ? 'email' loop
  if exists(select 1 from public.gp_studio_live_rows where category='audit' and identity_key=md5(r.b::text)) then delete from public.gp_studio_live_rows where category='audit' and identity_key=r.k;
  else update public.gp_studio_live_rows set body=r.b,identity_key=md5(r.b::text) where category='audit' and identity_key=r.k;end if;
 end loop;
 update public.gp_studio_live_rows set body=jsonb_build_object('rev',v+1) where category='_meta' and identity_key='version';
 -- 홈페이지마다 따로 둔 글(본문, 문의함, 방문 수, 가게 회원 등). 어떤 글인지는 우리 서버가 정한다
 update public.gp_studio_docs set body=jsonb_build_object('gone',ts),rev=rev+1,updated_at=now() where id in(select jsonb_array_elements_text(coalesce(d->'docs','[]')));
 -- 결제와 가게 주문 기록은 법에 따라 남긴다. 그 안의 이메일과 결제 연동 열쇠만 뺀다
 update public.gp_studio_docs set body=body-array['email','keys'],rev=rev+1,updated_at=now() where body->>'uid'=u.id::text and (body ? 'email' or body ? 'keys');
 update public.gp_studio_docs set body=body-array['account','deposit','phone','stock','blocks','legal'],rev=rev+1,updated_at=now() where id in(select jsonb_array_elements_text(coalesce(d->'trim','[]'))) and not body ? 'gone';

 -- 2. 웹플랫폼. 플랫폼 안의 회원, 업체, 요청까지 모두
 select coalesce(array_agg(id),'{}') into hubs from public.gp_hub_rows where hub='_' and t='hubs' and body->>'owner'=u.id::text;
 select coalesce(jsonb_agg(distinct m[1]),'[]') into pics from public.gp_hub_rows h cross join lateral regexp_matches(h.body::text,'pic=([a-f0-9]{32})','g') m where h.hub=any(hubs);
 delete from public.gp_hub_rows where hub=any(hubs) or (hub='_' and ((t='hubs' and id=any(hubs)) or body->>'hub'=any(hubs)));

 -- 3. 구조픽 ME, 상담 채팅, 상담신청
 select coalesce(array_agg(site),'{}') into sites from gp.me_sites where owner=u.id;
 delete from gp.talk_rooms where owner=u.id;
 delete from gp.me_sites where owner=u.id;
 delete from gp.me_past where site=any(sites);
 update gp.requests set info=jsonb_build_object('type',coalesce(info->'type','""'),'services',coalesce(info->'services','[]')),member=null,claim=null,memo='',note='',url='',removed=coalesce(removed,now()) where member=u.id;
 delete from gp.revisions where member=u.id;
 delete from gp.test_store where seller=u.id or buyer=u.id;
 delete from gp.freight where seller=u.id;
 delete from gp.shop_items i where i.seller=u.id and not exists(select 1 from gp.commerce_stock s where s.item_id=i.id);
 delete from gp.limits where bucket in('account:'||u.email,'leave:'||u.id);
 select coalesce(jsonb_agg(jsonb_build_object('app',app_key_hash,'id',subject)),'[]') into subs from gp.kakao_links where member=u.id;

 -- 4. 회원. 판매와 정산 기록이 회원 번호를 가리키면 번호만 남기고 누구인지 알 수 없게 비운다
 tied:=exists(select 1 from gp.settle_orders where seller=u.id) or exists(select 1 from gp.settle_payouts where seller=u.id) or exists(select 1 from gp.settle_lines where seller=u.id) or exists(select 1 from gp.settle_tries where seller=u.id) or exists(select 1 from gp.checkout_requests where buyer=u.id or seller=u.id) or exists(select 1 from gp.shop_items where seller=u.id);
 insert into gp.gone(id,boss,why,kept,until) values(u.id,case when byboss then me.id end,left(coalesce(d->>'why',''),40),
  case when tied or cardinality(paid)>0 then jsonb_strip_nulls(jsonb_build_object('email',u.email,'name',u.name,'phone',u.phone,'shop',u.shop,'papers',papers)) end,case when tied or cardinality(paid)>0 then now()+interval '5 years' end);
 if tied then
  delete from gp.kakao_links where member=u.id;delete from gp.sessions where member=u.id;delete from gp.recover where member=u.id;delete from gp.me_devices where member=u.id;delete from gp.me_team where member=u.id;delete from gp.me_premium where owner=u.id;delete from gp.me_billing where owner=u.id;delete from gp.me_mail_usage where owner=u.id;delete from gp.me_ref_click where promoter=u.id;delete from gp.me_ref_daily where promoter=u.id;delete from gp.me_ref_signup where promoter=u.id or member=u.id;delete from gp.talk_owners where member=u.id;delete from gp.sales_owner where member=u.id;
  update gp.settle_sellers set key=null,tel='',addr='' where member=u.id;
  update gp.shop_items set visible=false where seller=u.id;
  update gp.members set email='gone-'||id||'@leave.invalid',pw='!',name='탈퇴한 회원',phone='',shop='',source='',active=false,last_login=null where id=u.id;
 else
  delete from gp.settle_sellers where member=u.id;
  delete from gp.members where id=u.id;
 end if;
 insert into gp.events(actor,action,ref) values(case when byboss then me.id else u.id end,'leave',u.id::text);
 return jsonb_build_object('ok',true,'kept',tied or cardinality(paid)>0,'pics',pics,'kakao',subs);
end $$;
revoke all on function public.gp_leave(text,jsonb) from public,anon,authenticated;
grant execute on function public.gp_leave(text,jsonb) to service_role;

-- 비워 둔 회원은 관리자 목록에 나오지 않는다
create or replace view gp.profiles as
 select id,email,name,phone,shop as "shopName",active,case when owner then 'owner'::text else 'customer'::text end as role,created as "createdAt",last_login as "lastLoginAt",nullif(source,''::text) as "discoverySource"
 from gp.members where email not like 'gone-%@leave.invalid';
commit;

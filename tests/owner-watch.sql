-- 총관리자 주문·매출 조회 확인. db/owner-watch-20261230.sql 을 적용한 시험 DB에서만 돌린다. 운영에 실행하지 않는다.
begin;
do $t$
declare boss uuid; seller uuid; buyer uuid; other uuid; k jsonb:='{}'; w text; m uuid; q1 uuid; q2 uuid; q3 uuid; it uuid; d jsonb; bad boolean; before bigint; src text:='PJ-'||gen_random_uuid();
begin
 foreach w in array array['boss','seller','buyer','other'] loop
  insert into gp.members(email,pw,name,phone,shop,active,owner) values(w||'@example.invalid','x','시험 '||w,'0','',true,w='boss') returning id into m;
  k:=k||jsonb_build_object(w,jsonb_build_object('id',m,'sid',encode(extensions.gen_random_bytes(32),'hex')));insert into gp.sessions values(extensions.digest(k->w->>'sid','sha256'),m,now()+interval '1 minute');
 end loop;
 seller:=(k->'seller'->>'id')::uuid;buyer:=(k->'buyer'->>'id')::uuid;other:=(k->'other'->>'id')::uuid;
 insert into gp.shop_items(seller,project,label,price,available,visible) values(seller,src,'시험 상품',100000,9,true) returning id into it;
 insert into gp.checkout_requests(buyer,seller,channel,source,request_id,lines,amount,delivery) values(buyer,seller,'shop',src,gen_random_uuid(),jsonb_build_array(jsonb_build_object('id',it,'label','시험 상품','qty',2,'price',100000)),200000,'{"address":"비밀주소","phone":"01099998888"}') returning id into q1;
 insert into gp.checkout_requests(buyer,seller,channel,source,request_id,lines,amount) values(buyer,seller,'shop',src,gen_random_uuid(),jsonb_build_array(jsonb_build_object('id',it,'label','시험 상품','qty',1,'price',100000)),100000) returning id into q2;
 insert into gp.checkout_requests(buyer,seller,channel,source,request_id,lines,amount) values(seller,other,'shop','PJ-x',gen_random_uuid(),'[{"label":"남의 상품"}]',70000) returning id into q3;
 perform gp.commerce_hold_stock(q1);perform gp.commerce_record_event(q1,200000,'W1');
 insert into gp.commerce_refunds(request_id,amount,reason,state) values(q1,50000,'시험 환불','approved');perform gp.commerce_record_event(q1,-50000,'W2');
 select count(*) into before from gp.checkout_requests;
 -- 대표가 아니면 본인 것이라도 이 조회는 쓰지 못한다
 foreach w in array array['seller','buyer','other'] loop
  bad:=false;begin d:=public.gp_checkout_commerce_v1(k->w->>'sid',jsonb_build_object('op','list','member',seller));exception when others then bad:=true;end;assert bad,w;
  bad:=false;begin d:=public.gp_checkout_commerce_v1(k->w->>'sid','{"op":"list","member":"all"}');exception when others then bad:=true;end;assert bad,w||' all';
 end loop;
 assert public.gp_checkout_commerce_v1('없음',jsonb_build_object('op','list','member',seller))='{"login":true}';
 d:=public.gp_checkout_commerce_v1(k->'boss'->>'sid',jsonb_build_object('op','list','member',seller));
 assert (d->>'watch')::boolean and jsonb_array_length(d->'orders')=2,d::text;
 assert d->'total'@>'{"orders":2,"cancelled":0,"asked":300000,"paid":1,"gross":200000,"refunds":50000,"fee":5250}',(d->'total')::text;
 assert d->'months'->0@>'{"gross":200000,"refunds":50000,"fee":5250}' and jsonb_array_length(d->'months')=1,(d->'months')::text;
 assert exists(select 1 from jsonb_array_elements(d->'orders') x where x@>jsonb_build_object('id',q1,'gross',200000,'back',50000,'email','buyer@example.invalid','place',src) and x->'refunds'->0->>'state'='completed' and x->'lines'->0@>'{"label":"시험 상품","qty":2}');
 assert (d->>'items')::int=1 and position('비밀주소' in d::text)=0 and position('01099998888' in d::text)=0 and position('남의 상품' in d::text)=0,'배송지와 남의 주문은 나가지 않음';
 d:=public.gp_checkout_commerce_v1(k->'boss'->>'sid','{"op":"list","member":"all"}');
 assert exists(select 1 from jsonb_array_elements(d->'rows') x where x@>jsonb_build_object('who',seller,'month',150000,'all',150000)),d::text;
 -- 기존 목록은 그대로
 d:=public.gp_checkout_commerce_v1(k->'seller'->>'sid','{"op":"list"}');assert not d?'watch' and jsonb_array_length(d->'requests')=3 and d->'settlement'->0->>'gross'='200000',d::text;
 assert (select count(*) from gp.checkout_requests)=before;
 assert not has_function_privilege('anon','public.gp_checkout_commerce_v1(text,jsonb)','execute') and has_function_privilege('service_role','public.gp_checkout_commerce_v1(text,jsonb)','execute') and not has_function_privilege('service_role','gp.owner_watch(uuid)','execute') and not has_function_privilege('anon','gp.owner_watch_all()','execute');
end $t$;
rollback;
select 'PASS 총관리자 주문·매출 조회';

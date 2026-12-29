-- Run against an isolated schema/database after db/site-commerce.sql and db/cart.sql.
-- Test-only accounts and events are rolled back. Do not run against live.
begin;
do $$
declare
 seller uuid; buyer uuid; outsider uuid; orderid uuid;
 ss text:=encode(extensions.gen_random_bytes(32),'hex');
 bs text:=encode(extensions.gen_random_bytes(32),'hex');
 xs text:=encode(extensions.gen_random_bytes(32),'hex');
 denied boolean; d jsonb;
begin
 if has_function_privilege('anon','public.gp_checkout_manage_v1(text,jsonb)','execute') or has_function_privilege('authenticated','public.gp_checkout_manage_v1(text,jsonb)','execute') then raise exception 'public privilege';end if;
 insert into gp.members(email,pw,name,phone,shop,active) values(gen_random_uuid()||'@example.invalid','disabled','시험 판매자','00000000000','시험',true) returning id into seller;
 insert into gp.members(email,pw,name,phone,shop,active) values(gen_random_uuid()||'@example.invalid','disabled','시험 구매자','00000000000','시험',true) returning id into buyer;
 insert into gp.members(email,pw,name,phone,shop,active) values(gen_random_uuid()||'@example.invalid','disabled','시험 외부인','00000000000','시험',true) returning id into outsider;
 insert into gp.sessions(digest,member,expires) values(extensions.digest(ss,'sha256'),seller,now()+interval '1 minute'),(extensions.digest(bs,'sha256'),buyer,now()+interval '1 minute'),(extensions.digest(xs,'sha256'),outsider,now()+interval '1 minute');
 insert into gp.checkout_requests(buyer,seller,channel,source,request_id,lines,amount)
 values(buyer,seller,'shop','QA-'||gen_random_uuid(),gen_random_uuid(),'[{"label":"시험","qty":1,"price":10000}]',10000) returning id into orderid;
 if jsonb_array_length(public.gp_checkout_manage_v1(xs,'{"op":"list"}')->'requests')<>0 then raise exception 'isolation';end if;
 denied:=false;begin perform public.gp_checkout_manage_v1(bs,jsonb_build_object('op','sellerAccept','id',orderid,'rev',0));exception when others then denied:=true;end;if not denied then raise exception 'buyer access';end if;
 perform public.gp_checkout_manage_v1(ss,jsonb_build_object('op','sellerAccept','id',orderid,'rev',0));
 denied:=false;begin perform public.gp_checkout_manage_v1(ss,jsonb_build_object('op','sellerShip','id',orderid,'rev',1,'carrier','test','tracking','test-1234'));exception when others then denied:=true;end;if not denied then raise exception 'unpaid shipment';end if;
 -- Synthetic trusted ledger event, not a real payment.
 insert into gp.checkout_events(request_id,amount,reference) values(orderid,10000,'QA-'||gen_random_uuid());
 denied:=false;begin perform public.gp_checkout_manage_v1(ss,jsonb_build_object('op','sellerReject','id',orderid,'rev',1));exception when others then denied:=true;end;if not denied then raise exception 'reject paid';end if;
 perform public.gp_checkout_manage_v1(ss,jsonb_build_object('op','sellerShip','id',orderid,'rev',1,'carrier','test','tracking','test-1234'));
 perform public.gp_checkout_manage_v1(ss,jsonb_build_object('op','sellerComplete','id',orderid,'rev',2));
 d:=public.gp_checkout_manage_v1(bs,'{"op":"list"}');
 if not exists(select 1 from jsonb_array_elements(d->'requests') r where r->>'id'=orderid::text and r->>'fulfillment'='completed' and (r->>'paid')::bigint=10000) then raise exception 'fulfillment list';end if;
end $$;
rollback;

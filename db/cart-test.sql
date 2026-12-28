do $$
declare
 seller uuid; buyer uuid; t1 text:=encode(extensions.gen_random_bytes(32),'hex'); t2 text:=encode(extensions.gen_random_bytes(32),'hex');
 proj text:='PJ-'||gen_random_uuid()::text; me uuid; token text:=encode(extensions.gen_random_bytes(32),'hex');
 sku jsonb; v jsonb; p jsonb; b jsonb; q jsonb; item uuid; id uuid; denied boolean;
begin
 if has_function_privilege('anon','public.gp_checkout_v2(text,jsonb)','execute') or has_function_privilege('authenticated','public.gp_checkout_v2(text,jsonb)','execute') then raise exception 'public privilege';end if;
 insert into gp.members(email,pw,name,phone,shop,active) values(gen_random_uuid()||'@example.invalid','disabled','상점','00000000000','체크',true) returning gp.members.id into seller;
 insert into gp.members(email,pw,name,phone,shop,active) values(gen_random_uuid()||'@example.invalid','disabled','구매자','00000000000','체크',true) returning gp.members.id into buyer;
 insert into gp.sessions(digest,member,expires) values(extensions.digest(t1,'sha256'),seller,now()+interval '1 minute'),(extensions.digest(t2,'sha256'),buyer,now()+interval '1 minute');
 insert into public.gp_studio_live_rows(category,identity_key,body,seq) overriding system value values('orders',proj,jsonb_build_object('uid',seller,'paid',now(),'profile','{}'::jsonb,'kind','service','status','정식 운영','shop','시험'),-5500),
 ('orders',proj||'-2',jsonb_build_object('uid',buyer,'contract','{}'::jsonb,'quote',jsonb_build_object('price',99000),'service','홈페이지','status','입금 대기','kind','service'),-5501);
 if jsonb_array_length(public.gp_checkout_v2(t1,'{"op":"list"}')->'projects')<>1 then raise exception 'project';end if;
 p:=jsonb_build_object('op','quote','channel','main','source',proj||'-2');
 if (public.gp_checkout_v2(t2,p)->>'amount')::int is distinct from 99000 then raise exception 'contract';end if;
 denied:=false;begin perform public.gp_checkout_v2(t1,p);exception when others then denied:=true;end;if not denied then raise exception 'wrong owner';end if;
 sku:=jsonb_build_object('op','save','source',proj,'price',20000,'label','시험 상품','available',5,'visible',true);
 denied:=false;begin perform public.gp_checkout_v2(t2,sku);exception when others then denied:=true;end;if not denied then raise exception 'wrong seller';end if;
 item:=(public.gp_checkout_v2(t1,sku)->>'id')::uuid;
 if jsonb_array_length(public.gp_checkout_v2('',jsonb_build_object('op','store','source',proj))->'items')<>1 then raise exception 'shop';end if;
 p:=jsonb_build_object('op','quote','channel','shop','source',proj,'items',jsonb_build_array(jsonb_build_object('id',item,'qty',2)));
 q:=public.gp_checkout_v2(t2,p);
 if (q->>'amount')::int<>40000 then raise exception 'cart amount';end if;
 b:=p||jsonb_build_object('op','request','key',gen_random_uuid(),'amount',40000,'expected',q->'lines','consent',true);
 denied:=false;begin perform public.gp_checkout_v2(t2,b||'{"amount":10}');exception when others then denied:=true;end;if not denied then raise exception 'price';end if;
 v:=public.gp_checkout_v2(t2,b);
 if v is distinct from public.gp_checkout_v2(t2,b) or v->>'state'<>'requested' then raise exception 'duplicate';end if;
 perform public.gp_checkout_v2(t1,sku||jsonb_build_object('id',item,'rev',1,'price',900));
 denied:=false;begin perform public.gp_checkout_v2(t2,b||jsonb_build_object('key',gen_random_uuid()));exception when others then denied:=true;end;if not denied then raise exception 'stale';end if;
 perform public.gp_checkout_v2(t2,jsonb_build_object('op','cancel','id',v->>'id'));
 insert into gp.me_sites(owner,handle,visible,doc) values(seller,'test'||substr(t1,1,10),true,'{"blocks":[{"id":"sku","kind":"goods","label":"원두","hidden":false,"data":{"price":23000}}]}') returning site into me;
 insert into gp.me_letters(site,block,kind,label,payload,visitor,receipt) values(me,'sku','goods','물품','{"amount":23000,"qty":1}',extensions.digest(t2,'sha256'),extensions.digest(token,'sha256'));
 p:=jsonb_build_object('op','quote','channel','me','source',token);q:=public.gp_checkout_v2(t2,p);
 if (q->>'amount')::int is distinct from 23000 then raise exception 'me';end if;
 b:=p||jsonb_build_object('op','request','key',gen_random_uuid(),'amount',23000,'expected',q->'lines','consent',true);
 v:=public.gp_checkout_v2(t2,b);
 if v is distinct from public.gp_checkout_v2(t2,b||jsonb_build_object('key',gen_random_uuid())) then raise exception 'receipt duplicate';end if;
 if (public.gp_checkout_v2(t1,'{"op":"list"}')#>>'{volume,me}')::int<>0 then raise exception 'unpaid volume';end if;
 insert into gp.checkout_events(request_id,amount,reference) values((v->>'id')::uuid,23000,gen_random_uuid()::text),((v->>'id')::uuid,-3000,gen_random_uuid()::text);
 if (select sum(platform) from gp.checkout_fees where request_id=(v->>'id')::uuid) is distinct from 700::numeric then raise exception 'ledger';end if;
 if (public.gp_checkout_v2(t1,'{"op":"list"}')#>>'{volume,me}')::int<>20000 or (public.gp_checkout_v2(t1,'{"op":"list"}')#>>'{volume,shop}')::int<>0 then raise exception 'volume';end if;
 denied:=false;begin insert into gp.checkout_events(request_id,amount,reference) values((v->>'id')::uuid,-20001,gen_random_uuid()::text);exception when others then denied:=true;end;if not denied then raise exception 'excess refund';end if;

 for p in select jsonb_build_object('cart','v3','channel','me','source',handle) from gp.me_sites where owner=seller union all select jsonb_build_object('cart','v3','channel','shop','source',proj) loop
 perform public.gp_checkout_v2(t1,p||'{"op":"save","fee":3000,"threshold":40000}');
 v:=public.gp_checkout_v2('',p||'{"op":"store"}');
 b:=p||jsonb_build_object('items',jsonb_build_array(jsonb_build_object('id',v#>>'{items,0,id}','qty',1)));
 q:=public.gp_checkout_v2(t2,b||'{"op":"quote"}');
 if (q->>'amount')::int is distinct from (v#>>'{items,0,price}')::int+3000 then raise exception 'fee % %',q,v;end if;
 b:=b||jsonb_build_object('op','request','key',gen_random_uuid(),'amount',q->'amount','expected',q->'lines','consent',true);
 denied:=false;begin perform public.gp_checkout_v2(t2,b);exception when others then denied:=true;end;if not denied then raise exception 'address';end if;
 b:=b||'{"delivery":{"name":"테스트","street":"테스트로 100","zip":"00000","phone":"01000000000","detail":"시험"}}';
 v:=public.gp_checkout_v2(t2,b);
 if v->>'state' is distinct from 'requested' or public.gp_checkout_v2(t2,b) is distinct from v then raise exception 'failed %',v;end if;
 if not exists(select 1 from jsonb_array_elements(public.gp_checkout_v2(t1,'{"op":"list"}')->'requests') z where z#>>'{delivery,zip}'='00000') then raise exception 'seller';end if;
 perform public.gp_checkout_v2(t2,jsonb_build_object('op','cancel','id',v->>'id'));
 if exists(select 1 from gp.checkout_requests a where a.id=(v->>'id')::uuid and delivery is not null) then raise exception 'privacy';end if;
 end loop;
end $$;

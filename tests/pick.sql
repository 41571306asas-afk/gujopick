begin;
-- Run inside a transaction with ROLLBACK only.
do $$
declare u uuid; admin_id uuid; other uuid; t text:=encode(extensions.gen_random_bytes(32),'hex'); adm text:=encode(extensions.gen_random_bytes(32),'hex'); r jsonb; k uuid; h text:='qa'||substr(md5(t),1,9); j jsonb; sub uuid; ids jsonb; req jsonb; ticket uuid; n integer;
begin
 insert into gp.members(email,pw,name,phone,shop,active) values(gen_random_uuid()||'@example.invalid','disabled','QA','00000000000','QA',true) returning id into u;
 insert into gp.sessions(digest,member,expires) values(extensions.digest(t,'sha256'),u,now()+interval '1 minute');
 req:=jsonb_build_object('member',u,'tier','plus','months',1);
 assert public.gp_me_premium('give',t,'',req)?'error';
 j:='{"style":{"hideBadge":true,"look":{"act":"lock"}},"blocks":[]}';
 for i in 1..9 loop
 if i=3 then
 assert public.gp_me('save',t,h||i,j,0)?'error';
 insert into gp.me_premium(owner,tier,until) values(u,'plus',now()+interval '1 month');
 assert (public.gp_me_premium('mine',t,'','{}')->>'level')='1';
 assert public.gp_me('read','',h||1,'{}',0)#>>'{doc,style,look,act}'='lock';
 assert public.gp_me_tools('domainSet',t,h||1,'{"host":"example.invalid"}',0)?'error';
 elsif i=4 then
 assert public.gp_me('save',t,h||i,j,0)?'error';
 update gp.me_premium set tier='premium' where owner=u;
 end if;
 r:=public.gp_me('save',t,h||i,j,0);
 assert (r?'rev')=(i<=8),r::text;
 if i=1 then
 assert public.gp_me('read','',h||1,'{}',0)#>>'{doc,style,look,act}' is null;
 assert public.gp_me_tools('domainSet',t,h||1,'{"host":"example.invalid"}',0)?'error';
 end if;
 end loop;
 select site into k from gp.me_sites where handle=h||1;
 for i in 1..11 loop
 insert into gp.members(email,pw,name,phone,shop,active) values(gen_random_uuid()||'@example.invalid','disabled','QA','00000000000','QA',true) returning id into other;
 insert into gp.me_sites(owner,handle,doc,visible) values(other,h||'t'||i,j,true);
 r:=public.gp_me('team',t,h||1,jsonb_build_object('handle',h||'t'||i,'mode','give','level','editor'),0);
 assert (r?'rows')=(i<=10),r::text;
 end loop;
 assert public.gp_me('team',t,h||2,jsonb_build_object('handle',h||'t1','mode','give','level','editor'),0)?'rows';
 for i in 0..2 loop
 update gp.me_premium set tier=case when i=1 then 'plus' else 'premium' end,until=now()+case when i=0 then -1 else 1 end*interval '1 month' where owner=u;
 for cnt in 1..60 loop
 select jsonb_build_object('blocks',jsonb_agg(jsonb_build_object('page',g,'kind','text'))) into j from generate_series(1,cnt) g;
 assert (gp.pick_doc(j,i) is null)=(cnt<=(array[2,10,60])[i+1]);
 select jsonb_build_object('blocks',jsonb_agg(jsonb_build_object('kind','goods'))) into j from generate_series(1,cnt) g;
 assert (gp.pick_doc(j,i) is null)=(cnt<=(array[30,30,50])[i+1]);
 end loop;
 insert into gp.me_letters(site,block,kind,label,payload,visitor) values(k,'b123456789012','subscribe','QA',jsonb_build_object('contact',gen_random_uuid()||'@example.invalid'),extensions.digest(t,'sha256')) returning id into sub;
 delete from gp.me_mail_usage where owner=u;
 insert into gp.me_mail_usage values(u,date_trunc('month',(now()+interval '1 hour') at time zone 'Asia/Seoul')::date,(array[99,999,5000])[i+1]);
 j:=jsonb_build_object('ids',jsonb_build_array(sub),'title','QA','token',gen_random_uuid(),'due',now()+interval '1 hour');
 r:=public.gp_me_tools('planMail',t,h||1,j,0);assert r?'ok',r::text;
 select id into ticket from gp.me_dispatch where site=k order by due limit 1;
 r:=public.gp_me_tools('planMail',t,h||1,j||jsonb_build_object('token',gen_random_uuid()),0);assert (r?'ok')=(i=2),r::text;
 assert public.gp_me_tools('cancelMail',t,h||1,jsonb_build_object('id',ticket),0)?'ok';
 delete from gp.me_dispatch where site=k;
 assert public.gp_me_metrics('stats',t,h||1,'{}',7)?'daily';
 delete from gp.me_channels where site=k;
 update gp.me_tools set ig_id=null,ig_exp=null,ig_rule='{}' where site=k;
 for ix in 1..21 loop
 r:=public.gp_me_tools('igDirect',t,h||1,jsonb_build_object('uid','999999999112233'||ix,'cipher','mock','name','mock','secret','mock'),0);
 assert (r?'hook')=(ix<=(array[1,2,20])[i+1]),r::text;
 end loop;
 for ix in 1..21 loop
 r:=public.gp_me_tools('igRule',t,h||1,jsonb_build_object('uid','9999999991122331','media','mock','rid',gen_random_uuid(),'post','mock','enabled',true,'allComments',true,'message','hello'),0);
 assert (not r?'error')=(ix<=(array[3,10,20])[i+1]),r::text;
 end loop;
 for ix in 1..101 loop
 r:=public.gp_me_tools('igMatch','','',jsonb_build_object('uid','9999999991122331','media','mock','comment',gen_random_uuid()),0);
 assert (r?'message') and ((r->>'message'='hello')=(i=2)),r::text;
 end loop;
 end loop;
end$$;
rollback;

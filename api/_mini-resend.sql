alter table public.mini_pass add column if not exists issued_nonce text, add column if not exists delivered_request timestamptz;
create or replace function public.mini_gate(m text, proof_in text, ip text, s text, secret_in text, cap int)
returns text language plpgsql set search_path=public,pg_temp as $$
declare k text; prior public.mini_pass%rowtype; day0 date:=(now() at time zone 'Asia/Seoul')::date;
begin
 perform pg_advisory_xact_lock(7548214);
 delete from mini_pass where sent<now()-interval '10 minutes';
 delete from mini_limits where until_at<now();
 delete from mini_people where data is null and created<now()-interval '6 minutes';
 if s is null then
  select * into prior from mini_pass where mail=m;
  if coalesce(prior.delivered_request,prior.sent)>now()-interval '1 minute' then return 'wait'; end if;
  foreach k in array array['ip:'||ip,'mail:'||m,'global'] loop
   insert into mini_limits values(k,1,now()+interval '1 hour') on conflict(id) do update set n=mini_limits.n+1;
   if (select n from mini_limits where id=k)>(case when k='global' then 300 when k='ip:'||ip then 15 else 5 end) then return 'wait';end if;
  end loop;
  -- Only the authenticated server may receive a nonce. Never return an OTP or its proof.
  if secret_in ~ '^issue:[a-f0-9]{48}$' then
   if prior.issued_nonce is not null and prior.tries<5 and prior.sent>now()-interval '9 minutes' then
    update mini_pass set delivered_request=now() where mail=m;
    return 'issued:'||prior.issued_nonce||':'||floor(extract(epoch from prior.sent+interval '10 minutes'))::bigint;
   end if;
   k:=substr(secret_in,7);
  else
   k:=null;
  end if;
  insert into mini_pass(mail,proof,issued_nonce,delivered_request) values(m,proof_in,k,now())
   on conflict(mail) do update set proof=proof_in,sent=now(),tries=0,issued_nonce=k,delivered_request=now();
  if k is not null then return 'issued:'||k||':'||floor(extract(epoch from now()+interval '10 minutes'))::bigint;end if;
  return 'ok';
 end if;
 select * into prior from mini_pass where mail=m;
 if not found then return 'expired';end if;
 if prior.tries>=5 then return 'locked';end if;
 if prior.proof is distinct from proof_in then
  update mini_pass set tries=tries+1 where mail=m;
  if prior.tries>=4 then return 'locked'; end if;
  return 'code';
 end if;
 if exists(select from mini_people where mail=m) then return 'used';end if;
 if exists(select from mini_people where slug=s) then return 'taken';end if;
 k:='daily:'||day0;
 if coalesce((select n from mini_limits where id=k),0)>=cap then return 'limit';end if;
 insert into mini_limits values(k,1,now()+interval '2 days') on conflict(id) do update set n=mini_limits.n+1;
 insert into mini_people(slug,mail,owner_key) values(s,m,secret_in);
 delete from mini_pass where mail=m;
 return 'ok';
end $$;
revoke all on function public.mini_gate(text,text,text,text,text,int) from public,anon,authenticated;
grant execute on function public.mini_gate(text,text,text,text,text,int) to service_role;

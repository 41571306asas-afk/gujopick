-- Apply after tm_solapi.sql. No customer data is exposed by the tables.
create table gp.tm_mail (
 seq bigint generated always as identity primary key,
 line text not null check(line ~ '^1555[0-9]{4}$'),
 phone text not null check(phone ~ '^01[016789][0-9]{7,8}$'),
 body text not null, actor text, state text not null,
 mid text unique, reply_to bigint unique references gp.tm_mail(seq),
 created timestamptz not null default now()
);
create index on gp.tm_mail(line,phone,seq desc);
alter table gp.tm_mail enable row level security;
revoke all on gp.tm_mail from public,anon,authenticated;

-- Both gateways already lock the same staff record. Count reservations even
-- if the provider times out. Keep the existing KRW 50 per-message reserve.
create function gp.tm_mail_cap() returns trigger language plpgsql set search_path='' as $$
declare m text:=to_char(now() at time zone 'Asia/Seoul','YYYY-MM');
begin
 perform 1 from gp.tm_staff where id='7127' for update;
 if (select count(*) from gp.tm_sms where month=m) +
    (select count(*) from gp.tm_mail where actor is not null and
     to_char(created at time zone 'Asia/Seoul','YYYY-MM')=m)>=1000
 then raise exception 'TM monthly limit'; end if;
 return new;
end $$;
create trigger tm_mail_budget before insert on gp.tm_mail for each row when(new.actor is not null) execute function gp.tm_mail_cap();
create trigger tm_existing_budget before insert on gp.tm_sms for each row execute function gp.tm_mail_cap();

create function public.gp_tm_mail(op text,d jsonb,sid text,staff text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 sender text:=d->>'line'; who text; msg gp.tm_mail; job bigint;
begin
 if op='receive' then
  insert into gp.tm_mail(line,phone,mid,body,state,created)
   values(sender,d->>'phone',d->>'mid',d->>'body','수신',(d->>'created')::timestamptz)
   on conflict(mid) do nothing;
  return '{}';
 end if;
 perform 1 from gp.tm_staff where id='7127' for update;
 if sid~'^[a-f0-9]{64}$' and exists(select 1 from gp.sessions s join gp.members u on u.id=s.member
    where s.digest=extensions.digest(sid,'sha256') and s.expires>now() and u.active and u.owner)
 then who:='대표';
 elsif staff~'^[a-f0-9]{64}$' and exists(select 1 from gp.tm_staff where id='7127'
   and token=extensions.digest(staff,'sha256') and expiry>now() and pw is not null)
 then who:='유상덕';
 else return '{"auth":false}';end if;
 if op='mailList' then
   return jsonb_build_object('line',sender,'rows',coalesce((select jsonb_agg(t order by seq desc) from (
    select seq,phone,body,actor,state,created from gp.tm_mail
     where line=sender and (nullif(d->>'phone','') is null or phone=d->>'phone')
     and (nullif(d->>'before','') is null or seq<(d->>'before')::bigint)
     order by seq desc limit 50)t),'[]'));
 elsif op='mailReply' then
   select * into msg from gp.tm_mail where seq=(d->>'id')::bigint and line=sender and actor is null;
   if msg.seq is null or exists(select 1 from gp.tm_mail where line=sender and phone=msg.phone and seq>msg.seq)
    then return '{"error":"최신 대화를 확인해 주세요. 이미 답장했을 수 있습니다."}';end if;
   if exists(select 1 from gp.tm_denied where phone=msg.phone) or
      exists(select 1 from gp.tm_lead where phone=msg.phone and (data->>'sms'='수신거부' or data->>'call'='수신거부'))
    then return '{"error":"수신거부한 번호입니다."}';end if;
   insert into gp.tm_mail(line,phone,body,actor,reply_to,state)
    values(sender,msg.phone,d->>'body',who,msg.seq,'결과 미확인') returning seq into job;
   return jsonb_build_object('to',msg.phone,'job',job);
 elsif op='mailFinish' then
   update gp.tm_mail set mid=d->>'mid',state='접수' where seq=(d->>'job')::bigint and line=sender and actor=who and mid is null;
   return '{}';
 end if;
 raise exception 'unknown mail operation';
end $$;
revoke all on function public.gp_tm_mail(text,jsonb,text,text) from public,anon,authenticated;
grant execute on function public.gp_tm_mail(text,jsonb,text,text) to service_role;

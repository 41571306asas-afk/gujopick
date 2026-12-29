-- 비밀번호 찾기 인증번호를 문자 없이 가입한 이메일로만 보낸다.
-- 되돌리기: db/me-real-20261229.sql의 public.gp_recover를 다시 실행한다
create or replace function public.gp_recover(op text,d jsonb) returns jsonb language plpgsql security definer set search_path to '' as $function$
declare u gp.members; c gp.recover; n int; boss gp.members; ip text:=left(coalesce(d->>'ip','unknown'),70);
begin
 delete from gp.limits where expires<now();
 if op in('start','check','finish') then
  insert into gp.limits values('recover:'||op||':'||ip,1,now()+interval '10 minutes') on conflict(bucket) do update set n=gp.limits.n+1 returning gp.limits.n into n;
  if n>(case op when 'start' then 6 else 30 end) then return '{"error":"시도가 많았어요. 10분 뒤에 다시 해 주세요."}';end if;
 end if;
 if op='start' then
  -- 메일을 못 보내는 상태면 모두에게 똑같이 알린다
  if d->>'mail' is distinct from 'yes' then return '{"offline":true}';end if;
  -- 총관리자 계정은 여기서 다시 정할 수 없다
  select * into u from gp.members where email=lower(trim(d->>'email')) and active and not owner;
  if u.id is null then return '{"ok":true}';end if;
  if (select count(*) from gp.recover where member=u.id and kind='mail' and created>now()-interval '1 day')>=5 or exists(select 1 from gp.recover where member=u.id and kind='mail' and created>now()-interval '50 seconds') then return '{"ok":true}';end if;
  insert into gp.recover(member,kind,code,expires) values(u.id,'mail',extensions.digest(d->>'code','sha256'),now()+interval '10 minutes') returning * into c;
  return jsonb_build_object('ok',true,'mailto',u.email,'id',c.id);
 elsif op='drop' then delete from gp.recover where id=(d->>'id')::uuid and checked is null;return '{}';
 elsif op='check' then
  select r.* into c from gp.recover r join gp.members m on m.id=r.member where m.email=lower(trim(d->>'email')) and m.active and not m.owner and r.kind in('sms','mail') and r.used is null and r.expires>now() order by r.created desc limit 1 for update of r;
  if not found or c.tries>=5 then return '{"error":"인증번호가 맞지 않거나 시간이 지났어요. 다시 받아 주세요."}';end if;
  update gp.recover set tries=tries+1 where id=c.id;
  if c.code<>extensions.digest(d->>'code','sha256') then return '{"error":"인증번호가 맞지 않아요. 다시 확인해 주세요."}';end if;
  -- 맞으면 새 비밀번호를 정할 수 있는 일회용 표로 바꾼다
  update gp.recover set checked=now(),code=extensions.digest(d->>'token','sha256'),kind='link',expires=now()+interval '10 minutes' where id=c.id;
  return '{"ok":true}';
 elsif op='look' then
  return jsonb_build_object('ok',exists(select 1 from gp.recover where code=extensions.digest(d->>'token','sha256') and kind='link' and used is null and expires>now()));
 elsif op='finish' then
  if length(coalesce(d->>'password','')) not between 8 and 72 then return '{"error":"비밀번호는 8자 이상으로 정해 주세요."}';end if;
  select * into c from gp.recover where code=extensions.digest(d->>'token','sha256') and kind='link' and used is null and expires>now() for update;
  if not found then return '{"error":"시간이 지났어요. 처음부터 다시 해 주세요."}';end if;
  update gp.recover set used=now() where id=c.id;
  update gp.members set pw=extensions.crypt(d->>'password',extensions.gen_salt('bf',11)) where id=c.member and active and not owner returning * into u;
  if not found then return '{"error":"시간이 지났어요. 처음부터 다시 해 주세요."}';end if;
  delete from gp.sessions where member=c.member;delete from gp.limits where bucket='account:'||u.email;
  insert into gp.events(actor,action,ref) values(c.member,'passwordReset',c.member::text);
  return '{"ok":true}';
 elsif op='link' then
  -- 총관리자가 고객에게 직접 전할 링크를 만든다. 총관리자 계정은 만들 수 없다
  select o.* into boss from gp.sessions z join gp.members o on o.id=z.member where z.digest=extensions.digest(d->>'sid','sha256') and z.expires>now() and o.active and o.owner and d->>'sid' ~ '^[0-9a-f]{64}$';
  if not found then return '{"error":"총관리자만 할 수 있어요."}';end if;
  select * into u from gp.members where id=(d->>'member')::uuid and active and not owner;
  if not found then return '{"error":"회원을 찾을 수 없어요."}';end if;
  update gp.recover set used=now() where member=u.id and used is null;
  insert into gp.recover(member,kind,code,expires,checked) values(u.id,'link',extensions.digest(d->>'token','sha256'),now()+interval '1 hour',now());
  insert into gp.events(actor,action,ref) values(boss.id,'passwordLink',u.id::text);
  return jsonb_build_object('ok',true,'name',u.name,'email',u.email);
 end if;
 return '{"error":"잘못된 요청이에요."}';
end $function$;

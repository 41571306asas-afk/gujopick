-- 구조픽 ME 전자책, 강의 파일. 파일은 공개되지 않는 저장소에 두고, 산 사람에게만 잠깐 열리는 주소로 준다.
-- 결제한 손님에게 보내는 메일에는 접수증과 다른 열쇠를 넣는다(접수증 값은 서버에 남기지 않으므로). 먼저 me-review-20261230.sql을 적용해야 한다.
-- 되돌리기: db/me-files-20261230-rollback.sql
begin;
create table gp.me_files(
 id uuid primary key default gen_random_uuid(),site uuid not null references gp.me_sites(site) on delete cascade,block text not null,
 key text not null unique,name text not null check(length(name) between 1 and 120),type text not null,size bigint not null check(size between 1 and 2147483648),
 secs int,ord int not null default 0,ready boolean not null default false,created timestamptz not null default now());
create index me_files_block on gp.me_files(site,block,ord);
-- 지운 파일의 저장소 주소. 매일 작업이 실제 파일까지 지우고 이 줄을 없앤다. 페이지를 지워도 빠짐없이 남는다
create table gp.me_files_gone(key text primary key,at timestamptz not null default now());
create function gp.me_files_left() returns trigger language plpgsql security definer set search_path to '' as $$ begin insert into gp.me_files_gone(key) values(old.key) on conflict do nothing;return old;end $$;
create trigger me_files_left after delete on gp.me_files for each row execute function gp.me_files_left();
-- 산 사람이 자료를 연 기록. 환불할 때 판매자와 손님이 함께 본다
create table gp.me_file_opens(letter uuid not null,file uuid not null references gp.me_files(id) on delete cascade,n int not null default 1,first timestamptz not null default now(),last timestamptz not null default now(),primary key(letter,file));
alter table gp.settle_orders add column mail_key bytea unique,add column mailed timestamptz;
do $x$ declare t text;begin
 foreach t in array array['me_files','me_files_gone','me_file_opens'] loop
  execute format('alter table gp.%I enable row level security',t);execute format('revoke all on gp.%I from public,anon,authenticated,service_role',t);
 end loop;
end $x$;

-- 접수증이나 메일 열쇠를 가진 사람의 자료 이용권
create function gp.me_file_pass(token text) returns table(site uuid,letter uuid,block text,label text,ok boolean,why text,until timestamptz) language plpgsql stable set search_path to '' as $$
declare k bytea; l gp.me_letters; o gp.settle_orders; b jsonb; days int; won bigint;
begin
 if coalesce(token,'') !~ '^[a-f0-9]{64}$' then return;end if;
 k:=extensions.digest(token,'sha256');
 select * into o from gp.settle_orders x where (x.receipt=k or x.mail_key=k) and x.paid_at is not null;
 select * into l from gp.me_letters x where x.id=o.letter or x.receipt=k limit 1;
 if l.id is null and o.id is null or coalesce(l.kind,o.kind) not in('digital','vod') then return;end if;
 site:=coalesce(l.site,o.site);letter:=coalesce(o.letter,l.id);block:=coalesce(l.block,o.block);label:=coalesce(l.label,o.label);
 select z into b from gp.me_sites s,jsonb_array_elements(s.doc->'blocks') z where s.site=me_file_pass.site and z->>'id'=me_file_pass.block;
 days:=coalesce((b#>>'{data,days}')::int,365);until:=coalesce(o.paid_at,l.created)+make_interval(days=>days);
 won:=coalesce((select sum(e.amount) from gp.checkout_events e where e.request_id=o.id),0);
 ok:=false;why:='';
 if o.id is not null and won<=0 then why:='환불된 주문이에요.';
 elsif o.id is null and l.stripe_session is null and l.status not in('active','done') then why:=case when l.status='cancelled' then '취소된 주문이에요.' else '판매자가 결제를 확인하면 여기에서 받을 수 있어요.' end;
 elsif until<now() then why:='이용 기간이 끝났어요.';
 else ok:=true;end if;
 return next;
end $$;

create function public.gp_me_files(op text,sid text,d jsonb) returns jsonb language plpgsql security definer set search_path to '' as $function$
declare s gp.me_sites; f gp.me_files; x record; actor uuid; lvl int; cap bigint; used bigint; n int; o gp.settle_orders; l gp.me_letters; t text;
begin
 if op in('open','get') then -- 산 사람
  select * into x from gp.me_file_pass(d->>'token');
  if x.site is null then return '{"none":true}';end if;
  if not exists(select 1 from gp.me_files where site=x.site and block=x.block and ready) then return '{"none":true}';end if;
  if not x.ok then return jsonb_build_object('why',x.why);end if;
  if op='open' then return jsonb_build_object('label',x.label,'until',x.until,'files',(select jsonb_agg(jsonb_build_object('id',id,'name',name,'type',type,'size',size,'secs',secs) order by ord,created) from gp.me_files where site=x.site and block=x.block and ready));end if;
  select * into f from gp.me_files where id=(d->>'id')::uuid and site=x.site and block=x.block and ready;
  if not found then return '{"error":"파일을 찾을 수 없어요."}';end if;
  insert into gp.me_file_opens as z(letter,file) values(x.letter,f.id) on conflict(letter,file) do update set n=z.n+1,last=now();
  return jsonb_build_object('key',f.key,'name',f.name,'type',f.type);
 elsif op='mail' then -- 결제가 끝난 주문의 안내 메일. 한 번만 보낸다
  if d->'trust' is distinct from 'true'::jsonb then return '{}';end if;
  select * into o from gp.settle_orders where letter=(d->>'letter')::uuid and paid_at is not null and mailed is null for update;
  if not found then return '{}';end if;
  select * into l from gp.me_letters where id=o.letter;
  if coalesce(l.payload->>'contact','') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return '{}';end if;
  t:=encode(extensions.gen_random_bytes(32),'hex');
  update gp.settle_orders set mailed=now(),mail_key=extensions.digest(t,'sha256') where id=o.id;
  return jsonb_build_object('to',l.payload->>'contact','token',t,'shop',o.shop,'handle',o.handle,'label',o.label,'amount',o.amount,'kind',o.kind,'use',o.use_day,'choice',l.payload->>'choice','files',exists(select 1 from gp.me_files where site=o.site and block=o.block and ready),'seller',gp.settle_who(o.seller));
 elsif op='sweep' then -- 매일: 지울 저장소 주소. 블록이 없어진 파일은 이틀, 올리다 만 파일은 하루 뒤에 정리한다. 산 사람의 이용 기간이 남아 있으면 두어 더 받을 수 있게 한다
  if d->'trust' is distinct from 'true'::jsonb then return '{}';end if;
  if d?'done' then delete from gp.me_files_gone where key in(select jsonb_array_elements_text(d->'done'));return '{"ok":true}';end if;
  delete from gp.me_files g where not g.ready and g.created<now()-interval '1 day';
  delete from gp.me_files g where g.created<now()-interval '2 days' and not exists(select 1 from gp.me_sites a,jsonb_array_elements(a.doc->'blocks') z where a.site=g.site and z->>'id'=g.block)
   and not exists(select 1 from gp.settle_orders q where q.site=g.site and q.block=g.block and q.paid_at>now()-interval '365 days');
  return jsonb_build_object('keys',coalesce((select jsonb_agg(key) from (select key from gp.me_files_gone order by at limit 200) q),'[]'));
 end if;

 select m.id into actor from gp.sessions c join gp.members m on c.member=m.id where c.digest=extensions.digest(sid,'sha256') and c.expires>now() and m.active and sid ~ '^[0-9a-f]{64}$';
 if actor is null then return '{"login":true}';end if;
 select a.* into s from gp.me_sites a left join gp.me_team q on q.site=a.site and q.member=actor where a.handle=d->>'handle' and (a.owner=actor or q.level='editor' and gp.pick_level(a.owner)=2);
 if not found then return '{"error":"페이지를 먼저 공개해 주세요."}';end if;
 lvl:=gp.pick_level(s.owner);cap:=(array[1,10,50])[lvl+1]::bigint*1073741824;
 perform pg_advisory_xact_lock(hashtextextended(s.owner::text,559));
 -- 용량은 계정의 모든 페이지를 더한다. 올리는 중인 것도 자리를 잡아 둔다
 select coalesce(sum(g.size),0) into used from gp.me_files g join gp.me_sites a on a.site=g.site where a.owner=s.owner and (g.ready or g.created>now()-interval '3 hours');
 if op='list' then
  return jsonb_build_object('used',used,'cap',cap,'files',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'type',type,'size',size,'secs',secs,'sold',(select count(*) from gp.me_file_opens z where z.file=g.id)) order by ord,created) from gp.me_files g where site=s.site and block=d->>'block' and ready),'[]'));
 elsif op='start' then
  if d->>'block' !~ '^b[a-f0-9]{12}$' or d->>'type' !~ '^[a-z]+/[a-z0-9.+-]{2,90}$' or d->>'ext' !~ '^[a-z0-9]{2,5}$' then return '{"error":"올릴 수 없는 파일이에요."}';end if;
  if (d->>'size')::bigint not between 1 and 2147483648 then return '{"error":"파일 하나는 2GB까지 올릴 수 있어요."}';end if;
  if used+(d->>'size')::bigint>cap then return jsonb_build_object('error','자료 보관 용량이 부족해요. '||pg_size_pretty(used)||' / '||(array[1,10,50])[lvl+1]||'GB를 쓰고 있어요.');end if;
  select count(*) into n from gp.me_files where site=s.site and block=d->>'block';
  if n>=60 then return '{"error":"상품 하나에 파일은 60개까지 넣을 수 있어요."}';end if;
  f.id:=gen_random_uuid();
  insert into gp.me_files(id,site,block,key,name,type,size,secs,ord) values(f.id,s.site,d->>'block','f/'||s.site||'/'||f.id||'.'||(d->>'ext'),d->>'name',d->>'type',(d->>'size')::bigint,(d->>'secs')::int,coalesce((select max(ord)+1 from gp.me_files where site=s.site and block=d->>'block'),0)) returning * into f;
  return jsonb_build_object('id',f.id,'key',f.key);
 end if;
 select * into f from gp.me_files where id=(d->>'id')::uuid and site=s.site for update;
 if not found then return '{"error":"파일을 찾을 수 없어요."}';end if;
 if op='find' then return jsonb_build_object('key',f.key,'size',f.size,'type',f.type,'name',f.name);
 elsif op='done' then
  if d->'trust' is distinct from 'true'::jsonb then return '{"error":"잘못된 요청이에요."}';end if;
  update gp.me_files set ready=true where id=f.id;
 elsif op='name' then update gp.me_files set name=d->>'name' where id=f.id;
 elsif op='move' then -- 한 칸 위나 아래로
  with a as(select id,row_number() over(order by ord,created) r from gp.me_files where site=s.site and block=f.block),b as(select id,r*2+case when id=f.id then sign((d->>'by')::int)*3 else 0 end r from a) update gp.me_files g set ord=b.r from b where g.id=b.id;
 elsif op='drop' then delete from gp.me_files where id=f.id;
 else return '{"error":"잘못된 요청이에요."}';end if;
 return jsonb_build_object('ok',true,'key',f.key);
end $function$;

do $do$
declare r record; src text;
begin
 for r in select * from (values
  -- 메일 열쇠로도 주문을 볼 수 있게 한다. 이때는 접수증 값이 없으므로 mail 표시를 함께 준다
  ('public.gp_settle(text,text,jsonb)',$a$  select * into o from gp.settle_orders where receipt=extensions.digest(d->>'receipt','sha256');$a$,$b$  select * into o from gp.settle_orders where receipt=extensions.digest(d->>'receipt','sha256') or mail_key=extensions.digest(d->>'receipt','sha256');$b$),
  ('public.gp_settle(text,text,jsonb)',$a$   if o.paid_at is not null then return gp.settle_view(o)||jsonb_build_object('open',p.open,'seller',gp.settle_who(o.seller));end if;$a$,$b$   if o.paid_at is not null then return gp.settle_view(o)||jsonb_build_object('open',p.open,'seller',gp.settle_who(o.seller),'mail',coalesce(o.receipt<>extensions.digest(d->>'receipt','sha256'),false),'opened',(select min(z.first) from gp.me_file_opens z where z.letter=o.letter));end if;$b$),
  -- 판매자 정산 화면에서도 손님이 자료를 연 때를 본다
  ('public.gp_settle(text,text,jsonb)',$a$(select jsonb_agg(gp.settle_view(q)||jsonb_build_object('payday',$a$,$b$(select jsonb_agg(gp.settle_view(q)||jsonb_build_object('opened',(select min(z.first) from gp.me_file_opens z where z.letter=q.letter),'payday',$b$),
  -- 후기도 메일 열쇠로 쓸 수 있게 한다
  ('gp.me_review_slip(text)',$a$ select * into l from gp.me_letters x where x.receipt=k;
 select * into o from gp.settle_orders x where x.receipt=k and x.paid_at is not null;$a$,$b$ select * into o from gp.settle_orders x where (x.receipt=k or x.mail_key=k) and x.paid_at is not null;
 select * into l from gp.me_letters x where x.receipt=k or x.id=o.letter limit 1;$b$)
 ) v(fn,was,want) loop
  src:=pg_get_functiondef(r.fn::regprocedure);
  if (length(src)-length(replace(src,r.was,'')))/length(r.was)<>1 then raise exception '% 에서 바꿀 자리를 찾지 못했습니다',r.fn;end if;
  execute replace(src,r.was,r.want);
 end loop;
end $do$;
revoke all on function gp.me_files_left(),gp.me_file_pass(text),public.gp_me_files(text,text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.gp_me_files(text,text,jsonb) to service_role;
commit;

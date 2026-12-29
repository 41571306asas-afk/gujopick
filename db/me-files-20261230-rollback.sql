-- 파일 기능을 되돌린다. 저장소(R2)에 있는 파일은 지워지지 않으므로 필요하면 버킷에서 따로 지운다. 후기(me-review)를 되돌리기 전에 먼저 실행한다
begin;
do $do$
declare r record; src text;
begin
 for r in select * from (values
  ('gp.me_review_slip(text)',$a$ select * into o from gp.settle_orders x where (x.receipt=k or x.mail_key=k) and x.paid_at is not null;
 select * into l from gp.me_letters x where x.receipt=k or x.id=o.letter limit 1;$a$,$b$ select * into l from gp.me_letters x where x.receipt=k;
 select * into o from gp.settle_orders x where x.receipt=k and x.paid_at is not null;$b$),
  ('public.gp_settle(text,text,jsonb)',$a$(select jsonb_agg(gp.settle_view(q)||jsonb_build_object('opened',(select min(z.first) from gp.me_file_opens z where z.letter=q.letter),'payday',$a$,$b$(select jsonb_agg(gp.settle_view(q)||jsonb_build_object('payday',$b$),
  ('public.gp_settle(text,text,jsonb)',$a$   if o.paid_at is not null then return gp.settle_view(o)||jsonb_build_object('open',p.open,'seller',gp.settle_who(o.seller),'mail',coalesce(o.receipt<>extensions.digest(d->>'receipt','sha256'),false),'opened',(select min(z.first) from gp.me_file_opens z where z.letter=o.letter));end if;$a$,$b$   if o.paid_at is not null then return gp.settle_view(o)||jsonb_build_object('open',p.open,'seller',gp.settle_who(o.seller));end if;$b$),
  ('public.gp_settle(text,text,jsonb)',$a$  select * into o from gp.settle_orders where receipt=extensions.digest(d->>'receipt','sha256') or mail_key=extensions.digest(d->>'receipt','sha256');$a$,$b$  select * into o from gp.settle_orders where receipt=extensions.digest(d->>'receipt','sha256');$b$)
 ) v(fn,was,want) loop
  src:=pg_get_functiondef(r.fn::regprocedure);
  if (length(src)-length(replace(src,r.was,'')))/length(r.was)<>1 then raise exception '% 에서 바꿀 자리를 찾지 못했습니다',r.fn;end if;
  execute replace(src,r.was,r.want);
 end loop;
end $do$;
drop function if exists public.gp_me_files(text,text,jsonb);
drop function if exists gp.me_file_pass(text);
drop table if exists gp.me_file_opens;
drop table if exists gp.me_files;
drop table if exists gp.me_files_gone;
drop function if exists gp.me_files_left();
alter table gp.settle_orders drop column if exists mail_key,drop column if exists mailed;
commit;

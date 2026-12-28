do $patch$
declare f text:=pg_get_functiondef('public.gp_me_tools(text,text,text,jsonb,bigint)'::regprocedure);
 old_test text:=$needle$position(E'나도 무료 페이지 만들기 · 구조픽 ME\nhttps://gujopick.com/api/account?mevia=' in (hit->>'message'))=0$needle$;
begin
 if position(old_test in f)=0 then raise exception 'DM code changed';end if;
 execute replace(f,old_test,$new$(hit->>'message') !~ E'나도 무료 페이지 만들기 · 구조픽 ME\\nhttps://(gujopick[.]com|gujo[.]me)/api/account[?]mevia=.+&src=dm$'$new$);
end$patch$;

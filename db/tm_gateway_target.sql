do $patch$
declare fn text:=pg_get_functiondef('public.gp_sms_private(text,jsonb,text,text)'::regprocedure);
begin
 fn:=replace(fn,'update gp.tm_gateway set enabled=false;','update gp.tm_gateway set enabled=false where id=true;');
 fn:=replace(fn,'synced=null;','synced=null where id=true;');
 fn:=replace(fn,'update gp.tm_gateway set synced=now();','update gp.tm_gateway set synced=now() where id=true;');
 execute fn;
end $patch$;
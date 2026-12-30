-- 웹플랫폼 저장소를 없앤다. 판 플랫폼이 하나라도 있으면 그 회원과 거래가 모두 사라지므로 실행하지 않는다
do $$begin if exists(select 1 from public.gp_hub_rows where hub='_' and t='hubs') then raise exception '플랫폼이 남아 있어 멈춥니다';end if;end$$;
drop function if exists public.gp_hub_read(text,jsonb);
drop function if exists public.gp_hub_commit(text,jsonb,jsonb);
drop table if exists public.gp_hub_rows;

-- Apply only after production approval. No browser/API role may write payment facts.
begin;
create table if not exists booth_private.receipts (
  external_id text primary key check(length(external_id) between 1 and 128),
  request_id bigint not null references gp.requests(id),
  paid_at timestamptz not null,
  amount_krw bigint not null check(amount_krw>0),
  refunded_krw bigint not null default 0 check(refunded_krw between 0 and amount_krw)
);
alter table booth_private.receipts enable row level security;
revoke all on booth_private.receipts from public,anon,authenticated;
create or replace view booth_private.search_funnel with(security_invoker=true) as
with payments as (
 select request_id,sum(amount_krw-refunded_krw) net from booth_private.receipts group by request_id
), leads as (
 select g.day,g.vid,count(distinct g.request_id) applications,
 count(distinct g.request_id) filter(where p.net>0) paid_requests,
 sum(coalesce(p.net,0)) revenue
 from booth_private.goals g join gp.requests r on r.id=g.request_id and r.removed is null
 left join payments p on p.request_id=g.request_id group by g.day,g.vid
)
select a.day,a.source,a.campaign,count(*) daily_visitors,
 count(*) filter(where l.applications>0) applicants,
 coalesce(sum(l.applications),0) applications,
 coalesce(sum(l.paid_requests),0) paid_requests,
 coalesce(sum(l.revenue),0) net_krw,
 round(100.0*count(*) filter(where l.paid_requests>0)/nullif(count(*),0),2) paid_visitor_pct
from booth_private.activity a left join leads l using(day,vid)
group by a.day,a.source,a.campaign;
revoke all on booth_private.search_funnel from public,anon,authenticated;
commit;

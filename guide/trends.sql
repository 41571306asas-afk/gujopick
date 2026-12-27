-- Run with an authorized read-only connection. Export ranks only.
with ranked as (
 select substr(campaign,7) as slug, row_number() over(order by sum(daily_visitors) desc,campaign) as rank
 from booth_private.search_funnel
 where day::date >= (now() at time zone 'Asia/Seoul')::date-29
 and campaign ~ '^guide-[a-z0-9-]{1,34}$'
 group by campaign having sum(daily_visitors)>=5
)
select coalesce(json_object_agg(slug,4-rank),'{}') from ranked where rank<=3;

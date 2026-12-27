-- Deployment template only. Run after confirming provider charges, schedule and secrets.
-- Requires pg_cron, pg_net and Vault. Keep the worker token out of cron history.
-- gp_deposit_url = HTTPS production /api/deposits; gp_deposit_token = GP_DEPOSIT_SECRET.
select cron.schedule('gujopick-bank-credit','*/10 * * * *',$job$
 select net.http_post(
  url := u.decrypted_secret,
  headers := jsonb_build_object('Authorization','Bearer '||t.decrypted_secret,'Content-Type','application/json'),
  body := '{}'::jsonb, timeout_milliseconds := 55000
 )
 from vault.decrypted_secrets u cross join vault.decrypted_secrets t
 where u.name='gp_deposit_url' and t.name='gp_deposit_token'
 and u.decrypted_secret='https://gujopick.com/api/deposits' and length(t.decrypted_secret)>=32
$job$);
-- Stop with select cron.unschedule('gujopick-bank-credit');

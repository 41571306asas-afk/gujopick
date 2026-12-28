-- 로컬 시험 DB에서 Supabase Vault 대신 쓰는 빈 껍데기
create schema if not exists vault;
create table vault.decrypted_secrets(id uuid primary key default gen_random_uuid(),decrypted_secret text);
create function vault.create_secret(s text) returns uuid language sql as $$ insert into vault.decrypted_secrets(decrypted_secret) values(s) returning id $$;
create function vault.update_secret(i uuid,s text) returns void language sql as $$ update vault.decrypted_secrets set decrypted_secret=s where id=i $$;

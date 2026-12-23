-- Só para testes locais em um Postgres comum: imita o mínimo do Supabase
-- (schema auth, auth.uid(), auth.jwt() e os papéis anon/authenticated).
-- Não rode isto no Supabase de verdade.
do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;
create schema auth;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as
  $$ select jsonb_build_object('sub', current_setting('request.jwt.claim.sub', true),
                               'aal', current_setting('request.jwt.claim.aal', true)) $$;
grant usage on schema public, auth to anon, authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;

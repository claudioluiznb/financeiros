-- Testes de permissão. Rode depois do stub e das migrations:
--   psql -v ON_ERROR_STOP=1 -f 00_stub_supabase.sql -f ../migrations/*.sql -f 10_rls.sql
\set ON_ERROR_STOP 1
-- As permissões de tabela vêm de 0003_permissoes_api.sql (como no Supabase de verdade).

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000001', 'dono@exemplo.com'),
  ('00000000-0000-0000-0000-000000000002', 'esposa@exemplo.com'),
  ('00000000-0000-0000-0000-000000000003', 'contador@exemplo.com');
select public.tornar_dono('dono@exemplo.com');
insert into public.membros (espaco_id, user_id, perfil)
select id, '00000000-0000-0000-0000-000000000002', 'gestor' from public.espacos where slug = 'pessoal';
insert into public.membros (espaco_id, user_id, perfil)
select id, '00000000-0000-0000-0000-000000000003', 'contador' from public.espacos where slug in ('tedpay', 'cltech');

insert into public.lancamentos (espaco_id, tipo, data, descricao, valor)
select id, 'despesa', '2026-12-01', 'Teste ' || slug, 10 from public.espacos;

create function pg_temp.como(p_user text, p_aal text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', p_user, true);
  perform set_config('request.jwt.claim.aal', p_aal, true);
  execute 'set local role authenticated';
end $$;

create function pg_temp.esperar(p_nome text, p_obtido bigint, p_esperado bigint) returns void language plpgsql as $$
begin
  if p_obtido <> p_esperado then
    raise exception 'FALHOU: % (obtido %, esperado %)', p_nome, p_obtido, p_esperado;
  end if;
  raise notice 'ok: %', p_nome;
end $$;

begin;
select pg_temp.como('00000000-0000-0000-0000-000000000001', 'aal1');
select pg_temp.esperar('sem 2FA o dono não vê nada', (select count(*) from public.lancamentos), 0);
rollback;

begin;
select pg_temp.como('00000000-0000-0000-0000-000000000001', 'aal2');
select pg_temp.esperar('dono vê os 3 espaços', (select count(*) from public.espacos), 3);
select pg_temp.esperar('dono vê todos os lançamentos', (select count(*) from public.lancamentos), 3);
rollback;

begin;
select pg_temp.como('00000000-0000-0000-0000-000000000002', 'aal2');
select pg_temp.esperar('esposa vê só o Pessoal', (select count(*) from public.espacos), 1);
select pg_temp.esperar('esposa vê só lançamentos do Pessoal', (select count(*) from public.lancamentos), 1);
rollback;

begin;
select pg_temp.como('00000000-0000-0000-0000-000000000003', 'aal2');
select pg_temp.esperar('contador vê as 2 empresas', (select count(*) from public.espacos), 2);
select pg_temp.esperar('contador não vê o Pessoal', (select count(*) from public.lancamentos l join public.espacos e on e.id = l.espaco_id where e.slug = 'pessoal'), 0);
with u as (update public.lancamentos set valor = 99 returning 1)
select pg_temp.esperar('contador não edita lançamentos', (select count(*) from u), 0);
select pg_temp.esperar('contador não vê a auditoria', (select count(*) from public.auditoria), 0);
rollback;

begin;
select pg_temp.como('00000000-0000-0000-0000-000000000003', 'aal2');
do $$ begin
  insert into public.lancamentos (espaco_id, tipo, data, descricao, valor)
  select id, 'despesa', '2026-12-02', 'invasão', 1 from public.espacos where slug = 'tedpay';
  raise exception 'FALHOU: contador conseguiu lançar';
exception when insufficient_privilege then raise notice 'ok: contador não cria lançamentos';
end $$;
rollback;

begin;
select set_config('teste.cltech', (select id::text from public.espacos where slug = 'cltech'), true);
select pg_temp.como('00000000-0000-0000-0000-000000000002', 'aal2');
do $$ begin
  insert into public.lancamentos (espaco_id, tipo, data, descricao, valor)
  values (current_setting('teste.cltech')::uuid, 'despesa', '2026-12-02', 'invasão', 1);
  raise exception 'FALHOU: esposa lançou na CLTECH';
exception when insufficient_privilege then raise notice 'ok: esposa não lança na CLTECH';
end $$;
select pg_temp.esperar('esposa só vê auditoria do Pessoal', (select count(*) from public.auditoria a join public.espacos e on e.id = a.espaco_id where e.slug <> 'pessoal'), 0);
rollback;

begin;
select pg_temp.como('00000000-0000-0000-0000-000000000001', 'aal2');
do $$ begin
  delete from public.auditoria;
  if found then raise exception 'FALHOU: dono apagou a auditoria'; end if;
  raise notice 'ok: dono não consegue apagar a auditoria';
exception when insufficient_privilege then raise notice 'ok: dono não consegue apagar a auditoria';
end $$;
rollback;

select pg_temp.esperar('auditoria registrou os lançamentos', (select count(*) from public.auditoria where tabela = 'lancamentos'), 3);

begin;
select pg_temp.como('00000000-0000-0000-0000-000000000001', 'aal2');
do $$ begin
  insert into public.lancamentos (espaco_id, categoria_id, tipo, data, descricao, valor)
  select e.id, c.id, 'despesa', '2026-12-02', 'categoria de outro espaço', 1
  from public.espacos e, public.categorias c
  join public.espacos e2 on e2.id = c.espaco_id and e2.slug = 'pessoal'
  where e.slug = 'cltech' limit 1;
  raise exception 'FALHOU: aceitou categoria de outro espaço';
exception when raise_exception then
  if sqlerrm like 'FALHOU%' then raise; end if;
  raise notice 'ok: categoria precisa ser do mesmo espaço';
end $$;
rollback;

begin;
set local role anon;
do $$ begin
  perform 1 from public.lancamentos limit 1;
  raise exception 'FALHOU: visitante sem login leu lançamentos';
exception when insufficient_privilege then raise notice 'ok: visitante sem login não lê nada';
end $$;
rollback;

-- Perfil financeiro: lança e edita só o que ele mesmo lançou
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000004', 'fin@exemplo.com');
insert into public.membros (espaco_id, user_id, perfil)
select id, '00000000-0000-0000-0000-000000000004', 'financeiro' from public.espacos where slug = 'tedpay';
begin;
select pg_temp.como('00000000-0000-0000-0000-000000000004', 'aal2');
insert into public.lancamentos (espaco_id, tipo, data, descricao, valor)
select id, 'despesa', '2026-12-03', 'do financeiro', 5 from public.espacos where slug = 'tedpay';
with u as (update public.lancamentos set valor = 6 where descricao = 'do financeiro' returning 1)
select pg_temp.esperar('financeiro edita o que lançou', (select count(*) from u), 1);
with u as (update public.lancamentos set valor = 7 where descricao = 'Teste tedpay' returning 1)
select pg_temp.esperar('financeiro não edita o dos outros', (select count(*) from u), 0);
rollback;

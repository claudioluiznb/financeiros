-- Sistema financeiro 3 em 1: estrutura inicial
-- Espaços (TedPay, CLTECH, Pessoal), membros com perfil por espaço, contas,
-- categorias, lançamentos, regras de categorização, importações e auditoria.
-- Toda tabela tem Row Level Security: um usuário só lê o que é do espaço que recebeu,
-- e só depois de passar pela verificação em duas etapas (aal2).

create extension if not exists pgcrypto;

-- Tipos ---------------------------------------------------------------------

create type public.perfil as enum ('dono', 'gestor', 'financeiro', 'contador', 'leitura');
create type public.tipo_espaco as enum ('empresa', 'pessoal');
create type public.tipo_conta as enum ('corrente', 'poupanca', 'cartao', 'investimento', 'carteira', 'outro');
create type public.tipo_lancamento as enum ('receita', 'despesa', 'transferencia_saida', 'transferencia_entrada');
create type public.tipo_categoria as enum ('receita', 'despesa', 'transferencia');
create type public.origem_lancamento as enum ('manual', 'importacao', 'historico');

-- Tabelas -------------------------------------------------------------------

create table public.espacos (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  nome text not null,
  tipo public.tipo_espaco not null,
  cnpj text,
  regime text,
  cor text not null default '#3b4fd8',
  ordem int not null default 0,
  created_at timestamptz not null default now()
);

create table public.usuarios (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text,
  email text not null,
  created_at timestamptz not null default now()
);

create table public.membros (
  espaco_id uuid not null references public.espacos (id) on delete cascade,
  user_id uuid not null references public.usuarios (id) on delete cascade,
  perfil public.perfil not null,
  created_at timestamptz not null default now(),
  primary key (espaco_id, user_id)
);

create table public.contas (
  id uuid primary key default gen_random_uuid(),
  espaco_id uuid not null references public.espacos (id) on delete cascade,
  nome text not null,
  tipo public.tipo_conta not null default 'corrente',
  banco text,
  saldo_inicial numeric(14, 2) not null default 0,
  ativa boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.categorias (
  id uuid primary key default gen_random_uuid(),
  espaco_id uuid not null references public.espacos (id) on delete cascade,
  grupo text not null,
  nome text not null,
  tipo public.tipo_categoria not null,
  ativa boolean not null default true,
  created_at timestamptz not null default now(),
  unique (espaco_id, grupo, nome)
);

create table public.importacoes (
  id uuid primary key default gen_random_uuid(),
  espaco_id uuid not null references public.espacos (id) on delete cascade,
  conta_id uuid references public.contas (id) on delete set null,
  arquivo text not null,
  formato text not null,
  quantidade int not null default 0,
  criado_por uuid default auth.uid() references public.usuarios (id),
  created_at timestamptz not null default now()
);

create table public.lancamentos (
  id uuid primary key default gen_random_uuid(),
  espaco_id uuid not null references public.espacos (id) on delete cascade,
  conta_id uuid references public.contas (id) on delete set null,
  categoria_id uuid references public.categorias (id) on delete set null,
  tipo public.tipo_lancamento not null,
  data date not null,
  descricao text not null,
  valor numeric(14, 2) not null check (valor > 0),
  observacao text,
  parcela text,
  origem public.origem_lancamento not null default 'manual',
  importacao_id uuid references public.importacoes (id) on delete set null,
  transferencia_id uuid,
  chave_dedupe text,
  criado_por uuid default auth.uid() references public.usuarios (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index lancamentos_espaco_data on public.lancamentos (espaco_id, data desc);
create index lancamentos_transferencia on public.lancamentos (transferencia_id);
-- Evita importar a mesma compra duas vezes (valores nulos não conflitam entre si).
alter table public.lancamentos add constraint lancamentos_dedupe unique (espaco_id, chave_dedupe);

create table public.regras (
  id uuid primary key default gen_random_uuid(),
  espaco_id uuid not null references public.espacos (id) on delete cascade,
  padrao text not null check (length(padrao) between 2 and 120),
  categoria_id uuid not null references public.categorias (id) on delete cascade,
  prioridade int not null default 100,
  ativa boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.auditoria (
  id bigint generated always as identity primary key,
  espaco_id uuid,
  tabela text not null,
  registro_id text not null,
  acao text not null,
  antes jsonb,
  depois jsonb,
  user_id uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index auditoria_espaco on public.auditoria (espaco_id, created_at desc);

-- Funções de permissão ------------------------------------------------------

-- Verdadeiro só quando a sessão passou pela verificação em duas etapas.
create or replace function public.mfa_ok() returns boolean
language sql stable as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
$$;

-- Verdadeiro se o usuário atual tem um dos perfis no espaço, com 2FA.
create or replace function public.tem_perfil(p_espaco uuid, p_perfis public.perfil[])
returns boolean
language sql stable security definer set search_path = public as $$
  select public.mfa_ok() and exists (
    select 1 from public.membros m
    where m.espaco_id = p_espaco and m.user_id = auth.uid() and m.perfil = any (p_perfis)
  )
$$;

create or replace function public.e_membro(p_espaco uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.tem_perfil(p_espaco, enum_range(null::public.perfil))
$$;

revoke all on function public.tem_perfil(uuid, public.perfil[]) from public;
revoke all on function public.e_membro(uuid) from public;
grant execute on function public.tem_perfil(uuid, public.perfil[]) to authenticated;
grant execute on function public.e_membro(uuid) to authenticated;

-- RLS -----------------------------------------------------------------------

alter table public.espacos enable row level security;
alter table public.usuarios enable row level security;
alter table public.membros enable row level security;
alter table public.contas enable row level security;
alter table public.categorias enable row level security;
alter table public.importacoes enable row level security;
alter table public.lancamentos enable row level security;
alter table public.regras enable row level security;
alter table public.auditoria enable row level security;

create policy espacos_ler on public.espacos for select to authenticated
  using (public.e_membro(id));
create policy espacos_editar on public.espacos for update to authenticated
  using (public.tem_perfil(id, '{dono}')) with check (public.tem_perfil(id, '{dono}'));

-- Cada um vê o próprio cadastro e o de quem divide algum espaço com ele.
create policy usuarios_ler on public.usuarios for select to authenticated
  using (
    public.mfa_ok() and (
      id = auth.uid() or exists (
        select 1 from public.membros a join public.membros b on a.espaco_id = b.espaco_id
        where a.user_id = auth.uid() and b.user_id = usuarios.id
      )
    )
  );
create policy usuarios_editar_proprio on public.usuarios for update to authenticated
  using (id = auth.uid() and public.mfa_ok()) with check (id = auth.uid());

create policy membros_ler on public.membros for select to authenticated
  using (public.e_membro(espaco_id));
create policy membros_gerir on public.membros for all to authenticated
  using (public.tem_perfil(espaco_id, '{dono}')) with check (public.tem_perfil(espaco_id, '{dono}'));

create policy contas_ler on public.contas for select to authenticated
  using (public.e_membro(espaco_id));
create policy contas_gerir on public.contas for all to authenticated
  using (public.tem_perfil(espaco_id, '{dono,gestor}'))
  with check (public.tem_perfil(espaco_id, '{dono,gestor}'));

create policy categorias_ler on public.categorias for select to authenticated
  using (public.e_membro(espaco_id));
create policy categorias_gerir on public.categorias for all to authenticated
  using (public.tem_perfil(espaco_id, '{dono,gestor}'))
  with check (public.tem_perfil(espaco_id, '{dono,gestor}'));

create policy regras_ler on public.regras for select to authenticated
  using (public.e_membro(espaco_id));
create policy regras_gerir on public.regras for all to authenticated
  using (public.tem_perfil(espaco_id, '{dono,gestor}'))
  with check (public.tem_perfil(espaco_id, '{dono,gestor}'));

create policy importacoes_ler on public.importacoes for select to authenticated
  using (public.e_membro(espaco_id));
create policy importacoes_criar on public.importacoes for insert to authenticated
  with check (public.tem_perfil(espaco_id, '{dono,gestor,financeiro}'));

create policy lancamentos_ler on public.lancamentos for select to authenticated
  using (public.e_membro(espaco_id));
create policy lancamentos_criar on public.lancamentos for insert to authenticated
  with check (public.tem_perfil(espaco_id, '{dono,gestor,financeiro}'));
create policy lancamentos_editar on public.lancamentos for update to authenticated
  using (
    public.tem_perfil(espaco_id, '{dono,gestor}')
    or (public.tem_perfil(espaco_id, '{financeiro}') and criado_por = auth.uid())
  )
  with check (
    public.tem_perfil(espaco_id, '{dono,gestor}')
    or (public.tem_perfil(espaco_id, '{financeiro}') and criado_por = auth.uid())
  );
create policy lancamentos_apagar on public.lancamentos for delete to authenticated
  using (
    public.tem_perfil(espaco_id, '{dono,gestor}')
    or (public.tem_perfil(espaco_id, '{financeiro}') and criado_por = auth.uid())
  );

-- Auditoria: só leitura, e só para dono e gestor. Ninguém edita nem apaga.
create policy auditoria_ler on public.auditoria for select to authenticated
  using (espaco_id is not null and public.tem_perfil(espaco_id, '{dono,gestor}'));

-- Integridade ---------------------------------------------------------------

-- Conta e categoria de um lançamento precisam ser do mesmo espaço dele.
create or replace function public.validar_lancamento() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.conta_id is not null and not exists (
    select 1 from contas where id = new.conta_id and espaco_id = new.espaco_id
  ) then
    raise exception 'A conta não pertence a este espaço';
  end if;
  if new.categoria_id is not null and not exists (
    select 1 from categorias where id = new.categoria_id and espaco_id = new.espaco_id
  ) then
    raise exception 'A categoria não pertence a este espaço';
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger lancamentos_validar before insert or update on public.lancamentos
  for each row execute function public.validar_lancamento();

create or replace function public.validar_regra() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from categorias where id = new.categoria_id and espaco_id = new.espaco_id) then
    raise exception 'A categoria não pertence a este espaço';
  end if;
  return new;
end $$;

create trigger regras_validar before insert or update on public.regras
  for each row execute function public.validar_regra();

-- Auditoria automática ------------------------------------------------------

create or replace function public.registrar_auditoria() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_espaco uuid;
  v_id text;
begin
  if tg_op = 'DELETE' then
    v_espaco := (to_jsonb(old) ->> 'espaco_id')::uuid;
    v_id := coalesce(to_jsonb(old) ->> 'id', to_jsonb(old) ->> 'user_id');
  else
    v_espaco := (to_jsonb(new) ->> 'espaco_id')::uuid;
    v_id := coalesce(to_jsonb(new) ->> 'id', to_jsonb(new) ->> 'user_id');
  end if;
  insert into auditoria (espaco_id, tabela, registro_id, acao, antes, depois)
  values (
    v_espaco, tg_table_name, v_id, lower(tg_op),
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end
  );
  return coalesce(new, old);
end $$;

create trigger aud_lancamentos after insert or update or delete on public.lancamentos
  for each row execute function public.registrar_auditoria();
create trigger aud_contas after insert or update or delete on public.contas
  for each row execute function public.registrar_auditoria();
create trigger aud_categorias after insert or update or delete on public.categorias
  for each row execute function public.registrar_auditoria();
create trigger aud_regras after insert or update or delete on public.regras
  for each row execute function public.registrar_auditoria();
create trigger aud_membros after insert or update or delete on public.membros
  for each row execute function public.registrar_auditoria();

-- Cadastro do usuário ao aceitar convite ou criar conta -----------------------

create or replace function public.novo_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into usuarios (id, email, nome)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'nome', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;

create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.novo_usuario();

-- Torna alguém dono de todos os espaços. Só roda no SQL Editor do Supabase
-- (não é exposta para usuários do site).
create or replace function public.tornar_dono(p_email text) returns void
language plpgsql security definer set search_path = public as $$
declare v_user uuid;
begin
  select id into v_user from usuarios where lower(email) = lower(p_email);
  if v_user is null then
    raise exception 'Usuário % não encontrado. Crie a conta antes.', p_email;
  end if;
  insert into membros (espaco_id, user_id, perfil)
  select id, v_user, 'dono' from espacos
  on conflict (espaco_id, user_id) do update set perfil = 'dono';
end $$;
revoke all on function public.tornar_dono(text) from public, anon, authenticated;

-- Resumo mensal (respeita RLS de quem consulta) ------------------------------

create view public.resumo_mensal with (security_invoker = true) as
select
  espaco_id,
  date_trunc('month', data)::date as mes,
  sum(valor) filter (where tipo = 'receita') as receitas,
  sum(valor) filter (where tipo = 'despesa') as despesas,
  sum(valor) filter (where tipo = 'transferencia_entrada') as transf_entradas,
  sum(valor) filter (where tipo = 'transferencia_saida') as transf_saidas
from public.lancamentos
group by espaco_id, date_trunc('month', data);

grant select on public.resumo_mensal to authenticated;

-- Saldo atual de cada conta (respeita RLS de quem consulta)
create view public.saldo_contas with (security_invoker = true) as
select
  c.id, c.espaco_id, c.nome, c.tipo, c.banco, c.ativa,
  c.saldo_inicial + coalesce(sum(
    case when l.tipo in ('receita', 'transferencia_entrada') then l.valor else -l.valor end
  ), 0) as saldo
from public.contas c
left join public.lancamentos l on l.conta_id = c.id
group by c.id;

grant select on public.saldo_contas to authenticated;

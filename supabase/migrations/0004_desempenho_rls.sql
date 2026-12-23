-- Desempenho das regras de acesso (RLS).
-- Antes, cada linha lida chamava e_membro()/tem_perfil(), que consultam a tabela
-- de membros: com milhares de lançamentos, cada consulta levava ~200 ms.
-- Agora a lista de espaços permitidos é calculada uma vez por consulta
-- (o "(select ...)" vira um InitPlan no Postgres) e cada linha só compara o id.
-- As regras continuam as mesmas, inclusive a exigência de 2FA (aal2).

create or replace function public.espacos_permitidos(p_perfis public.perfil[])
returns uuid[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(m.espaco_id), '{}')
  from public.membros m
  where public.mfa_ok() and m.user_id = auth.uid() and m.perfil = any (p_perfis)
$$;
revoke all on function public.espacos_permitidos(public.perfil[]) from public;
grant execute on function public.espacos_permitidos(public.perfil[]) to authenticated;

-- espacos
drop policy espacos_ler on public.espacos;
drop policy espacos_editar on public.espacos;
create policy espacos_ler on public.espacos for select to authenticated
  using (id = any ((select public.espacos_permitidos('{dono,gestor,financeiro,contador,leitura}'))::uuid[]));
create policy espacos_editar on public.espacos for update to authenticated
  using (id = any ((select public.espacos_permitidos('{dono}'))::uuid[]))
  with check (id = any ((select public.espacos_permitidos('{dono}'))::uuid[]));

-- membros
drop policy membros_ler on public.membros;
drop policy membros_gerir on public.membros;
create policy membros_ler on public.membros for select to authenticated
  using (espaco_id = any ((select public.espacos_permitidos('{dono,gestor,financeiro,contador,leitura}'))::uuid[]));
create policy membros_gerir on public.membros for all to authenticated
  using (espaco_id = any ((select public.espacos_permitidos('{dono}'))::uuid[]))
  with check (espaco_id = any ((select public.espacos_permitidos('{dono}'))::uuid[]));

-- contas, categorias, regras: todos leem, dono e gestor gerenciam
drop policy contas_ler on public.contas;
drop policy contas_gerir on public.contas;
create policy contas_ler on public.contas for select to authenticated
  using (espaco_id = any ((select public.espacos_permitidos('{dono,gestor,financeiro,contador,leitura}'))::uuid[]));
create policy contas_gerir on public.contas for all to authenticated
  using (espaco_id = any ((select public.espacos_permitidos('{dono,gestor}'))::uuid[]))
  with check (espaco_id = any ((select public.espacos_permitidos('{dono,gestor}'))::uuid[]));

drop policy categorias_ler on public.categorias;
drop policy categorias_gerir on public.categorias;
create policy categorias_ler on public.categorias for select to authenticated
  using (espaco_id = any ((select public.espacos_permitidos('{dono,gestor,financeiro,contador,leitura}'))::uuid[]));
create policy categorias_gerir on public.categorias for all to authenticated
  using (espaco_id = any ((select public.espacos_permitidos('{dono,gestor}'))::uuid[]))
  with check (espaco_id = any ((select public.espacos_permitidos('{dono,gestor}'))::uuid[]));

drop policy regras_ler on public.regras;
drop policy regras_gerir on public.regras;
create policy regras_ler on public.regras for select to authenticated
  using (espaco_id = any ((select public.espacos_permitidos('{dono,gestor,financeiro,contador,leitura}'))::uuid[]));
create policy regras_gerir on public.regras for all to authenticated
  using (espaco_id = any ((select public.espacos_permitidos('{dono,gestor}'))::uuid[]))
  with check (espaco_id = any ((select public.espacos_permitidos('{dono,gestor}'))::uuid[]));

-- importacoes
drop policy importacoes_ler on public.importacoes;
drop policy importacoes_criar on public.importacoes;
create policy importacoes_ler on public.importacoes for select to authenticated
  using (espaco_id = any ((select public.espacos_permitidos('{dono,gestor,financeiro,contador,leitura}'))::uuid[]));
create policy importacoes_criar on public.importacoes for insert to authenticated
  with check (espaco_id = any ((select public.espacos_permitidos('{dono,gestor,financeiro}'))::uuid[]));

-- lancamentos
drop policy lancamentos_ler on public.lancamentos;
drop policy lancamentos_criar on public.lancamentos;
drop policy lancamentos_editar on public.lancamentos;
drop policy lancamentos_apagar on public.lancamentos;
create policy lancamentos_ler on public.lancamentos for select to authenticated
  using (espaco_id = any ((select public.espacos_permitidos('{dono,gestor,financeiro,contador,leitura}'))::uuid[]));
create policy lancamentos_criar on public.lancamentos for insert to authenticated
  with check (espaco_id = any ((select public.espacos_permitidos('{dono,gestor,financeiro}'))::uuid[]));
create policy lancamentos_editar on public.lancamentos for update to authenticated
  using (
    espaco_id = any ((select public.espacos_permitidos('{dono,gestor}'))::uuid[])
    or (espaco_id = any ((select public.espacos_permitidos('{financeiro}'))::uuid[]) and criado_por = (select auth.uid()))
  )
  with check (
    espaco_id = any ((select public.espacos_permitidos('{dono,gestor}'))::uuid[])
    or (espaco_id = any ((select public.espacos_permitidos('{financeiro}'))::uuid[]) and criado_por = (select auth.uid()))
  );
create policy lancamentos_apagar on public.lancamentos for delete to authenticated
  using (
    espaco_id = any ((select public.espacos_permitidos('{dono,gestor}'))::uuid[])
    or (espaco_id = any ((select public.espacos_permitidos('{financeiro}'))::uuid[]) and criado_por = (select auth.uid()))
  );

-- auditoria
drop policy auditoria_ler on public.auditoria;
create policy auditoria_ler on public.auditoria for select to authenticated
  using (espaco_id = any ((select public.espacos_permitidos('{dono,gestor}'))::uuid[]));

-- usuarios: o próprio e quem divide algum espaço
drop policy usuarios_ler on public.usuarios;
drop policy usuarios_editar_proprio on public.usuarios;
create policy usuarios_ler on public.usuarios for select to authenticated
  using (
    (select public.mfa_ok()) and (
      id = (select auth.uid())
      or id in (
        select m.user_id from public.membros m
        where m.espaco_id = any ((select public.espacos_permitidos('{dono,gestor,financeiro,contador,leitura}'))::uuid[])
      )
    )
  );
create policy usuarios_editar_proprio on public.usuarios for update to authenticated
  using (id = (select auth.uid()) and (select public.mfa_ok()))
  with check (id = (select auth.uid()));

-- Índices para os filtros mais usados
create index if not exists lancamentos_categoria on public.lancamentos (categoria_id);
create index if not exists lancamentos_espaco_tipo_data on public.lancamentos (espaco_id, tipo, data);
create index if not exists membros_usuario on public.membros (user_id);

-- Permissões das tabelas para a API do Supabase.
-- Desde maio de 2026, projetos novos do Supabase não liberam mais as tabelas
-- do schema public para a API automaticamente. Sem estes GRANTs, o site não
-- consegue ler nada. As regras de quem vê o quê continuam no RLS
-- (0001_estrutura.sql): o GRANT só abre a porta, o RLS decide cada linha.
-- O papel anon (visitante sem login) continua sem acesso a nenhuma tabela.

grant usage on schema public to authenticated, service_role;

grant select, update on public.espacos to authenticated;
grant select, update on public.usuarios to authenticated;
grant select, insert, update, delete on public.membros to authenticated;
grant select, insert, update, delete on public.contas to authenticated;
grant select, insert, update, delete on public.categorias to authenticated;
grant select, insert, update, delete on public.regras to authenticated;
grant select, insert on public.importacoes to authenticated;
grant select, insert, update, delete on public.lancamentos to authenticated;
grant select on public.auditoria to authenticated;
grant select on public.resumo_mensal, public.saldo_contas to authenticated;

-- A chave secreta (usada só no servidor para enviar convites) precisa ler usuários.
grant select, insert, update, delete on all tables in schema public to service_role;

revoke all on all tables in schema public from anon;

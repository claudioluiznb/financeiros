# Financeiros: sistema financeiro 3 em 1

Um só sistema para a **TedPay**, a **CLTECH** e as finanças **pessoais**. Cada operação fica num espaço separado, com contas, categorias e usuários próprios, e o painel mostra tudo junto ou cada espaço sozinho.

## O que já faz (Fase 1)

- **Painel** consolidado ou por espaço: receitas, despesas, resultado, saldo das contas e os últimos 12 meses.
- **Lançamentos**: criar, editar, filtrar, buscar, mudar categoria ou espaço em lote, apagar.
- **Transferências entre espaços** (pró-labore, lucros): saem de um e entram no outro sem contar como receita no consolidado.
- **Importação de extrato e fatura** em OFX ou CSV, com categoria sugerida por regras, criação de regra com um clique, reconhecimento de parcelas e de compras já importadas.
- **Histórico da planilha** de 2015 a 2026 (3.574 lançamentos), tudo editável depois.
- **Contas e cartões**, **categorias e regras**, **usuários com perfil por espaço** e **auditoria** de tudo que muda.

## Segurança

- Login com senha (mínimo 12 caracteres) e **verificação em duas etapas obrigatória** (app autenticador). Sem ela, o banco não devolve nenhum dado.
- **Row Level Security** em todas as tabelas: cada pessoa só lê e grava nos espaços em que tem perfil. As regras estão em `supabase/migrations/0001_estrutura.sql` e são testadas em `supabase/tests/10_rls.sql`.
- Perfis: dono, gestor, financeiro, contador, leitura.
- Auditoria gravada pelo próprio banco, que ninguém consegue editar ou apagar pelo site.
- Cabeçalhos de segurança (CSP, HSTS, bloqueio de iframe) em `next.config.ts`.
- Sem cadastro aberto: só entra quem for convidado.
- Senhas e PINs de cartão **nunca** devem ser guardados no sistema.

## Como colocar no ar

Você vai precisar de contas gratuitas no [Supabase](https://supabase.com) (banco e login) e na [Vercel](https://vercel.com) (site).

### 1. Criar o banco no Supabase

1. Crie um projeto novo. Em **Region**, escolha **South America (São Paulo)**. Guarde a senha do banco num gerenciador de senhas.
2. Abra **SQL Editor**, cole o conteúdo de `supabase/migrations/0001_estrutura.sql` e clique em **Run**. Depois faça o mesmo com `0002_dados_iniciais.sql`.
3. Em **Authentication > Sign In / Providers**: desligue **Allow new users to sign up**.
4. Em **Authentication > Multi-Factor**: confirme que **TOTP (App Authenticator)** está ligado.
5. Em **Authentication > Policies** (ou Password settings): senha mínima de 12 caracteres, com letras e números, e ligue a proteção contra senhas vazadas se o plano permitir.
6. Em **Authentication > URL Configuration**: em **Site URL** coloque o endereço do site (ex.: `https://financeiros.vercel.app`) e em **Redirect URLs** adicione `https://financeiros.vercel.app/**`.
7. Em **Authentication > Emails > Templates**, troque o link dos modelos **Invite user** e **Reset password** por:
   - Convite: `{{ .SiteURL }}/auth/confirmar?token_hash={{ .TokenHash }}&type=invite&proximo=/definir-senha`
   - Senha: `{{ .SiteURL }}/auth/confirmar?token_hash={{ .TokenHash }}&type=recovery&proximo=/definir-senha`
8. O e-mail padrão do Supabase envia poucos e-mails por hora. Para convites confiáveis, configure um SMTP próprio em **Authentication > Emails > SMTP Settings** (ex.: Resend ou o e-mail do seu domínio).

### 2. Criar o seu usuário de dono

1. Em **Authentication > Users > Add user**, crie seu usuário com e-mail e senha, marcando **Auto Confirm User**.
2. No **SQL Editor**, rode (com o seu e-mail):
   ```sql
   select public.tornar_dono('seu-email@exemplo.com');
   ```
   Isso dá a você o perfil de dono nos três espaços. A partir daí, os outros acessos (sua esposa, um contador) são dados pela tela **Usuários**.

### 3. Publicar o site na Vercel

1. Na Vercel, **Add New > Project** e importe o repositório `financeiros`.
2. Em **Environment Variables**, adicione (os valores estão no Supabase em **Project Settings > API**):
   - `NEXT_PUBLIC_SUPABASE_URL`: a URL do projeto
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: a chave `anon` (pública)
   - `SUPABASE_SERVICE_ROLE_KEY`: a chave `service_role` (secreta, só no servidor; nunca compartilhe)
   - `NEXT_PUBLIC_SITE_URL`: o endereço do site
3. Clique em **Deploy**. No primeiro acesso, o site pede para cadastrar o app autenticador.

Quando tiver um domínio, aponte-o para a Vercel passando pela Cloudflare (proxy ligado) e atualize a Site URL e as Redirect URLs do Supabase.

### 4. Trazer o histórico da planilha

1. Gere o CSV a partir da planilha (precisa estar sem senha de abertura):
   ```bash
   pip install xlrd
   python3 scripts/normalizar_planilha.py "Planilha de GASTOS PF E PJ Oficial.xls" historico.csv
   ```
2. No site, abra **Histórico da planilha**, envie o `historico.csv`, confira o resumo por ano e clique em **Importar histórico**. Pode repetir sem duplicar.

## Desenvolvimento

```bash
npm install
npx supabase start          # banco local (precisa de Docker)
cp .env.example .env.local  # preencha com os dados que o comando acima mostrar
npm run dev
```

- `npm test`: testes de leitura de OFX e CSV, regras, duplicadas e conversão do histórico.
- `npm run typecheck` e `npm run lint`.
- Testes de permissão do banco: `supabase/tests/10_rls.sql` (veja o cabeçalho do arquivo).

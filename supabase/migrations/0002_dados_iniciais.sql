-- Espaços, contas e categorias iniciais. Tudo pode ser renomeado ou desativado depois.

insert into public.espacos (slug, nome, tipo, regime, cor, ordem) values
  ('tedpay', 'TedPay', 'empresa', 'Simples Nacional', '#3b4fd8', 1),
  ('cltech', 'CLTECH', 'empresa', 'Simples Nacional', '#4fc1c6', 2),
  ('pessoal', 'Pessoal', 'pessoal', null, '#f7e463', 3);

insert into public.contas (espaco_id, nome, tipo, banco)
select e.id, c.nome, c.tipo::public.tipo_conta, c.banco
from public.espacos e
join (values
  ('tedpay', 'C6 Bank PJ', 'corrente', 'C6 Bank'),
  ('cltech', 'Itaú PJ', 'corrente', 'Itaú'),
  ('pessoal', 'Itaú Personalite', 'corrente', 'Itaú'),
  ('pessoal', 'Cartão C6 Bank', 'cartao', 'C6 Bank')
) as c(slug, nome, tipo, banco) on c.slug = e.slug;

insert into public.categorias (espaco_id, grupo, nome, tipo)
select e.id, c.grupo, c.nome, c.tipo::public.tipo_categoria
from public.espacos e
join (values
  -- TedPay
  ('tedpay', 'Receitas', 'Venda de maquininhas', 'receita'),
  ('tedpay', 'Receitas', 'Residual de TPV', 'receita'),
  ('tedpay', 'Receitas', 'Aluguel de maquininhas', 'receita'),
  ('tedpay', 'Receitas', 'Outras receitas', 'receita'),
  ('tedpay', 'Custo da venda', 'Compra de maquininhas', 'despesa'),
  ('tedpay', 'Custo da venda', 'Bobinas e acessórios', 'despesa'),
  ('tedpay', 'Custo da venda', 'Frete', 'despesa'),
  ('tedpay', 'Custo da venda', 'Chips e conectividade', 'despesa'),
  ('tedpay', 'Comercial', 'Comissão de vendedores', 'despesa'),
  ('tedpay', 'Comercial', 'Marketing e anúncios', 'despesa'),
  ('tedpay', 'Comercial', 'Gestor de tráfego', 'despesa'),
  ('tedpay', 'Operação', 'Salários e prestadores', 'despesa'),
  ('tedpay', 'Operação', 'Aluguel e contas da sala', 'despesa'),
  ('tedpay', 'Operação', 'Sistemas e software', 'despesa'),
  ('tedpay', 'Operação', 'Desenvolvimento', 'despesa'),
  ('tedpay', 'Financeiro e impostos', 'DAS do Simples Nacional', 'despesa'),
  ('tedpay', 'Financeiro e impostos', 'Outros impostos', 'despesa'),
  ('tedpay', 'Financeiro e impostos', 'Tarifas bancárias', 'despesa'),
  ('tedpay', 'Financeiro e impostos', 'Contabilidade', 'despesa'),
  ('tedpay', 'Transferências', 'Pró-labore', 'transferencia'),
  ('tedpay', 'Transferências', 'Distribuição de lucros', 'transferencia'),
  ('tedpay', 'Transferências', 'Entre contas', 'transferencia'),
  -- CLTECH
  ('cltech', 'Receitas', 'Comissão PagBank', 'receita'),
  ('cltech', 'Receitas', 'Comissão Ton / Stone', 'receita'),
  ('cltech', 'Receitas', 'Comissão outras maquininhas', 'receita'),
  ('cltech', 'Receitas', 'Afiliados UOL / PagBank', 'receita'),
  ('cltech', 'Receitas', 'Afiliados e parcerias', 'receita'),
  ('cltech', 'Receitas', 'Google AdSense', 'receita'),
  ('cltech', 'Receitas', 'Produtos digitais', 'receita'),
  ('cltech', 'Receitas', 'Publis e patrocínios', 'receita'),
  ('cltech', 'Receitas', 'TedPay (até 2026)', 'receita'),
  ('cltech', 'Receitas', 'Outras receitas', 'receita'),
  ('cltech', 'Produção de conteúdo', 'Edição de vídeo', 'despesa'),
  ('cltech', 'Produção de conteúdo', 'Design e thumbs', 'despesa'),
  ('cltech', 'Produção de conteúdo', 'Equipamentos', 'despesa'),
  ('cltech', 'Marketing', 'Anúncios', 'despesa'),
  ('cltech', 'Marketing', 'Gestor de tráfego', 'despesa'),
  ('cltech', 'Marketing', 'Ferramentas e automação', 'despesa'),
  ('cltech', 'Marketing', 'Hospedagem e domínios', 'despesa'),
  ('cltech', 'Operação', 'Prestadores TedPay (até 2026)', 'despesa'),
  ('cltech', 'Operação', 'Compra de maquininhas (até 2026)', 'despesa'),
  ('cltech', 'Operação', 'Aluguel e contas da sala', 'despesa'),
  ('cltech', 'Operação', 'Plano de saúde', 'despesa'),
  ('cltech', 'Operação', 'Cartão PJ (sem detalhe)', 'despesa'),
  ('cltech', 'Operação', 'Outras despesas', 'despesa'),
  ('cltech', 'Financeiro e impostos', 'DAS do Simples Nacional', 'despesa'),
  ('cltech', 'Financeiro e impostos', 'DARF', 'despesa'),
  ('cltech', 'Financeiro e impostos', 'Contabilidade', 'despesa'),
  ('cltech', 'Produtos digitais', 'Taxas da plataforma', 'despesa'),
  ('cltech', 'Produtos digitais', 'Reembolsos', 'despesa'),
  ('cltech', 'Transferências', 'Pró-labore', 'transferencia'),
  ('cltech', 'Transferências', 'Distribuição de lucros', 'transferencia'),
  ('cltech', 'Transferências', 'Retirada para investimento', 'transferencia'),
  ('cltech', 'Transferências', 'Entre contas', 'transferencia'),
  -- Pessoal
  ('pessoal', 'Entradas', 'Aluguel recebido', 'receita'),
  ('pessoal', 'Entradas', 'Rendimentos', 'receita'),
  ('pessoal', 'Entradas', 'Comissões e afiliados (PF)', 'receita'),
  ('pessoal', 'Entradas', 'Outras entradas', 'receita'),
  ('pessoal', 'Moradia', 'Aluguel ou financiamento', 'despesa'),
  ('pessoal', 'Moradia', 'Condomínio e IPTU', 'despesa'),
  ('pessoal', 'Moradia', 'Energia', 'despesa'),
  ('pessoal', 'Moradia', 'Internet, TV e celular', 'despesa'),
  ('pessoal', 'Moradia', 'Diarista', 'despesa'),
  ('pessoal', 'Moradia', 'Manutenção e móveis', 'despesa'),
  ('pessoal', 'Alimentação', 'Supermercado', 'despesa'),
  ('pessoal', 'Alimentação', 'Restaurantes e delivery', 'despesa'),
  ('pessoal', 'Filho', 'Escola', 'despesa'),
  ('pessoal', 'Filho', 'Atividades extras', 'despesa'),
  ('pessoal', 'Filho', 'Saúde', 'despesa'),
  ('pessoal', 'Filho', 'Aniversários e compras', 'despesa'),
  ('pessoal', 'Carro', 'Combustível', 'despesa'),
  ('pessoal', 'Carro', 'Seguro', 'despesa'),
  ('pessoal', 'Carro', 'IPVA e licenciamento', 'despesa'),
  ('pessoal', 'Carro', 'Manutenção', 'despesa'),
  ('pessoal', 'Carro', 'Prestação', 'despesa'),
  ('pessoal', 'Saúde e bem-estar', 'Plano de saúde', 'despesa'),
  ('pessoal', 'Saúde e bem-estar', 'Farmácia', 'despesa'),
  ('pessoal', 'Saúde e bem-estar', 'Seguros de vida', 'despesa'),
  ('pessoal', 'Lazer e consumo', 'Viagens', 'despesa'),
  ('pessoal', 'Lazer e consumo', 'Passeios', 'despesa'),
  ('pessoal', 'Lazer e consumo', 'Assinaturas', 'despesa'),
  ('pessoal', 'Lazer e consumo', 'Roupas e eletrônicos', 'despesa'),
  ('pessoal', 'Educação', 'Cursos e livros', 'despesa'),
  ('pessoal', 'Cartões', 'Fatura do cartão (sem detalhe)', 'despesa'),
  ('pessoal', 'Outros', 'Doações e ajudas', 'despesa'),
  ('pessoal', 'Outros', 'Empréstimos e financiamentos', 'despesa'),
  ('pessoal', 'Outros', 'Despesas da empresa pagas na PF', 'despesa'),
  ('pessoal', 'Outros', 'Outras despesas', 'despesa'),
  ('pessoal', 'Investimentos e reservas', 'Aportes', 'despesa'),
  ('pessoal', 'Investimentos e reservas', 'Reserva de viagem', 'despesa'),
  ('pessoal', 'Transferências', 'Pró-labore e lucros recebidos', 'transferencia'),
  ('pessoal', 'Transferências', 'Resgate de investimento ou poupança', 'transferencia'),
  ('pessoal', 'Transferências', 'Entre contas', 'transferencia')
) as c(slug, grupo, nome, tipo) on c.slug = e.slug;

-- Regras de exemplo para faturas de cartão (o sistema aprende mais a cada importação)
insert into public.regras (espaco_id, padrao, categoria_id, prioridade)
select e.id, r.padrao, c.id, 100
from public.espacos e
join (values
  ('pessoal', 'POSTO', 'Combustível'),
  ('pessoal', 'SHELL', 'Combustível'),
  ('pessoal', 'IPIRANGA', 'Combustível'),
  ('pessoal', 'IFOOD', 'Restaurantes e delivery'),
  ('pessoal', 'RAPPI', 'Restaurantes e delivery'),
  ('pessoal', 'SUPERMERC', 'Supermercado'),
  ('pessoal', 'MERCADO', 'Supermercado'),
  ('pessoal', 'DROGARIA', 'Farmácia'),
  ('pessoal', 'FARMACIA', 'Farmácia'),
  ('pessoal', 'NETFLIX', 'Assinaturas'),
  ('pessoal', 'SPOTIFY', 'Assinaturas'),
  ('pessoal', 'UBER', 'Passeios'),
  ('cltech', 'GOOGLE ADS', 'Anúncios'),
  ('cltech', 'FACEBK', 'Anúncios'),
  ('cltech', 'CANVA', 'Ferramentas e automação'),
  ('cltech', 'HOSTINGER', 'Hospedagem e domínios')
) as r(slug, padrao, categoria) on r.slug = e.slug
join public.categorias c on c.espaco_id = e.id and c.nome = r.categoria;

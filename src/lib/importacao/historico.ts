/**
 * Converte o histórico da planilha "GASTOS PF E PJ" (totais mensais por item)
 * em lançamentos. O bloco PJ vai para a CLTECH (a TedPay funcionou dentro dela
 * até 2026) e o bloco PF para o Pessoal. Tudo fica editável depois.
 *
 * Entrada: o CSV gerado por scripts/normalizar_planilha.py, com as colunas
 * ano, mes, bloco, tipo, item, valor, nota.
 */
import Papa from "papaparse";

export type TipoLanc = "receita" | "despesa" | "transferencia_saida" | "transferencia_entrada";

export type LancamentoHistorico = {
  espaco: "cltech" | "pessoal";
  tipo: TipoLanc;
  categoria: string; // nome da categoria no espaço
  data: string;
  descricao: string;
  valor: number;
  observacao?: string;
  chave: string;
};

type Regra = [RegExp, string, TipoLanc?];

const normal = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const PJ_RECEITA: Regra[] = [
  [/tedpay/, "TedPay (até 2026)"],
  [/\bton\b|stone/, "Comissão Ton / Stone"],
  [/uol/, "Afiliados UOL / PagBank"],
  [/adsense/, "Google AdSense"],
  [/infinitepay|yelly|getnet|q2pay|quero 2 pay|sumup|modopag|nummy|sidepay|mercado pago/, "Comissão outras maquininhas"],
  [/publi|patrocin/, "Publis e patrocínios"],
  [/hotmart|monetizze|kiwify|kyte|braip|eduzz|nuvemshop|c2cpa|parceria|convvert|empresa gb/, "Afiliados e parcerias"],
];

const PJ_DESPESA: Regra[] = [
  [/pro labore/, "Pró-labore", "transferencia_saida"],
  [/invest|poupanca/, "Retirada para investimento", "transferencia_saida"],
  [/retira|retirada/, "Distribuição de lucros", "transferencia_saida"],
  [/\bdas\b/, "DAS do Simples Nacional"],
  [/darf/, "DARF"],
  [/contad|contalizei/, "Contabilidade"],
  [/plano de saude/, "Plano de saúde"],
  [/compra de maq/, "Compra de maquininhas (até 2026)"],
  [/cartao/, "Cartão PJ (sem detalhe)"],
  [/marketing|adwords|conta simples/, "Anúncios"],
  [/trafego|smart flow/, "Gestor de tráfego"],
  [/tedpay/, "Prestadores TedPay (até 2026)"],
  [/edic|editor|luli digital|video/, "Edição de vídeo"],
  [/thumb|design|carrossel|social media|s\. media/, "Design e thumbs"],
  [/botconversa|umbler|reclame aqui/, "Ferramentas e automação"],
  [/hospedag|dominio|taboola/, "Hospedagem e domínios"],
  [/aluguel|sala|edp|light/, "Aluguel e contas da sala"],
];

const PF_RECEITA: Regra[] = [
  [/retirada conta pj/, "Pró-labore e lucros recebidos", "transferencia_entrada"],
  [/retirada/, "Resgate de investimento ou poupança", "transferencia_entrada"],
  [/aluguel/, "Aluguel recebido"],
  [/rendimento/, "Rendimentos"],
  [/adsense|afiliad|hotmart|eduzz|monetizze|sidepay|facilitypay|mercado pago|sumup|paypal|empresa|c2cpa|etrade/, "Comissões e afiliados (PF)"],
];

const PF_DESPESA: Regra[] = [
  [/ipva/, "IPVA e licenciamento"],
  [/\bdas\b|darf|contad|boleto|hospedag|editor|ivanilson|marilucia|luciana e cassiana|sala comercial/, "Despesas da empresa pagas na PF"],
  [/etrade|investiment/, "Aportes"],
  [/economizar viagem/, "Reserva de viagem"],
  [/cartao|credicard|nubank/, "Fatura do cartão (sem detalhe)"],
  [/seguro carro/, "Seguro"],
  [/seguro/, "Seguros de vida"],
  [/prestacao carro/, "Prestação"],
  [/carro/, "Manutenção"],
  [/combustivel/, "Combustível"],
  [/plano de saude/, "Plano de saúde"],
  [/psicolog/, "Saúde"],
  [/escola|creche/, "Escola"],
  [/karate|futebol|natacao|musica/, "Atividades extras"],
  [/niver|aniversario|arthur/, "Aniversários e compras"],
  [/habitacao|aluguel/, "Aluguel ou financiamento"],
  [/condominio/, "Condomínio e IPTU"],
  [/light|luz|gas /, "Energia"],
  [/net combo|vivo|celular/, "Internet, TV e celular"],
  [/diarista|maria/, "Diarista"],
  [/movel/, "Manutenção e móveis"],
  [/alimenta/, "Supermercado"],
  [/curso/, "Cursos e livros"],
  [/diversao|viage/, "Viagens"],
  [/doac|doec|ajuda/, "Doações e ajudas"],
  [/emprestimo/, "Empréstimos e financiamentos"],
];

const PADRAO: Record<string, string> = {
  "PJ|Receita": "Outras receitas",
  "PJ|Despesa": "Outras despesas",
  "PF|Receita": "Outras entradas",
  "PF|Despesa": "Outras despesas",
};

const TABELAS: Record<string, Regra[]> = {
  "PJ|Receita": PJ_RECEITA,
  "PJ|Despesa": PJ_DESPESA,
  "PF|Receita": PF_RECEITA,
  "PF|Despesa": PF_DESPESA,
};

const INVERSO: Record<TipoLanc, TipoLanc> = {
  receita: "despesa",
  despesa: "receita",
  transferencia_saida: "transferencia_entrada",
  transferencia_entrada: "transferencia_saida",
};

export function classificarItem(bloco: string, tipo: string, item: string): { categoria: string; tipo: TipoLanc } {
  const chave = `${bloco}|${tipo}`;
  const base: TipoLanc = tipo === "Receita" ? "receita" : "despesa";
  const n = normal(item) + " ";
  for (const [re, categoria, t] of TABELAS[chave] ?? []) {
    if (re.test(n)) return { categoria, tipo: t ?? base };
  }
  return { categoria: PADRAO[chave] ?? "Outras despesas", tipo: base };
}

export function converterHistorico(textoCsv: string): { lancamentos: LancamentoHistorico[]; ignorados: number } {
  const r = Papa.parse<Record<string, string>>(textoCsv.replace(/^\uFEFF/, ""), {
    header: true,
    skipEmptyLines: "greedy",
  });
  const lancamentos: LancamentoHistorico[] = [];
  let ignorados = 0;
  const vistos = new Map<string, number>();
  for (const row of r.data) {
    const ano = Number(row.ano);
    const mes = Number(row.mes);
    const valorBruto = Number(row.valor);
    const bloco = row.bloco;
    const item = (row.item ?? "").trim();
    if (!ano || mes < 1 || mes > 12 || !valorBruto || !item || (bloco !== "PJ" && bloco !== "PF")) {
      ignorados++;
      continue;
    }
    const c = classificarItem(bloco, row.tipo, item);
    const tipo = valorBruto < 0 ? INVERSO[c.tipo] : c.tipo;
    const data = `${ano}-${String(mes).padStart(2, "0")}-01`;
    const base = `hist|${bloco}|${row.tipo}|${data}|${normal(item)}`;
    const n = (vistos.get(base) ?? 0) + 1;
    vistos.set(base, n);
    lancamentos.push({
      espaco: bloco === "PJ" ? "cltech" : "pessoal",
      tipo,
      categoria: c.categoria,
      data,
      descricao: item,
      valor: Math.round(Math.abs(valorBruto) * 100) / 100,
      observacao: row.nota?.trim() || undefined,
      chave: n === 1 ? base : `${base}|${n}`,
    });
  }
  return { lancamentos, ignorados };
}

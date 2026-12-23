import { describe, expect, it } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { lerData, lerValor } from "../numeros";
import { lerOfx, acharParcela } from "../ofx";
import { aplicarMapa, lerCsvBruto, sugerirMapa } from "../csv";
import { categorizar, sugerirPadrao } from "../regras";
import { chavesDedupe } from "../dedupe";
import { classificarItem, converterHistorico } from "../historico";

describe("números e datas", () => {
  it.each([
    ["1.234,56", 1234.56],
    ["-1.234,56", -1234.56],
    ["R$ 89,90", 89.9],
    ["1234.56", 1234.56],
    ["1,234.56", 1234.56],
    ["(12,30)", -12.3],
    ["12,30-", -12.3],
    ["1.000", 1000],
    ["abc", null],
  ])("lerValor(%s)", (e, s) => expect(lerValor(e)).toBe(s));

  it.each([
    ["31/12/2026", "2026-12-31"],
    ["05/01/26", "2026-01-05"],
    ["2026-12-31", "2026-12-31"],
    ["20261231120000[-3:BRT]", "2026-12-31"],
    ["31/02/2026", null],
  ])("lerData(%s)", (e, s) => expect(lerData(e)).toBe(s));
});

describe("OFX", () => {
  const ofx = `OFXHEADER:100
<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKTRANLIST>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261203000000[-3:BRT]<TRNAMT>-280.00<FITID>abc1<MEMO>POSTO IPIRANGA
</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261208<TRNAMT>-212,40<FITID>abc2<NAME>AMAZON<MEMO>AMAZON PARC 2/6
</STMTTRN>
<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20261210<TRNAMT>1500.00<FITID>abc3<MEMO>PIX RECEBIDO &amp; CIA
</STMTTRN>
</BANKTRANLIST></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`;
  it("lê as transações", () => {
    const l = lerOfx(ofx);
    expect(l).toHaveLength(3);
    expect(l[0]).toMatchObject({ data: "2026-12-03", valor: -280, descricao: "POSTO IPIRANGA", idBanco: "abc1" });
    expect(l[1]).toMatchObject({ valor: -212.4, parcela: "2/6", descricao: "AMAZON - AMAZON PARC 2/6" });
    expect(l[2].descricao).toBe("PIX RECEBIDO & CIA");
  });
  it("reconhece parcelas", () => {
    expect(acharParcela("LOJA X 02/10")).toBe("2/10");
    expect(acharParcela("PAGAMENTO 31/12")).toBeUndefined();
  });
});

describe("CSV", () => {
  it("lê fatura com ponto e vírgula e valores positivos", () => {
    const csv = "\uFEFFData;Descrição;Valor\n02/12/2026;IFOOD *RESTAURANTE;89,90\n03/12/2026;POSTO SHELL;280,00\n;linha ruim;1\n";
    const bruto = lerCsvBruto(csv);
    const mapa = sugerirMapa(bruto.colunas);
    expect(mapa).toMatchObject({ data: "Data", descricao: "Descrição", valor: "Valor" });
    const r = aplicarMapa(bruto, { data: "Data", descricao: "Descrição", valor: "Valor", inverterSinal: true });
    expect(r.erros).toBe(1);
    expect(r.linhas.map((l) => l.valor)).toEqual([-89.9, -280]);
  });
  it("aceita colunas separadas de entrada e saída", () => {
    const bruto = lerCsvBruto("data,historico,credito,debito\n2026-12-01,PIX,100.00,\n2026-12-02,TARIFA,,12.50\n");
    const r = aplicarMapa(bruto, { data: "data", descricao: "historico", entrada: "credito", saida: "debito" });
    expect(r.linhas.map((l) => l.valor)).toEqual([100, -12.5]);
  });
});

describe("regras de categoria", () => {
  const regras = [
    { padrao: "MERCADO", categoria_id: "super", prioridade: 100 },
    { padrao: "MERCADO PAGO", categoria_id: "outros", prioridade: 100 },
    { padrao: "posto", categoria_id: "combustivel", prioridade: 100 },
  ];
  it("usa o padrão mais específico e ignora acentos e caixa", () => {
    expect(categorizar("Mercado Pago *Loja", regras)).toBe("outros");
    expect(categorizar("SUPERMERCADO ZONA SUL", regras)).toBe("super");
    expect(categorizar("Pósto Ipiranga", regras)).toBe("combustivel");
    expect(categorizar("CINEMA", regras)).toBeNull();
  });
  it("sugere padrão curto", () => {
    expect(sugerirPadrao("IFOOD *RESTAURANTE 123")).toBe("IFOOD RESTAURANTE");
    expect(sugerirPadrao("AMAZON 2/6")).toBe("AMAZON");
  });
});

describe("duplicadas", () => {
  it("diferencia compras iguais no mesmo dia e usa o id do banco", () => {
    const l = [
      { data: "2026-12-01", descricao: "CAFE", valor: -5 },
      { data: "2026-12-01", descricao: "CAFE", valor: -5 },
      { data: "2026-12-01", descricao: "X", valor: -1, idBanco: "F1" },
    ];
    const k = chavesDedupe("c1", l);
    expect(new Set(k).size).toBe(3);
    expect(chavesDedupe("c1", l)).toEqual(k);
    expect(k[2]).toBe("c1|id|F1");
  });
});

describe("histórico da planilha", () => {
  it.each([
    ["PJ", "Receita", "TedPay (Lucro)", "TedPay (até 2026)", "receita"],
    ["PJ", "Receita", "UOL Afiliados", "Afiliados UOL / PagBank", "receita"],
    ["PJ", "Receita", "Ton / Stone", "Comissão Ton / Stone", "receita"],
    ["PJ", "Despesa", "Retira Pro Labore - Claudio", "Pró-labore", "transferencia_saida"],
    ["PJ", "Despesa", "Retira Lucro p/ Investimento", "Retirada para investimento", "transferencia_saida"],
    ["PJ", "Despesa", "Retira PF", "Distribuição de lucros", "transferencia_saida"],
    ["PJ", "Despesa", "DAS - Imposto", "DAS do Simples Nacional", "despesa"],
    ["PJ", "Despesa", "Luli Digital - TedPay", "Prestadores TedPay (até 2026)", "despesa"],
    ["PJ", "Despesa", "Marketing (Conta Simples) TedPay + MC", "Anúncios", "despesa"],
    ["PJ", "Despesa", "Cartão PJ Compra de Máquinas", "Compra de maquininhas (até 2026)", "despesa"],
    ["PF", "Receita", "Retirada Conta PJ - Pró Labore + Lucro", "Pró-labore e lucros recebidos", "transferencia_entrada"],
    ["PF", "Receita", "Aluguel Apto Cordovil", "Aluguel recebido", "receita"],
    ["PF", "Despesa", "Cartão C6 Bank (despesas mensais)", "Fatura do cartão (sem detalhe)", "despesa"],
    ["PF", "Despesa", "IPVA e Imp. Veicular / Cartão Porto Seguro", "IPVA e licenciamento", "despesa"],
    ["PF", "Despesa", "Seguro Carro Facility", "Seguro", "despesa"],
    ["PF", "Despesa", "Light (EDP)", "Energia", "despesa"],
    ["PF", "Despesa", "Item desconhecido", "Outras despesas", "despesa"],
  ])("%s %s %s", (bloco, tipo, item, categoria, t) => {
    expect(classificarItem(bloco, tipo, item)).toEqual({ categoria, tipo: t });
  });

  it("converte CSV e inverte valores negativos", () => {
    const csv = "ano,mes,bloco,tipo,item,valor,nota\n2026,1,PJ,Receita,Google AdSense,906.1,\n2026,2,PF,Despesa,Extras,-50,estorno\n2026,13,PF,Despesa,X,1,\n";
    const r = converterHistorico(csv);
    expect(r.ignorados).toBe(1);
    expect(r.lancamentos[0]).toMatchObject({ espaco: "cltech", tipo: "receita", data: "2026-01-01", valor: 906.1 });
    expect(r.lancamentos[1]).toMatchObject({ espaco: "pessoal", tipo: "receita", valor: 50, observacao: "estorno" });
  });

  const real = "/mnt/project-files/historico/historico-normalizado-2015-2026.csv";
  it.runIf(existsSync(real))("converte a planilha real sem chaves repetidas", () => {
    const r = converterHistorico(readFileSync(real, "utf8"));
    expect(r.lancamentos.length).toBe(3574);
    expect(new Set(r.lancamentos.map((l) => l.chave)).size).toBe(r.lancamentos.length);
  });
});

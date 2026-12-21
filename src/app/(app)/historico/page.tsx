import { HistoricoCliente } from "./HistoricoCliente";

export default function Historico() {
  return (
    <div className="space-y-5">
      <h1 className="titulo">Histórico da planilha</h1>
      <div className="cartao space-y-2 text-mudo">
        <p>
          Traz os totais mensais da planilha &quot;GASTOS PF E PJ&quot; (2015 a 2026). O bloco PJ entra na CLTECH, porque a TedPay funcionou dentro dela até 2026. O bloco PF entra no Pessoal.
        </p>
        <p>
          Cada item de cada mês vira um lançamento no dia 1º, com a categoria sugerida. Retiradas da empresa (pró-labore, lucros, poupança) entram como transferência, para não contar duas vezes. Tudo pode ser editado depois, um por um ou em lote, na tela de lançamentos (filtro Origem: Histórico).
        </p>
        <p>
          Antes, gere o CSV com <code>python3 scripts/normalizar_planilha.py planilha.xls historico.csv</code>. Pode importar de novo sem medo: o que já entrou não duplica.
        </p>
      </div>
      <HistoricoCliente />
    </div>
  );
}

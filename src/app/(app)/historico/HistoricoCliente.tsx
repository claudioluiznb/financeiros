"use client";
import { useState, useTransition } from "react";
import { converterHistorico, type LancamentoHistorico } from "@/lib/importacao/historico";
import { brl } from "@/lib/formato";
import { importarHistorico } from "./actions";

export function HistoricoCliente() {
  const [texto, setTexto] = useState("");
  const [previa, setPrevia] = useState<LancamentoHistorico[]>([]);
  const [msg, setMsg] = useState<{ ok?: string; erro?: string } | null>(null);
  const [pendente, iniciar] = useTransition();

  async function ler(f?: File) {
    setMsg(null);
    if (!f) return;
    const t = await f.text();
    const r = converterHistorico(t);
    if (!r.lancamentos.length) return setMsg({ erro: "Não reconheci o arquivo. Use o CSV gerado pelo script." });
    setTexto(t);
    setPrevia(r.lancamentos);
  }

  const anos = [...new Set(previa.map((l) => l.data.slice(0, 4)))].sort().reverse();
  const soma = (ano: string, esp: string, tipo: string) =>
    previa.filter((l) => l.data.startsWith(ano) && l.espaco === esp && l.tipo === tipo).reduce((s, l) => s + l.valor, 0);
  const porCategoria = Object.entries(
    previa.reduce<Record<string, number>>((acc, l) => {
      const k = `${l.espaco === "cltech" ? "CLTECH" : "Pessoal"} · ${l.categoria}`;
      acc[k] = (acc[k] ?? 0) + 1;
      return acc;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-4">
      <label className="cartao campo">
        CSV do histórico
        <input type="file" accept=".csv" onChange={(e) => { ler(e.target.files?.[0]); e.target.value = ""; }} className="py-2" />
      </label>
      {msg?.erro && <p className="erro">{msg.erro}</p>}
      {msg?.ok && <p className="ok">{msg.ok}</p>}
      {previa.length > 0 && (
        <>
          <div className="cartao flex flex-wrap items-center gap-3">
            <span><b>{previa.length}</b> lançamentos prontos para importar</span>
            <button
              className="botao ml-auto"
              disabled={pendente}
              onClick={() => iniciar(async () => { setMsg(await importarHistorico(texto)); setPrevia([]); })}
            >
              {pendente ? "Importando..." : "Importar histórico"}
            </button>
          </div>
          <div className="cartao rolar">
            <table className="tabela min-w-[640px]">
              <thead>
                <tr><th>Ano</th><th className="text-right">CLTECH receitas</th><th className="text-right">CLTECH despesas</th><th className="text-right">Pessoal entradas</th><th className="text-right">Pessoal despesas</th></tr>
              </thead>
              <tbody>
                {anos.map((a) => (
                  <tr key={a}>
                    <td>{a}</td>
                    <td className="text-right">{brl(soma(a, "cltech", "receita"))}</td>
                    <td className="text-right">{brl(soma(a, "cltech", "despesa"))}</td>
                    <td className="text-right">{brl(soma(a, "pessoal", "receita"))}</td>
                    <td className="text-right">{brl(soma(a, "pessoal", "despesa"))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-mudo">Sem as transferências (retiradas e resgates), que aparecem à parte nos lançamentos.</p>
          </div>
          <details className="cartao">
            <summary className="cursor-pointer font-bold">Como os itens foram classificados</summary>
            <ul className="mt-2 columns-1 text-sm md:columns-2">
              {porCategoria.map(([k, n]) => <li key={k}>{k}: {n}</li>)}
            </ul>
          </details>
        </>
      )}
    </div>
  );
}

"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import type { Categoria, Conta, Espaco } from "@/lib/dados";
import { brl, dataBr, ROTULO_TIPO } from "@/lib/formato";
import { apagarEmLote, moverEmLote, type Resultado } from "./actions";

export type Linha = { id: string; data: string; descricao: string; valor: number; tipo: string; espaco_id: string; categoria_id: string | null; conta_id: string | null; origem: string; parcela: string | null };

export function TabelaLancamentos({ linhas, espacos, categorias, contas }: { linhas: Linha[]; espacos: Espaco[]; categorias: Categoria[]; contas: Conta[] }) {
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [destino, setDestino] = useState("");
  const [confirmarApagar, setConfirmarApagar] = useState(false);
  const [msg, setMsg] = useState<Resultado>(null);
  const [pendente, iniciar] = useTransition();
  const esp = new Map(espacos.map((e) => [e.id, e]));
  const cat = new Map(categorias.map((c) => [c.id, c]));
  const conta = new Map(contas.map((c) => [c.id, c]));
  const todos = linhas.length > 0 && sel.size === linhas.length;

  const alternar = (id: string) => {
    const n = new Set(sel);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    setSel(n);
  };

  const mover = () =>
    iniciar(async () => {
      setMsg(await moverEmLote([...sel], destino));
      setSel(new Set());
    });
  const apagar = () =>
    iniciar(async () => {
      setMsg(await apagarEmLote([...sel]));
      setSel(new Set());
      setConfirmarApagar(false);
    });

  return (
    <div className="space-y-3">
      {sel.size > 0 && (
        <div className="cartao sticky top-2 z-10 flex flex-wrap items-end gap-3">
          <b className="self-center">{sel.size} selecionado{sel.size > 1 ? "s" : ""}</b>
          <label className="campo min-w-60 flex-1">
            Mover para a categoria (pode ser de outro espaço)
            <select value={destino} onChange={(e) => setDestino(e.target.value)}>
              <option value="">Escolha...</option>
              {espacos.map((e) => (
                <optgroup key={e.id} label={e.nome}>
                  {categorias.filter((c) => c.espaco_id === e.id && c.ativa).map((c) => (
                    <option key={c.id} value={c.id}>{c.grupo} · {c.nome}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <button className="botao" disabled={!destino || pendente} onClick={mover}>Aplicar</button>
          {confirmarApagar ? (
            <>
              <span className="self-center text-sm text-red-200">Apagar {sel.size}?</span>
              <button className="botao-perigo" disabled={pendente} onClick={apagar}>Sim, apagar</button>
              <button className="botao-sec" onClick={() => setConfirmarApagar(false)}>Cancelar</button>
            </>
          ) : (
            <button className="botao-perigo" onClick={() => setConfirmarApagar(true)}>Apagar</button>
          )}
        </div>
      )}
      {msg?.ok && <p className="ok">{msg.ok}</p>}
      {msg?.erro && <p className="erro">{msg.erro}</p>}
      <div className="cartao rolar p-0">
        <table className="tabela min-w-[720px]">
          <thead>
            <tr>
              <th className="w-10">
                <input type="checkbox" aria-label="Selecionar todos" className="h-5 w-5" checked={todos} onChange={() => setSel(todos ? new Set() : new Set(linhas.map((l) => l.id)))} />
              </th>
              <th>Data</th>
              <th>Descrição</th>
              <th>Espaço · categoria</th>
              <th className="text-right">Valor</th>
            </tr>
          </thead>
          <tbody>
            {linhas.length === 0 && (
              <tr>
                <td colSpan={5} className="py-6 text-center text-mudo">Nenhum lançamento com esses filtros.</td>
              </tr>
            )}
            {linhas.map((l) => {
              const e = esp.get(l.espaco_id);
              const c = l.categoria_id ? cat.get(l.categoria_id) : null;
              const entrada = l.tipo === "receita" || l.tipo === "transferencia_entrada";
              return (
                <tr key={l.id} className={sel.has(l.id) ? "bg-painel2" : ""}>
                  <td>
                    <input type="checkbox" aria-label={`Selecionar ${l.descricao}`} className="h-5 w-5" checked={sel.has(l.id)} onChange={() => alternar(l.id)} />
                  </td>
                  <td className="whitespace-nowrap">{dataBr(l.data)}</td>
                  <td>
                    <Link href={`/lancamentos/${l.id}`} className="hover:underline">{l.descricao}</Link>
                    <span className="block text-xs text-mudo">
                      {l.conta_id ? conta.get(l.conta_id)?.nome : "Sem conta"}
                      {l.parcela ? ` · parcela ${l.parcela}` : ""}
                      {l.origem !== "manual" ? ` · ${l.origem === "historico" ? "histórico" : "importado"}` : ""}
                    </span>
                  </td>
                  <td>
                    <span className="chip">
                      <span className="h-2 w-2 rounded-full" style={{ background: e?.cor }} />
                      {e?.nome}
                    </span>{" "}
                    <span className={c ? "" : "text-red-300"}>{c ? c.nome : l.tipo.startsWith("transf") ? ROTULO_TIPO[l.tipo] : "Sem categoria"}</span>
                  </td>
                  <td className={`whitespace-nowrap text-right font-bold ${entrada ? "text-cl" : "text-red-300"}`}>
                    {entrada ? "+" : "−"} {brl(l.valor)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

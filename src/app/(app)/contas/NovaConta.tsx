"use client";
import { useActionState } from "react";
import { enviarSemLimpar } from "@/lib/formulario";
import type { Espaco } from "@/lib/dados";
import { criarConta } from "./actions";

export function NovaConta({ espacos, tipos }: { espacos: Espaco[]; tipos: Record<string, string> }) {
  const [estado, acao, enviando] = useActionState(criarConta, null);
  return (
    <details className="cartao">
      <summary className="cursor-pointer font-bold">Nova conta ou cartão</summary>
      <form onSubmit={enviarSemLimpar(acao)} className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-5">
        <label className="campo">
          Espaço
          <select name="espaco_id">{espacos.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}</select>
        </label>
        <label className="campo">
          Nome
          <input name="nome" required placeholder="Itaú Personalite" maxLength={80} />
        </label>
        <label className="campo">
          Tipo
          <select name="tipo">{Object.entries(tipos).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </label>
        <label className="campo">
          Banco
          <input name="banco" maxLength={60} />
        </label>
        <label className="campo">
          Saldo inicial (R$)
          <input name="saldo_inicial" inputMode="decimal" defaultValue="0" />
        </label>
        {estado?.erro && <p className="erro col-span-full">{estado.erro}</p>}
        {estado?.ok && <p className="ok col-span-full">{estado.ok}</p>}
        <div className="col-span-full flex justify-end"><button className="botao" disabled={enviando}>Criar</button></div>
      </form>
    </details>
  );
}

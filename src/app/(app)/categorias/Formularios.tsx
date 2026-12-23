"use client";
import { useActionState } from "react";
import { enviarSemLimpar } from "@/lib/formulario";
import type { Categoria } from "@/lib/dados";
import { criarCategoria, criarRegraForm } from "./actions";

export function NovaCategoria({ espacoId, grupos }: { espacoId: string; grupos: string[] }) {
  const [estado, acao, enviando] = useActionState(criarCategoria, null);
  return (
    <form onSubmit={enviarSemLimpar(acao)} className="cartao grid grid-cols-2 gap-3 md:grid-cols-4">
      <input type="hidden" name="espaco_id" value={espacoId} />
      <label className="campo">
        Grupo
        <input name="grupo" list="grupos" required maxLength={60} />
        <datalist id="grupos">{grupos.map((g) => <option key={g} value={g} />)}</datalist>
      </label>
      <label className="campo">
        Nome
        <input name="nome" required maxLength={80} />
      </label>
      <label className="campo">
        Tipo
        <select name="tipo">
          <option value="despesa">Despesa</option>
          <option value="receita">Receita</option>
          <option value="transferencia">Transferência</option>
        </select>
      </label>
      <div className="flex items-end"><button className="botao w-full" disabled={enviando}>Criar categoria</button></div>
      {estado?.erro && <p className="erro col-span-full">{estado.erro}</p>}
      {estado?.ok && <p className="ok col-span-full">{estado.ok}</p>}
    </form>
  );
}

export function NovaRegra({ espacoId, categorias }: { espacoId: string; categorias: Categoria[] }) {
  const [estado, acao, enviando] = useActionState(criarRegraForm, null);
  return (
    <form onSubmit={enviarSemLimpar(acao)} className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <input type="hidden" name="espaco_id" value={espacoId} />
      <label className="campo">
        Texto na descrição
        <input name="padrao" required minLength={2} maxLength={120} placeholder="POSTO" />
      </label>
      <label className="campo">
        Categoria
        <select name="categoria_id" required>
          {categorias.map((c) => <option key={c.id} value={c.id}>{c.grupo} · {c.nome}</option>)}
        </select>
      </label>
      <label className="campo">
        Prioridade
        <input name="prioridade" type="number" min={1} max={1000} defaultValue={100} />
      </label>
      <div className="flex items-end"><button className="botao w-full" disabled={enviando}>Criar regra</button></div>
      {estado?.erro && <p className="erro col-span-full">{estado.erro}</p>}
      {estado?.ok && <p className="ok col-span-full">{estado.ok}</p>}
    </form>
  );
}

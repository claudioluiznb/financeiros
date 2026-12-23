"use client";
import { useActionState, useState } from "react";
import { enviarSemLimpar } from "@/lib/formulario";
import type { Categoria, Conta, Espaco } from "@/lib/dados";
import { editarLancamento } from "../actions";

type L = { id: string; espaco_id: string; conta_id: string | null; categoria_id: string | null; tipo: string; data: string; descricao: string; valor: number; observacao: string | null; origem: string; parcela: string | null };

export function EditarForm({ l, espacos, categorias, contas }: { l: L; espacos: Espaco[]; categorias: Categoria[]; contas: Conta[] }) {
  const [estado, acao, enviando] = useActionState(editarLancamento, null);
  const [espaco, setEspaco] = useState(l.espaco_id);
  const [tipo, setTipo] = useState(l.tipo);
  const tipoCat = tipo.startsWith("transferencia") ? "transferencia" : tipo;
  return (
    <form onSubmit={enviarSemLimpar(acao)} className="cartao grid grid-cols-2 gap-3 md:grid-cols-4">
      <input type="hidden" name="id" value={l.id} />
      <label className="campo">
        Espaço
        <select name="espaco_id" value={espaco} onChange={(e) => setEspaco(e.target.value)}>
          {espacos.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
        </select>
      </label>
      <label className="campo">
        Tipo
        <select name="tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="despesa">Despesa</option>
          <option value="receita">Receita</option>
          <option value="transferencia_saida">Transferência (saída)</option>
          <option value="transferencia_entrada">Transferência (entrada)</option>
        </select>
      </label>
      <label className="campo">
        Data
        <input type="date" name="data" defaultValue={l.data} required />
      </label>
      <label className="campo">
        Valor (R$)
        <input name="valor" inputMode="decimal" defaultValue={String(l.valor).replace(".", ",")} required />
      </label>
      <label className="campo col-span-2">
        Descrição
        <input name="descricao" defaultValue={l.descricao} required maxLength={200} />
      </label>
      <label className="campo">
        Conta
        <select name="conta_id" defaultValue={l.conta_id ?? ""} key={`c${espaco}`}>
          <option value="">Sem</option>
          {contas.filter((c) => c.espaco_id === espaco).map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </select>
      </label>
      <label className="campo">
        Categoria
        <select name="categoria_id" defaultValue={l.categoria_id ?? ""} key={`k${espaco}${tipoCat}`}>
          <option value="">Sem</option>
          {categorias.filter((c) => c.espaco_id === espaco && c.tipo === tipoCat).map((c) => (
            <option key={c.id} value={c.id}>{c.grupo} · {c.nome}</option>
          ))}
        </select>
      </label>
      <label className="campo col-span-full">
        Observação
        <input name="observacao" defaultValue={l.observacao ?? ""} maxLength={1000} />
      </label>
      <p className="col-span-full text-xs text-mudo">
        Origem: {l.origem === "historico" ? "histórico da planilha" : l.origem === "importacao" ? "importação de arquivo" : "manual"}
        {l.parcela ? ` · parcela ${l.parcela}` : ""}. Toda alteração fica registrada na auditoria.
      </p>
      {estado?.erro && <p className="erro col-span-full">{estado.erro}</p>}
      <div className="col-span-full flex justify-end">
        <button className="botao" disabled={enviando}>Salvar alterações</button>
      </div>
    </form>
  );
}

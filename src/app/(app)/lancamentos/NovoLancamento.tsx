"use client";
import { useActionState, useState } from "react";
import { enviarSemLimpar } from "@/lib/formulario";
import type { Categoria, Conta, Espaco } from "@/lib/dados";
import { criarLancamento, criarTransferencia } from "./actions";

const hoje = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

export function NovoLancamento({ espacos, categorias, contas }: { espacos: Espaco[]; categorias: Categoria[]; contas: Conta[] }) {
  const [aberto, setAberto] = useState(false);
  const [tipo, setTipo] = useState<"despesa" | "receita" | "transferencia">("despesa");
  const [espaco, setEspaco] = useState(espacos[0]?.id ?? "");
  const [destino, setDestino] = useState(espacos.find((e) => e.id !== espacos[0]?.id)?.id ?? "");
  const [estado, acao, enviando] = useActionState(criarLancamento, null);
  const [estadoT, acaoT, enviandoT] = useActionState(criarTransferencia, null);

  if (!aberto) return <button className="botao" onClick={() => setAberto(true)}>Novo lançamento</button>;

  const cats = (esp: string, t: string) => categorias.filter((c) => c.espaco_id === esp && c.tipo === t && c.ativa);
  const contasDe = (esp: string) => contas.filter((c) => c.espaco_id === esp && c.ativa);
  const Opcoes = ({ lista }: { lista: { id: string; nome: string; grupo?: string }[] }) => (
    <>
      <option value="">Sem</option>
      {lista.map((c) => (
        <option key={c.id} value={c.id}>{c.grupo ? `${c.grupo} · ` : ""}{c.nome}</option>
      ))}
    </>
  );

  return (
    <div className="cartao space-y-4">
      <div className="flex flex-wrap gap-2" role="tablist">
        {(["despesa", "receita", "transferencia"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tipo === t} onClick={() => setTipo(t)} className={tipo === t ? "botao" : "botao-sec"}>
            {t === "despesa" ? "Despesa" : t === "receita" ? "Receita" : "Transferência entre espaços"}
          </button>
        ))}
        <button className="link ml-auto" onClick={() => setAberto(false)}>Fechar</button>
      </div>

      {tipo !== "transferencia" ? (
        <form onSubmit={enviarSemLimpar(acao)} className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <input type="hidden" name="tipo" value={tipo} />
          <label className="campo">
            Espaço
            <select name="espaco_id" value={espaco} onChange={(e) => setEspaco(e.target.value)}>
              {espacos.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
            </select>
          </label>
          <label className="campo">
            Data
            <input type="date" name="data" defaultValue={hoje()} required />
          </label>
          <label className="campo col-span-2">
            Descrição
            <input name="descricao" required maxLength={200} />
          </label>
          <label className="campo">
            Valor (R$)
            <input name="valor" inputMode="decimal" required placeholder="0,00" />
          </label>
          <label className="campo">
            Conta
            <select name="conta_id"><Opcoes lista={contasDe(espaco)} /></select>
          </label>
          <label className="campo col-span-2">
            Categoria
            <select name="categoria_id"><Opcoes lista={cats(espaco, tipo)} /></select>
          </label>
          <label className="campo col-span-2 md:col-span-3">
            Observação
            <input name="observacao" maxLength={1000} />
          </label>
          <div className="flex items-end">
            <button className="botao w-full" disabled={enviando}>Salvar</button>
          </div>
          {estado?.erro && <p className="erro col-span-full">{estado.erro}</p>}
          {estado?.ok && <p className="ok col-span-full">{estado.ok}</p>}
        </form>
      ) : (
        <form onSubmit={enviarSemLimpar(acaoT)} className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <p className="col-span-full text-sm text-mudo">
            Use para pró-labore, distribuição de lucros ou dinheiro que passa de um espaço para outro. Sai de um e entra no outro, sem contar como receita no consolidado.
          </p>
          <label className="campo">
            Sai de
            <select name="origem_espaco" value={espaco} onChange={(e) => setEspaco(e.target.value)}>
              {espacos.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
            </select>
          </label>
          <label className="campo">
            Conta de saída
            <select name="origem_conta"><Opcoes lista={contasDe(espaco)} /></select>
          </label>
          <label className="campo col-span-2">
            Categoria na saída
            <select name="origem_categoria"><Opcoes lista={cats(espaco, "transferencia")} /></select>
          </label>
          <label className="campo">
            Entra em
            <select name="destino_espaco" value={destino} onChange={(e) => setDestino(e.target.value)}>
              {espacos.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
            </select>
          </label>
          <label className="campo">
            Conta de entrada
            <select name="destino_conta"><Opcoes lista={contasDe(destino)} /></select>
          </label>
          <label className="campo col-span-2">
            Categoria na entrada
            <select name="destino_categoria"><Opcoes lista={cats(destino, "transferencia")} /></select>
          </label>
          <label className="campo">
            Data
            <input type="date" name="data" defaultValue={hoje()} required />
          </label>
          <label className="campo col-span-2">
            Descrição
            <input name="descricao" required defaultValue="Pró-labore" maxLength={200} />
          </label>
          <label className="campo">
            Valor (R$)
            <input name="valor" inputMode="decimal" required placeholder="0,00" />
          </label>
          <div className="col-span-full flex justify-end">
            <button className="botao" disabled={enviandoT}>Registrar transferência</button>
          </div>
          {estadoT?.erro && <p className="erro col-span-full">{estadoT.erro}</p>}
          {estadoT?.ok && <p className="ok col-span-full">{estadoT.ok}</p>}
        </form>
      )}
    </div>
  );
}

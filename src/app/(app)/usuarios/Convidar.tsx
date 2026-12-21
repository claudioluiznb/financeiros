"use client";
import { useActionState } from "react";
import { enviarSemLimpar } from "@/lib/formulario";
import type { Espaco } from "@/lib/dados";
import { ROTULO_PERFIL } from "@/lib/formato";
import { convidar } from "./actions";

export function Convidar({ espacos }: { espacos: Espaco[] }) {
  const [estado, acao, enviando] = useActionState(convidar, null);
  return (
    <details className="cartao">
      <summary className="cursor-pointer font-bold">Convidar pessoa</summary>
      <form onSubmit={enviarSemLimpar(acao)} className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-5">
        <label className="campo">
          Nome
          <input name="nome" maxLength={80} />
        </label>
        <label className="campo">
          E-mail
          <input name="email" type="email" required />
        </label>
        {espacos.map((e) => (
          <label key={e.id} className="campo">
            {e.nome}
            <select name={`perfil_${e.id}`} defaultValue="">
              <option value="">Sem acesso</option>
              {Object.entries(ROTULO_PERFIL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
        ))}
        {estado?.erro && <p className="erro col-span-full">{estado.erro}</p>}
        {estado?.ok && <p className="ok col-span-full">{estado.ok}</p>}
        <div className="col-span-full flex justify-end"><button className="botao" disabled={enviando}>Enviar convite</button></div>
      </form>
    </details>
  );
}

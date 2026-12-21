import { contexto, podeGerir } from "@/lib/dados";
import { brl } from "@/lib/formato";
import { NovaConta } from "./NovaConta";
import { alternarConta } from "./actions";

const TIPOS: Record<string, string> = { corrente: "Conta corrente", poupanca: "Poupança", cartao: "Cartão de crédito", investimento: "Investimento", carteira: "Carteira digital", outro: "Outro" };

export default async function Contas() {
  const { supabase, espacos, perfis } = await contexto();
  const { data } = await supabase.from("saldo_contas").select("id, espaco_id, nome, tipo, banco, ativa, saldo").order("nome");
  const gerir = espacos.filter((e) => podeGerir(perfis.get(e.id)));
  return (
    <div className="space-y-5">
      <h1 className="titulo">Contas e cartões</h1>
      <p className="mudo">O saldo é o saldo inicial mais tudo que entrou, menos tudo que saiu pela conta. No cartão, o saldo negativo é o que está em aberto.</p>
      {gerir.length > 0 && <NovaConta espacos={gerir} tipos={TIPOS} />}
      <div className="grid gap-4 md:grid-cols-3">
        {espacos.map((e) => (
          <section key={e.id} className="cartao" style={{ borderTop: `5px solid ${e.cor}` }}>
            <h2 className="subtitulo mb-2">{e.nome}</h2>
            <ul className="space-y-2">
              {(data ?? []).filter((c) => c.espaco_id === e.id).map((c) => (
                <li key={c.id} className={`rounded-lg bg-painel2 p-3 ${c.ativa ? "" : "opacity-50"}`}>
                  <div className="flex justify-between gap-2">
                    <b>{c.nome}</b>
                    <b className={Number(c.saldo) < 0 ? "text-red-300" : ""}>{brl(c.saldo)}</b>
                  </div>
                  <p className="text-xs text-mudo">{TIPOS[c.tipo]}{c.banco ? ` · ${c.banco}` : ""}</p>
                  {podeGerir(perfis.get(e.id)) && (
                    <form action={alternarConta.bind(null, c.id, !c.ativa)}>
                      <button className="link text-xs">{c.ativa ? "Desativar" : "Reativar"}</button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

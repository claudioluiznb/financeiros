import { contexto, carregarCategorias, carregarContas, podeLancar } from "@/lib/dados";
import { ImportarCliente } from "./ImportarCliente";

export default async function Importar() {
  const { supabase, espacos, perfis } = await contexto();
  const permitidos = espacos.filter((e) => podeLancar(perfis.get(e.id)));
  const [categorias, contas, { data: regras }] = await Promise.all([
    carregarCategorias(),
    carregarContas(),
    supabase.from("regras").select("espaco_id, padrao, categoria_id, prioridade").eq("ativa", true),
  ]);
  return (
    <div className="space-y-5">
      <h1 className="titulo">Importar extrato ou fatura</h1>
      <p className="mudo">
        Aceita OFX (o melhor formato: C6 Bank e Itaú exportam no app ou internet banking) e CSV. O arquivo é lido no seu navegador; só as linhas que você confirmar são enviadas.
      </p>
      {permitidos.length === 0 ? (
        <p className="erro">Seu perfil não permite importar em nenhum espaço.</p>
      ) : (
        <ImportarCliente
          espacos={permitidos}
          categorias={categorias.filter((c) => c.ativa)}
          contas={contas.filter((c) => c.ativa)}
          regras={(regras ?? []) as { espaco_id: string; padrao: string; categoria_id: string; prioridade: number }[]}
        />
      )}
    </div>
  );
}

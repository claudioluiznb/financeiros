import { contexto, carregarCategorias, podeGerir } from "@/lib/dados";
import { NovaCategoria, NovaRegra } from "./Formularios";
import { alternarCategoria, apagarRegra, renomearCategoria } from "./actions";

const TIPO: Record<string, string> = { receita: "Receita", despesa: "Despesa", transferencia: "Transferência" };

export default async function Categorias({ searchParams }: { searchParams: Promise<{ espaco?: string }> }) {
  const { espaco: slug } = await searchParams;
  const { supabase, espacos, perfis } = await contexto();
  const espaco = espacos.find((e) => e.slug === slug) ?? espacos[0];
  const categorias = (await carregarCategorias()).filter((c) => c.espaco_id === espaco.id);
  const { data: regras } = await supabase.from("regras").select("id, padrao, categoria_id, prioridade").eq("espaco_id", espaco.id).order("prioridade").order("padrao");
  const gerir = podeGerir(perfis.get(espaco.id));
  const grupos = [...new Set(categorias.map((c) => c.grupo))];
  const nomeCat = new Map(categorias.map((c) => [c.id, c.nome]));

  return (
    <div className="space-y-5">
      <h1 className="titulo">Categorias e regras</h1>
      <div className="flex flex-wrap gap-2">
        {espacos.map((e) => (
          <a key={e.id} href={`/categorias?espaco=${e.slug}`} className={`rounded-md px-3 py-2 ${e.id === espaco.id ? "bg-texto font-bold text-fundo" : "bg-painel2 text-mudo"}`}>
            {e.nome}
          </a>
        ))}
      </div>

      <section className="cartao space-y-3">
        <h2 className="subtitulo">Regras automáticas</h2>
        <p className="mudo text-sm">
          Quando a descrição de uma compra importada contém o texto da regra, ela já entra com a categoria. Menor prioridade vence; no empate, vence o texto mais longo.
        </p>
        {gerir && <NovaRegra espacoId={espaco.id} categorias={categorias.filter((c) => c.ativa)} />}
        <div className="rolar">
          <table className="tabela">
            <thead><tr><th>Se a descrição contém</th><th>Categoria</th><th>Prioridade</th><th /></tr></thead>
            <tbody>
              {(regras ?? []).map((r) => (
                <tr key={r.id}>
                  <td className="font-mono">{r.padrao}</td>
                  <td>{nomeCat.get(r.categoria_id)}</td>
                  <td>{r.prioridade}</td>
                  <td className="text-right">
                    {gerir && (
                      <form action={apagarRegra.bind(null, r.id)}><button className="link text-sm">Apagar</button></form>
                    )}
                  </td>
                </tr>
              ))}
              {!regras?.length && <tr><td colSpan={4} className="text-mudo">Nenhuma regra ainda.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="subtitulo">Categorias de {espaco.nome}</h2>
        {gerir && <NovaCategoria espacoId={espaco.id} grupos={grupos} />}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {grupos.map((g) => (
            <div key={g} className="cartao">
              <h3 className="font-display mb-2 font-extrabold">{g}</h3>
              <ul className="space-y-1">
                {categorias.filter((c) => c.grupo === g).map((c) => (
                  <li key={c.id} className={`flex items-center justify-between gap-2 ${c.ativa ? "" : "opacity-50"}`}>
                    {gerir ? (
                      <details className="flex-1">
                        <summary className="cursor-pointer">{c.nome} <span className="text-xs text-mudo">· {TIPO[c.tipo]}</span></summary>
                        <form action={renomearCategoria.bind(null, c.id)} className="mt-2 grid gap-2">
                          <input className="entrada" name="grupo" defaultValue={c.grupo} aria-label="Grupo" />
                          <input className="entrada" name="nome" defaultValue={c.nome} aria-label="Nome" />
                          <button className="botao-sec">Salvar</button>
                        </form>
                        <form action={alternarCategoria.bind(null, c.id, !c.ativa)}>
                          <button className="link mt-1 text-xs">{c.ativa ? "Desativar" : "Reativar"}</button>
                        </form>
                      </details>
                    ) : (
                      <span>{c.nome} <span className="text-xs text-mudo">· {TIPO[c.tipo]}</span></span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

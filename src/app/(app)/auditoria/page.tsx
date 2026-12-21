import { contexto, podeGerir } from "@/lib/dados";

const ACAO: Record<string, string> = { insert: "criou", update: "alterou", delete: "apagou" };
const TABELA: Record<string, string> = { lancamentos: "lançamento", contas: "conta", categorias: "categoria", regras: "regra", membros: "acesso" };

export default async function Auditoria({ searchParams }: { searchParams: Promise<{ pagina?: string }> }) {
  const { pagina: p } = await searchParams;
  const pagina = Math.max(1, Number(p) || 1);
  const { supabase, espacos, perfis } = await contexto();
  if (!espacos.some((e) => podeGerir(perfis.get(e.id)))) {
    return <p className="erro">Só dono e gestor veem a auditoria.</p>;
  }
  const [{ data: eventos }, { data: usuarios }] = await Promise.all([
    supabase.from("auditoria").select("id, espaco_id, tabela, acao, antes, depois, user_id, created_at").order("created_at", { ascending: false }).range((pagina - 1) * 100, pagina * 100 - 1),
    supabase.from("usuarios").select("id, nome, email"),
  ]);
  const nome = new Map((usuarios ?? []).map((u) => [u.id, u.nome || u.email]));
  const esp = new Map(espacos.map((e) => [e.id, e.nome]));
  const quando = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
  const resumo = (r: Record<string, unknown> | null) => (r ? String(r.descricao ?? r.nome ?? r.padrao ?? r.perfil ?? "") : "");

  return (
    <div className="space-y-5">
      <h1 className="titulo">Auditoria</h1>
      <p className="mudo">Tudo que foi criado, alterado ou apagado, por quem e quando. Este registro não pode ser editado nem apagado por ninguém pelo site.</p>
      <div className="cartao rolar p-0">
        <table className="tabela min-w-[640px]">
          <thead><tr><th>Quando</th><th>Quem</th><th>O quê</th><th>Espaço</th></tr></thead>
          <tbody>
            {(eventos ?? []).map((ev) => (
              <tr key={ev.id}>
                <td className="whitespace-nowrap">{quando.format(new Date(ev.created_at))}</td>
                <td>{ev.user_id ? nome.get(ev.user_id) ?? "Usuário removido" : "Sistema"}</td>
                <td>
                  {ACAO[ev.acao] ?? ev.acao} {TABELA[ev.tabela] ?? ev.tabela}: <span className="text-mudo">{resumo((ev.depois ?? ev.antes) as Record<string, unknown>)}</span>
                  {ev.acao === "update" && ev.antes?.valor !== ev.depois?.valor && ev.tabela === "lancamentos" && (
                    <span className="block text-xs text-mudo">valor {String(ev.antes?.valor)} → {String(ev.depois?.valor)}</span>
                  )}
                </td>
                <td>{esp.get(ev.espaco_id) ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <nav className="flex gap-2">
        {pagina > 1 && <a className="botao-sec flex items-center" href={`/auditoria?pagina=${pagina - 1}`}>Anterior</a>}
        {(eventos?.length ?? 0) === 100 && <a className="botao-sec flex items-center" href={`/auditoria?pagina=${pagina + 1}`}>Próxima</a>}
      </nav>
    </div>
  );
}

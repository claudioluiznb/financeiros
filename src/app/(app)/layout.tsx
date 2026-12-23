import { LinkCarregando as Link } from "@/components/LinkCarregando";
import { contexto } from "@/lib/dados";
import { sair } from "@/app/login/actions";

const MENU = [
  ["/", "Painel"],
  ["/lancamentos", "Lançamentos"],
  ["/importar", "Importar extrato ou fatura"],
  ["/contas", "Contas e cartões"],
  ["/categorias", "Categorias e regras"],
  ["/historico", "Histórico da planilha"],
  ["/usuarios", "Usuários"],
  ["/auditoria", "Auditoria"],
];

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const { user, espacos, erroBanco } = await contexto();
  return (
    <div className="min-h-screen md:grid md:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="border-b border-linha bg-[#0d173d] p-3 md:min-h-screen md:border-r md:border-b-0">
        <p className="font-display px-2 py-2 text-lg font-extrabold">Financeiro 3 em 1</p>
        <nav className="flex gap-1 overflow-x-auto md:flex-col" aria-label="Menu">
          {MENU.map(([href, rotulo]) => (
            <Link key={href} href={href} className="shrink-0 rounded-md px-2 py-2.5 text-mudo hover:bg-painel2 hover:text-texto">
              {rotulo}
            </Link>
          ))}
        </nav>
        <div className="mt-4 hidden space-y-1 border-t border-linha pt-3 md:block">
          {espacos.map((e) => (
            <Link key={e.id} href={`/?espaco=${e.slug}`} className="flex items-center gap-2 rounded-md px-2 py-2 text-mudo hover:bg-painel2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: e.cor }} />
              {e.nome}
            </Link>
          ))}
        </div>
        <form action={sair} className="mt-4 hidden border-t border-linha pt-3 md:block">
          <p className="truncate px-2 text-xs text-mudo">{user.email}</p>
          <button className="link px-2 py-2 text-sm">Sair</button>
        </form>
      </aside>
      <main className="mx-auto w-full max-w-[1240px] p-4 md:p-6">
        {erroBanco ? (
          <div className="cartao space-y-2">
            <h1 className="titulo">O banco recusou a leitura dos dados</h1>
            <p className="mudo">Isso costuma ser falta de permissão nas tabelas. Confira se todas as migrations da pasta supabase/migrations foram rodadas no SQL Editor.</p>
            <p className="erro">Mensagem do banco: {erroBanco}</p>
          </div>
        ) : espacos.length === 0 ? (
          <div className="cartao">
            <h1 className="titulo">Você ainda não tem acesso a nenhum espaço</h1>
            <p className="mudo mt-2">Peça ao dono do sistema para liberar seu acesso.</p>
          </div>
        ) : (
          children
        )}
      </main>
    </div>
  );
}

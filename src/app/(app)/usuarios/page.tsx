import { contexto } from "@/lib/dados";
import { ROTULO_PERFIL } from "@/lib/formato";
import { Convidar } from "./Convidar";
import { mudarPerfil } from "./actions";

export default async function Usuarios() {
  const { supabase, espacos, perfis, user } = await contexto();
  const [{ data: membros }, { data: usuarios }] = await Promise.all([
    supabase.from("membros").select("espaco_id, user_id, perfil"),
    supabase.from("usuarios").select("id, nome, email").order("nome"),
  ]);
  const donoDe = espacos.filter((e) => perfis.get(e.id) === "dono");

  return (
    <div className="space-y-5">
      <h1 className="titulo">Usuários e permissões</h1>
      <div className="cartao text-sm text-mudo">
        <p><b className="text-texto">Dono</b>: tudo, inclusive dar acessos. <b className="text-texto">Gestor</b>: lança, edita, gerencia contas, categorias e regras, vê a auditoria. <b className="text-texto">Financeiro</b>: lança e importa, edita só o que lançou. <b className="text-texto">Contador</b>: vê e exporta. <b className="text-texto">Leitura</b>: só vê.</p>
        <p className="mt-1">Todos precisam da verificação em duas etapas para ver qualquer dado.</p>
      </div>
      {donoDe.length > 0 && <Convidar espacos={donoDe} />}
      <div className="cartao rolar p-0">
        <table className="tabela stack min-w-[600px]">
          <thead>
            <tr>
              <th>Usuário</th>
              {espacos.map((e) => <th key={e.id}>{e.nome}</th>)}
            </tr>
          </thead>
          <tbody>
            {(usuarios ?? []).map((u) => (
              <tr key={u.id}>
                <td><b>{u.nome}</b><span className="block text-xs text-mudo">{u.email}</span></td>
                {espacos.map((e) => {
                  const m = (membros ?? []).find((x) => x.user_id === u.id && x.espaco_id === e.id);
                  const posso = perfis.get(e.id) === "dono" && u.id !== user.id;
                  return (
                    <td key={e.id}>
                      {posso ? (
                        <form action={mudarPerfil.bind(null, e.id, u.id)} className="flex gap-1">
                          <select name="perfil" defaultValue={m?.perfil ?? "remover"} className="entrada" aria-label={`Perfil em ${e.nome}`}>
                            <option value="remover">Sem acesso</option>
                            {Object.entries(ROTULO_PERFIL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                          </select>
                          <button className="botao-sec px-2 text-sm">OK</button>
                        </form>
                      ) : (
                        <span className={m ? "" : "text-mudo"}>{m ? ROTULO_PERFIL[m.perfil as string] : "Sem acesso"}</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

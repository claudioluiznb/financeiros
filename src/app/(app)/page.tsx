import { LinkCarregando as Link } from "@/components/LinkCarregando";
import { SeletorMes } from "@/components/SeletorMes";
import { anosDisponiveis } from "@/lib/periodo";
import { contexto } from "@/lib/dados";
import { brl, dataBr, mesAtual, mesCurto, somarMeses, ROTULO_TIPO } from "@/lib/formato";

type Resumo = { espaco_id: string; mes: string; receitas: number | null; despesas: number | null };

export default async function Painel({ searchParams }: { searchParams: Promise<{ espaco?: string; mes?: string }> }) {
  const { espaco: slug, mes: mesParam } = await searchParams;
  const { supabase, espacos } = await contexto();
  const selecionado = espacos.find((e) => e.slug === slug);
  const ids = selecionado ? [selecionado.id] : espacos.map((e) => e.id);
  const mes = /^\d{4}-\d{2}$/.test(mesParam ?? "") ? mesParam! : mesAtual();
  const inicio = somarMeses(mes, -11);

  const [{ data: resumo }, { data: saldos }, { data: ultimos }, semCategoria] = await Promise.all([
    supabase.from("resumo_mensal").select("espaco_id, mes, receitas, despesas").in("espaco_id", ids).gte("mes", `${inicio}-01`).lte("mes", `${mes}-01`),
    supabase.from("saldo_contas").select("id, espaco_id, nome, saldo, ativa").in("espaco_id", ids).eq("ativa", true),
    supabase
      .from("lancamentos")
      .select("id, data, descricao, valor, tipo, espaco_id, categorias(nome)")
      .in("espaco_id", ids)
      .order("data", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(8),
    contarSemCategoria(ids),
  ]);

  const linhas = (resumo ?? []) as Resumo[];
  const doMes = linhas.filter((r) => r.mes.startsWith(mes));
  const receitas = doMes.reduce((s, r) => s + Number(r.receitas ?? 0), 0);
  const despesas = doMes.reduce((s, r) => s + Number(r.despesas ?? 0), 0);
  const mesAnterior = linhas.filter((r) => r.mes.startsWith(somarMeses(mes, -1)));
  const recAnt = mesAnterior.reduce((s, r) => s + Number(r.receitas ?? 0), 0);
  const saldoTotal = (saldos ?? []).reduce((s, c) => s + Number(c.saldo ?? 0), 0);
  const variacao = recAnt ? Math.round(((receitas - recAnt) / recAnt) * 100) : null;

  const meses = Array.from({ length: 12 }, (_, i) => somarMeses(inicio, i));
  const porMes = meses.map((m) => {
    const itens = espacos
      .filter((e) => ids.includes(e.id))
      .map((e) => {
        const r = linhas.find((l) => l.espaco_id === e.id && l.mes.startsWith(m));
        return { espaco: e, rec: Number(r?.receitas ?? 0), desp: Number(r?.despesas ?? 0) };
      });
    return { m, itens, rec: itens.reduce((s, i) => s + i.rec, 0), desp: itens.reduce((s, i) => s + i.desp, 0) };
  });
  const maximo = Math.max(1, ...porMes.map((p) => Math.max(p.rec, p.desp)));
  const corDe = (id: string) => espacos.find((e) => e.id === id)?.cor ?? "#888";
  const nomeDe = (id: string) => espacos.find((e) => e.id === id)?.nome ?? "";
  const q = (extra: Record<string, string>) => {
    const p = new URLSearchParams({ ...(slug ? { espaco: slug } : {}), mes, ...extra });
    return `/?${p}`;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <Link href={`/?mes=${mes}`} className={`rounded-md px-3 py-2 ${!selecionado ? "bg-texto font-bold text-fundo" : "bg-painel2 text-mudo"}`}>
          Consolidado
        </Link>
        {espacos.map((e) => (
          <Link key={e.id} href={`/?espaco=${e.slug}&mes=${mes}`} className={`rounded-md px-3 py-2 ${selecionado?.id === e.id ? "bg-texto font-bold text-fundo" : "bg-painel2 text-mudo"}`}>
            {e.nome}
          </Link>
        ))}
        <span className="ml-auto flex items-center gap-1">
          <Link className="botao-sec flex items-center" href={q({ mes: somarMeses(mes, -1) })} aria-label="Mês anterior">‹</Link>
          <SeletorMes mes={mes} anos={anosDisponiveis(Number(mesAtual().slice(0, 4)))} base={slug ? { espaco: slug } : {}} />
          <Link className="botao-sec flex items-center" href={q({ mes: somarMeses(mes, 1) })} aria-label="Próximo mês">›</Link>
        </span>
      </div>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi rotulo="Receitas" valor={brl(receitas)} nota={variacao === null ? "" : `${variacao >= 0 ? "+" : ""}${variacao}% vs mês anterior`} />
        <Kpi rotulo="Despesas" valor={brl(despesas)} />
        <Kpi rotulo="Resultado" valor={brl(receitas - despesas)} nota={receitas ? `${Math.round(((receitas - despesas) / receitas) * 100)}% de margem` : ""} destaque={receitas - despesas < 0} />
        <Kpi rotulo="Saldo em contas" valor={brl(saldoTotal)} nota={`${saldos?.length ?? 0} contas`} />
      </section>
      <p className="text-xs text-mudo">Transferências entre espaços (pró-labore, lucros, resgates) não contam como receita nem despesa.</p>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="cartao">
          <h2 className="subtitulo mb-3">Receitas e despesas, últimos 12 meses</h2>
          <div className="flex h-48 items-end gap-1.5 border-b border-linha">
            {porMes.map((p) => (
              <div key={p.m} className="flex h-full flex-1 items-end gap-0.5" title={`${mesCurto(`${p.m}-01`)}: receitas ${brl(p.rec)}, despesas ${brl(p.desp)}`}>
                <div className="flex h-full flex-1 flex-col-reverse">
                  {p.itens.map((i) => (
                    <span key={i.espaco.id} style={{ height: `${(i.rec / maximo) * 100}%`, background: i.espaco.cor }} className="block" />
                  ))}
                </div>
                <div className="flex h-full flex-1 flex-col-reverse">
                  <span style={{ height: `${(p.desp / maximo) * 100}%` }} className="block bg-alerta/70" />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-1 flex gap-1.5 text-[11px] text-mudo">
            {porMes.map((p) => (
              <span key={p.m} className="flex-1 text-center">{mesCurto(`${p.m}-01`).slice(0, 3)}</span>
            ))}
          </div>
          <p className="mt-2 text-xs text-mudo">Barra colorida: receitas por espaço. Barra vermelha: despesas.</p>
        </div>

        <div className="cartao">
          <h2 className="subtitulo mb-2">Últimos lançamentos</h2>
          {(ultimos ?? []).length === 0 && <p className="mudo">Nenhum lançamento ainda. Comece importando um extrato ou o histórico.</p>}
          <ul>
            {(ultimos ?? []).map((l) => {
              const entrada = l.tipo === "receita" || l.tipo === "transferencia_entrada";
              const cat = (l.categorias as unknown as { nome: string } | null)?.nome;
              return (
                <li key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 border-b border-linha/60 py-2 last:border-0">
                  <span className="truncate">{l.descricao}</span>
                  <b className={entrada ? "text-cl" : "text-red-300"}>{entrada ? "+" : "−"}{brl(l.valor).replace("R$", "").trim()}</b>
                  <span className="flex items-center gap-1.5 text-xs text-mudo">
                    <span className="h-2 w-2 rounded-full" style={{ background: corDe(l.espaco_id) }} />
                    {nomeDe(l.espaco_id)} · {cat ?? ROTULO_TIPO[l.tipo]} · {dataBr(l.data)}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <SemCategoria total={semCategoria} />
    </div>
  );
}

async function contarSemCategoria(ids: string[]) {
  const { supabase } = await contexto();
  const { count } = await supabase.from("lancamentos").select("id", { count: "exact", head: true }).in("espaco_id", ids).is("categoria_id", null).in("tipo", ["receita", "despesa"]);
  return count ?? 0;
}

function SemCategoria({ total }: { total: number }) {
  if (!total) return null;
  return (
    <Link href="/lancamentos?sem_categoria=1" className="flex items-center gap-2 rounded-lg bg-alerta/20 px-4 py-3 text-red-100 hover:bg-alerta/30">
      <span className="h-2.5 w-2.5 rounded-full bg-alerta" />
      {total} lançamento{total > 1 ? "s" : ""} sem categoria. Clique para revisar.
    </Link>
  );
}

function Kpi({ rotulo, valor, nota, destaque }: { rotulo: string; valor: string; nota?: string; destaque?: boolean }) {
  return (
    <div className="rounded-xl bg-painel2 p-4">
      <p className="text-sm text-mudo">{rotulo}</p>
      <p className={`font-display text-xl font-extrabold md:text-2xl ${destaque ? "text-red-300" : ""}`}>{valor}</p>
      {nota && <p className="text-xs text-mudo">{nota}</p>}
    </div>
  );
}

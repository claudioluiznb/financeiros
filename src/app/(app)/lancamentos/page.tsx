import Link from "next/link";
import { contexto, carregarCategorias, carregarContas, podeLancar } from "@/lib/dados";
import { brl, mesAtual } from "@/lib/formato";
import { anosDisponiveis, lerPeriodo, NOMES_MESES } from "@/lib/periodo";
import { NovoLancamento } from "./NovoLancamento";
import { TabelaLancamentos, type Linha } from "./TabelaLancamentos";

const POR_PAGINA = 100;

type Filtros = { espaco?: string; ano?: string; mes?: string; dia?: string; categoria?: string; busca?: string; sem_categoria?: string; origem?: string; pagina?: string };

export default async function Lancamentos({ searchParams }: { searchParams: Promise<Filtros> }) {
  const f = await searchParams;
  const { supabase, espacos, perfis } = await contexto();
  const [categorias, contas] = await Promise.all([carregarCategorias(), carregarContas()]);
  const pagina = Math.max(1, Number(f.pagina) || 1);

  let q = supabase
    .from("lancamentos")
    .select("id, data, descricao, valor, tipo, espaco_id, categoria_id, conta_id, origem, parcela", { count: "exact" })
    .order("data", { ascending: false })
    .order("created_at", { ascending: false })
    .range((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA - 1);
  const espaco = espacos.find((e) => e.slug === f.espaco);
  if (espaco) q = q.eq("espaco_id", espaco.id);
  const anoAtual = Number(mesAtual().slice(0, 4));
  const periodo = lerPeriodo(f, anoAtual);
  if (periodo.de && periodo.ate) q = q.gte("data", periodo.de).lte("data", periodo.ate);
  if (f.categoria && /^[0-9a-f-]{36}$/.test(f.categoria)) q = q.eq("categoria_id", f.categoria);
  if (f.sem_categoria) q = q.is("categoria_id", null).in("tipo", ["receita", "despesa"]);
  if (f.origem && ["manual", "importacao", "historico"].includes(f.origem)) q = q.eq("origem", f.origem);
  if (f.busca) q = q.ilike("descricao", `%${f.busca.replace(/[%_\\]/g, (c) => `\\${c}`).slice(0, 80)}%`);
  const { data, count } = await q;
  const linhas = (data ?? []) as Linha[];
  const total = count ?? 0;
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const somaEntradas = linhas.filter((l) => l.tipo === "receita").reduce((s, l) => s + Number(l.valor), 0);
  const somaSaidas = linhas.filter((l) => l.tipo === "despesa").reduce((s, l) => s + Number(l.valor), 0);
  const espacosLancar = espacos.filter((e) => podeLancar(perfis.get(e.id)));
  const link = (p: number) => `/lancamentos?${new URLSearchParams({ ...Object.fromEntries(Object.entries(f).filter(([, v]) => v)), pagina: String(p) })}`;

  return (
    <div className="space-y-5">
      <h1 className="titulo">Lançamentos</h1>
      {espacosLancar.length > 0 && <NovoLancamento espacos={espacosLancar} categorias={categorias} contas={contas} />}

      <form className="cartao grid grid-cols-3 gap-3 md:grid-cols-6" method="get">
        <label className="campo">
          Espaço
          <select name="espaco" defaultValue={f.espaco ?? ""}>
            <option value="">Todos</option>
            {espacos.map((e) => (
              <option key={e.id} value={e.slug}>{e.nome}</option>
            ))}
          </select>
        </label>
        <label className="campo">
          Dia
          <select name="dia" defaultValue={periodo.dia ? String(periodo.dia) : ""}>
            <option value="">Todos</option>
            {Array.from({ length: 31 }, (_, i) => (
              <option key={i} value={String(i + 1)}>{i + 1}</option>
            ))}
          </select>
        </label>
        <label className="campo">
          Mês
          <select name="mes" defaultValue={periodo.mes ? String(periodo.mes) : ""}>
            <option value="">Todos</option>
            {NOMES_MESES.map((nome, i) => (
              <option key={nome} value={String(i + 1)}>{nome}</option>
            ))}
          </select>
        </label>
        <label className="campo">
          Ano
          <select name="ano" defaultValue={periodo.ano ? String(periodo.ano) : ""}>
            <option value="">Todos</option>
            {anosDisponiveis(anoAtual).map((a) => (
              <option key={a} value={String(a)}>{a}</option>
            ))}
          </select>
        </label>
        <label className="campo col-span-3">
          Categoria
          <select name="categoria" defaultValue={f.categoria ?? ""}>
            <option value="">Todas</option>
            {espacos.map((e) => (
              <optgroup key={e.id} label={e.nome}>
                {categorias.filter((c) => c.espaco_id === e.id).map((c) => (
                  <option key={c.id} value={c.id}>{c.grupo} · {c.nome}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="campo">
          Origem
          <select name="origem" defaultValue={f.origem ?? ""}>
            <option value="">Todas</option>
            <option value="manual">Manual</option>
            <option value="importacao">Importação</option>
            <option value="historico">Histórico</option>
          </select>
        </label>
        <label className="campo col-span-2">
          Buscar
          <input name="busca" defaultValue={f.busca ?? ""} placeholder="Descrição" />
        </label>
        <label className="col-span-3 flex items-center gap-2 text-sm text-mudo">
          <input type="checkbox" name="sem_categoria" value="1" defaultChecked={!!f.sem_categoria} className="h-5 w-5" />
          Só lançamentos sem categoria
        </label>
        <div className="col-span-3 flex gap-2 md:justify-end">
          <Link href="/lancamentos" className="botao-sec flex items-center">Limpar</Link>
          <button className="botao">Filtrar</button>
        </div>
      </form>

      {periodo.diaIgnorado && (
        <p className="aviso">Para filtrar por dia, escolha também o mês. Mostrando o ano inteiro.</p>
      )}
      {periodo.dia && f.origem !== "manual" && f.origem !== "importacao" && (
        <p className="aviso">
          O histórico da planilha tem só totais por mês, que ficam no dia 1. Para ver esses totais, escolha &quot;Todos&quot; em Dia.
        </p>
      )}
      <p className="text-sm text-mudo">
        {periodo.rotulo}: {total} lançamento{total === 1 ? "" : "s"}. Nesta página: receitas {brl(somaEntradas)}, despesas {brl(somaSaidas)}.
      </p>
      <TabelaLancamentos linhas={linhas} espacos={espacos} categorias={categorias} contas={contas} />
      {paginas > 1 && (
        <nav className="flex items-center gap-2" aria-label="Páginas">
          {pagina > 1 && <Link className="botao-sec flex items-center" href={link(pagina - 1)}>Anterior</Link>}
          <span className="text-mudo">Página {pagina} de {paginas}</span>
          {pagina < paginas && <Link className="botao-sec flex items-center" href={link(pagina + 1)}>Próxima</Link>}
        </nav>
      )}
    </div>
  );
}

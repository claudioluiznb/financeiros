"use client";
import { useMemo, useState, useTransition } from "react";
import type { Categoria, Conta, Espaco } from "@/lib/dados";
import type { LinhaImportada } from "@/lib/importacao/tipos";
import { lerOfx } from "@/lib/importacao/ofx";
import { aplicarMapa, lerCsvBruto, sugerirMapa, type CsvLido, type MapaColunas } from "@/lib/importacao/csv";
import { categorizar, sugerirPadrao, type Regra } from "@/lib/importacao/regras";
import { brl, dataBr } from "@/lib/formato";
import { criarRegra } from "../categorias/actions";
import { importar } from "./actions";

type RegraEsp = Regra & { espaco_id: string };
type Item = LinhaImportada & { incluir: boolean; categoria_id: string | null };

const LIMITE_BYTES = 5 * 1024 * 1024;

export function ImportarCliente({ espacos, categorias, contas, regras: regrasIniciais }: { espacos: Espaco[]; categorias: Categoria[]; contas: Conta[]; regras: RegraEsp[] }) {
  const [espaco, setEspaco] = useState(espacos[0].id);
  const contasEsp = contas.filter((c) => c.espaco_id === espaco);
  const [conta, setConta] = useState(contasEsp[0]?.id ?? "");
  const [arquivo, setArquivo] = useState("");
  const [formato, setFormato] = useState<"ofx" | "csv">("ofx");
  const [csv, setCsv] = useState<CsvLido | null>(null);
  const [mapa, setMapa] = useState<Partial<MapaColunas>>({});
  const [itens, setItens] = useState<Item[]>([]);
  const [regras, setRegras] = useState(regrasIniciais);
  const [msg, setMsg] = useState<{ ok?: string; erro?: string } | null>(null);
  const [pendente, iniciar] = useTransition();

  const contaSel = contas.find((c) => c.id === conta);
  const eCartao = contaSel?.tipo === "cartao";
  const regrasEsp = useMemo(() => regras.filter((r) => r.espaco_id === espaco), [regras, espaco]);
  const catsEsp = categorias.filter((c) => c.espaco_id === espaco && c.tipo !== "transferencia");

  function preparar(linhas: LinhaImportada[]) {
    setItens(
      linhas.map((l) => ({
        ...l,
        // Pagamento da fatura aparece como crédito no cartão: não é receita, vem desmarcado.
        incluir: !(eCartao && l.valor > 0 && /PAGAMENTO|PAGTO|PGTO/i.test(l.descricao)),
        categoria_id: categorizar(l.descricao, regrasEsp),
      })),
    );
  }

  async function escolherArquivo(f: File | undefined) {
    setMsg(null);
    setItens([]);
    setCsv(null);
    if (!f) return;
    if (f.size > LIMITE_BYTES) return setMsg({ erro: "Arquivo grande demais (máximo 5 MB)." });
    setArquivo(f.name);
    const buffer = await f.arrayBuffer();
    let texto = new TextDecoder("utf-8").decode(buffer);
    if (texto.includes("\uFFFD")) texto = new TextDecoder("windows-1252").decode(buffer);
    if (/\.ofx$|<OFX>/i.test(f.name) || /<OFX>/i.test(texto)) {
      setFormato("ofx");
      const linhas = lerOfx(texto);
      if (!linhas.length) return setMsg({ erro: "Não encontrei transações neste OFX." });
      preparar(linhas);
    } else {
      setFormato("csv");
      const lido = lerCsvBruto(texto);
      if (!lido.colunas.length) return setMsg({ erro: "Não consegui ler as colunas deste CSV." });
      setCsv(lido);
      setMapa({ ...sugerirMapa(lido.colunas), inverterSinal: eCartao });
    }
  }

  function aplicarCsv() {
    if (!csv || !mapa.data || !mapa.descricao || (!mapa.valor && !mapa.entrada && !mapa.saida)) {
      return setMsg({ erro: "Escolha as colunas de data, descrição e valor." });
    }
    const r = aplicarMapa(csv, mapa as MapaColunas);
    if (!r.linhas.length) return setMsg({ erro: "Nenhuma linha válida com essas colunas." });
    setMsg(r.erros ? { erro: `${r.erros} linha(s) ignoradas por falta de data, descrição ou valor.` } : null);
    preparar(r.linhas);
  }

  function mudar(i: number, parte: Partial<Item>) {
    setItens((lista) => lista.map((it, j) => (j === i ? { ...it, ...parte } : it)));
  }

  function novaRegra(i: number) {
    const it = itens[i];
    if (!it.categoria_id) return setMsg({ erro: "Escolha a categoria da linha antes de criar a regra." });
    const padrao = sugerirPadrao(it.descricao);
    iniciar(async () => {
      const r = await criarRegra({ espaco_id: espaco, padrao, categoria_id: it.categoria_id!, prioridade: 100 });
      setMsg(r);
      if (r.ok) {
        const nova = { espaco_id: espaco, padrao, categoria_id: it.categoria_id!, prioridade: 100 };
        setRegras((rs) => [...rs, nova]);
        setItens((lista) => lista.map((x) => (x.categoria_id ? x : { ...x, categoria_id: categorizar(x.descricao, [nova]) })));
      }
    });
  }

  function confirmar() {
    const escolhidos = itens.filter((i) => i.incluir);
    if (!conta) return setMsg({ erro: "Escolha a conta ou cartão." });
    iniciar(async () => {
      const r = await importar({
        espaco_id: espaco,
        conta_id: conta,
        arquivo,
        formato,
        linhas: escolhidos.map(({ data, descricao, valor, parcela, idBanco, categoria_id }) => ({ data, descricao, valor, parcela, idBanco, categoria_id })),
      });
      setMsg(r);
      if (r.ok) setItens([]);
    });
  }

  const incluidos = itens.filter((i) => i.incluir);
  const semCat = incluidos.filter((i) => !i.categoria_id).length;
  const total = incluidos.reduce((s, i) => s + i.valor, 0);

  return (
    <div className="space-y-4">
      <div className="cartao grid grid-cols-1 gap-3 md:grid-cols-3">
        <label className="campo">
          Espaço
          <select value={espaco} onChange={(e) => { setEspaco(e.target.value); setConta(contas.find((c) => c.espaco_id === e.target.value)?.id ?? ""); setItens([]); }}>
            {espacos.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
          </select>
        </label>
        <label className="campo">
          Conta ou cartão
          <select value={conta} onChange={(e) => setConta(e.target.value)}>
            {contasEsp.length === 0 && <option value="">Cadastre uma conta antes</option>}
            {contasEsp.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </label>
        <label className="campo">
          Arquivo (OFX ou CSV)
          <input type="file" accept=".ofx,.csv,.txt" onChange={(e) => { escolherArquivo(e.target.files?.[0]); e.target.value = ""; }} className="py-2" />
        </label>
      </div>

      {csv && itens.length === 0 && (
        <div className="cartao space-y-3">
          <h2 className="subtitulo">Quais colunas são o quê?</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            {(["data", "descricao", "valor", "entrada", "saida"] as const).map((k) => (
              <label key={k} className="campo">
                {{ data: "Data", descricao: "Descrição", valor: "Valor (coluna única)", entrada: "Ou: entradas", saida: "Ou: saídas" }[k]}
                <select value={mapa[k] ?? ""} onChange={(e) => setMapa({ ...mapa, [k]: e.target.value || undefined })}>
                  <option value="">Nenhuma</option>
                  {csv.colunas.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm text-mudo">
            <input type="checkbox" className="h-5 w-5" checked={!!mapa.inverterSinal} onChange={(e) => setMapa({ ...mapa, inverterSinal: e.target.checked })} />
            As compras aparecem como valores positivos (comum em fatura de cartão)
          </label>
          <button className="botao" onClick={aplicarCsv}>Ler linhas</button>
        </div>
      )}

      {msg?.erro && <p className="erro">{msg.erro}</p>}
      {msg?.ok && <p className="ok">{msg.ok}</p>}

      {itens.length > 0 && (
        <div className="space-y-3">
          <div className="cartao flex flex-wrap items-center gap-3">
            <span><b>{incluidos.length}</b> de {itens.length} linhas · saldo {brl(total)}</span>
            {semCat > 0 && <span className="chip bg-pes/20 text-pes">{semCat} sem categoria</span>}
            <button className="botao ml-auto" disabled={pendente || incluidos.length === 0} onClick={confirmar}>
              {pendente ? "Importando..." : `Confirmar ${incluidos.length} lançamentos`}
            </button>
          </div>
          <div className="cartao rolar p-0">
            <table className="tabela min-w-[760px]">
              <thead>
                <tr><th className="w-10">Incluir</th><th>Data</th><th>Descrição</th><th>Categoria</th><th className="text-right">Valor</th><th /></tr>
              </thead>
              <tbody>
                {itens.map((it, i) => (
                  <tr key={i} className={it.incluir ? "" : "opacity-40"}>
                    <td><input type="checkbox" className="h-5 w-5" aria-label="Incluir" checked={it.incluir} onChange={(e) => mudar(i, { incluir: e.target.checked })} /></td>
                    <td className="whitespace-nowrap">{dataBr(it.data)}</td>
                    <td>{it.descricao}{it.parcela && <span className="block text-xs text-mudo">parcela {it.parcela}</span>}</td>
                    <td>
                      <select
                        className={`entrada w-full ${it.categoria_id ? "" : "border-pes"}`}
                        aria-label="Categoria"
                        value={it.categoria_id ?? ""}
                        onChange={(e) => mudar(i, { categoria_id: e.target.value || null })}
                      >
                        <option value="">Escolher categoria</option>
                        {catsEsp.filter((c) => c.tipo === (it.valor > 0 ? "receita" : "despesa")).map((c) => (
                          <option key={c.id} value={c.id}>{c.grupo} · {c.nome}</option>
                        ))}
                      </select>
                    </td>
                    <td className={`whitespace-nowrap text-right font-bold ${it.valor > 0 ? "text-cl" : "text-red-300"}`}>{brl(it.valor)}</td>
                    <td>
                      <button className="link text-xs whitespace-nowrap" onClick={() => novaRegra(i)} disabled={pendente} title={`Sempre que aparecer "${sugerirPadrao(it.descricao)}", usar esta categoria`}>
                        Criar regra
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-mudo">Compras já importadas antes são reconhecidas e ignoradas automaticamente.</p>
        </div>
      )}
    </div>
  );
}

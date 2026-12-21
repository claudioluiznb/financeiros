import Papa from "papaparse";
import type { LinhaImportada } from "./tipos";
import { lerData, lerValor } from "./numeros";
import { acharParcela } from "./ofx";

export type MapaColunas = {
  data: string;
  descricao: string;
  /** Coluna única de valor, ou colunas separadas de entrada e saída. */
  valor?: string;
  entrada?: string;
  saida?: string;
  /** Faturas de cartão listam compras como valores positivos: inverte o sinal. */
  inverterSinal?: boolean;
};

export type CsvLido = { colunas: string[]; registros: Record<string, string>[] };

export function lerCsvBruto(texto: string): CsvLido {
  const r = Papa.parse<Record<string, string>>(texto.replace(/^\uFEFF/, ""), {
    header: true,
    skipEmptyLines: "greedy",
    delimitersToGuess: [";", ",", "\t", "|"],
    transformHeader: (h) => h.trim(),
  });
  return { colunas: (r.meta.fields ?? []).filter(Boolean), registros: r.data };
}

const normal = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Tenta adivinhar quais colunas são data, descrição e valor. */
export function sugerirMapa(colunas: string[]): Partial<MapaColunas> {
  const achar = (...nomes: string[]) =>
    colunas.find((c) => nomes.some((n) => normal(c).includes(n)));
  return {
    data: achar("data", "date", "dt"),
    descricao: achar("descri", "historico", "lancamento", "estabelecimento", "memo", "title"),
    valor: achar("valor", "amount", "quantia", "montante"),
    entrada: achar("entrada", "credito"),
    saida: achar("saida", "debito"),
  };
}

export function aplicarMapa(csv: CsvLido, mapa: MapaColunas): { linhas: LinhaImportada[]; erros: number } {
  const linhas: LinhaImportada[] = [];
  let erros = 0;
  for (const reg of csv.registros) {
    const data = lerData(reg[mapa.data] ?? "");
    let valor: number | null = null;
    if (mapa.valor) {
      valor = lerValor(reg[mapa.valor] ?? "");
    } else {
      const e = mapa.entrada ? lerValor(reg[mapa.entrada] ?? "") ?? 0 : 0;
      const s = mapa.saida ? lerValor(reg[mapa.saida] ?? "") ?? 0 : 0;
      valor = Math.abs(e) - Math.abs(s);
    }
    const descricao = (reg[mapa.descricao] ?? "").trim();
    if (!data || valor === null || valor === 0 || !descricao) {
      erros++;
      continue;
    }
    if (mapa.inverterSinal) valor = -valor;
    linhas.push({ data, descricao, valor, parcela: acharParcela(descricao) });
  }
  return { linhas, erros };
}

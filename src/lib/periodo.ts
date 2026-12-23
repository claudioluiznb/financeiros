export const NOMES_MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

/** Primeiro ano do histórico importado. */
export const PRIMEIRO_ANO = 2015;

export function anosDisponiveis(anoAtual: number): number[] {
  const anos: number[] = [];
  for (let a = anoAtual + 1; a >= PRIMEIRO_ANO; a--) anos.push(a);
  return anos;
}

export type Periodo = {
  ano?: number;
  mes?: number;
  dia?: number;
  /** Intervalo de datas (inclusive) para filtrar, ou nada se não houver filtro de data. */
  de?: string;
  ate?: string;
  rotulo: string;
  /** Dia escolhido sem mês: o dia foi ignorado. */
  diaIgnorado: boolean;
};

const dois = (n: number) => String(n).padStart(2, "0");
const ultimoDia = (ano: number, mes: number) => new Date(Date.UTC(ano, mes, 0)).getUTCDate();

/**
 * Lê ano, mês e dia dos filtros. Aceita também o formato antigo mes=AAAA-MM.
 * Mês ou dia sem ano usam o ano atual. Dia sem mês é ignorado.
 */
export function lerPeriodo(p: { ano?: string; mes?: string; dia?: string }, anoAtual: number): Periodo {
  let ano = inteiro(p.ano, PRIMEIRO_ANO, 2100);
  let mes: number | undefined;
  const antigo = /^(\d{4})-(\d{2})$/.exec(p.mes ?? "");
  if (antigo) {
    ano = inteiro(antigo[1], PRIMEIRO_ANO, 2100);
    mes = inteiro(antigo[2], 1, 12);
  } else {
    mes = inteiro(p.mes, 1, 12);
  }
  let dia = inteiro(p.dia, 1, 31);
  const diaIgnorado = dia !== undefined && mes === undefined;
  if (diaIgnorado) dia = undefined;
  if (ano === undefined && (mes !== undefined || dia !== undefined)) ano = anoAtual;
  if (ano === undefined) return { rotulo: "Todo o período", diaIgnorado };

  if (mes === undefined) {
    return { ano, de: `${ano}-01-01`, ate: `${ano}-12-31`, rotulo: `Ano de ${ano}`, diaIgnorado };
  }
  const fim = ultimoDia(ano, mes);
  if (dia === undefined) {
    return { ano, mes, de: `${ano}-${dois(mes)}-01`, ate: `${ano}-${dois(mes)}-${dois(fim)}`, rotulo: `${NOMES_MESES[mes - 1]} de ${ano}`, diaIgnorado };
  }
  dia = Math.min(dia, fim);
  const iso = `${ano}-${dois(mes)}-${dois(dia)}`;
  return { ano, mes, dia, de: iso, ate: iso, rotulo: `${dia} de ${NOMES_MESES[mes - 1].toLowerCase()} de ${ano}`, diaIgnorado };
}

function inteiro(v: string | undefined, min: number, max: number): number | undefined {
  if (!v || !/^\d{1,4}$/.test(v)) return undefined;
  const n = Number(v);
  return n >= min && n <= max ? n : undefined;
}

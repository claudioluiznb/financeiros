const brlFmt = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const brl = (v: number | null | undefined) => brlFmt.format(Number(v ?? 0));

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
export const mesCurto = (iso: string) => {
  const [a, m] = iso.split("-");
  return `${MESES[+m - 1]}/${a.slice(2)}`;
};
export const dataBr = (iso: string) => {
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
};

/** Mês atual em AAAA-MM, no fuso de São Paulo. */
export function mesAtual(): string {
  const partes = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit" }).format(new Date());
  return partes.slice(0, 7);
}

export function hojeIso(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

/** Soma meses a "AAAA-MM". */
export function somarMeses(mes: string, n: number): string {
  const [a, m] = mes.split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export const ROTULO_TIPO: Record<string, string> = {
  receita: "Receita",
  despesa: "Despesa",
  transferencia_saida: "Transferência (saída)",
  transferencia_entrada: "Transferência (entrada)",
};

export const ROTULO_PERFIL: Record<string, string> = {
  dono: "Dono",
  gestor: "Gestor",
  financeiro: "Financeiro",
  contador: "Contador",
  leitura: "Leitura",
};

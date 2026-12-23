export type Regra = { padrao: string; categoria_id: string; prioridade: number };

const normal = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/\s+/g, " ").trim();

/**
 * Devolve a categoria da primeira regra cujo padrão aparece na descrição.
 * Menor prioridade vence; empate: o padrão mais longo (mais específico).
 */
export function categorizar(descricao: string, regras: Regra[]): string | null {
  const d = normal(descricao);
  const ordenadas = [...regras].sort(
    (a, b) => a.prioridade - b.prioridade || b.padrao.length - a.padrao.length,
  );
  for (const r of ordenadas) {
    if (d.includes(normal(r.padrao))) return r.categoria_id;
  }
  return null;
}

/** Sugere um padrão curto a partir da descrição, para criar regra com um clique. */
export function sugerirPadrao(descricao: string): string {
  const limpa = normal(descricao)
    .replace(/\b\d{1,2}\s*\/\s*\d{1,2}\b/g, " ")
    .replace(/[*#\-_.]/g, " ")
    .replace(/\d+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return limpa.split(" ").slice(0, 2).join(" ").slice(0, 40);
}

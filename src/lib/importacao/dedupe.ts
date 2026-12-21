import type { LinhaImportada } from "./tipos";

/**
 * Chave para reconhecer a mesma compra importada duas vezes (mesmo arquivo
 * enviado de novo, ou extrato que se sobrepõe ao anterior).
 * Compras iguais no mesmo dia recebem um número de ordem para não se anularem.
 */
export function chavesDedupe(contaId: string, linhas: LinhaImportada[]): string[] {
  const vistos = new Map<string, number>();
  return linhas.map((l) => {
    if (l.idBanco) return `${contaId}|id|${l.idBanco}`;
    const base = `${contaId}|${l.data}|${l.valor.toFixed(2)}|${l.descricao.toUpperCase().replace(/\s+/g, " ").trim()}`;
    const n = (vistos.get(base) ?? 0) + 1;
    vistos.set(base, n);
    return `${base}|${n}`;
  });
}

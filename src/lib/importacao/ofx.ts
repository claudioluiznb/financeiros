import type { LinhaImportada } from "./tipos";
import { lerData, lerValor } from "./numeros";

/**
 * Lê um arquivo OFX (versão 1 em SGML ou versão 2 em XML), como os que
 * C6 Bank e Itaú exportam para extrato e fatura de cartão.
 */
export function lerOfx(texto: string): LinhaImportada[] {
  const linhas: LinhaImportada[] = [];
  const blocos = texto.split(/<STMTTRN>/i).slice(1);
  for (const bruto of blocos) {
    const bloco = bruto.split(/<\/STMTTRN>/i)[0];
    const campo = (nome: string) => {
      const m = bloco.match(new RegExp(`<${nome}>([^<\\r\\n]*)`, "i"));
      return m ? decodificar(m[1].trim()) : "";
    };
    const data = lerData(campo("DTPOSTED"));
    const valor = lerValor(campo("TRNAMT"));
    if (!data || valor === null) continue;
    const memo = campo("MEMO");
    const nome = campo("NAME");
    const descricao = [nome, memo].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(" - ");
    linhas.push({
      data,
      valor,
      descricao: descricao || "Sem descrição",
      idBanco: campo("FITID") || undefined,
      parcela: acharParcela(descricao),
    });
  }
  return linhas;
}

function decodificar(s: string): string {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

/** Acha "2/6", "02/06" ou "PARC 2/6" na descrição (compras parceladas). */
export function acharParcela(descricao: string): string | undefined {
  const m = descricao.match(/(?:PARC(?:ELA)?\.?\s*)?\b(\d{1,2})\s*(?:\/|DE)\s*(\d{1,2})\b/i);
  if (!m) return undefined;
  const atual = +m[1];
  const total = +m[2];
  if (atual < 1 || total < 2 || atual > total || total > 48) return undefined;
  return `${atual}/${total}`;
}

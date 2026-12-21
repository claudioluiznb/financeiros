/** Uma linha lida de extrato ou fatura, antes de virar lançamento. */
export type LinhaImportada = {
  data: string; // AAAA-MM-DD
  descricao: string;
  /** Positivo = entrada de dinheiro; negativo = saída (compra, pagamento). */
  valor: number;
  /** Identificador do banco (FITID no OFX), quando existir. */
  idBanco?: string;
  parcela?: string;
};

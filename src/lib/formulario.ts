import { startTransition, type FormEvent } from "react";

/**
 * Envia o formulário pela server action sem apagar o que foi digitado
 * (o padrão do React limpa os campos, o que perde tudo quando há um erro).
 */
export function enviarSemLimpar(acao: (dados: FormData) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    startTransition(() => acao(dados));
  };
}

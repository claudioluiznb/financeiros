"use client";
import { useActionState } from "react";
import { entrar, esqueciSenha } from "./actions";

export default function Login() {
  const [estado, acao, enviando] = useActionState(entrar, null);
  const [aviso, acaoSenha] = useActionState(esqueciSenha, null);
  return (
    <main className="tela-centro">
      <form className="cartao w-full max-w-sm space-y-4" action={acao}>
        <h1 className="titulo">Financeiro 3 em 1</h1>
        <p className="mudo">TedPay, CLTECH e Pessoal em um só lugar.</p>
        <label className="campo">
          E-mail
          <input name="email" type="email" autoComplete="username" required defaultValue={estado?.email} key={estado?.email} />
        </label>
        <label className="campo">
          Senha
          <input name="senha" type="password" autoComplete="current-password" required minLength={8} />
        </label>
        {estado?.erro && <p className="erro">{estado.erro}</p>}
        <button className="botao w-full" disabled={enviando}>
          {enviando ? "Entrando..." : "Entrar"}
        </button>
        <button className="link" formAction={acaoSenha} formNoValidate>
          Esqueci minha senha
        </button>
        {aviso?.aviso && <p className="mudo">{aviso.aviso}</p>}
      </form>
    </main>
  );
}

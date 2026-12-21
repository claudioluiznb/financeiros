"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { criarClienteNavegador } from "@/lib/supabase/navegador";

export default function DefinirSenha() {
  const supabase = criarClienteNavegador();
  const router = useRouter();
  const [senha, setSenha] = useState("");
  const [repetir, setRepetir] = useState("");
  const [erro, setErro] = useState("");

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    if (senha.length < 12) return setErro("Use pelo menos 12 caracteres.");
    if (senha !== repetir) return setErro("As duas senhas não são iguais.");
    const { error } = await supabase.auth.updateUser({ password: senha });
    if (error) {
      if (/aal2|AAL2/.test(error.message)) {
        router.push("/mfa?proximo=/definir-senha");
        return;
      }
      return setErro("Não foi possível salvar. A senha pode ser fraca ou já ter sido vazada em outro site.");
    }
    router.replace("/mfa");
  }

  return (
    <main className="tela-centro">
      <form className="cartao w-full max-w-sm space-y-4" onSubmit={salvar}>
        <h1 className="titulo">Criar senha</h1>
        <p className="mudo">Escolha uma senha longa, que você não use em outro site.</p>
        <label className="campo">
          Nova senha
          <input type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
        </label>
        <label className="campo">
          Repita a senha
          <input type="password" autoComplete="new-password" value={repetir} onChange={(e) => setRepetir(e.target.value)} required />
        </label>
        {erro && <p className="erro">{erro}</p>}
        <button className="botao w-full">Salvar senha</button>
      </form>
    </main>
  );
}

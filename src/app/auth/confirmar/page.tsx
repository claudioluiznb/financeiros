"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { EmailOtpType } from "@supabase/supabase-js";
import { criarClienteNavegador } from "@/lib/supabase/navegador";

/**
 * Recebe os links de convite e de troca de senha enviados por e-mail.
 * Funciona com os modelos padrão do Supabase (que devolvem a sessão no fim do
 * endereço, depois do #, ou como ?code=) e também com modelos que usam token_hash.
 */
function Confirmar() {
  const router = useRouter();
  const params = useSearchParams();
  const [erro, setErro] = useState("");
  const feito = useRef(false);

  useEffect(() => {
    if (feito.current) return; // o link só pode ser usado uma vez
    feito.current = true;
    (async () => {
      const supabase = criarClienteNavegador();
      // Espera o cliente terminar de iniciar: ele mesmo pode já ter trocado o ?code= pela sessão.
      const { data: inicial } = await supabase.auth.getSession();
      const bruto = params.get("proximo") ?? "/definir-senha";
      const proximo = bruto.startsWith("/") && !bruto.startsWith("//") ? bruto : "/";
      const hash = new URLSearchParams(window.location.hash.slice(1));
      // Tira os dados do endereço para não ficarem no histórico do navegador.
      window.history.replaceState(null, "", window.location.pathname);

      let falha: unknown = null;
      if (hash.get("error_description")) {
        falha = hash.get("error_description");
      } else if (hash.get("access_token") && hash.get("refresh_token")) {
        const { error } = await supabase.auth.setSession({
          access_token: hash.get("access_token")!,
          refresh_token: hash.get("refresh_token")!,
        });
        falha = error;
      } else if (params.get("code")) {
        const { error } = await supabase.auth.exchangeCodeForSession(params.get("code")!);
        falha = error && !inicial.session ? error : null;
      } else if (params.get("token_hash") && params.get("type")) {
        const { error } = await supabase.auth.verifyOtp({
          token_hash: params.get("token_hash")!,
          type: params.get("type") as EmailOtpType,
        });
        falha = error;
      } else {
        falha = "sem dados";
      }
      if (falha) {
        setErro('Este link expirou ou já foi usado. Peça um novo convite ou use "Esqueci minha senha".');
        return;
      }
      router.replace(proximo);
      router.refresh();
    })();
  }, [params, router]);

  return erro ? (
    <>
      <p className="erro">{erro}</p>
      <a className="link block text-center" href="/login">
        Ir para o login
      </a>
    </>
  ) : (
    <p className="mudo">Confirmando seu acesso...</p>
  );
}

export default function Pagina() {
  return (
    <main className="tela-centro">
      <div className="cartao w-full max-w-sm space-y-4">
        <h1 className="titulo">Financeiro 3 em 1</h1>
        <Suspense fallback={<p className="mudo">Carregando...</p>}>
          <Confirmar />
        </Suspense>
      </div>
    </main>
  );
}

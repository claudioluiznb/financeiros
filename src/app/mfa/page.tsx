"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { criarClienteNavegador } from "@/lib/supabase/navegador";

type Etapa = { tipo: "carregando" } | { tipo: "cadastrar"; fatorId: string; qr: string; segredo: string } | { tipo: "verificar"; fatorId: string };

export default function Mfa() {
  const supabase = criarClienteNavegador();
  const router = useRouter();
  const [etapa, setEtapa] = useState<Etapa>({ tipo: "carregando" });
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState("");

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (error) return setErro("Sua sessão expirou. Entre de novo.");
      const verificado = data.totp.find((f) => f.status === "verified");
      if (verificado) return setEtapa({ tipo: "verificar", fatorId: verificado.id });
      // Remove tentativas de cadastro que ficaram pela metade.
      for (const f of data.all.filter((f) => f.status !== "verified")) {
        await supabase.auth.mfa.unenroll({ factorId: f.id });
      }
      const novo = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `App ${Date.now()}` });
      if (novo.error) return setErro("Não foi possível iniciar o cadastro. Recarregue a página.");
      setEtapa({ tipo: "cadastrar", fatorId: novo.data.id, qr: novo.data.totp.qr_code, segredo: novo.data.totp.secret });
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function confirmar(e: React.FormEvent) {
    e.preventDefault();
    if (etapa.tipo === "carregando") return;
    setErro("");
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: etapa.fatorId, code: codigo.trim() });
    if (error) return setErro("Código inválido ou expirado. Tente o próximo código do app.");
    const proximo = new URLSearchParams(window.location.search).get("proximo");
    router.replace(proximo?.startsWith("/") && !proximo.startsWith("//") ? proximo : "/");
    router.refresh();
  }

  return (
    <main className="tela-centro">
      <form className="cartao w-full max-w-sm space-y-4" onSubmit={confirmar}>
        <h1 className="titulo">Verificação em duas etapas</h1>
        {etapa.tipo === "carregando" && !erro && <p className="mudo">Carregando...</p>}
        {etapa.tipo === "cadastrar" && (
          <>
            <p className="mudo">
              Abra um app autenticador (Google Authenticator, Microsoft Authenticator ou 1Password), leia o QR code e
              digite o código de 6 dígitos. Isso é obrigatório para proteger os dados.
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={etapa.qr} alt="QR code para o app autenticador" className="mx-auto h-48 w-48 rounded bg-white p-2" />
            <p className="mudo text-sm break-all">Ou digite a chave: {etapa.segredo}</p>
          </>
        )}
        {etapa.tipo === "verificar" && <p className="mudo">Digite o código de 6 dígitos do seu app autenticador.</p>}
        {etapa.tipo !== "carregando" && (
          <label className="campo">
            Código
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              required
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
            />
          </label>
        )}
        {erro && <p className="erro">{erro}</p>}
        {etapa.tipo !== "carregando" && <button className="botao w-full">Confirmar</button>}
        <a className="link block text-center" href="/login">
          Voltar ao login
        </a>
      </form>
    </main>
  );
}

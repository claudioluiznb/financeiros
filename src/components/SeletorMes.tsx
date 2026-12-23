"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { NOMES_MESES } from "@/lib/periodo";

/** Escolhe mês e ano direto nas listas e já troca a tela. */
export function SeletorMes({ mes, anos, base }: { mes: string; anos: number[]; base: Record<string, string> }) {
  const router = useRouter();
  const [carregando, iniciar] = useTransition();
  const [ano, m] = mes.split("-");
  const ir = (novoAno: string, novoMes: string) => {
    const p = new URLSearchParams({ ...base, mes: `${novoAno}-${novoMes}` });
    iniciar(() => router.push(`/?${p}`));
  };
  return (
    <span className={`flex items-center gap-1 ${carregando ? "opacity-60" : ""}`} aria-busy={carregando}>
      <select aria-label="Mês" value={m} onChange={(e) => ir(ano, e.target.value)} className="py-2">
        {NOMES_MESES.map((nome, i) => (
          <option key={nome} value={String(i + 1).padStart(2, "0")}>{nome}</option>
        ))}
      </select>
      <select aria-label="Ano" value={ano} onChange={(e) => ir(e.target.value, m)} className="py-2">
        {anos.map((a) => (
          <option key={a} value={String(a)}>{a}</option>
        ))}
      </select>
    </span>
  );
}

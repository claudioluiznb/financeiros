import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { criarCliente } from "@/lib/supabase/server";

export type Espaco = { id: string; slug: string; nome: string; tipo: string; cor: string; cnpj: string | null; regime: string | null };
export type Categoria = { id: string; espaco_id: string; grupo: string; nome: string; tipo: "receita" | "despesa" | "transferencia"; ativa: boolean };
export type Conta = { id: string; espaco_id: string; nome: string; tipo: string; banco: string | null; saldo_inicial: number; ativa: boolean };
export type Perfil = "dono" | "gestor" | "financeiro" | "contador" | "leitura";

/** Usuário logado, espaços que ele vê e o perfil em cada um. */
export const contexto = cache(async () => {
  const supabase = await criarCliente();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect("/login");
  const user = { id: claims.sub, email: (claims.email as string | undefined) ?? "" };
  const [{ data: espacos, error: e1 }, { data: membros, error: e2 }] = await Promise.all([
    supabase.from("espacos").select("id, slug, nome, tipo, cor, cnpj, regime").order("ordem"),
    supabase.from("membros").select("espaco_id, perfil").eq("user_id", user.id),
  ]);
  const perfis = new Map<string, Perfil>((membros ?? []).map((m) => [m.espaco_id as string, m.perfil as Perfil]));
  // Erro do banco (ex.: tabela sem permissão) aparece na tela em vez de parecer "sem acesso".
  const erroBanco = (e1 ?? e2)?.message ?? null;
  if (erroBanco) console.error("Erro ao ler espaços/membros:", erroBanco);
  return { supabase, user, espacos: (espacos ?? []) as Espaco[], perfis, erroBanco };
});

export const podeLancar = (p?: Perfil) => p === "dono" || p === "gestor" || p === "financeiro";
export const podeGerir = (p?: Perfil) => p === "dono" || p === "gestor";

export async function carregarCategorias() {
  const { supabase } = await contexto();
  const { data } = await supabase.from("categorias").select("id, espaco_id, grupo, nome, tipo, ativa").order("grupo").order("nome");
  return (data ?? []) as Categoria[];
}

export async function carregarContas() {
  const { supabase } = await contexto();
  const { data } = await supabase.from("contas").select("id, espaco_id, nome, tipo, banco, saldo_inicial, ativa").order("nome");
  return (data ?? []) as Conta[];
}

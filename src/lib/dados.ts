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
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data: espacos }, { data: membros }] = await Promise.all([
    supabase.from("espacos").select("id, slug, nome, tipo, cor, cnpj, regime").order("ordem"),
    supabase.from("membros").select("espaco_id, perfil").eq("user_id", user.id),
  ]);
  const perfis = new Map<string, Perfil>((membros ?? []).map((m) => [m.espaco_id as string, m.perfil as Perfil]));
  return { supabase, user, espacos: (espacos ?? []) as Espaco[], perfis };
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

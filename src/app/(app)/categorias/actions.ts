"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { criarCliente } from "@/lib/supabase/server";

const Categoria = z.object({
  espaco_id: z.uuid(),
  grupo: z.string().trim().min(1).max(60),
  nome: z.string().trim().min(1).max(80),
  tipo: z.enum(["receita", "despesa", "transferencia"]),
});

export async function criarCategoria(_: unknown, form: FormData) {
  const d = Categoria.safeParse(Object.fromEntries(form));
  if (!d.success) return { erro: "Preencha grupo, nome e tipo." };
  const supabase = await criarCliente();
  const { error } = await supabase.from("categorias").insert(d.data);
  if (error) return { erro: /duplicate|unique/.test(error.message) ? "Já existe essa categoria nesse grupo." : "Sem permissão neste espaço." };
  revalidatePath("/categorias");
  return { ok: "Categoria criada." };
}

export async function renomearCategoria(id: string, form: FormData) {
  const nome = z.string().trim().min(1).max(80).safeParse(form.get("nome"));
  const grupo = z.string().trim().min(1).max(60).safeParse(form.get("grupo"));
  if (!z.uuid().safeParse(id).success || !nome.success || !grupo.success) return;
  const supabase = await criarCliente();
  await supabase.from("categorias").update({ nome: nome.data, grupo: grupo.data }).eq("id", id);
  revalidatePath("/categorias");
}

export async function alternarCategoria(id: string, ativa: boolean) {
  if (!z.uuid().safeParse(id).success) return;
  const supabase = await criarCliente();
  await supabase.from("categorias").update({ ativa }).eq("id", id);
  revalidatePath("/categorias");
}

const Regra = z.object({
  espaco_id: z.uuid(),
  padrao: z.string().trim().min(2).max(120),
  categoria_id: z.uuid(),
  prioridade: z.coerce.number().int().min(1).max(1000).default(100),
});

export async function criarRegra(dados: { espaco_id: string; padrao: string; categoria_id: string; prioridade?: number }) {
  const d = Regra.safeParse(dados);
  if (!d.success) return { erro: "Regra inválida: o texto precisa ter pelo menos 2 letras." };
  const supabase = await criarCliente();
  const { error } = await supabase.from("regras").insert(d.data);
  if (error) return { erro: "Sem permissão para criar regras neste espaço." };
  revalidatePath("/categorias");
  return { ok: `Regra criada: "${d.data.padrao}".` };
}

export async function criarRegraForm(_: unknown, form: FormData) {
  return criarRegra(Object.fromEntries(form) as never);
}

export async function apagarRegra(id: string) {
  if (!z.uuid().safeParse(id).success) return;
  const supabase = await criarCliente();
  await supabase.from("regras").delete().eq("id", id);
  revalidatePath("/categorias");
}

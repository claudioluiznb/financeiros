"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { criarCliente } from "@/lib/supabase/server";

const Conta = z.object({
  espaco_id: z.uuid(),
  nome: z.string().trim().min(1).max(80),
  tipo: z.enum(["corrente", "poupanca", "cartao", "investimento", "carteira", "outro"]),
  banco: z.string().trim().max(60).optional(),
  saldo_inicial: z.preprocess((v) => Number(String(v || "0").replace(/\./g, "").replace(",", ".")), z.number().finite()),
});

export async function criarConta(_: unknown, form: FormData) {
  const d = Conta.safeParse(Object.fromEntries(form));
  if (!d.success) return { erro: "Confira nome, tipo e saldo." };
  const supabase = await criarCliente();
  const { error } = await supabase.from("contas").insert(d.data);
  if (error) return { erro: "Sem permissão para criar contas neste espaço." };
  revalidatePath("/contas");
  return { ok: "Conta criada." };
}

export async function alternarConta(id: string, ativa: boolean) {
  if (!z.uuid().safeParse(id).success) return;
  const supabase = await criarCliente();
  await supabase.from("contas").update({ ativa }).eq("id", id);
  revalidatePath("/contas");
}

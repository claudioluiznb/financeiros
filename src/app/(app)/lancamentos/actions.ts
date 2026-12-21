"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { criarCliente } from "@/lib/supabase/server";

const uuid = z.uuid();
const opcional = z.preprocess((v) => (v === "" || v === null ? undefined : v), z.uuid().optional());
const valor = z.preprocess((v) => Number(String(v).replace(/\./g, "").replace(",", ".")), z.number().positive().max(1e10));
const data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const Lancamento = z.object({
  espaco_id: uuid,
  tipo: z.enum(["receita", "despesa"]),
  data,
  descricao: z.string().trim().min(1).max(200),
  valor,
  conta_id: opcional,
  categoria_id: opcional,
  observacao: z.string().trim().max(1000).optional(),
});

export type Resultado = { erro?: string; ok?: string } | null;

function campos(form: FormData) {
  return Object.fromEntries([...form.entries()].map(([k, v]) => [k, typeof v === "string" ? v : ""]));
}

export async function criarLancamento(_: Resultado, form: FormData): Promise<Resultado> {
  const d = Lancamento.safeParse(campos(form));
  if (!d.success) return { erro: "Confira os campos: data, descrição e valor são obrigatórios." };
  const supabase = await criarCliente();
  const { error } = await supabase.from("lancamentos").insert({ ...d.data, conta_id: d.data.conta_id ?? null, categoria_id: d.data.categoria_id ?? null });
  if (error) return { erro: traduzir(error.message) };
  revalidatePath("/", "layout");
  return { ok: "Lançamento salvo." };
}

const Transferencia = z.object({
  origem_espaco: uuid,
  origem_conta: opcional,
  origem_categoria: opcional,
  destino_espaco: uuid,
  destino_conta: opcional,
  destino_categoria: opcional,
  data,
  descricao: z.string().trim().min(1).max(200),
  valor,
});

export async function criarTransferencia(_: Resultado, form: FormData): Promise<Resultado> {
  const d = Transferencia.safeParse(campos(form));
  if (!d.success) return { erro: "Confira os campos da transferência." };
  const t = d.data;
  const supabase = await criarCliente();
  const grupo = crypto.randomUUID();
  const { error } = await supabase.from("lancamentos").insert([
    { espaco_id: t.origem_espaco, conta_id: t.origem_conta ?? null, categoria_id: t.origem_categoria ?? null, tipo: "transferencia_saida", data: t.data, descricao: t.descricao, valor: t.valor, transferencia_id: grupo },
    { espaco_id: t.destino_espaco, conta_id: t.destino_conta ?? null, categoria_id: t.destino_categoria ?? null, tipo: "transferencia_entrada", data: t.data, descricao: t.descricao, valor: t.valor, transferencia_id: grupo },
  ]);
  if (error) return { erro: traduzir(error.message) };
  revalidatePath("/", "layout");
  return { ok: "Transferência registrada nos dois espaços." };
}

const Edicao = Lancamento.extend({
  id: uuid,
  tipo: z.enum(["receita", "despesa", "transferencia_saida", "transferencia_entrada"]),
});

export async function editarLancamento(_: Resultado, form: FormData): Promise<Resultado> {
  const d = Edicao.safeParse(campos(form));
  if (!d.success) return { erro: "Confira os campos." };
  const { id, ...resto } = d.data;
  const supabase = await criarCliente();
  const { data: atualizado, error } = await supabase
    .from("lancamentos")
    .update({ ...resto, conta_id: resto.conta_id ?? null, categoria_id: resto.categoria_id ?? null, observacao: resto.observacao || null })
    .eq("id", id)
    .select("id");
  if (error) return { erro: traduzir(error.message) };
  if (!atualizado?.length) return { erro: "Você não tem permissão para editar este lançamento." };
  revalidatePath("/", "layout");
  redirect("/lancamentos");
}

const Lote = z.object({ ids: z.array(uuid).min(1).max(1000) });

/** Muda categoria (e, se a categoria for de outro espaço, o espaço) de vários lançamentos. */
export async function moverEmLote(ids: string[], categoriaId: string): Promise<Resultado> {
  const l = Lote.safeParse({ ids });
  if (!l.success || !uuid.safeParse(categoriaId).success) return { erro: "Seleção inválida." };
  const supabase = await criarCliente();
  const { data: cat } = await supabase.from("categorias").select("id, espaco_id, tipo").eq("id", categoriaId).single();
  if (!cat) return { erro: "Categoria não encontrada." };
  const { data: linhas } = await supabase.from("lancamentos").select("id, tipo, espaco_id").in("id", l.data.ids);
  const grupos = new Map<string, string[]>();
  for (const r of linhas ?? []) {
    let tipo = r.tipo as string;
    if (cat.tipo === "receita" || cat.tipo === "despesa") tipo = cat.tipo;
    else if (tipo === "receita") tipo = "transferencia_entrada";
    else if (tipo === "despesa") tipo = "transferencia_saida";
    const mudaEspaco = r.espaco_id !== cat.espaco_id;
    const chave = `${tipo}|${mudaEspaco}`;
    grupos.set(chave, [...(grupos.get(chave) ?? []), r.id as string]);
  }
  let total = 0;
  for (const [chave, idsGrupo] of grupos) {
    const [tipo, muda] = chave.split("|");
    const mudanca: Record<string, unknown> = { categoria_id: cat.id, tipo, espaco_id: cat.espaco_id };
    if (muda === "true") mudanca.conta_id = null;
    const { data, error } = await supabase.from("lancamentos").update(mudanca).in("id", idsGrupo).select("id");
    if (error) return { erro: traduzir(error.message) };
    total += data?.length ?? 0;
  }
  revalidatePath("/", "layout");
  const negados = l.data.ids.length - total;
  return { ok: `${total} lançamento${total === 1 ? "" : "s"} atualizado${total === 1 ? "" : "s"}.${negados ? ` ${negados} sem permissão.` : ""}` };
}

export async function apagarEmLote(ids: string[]): Promise<Resultado> {
  const l = Lote.safeParse({ ids });
  if (!l.success) return { erro: "Seleção inválida." };
  const supabase = await criarCliente();
  const { data, error } = await supabase.from("lancamentos").delete().in("id", l.data.ids).select("id");
  if (error) return { erro: traduzir(error.message) };
  revalidatePath("/", "layout");
  return { ok: `${data?.length ?? 0} lançamento(s) apagado(s). Ficam registrados na auditoria.` };
}

function traduzir(msg: string) {
  if (/row-level security/i.test(msg)) return "Você não tem permissão para isso neste espaço.";
  if (/não pertence/.test(msg)) return msg;
  return "Não foi possível salvar. Tente de novo.";
}

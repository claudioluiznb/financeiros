"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { criarCliente } from "@/lib/supabase/server";
import { chavesDedupe } from "@/lib/importacao/dedupe";

const Linha = z.object({
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  descricao: z.string().trim().min(1).max(200),
  valor: z.number().finite().refine((v) => v !== 0 && Math.abs(v) < 1e10),
  parcela: z.string().max(10).optional(),
  idBanco: z.string().max(120).optional(),
  categoria_id: z.uuid().nullable(),
});

const Importacao = z.object({
  espaco_id: z.uuid(),
  conta_id: z.uuid(),
  arquivo: z.string().trim().min(1).max(200),
  formato: z.enum(["ofx", "csv"]),
  linhas: z.array(Linha).min(1).max(5000),
});

export async function importar(dados: z.input<typeof Importacao>) {
  const d = Importacao.safeParse(dados);
  if (!d.success) return { erro: "Arquivo com dados inválidos." };
  const { espaco_id, conta_id, arquivo, formato, linhas } = d.data;
  const supabase = await criarCliente();

  const chaves = chavesDedupe(conta_id, linhas);
  const { data: existentes } = await supabase.from("lancamentos").select("chave_dedupe").eq("espaco_id", espaco_id).in("chave_dedupe", chaves);
  const ja = new Set((existentes ?? []).map((e) => e.chave_dedupe as string));
  const novas = linhas.map((l, i) => ({ l, chave: chaves[i] })).filter((x) => !ja.has(x.chave));
  if (novas.length === 0) return { ok: `Nada novo: as ${linhas.length} linhas já tinham sido importadas antes.` };

  const { data: imp, error: e1 } = await supabase
    .from("importacoes")
    .insert({ espaco_id, conta_id, arquivo, formato, quantidade: novas.length })
    .select("id")
    .single();
  if (e1 || !imp) return { erro: "Sem permissão para importar neste espaço." };

  const registros = novas.map(({ l, chave }) => ({
    espaco_id,
    conta_id,
    categoria_id: l.categoria_id,
    tipo: l.valor > 0 ? "receita" : "despesa",
    data: l.data,
    descricao: l.descricao,
    valor: Math.abs(Math.round(l.valor * 100) / 100),
    parcela: l.parcela ?? null,
    origem: "importacao",
    importacao_id: imp.id,
    chave_dedupe: chave,
  }));
  let inseridos = 0;
  for (let i = 0; i < registros.length; i += 500) {
    const { data, error } = await supabase
      .from("lancamentos")
      .upsert(registros.slice(i, i + 500), { onConflict: "espaco_id,chave_dedupe", ignoreDuplicates: true })
      .select("id");
    if (error) return { erro: `Importação parou depois de ${inseridos} lançamentos. ${/não pertence/.test(error.message) ? error.message : "Tente de novo."}` };
    inseridos += data?.length ?? 0;
  }
  revalidatePath("/", "layout");
  const dup = linhas.length - inseridos;
  return { ok: `${inseridos} lançamento${inseridos === 1 ? "" : "s"} importado${inseridos === 1 ? "" : "s"}.${dup ? ` ${dup} já existia${dup === 1 ? "" : "m"} e fo${dup === 1 ? "i ignorada" : "ram ignoradas"}.` : ""}` };
}

"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { contexto } from "@/lib/dados";
import { converterHistorico } from "@/lib/importacao/historico";

export async function importarHistorico(texto: string) {
  if (!z.string().min(10).max(3_000_000).safeParse(texto).success) return { erro: "Arquivo vazio ou grande demais." };
  const { supabase, espacos, perfis } = await contexto();
  const alvo = Object.fromEntries(espacos.filter((e) => e.slug === "cltech" || e.slug === "pessoal").map((e) => [e.slug, e]));
  if (!alvo.cltech || !alvo.pessoal || perfis.get(alvo.cltech.id) !== "dono" || perfis.get(alvo.pessoal.id) !== "dono") {
    return { erro: "Só o dono da CLTECH e do Pessoal pode importar o histórico." };
  }
  const { lancamentos, ignorados } = converterHistorico(texto);
  if (!lancamentos.length) return { erro: "Não encontrei linhas válidas. Use o CSV gerado pelo script da planilha." };

  const { data: cats } = await supabase.from("categorias").select("id, espaco_id, nome, tipo").in("espaco_id", [alvo.cltech.id, alvo.pessoal.id]);
  const idCat = new Map((cats ?? []).map((c) => [`${c.espaco_id}|${c.nome}`, c.id as string]));

  const registros = lancamentos.map((l) => {
    const espaco_id = alvo[l.espaco].id;
    return {
      espaco_id,
      categoria_id: idCat.get(`${espaco_id}|${l.categoria}`) ?? null,
      tipo: l.tipo,
      data: l.data,
      descricao: l.descricao,
      valor: l.valor,
      observacao: l.observacao ?? null,
      origem: "historico",
      chave_dedupe: l.chave,
    };
  });

  let inseridos = 0;
  for (let i = 0; i < registros.length; i += 500) {
    const { data, error } = await supabase
      .from("lancamentos")
      .upsert(registros.slice(i, i + 500), { onConflict: "espaco_id,chave_dedupe", ignoreDuplicates: true })
      .select("id");
    if (error) return { erro: `Parou depois de ${inseridos} lançamentos. Rode de novo: o que já entrou não duplica.` };
    inseridos += data?.length ?? 0;
  }
  revalidatePath("/", "layout");
  const repetidos = registros.length - inseridos;
  const semCategoria = registros.filter((r) => !r.categoria_id).length;
  return {
    ok: `${inseridos} lançamentos do histórico importados.${repetidos ? ` ${repetidos} já existiam.` : ""}${ignorados ? ` ${ignorados} linhas inválidas ignoradas.` : ""}${semCategoria ? ` ${semCategoria} ficaram sem categoria.` : ""}`,
  };
}

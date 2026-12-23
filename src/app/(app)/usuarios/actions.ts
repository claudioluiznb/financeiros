"use server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { contexto } from "@/lib/dados";
import { criarClienteAdmin } from "@/lib/supabase/admin";

const PERFIS = ["dono", "gestor", "financeiro", "contador", "leitura"] as const;

export async function convidar(_: unknown, form: FormData) {
  const email = z.email().safeParse(String(form.get("email") ?? "").trim().toLowerCase());
  const nome = z.string().trim().max(80).safeParse(form.get("nome") ?? "");
  if (!email.success || !nome.success) return { erro: "Digite um e-mail válido." };
  const { supabase, espacos, perfis } = await contexto();

  const pedidos = espacos
    .map((e) => ({ espaco: e, perfil: String(form.get(`perfil_${e.id}`) ?? "") }))
    .filter((p) => (PERFIS as readonly string[]).includes(p.perfil));
  if (!pedidos.length) return { erro: "Escolha o perfil em pelo menos um espaço." };
  if (pedidos.some((p) => perfis.get(p.espaco.id) !== "dono")) return { erro: "Só o dono de um espaço pode dar acesso a ele." };

  const admin = criarClienteAdmin();
  let userId: string | undefined;
  const { data: existente } = await admin.from("usuarios").select("id").eq("email", email.data).maybeSingle();
  if (existente) {
    userId = existente.id;
  } else {
    const origem = (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? "";
    const { data, error } = await admin.auth.admin.inviteUserByEmail(email.data, {
      redirectTo: `${origem}/auth/confirmar?proximo=/definir-senha`,
      data: { nome: nome.data || undefined },
    });
    if (error || !data.user) return { erro: "Não foi possível enviar o convite. Confira o e-mail." };
    userId = data.user.id;
  }
  // A gravação dos acessos usa a sessão do dono, então passa pelas regras do banco.
  const { error } = await supabase
    .from("membros")
    .upsert(pedidos.map((p) => ({ espaco_id: p.espaco.id, user_id: userId, perfil: p.perfil })), { onConflict: "espaco_id,user_id" });
  if (error) return { erro: "O convite saiu, mas não foi possível gravar os acessos." };
  revalidatePath("/usuarios");
  return { ok: existente ? "Acessos atualizados." : `Convite enviado para ${email.data}. A pessoa cria a senha e ativa a verificação em duas etapas no primeiro acesso.` };
}

export async function mudarPerfil(espacoId: string, userId: string, form: FormData) {
  const perfil = String(form.get("perfil") ?? "");
  if (!z.uuid().safeParse(espacoId).success || !z.uuid().safeParse(userId).success) return;
  const { supabase, user } = await contexto();
  if (userId === user.id) return; // ninguém tira o próprio acesso de dono por engano
  if (perfil === "remover") {
    await supabase.from("membros").delete().eq("espaco_id", espacoId).eq("user_id", userId);
  } else if ((PERFIS as readonly string[]).includes(perfil)) {
    await supabase.from("membros").upsert({ espaco_id: espacoId, user_id: userId, perfil }, { onConflict: "espaco_id,user_id" });
  }
  revalidatePath("/usuarios");
}

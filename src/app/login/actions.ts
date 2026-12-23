"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { criarCliente } from "@/lib/supabase/server";

const Login = z.object({ email: z.email(), senha: z.string().min(8).max(200) });

export async function entrar(_: unknown, form: FormData) {
  const email = String(form.get("email") ?? "").slice(0, 200);
  const dados = Login.safeParse({ email, senha: form.get("senha") });
  if (!dados.success) return { erro: "Confira o e-mail e a senha.", email };
  const supabase = await criarCliente();
  const { error } = await supabase.auth.signInWithPassword({
    email: dados.data.email,
    password: dados.data.senha,
  });
  // Mensagem genérica: não revela se o e-mail existe.
  if (error) return { erro: "E-mail ou senha incorretos, ou muitas tentativas. Tente de novo em instantes.", email };
  redirect("/mfa");
}

export async function esqueciSenha(_: unknown, form: FormData) {
  const email = z.email().safeParse(form.get("email"));
  if (!email.success) return { aviso: "Digite seu e-mail acima." };
  const origem = (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const supabase = await criarCliente();
  await supabase.auth.resetPasswordForEmail(email.data, {
    redirectTo: `${origem}/auth/confirmar?proximo=/definir-senha`,
  });
  return { aviso: "Se o e-mail estiver cadastrado, você vai receber um link para criar uma nova senha." };
}

export async function sair() {
  const supabase = await criarCliente();
  await supabase.auth.signOut();
  redirect("/login");
}

import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { criarCliente } from "@/lib/supabase/server";

/** Recebe os links de convite e de troca de senha enviados por e-mail. */
export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const token = url.searchParams.get("token_hash");
  const tipo = url.searchParams.get("type") as EmailOtpType | null;
  const proximoBruto = url.searchParams.get("proximo") ?? "/definir-senha";
  const proximo = proximoBruto.startsWith("/") && !proximoBruto.startsWith("//") ? proximoBruto : "/";
  const destino = req.nextUrl.clone();
  destino.search = "";
  if (token && tipo) {
    const supabase = await criarCliente();
    const { error } = await supabase.auth.verifyOtp({ type: tipo, token_hash: token });
    if (!error) {
      destino.pathname = proximo;
      return NextResponse.redirect(destino);
    }
  }
  destino.pathname = "/login";
  return NextResponse.redirect(destino);
}

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PUBLICAS = ["/login", "/auth/confirmar"];

export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: (lista) => {
          lista.forEach(({ name, value }) => req.cookies.set(name, value));
          res = NextResponse.next({ request: req });
          lista.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
        },
      },
    },
  );

  // getClaims confere a assinatura do token localmente (chaves públicas em cache),
  // sem ir ao servidor de login a cada clique.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const caminho = req.nextUrl.pathname;
  const publica = PUBLICAS.some((p) => caminho.startsWith(p));

  const redirecionar = (destino: string) => {
    const url = req.nextUrl.clone();
    url.pathname = destino;
    url.search = "";
    const r = NextResponse.redirect(url);
    res.cookies.getAll().forEach((c) => r.cookies.set(c));
    return r;
  };

  if (!claims?.sub) return publica ? res : redirecionar("/login");

  // Verificação em duas etapas obrigatória: sem ela, só as telas de login, senha e 2FA.
  const precisaMfa = claims.aal !== "aal2";
  const liberadaSemMfa = publica || caminho.startsWith("/mfa") || caminho.startsWith("/definir-senha");
  if (precisaMfa && !liberadaSemMfa) return redirecionar("/mfa");
  if (!precisaMfa && (caminho === "/login" || caminho === "/mfa")) return redirecionar("/");
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|ico)$).*)"],
};

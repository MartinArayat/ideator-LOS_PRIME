import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Punto de retorno del SSO. GitHub devuelve un código de un solo uso
 * que aquí se canjea por una sesión.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const redirectTo = searchParams.get("redirectTo") ?? "/proyectos";

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=sso`);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(`${origin}/login?error=sso`);
  }

  return NextResponse.redirect(`${origin}${redirectTo}`);
}

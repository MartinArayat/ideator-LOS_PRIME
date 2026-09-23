import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getSupabaseEnv } from "./env";

/** Rutas que requieren sesión iniciada. */
const RUTAS_PRIVADAS = ["/proyectos"];

/** Rutas que un usuario ya autenticado no debería volver a ver. */
const RUTAS_DE_ACCESO = ["/login"];

/**
 * Refresca la sesión en cada petición y decide si el usuario puede entrar.
 * La validación ocurre en el servidor: no basta con esconder botones en la interfaz.
 */
export async function actualizarSesion(request: NextRequest) {
  let response = NextResponse.next({ request });

  const { url, publishableKey } = getSupabaseEnv();
  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // getUser() valida el token contra Supabase. getSession() solo lee la cookie,
  // que el cliente podría haber manipulado.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const esPrivada = RUTAS_PRIVADAS.some(
    (ruta) => pathname === ruta || pathname.startsWith(`${ruta}/`),
  );

  if (!user && esPrivada) {
    const destino = request.nextUrl.clone();
    destino.pathname = "/login";
    destino.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(destino);
  }

  if (user && RUTAS_DE_ACCESO.includes(pathname)) {
    const destino = request.nextUrl.clone();
    destino.pathname = "/proyectos";
    destino.search = "";
    return NextResponse.redirect(destino);
  }

  return response;
}

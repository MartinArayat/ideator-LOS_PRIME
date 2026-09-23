import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { getSupabaseEnv } from "./env";

/**
 * Cliente de Supabase para Server Components, Server Actions y Route Handlers.
 * La sesión viaja en cookies, por eso se necesita un cliente distinto al del navegador.
 */
export async function createClient() {
  // cookies() va primero: marca la ruta como dinámica antes de leer la
  // configuración, para que el build no intente pre-generar páginas privadas.
  const cookieStore = await cookies();
  const { url, publishableKey } = getSupabaseEnv();

  return createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Los Server Components no pueden escribir cookies; el proxy ya
          // refrescó la sesión, así que este caso se puede ignorar.
        }
      },
    },
  });
}

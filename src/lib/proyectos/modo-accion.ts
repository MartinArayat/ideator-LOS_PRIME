"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { esModo, NOMBRE_COOKIE, type Modo } from "./modo";

/**
 * Cambia el vocabulario con que se muestran las etapas técnicas.
 *
 * No toca el proyecto ni el estado: es una preferencia de quien mira, y por
 * eso vive en una cookie del navegador y no en la base. Dos personas del
 * mismo equipo pueden leer el mismo proyecto cada una a su manera.
 */
export async function cambiarModo(formData: FormData): Promise<void> {
  const pedido = String(formData.get("modo") ?? "");
  const ruta = String(formData.get("ruta") ?? "/proyectos");

  if (!esModo(pedido)) return;

  const almacen = await cookies();
  almacen.set(NOMBRE_COOKIE, pedido satisfies Modo, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    httpOnly: true,
  });

  revalidatePath(ruta);
}

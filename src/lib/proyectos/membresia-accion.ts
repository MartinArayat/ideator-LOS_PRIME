"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { registrarCambio } from "./consultas";
import { ACCIONES } from "./tipos";

export type EstadoMembresia = { error: string | null; mensaje?: string };

/**
 * Contestar una invitación, salir de un proyecto y traspasar la propiedad.
 *
 * Las reglas no están aquí: están en funciones de la base de datos. Esto es a
 * propósito. «El propietario no puede salir» o «solo se puede aceptar lo que
 * está pendiente» son reglas de autorización, y la autorización de este
 * proyecto vive en la base, donde nadie la puede saltar llamando directo a la
 * API. Aquí solo se llama a esas funciones y se traduce el error a algo que
 * una persona pueda leer.
 */

/** El mensaje de una función de la base, o uno genérico si no vino nada. */
function comoMensaje(mensaje: string | undefined, porDefecto: string): string {
  const limpio = mensaje?.trim();
  return limpio && limpio.length > 0 ? limpio : porDefecto;
}

export async function aceptarInvitacion(
  _previo: EstadoMembresia,
  formData: FormData,
): Promise<EstadoMembresia> {
  const proyectoId = String(formData.get("proyectoId") ?? "");
  const supabase = await createClient();

  const { error } = await supabase.rpc("aceptar_invitacion", { p_proyecto: proyectoId });
  if (error) {
    return { error: comoMensaje(error.message, "No se pudo aceptar la invitación.") };
  }

  // Recién ahora soy miembro activo, así que recién ahora puedo escribir en el
  // historial del proyecto: la política de inserción lo exige.
  await registrarCambio(proyectoId, ACCIONES.invitacionAceptada);

  revalidatePath("/proyectos");
  redirect(`/proyectos/${proyectoId}`);
}

export async function rechazarInvitacion(
  _previo: EstadoMembresia,
  formData: FormData,
): Promise<EstadoMembresia> {
  const proyectoId = String(formData.get("proyectoId") ?? "");
  const supabase = await createClient();

  const { error } = await supabase.rpc("rechazar_invitacion", { p_proyecto: proyectoId });
  if (error) {
    return { error: comoMensaje(error.message, "No se pudo rechazar la invitación.") };
  }

  // Sin entrada en el historial, y no es un olvido: quien rechaza nunca fue
  // miembro, así que no puede escribir en el historial de ese proyecto. Dejar
  // rastro de quién dijo que no exigiría relajar esa política, y no vale la
  // pena por una línea en una lista.

  revalidatePath("/proyectos");
  return { error: null, mensaje: "Invitación rechazada." };
}

export async function salirDelProyecto(
  _previo: EstadoMembresia,
  formData: FormData,
): Promise<EstadoMembresia> {
  const proyectoId = String(formData.get("proyectoId") ?? "");
  const supabase = await createClient();

  // Antes de salir, porque después ya no soy miembro y el historial no me
  // dejaría escribir. Si la salida falla queda una línea de más; es preferible
  // a que la salida correcta no deje rastro.
  await registrarCambio(proyectoId, ACCIONES.miembroSalio);

  const { error } = await supabase.rpc("salir_del_proyecto", { p_proyecto: proyectoId });
  if (error) {
    return { error: comoMensaje(error.message, "No se pudo salir del proyecto.") };
  }

  revalidatePath("/proyectos");
  redirect("/proyectos");
}

export async function traspasarPropiedad(
  _previo: EstadoMembresia,
  formData: FormData,
): Promise<EstadoMembresia> {
  const proyectoId = String(formData.get("proyectoId") ?? "");
  const nuevo = String(formData.get("usuarioId") ?? "");

  if (!nuevo) {
    return { error: "Elige a quién le dejas el proyecto." };
  }

  const supabase = await createClient();

  // El nombre se busca aquí y no se recibe del formulario: el navegador no
  // tiene por qué decidir cómo se llama alguien en el historial.
  const { data: perfil } = await supabase
    .from("perfiles")
    .select("nombre, email")
    .eq("id", nuevo)
    .maybeSingle();

  const nombre =
    perfil?.nombre?.trim() || perfil?.email?.split("@")[0] || "esa persona";

  const { error } = await supabase.rpc("traspasar_propiedad", {
    p_proyecto: proyectoId,
    p_nuevo: nuevo,
  });

  if (error) {
    return { error: comoMensaje(error.message, "No se pudo traspasar la propiedad.") };
  }

  await registrarCambio(proyectoId, ACCIONES.propiedadTraspasada, { nuevo: nombre });

  revalidatePath(`/proyectos/${proyectoId}/ajustes`);
  return {
    error: null,
    mensaje: `Ahora el proyecto es de ${nombre}. Tú quedaste como editor.`,
  };
}

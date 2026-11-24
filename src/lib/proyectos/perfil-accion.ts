"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/**
 * Nombre con el que cada persona se presenta.
 *
 * Existe porque la aplicación dejó de mostrar el correo: el token de sesión
 * ya no lo lleva y la cabecera tampoco. Quien entra con correo y contraseña
 * no trae nombre de ningún proveedor de identidad, así que sin esto no hay
 * forma de saber en qué cuenta estás ni de distinguir quién hizo qué.
 */

export type EstadoPerfil = { error: string | null; mensaje?: string };

const LARGO_MAXIMO = 60;

export async function guardarNombre(
  _previo: EstadoPerfil,
  formData: FormData,
): Promise<EstadoPerfil> {
  const nombre = String(formData.get("nombre") ?? "").trim();

  if (nombre.length === 0) {
    return { error: "Escribe un nombre." };
  }

  if (nombre.length > LARGO_MAXIMO) {
    return { error: `El nombre no puede pasar de ${LARGO_MAXIMO} caracteres.` };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "No hay sesión iniciada." };

  // No hace falta filtrar por usuario: la política de la base solo deja
  // modificar la fila propia, así que el permiso no depende de que este
  // código se acuerde de comprobarlo.
  const { error } = await supabase
    .from("perfiles")
    .update({ nombre })
    .eq("id", user.id);

  if (error) {
    return { error: `No se pudo guardar el nombre: ${error.message}` };
  }

  revalidatePath("/proyectos");
  revalidatePath("/");
  return { error: null, mensaje: "Nombre guardado." };
}

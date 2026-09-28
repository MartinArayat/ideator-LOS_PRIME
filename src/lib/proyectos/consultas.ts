import "server-only";
import { createClient } from "@/lib/supabase/server";
import type {
  Accion,
  EntradaHistorial,
  Miembro,
  Proyecto,
  RolProyecto,
} from "./tipos";

/**
 * Consultas de proyectos.
 *
 * Ninguna filtra por usuario: de eso se encargan las políticas RLS de la base
 * de datos. Así la autorización vive en un solo lugar y no se puede saltar
 * manipulando parámetros de la petición.
 */

export async function listarProyectos(): Promise<Proyecto[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("proyectos")
    .select("*")
    .order("actualizado_en", { ascending: false });

  if (error) throw new Error(`No se pudieron cargar los proyectos: ${error.message}`);
  return data ?? [];
}

/** Devuelve null cuando el proyecto no existe o el usuario no tiene acceso. */
export async function obtenerProyecto(id: string): Promise<Proyecto | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("proyectos")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(`No se pudo cargar el proyecto: ${error.message}`);
  return data;
}

export async function obtenerMiRol(proyectoId: string): Promise<RolProyecto | null> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("rol_en_proyecto", { p_proyecto: proyectoId });
  return (data as RolProyecto | null) ?? null;
}

export async function listarMiembros(proyectoId: string): Promise<Miembro[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("proyecto_miembros")
    .select("usuario_id, rol, creado_en, perfiles(email, nombre)")
    .eq("proyecto_id", proyectoId)
    .order("creado_en");

  if (error) throw new Error(`No se pudieron cargar los miembros: ${error.message}`);
  return (data ?? []) as unknown as Miembro[];
}

export async function listarHistorial(
  proyectoId: string,
  limite = 20,
): Promise<EntradaHistorial[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("historial_cambios")
    .select("id, accion, detalle, creado_en, perfiles:usuario_id(email, nombre)")
    .eq("proyecto_id", proyectoId)
    .order("creado_en", { ascending: false })
    .limit(limite);

  if (error) throw new Error(`No se pudo cargar el historial: ${error.message}`);
  return (data ?? []) as unknown as EntradaHistorial[];
}

/**
 * Deja constancia de quién hizo qué. Un fallo al registrar no debe tumbar la
 * acción principal, así que se informa por consola y se sigue.
 */
export async function registrarCambio(
  proyectoId: string,
  accion: Accion,
  detalle: Record<string, unknown> = {},
): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const { error } = await supabase.from("historial_cambios").insert({
    proyecto_id: proyectoId,
    usuario_id: user.id,
    accion,
    detalle,
  });

  if (error) {
    console.error("No se pudo registrar el cambio en el historial", {
      proyectoId,
      accion,
      error: error.message,
    });
  }
}

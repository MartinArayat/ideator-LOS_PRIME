import "server-only";
import { leerClaims, SIN_SESION, type ClaimsDeSesion } from "@/lib/auth/sesion";
import { createClient } from "@/lib/supabase/server";
import type {
  Accion,
  EntradaHistorial,
  Invitacion,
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

/**
 * El nombre con el que se presenta quien está conectado.
 *
 * Sirve para decir en qué cuenta estás sin escribir tu correo en pantalla.
 * Es el nombre que trae el proveedor de identidad, no una dirección, así que
 * verlo de reojo en una captura no entrega nada con lo que contactarte.
 *
 * Devuelve null cuando el perfil no tiene nombre, que pasa al entrar con
 * correo y contraseña en vez de con SSO.
 */
export async function obtenerMiNombre(): Promise<string | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("perfiles")
    .select("nombre")
    .eq("id", user.id)
    .maybeSingle();

  const nombre = data?.nombre?.trim();
  return nombre && nombre.length > 0 ? nombre : null;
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
    .select("usuario_id, rol, estado, creado_en, perfiles(email, nombre)")
    .eq("proyecto_id", proyectoId)
    .order("creado_en");

  if (error) throw new Error(`No se pudieron cargar los miembros: ${error.message}`);
  return (data ?? []) as unknown as Miembro[];
}

/**
 * Las invitaciones que me llegaron y no he contestado.
 *
 * Pasa por una función de la base y no por una consulta normal: para
 * contestar hace falta el nombre del proyecto y quién invita, y leer la fila
 * del proyecto entregaría además el JSON con las seis etapas, que es justo lo
 * que todavía no corresponde ver.
 */
export async function listarInvitaciones(): Promise<Invitacion[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("mis_invitaciones");

  if (error) throw new Error(`No se pudieron cargar las invitaciones: ${error.message}`);
  return (data ?? []) as Invitacion[];
}

/**
 * Lo que viaja en el token de la sesión actual.
 *
 * Pasa por `getClaims()` y no por decodificar la cadena a mano, porque esa
 * función comprueba la firma: leer el payload por nuestra cuenta sería
 * creerle a lo que mande el navegador.
 *
 * Es para mostrarlo, no para decidir con ello. Quien autoriza es la política
 * de la base, que consulta `proyecto_miembros` en cada query.
 */
export async function obtenerClaims(): Promise<ClaimsDeSesion> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data) return SIN_SESION;
  return leerClaims(data.claims);
}

export async function listarHistorial(
  proyectoId: string,
  limite = 20,
): Promise<EntradaHistorial[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("historial_cambios")
    .select("id, accion, detalle, creado_en, perfiles(email, nombre)")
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

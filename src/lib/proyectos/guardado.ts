import "server-only";
import { createClient } from "@/lib/supabase/server";
import { leerEstado, type EstadoProyecto } from "./estado";

/**
 * Guardado con control de edición concurrente.
 *
 * casAIdea es colaborativo: dos personas pueden abrir el mismo proyecto y
 * trabajar a la vez. Hasta ahora ganaba quien guardaba último y lo del otro
 * desaparecía sin aviso.
 *
 * El control es optimista, que es lo que corresponde acá: nadie bloquea nada
 * mientras piensa, pero al guardar se comprueba que el proyecto siga como
 * estaba cuando se leyó. Si cambió, no se escribe encima y se avisa. La
 * comprobación la hace la base en el mismo UPDATE, así que entre leer y
 * escribir no hay ventana donde se cuele otra escritura.
 */

export type Leido = {
  estado: EstadoProyecto;
  /** Cuándo se guardó por última vez: hace de número de versión. */
  version: string | null;
  nombre: string;
};

export type Guardado = { error: string | null; conflicto?: boolean };

export const AVISO_CONFLICTO =
  "Otra persona guardó cambios en este proyecto mientras trabajabas. " +
  "Recarga la página para ver lo último antes de volver a intentarlo.";

export async function leerProyecto(proyectoId: string): Promise<Leido | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("proyectos")
    .select("estado, actualizado_en, nombre")
    .eq("id", proyectoId)
    .maybeSingle();

  if (error || !data) return null;

  return {
    estado: leerEstado(data.estado),
    version: data.actualizado_en,
    nombre: data.nombre,
  };
}

/**
 * Escribe solo si nadie guardó entremedio.
 *
 * Devuelve `conflicto` cuando el UPDATE no alcanzó ninguna fila: o el
 * proyecto cambió, o dejó de existir.
 */
export async function guardarSiNadieEscribio(
  proyectoId: string,
  version: string | null,
  cambios: Record<string, unknown>,
): Promise<Guardado> {
  const supabase = await createClient();

  const consulta = supabase
    .from("proyectos")
    .update({ ...cambios, actualizado_en: new Date().toISOString() })
    .eq("id", proyectoId);

  // Sin versión no hay con qué comparar: es un proyecto recién creado.
  const { data, error } = await (version
    ? consulta.eq("actualizado_en", version)
    : consulta
  ).select("id");

  if (error) return { error: "No se pudo guardar." };
  if (!data || data.length === 0) return { error: AVISO_CONFLICTO, conflicto: true };

  return { error: null };
}

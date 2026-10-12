"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { etapa1Terminada } from "./cobertura";
import { leerEstado, type EstadoProyecto } from "./estado";
import { obtenerMiRol, registrarCambio } from "./consultas";
import { ACCIONES } from "./tipos";

export type EstadoDescarte = { error: string | null };

const MOTIVO_DESCARTE = "Descartado por el equipo: no afecta el diseño.";

/**
 * Descarta un bloqueante que la IA marcó por error.
 *
 * Quien decide qué es realmente bloqueante es el equipo, no la herramienta: sin
 * esta salida, un bloqueante mal detectado deja la definición atascada.
 */
export async function descartarBloqueante(
  _previo: EstadoDescarte,
  formData: FormData,
): Promise<EstadoDescarte> {
  const proyectoId = String(formData.get("proyectoId") ?? "");
  const bloqueanteId = String(formData.get("bloqueanteId") ?? "");

  const rol = await obtenerMiRol(proyectoId);
  if (rol !== "propietario" && rol !== "editor") {
    return { error: "No tienes permisos para modificar este proyecto." };
  }

  const supabase = await createClient();
  const { data: proyecto, error: errorLectura } = await supabase
    .from("proyectos")
    .select("estado")
    .eq("id", proyectoId)
    .maybeSingle();

  if (errorLectura || !proyecto) {
    return { error: "No se pudo cargar el proyecto." };
  }

  const estado = leerEstado(proyecto.estado);
  const bloqueantes = estado.bloqueantes.map((pregunta) =>
    pregunta.id === bloqueanteId
      ? { ...pregunta, respuesta: MOTIVO_DESCARTE, resuelta: true }
      : pregunta,
  );

  const nuevoEstado: EstadoProyecto = {
    ...estado,
    bloqueantes,
    bloqueantePreguntado:
      estado.bloqueantePreguntado === bloqueanteId ? null : estado.bloqueantePreguntado,
    etapa1: { ...estado.etapa1, completa: etapa1Terminada(estado.etapa1, bloqueantes) },
  };

  const { error } = await supabase
    .from("proyectos")
    .update({ estado: nuevoEstado, actualizado_en: new Date().toISOString() })
    .eq("id", proyectoId);

  if (error) {
    return { error: "No se pudo descartar la pregunta." };
  }

  await registrarCambio(proyectoId, ACCIONES.bloqueanteDescartado, {
    pregunta: estado.bloqueantes.find((p) => p.id === bloqueanteId)?.pregunta ?? "",
  });

  revalidatePath(`/proyectos/${proyectoId}`);
  return { error: null };
}

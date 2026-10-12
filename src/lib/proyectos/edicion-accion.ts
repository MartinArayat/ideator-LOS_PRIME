"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { etapa1Terminada } from "./cobertura";
import { CAMPOS_EDITABLES, valorParaEstado } from "./edicion";
import { leerEstado, type EstadoProyecto } from "./estado";
import { obtenerMiRol, registrarCambio } from "./consultas";
import { ACCIONES } from "./tipos";
import { SECCIONES_ETAPA1, type ClaveSeccion } from "./cobertura";

export type EstadoEdicion = { error: string | null; guardado?: boolean };

function esSeccionValida(valor: string): valor is ClaveSeccion {
  return SECCIONES_ETAPA1.some((seccion) => seccion.clave === valor);
}

/**
 * Guarda la corrección manual de una sección de la etapa 1.
 * Permite arreglar lo que la IA haya asumido mal sin tener que reconversar.
 */
export async function guardarSeccion(
  _previo: EstadoEdicion,
  formData: FormData,
): Promise<EstadoEdicion> {
  const proyectoId = String(formData.get("proyectoId") ?? "");
  const seccion = String(formData.get("seccion") ?? "");

  if (!esSeccionValida(seccion)) {
    return { error: "Sección desconocida." };
  }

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
  const etapa1 = { ...estado.etapa1 };

  for (const campo of CAMPOS_EDITABLES[seccion]) {
    const texto = String(formData.get(campo.campo) ?? "");
    Object.assign(etapa1, { [campo.campo]: valorParaEstado(campo, texto) });
  }

  const nuevoEstado: EstadoProyecto = {
    ...estado,
    etapa1: { ...etapa1, completa: etapa1Terminada(etapa1, estado.bloqueantes) },
  };

  const { error } = await supabase
    .from("proyectos")
    .update({ estado: nuevoEstado, actualizado_en: new Date().toISOString() })
    .eq("id", proyectoId);

  if (error) {
    return { error: "No se pudo guardar el cambio." };
  }

  const titulo = SECCIONES_ETAPA1.find((s) => s.clave === seccion)?.titulo ?? seccion;
  await registrarCambio(proyectoId, ACCIONES.etapa1Editada, { seccion: titulo });

  revalidatePath(`/proyectos/${proyectoId}`);
  return { error: null, guardado: true };
}

"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { redactarResumen } from "@/lib/ia/resumen";
import { ErrorIA } from "@/lib/ia/proveedor";
import { leerEstado, type EstadoProyecto } from "./estado";
import { revisarProyecto } from "./revision";
import { construirDocumentoProducto } from "./documento-producto";
import { construirDocumentoArquitectura } from "./documento-arquitectura";
import { obtenerMiRol, registrarCambio } from "./consultas";
import { ACCIONES } from "./tipos";

export type EstadoDocumentos = { error: string | null; mensaje?: string };

/**
 * Genera los dos documentos finales: producto y arquitectura.
 *
 * Solo se permite cuando la revisión final no encuentra pendientes: el enunciado
 * exige comprobar que no queden decisiones críticas ni contradicciones antes de
 * la generación definitiva.
 */
export async function generarDocumentos(
  _previo: EstadoDocumentos,
  formData: FormData,
): Promise<EstadoDocumentos> {
  const proyectoId = String(formData.get("proyectoId") ?? "");

  const rol = await obtenerMiRol(proyectoId);
  if (rol !== "propietario" && rol !== "editor") {
    return { error: "No tienes permisos para modificar este proyecto." };
  }

  const supabase = await createClient();
  const { data: proyecto, error: errorLectura } = await supabase
    .from("proyectos")
    .select("nombre, estado")
    .eq("id", proyectoId)
    .maybeSingle();

  if (errorLectura || !proyecto) return { error: "No se pudo cargar el proyecto." };

  const estado = leerEstado(proyecto.estado);
  const revision = revisarProyecto(estado);

  if (!revision.listoParaGenerar) {
    const cuantos = revision.hallazgos.filter((h) => h.bloquea).length;
    return {
      error: `Quedan ${cuantos} pendientes que impiden generar los documentos.`,
    };
  }

  let resumen = { resumenEjecutivo: "", propuestaDeValor: "" };
  let aviso = "";
  try {
    resumen = await redactarResumen(proyecto.nombre, estado.etapa1);
  } catch (error) {
    // El cuerpo del documento no depende del modelo, así que se genera igual.
    const detalle = error instanceof ErrorIA ? error.message : "Error inesperado.";
    resumen = {
      resumenEjecutivo: "_Pendiente de redactar._",
      propuestaDeValor: "_Pendiente de redactar._",
    };
    aviso = ` No se pudo redactar el resumen ejecutivo: ${detalle}`;
  }

  const documento = construirDocumentoProducto(proyecto.nombre, estado, resumen);
  const arquitectura = construirDocumentoArquitectura(proyecto.nombre, estado);

  const nuevoEstado: EstadoProyecto = {
    ...estado,
    documentos: {
      producto: documento,
      arquitectura,
      generadoEn: new Date().toISOString(),
    },
  };

  const { error } = await supabase
    .from("proyectos")
    .update({ estado: nuevoEstado, etapa_actual: 7, actualizado_en: new Date().toISOString() })
    .eq("id", proyectoId);

  if (error) return { error: "No se pudo guardar el documento." };

  await registrarCambio(proyectoId, ACCIONES.documentosGenerados, {
    caracteres: documento.length,
  });

  // Con "layout" para que el contador de etapas de la barra, que vive en el
  // marco y no en la página, también se vuelva a calcular.
  revalidatePath(`/proyectos/${proyectoId}`, "layout");
  return { error: null, mensaje: `Documento generado.${aviso}` };
}

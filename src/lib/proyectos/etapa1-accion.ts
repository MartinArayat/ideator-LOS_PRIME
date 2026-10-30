"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { avanzarEtapa1 } from "@/lib/ia/etapa1";
import { ErrorIA } from "@/lib/ia/proveedor";
import { leerEstado, type EstadoProyecto } from "./estado";
import { etapa1Terminada, type ClaveSeccion } from "./cobertura";
import { capturarRespuesta } from "./captura";
import {
  agregarTurno,
  fusionarBloqueantes,
  normalizarBloqueantes,
  resolverPreguntado,
  siguienteMensaje,
} from "./turno";
import { descartarSinRespaldo, loDicho } from "./respaldo";
import { obtenerMiRol, registrarCambio } from "./consultas";
import { ACCIONES } from "./tipos";

export type EstadoConversacion = { error: string | null };

/**
 * Procesa un turno de la entrevista de la etapa 1 y guarda el resultado.
 * El estado completo se reescribe con lo que devuelve el modelo, validado
 * previamente contra el esquema.
 */
export async function responderEtapa1(
  _previo: EstadoConversacion,
  formData: FormData,
): Promise<EstadoConversacion> {
  const proyectoId = String(formData.get("proyectoId") ?? "");
  const mensaje = String(formData.get("mensaje") ?? "").trim();

  if (!mensaje) return { error: "Escribe una respuesta antes de enviar." };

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

  const estadoGuardado = leerEstado(proyecto.estado);

  // Si el turno anterior terminó preguntando un bloqueante, este mensaje es su
  // respuesta. Se marca aquí y no se espera a que el modelo lo reconozca.
  const estado = {
    ...estadoGuardado,
    bloqueantes: resolverPreguntado(
      estadoGuardado.bloqueantes,
      estadoGuardado.bloqueantePreguntado,
      mensaje,
    ),
    bloqueantePreguntado: null,
  };

  let respuesta;
  try {
    respuesta = await avanzarEtapa1(estado, mensaje);
  } catch (error) {
    const detalle = error instanceof ErrorIA ? error.message : "Error inesperado.";
    return { error: `No se pudo procesar la respuesta. ${detalle}` };
  }

  const ahora = new Date().toISOString();
  const bloqueantes = normalizarBloqueantes(
    fusionarBloqueantes(estado.bloqueantes, respuesta.bloqueantes),
  );

  // El modelo puede declararse listo antes de tiempo. La verificación real la
  // hace el servidor revisando que las 8 secciones tengan contenido y que no
  // queden bloqueantes sin resolver.
  // Se descarta lo que el modelo agregó sin apoyo en lo que el equipo escribió.
  const dicho = loDicho(
    estado.conversacion.filter((m) => m.rol === "usuario").map((m) => m.contenido),
    mensaje,
  );
  const depurada = descartarSinRespaldo(estado.etapa1, respuesta.etapa1, dicho);

  // Si la pregunta anterior la hizo la aplicación, sabe a qué sección pertenece
  // esta respuesta y la guarda aunque el modelo la haya ignorado.
  const seccionPreguntada = estadoGuardado.seccionPreguntada as ClaveSeccion | null;
  const conRespuesta = seccionPreguntada
    ? capturarRespuesta(depurada, seccionPreguntada, mensaje)
    : depurada;

  const etapa1 = {
    ...conRespuesta,
    completa: etapa1Terminada(conRespuesta, bloqueantes),
  };

  const siguiente = siguienteMensaje(
    respuesta.preguntaSiguiente,
    etapa1,
    bloqueantes,
    respuesta.seccionSiguiente,
  );

  const nuevoEstado: EstadoProyecto = {
    ...estado,
    etapa1,
    bloqueantes,
    bloqueantePreguntado: siguiente.bloqueantePreguntado,
    seccionPreguntada: siguiente.seccionPreguntada,
    conversacion: agregarTurno(estado.conversacion, mensaje, siguiente.mensaje, ahora),
  };

  const { error: errorGuardado } = await supabase
    .from("proyectos")
    .update({ estado: nuevoEstado, actualizado_en: ahora })
    .eq("id", proyectoId);

  if (errorGuardado) {
    return { error: "No se pudo guardar el avance." };
  }

  await registrarCambio(proyectoId, ACCIONES.etapa1Actualizada, {
    resumen: respuesta.resumen,
    // Solo los que siguen abiertos: el historial arrastraba el total y seguía
    // diciendo "4 bloqueantes" cuando ya estaban todos resueltos.
    bloqueantes: bloqueantes.filter((pregunta) => !pregunta.resuelta).length,
  });

  revalidatePath(`/proyectos/${proyectoId}`);
  return { error: null };
}

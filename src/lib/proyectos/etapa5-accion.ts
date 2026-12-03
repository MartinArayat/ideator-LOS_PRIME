"use server";

import { revalidatePath } from "next/cache";
import { proponerArquitecturas } from "@/lib/ia/arquitecto";
import { ErrorIA } from "@/lib/ia/proveedor";
import { type EstadoProyecto } from "./estado";
import { guardarSiNadieEscribio, leerProyecto } from "./guardado";
import { leerEtapa4 } from "./etapa4";
import {
  arquitecturaAprobable,
  buscarOpcion,
  DIMENSIONES,
  esClaveDimension,
  leerEtapa5,
  type Etapa5,
  type Receta,
} from "./etapa5";
import { obtenerMiRol, registrarCambio } from "./consultas";
import { ACCIONES } from "./tipos";

export type EstadoEtapa5 = { error: string | null; mensaje?: string };

/**
 * Deja exactamente una recomendada por dimensión.
 *
 * Al agente se le pide eso, y a veces marca dos o ninguna. Dos recomendadas
 * dejan la pantalla con dos insignias y la selección inicial depende del
 * orden; ninguna deja la dimensión sin elegir y la etapa sin poder aprobarse.
 * En los dos casos gana la de mejor ajuste, que es el criterio que la propia
 * instrucción le da.
 */
function ordenarRecomendadas(opciones: Receta[]): Receta[] {
  const mejor = new Map<string, string>();

  for (const dimension of DIMENSIONES) {
    const suyas = opciones
      .filter((opcion) => opcion.dimension === dimension.clave)
      .sort((una, otra) => (otra.ajuste ?? -1) - (una.ajuste ?? -1));

    const elegida = suyas.find((opcion) => opcion.recomendada) ?? suyas[0];
    if (elegida) mejor.set(dimension.clave, elegida.id);
  }

  return opciones.map((opcion) => ({
    ...opcion,
    recomendada: mejor.get(opcion.dimension) === opcion.id,
  }));
}



async function guardar(
  proyectoId: string,
  version: string | null,
  estado: EstadoProyecto,
  etapa5: Etapa5,
  etapa?: number,
) {
  const cambios: Record<string, unknown> = { estado: { ...estado, etapa5 } };
  if (etapa) cambios.etapa_actual = etapa;
  return guardarSiNadieEscribio(proyectoId, version, cambios);
}

async function permiteEditar(proyectoId: string): Promise<boolean> {
  const rol = await obtenerMiRol(proyectoId);
  return rol === "propietario" || rol === "editor";
}

/**
 * Pide al arquitecto que proponga las opciones de este producto.
 *
 * Reemplaza a la versión que elegía de un catálogo de doce recetas escritas
 * a mano. Lo que vuelve no se guarda tal cual: se comprueba lo comprobable
 * —que cada dimensión tenga opciones y que haya exactamente una recomendada
 * por dimensión— y se arregla lo que el agente dejó a medias.
 *
 * La selección del equipo parte igual a la recomendación, para que aprobar
 * sin cambiar nada siga siendo un camino válido.
 */
export async function recomendarArquitecturaAccion(
  _previo: EstadoEtapa5,
  formData: FormData,
): Promise<EstadoEtapa5> {
  const proyectoId = String(formData.get("proyectoId") ?? "");

  if (!(await permiteEditar(proyectoId))) {
    return { error: "No tienes permisos para modificar este proyecto." };
  }

  const leido = await leerProyecto(proyectoId);
  if (!leido) return { error: "No se pudo cargar el proyecto." };
  const { estado, version } = leido;

  const etapa4 = leerEtapa4(estado.etapa4);
  if (!etapa4.aprobado) {
    return { error: "Primero hay que aprobar las pantallas." };
  }

  let propuesta;
  try {
    propuesta = await proponerArquitecturas(estado);
  } catch (error) {
    const detalle = error instanceof ErrorIA ? error.message : "Error inesperado.";
    return { error: `No se pudo proponer la arquitectura. ${detalle}` };
  }

  const opciones = ordenarRecomendadas(propuesta.opciones);
  const recomendadas: Record<string, string | null> = {};
  const justificaciones: Record<string, string> = {};

  for (const dimension of DIMENSIONES) {
    const elegida = opciones.find(
      (opcion) => opcion.dimension === dimension.clave && opcion.recomendada,
    );

    recomendadas[dimension.clave] = elegida?.id ?? null;
    if (elegida) justificaciones[dimension.clave] = elegida.porQueEstaYNoOtra;
  }

  const etapa5 = leerEtapa5({
    opciones,
    recomendadas,
    justificaciones,
    // Partir de lo recomendado: el equipo cambia lo que no le convenza.
    seleccion: recomendadas,
    aprobado: false,
  });

  const { error } = await guardar(proyectoId, version, estado, etapa5, 5);
  if (error) return { error };

  await registrarCambio(proyectoId, ACCIONES.arquitecturaRecomendada, {
    recetas: opciones.length,
  });

  revalidatePath(`/proyectos/${proyectoId}`);
  return {
    error: null,
    mensaje: `Se propusieron ${opciones.length} opciones de arquitectura.`,
  };
}

/** Cambia la receta elegida en una dimensión. */
export async function elegirReceta(
  _previo: EstadoEtapa5,
  formData: FormData,
): Promise<EstadoEtapa5> {
  const proyectoId = String(formData.get("proyectoId") ?? "");
  const dimension = String(formData.get("dimension") ?? "");
  const receta = String(formData.get("receta") ?? "");

  if (!esClaveDimension(dimension)) return { error: "Esa dimensión no existe." };

  if (!(await permiteEditar(proyectoId))) {
    return { error: "No tienes permisos para modificar este proyecto." };
  }

  const leido = await leerProyecto(proyectoId);
  if (!leido) return { error: "No se pudo cargar el proyecto." };
  const { estado, version } = leido;

  const previa = leerEtapa5(estado.etapa5);

  // La opción tiene que ser una de las que el agente propuso para este
  // proyecto. Antes se comprobaba contra el catálogo del repositorio; ahora
  // el catálogo es de cada proyecto, y eso además impide que alguien elija
  // una opción de otro proyecto mandando su identificador a mano.
  const elegida = buscarOpcion(previa, receta);
  if (!elegida || elegida.dimension !== dimension) {
    return { error: "Esa opción no está entre las propuestas de esta dimensión." };
  }

  const etapa5 = leerEtapa5({
    ...previa,
    seleccion: { ...previa.seleccion, [dimension]: elegida.id },
    // Cambiar de opción reabre la decisión: hay que volver a aprobar.
    aprobado: false,
  });

  const { error } = await guardar(proyectoId, version, estado, etapa5);
  if (error) return { error };

  revalidatePath(`/proyectos/${proyectoId}`);
  return { error: null, mensaje: `${elegida.nombre} elegida.` };
}

export async function aprobarArquitectura(
  _previo: EstadoEtapa5,
  formData: FormData,
): Promise<EstadoEtapa5> {
  const proyectoId = String(formData.get("proyectoId") ?? "");

  if (!(await permiteEditar(proyectoId))) {
    return { error: "No tienes permisos para modificar este proyecto." };
  }

  const leido = await leerProyecto(proyectoId);
  if (!leido) return { error: "No se pudo cargar el proyecto." };
  const { estado, version } = leido;

  const etapa5 = leerEtapa5(estado.etapa5);
  if (!arquitecturaAprobable(etapa5)) {
    return { error: "Todavía hay problemas que resolver en la arquitectura." };
  }

  const { error } = await guardar(proyectoId, version, estado, { ...etapa5, aprobado: true }, 6);
  if (error) return { error };

  await registrarCambio(proyectoId, ACCIONES.arquitecturaAprobada, {});

  revalidatePath(`/proyectos/${proyectoId}`);
  return { error: null, mensaje: "Arquitectura aprobada." };
}

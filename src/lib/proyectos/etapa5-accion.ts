"use server";

import { revalidatePath } from "next/cache";
import { recomendarArquitectura, recetaValida } from "@/lib/ia/etapa5";
import { ErrorIA } from "@/lib/ia/proveedor";
import { type EstadoProyecto } from "./estado";
import { guardarSiNadieEscribio, leerProyecto } from "./guardado";
import { leerEtapa4 } from "./etapa4";
import {
  arquitecturaAprobable,
  DIMENSIONES,
  esClaveDimension,
  leerEtapa5,
  type Etapa5,
} from "./etapa5";
import { CATALOGO } from "./catalogo-arquitectura";
import { obtenerMiRol, registrarCambio } from "./consultas";
import { ACCIONES } from "./tipos";

export type EstadoEtapa5 = { error: string | null; mensaje?: string };

/** Más señales que esto no se leen, se saltan. */
const MAXIMO_SENALES = 4;

/**
 * El ajuste que devuelve el modelo se acota, no se cree.
 *
 * Nada impide que conteste 120, -5 o un decimal largo. Un número fuera de
 * rango pintado como barra de progreso se sale del recuadro, y uno con
 * catorce decimales no se puede leer.
 */
function acotar(valor: number): number {
  if (!Number.isFinite(valor)) return 0;
  return Math.max(0, Math.min(100, Math.round(valor)));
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
 * Pide a la IA una receta por dimensión, con su justificación.
 *
 * Lo que el modelo devuelve se verifica contra el catálogo: un identificador
 * inventado, o uno de otra dimensión, se descarta en vez de guardarse. La
 * selección del equipo parte igual a la recomendación, para que aprobar sin
 * cambiar nada sea un camino válido.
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

  let respuesta;
  try {
    respuesta = await recomendarArquitectura(estado);
  } catch (error) {
    const detalle = error instanceof ErrorIA ? error.message : "Error inesperado.";
    return { error: `No se pudo recomendar la arquitectura. ${detalle}` };
  }

  const recomendadas: Record<string, string | null> = {};
  const justificaciones: Record<string, string> = {};
  const ajustes: Record<string, number | null> = {};
  const senales: Record<string, string[]> = {};

  for (const dimension of DIMENSIONES) {
    const eleccion = respuesta[dimension.clave];
    const id = recetaValida(dimension.clave, eleccion.receta);
    recomendadas[dimension.clave] = id;

    if (!id) continue;

    justificaciones[dimension.clave] = eleccion.justificacion;
    ajustes[dimension.clave] = acotar(eleccion.ajuste);
    senales[dimension.clave] = eleccion.senales
      .map((senal) => senal.trim())
      .filter((senal) => senal.length > 0)
      .slice(0, MAXIMO_SENALES);
  }

  const etapa5 = leerEtapa5({
    recomendadas,
    justificaciones,
    ajustes,
    senales,
    // Partir de lo recomendado: el equipo cambia lo que no le convenza.
    seleccion: recomendadas,
    aprobado: false,
  });

  const { error } = await guardar(proyectoId, version, estado, etapa5, 5);
  if (error) return { error };

  await registrarCambio(proyectoId, ACCIONES.arquitecturaRecomendada, {
    recetas: Object.values(recomendadas).filter(Boolean).length,
  });

  revalidatePath(`/proyectos/${proyectoId}`);
  return { error: null, mensaje: "Arquitectura recomendada." };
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

  const elegida = CATALOGO.find((otra) => otra.id === receta);
  if (!elegida || elegida.dimension !== dimension) {
    return { error: "Esa receta no existe en esta dimensión." };
  }

  if (!(await permiteEditar(proyectoId))) {
    return { error: "No tienes permisos para modificar este proyecto." };
  }

  const leido = await leerProyecto(proyectoId);
  if (!leido) return { error: "No se pudo cargar el proyecto." };
  const { estado, version } = leido;

  const previa = leerEtapa5(estado.etapa5);
  const etapa5 = leerEtapa5({
    ...previa,
    seleccion: { ...previa.seleccion, [dimension]: elegida.id },
    // Cambiar una receta reabre la decisión: hay que volver a aprobar.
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
  if (!arquitecturaAprobable(etapa5, CATALOGO)) {
    return { error: "Todavía hay problemas que resolver en la arquitectura." };
  }

  const { error } = await guardar(proyectoId, version, estado, { ...etapa5, aprobado: true }, 6);
  if (error) return { error };

  await registrarCambio(proyectoId, ACCIONES.arquitecturaAprobada, {});

  revalidatePath(`/proyectos/${proyectoId}`);
  return { error: null, mensaje: "Arquitectura aprobada." };
}

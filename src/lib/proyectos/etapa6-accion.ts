"use server";

import { revalidatePath } from "next/cache";
import { filasADiccionario, proponerPruebas } from "@/lib/ia/etapa6";
import { ErrorIA } from "@/lib/ia/proveedor";
import { obtenerMiRol, registrarCambio } from "./consultas";
import { type EstadoProyecto } from "./estado";
import { leerEtapa2 } from "./etapa2";
import { leerEtapa3 } from "./etapa3";
import { leerEtapa5 } from "./etapa5";
import { leerEtapa6, pruebasAprobables, type Etapa6 } from "./etapa6";
import { guardarSiNadieEscribio, leerProyecto } from "./guardado";
import { ACCIONES } from "./tipos";

export type EstadoEtapa6 = { error: string | null; mensaje?: string };

async function permiteEditar(proyectoId: string): Promise<boolean> {
  const rol = await obtenerMiRol(proyectoId);
  return rol === "propietario" || rol === "editor";
}

async function guardar(
  proyectoId: string,
  version: string | null,
  estado: EstadoProyecto,
  etapa6: Etapa6,
  etapa?: number,
) {
  const cambios: Record<string, unknown> = { estado: { ...estado, etapa6 } };
  if (etapa) cambios.etapa_actual = etapa;
  return guardarSiNadieEscribio(proyectoId, version, cambios);
}

/**
 * Pide a la IA el plan de pruebas y los datos de prueba.
 *
 * Lo que vuelve se guarda tal cual y se revisa en pantalla contra las etapas
 * anteriores, igual que en las demás: lo que no calza con el modelo o con la
 * API aparece como problema y bloquea la aprobación, en vez de descartarse
 * en silencio. Un caso mal apuntado dice algo del plan; borrarlo lo
 * escondería.
 */
export async function proponerPruebasAccion(
  _previo: EstadoEtapa6,
  formData: FormData,
): Promise<EstadoEtapa6> {
  const proyectoId = String(formData.get("proyectoId") ?? "");

  if (!(await permiteEditar(proyectoId))) {
    return { error: "No tienes permisos para modificar este proyecto." };
  }

  const leido = await leerProyecto(proyectoId);
  if (!leido) return { error: "No se pudo cargar el proyecto." };
  const { estado, version } = leido;

  if (!leerEtapa5(estado.etapa5).aprobado) {
    return { error: "Primero hay que aprobar la arquitectura." };
  }

  let respuesta;
  try {
    respuesta = await proponerPruebas(estado);
  } catch (error) {
    const detalle = error instanceof ErrorIA ? error.message : "Error inesperado.";
    return { error: `No se pudo proponer el plan de pruebas. ${detalle}` };
  }

  const etapa6 = leerEtapa6({
    marco: respuesta.marco,
    comando: respuesta.comando,
    ubicacion: respuesta.ubicacion,
    opciones: respuesta.opciones.filter((opcion) => opcion.nombre.trim().length > 0),
    casos: respuesta.casos.filter((caso) => caso.titulo.trim().length > 0),
    // El modelo devuelve las filas como pares para que la forma sea cerrada;
    // aquí vuelven a ser el diccionario que el proyecto guarda.
    datos: respuesta.datos
      .filter((conjunto) => conjunto.entidad.trim().length > 0)
      .map((conjunto) => ({
        ...conjunto,
        filas: filasADiccionario(conjunto.filas),
      })),
    aprobado: false,
  });

  const { error } = await guardar(proyectoId, version, estado, etapa6, 6);
  if (error) return { error };

  await registrarCambio(proyectoId, ACCIONES.pruebasPropuestas, {
    casos: etapa6.casos.length,
    conjuntos: etapa6.datos.length,
  });

  // Con "layout": el contador de «N de 6 etapas listas» y el riel viven en
  // el marco, no en la página. Sin esto, aprobar una etapa no movía el
  // contador hasta cambiar de pantalla.
  revalidatePath(`/proyectos/${proyectoId}`, "layout");
  return { error: null, mensaje: "Plan de pruebas propuesto." };
}

/** Cambia el marco elegido por otra de las opciones propuestas. */
export async function elegirMarco(
  _previo: EstadoEtapa6,
  formData: FormData,
): Promise<EstadoEtapa6> {
  const proyectoId = String(formData.get("proyectoId") ?? "");
  const marco = String(formData.get("marco") ?? "").trim();

  if (!(await permiteEditar(proyectoId))) {
    return { error: "No tienes permisos para modificar este proyecto." };
  }

  const leido = await leerProyecto(proyectoId);
  if (!leido) return { error: "No se pudo cargar el proyecto." };
  const { estado, version } = leido;

  const previa = leerEtapa6(estado.etapa6);
  const existe = previa.opciones.some((opcion) => opcion.nombre === marco);
  if (!existe) return { error: "Esa opción no es una de las propuestas." };

  const etapa6 = leerEtapa6({
    ...previa,
    marco,
    // Cambiar de marco cambia el comando, así que la decisión se reabre.
    aprobado: false,
  });

  const { error } = await guardar(proyectoId, version, estado, etapa6);
  if (error) return { error };

  revalidatePath(`/proyectos/${proyectoId}`, "layout");
  return { error: null, mensaje: `${marco} elegido. Revisa el comando.` };
}

/** Corrige a mano el comando y dónde viven los archivos. */
export async function guardarComando(
  _previo: EstadoEtapa6,
  formData: FormData,
): Promise<EstadoEtapa6> {
  const proyectoId = String(formData.get("proyectoId") ?? "");
  const comando = String(formData.get("comando") ?? "").trim();
  const ubicacion = String(formData.get("ubicacion") ?? "").trim();

  if (!(await permiteEditar(proyectoId))) {
    return { error: "No tienes permisos para modificar este proyecto." };
  }

  const leido = await leerProyecto(proyectoId);
  if (!leido) return { error: "No se pudo cargar el proyecto." };
  const { estado, version } = leido;

  const previa = leerEtapa6(estado.etapa6);
  const etapa6 = leerEtapa6({ ...previa, comando, ubicacion, aprobado: false });

  const { error } = await guardar(proyectoId, version, estado, etapa6);
  if (error) return { error };

  revalidatePath(`/proyectos/${proyectoId}`, "layout");
  return { error: null, mensaje: "Guardado." };
}

export async function aprobarPruebas(
  _previo: EstadoEtapa6,
  formData: FormData,
): Promise<EstadoEtapa6> {
  const proyectoId = String(formData.get("proyectoId") ?? "");

  if (!(await permiteEditar(proyectoId))) {
    return { error: "No tienes permisos para modificar este proyecto." };
  }

  const leido = await leerProyecto(proyectoId);
  if (!leido) return { error: "No se pudo cargar el proyecto." };
  const { estado, version } = leido;

  const etapa6 = leerEtapa6(estado.etapa6);
  const etapa2 = leerEtapa2(estado.etapa2);
  const etapa3 = leerEtapa3(estado.etapa3);

  if (!pruebasAprobables(etapa6, etapa2, etapa3)) {
    return { error: "Todavía hay problemas que resolver en el plan de pruebas." };
  }

  const { error } = await guardar(proyectoId, version, estado, { ...etapa6, aprobado: true });
  if (error) return { error };

  await registrarCambio(proyectoId, ACCIONES.pruebasAprobadas, {});

  revalidatePath(`/proyectos/${proyectoId}`, "layout");
  return { error: null, mensaje: "Plan de pruebas aprobado." };
}

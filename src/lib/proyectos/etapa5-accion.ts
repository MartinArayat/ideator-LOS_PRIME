"use server";

import { revalidatePath } from "next/cache";
import { proponerArquitecturaDe } from "@/lib/ia/arquitecto";
import { ErrorIA } from "@/lib/ia/proveedor";
import { type EstadoProyecto } from "./estado";
import { guardarSiNadieEscribio, leerProyecto } from "./guardado";
import { leerEtapa4 } from "./etapa4";
import {
  arquitecturaAprobable,
  buscarOpcion,
  DIMENSIONES,
  dimensionesListas,
  dimensionPendiente,
  esClaveDimension,
  leerEtapa5,
  recetaElegida,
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
  const ordenadas = [...opciones].sort(
    (una, otra) => (otra.ajuste ?? -1) - (una.ajuste ?? -1),
  );

  const mejor = (ordenadas.find((opcion) => opcion.recomendada) ?? ordenadas[0])?.id;

  return opciones.map((opcion) => ({ ...opcion, recomendada: opcion.id === mejor }));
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
 * Pide al arquitecto las opciones de UNA dimensión.
 *
 * De a una y no las cuatro juntas. Pedirlas todas obligaba al agente a dar
 * catorce vueltas entre leer etapas y registrar opciones, y eso pasaba de los
 * sesenta segundos que dura una función en el despliegue: la página se caía,
 * no se guardaba nada, y la llamada se había pagado igual.
 *
 * Así cada corrida cabe de sobra, lo propuesto se guarda apenas termina, y si
 * una dimensión falla las anteriores quedan hechas.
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

  const previa = leerEtapa5(estado.etapa5);
  const dimension = dimensionPendiente(previa);

  if (!dimension) {
    return { error: "Las cuatro dimensiones ya tienen opciones propuestas." };
  }

  // Si la base ya se decidió, las demás dimensiones tienen que trabajar con
  // ella. Decírselo evita proponer algo que después la compatibilidad bloquea.
  const base = recetaElegida(previa, "datos");

  let propuesta;
  try {
    propuesta = await proponerArquitecturaDe(estado, dimension, base?.nombre ?? null);
  } catch (error) {
    const detalle = error instanceof ErrorIA ? error.message : "Error inesperado.";
    return { error: `No se pudo proponer la arquitectura. ${detalle}` };
  }

  const nuevas = ordenarRecomendadas(propuesta.opciones);
  const elegida = nuevas.find((opcion) => opcion.recomendada);

  const etapa5 = leerEtapa5({
    ...previa,
    opciones: [...previa.opciones, ...nuevas],
    recomendadas: { ...previa.recomendadas, [dimension]: elegida?.id ?? null },
    justificaciones: {
      ...previa.justificaciones,
      [dimension]: elegida?.porQueEstaYNoOtra ?? "",
    },
    // Partir de lo recomendado: el equipo cambia lo que no le convenza.
    seleccion: { ...previa.seleccion, [dimension]: elegida?.id ?? null },
    aprobado: false,
  });

  const { error } = await guardar(proyectoId, version, estado, etapa5, 5);
  if (error) return { error };

  await registrarCambio(proyectoId, ACCIONES.arquitecturaRecomendada, {
    recetas: nuevas.length,
    dimension,
  });

  const listas = dimensionesListas(etapa5);
  const titulo = DIMENSIONES.find((una) => una.clave === dimension)?.titulo ?? dimension;

  revalidatePath(`/proyectos/${proyectoId}`, "layout");
  return {
    error: null,
    mensaje:
      listas < DIMENSIONES.length
        ? `${titulo}: ${nuevas.length} opciones. Faltan ${DIMENSIONES.length - listas} dimensiones.`
        : `${titulo}: ${nuevas.length} opciones. Ya están las cuatro.`,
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

  revalidatePath(`/proyectos/${proyectoId}`, "layout");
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

  revalidatePath(`/proyectos/${proyectoId}`, "layout");
  return { error: null, mensaje: "Arquitectura aprobada." };
}

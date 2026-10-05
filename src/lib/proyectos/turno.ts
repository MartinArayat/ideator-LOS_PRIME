import type { Mensaje, PreguntaBloqueante } from "./estado";
import { etapa1Terminada, seccionesFaltantes } from "./cobertura";
import type { Etapa1 } from "./estado";

const MAXIMO_BLOQUEANTES = 3;

/**
 * Limpia los bloqueantes que devuelve el modelo: descarta los incompletos,
 * elimina duplicados y deja como máximo tres abiertos, priorizando los
 * pendientes sobre los ya resueltos.
 */
export function normalizarBloqueantes(
  bloqueantes: PreguntaBloqueante[],
): PreguntaBloqueante[] {
  const validos = bloqueantes.filter(
    (pregunta) =>
      pregunta.pregunta.trim().length > 0 && pregunta.porQueBloquea.trim().length > 0,
  );

  const sinDuplicados = new Map<string, PreguntaBloqueante>();
  for (const pregunta of validos) {
    const clave = pregunta.pregunta.trim().toLowerCase();
    const previa = sinDuplicados.get(clave);
    // Si la misma pregunta aparece dos veces, gana la versión resuelta.
    if (!previa || (!previa.resuelta && pregunta.resuelta)) {
      sinDuplicados.set(clave, pregunta);
    }
  }

  const todos = [...sinDuplicados.values()];
  const pendientes = todos.filter((pregunta) => !pregunta.resuelta);
  const resueltos = todos.filter((pregunta) => pregunta.resuelta);

  return [...resueltos, ...pendientes.slice(0, MAXIMO_BLOQUEANTES)];
}

/**
 * Texto que mostrará el asistente.
 *
 * Si el modelo no entrega pregunta pero la etapa no está terminada, no se deja
 * una burbuja vacía: se pide explícitamente lo que falta.
 */
export function mensajeDelAsistente(
  preguntaSiguiente: string | null,
  etapa1: Etapa1,
  bloqueantes: PreguntaBloqueante[],
): string {
  const pregunta = preguntaSiguiente?.trim() ?? "";
  if (pregunta.length > 0) return pregunta;

  if (etapa1Terminada(etapa1, bloqueantes)) {
    return "La etapa 1 está completa. Ya podemos pasar al modelo de datos.";
  }

  const faltantes = seccionesFaltantes(etapa1);
  const pendientes = bloqueantes.filter((pregunta) => !pregunta.resuelta);

  if (pendientes.length > 0) {
    return `Antes de seguir necesito que resolvamos esto: ${pendientes[0].pregunta}`;
  }

  const nombres = faltantes.map((seccion) => seccion.titulo.toLowerCase());
  return `Sigamos. Todavía nos falta definir: ${nombres.join(", ")}. ¿Partimos por ${nombres[0]}?`;
}

/** Agrega el turno a la conversación guardada. */
export function agregarTurno(
  conversacion: Mensaje[],
  mensajeUsuario: string,
  mensajeAsistente: string,
  fecha: string,
): Mensaje[] {
  return [
    ...conversacion,
    { rol: "usuario", contenido: mensajeUsuario, fecha },
    { rol: "asistente", contenido: mensajeAsistente, fecha },
  ];
}

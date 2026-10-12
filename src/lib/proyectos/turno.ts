import type { Mensaje, PreguntaBloqueante } from "./estado";
import {
  CAMPOS_POR_SECCION,
  etapa1Terminada,
  revisarCobertura,
  seccionesFaltantes,
  SECCIONES_ETAPA1,
  type ClaveSeccion,
} from "./cobertura";
import type { Etapa1 } from "./estado";

const MAXIMO_BLOQUEANTES = 3;

/**
 * Cuántas secciones nuevas puede cubrir un solo turno.
 *
 * Una persona no define el problema, los usuarios, los resultados y los casos
 * borde en una sola frase. Cuando el modelo rellena de más, lo que escribe es
 * inventado, y el enunciado prohíbe asumir información para avanzar.
 */
const MAXIMO_SECCIONES_POR_TURNO = 2;

/**
 * Pregunta propia de la aplicación para cada sección.
 *
 * Los modelos pequeños a veces devuelven el estado sin la siguiente pregunta.
 * En vez de mostrar un mensaje genérico, la entrevista continúa con una
 * pregunta escrita por nosotros, que además marca el estándar de cómo preguntar.
 */
export const PREGUNTA_POR_SECCION: Record<ClaveSeccion, string> = {
  problema:
    "Cuéntame con calma: ¿qué problema concreto quieres resolver y en qué situación ocurre hoy?",
  usuarios:
    "¿Quiénes van a usar la aplicación? Si hay varios tipos de usuario, cuéntame en qué se diferencian.",
  resultados:
    "¿Cómo sabrías que el producto cumplió su propósito? Piensa en algo que se pueda medir.",
  mvp: "Para la primera versión utilizable, ¿qué es lo mínimo que debe hacer? ¿Y qué dejarías fuera a propósito?",
  recorrido:
    "¿Cuál es el camino principal del usuario, desde que entra hasta que consigue lo que busca?",
  requisitos:
    "¿Qué reglas del negocio hay que respetar? Por ejemplo, plazos, límites o condiciones para hacer algo.",
  restricciones:
    "¿Hay restricciones técnicas, o servicios externos con los que la aplicación deba integrarse?",
  casosBorde:
    "¿Qué debería pasar cuando algo sale mal? Por ejemplo, datos inválidos, permisos insuficientes o un servicio que no responde.",
};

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

  // El modelo no preguntó: la aplicación continúa la entrevista por su cuenta,
  // por la primera sección pendiente según el orden de la conversación.
  return PREGUNTA_POR_SECCION[faltantes[0].clave];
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

/**
 * Descarta las secciones que el modelo completó de más en un turno.
 *
 * Se conservan las primeras según el orden de la entrevista y el resto vuelve a
 * su valor anterior, de modo que esa información tenga que preguntarse de verdad.
 */
export function limitarSeccionesNuevas(previa: Etapa1, propuesta: Etapa1): Etapa1 {
  const cubiertaAntes = new Set(
    revisarCobertura(previa)
      .filter((seccion) => seccion.cubierta)
      .map((seccion) => seccion.clave),
  );

  const nuevas = revisarCobertura(propuesta)
    .filter((seccion) => seccion.cubierta && !cubiertaAntes.has(seccion.clave))
    .map((seccion) => seccion.clave);

  if (nuevas.length <= MAXIMO_SECCIONES_POR_TURNO) return propuesta;

  const orden = SECCIONES_ETAPA1.map((seccion) => seccion.clave);
  const aceptadas = new Set(
    orden.filter((clave) => nuevas.includes(clave)).slice(0, MAXIMO_SECCIONES_POR_TURNO),
  );

  const resultado: Etapa1 = { ...propuesta };
  for (const clave of nuevas) {
    if (aceptadas.has(clave)) continue;
    for (const campo of CAMPOS_POR_SECCION[clave]) {
      // El campo vuelve a como estaba antes de este turno.
      (resultado[campo] as Etapa1[typeof campo]) = previa[campo];
    }
  }

  return resultado;
}

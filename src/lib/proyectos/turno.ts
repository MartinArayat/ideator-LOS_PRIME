import { esNoRespuesta } from "./captura";
import { siguienteSituacion, SITUACIONES_BORDE } from "./casos-borde";
import type { Mensaje, PreguntaBloqueante } from "./estado";
import { normalizar } from "./texto";
import {
  esClaveSeccion,
  etapa1Terminada,
  seccionesFaltantes,
  type ClaveSeccion,
} from "./cobertura";
import type { Etapa1 } from "./estado";

const MAXIMO_BLOQUEANTES = 3;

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
  // Los casos borde no se preguntan de una sola vez: se pregunta por la
  // situación que todavía no está cubierta. Esta es la primera de las seis.
  casosBorde: SITUACIONES_BORDE[0].pregunta,
};

/** La pregunta de la sección; en casos borde, la de la situación pendiente. */
function preguntaDeSeccion(clave: ClaveSeccion, etapa1: Etapa1): string {
  if (clave === "casosBorde") return siguienteSituacion(etapa1.casosBorde).pregunta;
  return PREGUNTA_POR_SECCION[clave];
}

/**
 * Preguntas que piden elegir una tecnología, no una regla del negocio.
 *
 * "¿Qué mecanismo técnico debe usarse para obtener la zona?" no la puede
 * responder un funcionario municipal: es una decisión de la etapa 5, y
 * preguntarla acá bloquea la entrevista con algo que el cliente no sabe.
 */
const DECISIONES_TECNICAS = [
  "mecanismo tecnico",
  "que tecnologia",
  "cual tecnologia",
  "que framework",
  "que libreria",
  "que base de datos",
  "que api",
  "que servicio de",
  "que proveedor de",
  "que protocolo",
];

/** La pregunta le pide al cliente escoger una solución técnica. */
export function esDecisionTecnica(pregunta: string): boolean {
  const texto = normalizar(pregunta);
  return DECISIONES_TECNICAS.some((termino) => texto.includes(termino));
}

/**
 * Limpia los bloqueantes que devuelve el modelo: descarta los incompletos,
 * las decisiones técnicas, elimina duplicados y deja como máximo tres
 * abiertos, priorizando los pendientes sobre los ya resueltos.
 */
export function normalizarBloqueantes(
  bloqueantes: PreguntaBloqueante[],
): PreguntaBloqueante[] {
  // Un bloqueante tiene que ser una pregunta de verdad: los modelos pequeños
  // devuelven afirmaciones o repiten el problema, y eso no se puede responder.
  const validos = bloqueantes.filter((pregunta) => {
    const texto = pregunta.pregunta.trim();
    return (
      texto.includes("?") &&
      texto.length >= 15 &&
      pregunta.porQueBloquea.trim().length > 0 &&
      !esDecisionTecnica(texto)
    );
  });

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
 * Qué responde el asistente y, si corresponde, qué bloqueante quedó preguntado.
 *
 * Saber cuál se preguntó permite dar por respondido ese bloqueante con el
 * siguiente mensaje del usuario, en vez de depender de que el modelo lo marque
 * como resuelto, cosa que los modelos pequeños olvidan y deja la conversación
 * repitiendo la misma pregunta.
 */
export function siguienteMensaje(
  preguntaSiguiente: string | null,
  etapa1: Etapa1,
  bloqueantes: PreguntaBloqueante[],
  seccionDeclarada: string | null = null,
): {
  mensaje: string;
  bloqueantePreguntado: string | null;
  seccionPreguntada: ClaveSeccion | null;
} {
  const pendientes = bloqueantes.filter((pregunta) => !pregunta.resuelta);

  if (pendientes.length > 0) {
    return {
      mensaje: `Antes de seguir necesito que resolvamos esto: ${pendientes[0].pregunta}`,
      bloqueantePreguntado: pendientes[0].id,
      seccionPreguntada: null,
    };
  }

  // La etapa terminada manda sobre la pregunta del modelo: en la corrida
  // municipal la entrevista siguió preguntando por disponibilidad después de
  // haber llegado al 100%.
  if (etapa1Terminada(etapa1, bloqueantes)) {
    return {
      mensaje: "La etapa 1 está completa. Ya podemos pasar al modelo de datos.",
      bloqueantePreguntado: null,
      seccionPreguntada: null,
    };
  }

  const pregunta = preguntaSiguiente?.trim() ?? "";
  // El modelo declara a qué sección apunta su pregunta. Con eso la aplicación
  // guarda la respuesta por su cuenta en el mismo turno, en vez de esperar a
  // que el modelo la incorpore, cosa que hacía un turno tarde.
  if (pregunta.length > 0) {
    return {
      mensaje: pregunta,
      bloqueantePreguntado: null,
      seccionPreguntada: esClaveSeccion(seccionDeclarada) ? seccionDeclarada : null,
    };
  }

  const faltantes = seccionesFaltantes(etapa1);
  return {
    mensaje: preguntaDeSeccion(faltantes[0].clave, etapa1),
    bloqueantePreguntado: null,
    seccionPreguntada: faltantes[0].clave,
  };
}

/**
 * Da por respondido el bloqueante que se preguntó en el turno anterior.
 *
 * Un "no sé, después lo vemos" no lo cierra: el bloqueante desaparecía del
 * banner sin que nadie hubiera decidido, y el documento final afirmaba que
 * estaba resuelto. Para cerrarlo sin responderlo está el botón "No aplica".
 */
export function resolverPreguntado(
  bloqueantes: PreguntaBloqueante[],
  id: string | null,
  respuesta: string,
): PreguntaBloqueante[] {
  if (!id || esNoRespuesta(respuesta)) return bloqueantes;
  return bloqueantes.map((pregunta) =>
    pregunta.id === id ? { ...pregunta, respuesta, resuelta: true } : pregunta,
  );
}

/**
 * Combina los bloqueantes que devuelve el modelo con los que ya teníamos.
 * Un bloqueante resuelto no vuelve a abrirse porque el modelo lo repita.
 */
export function fusionarBloqueantes(
  previos: PreguntaBloqueante[],
  nuevos: PreguntaBloqueante[],
): PreguntaBloqueante[] {
  const resueltos = new Map(
    previos
      .filter((pregunta) => pregunta.resuelta)
      .map((pregunta) => [pregunta.pregunta.trim().toLowerCase(), pregunta]),
  );

  const combinados = nuevos.map((pregunta) => {
    const previo = resueltos.get(pregunta.pregunta.trim().toLowerCase());
    return previo ?? pregunta;
  });

  // Los resueltos que el modelo dejó de mencionar se conservan como registro.
  const vistos = new Set(combinados.map((p) => p.pregunta.trim().toLowerCase()));
  const olvidados = [...resueltos.values()].filter(
    (pregunta) => !vistos.has(pregunta.pregunta.trim().toLowerCase()),
  );

  return [...olvidados, ...combinados];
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

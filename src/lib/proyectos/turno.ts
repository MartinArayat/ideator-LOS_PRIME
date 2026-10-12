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
  // Un bloqueante tiene que ser una pregunta de verdad: los modelos pequeños
  // devuelven afirmaciones o repiten el problema, y eso no se puede responder.
  const validos = bloqueantes.filter((pregunta) => {
    const texto = pregunta.pregunta.trim();
    return (
      texto.includes("?") &&
      texto.length >= 15 &&
      pregunta.porQueBloquea.trim().length > 0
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

  const pregunta = preguntaSiguiente?.trim() ?? "";
  // Cuando pregunta el modelo no se sabe a qué sección apunta, así que la
  // captura automática queda desactivada en ese turno.
  if (pregunta.length > 0) {
    return { mensaje: pregunta, bloqueantePreguntado: null, seccionPreguntada: null };
  }

  if (etapa1Terminada(etapa1, bloqueantes)) {
    return {
      mensaje: "La etapa 1 está completa. Ya podemos pasar al modelo de datos.",
      bloqueantePreguntado: null,
      seccionPreguntada: null,
    };
  }

  const faltantes = seccionesFaltantes(etapa1);
  return {
    mensaje: PREGUNTA_POR_SECCION[faltantes[0].clave],
    bloqueantePreguntado: null,
    seccionPreguntada: faltantes[0].clave,
  };
}

/** Da por respondido el bloqueante que se preguntó en el turno anterior. */
export function resolverPreguntado(
  bloqueantes: PreguntaBloqueante[],
  id: string | null,
  respuesta: string,
): PreguntaBloqueante[] {
  if (!id) return bloqueantes;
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

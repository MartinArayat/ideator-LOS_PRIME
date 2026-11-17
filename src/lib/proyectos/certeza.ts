import { esNoRespuesta } from "./captura";
import type { EstadoProyecto, PreguntaBloqueante } from "./estado";

/**
 * Nivel de certeza de cada afirmación del documento.
 *
 * Es la distinción más importante que puede ofrecer casAIdea: separar lo que el
 * equipo afirmó de lo que la herramienta propuso. Sin esto, la IA que reciba el
 * documento trata una suposición como si fuera un requisito.
 */
export type Certeza = "confirmado" | "propuesto" | "pendiente";

export const ETIQUETA_CERTEZA: Record<Certeza, string> = {
  confirmado: "Confirmado",
  propuesto: "Propuesto",
  pendiente: "Pendiente",
};

export function marcar(certeza: Certeza): string {
  return `*${ETIQUETA_CERTEZA[certeza]}*`;
}

/** Marca que deja `descartarBloqueante` en la respuesta. */
export const MOTIVO_DESCARTE = "Descartado por el equipo: no afecta el diseño.";

/** Respuestas que no deciden nada, aunque cierren la pregunta. */
const SIN_CONTENIDO = new Set([
  "si", "sí", "no", "ok", "listo", "ya", "bueno", "dale", "claro", "correcto",
]);

function esRespuestaUtil(respuesta: string | null): boolean {
  if (!respuesta) return false;
  const limpia = respuesta.trim().toLowerCase().replace(/[.!¡?¿]/g, "");
  if (limpia.length === 0) return false;
  // "No sé, después lo vemos" cierra la pregunta sin decidirla: para quien
  // tenga que implementar, esa decisión sigue abierta.
  if (esNoRespuesta(respuesta)) return false;
  return !SIN_CONTENIDO.has(limpia);
}

export type SituacionDecision = "sin responder" | "respondida" | "descartada";

export type Decision = {
  pregunta: string;
  porQueImporta: string;
  situacion: SituacionDecision;
  respuesta: string | null;
};

/**
 * Clasifica cada decisión bloqueante.
 *
 * Una pregunta cerrada con un "sí" suelto no quedó decidida: sigue abierta para
 * quien tenga que implementar. Distinguirlo evita que el documento afirme que
 * algo se resolvió cuando no hay una respuesta utilizable.
 */
export function clasificarDecision(bloqueante: PreguntaBloqueante): Decision {
  const base = {
    pregunta: bloqueante.pregunta,
    porQueImporta: bloqueante.porQueBloquea,
    respuesta: bloqueante.respuesta,
  };

  if (!bloqueante.resuelta) {
    return { ...base, situacion: "sin responder" };
  }

  if (bloqueante.respuesta === MOTIVO_DESCARTE) {
    return { ...base, situacion: "descartada", respuesta: null };
  }

  return {
    ...base,
    situacion: esRespuestaUtil(bloqueante.respuesta) ? "respondida" : "sin responder",
  };
}

export function decisiones(estado: EstadoProyecto): Decision[] {
  return estado.bloqueantes.map(clasificarDecision);
}

/** Decisiones que la IA externa tendría que inventar si nadie las resuelve. */
export function decisionesAbiertas(estado: EstadoProyecto): Decision[] {
  return decisiones(estado).filter((decision) => decision.situacion === "sin responder");
}

import type { EstadoProyecto } from "./estado";

/**
 * Nivel de certeza de cada afirmación del documento.
 *
 * Es la distinción más importante que puede ofrecer Ideator: separar lo que el
 * equipo afirmó de lo que la herramienta propuso. Sin esto, la IA que reciba el
 * documento trata una suposición como si fuera un requisito.
 */
export type Certeza = "confirmado" | "propuesto" | "pendiente";

export const ETIQUETA_CERTEZA: Record<Certeza, string> = {
  confirmado: "Confirmado",
  propuesto: "Propuesto",
  pendiente: "Pendiente",
};

export const EXPLICACION_CERTEZA: Record<Certeza, string> = {
  confirmado: "el equipo lo definió explícitamente durante la entrevista",
  propuesto: "lo propuso Ideator a partir de lo anterior y el equipo lo aprobó",
  pendiente: "falta una decisión del equipo",
};

export function marcar(certeza: Certeza): string {
  return `*${ETIQUETA_CERTEZA[certeza]}*`;
}

/**
 * Decisiones que quedaron sin resolver.
 * Las descartadas también se informan: alguien las consideró relevantes.
 */
export function decisionesPendientes(estado: EstadoProyecto): {
  pregunta: string;
  porQueImporta: string;
  estado: "sin resolver" | "descartada";
}[] {
  return estado.bloqueantes.map((bloqueante) => ({
    pregunta: bloqueante.pregunta,
    porQueImporta: bloqueante.porQueBloquea,
    estado: bloqueante.resuelta ? "descartada" : "sin resolver",
  }));
}

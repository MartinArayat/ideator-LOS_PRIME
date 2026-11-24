import { z } from "zod";
import { esquemaEtapa2 } from "./etapa2";
import { esquemaEtapa3 } from "./etapa3";
import { esquemaEtapa4 } from "./etapa4";
import { esquemaEtapa5 } from "./etapa5";
import { esquemaEtapa6 } from "./etapa6";
import { esquemaRevisionProfunda } from "./revision-profunda";

/**
 * Estado estructurado de un proyecto de casAIdea.
 *
 * Cada etapa escribe su parte y las siguientes la reciben como contexto. Por eso
 * el avance se guarda como datos validados y no como una conversación suelta:
 * es lo que permite mantener la consistencia entre etapas y, al final, generar
 * los documentos a partir de este objeto.
 */

export const esquemaPreguntaBloqueante = z.object({
  id: z.string().min(1),
  pregunta: z.string().min(1),
  porQueBloquea: z.string().min(1),
  respuesta: z.string().nullable().default(null),
  resuelta: z.boolean().default(false),
});

export const esquemaTipoUsuario = z.object({
  nombre: z.string().min(1),
  caracteristicas: z.string().min(1),
  queEspera: z.string().min(1),
});

export const esquemaEtapa1 = z.object({
  problema: z.string().default(""),
  contexto: z.string().default(""),
  situacionAMejorar: z.string().default(""),
  tiposDeUsuario: z.array(esquemaTipoUsuario).default([]),
  resultadosEsperados: z.array(z.string()).default([]),
  dentroDelMvp: z.array(z.string()).default([]),
  fueraDelMvp: z.array(z.string()).default([]),
  recorridoPrincipal: z.array(z.string()).default([]),
  requisitosFuncionales: z.array(z.string()).default([]),
  reglasDeNegocio: z.array(z.string()).default([]),
  restriccionesTecnicas: z.array(z.string()).default([]),
  integracionesExternas: z.array(z.string()).default([]),
  casosBorde: z.array(z.string()).default([]),
  completa: z.boolean().default(false),
});

export const esquemaMensaje = z.object({
  rol: z.enum(["usuario", "asistente"]),
  contenido: z.string(),
  fecha: z.string(),
});

export const esquemaEstadoProyecto = z.object({
  version: z.literal(1).default(1),
  etapa1: esquemaEtapa1.prefault({}),
  etapa2: esquemaEtapa2.prefault({}),
  etapa3: esquemaEtapa3.prefault({}),
  etapa4: esquemaEtapa4.prefault({}),
  etapa5: esquemaEtapa5.prefault({}),
  etapa6: esquemaEtapa6.prefault({}),
  /** Lo que encontró el revisor leyendo la especificación entera. */
  revisionProfunda: esquemaRevisionProfunda.prefault({}),
  bloqueantes: z.array(esquemaPreguntaBloqueante).default([]),
  documentos: z
    .object({
      producto: z.string().default(""),
      arquitectura: z.string().default(""),
      generadoEn: z.string().nullable().default(null),
    })
    .prefault({}),
  /** Id del bloqueante que la aplicación preguntó en el último turno. */
  bloqueantePreguntado: z.string().nullable().default(null),
  /** Sección por la que la aplicación preguntó en el último turno. */
  seccionPreguntada: z.string().nullable().default(null),
  conversacion: z.array(esquemaMensaje).default([]),
});

export type PreguntaBloqueante = z.infer<typeof esquemaPreguntaBloqueante>;
export type Etapa1 = z.infer<typeof esquemaEtapa1>;
export type Mensaje = z.infer<typeof esquemaMensaje>;
export type EstadoProyecto = z.infer<typeof esquemaEstadoProyecto>;

/** Estado inicial de un proyecto recién creado. */
export function estadoInicial(): EstadoProyecto {
  return esquemaEstadoProyecto.parse({});
}

/**
 * Lee el estado guardado en la base de datos.
 * Si el JSON está incompleto o corrupto, devuelve el estado inicial en vez de
 * romper la página: un proyecto siempre debe poder abrirse.
 */
export function leerEstado(valor: unknown): EstadoProyecto {
  const resultado = esquemaEstadoProyecto.safeParse(valor ?? {});
  return resultado.success ? resultado.data : estadoInicial();
}

/** Bloqueantes sin responder. Mientras existan, la etapa no puede cerrarse. */
export function bloqueantesPendientes(estado: EstadoProyecto): PreguntaBloqueante[] {
  return estado.bloqueantes.filter((pregunta) => !pregunta.resuelta);
}

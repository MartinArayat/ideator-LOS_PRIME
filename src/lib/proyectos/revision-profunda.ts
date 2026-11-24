import { z } from "zod";

/**
 * Hallazgos de la revisión profunda.
 *
 * La revisión que ya existía compara nombres y cruza referencias: encuentra
 * lo que es comprobable. Esta busca lo otro, las contradicciones de sentido,
 * que ningún código detecta: que la definición diga que alguien trabaja sin
 * señal y la arquitectura haya elegido algo que necesita conexión.
 *
 * Por eso ninguno de estos hallazgos bloquea. Salen de un juicio, no de una
 * comprobación, y un juicio se discute. La regla del proyecto no cambia: se
 * bloquea lo verificable y se avisa de lo sospechoso.
 */

export const GRAVEDADES = ["alta", "media", "baja"] as const;
export type Gravedad = (typeof GRAVEDADES)[number];

export const esquemaHallazgo = z.object({
  /** Las etapas que se contradicen entre sí. Al menos una. */
  etapas: z.array(z.number().int().min(1).max(6)).default([]),
  /** Qué se contradice, dicho de forma que se entienda sin abrir las etapas. */
  texto: z.string().min(1),
  /** Qué habría que mirar o decidir. */
  sugerencia: z.string().default(""),
  gravedad: z.enum(GRAVEDADES).default("media"),
});

export const esquemaRevisionProfunda = z.object({
  hallazgos: z.array(esquemaHallazgo).default([]),
  /** Cuándo se hizo. Sirve para saber si quedó vieja respecto del proyecto. */
  generadoEn: z.string().nullable().default(null),
  /** Qué modelo la hizo, porque la calidad depende de eso. */
  modelo: z.string().default(""),
});

export type Hallazgo = z.infer<typeof esquemaHallazgo>;
export type RevisionProfunda = z.infer<typeof esquemaRevisionProfunda>;

export function revisionProfundaVacia(): RevisionProfunda {
  return esquemaRevisionProfunda.parse({});
}

/** Primero lo más grave: es lo que conviene mirar si solo se mira una cosa. */
export function ordenarHallazgos(hallazgos: Hallazgo[]): Hallazgo[] {
  const peso: Record<Gravedad, number> = { alta: 0, media: 1, baja: 2 };
  return [...hallazgos].sort((uno, otro) => peso[uno.gravedad] - peso[otro.gravedad]);
}

/** «Etapas 1 y 5», para decir dónde está el choque sin hacer leer números sueltos. */
export function nombrarEtapas(etapas: number[]): string {
  const unicas = [...new Set(etapas)].sort((a, b) => a - b);
  if (unicas.length === 0) return "Sin etapa indicada";
  if (unicas.length === 1) return `Etapa ${unicas[0]}`;
  return `Etapas ${unicas.slice(0, -1).join(", ")} y ${unicas[unicas.length - 1]}`;
}

import { z } from "zod";

/**
 * Etapa 2: modelo físico de base de datos.
 *
 * El enunciado pide entidades con atributos, tipos, claves primarias y foráneas,
 * restricciones y cardinalidades, y que el equipo pueda revisarlo y aprobarlo
 * antes de que las etapas siguientes lo usen como referencia.
 */

export const esquemaAtributo = z.object({
  nombre: z.string().min(1),
  tipo: z.string().min(1),
  esClavePrimaria: z.boolean().default(false),
  /** Nombre de la entidad a la que apunta, si es clave foránea. */
  referencia: z.string().nullable().default(null),
  obligatorio: z.boolean().default(false),
  unico: z.boolean().default(false),
  indice: z.boolean().default(false),
});

export const esquemaEntidad = z.object({
  nombre: z.string().min(1),
  descripcion: z.string().default(""),
  atributos: z.array(esquemaAtributo).default([]),
});

export const esquemaRelacion = z.object({
  desde: z.string().min(1),
  hacia: z.string().min(1),
  cardinalidad: z.enum(["1-1", "1-N", "N-M"]),
  descripcion: z.string().default(""),
});

export const esquemaEtapa2 = z.object({
  explicacion: z.string().default(""),
  entidades: z.array(esquemaEntidad).default([]),
  relaciones: z.array(esquemaRelacion).default([]),
  aprobado: z.boolean().default(false),
});

export type Atributo = z.infer<typeof esquemaAtributo>;
export type Entidad = z.infer<typeof esquemaEntidad>;
export type Relacion = z.infer<typeof esquemaRelacion>;
export type Etapa2 = z.infer<typeof esquemaEtapa2>;

export function etapa2Vacia(): Etapa2 {
  return esquemaEtapa2.parse({});
}

export function leerEtapa2(valor: unknown): Etapa2 {
  const resultado = esquemaEtapa2.safeParse(valor ?? {});
  return resultado.success ? resultado.data : etapa2Vacia();
}

/**
 * Revisa que el modelo sea coherente antes de aprobarlo.
 * El enunciado exige detectar inconsistencias y resolverlas, no solo mostrarlas.
 */
export function problemasDelModelo(etapa2: Etapa2): string[] {
  const problemas: string[] = [];
  const nombres = etapa2.entidades.map((entidad) => entidad.nombre);

  if (etapa2.entidades.length === 0) {
    problemas.push("El modelo no tiene ninguna entidad.");
    return problemas;
  }

  const repetidas = nombres.filter((nombre, i) => nombres.indexOf(nombre) !== i);
  for (const nombre of new Set(repetidas)) {
    problemas.push(`La entidad «${nombre}» está definida más de una vez.`);
  }

  for (const entidad of etapa2.entidades) {
    if (entidad.atributos.length === 0) {
      problemas.push(`La entidad «${entidad.nombre}» no tiene atributos.`);
      continue;
    }
    if (!entidad.atributos.some((atributo) => atributo.esClavePrimaria)) {
      problemas.push(`La entidad «${entidad.nombre}» no tiene clave primaria.`);
    }
    for (const atributo of entidad.atributos) {
      if (atributo.referencia && !nombres.includes(atributo.referencia)) {
        problemas.push(
          `«${entidad.nombre}.${atributo.nombre}» apunta a «${atributo.referencia}», que no existe.`,
        );
      }
    }
  }

  // Una clave foránea tiene que poder compararse con la clave a la que apunta.
  for (const entidad of etapa2.entidades) {
    for (const atributo of entidad.atributos) {
      if (!atributo.referencia) continue;

      const destino = etapa2.entidades.find((otra) => otra.nombre === atributo.referencia);
      const clave = destino?.atributos.find((otro) => otro.esClavePrimaria);
      if (!clave) continue;

      if (normalizarTipo(atributo.tipo) !== normalizarTipo(clave.tipo)) {
        problemas.push(
          `«${entidad.nombre}.${atributo.nombre}» es ${atributo.tipo} pero apunta a ` +
            `«${atributo.referencia}.${clave.nombre}», que es ${clave.tipo}.`,
        );
      }
    }
  }

  for (const relacion of etapa2.relaciones) {
    for (const extremo of [relacion.desde, relacion.hacia]) {
      if (!nombres.includes(extremo)) {
        problemas.push(`La relación usa «${extremo}», que no es una entidad del modelo.`);
      }
    }
  }

  problemas.push(...relacionesContradictorias(etapa2.relaciones));

  return problemas;
}

function normalizarTipo(tipo: string): string {
  return tipo.trim().toLowerCase();
}

/**
 * Dos relaciones sobre el mismo par de entidades se contradicen: no puede ser
 * que A tenga muchos B y a la vez B tenga muchos A como relaciones separadas.
 * Si la relación es de muchos a muchos, se expresa con una sola de tipo N-M.
 */
function relacionesContradictorias(relaciones: Relacion[]): string[] {
  const vistas = new Map<string, Relacion>();
  const problemas: string[] = [];

  for (const relacion of relaciones) {
    const par = [relacion.desde, relacion.hacia].sort().join("::");
    const previa = vistas.get(par);

    if (!previa) {
      vistas.set(par, relacion);
      continue;
    }

    problemas.push(
      `Hay dos relaciones entre «${relacion.desde}» y «${relacion.hacia}» ` +
        `(${previa.cardinalidad} y ${relacion.cardinalidad}). Deja solo una; ` +
        `si es de muchos a muchos, usa N-M.`,
    );
  }

  return problemas;
}

export function modeloAprobable(etapa2: Etapa2): boolean {
  return problemasDelModelo(etapa2).length === 0;
}

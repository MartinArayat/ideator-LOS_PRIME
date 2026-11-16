import { z } from "zod";
import { tieneRespaldo } from "./respaldo";
import { normalizar } from "./texto";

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

/**
 * Restricción de unicidad sobre varios atributos a la vez.
 *
 * "Un paciente no puede tener dos horas con el mismo médico el mismo día" no
 * se puede expresar marcando un atributo como único: la combinación es la que
 * no se repite. Sin esto, la instrucción le pedía al modelo algo que el
 * formato no tenía dónde guardar, y la regla se perdía entre la etapa 1 y la
 * base de datos.
 */
export const esquemaRestriccion = z.object({
  atributos: z.array(z.string().min(1)).default([]),
  descripcion: z.string().default(""),
});

export const esquemaEntidad = z.object({
  nombre: z.string().min(1),
  descripcion: z.string().default(""),
  atributos: z.array(esquemaAtributo).default([]),
  restricciones: z.array(esquemaRestriccion).default([]),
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
export type Restriccion = z.infer<typeof esquemaRestriccion>;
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

  problemas.push(...restriccionesMalFormadas(etapa2));
  problemas.push(...relacionesContradictorias(etapa2.relaciones));
  problemas.push(...relacionesQueContradicenLasClaves(etapa2));

  return problemas;
}

/**
 * Avisos: cosas que conviene mirar, pero que no bloquean la aprobación.
 *
 * La diferencia con los problemas importa. Un problema es un hecho: la clave
 * foránea apunta a una entidad que no existe. Un aviso es una sospecha basada
 * en cómo está redactado el texto, y una sospecha no puede dejar al equipo
 * sin poder aprobar un modelo que está bien.
 */
export function avisosDelModelo(etapa2: Etapa2, reglasDeNegocio: string[] = []): string[] {
  return [
    ...reglasDeUnicidadSinCubrir(reglasDeNegocio, etapa2),
    ...restriccionesQueNoSonUnicidad(etapa2),
  ];
}

/** Una relación de muchos a muchos no se sostiene con una clave foránea directa. */
function relacionesQueContradicenLasClaves(etapa2: Etapa2): string[] {
  const apunta = (desde: string, hacia: string) =>
    etapa2.entidades
      .find((entidad) => entidad.nombre === desde)
      ?.atributos.some((atributo) => atributo.referencia === hacia) ?? false;

  return etapa2.relaciones
    .filter(
      (relacion) =>
        relacion.cardinalidad === "N-M" &&
        (apunta(relacion.desde, relacion.hacia) || apunta(relacion.hacia, relacion.desde)),
    )
    .map(
      (relacion) =>
        `La relación entre «${relacion.desde}» y «${relacion.hacia}» es N-M, pero una de las ` +
        `dos tiene una clave foránea directa a la otra, que solo permite una. Si de verdad ` +
        `son muchos a muchos, hace falta una entidad intermedia; si no, la cardinalidad es 1-N.`,
    );
}

/** Frases con las que se describe una obligación, no una repetición. */
const SENALES_OBLIGACION = [
  "debe existir",
  "debe tener",
  "debe estar",
  "no se permite",
  "es obligatorio",
  "obligatori",
  "requiere",
];

/**
 * Restricciones que en realidad describen un campo obligatorio.
 *
 * El modelo escribió «si el estado es cerrado, debe existir la descripción del
 * cierre» como unicidad sobre estado y descripcion_cierre. Eso en la base de
 * datos significa que no puede haber dos registros cerrados con la misma
 * descripción, que no es lo que nadie quiso decir.
 */
function restriccionesQueNoSonUnicidad(etapa2: Etapa2): string[] {
  return etapa2.entidades.flatMap((entidad) =>
    entidad.restricciones
      .filter((restriccion) => {
        const texto = normalizar(restriccion.descripcion);
        return SENALES_OBLIGACION.some((senal) => texto.includes(senal));
      })
      .map(
        (restriccion) =>
          `La restricción de «${entidad.nombre}» sobre ${restriccion.atributos.join(" + ")} ` +
          `parece describir un campo obligatorio y no algo que no se puede repetir. ` +
          `Una obligación se marca en el atributo; acá significaría que no pueden existir ` +
          `dos registros con esa misma combinación.`,
      ),
  );
}

/** Los atributos de una restricción tienen que existir, y ser más de uno. */
function restriccionesMalFormadas(etapa2: Etapa2): string[] {
  const problemas: string[] = [];

  for (const entidad of etapa2.entidades) {
    const suyos = entidad.atributos.map((atributo) => atributo.nombre);

    for (const restriccion of entidad.restricciones) {
      for (const nombre of restriccion.atributos) {
        if (!suyos.includes(nombre)) {
          problemas.push(
            `La restricción de «${entidad.nombre}» usa «${nombre}», que no es un atributo suyo.`,
          );
        }
      }

      if (restriccion.atributos.length === 1) {
        problemas.push(
          `La restricción de «${entidad.nombre}» tiene un solo atributo ` +
            `(«${restriccion.atributos[0]}»): eso se marca como único en el atributo.`,
        );
      }

      if (restriccion.atributos.length === 0) {
        problemas.push(`Hay una restricción de «${entidad.nombre}» sin atributos.`);
      }
    }
  }

  return problemas;
}

/**
 * Qué parte de la regla tiene que reconocerse en la restricción.
 *
 * Más bajo que el respaldo normal a propósito: una regla de negocio está
 * escrita en el idioma del cliente y la restricción en el del modelo de datos.
 * "El mismo vecino" y "reportante_id" son lo mismo y no comparten ni una letra.
 */
const RESPALDO_DE_UNA_REGLA = 0.3;

/** Palabras con las que se escribe una regla que en realidad es una unicidad. */
const SENALES_UNICIDAD = [
  "no puede tener dos",
  "no puede haber dos",
  "no pueden existir dos",
  "no se puede repetir",
  "no se repite",
  "solo una",
  "solo un ",
  "una sola",
  "un solo ",
  "dos veces",
  "duplicad",
  "mismo dia",
  "a la vez",
];

/**
 * Reglas de negocio que piden una unicidad y que el modelo no recogió.
 *
 * Es el puente que faltaba entre las etapas: la etapa 1 pregunta por los
 * duplicados, y hasta ahora esa respuesta moría ahí. Una restricción cubre la
 * regla cuando su descripción habla de lo mismo.
 */
export function reglasDeUnicidadSinCubrir(
  reglasDeNegocio: string[],
  etapa2: Etapa2,
): string[] {
  // Se compara contra la descripción, los atributos y el nombre de la entidad:
  // la regla habla de "vecino" y la restricción de "reportante_id", así que
  // mirar solo la descripción daba por no cubierta una regla que sí lo estaba.
  const cubierto = etapa2.entidades
    .filter((entidad) => entidad.restricciones.length > 0)
    .flatMap((entidad) => [
      entidad.nombre,
      ...entidad.restricciones.flatMap((restriccion) => [
        restriccion.descripcion,
        ...restriccion.atributos,
      ]),
    ])
    .join(" \n ")
    .replace(/_/g, " ");

  return reglasDeNegocio
    .filter((regla) => {
      const texto = normalizar(regla);
      return SENALES_UNICIDAD.some((senal) => texto.includes(senal));
    })
    .filter((regla) => !tieneRespaldo(regla, cubierto, RESPALDO_DE_UNA_REGLA))
    .map(
      (regla) =>
        `La regla «${regla}» describe algo que no se puede repetir, y ninguna ` +
        `entidad tiene una restricción de unicidad que la recoja.`,
    );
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

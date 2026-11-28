import { z } from "zod";

/**
 * Etapa 5: arquitectura.
 *
 * La arquitectura no se elige de un menú de arquitecturas: se compone. El
 * equipo escoge una receta por dimensión (dónde viven los datos, qué corre en
 * el servidor, qué ve el usuario y cómo se opera) y la arquitectura es el
 * resultado de las cuatro juntas.
 *
 * Lo que distingue a una receta de una lista de tecnologías es lo que trae
 * alrededor: cuándo conviene, cuándo no, qué archivos hay que crear y qué
 * habría que probar. Eso es lo que necesita quien vaya a implementar.
 */

export const DIMENSIONES = [
  { clave: "datos", titulo: "Base de datos" },
  { clave: "backend", titulo: "Backend" },
  { clave: "frontend", titulo: "Frontend" },
  { clave: "operacion", titulo: "Operación" },
] as const;

export type ClaveDimension = (typeof DIMENSIONES)[number]["clave"];

export function esClaveDimension(valor: string | null): valor is ClaveDimension {
  return DIMENSIONES.some((dimension) => dimension.clave === valor);
}

/** Cómo guarda los datos una receta de la dimensión de datos. */
export const esquemaFamiliaDatos = z.enum(["relacional", "documental"]);
export type FamiliaDatos = z.infer<typeof esquemaFamiliaDatos>;

export const esquemaTecnologia = z.object({
  nombre: z.string().min(1),
  responsabilidad: z.string().default(""),
});

export const esquemaReceta = z.object({
  id: z.string().min(1),
  dimension: z.enum(["datos", "backend", "frontend", "operacion"]),
  nombre: z.string().min(1),
  descripcion: z.string().default(""),
  usarCuando: z.string().default(""),
  evitarCuando: z.string().default(""),
  tecnologias: z.array(esquemaTecnologia).default([]),
  /** Árbol de archivos que habría que crear, una línea por renglón. */
  archivos: z.array(z.string()).default([]),
  calidad: z.array(z.string()).default([]),
  /** Solo en la dimensión de datos: cómo guarda. */
  familia: esquemaFamiliaDatos.nullable().default(null),
  /** Solo fuera de datos: con qué familias de datos funciona. Vacío es cualquiera. */
  familiasDeDatos: z.array(esquemaFamiliaDatos).default([]),
});

export const esquemaSeleccion = z.object({
  datos: z.string().nullable().default(null),
  backend: z.string().nullable().default(null),
  frontend: z.string().nullable().default(null),
  operacion: z.string().nullable().default(null),
});

/**
 * Qué tan bien calza una receta con ESTE producto, de 0 a 100.
 *
 * Una por dimensión, con las señales concretas que la sustentan. El número
 * solo no se puede defender: «87» no dice nada si al lado no está la regla
 * de unicidad, el rol o la restricción que lo justifica.
 *
 * Es el ajuste de la **recomendación**, no de lo que el equipo terminó
 * eligiendo: el modelo puntúa lo que propone, y si el equipo elige otra cosa
 * esa dimensión queda sin medir en vez de inventarle una nota.
 *
 * Un valor fuera de rango se descarta solo, sin arrastrar al resto. Sin el
 * «catch», un 140 guardado por error haría fallar la lectura de la etapa
 * entera y el proyecto perdería también las recetas elegidas.
 */
const ajuste = z.number().min(0).max(100).nullable().default(null).catch(null);

export const esquemaAjustes = z.object({
  datos: ajuste,
  backend: ajuste,
  frontend: ajuste,
  operacion: ajuste,
});

export const esquemaSenales = z.object({
  datos: z.array(z.string()).default([]),
  backend: z.array(z.string()).default([]),
  frontend: z.array(z.string()).default([]),
  operacion: z.array(z.string()).default([]),
});

export const esquemaEtapa5 = z.object({
  /** Qué tan bien calza cada recomendación, de 0 a 100. */
  ajustes: esquemaAjustes.prefault({}),
  /** Qué del producto sustenta cada ajuste. Sin esto el número no se discute. */
  senales: esquemaSenales.prefault({}),
  /** Lo que la aplicación sugiere, derivado de las etapas anteriores. */
  recomendadas: esquemaSeleccion.prefault({}),
  /** Por qué recomienda cada una, en palabras del producto y no genéricas. */
  justificaciones: z.record(z.string(), z.string()).default({}),
  /** Lo que el equipo terminó eligiendo. */
  seleccion: esquemaSeleccion.prefault({}),
  aprobado: z.boolean().default(false),
});

export type Tecnologia = z.infer<typeof esquemaTecnologia>;
export type Receta = z.infer<typeof esquemaReceta>;
export type Seleccion = z.infer<typeof esquemaSeleccion>;
export type Ajustes = z.infer<typeof esquemaAjustes>;
export type Senales = z.infer<typeof esquemaSenales>;
export type Etapa5 = z.infer<typeof esquemaEtapa5>;

export function etapa5Vacia(): Etapa5 {
  return esquemaEtapa5.parse({});
}

export function leerEtapa5(valor: unknown): Etapa5 {
  const resultado = esquemaEtapa5.safeParse(valor ?? {});
  return resultado.success ? resultado.data : etapa5Vacia();
}

/** La receta elegida en una dimensión, si existe en el catálogo. */
export function recetaElegida(
  etapa5: Etapa5,
  dimension: ClaveDimension,
  catalogo: Receta[],
): Receta | null {
  const id = etapa5.seleccion[dimension];
  if (!id) return null;
  return catalogo.find((receta) => receta.id === id) ?? null;
}

/**
 * Problemas de la arquitectura compuesta.
 *
 * El que importa es el último: cuatro recetas razonables por separado pueden
 * no funcionar juntas. Un backend que habla con documentos sobre una base
 * relacional no se sostiene, y es el tipo de error que nadie nota hasta que
 * alguien intenta construirlo.
 */
export function problemasDeLaArquitectura(etapa5: Etapa5, catalogo: Receta[]): string[] {
  const problemas: string[] = [];

  for (const dimension of DIMENSIONES) {
    const id = etapa5.seleccion[dimension.clave];

    if (!id) {
      problemas.push(`Falta elegir una receta para ${dimension.titulo}.`);
      continue;
    }

    const receta = catalogo.find((otra) => otra.id === id);
    if (!receta) {
      problemas.push(`La receta elegida para ${dimension.titulo} no existe en el catálogo.`);
      continue;
    }

    if (receta.dimension !== dimension.clave) {
      problemas.push(`«${receta.nombre}» no es una receta de ${dimension.titulo}.`);
    }
  }

  problemas.push(...incompatibilidades(etapa5, catalogo));

  return problemas;
}

/** Recetas que por separado están bien y juntas no se sostienen. */
function incompatibilidades(etapa5: Etapa5, catalogo: Receta[]): string[] {
  const datos = recetaElegida(etapa5, "datos", catalogo);
  if (!datos?.familia) return [];

  return DIMENSIONES.filter((dimension) => dimension.clave !== "datos")
    .map((dimension) => recetaElegida(etapa5, dimension.clave, catalogo))
    .filter((receta): receta is Receta => receta !== null)
    .filter(
      (receta) =>
        receta.familiasDeDatos.length > 0 && !receta.familiasDeDatos.includes(datos.familia!),
    )
    .map(
      (receta) =>
        `«${receta.nombre}» espera una base ${receta.familiasDeDatos.join(" o ")} y ` +
        `«${datos.nombre}» es ${datos.familia}. Las dos juntas no se sostienen.`,
    );
}

export function arquitecturaAprobable(etapa5: Etapa5, catalogo: Receta[]): boolean {
  return problemasDeLaArquitectura(etapa5, catalogo).length === 0;
}

/** Avisos: no impiden aprobar. */
export function avisosDeLaArquitectura(etapa5: Etapa5, catalogo: Receta[]): string[] {
  return DIMENSIONES.filter((dimension) => {
    const recomendada = etapa5.recomendadas[dimension.clave];
    const elegida = etapa5.seleccion[dimension.clave];
    return recomendada && elegida && recomendada !== elegida;
  }).map((dimension) => {
    const recomendada = catalogo.find(
      (receta) => receta.id === etapa5.recomendadas[dimension.clave],
    );
    return (
      `En ${dimension.titulo} se recomendó «${recomendada?.nombre ?? "otra receta"}» ` +
      `y el equipo eligió otra. Conviene dejar escrito por qué, porque el documento ` +
      `final va a explicar la elegida.`
    );
  });
}

/**
 * El ajuste de la recomendación completa.
 *
 * Es el promedio de las cuatro dimensiones, y mide una cosa concreta: qué tan
 * bien el catálogo cubre a ESTE producto. Un total bajo no dice que la
 * arquitectura esté mal, dice que ninguna de las recetas disponibles calza
 * del todo, que es información útil y distinta.
 *
 * No se mezcla con la compatibilidad entre recetas. Que dos recetas no se
 * sostengan juntas es un hecho comprobable y bloquea; el ajuste es un juicio
 * y no bloquea nada. Meterlos en el mismo número borraría esa diferencia, que
 * es la que organiza toda la aplicación.
 */
export type Puntaje = {
  /** Promedio de las dimensiones medidas, o null si no hay ninguna. */
  total: number | null;
  /** Cuántas de las cuatro dimensiones tienen ajuste. */
  medidas: number;
  /** Dimensiones donde el equipo eligió algo distinto de lo recomendado. */
  sinMedir: ClaveDimension[];
};

export function puntajeDeArquitectura(etapa5: Etapa5): Puntaje {
  const sinMedir: ClaveDimension[] = [];
  const valores: number[] = [];

  for (const dimension of DIMENSIONES) {
    const ajuste = etapa5.ajustes[dimension.clave];
    const recomendada = etapa5.recomendadas[dimension.clave];
    const elegida = etapa5.seleccion[dimension.clave];

    // El modelo puntuó lo que recomendó. Si el equipo eligió otra receta, ese
    // número ya no habla de lo que hay sobre la mesa.
    if (ajuste === null || !recomendada || elegida !== recomendada) {
      sinMedir.push(dimension.clave);
      continue;
    }

    valores.push(ajuste);
  }

  return {
    total:
      valores.length === 0
        ? null
        : Math.round(valores.reduce((suma, uno) => suma + uno, 0) / valores.length),
    medidas: valores.length,
    sinMedir,
  };
}

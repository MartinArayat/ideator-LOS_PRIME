import { z } from "zod";

/**
 * Etapa 5: arquitectura.
 *
 * La arquitectura no se elige de un menú de arquitecturas: se compone. El
 * equipo escoge una opción por dimensión (dónde viven los datos, qué corre en
 * el servidor, qué ve el usuario y cómo se opera) y la arquitectura es el
 * resultado de las cuatro juntas.
 *
 * Las opciones las genera el agente para ESTE producto y se guardan con el
 * proyecto. Antes salían de un catálogo de doce recetas escritas a mano: si
 * el producto necesitaba algo que no estuviera ahí —trabajar sin conexión,
 * tiempo real, un monolito modular—, lo que se recomendaba era la menos mala
 * de doce, con una justificación que sonaba a medida y no lo era. Y quien
 * leía la pantalla no tenía cómo saberlo.
 *
 * Lo que distingue a una opción de una lista de tecnologías es lo que trae
 * alrededor: cuándo conviene, cuándo no, qué archivos hay que crear y qué
 * habría que probar. Eso es lo que necesita quien vaya a implementar.
 */

/**
 * Las cuatro dimensiones de la arquitectura.
 *
 * «enFrase» existe porque el botón decía «Proponer base de datos»: poner el
 * título en minúsculas detrás de un verbo deja la frase sin artículo, y en
 * las otras tres quedaba peor todavía («Proponer backend», «Proponer
 * operación»). El título se sigue usando tal cual donde encabeza algo.
 */
export const DIMENSIONES = [
  { clave: "datos", titulo: "Base de datos", enFrase: "la base de datos" },
  { clave: "backend", titulo: "Backend", enFrase: "el backend" },
  { clave: "frontend", titulo: "Frontend", enFrase: "el frontend" },
  { clave: "operacion", titulo: "Operación", enFrase: "la operación" },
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
  /**
   * Qué tan bien calza con ESTE producto, de 0 a 100.
   *
   * Vive en la opción y no en un mapa por dimensión, que es donde estaba
   * cuando las opciones eran fijas. Así cada alternativa lleva su nota, y
   * elegir una distinta de la recomendada ya no deja esa dimensión sin medir:
   * la elegida también tiene la suya.
   *
   * Fuera de rango se descarta solo, sin arrastrar la lectura de la etapa
   * entera, que se llevaría por delante las opciones y lo elegido.
   */
  ajuste: z.number().min(0).max(100).nullable().default(null).catch(null),
  /** Lo del producto que sustenta ese número. Sin esto, el número no se discute. */
  senales: z.array(z.string()).default([]),
  /** Si es la que el agente recomienda en su dimensión. */
  recomendada: z.boolean().default(false),
  /** Por qué esta y no las otras de su dimensión. Solo en la recomendada. */
  porQueEstaYNoOtra: z.string().default(""),
});

export const esquemaSeleccion = z.object({
  datos: z.string().nullable().default(null),
  backend: z.string().nullable().default(null),
  frontend: z.string().nullable().default(null),
  operacion: z.string().nullable().default(null),
});


export const esquemaEtapa5 = z.object({
  /**
   * Las alternativas que el agente generó para este producto.
   *
   * Viven con el proyecto y no en un archivo del repositorio: son de este
   * producto y de ningún otro. Guardarlas es lo que permite que la pantalla
   * y el documento muestren por qué se descartó cada una, y que volver a
   * abrir el proyecto en un mes siga explicando la decisión.
   */
  opciones: z.array(esquemaReceta).default([]),
  /** Lo que el agente recomienda. */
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
export type Etapa5 = z.infer<typeof esquemaEtapa5>;

export function etapa5Vacia(): Etapa5 {
  return esquemaEtapa5.parse({});
}

export function leerEtapa5(valor: unknown): Etapa5 {
  const resultado = esquemaEtapa5.safeParse(valor ?? {});
  return resultado.success ? resultado.data : etapa5Vacia();
}

/**
 * La siguiente dimensión que todavía no tiene opciones.
 *
 * La arquitectura se propone de a una dimensión por vez. Pedir las cuatro en
 * una sola llamada obligaba al agente a dar catorce vueltas entre leer etapas
 * y registrar opciones, y eso tardaba más de los sesenta segundos que dura
 * una función en el despliegue: la página se caía y no se guardaba nada,
 * después de haber pagado la llamada entera.
 *
 * De a una, cada corrida termina en la mitad del tiempo, se guarda apenas
 * acaba, y si una falla las otras tres quedan hechas.
 */
export function dimensionPendiente(etapa5: Etapa5): ClaveDimension | null {
  const siguiente = DIMENSIONES.find(
    (dimension) => opcionesDe(etapa5, dimension.clave).length === 0,
  );
  return siguiente?.clave ?? null;
}

/** Cuántas dimensiones ya tienen opciones propuestas. */
export function dimensionesListas(etapa5: Etapa5): number {
  return DIMENSIONES.filter(
    (dimension) => opcionesDe(etapa5, dimension.clave).length > 0,
  ).length;
}

/** Las alternativas de una dimensión, de mejor a peor ajuste. */
export function opcionesDe(etapa5: Etapa5, dimension: ClaveDimension): Receta[] {
  return etapa5.opciones
    .filter((opcion) => opcion.dimension === dimension)
    .sort((una, otra) => (otra.ajuste ?? -1) - (una.ajuste ?? -1));
}

export function buscarOpcion(etapa5: Etapa5, id: string | null): Receta | null {
  if (!id) return null;
  return etapa5.opciones.find((opcion) => opcion.id === id) ?? null;
}

/** La opción elegida en una dimensión. */
export function recetaElegida(etapa5: Etapa5, dimension: ClaveDimension): Receta | null {
  const opcion = buscarOpcion(etapa5, etapa5.seleccion[dimension]);
  return opcion && opcion.dimension === dimension ? opcion : null;
}

/**
 * Problemas de la arquitectura compuesta.
 *
 * El que importa es el último: cuatro opciones razonables por separado pueden
 * no funcionar juntas. Un backend que habla con documentos sobre una base
 * relacional no se sostiene, y es el tipo de error que nadie nota hasta que
 * alguien intenta construirlo.
 *
 * Esto sigue bloqueando aunque las opciones ya no salgan de un catálogo fijo.
 * Que dos no se sostengan juntas es comprobable: cada opción declara con qué
 * familia de datos trabaja, y el código compara. No depende de que alguien
 * haya escrito las opciones a mano.
 */
export function problemasDeLaArquitectura(etapa5: Etapa5): string[] {
  const problemas: string[] = [];

  for (const dimension of DIMENSIONES) {
    const id = etapa5.seleccion[dimension.clave];

    if (!id) {
      problemas.push(`Falta elegir una opción para ${dimension.titulo}.`);
      continue;
    }

    const opcion = buscarOpcion(etapa5, id);
    if (!opcion) {
      problemas.push(
        `La opción elegida para ${dimension.titulo} ya no está entre las propuestas.`,
      );
      continue;
    }

    if (opcion.dimension !== dimension.clave) {
      problemas.push(`«${opcion.nombre}» no es una opción de ${dimension.titulo}.`);
    }
  }

  problemas.push(...incompatibilidades(etapa5));

  return problemas;
}

/** Opciones que por separado están bien y juntas no se sostienen. */
function incompatibilidades(etapa5: Etapa5): string[] {
  const datos = recetaElegida(etapa5, "datos");
  if (!datos?.familia) return [];

  return DIMENSIONES.filter((dimension) => dimension.clave !== "datos")
    .map((dimension) => recetaElegida(etapa5, dimension.clave))
    .filter((opcion): opcion is Receta => opcion !== null)
    .filter(
      (opcion) =>
        opcion.familiasDeDatos.length > 0 && !opcion.familiasDeDatos.includes(datos.familia!),
    )
    .map(
      (opcion) =>
        `«${opcion.nombre}» espera una base ${opcion.familiasDeDatos.join(" o ")} y ` +
        `«${datos.nombre}» es ${datos.familia}. Las dos juntas no se sostienen.`,
    );
}

export function arquitecturaAprobable(etapa5: Etapa5): boolean {
  return problemasDeLaArquitectura(etapa5).length === 0;
}

/** Avisos: no impiden aprobar. */
export function avisosDeLaArquitectura(etapa5: Etapa5): string[] {
  const avisos: string[] = [];

  for (const dimension of DIMENSIONES) {
    const recomendada = etapa5.recomendadas[dimension.clave];
    const elegida = etapa5.seleccion[dimension.clave];

    if (recomendada && elegida && recomendada !== elegida) {
      const propuesta = buscarOpcion(etapa5, recomendada);
      avisos.push(
        `En ${dimension.titulo} se recomendó «${propuesta?.nombre ?? "otra opción"}» ` +
          `y el equipo eligió otra. Conviene dejar escrito por qué, porque el documento ` +
          `final va a explicar la elegida.`,
      );
    }

    // Una sola alternativa no es una elección. Pasa cuando el agente se queda
    // corto, y conviene decirlo: el equipo aprobaría creyendo que comparó.
    if (opcionesDe(etapa5, dimension.clave).length === 1) {
      avisos.push(
        `En ${dimension.titulo} se propuso una sola opción, así que no hubo nada que ` +
          `comparar. Vale la pena volver a proponer si la decisión importa.`,
      );
    }
  }

  return avisos;
}

/**
 * El ajuste de la arquitectura elegida.
 *
 * Promedia las cuatro dimensiones y mide una cosa concreta: qué tan bien las
 * opciones propuestas calzan con ESTE producto. Un total bajo no dice que la
 * arquitectura esté mal, dice que ni siquiera la mejor alternativa que se
 * encontró termina de calzar, y que conviene mirarlo a mano.
 *
 * Mide lo **elegido** y no lo recomendado. Cuando las opciones salían de un
 * catálogo fijo solo se puntuaba la recomendación, así que cambiar de receta
 * dejaba esa dimensión sin nota. Ahora cada alternativa trae la suya y el
 * número sigue a lo que el equipo decidió.
 *
 * No se mezcla con la compatibilidad entre opciones. Que dos no se sostengan
 * juntas es un hecho comprobable y bloquea; el ajuste es un juicio y no
 * bloquea nada. Meterlos en el mismo número borraría esa diferencia, que es
 * la que organiza toda la aplicación.
 */
export type Puntaje = {
  /** Promedio de las dimensiones con nota, o null si no hay ninguna. */
  total: number | null;
  /** Cuántas de las cuatro dimensiones tienen ajuste. */
  medidas: number;
  /** Dimensiones sin elegir, o cuya opción elegida no trae nota. */
  sinMedir: ClaveDimension[];
};

export function puntajeDeArquitectura(etapa5: Etapa5): Puntaje {
  const sinMedir: ClaveDimension[] = [];
  const valores: number[] = [];

  for (const dimension of DIMENSIONES) {
    const elegida = recetaElegida(etapa5, dimension.clave);

    if (!elegida || elegida.ajuste === null) {
      sinMedir.push(dimension.clave);
      continue;
    }

    valores.push(elegida.ajuste);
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

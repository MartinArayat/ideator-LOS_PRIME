import { z } from "zod";
import type { Entidad, Etapa2 } from "./etapa2";
import type { Etapa3 } from "./etapa3";
import type { Etapa4 } from "./etapa4";
import { endpointsQueElProductoUsa } from "./etapa4-pantallas";
import { normalizarNombre } from "./texto";

/**
 * Etapa 6: pruebas y datos de prueba.
 *
 * Las cinco etapas anteriores dicen qué construir. Esta dice cómo comprobar
 * que lo construido hace lo que dice, y con qué datos mirarlo funcionando
 * sin usar datos de nadie.
 *
 * Es la etapa donde más se puede verificar por código, y por eso es donde
 * más se bloquea: un caso que apunta a un endpoint inexistente, una fila con
 * un atributo que la entidad no declara o dos filas que rompen una
 * restricción de unicidad son errores comprobables contra lo ya aprobado,
 * no diferencias de criterio.
 */

export const TIPOS_DE_PRUEBA = [
  { clave: "unitaria", titulo: "Unitaria" },
  { clave: "integracion", titulo: "Integración" },
  { clave: "e2e", titulo: "Extremo a extremo" },
] as const;

export const esquemaTipoDePrueba = z.enum(["unitaria", "integracion", "e2e"]);
export type TipoDePrueba = z.infer<typeof esquemaTipoDePrueba>;

export const esquemaCasoDePrueba = z.object({
  tipo: esquemaTipoDePrueba,
  titulo: z.string().min(1),
  /** La afirmación que la prueba comprueba. */
  queVerifica: z.string().default(""),
  /** Por qué importa en este producto y no en cualquiera. */
  porQue: z.string().default(""),
  /** Endpoint que ejercita, con el formato «POST /reclamos». Nulo si no toca la API. */
  endpoint: z.string().nullable().default(null),
});

/** Una fila de datos de prueba: atributo a valor, todo como texto. */
export const esquemaFila = z.record(z.string(), z.string());

export const esquemaConjuntoDatos = z.object({
  entidad: z.string().min(1),
  /** Qué representa este conjunto: el caso de uso que deja ver. */
  nota: z.string().default(""),
  filas: z.array(esquemaFila).default([]),
});

/**
 * Una alternativa con su recomendación.
 *
 * El equipo no tiene por qué saber qué marco de pruebas conviene, pero sí
 * tiene que poder elegir. Dar una sola opción es decidir por él; dar tres
 * sin recomendar ninguna es devolverle el problema entero.
 */
export const esquemaOpcion = z.object({
  nombre: z.string().min(1),
  porQue: z.string().default(""),
  recomendada: z.boolean().default(false),
});

export const esquemaEtapa6 = z.object({
  /** Marco de pruebas elegido. */
  marco: z.string().default(""),
  /** Con qué se corren. */
  comando: z.string().default(""),
  /** Dónde viven los archivos de prueba. */
  ubicacion: z.string().default(""),
  opciones: z.array(esquemaOpcion).default([]),
  casos: z.array(esquemaCasoDePrueba).default([]),
  datos: z.array(esquemaConjuntoDatos).default([]),
  aprobado: z.boolean().default(false),
});

export type CasoDePrueba = z.infer<typeof esquemaCasoDePrueba>;
export type Fila = z.infer<typeof esquemaFila>;
export type ConjuntoDatos = z.infer<typeof esquemaConjuntoDatos>;
export type Opcion = z.infer<typeof esquemaOpcion>;
export type Etapa6 = z.infer<typeof esquemaEtapa6>;

export function etapa6Vacia(): Etapa6 {
  return esquemaEtapa6.parse({});
}

export function leerEtapa6(valor: unknown): Etapa6 {
  const resultado = esquemaEtapa6.safeParse(valor ?? {});
  return resultado.success ? resultado.data : etapa6Vacia();
}

/** Si la etapa tiene algo que mirar. */
export function hayPlanDePruebas(etapa6: Etapa6): boolean {
  return etapa6.casos.length > 0 || etapa6.datos.length > 0;
}

/** «POST /reclamos», en la forma en que se comparan los endpoints. */
export function etiquetaEndpoint(metodo: string, ruta: string): string {
  return `${metodo.toUpperCase()} ${ruta.trim()}`;
}

export function normalizarEtiqueta(etiqueta: string): string {
  return etiqueta.trim().toUpperCase().replace(/\s+/g, " ");
}

function buscarEntidad(etapa2: Etapa2, nombre: string): Entidad | undefined {
  return etapa2.entidades.find(
    (entidad) => normalizarNombre(entidad.nombre) === normalizarNombre(nombre),
  );
}

/** Valor de una fila, buscando el atributo sin importar mayúsculas ni tildes. */
function valorDe(fila: Fila, atributo: string): string | undefined {
  const clave = Object.keys(fila).find(
    (nombre) => normalizarNombre(nombre) === normalizarNombre(atributo),
  );
  return clave === undefined ? undefined : fila[clave];
}

/**
 * Lo que impide aprobar: errores comprobables contra las etapas anteriores.
 *
 * Todo lo de aquí se verifica contra algo ya aprobado. Si una fila dice
 * tener un atributo que la entidad no declara, no es una diferencia de
 * criterio: uno de los dos está mal y no se puede entregar así.
 */
export function problemasDeLasPruebas(
  etapa6: Etapa6,
  etapa2: Etapa2,
  etapa3: Etapa3,
): string[] {
  const problemas: string[] = [];

  if (etapa6.casos.length === 0) {
    problemas.push("No hay ningún caso de prueba definido.");
  }

  if (etapa6.comando.trim().length === 0) {
    problemas.push(
      "Falta el comando con el que se corren las pruebas. Sin él, quien reciba " +
        "el documento no sabe cómo ejecutarlas.",
    );
  }

  const endpoints = new Set(
    etapa3.endpoints.map((endpoint) =>
      normalizarEtiqueta(etiquetaEndpoint(endpoint.metodo, endpoint.ruta)),
    ),
  );

  for (const caso of etapa6.casos) {
    if (!caso.endpoint) continue;
    if (!endpoints.has(normalizarEtiqueta(caso.endpoint))) {
      problemas.push(
        `El caso «${caso.titulo}» prueba «${caso.endpoint}», que no está en la API aprobada.`,
      );
    }
  }

  for (const conjunto of etapa6.datos) {
    const entidad = buscarEntidad(etapa2, conjunto.entidad);

    if (!entidad) {
      problemas.push(
        `Hay datos de prueba para «${conjunto.entidad}», que no es una entidad del modelo.`,
      );
      continue;
    }

    problemas.push(...problemasDelConjunto(conjunto, entidad));
    problemas.push(...problemasDeReferencias(conjunto, entidad, etapa2, etapa6));
  }

  return problemas;
}

/** Revisa las filas contra la entidad que dicen representar. */
function problemasDelConjunto(conjunto: ConjuntoDatos, entidad: Entidad): string[] {
  const problemas: string[] = [];
  const declarados = entidad.atributos.map((atributo) => atributo.nombre);

  for (const [indice, fila] of conjunto.filas.entries()) {
    const numero = indice + 1;

    for (const nombre of Object.keys(fila)) {
      const existe = declarados.some(
        (atributo) => normalizarNombre(atributo) === normalizarNombre(nombre),
      );
      if (!existe) {
        problemas.push(
          `La fila ${numero} de ${entidad.nombre} trae «${nombre}», que no es un atributo de la entidad.`,
        );
      }
    }

    for (const atributo of entidad.atributos) {
      if (!atributo.obligatorio) continue;
      const valor = valorDe(fila, atributo.nombre);
      if (valor === undefined || valor.trim().length === 0) {
        problemas.push(
          `La fila ${numero} de ${entidad.nombre} no trae «${atributo.nombre}», que es obligatorio.`,
        );
      }
    }
  }

  problemas.push(...problemasDeUnicidad(conjunto, entidad));
  return problemas;
}

/** Valores repetidos donde el modelo dijo que no se pueden repetir. */
function problemasDeUnicidad(conjunto: ConjuntoDatos, entidad: Entidad): string[] {
  const problemas: string[] = [];

  const unicos = entidad.atributos.filter(
    (atributo) => atributo.unico || atributo.esClavePrimaria,
  );

  for (const atributo of unicos) {
    const vistos = new Set<string>();

    for (const fila of conjunto.filas) {
      const valor = valorDe(fila, atributo.nombre);
      if (valor === undefined) continue;

      const clave = normalizarNombre(valor);
      if (vistos.has(clave)) {
        problemas.push(
          `Los datos de ${entidad.nombre} repiten «${valor}» en «${atributo.nombre}», ` +
            "que el modelo declaró único.",
        );
        break;
      }
      vistos.add(clave);
    }
  }

  for (const restriccion of entidad.restricciones) {
    if (restriccion.atributos.length < 2) continue;
    const vistas = new Set<string>();

    for (const fila of conjunto.filas) {
      const combinacion = restriccion.atributos
        .map((atributo) => normalizarNombre(valorDe(fila, atributo) ?? ""))
        .join("|");

      if (vistas.has(combinacion)) {
        problemas.push(
          `Los datos de ${entidad.nombre} repiten la combinación ` +
            `${restriccion.atributos.join(" + ")}, que el modelo declaró única.`,
        );
        break;
      }
      vistas.add(combinacion);
    }
  }

  return problemas;
}

/** La clave primaria de una entidad, si declaró una sola. */
function clavePrimaria(entidad: Entidad): string | null {
  const claves = entidad.atributos.filter((atributo) => atributo.esClavePrimaria);
  return claves.length === 1 ? claves[0].nombre : null;
}

/**
 * Claves foráneas que apuntan a filas que no existen.
 *
 * Un conjunto con una referencia colgando no sirve para levantar nada: al
 * insertarlo, la base lo rechaza. Es el error más fácil de cometer cuando
 * los datos se escriben entidad por entidad y el más difícil de ver leyendo.
 */
function problemasDeReferencias(
  conjunto: ConjuntoDatos,
  entidad: Entidad,
  etapa2: Etapa2,
  etapa6: Etapa6,
): string[] {
  if (conjunto.filas.length === 0) return [];

  const problemas: string[] = [];
  const foraneas = entidad.atributos.filter((atributo) => atributo.referencia !== null);

  for (const atributo of foraneas) {
    const nombreApuntada = atributo.referencia as string;
    const apuntada = buscarEntidad(etapa2, nombreApuntada);

    // Si la entidad apuntada no existe, eso ya lo dijo la etapa 2.
    if (!apuntada) continue;

    const usados = conjunto.filas
      .map((fila) => valorDe(fila, atributo.nombre))
      .filter((valor): valor is string => valor !== undefined && valor.trim().length > 0);

    if (usados.length === 0) continue;

    const datosApuntada = etapa6.datos.find(
      (otro) => normalizarNombre(otro.entidad) === normalizarNombre(apuntada.nombre),
    );

    if (!datosApuntada || datosApuntada.filas.length === 0) {
      problemas.push(
        `Las filas de ${entidad.nombre} apuntan a ${apuntada.nombre} por «${atributo.nombre}», ` +
          `pero no hay datos de prueba de ${apuntada.nombre}.`,
      );
      continue;
    }

    const clave = clavePrimaria(apuntada);
    if (!clave) continue;

    const disponibles = new Set(
      datosApuntada.filas
        .map((fila) => valorDe(fila, clave))
        .filter((valor): valor is string => valor !== undefined)
        .map(normalizarNombre),
    );

    const colgando = usados.filter((valor) => !disponibles.has(normalizarNombre(valor)));
    if (colgando.length > 0) {
      problemas.push(
        `En ${entidad.nombre}, «${atributo.nombre}» apunta a ${apuntada.nombre} con ` +
          `${colgando.join(", ")}, que no existe en los datos de ${apuntada.nombre}.`,
      );
    }
  }

  return problemas;
}

/**
 * Lo que conviene mirar pero no impide aprobar.
 *
 * Que un endpoint no tenga caso de prueba puede ser una decisión razonable;
 * que a nadie se le haya ocurrido también. Se dice y el equipo decide.
 */
export function avisosDeLasPruebas(
  etapa6: Etapa6,
  etapa2: Etapa2,
  etapa3: Etapa3,
  etapa4?: Etapa4,
): string[] {
  const avisos: string[] = [];

  const probados = new Set(
    etapa6.casos
      .map((caso) => (caso.endpoint ? normalizarEtiqueta(caso.endpoint) : null))
      .filter((etiqueta): etiqueta is string => etiqueta !== null),
  );

  // El mismo denominador que la cobertura. Antes el aviso contaba los 148
  // endpoints y la medida 37, y la pantalla mostraba los dos numeros juntos.
  const medidos = endpointsQueElProductoUsa(etapa3, etapa4);
  const sinProbar = medidos.filter(
    (etiqueta) => !probados.has(normalizarEtiqueta(etiqueta)),
  );

  if (sinProbar.length > 0) {
    const muestra = sinProbar.slice(0, 5).join(", ");
    avisos.push(
      `${sinProbar.length} de ${medidos.length} endpoints no tienen ningún caso: ` +
        `${muestra}${sinProbar.length > 5 ? "…" : ""}.`,
    );
  }

  const conDatos = new Set(
    etapa6.datos.map((conjunto) => normalizarNombre(conjunto.entidad)),
  );
  const sinDatos = etapa2.entidades
    .map((entidad) => entidad.nombre)
    .filter((nombre) => !conDatos.has(normalizarNombre(nombre)));

  if (sinDatos.length > 0) {
    avisos.push(
      `Sin datos de prueba: ${sinDatos.join(", ")}. La aplicación se puede ` +
        "levantar igual, pero esas pantallas se verán vacías.",
    );
  }

  if (etapa6.casos.length > 0 && !etapa6.casos.some((caso) => caso.tipo === "e2e")) {
    avisos.push(
      "No hay ningún caso de extremo a extremo. El recorrido principal queda " +
        "sin comprobar de punta a punta.",
    );
  }

  if (etapa6.ubicacion.trim().length === 0) {
    avisos.push("No se dijo dónde viven los archivos de prueba.");
  }

  return avisos;
}

/** Se puede aprobar cuando no queda ningún problema comprobable. */
export function pruebasAprobables(
  etapa6: Etapa6,
  etapa2: Etapa2,
  etapa3: Etapa3,
): boolean {
  return problemasDeLasPruebas(etapa6, etapa2, etapa3).length === 0;
}

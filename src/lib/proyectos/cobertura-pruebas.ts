import type { Etapa2 } from "./etapa2";
import type { Etapa3 } from "./etapa3";
import type { Etapa4 } from "./etapa4";
import {
  etiquetaEndpoint,
  normalizarEtiqueta,
  TIPOS_DE_PRUEBA,
  type Etapa6,
  type TipoDePrueba,
} from "./etapa6";
import { normalizarNombre } from "./texto";

/**
 * Cuánto cubre el plan de pruebas que se le propone al cliente.
 *
 * El dato ya existía, pero salía como advertencia —«15 de 18 endpoints no
 * tienen ningún caso»— y nadie lee eso como una cobertura del 17%. Aquí se
 * convierte en números, que es como se habla de cobertura y como se compara
 * contra una meta.
 *
 * Son tres medidas y no una. Un plan con un caso por endpoint y sin datos de
 * prueba no cubre lo mismo que uno al revés, y promediarlos en un solo número
 * escondería justo esa diferencia.
 */

/** El mínimo que el proyecto se exige a sí mismo. */
export const META = 80;

export type Medida = {
  titulo: string;
  /** Qué se está contando, en una línea, para que el número se entienda. */
  explicacion: string;
  cubiertos: number;
  total: number;
  porcentaje: number;
  /** Lo que falta, por su nombre. Un número sin esto no se puede accionar. */
  faltantes: string[];
  /**
   * Si la medida se puede comprobar o solo se aproxima. Lo que se aproxima no
   * entra en el veredicto: un número que puede estar mal no debería decidir
   * si un plan de pruebas está listo.
   */
  exacta: boolean;
};

export type Reparto = { tipo: TipoDePrueba; titulo: string; cuantos: number };

export type CoberturaPruebas = {
  medidas: Medida[];
  reparto: Reparto[];
  /**
   * La cobertura del plan es la de su punto más débil, no el promedio: un
   * plan que prueba todos los endpoints y ninguna entidad no está «al 50%»,
   * está sin datos con los que correr.
   */
  global: number;
  cumpleMeta: boolean;
  /** Si hay algo que medir. Sin plan no hay cobertura, hay nada. */
  hayPlan: boolean;
};

function medida(
  titulo: string,
  explicacion: string,
  todos: string[],
  cubiertos: Set<string>,
  /**
   * Cómo se comparan los nombres de esta medida. Los endpoints no se
   * singularizan: «/reclamos» y «/reclamo» son rutas distintas, y tratarlas
   * como la misma daría por probada una que nadie probó.
   */
  comparar: (texto: string) => string,
  exacta = true,
): Medida {
  const faltantes = todos.filter((nombre) => !cubiertos.has(comparar(nombre)));
  const total = todos.length;
  const hechos = total - faltantes.length;

  return {
    titulo,
    explicacion,
    cubiertos: hechos,
    total,
    // Sin nada que cubrir la cobertura es del 100%: no hay deuda. Devolver 0
    // haría que un producto sin reglas de unicidad pareciera mal probado.
    porcentaje: total === 0 ? 100 : Math.round((hechos / total) * 100),
    faltantes,
    exacta,
  };
}

/** Los endpoints que algún caso ejercita. */
function endpointsProbados(etapa6: Etapa6): Set<string> {
  return new Set(
    etapa6.casos
      .filter((caso) => caso.endpoint)
      .map((caso) => normalizarEtiqueta(caso.endpoint!)),
  );
}

/** Las entidades que tienen al menos una fila de datos con la que arrancar. */
function entidadesConDatos(etapa6: Etapa6): Set<string> {
  return new Set(
    etapa6.datos
      .filter((conjunto) => conjunto.filas.length > 0)
      .map((conjunto) => normalizarNombre(conjunto.entidad)),
  );
}

/**
 * Las reglas de negocio que algún caso parece comprobar.
 *
 * Es una aproximación y se declara como tal. Un caso no dice qué regla cubre,
 * así que lo único disponible es buscar el nombre de la entidad y el de sus
 * atributos en el texto del caso. Acierta lo suficiente para señalar dónde
 * mirar, y por eso no cuenta para el veredicto.
 */
function reglasProbadas(etapa6: Etapa6, etapa2: Etapa2): Set<string> {
  const textos = etapa6.casos.map((caso) =>
    normalizarNombre(`${caso.titulo} ${caso.queVerifica} ${caso.porQue}`),
  );

  const cubiertas = new Set<string>();

  for (const entidad of etapa2.entidades) {
    const nombreEntidad = normalizarNombre(entidad.nombre);

    for (const restriccion of entidad.restricciones) {
      const etiqueta = nombreRegla(entidad.nombre, restriccion.atributos);
      const atributos = restriccion.atributos.map(normalizarNombre);

      const mencionada = textos.some(
        (texto) =>
          texto.includes(nombreEntidad) &&
          atributos.some((atributo) => texto.includes(atributo)),
      );

      if (mencionada) cubiertas.add(normalizarNombre(etiqueta));
    }
  }

  return cubiertas;
}

/** Cómo se nombra una regla de unicidad en una lista. */
export function nombreRegla(entidad: string, atributos: string[]): string {
  return `${entidad}: ${atributos.join(" + ")}`;
}

/**
 * Los endpoints contra los que tiene sentido medir.
 *
 * El CRUD lo deriva el codigo del modelo de datos, asi que la API termina con
 * muchas operaciones que ninguna pantalla llama. En el caso de salud eran 111
 * de 148, y medir contra ellas daba 7% a un plan que si cubria lo que el
 * producto hace. Se mide contra lo que alguna pantalla usa, y se dice.
 *
 * Si la etapa 4 todavia no tiene pantallas no hay con que filtrar, y se mide
 * contra todos: es preferible un denominador grande a uno inventado.
 */
function endpointsQueElProductoUsa(etapa3: Etapa3, etapa4?: Etapa4): string[] {
  const todos = etapa3.endpoints.map((endpoint) =>
    etiquetaEndpoint(endpoint.metodo, endpoint.ruta),
  );

  if (!etapa4 || etapa4.pantallas.length === 0) return todos;

  const usados = new Set(
    etapa4.pantallas
      .flatMap((pantalla) => pantalla.endpoints)
      .map(normalizarEtiqueta),
  );

  const delProducto = todos.filter((etiqueta) => usados.has(normalizarEtiqueta(etiqueta)));
  return delProducto.length > 0 ? delProducto : todos;
}

export function coberturaDePruebas(
  etapa6: Etapa6,
  etapa2: Etapa2,
  etapa3: Etapa3,
  etapa4?: Etapa4,
): CoberturaPruebas {
  const hayPlan = etapa6.casos.length > 0;
  const endpointsMedidos = endpointsQueElProductoUsa(etapa3, etapa4);
  const fueraDeMedida = etapa3.endpoints.length - endpointsMedidos.length;

  const medidas = [
    medida(
      "Endpoints con al menos un caso",
      fueraDeMedida > 0
        ? `De las operaciones que alguna pantalla usa, cuántas se prueban. ` +
          `Quedan fuera ${fueraDeMedida} del CRUD derivado que ninguna pantalla llama.`
        : "De las operaciones que la API expone, cuántas se prueban.",
      endpointsMedidos,
      endpointsProbados(etapa6),
      normalizarEtiqueta,
    ),
    medida(
      "Entidades con datos de prueba",
      "Sin datos, esas pantallas se ven vacías al levantar la aplicación.",
      etapa2.entidades.map((entidad) => entidad.nombre),
      entidadesConDatos(etapa6),
      normalizarNombre,
    ),
    medida(
      "Reglas de negocio mencionadas",
      "Aproximado: se busca la entidad y sus atributos en el texto de los casos.",
      etapa2.entidades.flatMap((entidad) =>
        entidad.restricciones.map((restriccion) =>
          nombreRegla(entidad.nombre, restriccion.atributos),
        ),
      ),
      reglasProbadas(etapa6, etapa2),
      normalizarNombre,
      false,
    ),
  ];

  const reparto = TIPOS_DE_PRUEBA.map((tipo) => ({
    tipo: tipo.clave,
    titulo: tipo.titulo,
    cuantos: etapa6.casos.filter((caso) => caso.tipo === tipo.clave).length,
  }));

  const exactas = medidas.filter((una) => una.exacta);
  const global = hayPlan
    ? Math.min(...exactas.map((una) => una.porcentaje))
    : 0;

  return {
    medidas,
    reparto,
    global,
    cumpleMeta: hayPlan && global >= META,
    hayPlan,
  };
}

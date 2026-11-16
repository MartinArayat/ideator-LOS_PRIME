import { normalizar } from "./texto";
import type { Etapa1 } from "./estado";

/**
 * Descarta lo que el modelo agrega sin que nadie lo haya dicho.
 *
 * Reemplaza al tope de secciones por turno, que contaba secciones y nunca
 * miraba el contenido: en la corrida municipal no se activó ni una vez y
 * dejó pasar estados inventados, un panel de métricas que nadie pidió y
 * casos borde sobre servicios externos que no existen.
 *
 * La comparación es léxica y deliberadamente conservadora: se descarta lo que
 * casi no comparte palabras con lo que el equipo escribió en toda la
 * entrevista. Una reformulación del modelo conserva los sustantivos del
 * dominio y pasa; una invención no tiene de dónde sacarlos.
 */

/** Palabras cortas y de relleno que aparecen en cualquier frase. */
const VACIAS = new Set([
  "para", "con", "que", "los", "las", "del", "una", "unos", "unas", "por",
  "sin", "como", "sobre", "cuando", "donde", "desde", "hasta", "entre",
  "este", "esta", "esto", "esos", "esas", "sus", "pero", "mas", "muy",
  "cada", "todo", "toda", "todos", "todas", "debe", "deben", "puede",
  "pueden", "tiene", "tienen", "hacer", "ser", "estar", "segun", "solo",
]);

const LARGO_SIGNIFICATIVO = 4;

/** Dos palabras cuentan como la misma si comparten la raíz: "reabre" y "reabrir". */
const LARGO_RAIZ = 5;

/** Qué parte de las palabras del elemento tiene que estar respaldada. */
const RESPALDO_MINIMO = 0.5;

export function palabrasSignificativas(texto: string): string[] {
  return normalizar(texto)
    .split(/[^a-z0-9ñ]+/)
    .filter((palabra) => palabra.length >= LARGO_SIGNIFICATIVO && !VACIAS.has(palabra));
}

const raices = (texto: string): Set<string> =>
  new Set(palabrasSignificativas(texto).map((palabra) => palabra.slice(0, LARGO_RAIZ)));

/** El elemento se apoya en lo que el equipo escribió. */
export function tieneRespaldo(
  elemento: string,
  dicho: string,
  minimo: number = RESPALDO_MINIMO,
): boolean {
  const palabras = palabrasSignificativas(elemento);
  // Sin palabras propias no hay nada que verificar: lo decide el equipo en el editor.
  if (palabras.length === 0) return true;

  const delEquipo = raices(dicho);
  const apoyadas = palabras.filter((palabra) => delEquipo.has(palabra.slice(0, LARGO_RAIZ)));

  return apoyadas.length / palabras.length >= minimo;
}

/** Listas de texto libre: es donde el modelo agrega de su cosecha. */
const LISTAS: (keyof Etapa1)[] = [
  "resultadosEsperados",
  "dentroDelMvp",
  "fueraDelMvp",
  "recorridoPrincipal",
  "requisitosFuncionales",
  "reglasDeNegocio",
  "restriccionesTecnicas",
  "integracionesExternas",
  "casosBorde",
];

/**
 * Devuelve la etapa 1 sin los elementos nuevos que nadie respaldó.
 *
 * Lo que ya estaba guardado no se toca: pudo haberlo escrito el equipo en el
 * editor, y ahí la palabra la tiene el equipo, no esta validación.
 */
export function descartarSinRespaldo(
  previa: Etapa1,
  propuesta: Etapa1,
  dicho: string,
): Etapa1 {
  const resultado: Etapa1 = { ...propuesta };

  for (const campo of LISTAS) {
    const nuevos = propuesta[campo];
    const anteriores = previa[campo];
    if (!Array.isArray(nuevos) || !Array.isArray(anteriores)) continue;

    const yaEstaba = new Set(anteriores.map((item) => normalizar(String(item))));
    const filtrados = (nuevos as string[]).filter(
      (item) => yaEstaba.has(normalizar(item)) || tieneRespaldo(item, dicho),
    );

    (resultado[campo] as string[]) = filtrados;
  }

  return resultado;
}

/** Junta todo lo que el equipo ha escrito, para contrastar contra eso. */
export function loDicho(mensajesDelUsuario: string[], mensajeActual: string): string {
  return [...mensajesDelUsuario, mensajeActual].join(" \n ");
}

import { CAMPOS_POR_SECCION, type ClaveSeccion } from "./cobertura";
import type { Etapa1 } from "./estado";
import { normalizar } from "./texto";

/**
 * Captura la respuesta del usuario en la sección por la que se preguntó.
 *
 * El modelo debería hacerlo, pero los modelos pequeños a veces responden
 * atendiendo otra cosa y pierden lo que la persona acaba de escribir. Como la
 * aplicación sabe qué preguntó, puede guardar la respuesta por su cuenta: es
 * preferible un texto en bruto que el equipo refine en el editor, a perderlo.
 */

const MINIMO_UTIL = 3;

/**
 * Nombres de sección que la gente escribe como título al pegar sus respuestas.
 * Guardarlos como contenido produce requisitos fantasma del tipo
 * "RF-01 · Reglas de negocio".
 */
const ENCABEZADOS = [
  "problema", "contexto", "usuarios", "tipos de usuario", "resultados",
  "resultados esperados", "mvp", "alcance", "alcance del mvp", "recorrido",
  "recorrido principal", "requisitos", "requisitos funcionales",
  "reglas", "reglas de negocio", "restricciones", "integraciones",
  "restricciones e integraciones", "casos borde", "entra", "fuera",
];

/** Una línea que solo nombra la sección no aporta información. */
export function esEncabezado(linea: string): boolean {
  return ENCABEZADOS.includes(normalizar(linea));
}

/**
 * Respuestas que cierran la pregunta sin decidir nada.
 *
 * Guardarlas como contenido deja la sección marcada como cubierta, el avance
 * sube y la etapa se puede cerrar con sus ocho puntos "respondidos" aunque
 * nadie haya definido nada. Prefiere volver a preguntar.
 */
const NO_RESPUESTAS = [
  "no se", "no lo se", "ni idea", "no tengo idea", "da lo mismo", "cualquiera",
  "lo que sea", "despues lo vemos", "despues", "mas adelante", "no aplica",
  "nada", "ninguno", "ninguna", "aun no", "todavia no", "no todavia", "no hay",
];

/**
 * Una respuesta que no decide nada, aunque ocupe espacio.
 *
 * Se revisa parte por parte porque la gente las encadena: "no sé, después lo
 * vemos" son dos no respuestas seguidas. Basta con que una parte aporte algo
 * —"no sé, pero son 4 zonas"— para que la respuesta cuente.
 */
export function esNoRespuesta(texto: string): boolean {
  const partes = normalizar(texto)
    .split(/[,;]+|\by\b/)
    .map((parte) => normalizar(parte))
    .filter((parte) => parte.length > 0);

  return partes.length > 0 && partes.every((parte) => NO_RESPUESTAS.includes(parte));
}

/** Una línea aporta información si tiene largo, no es título y decide algo. */
function aporta(linea: string): boolean {
  return linea.length > MINIMO_UTIL && !esEncabezado(linea) && !esNoRespuesta(linea);
}

/** Separa una respuesta larga en elementos: por líneas y, si no, por frases. */
export function separarEnElementos(texto: string): string[] {
  const porLineas = texto
    .split("\n")
    .map((linea) => linea.trim())
    .filter(aporta);

  if (porLineas.length > 1) return porLineas;

  return texto
    .split(/(?<=\.)\s+/)
    .map((frase) => frase.trim().replace(/\.$/, ""))
    .filter(aporta);
}

function capturarUsuarios(texto: string): Etapa1["tiposDeUsuario"] {
  return separarEnElementos(texto).map((parte) => ({
    nombre: parte,
    caracteristicas: "",
    queEspera: "",
  }));
}

/**
 * Devuelve la etapa 1 con la respuesta guardada en la sección preguntada.
 * No pisa información existente: solo completa los campos vacíos.
 */
export function capturarRespuesta(
  etapa1: Etapa1,
  seccion: ClaveSeccion,
  respuesta: string,
): Etapa1 {
  const texto = respuesta.trim();
  if (texto.length <= MINIMO_UTIL || esNoRespuesta(texto)) return etapa1;

  if (seccion === "usuarios") {
    if (etapa1.tiposDeUsuario.length > 0) return etapa1;
    return { ...etapa1, tiposDeUsuario: capturarUsuarios(texto) };
  }

  const actualizada: Etapa1 = { ...etapa1 };
  const campos = CAMPOS_POR_SECCION[seccion];

  for (const campo of campos) {
    const valor = actualizada[campo];

    if (typeof valor === "string") {
      if (valor.trim().length === 0) {
        Object.assign(actualizada, { [campo]: texto });
        return actualizada;
      }
      continue;
    }

    if (Array.isArray(valor)) {
      if (valor.length === 0) {
        Object.assign(actualizada, { [campo]: separarEnElementos(texto) });
        return actualizada;
      }
    }
  }

  return actualizada;
}

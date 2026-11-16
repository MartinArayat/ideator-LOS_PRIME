/**
 * Normalización de texto compartida.
 *
 * Vive aparte porque la usan la captura de respuestas, el filtro de
 * bloqueantes y la clasificación de decisiones: tres lugares que tienen que
 * reconocer el mismo texto escrito de maneras distintas.
 */

/** Minúsculas, sin tildes y sin puntuación de cierre. */
export function normalizar(texto: string): string {
  return texto
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[:.\-–—]+$/g, "")
    .trim();
}

/** Consonantes con las que termina una palabra que hace el plural en "-es". */
const TERMINA_EN_ES = ["r", "n", "l", "d", "z", "j"];

/** Deja una palabra en singular, a lo bruto pero suficiente para nombres. */
function singular(palabra: string): string {
  if (palabra.length < 4 || !palabra.endsWith("s")) return palabra;

  // "operadores" queda en "operador"; "jefes" pierde solo la "s".
  if (palabra.endsWith("es")) {
    const sinEs = palabra.slice(0, -2);
    if (TERMINA_EN_ES.includes(sinEs.slice(-1))) return sinEs;
  }

  return palabra.slice(0, -1);
}

/**
 * Nombre comparable: sin mayúsculas, sin tildes y en singular.
 *
 * Dos etapas escriben el mismo nombre de maneras distintas. La pantalla se
 * llamaba «Listado de Reclamo» y la navegación decía «Listado de Reclamos»;
 * el rol era «Vecinos» y la pantalla hablaba de «Vecino». En los dos casos
 * una diferencia de plural dejó una etapa entera sin poder aprobarse.
 */
export function normalizarNombre(texto: string): string {
  return normalizar(texto).split(" ").map(singular).join(" ");
}

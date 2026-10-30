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

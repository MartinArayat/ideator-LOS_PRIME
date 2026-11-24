import "server-only";
import { cookies } from "next/headers";

/**
 * En qué idioma se muestran las etapas técnicas.
 *
 * Las etapas 2, 3 y 4 describen el producto con el vocabulario con que se va
 * a construir: tipos, claves, métodos, rutas y códigos. Eso es el entregable
 * y no se puede quitar. Pero quien tiene que revisar si el producto quedó
 * bien definido no es siempre quien lo va a programar, y para esa persona la
 * pantalla es ilegible.
 *
 * La salida no es tener dos pantallas, que terminarían diciendo cosas
 * distintas, sino la misma pantalla con dos vocabularios.
 *
 * Vive en una cookie y no en la dirección porque tiene que sobrevivir al
 * moverse entre etapas, y arrastrarlo en cada enlace del menú sería fácil de
 * olvidar en uno y acabar con una etapa hablando distinto que el resto.
 */

export const MODOS = ["simple", "tecnico"] as const;
export type Modo = (typeof MODOS)[number];

const NOMBRE_COOKIE = "casaidea-modo";

/**
 * Por defecto, simple.
 *
 * Quien programa reconoce el modo técnico y lo busca; quien no programa no
 * sabe que existe y se encontraría con una pantalla que no entiende sin
 * sospechar que hay otra forma de verla.
 */
export const MODO_POR_DEFECTO: Modo = "simple";

export function esModo(valor: string | undefined): valor is Modo {
  return MODOS.some((modo) => modo === valor);
}

export async function leerModo(): Promise<Modo> {
  const guardado = (await cookies()).get(NOMBRE_COOKIE)?.value;
  return esModo(guardado) ? guardado : MODO_POR_DEFECTO;
}

export { NOMBRE_COOKIE };

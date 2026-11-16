import { normalizarNombre } from "./texto";

/**
 * Comparación de nombres de rol entre etapas.
 *
 * Las etapas nombran el mismo rol de formas distintas: la etapa 1 puede decir
 * "Funcionario de terreno" y la API "Funcionario". Son el mismo rol, y tratarlos
 * como distintos deja la definición atascada sin que haya un error real.
 *
 * Se comparan sin acentos ni mayúsculas, y se aceptan nombres donde uno contiene
 * al otro. Un rol inventado como "Administrador" sigue sin coincidir con nada.
 */

/**
 * Deja una palabra en singular, a lo bruto pero suficiente para nombres de rol.
 * "Vecinos" y "Vecino" son el mismo rol, y tratarlos como distintos dejaba la
 * etapa 4 sin poder aprobarse porque el rol "no estaba definido".
 */
export function normalizarRol(nombre: string): string {
  return normalizarNombre(nombre);
}

export function mismoRol(uno: string, otro: string): boolean {
  const a = normalizarRol(uno);
  const b = normalizarRol(otro);
  if (a.length === 0 || b.length === 0) return false;
  if (a === b) return true;

  // "funcionario" y "funcionario de terreno" son el mismo rol.
  const largo = a.length > b.length ? a : b;
  const corto = a.length > b.length ? b : a;
  return largo.startsWith(`${corto} `) || largo.endsWith(` ${corto}`);
}

/** Si el rol usado corresponde a alguno de los definidos en la etapa 1. */
export function rolConocido(rol: string, definidos: string[]): boolean {
  return definidos.some((definido) => mismoRol(rol, definido));
}

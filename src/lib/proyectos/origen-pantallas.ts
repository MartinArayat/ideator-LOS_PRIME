import type { Etapa3 } from "./etapa3";
import type { Etapa4, Pantalla } from "./etapa4";
import { pantallasDeLaApi } from "./etapa4-pantallas";
import { normalizarNombre } from "./texto";

/**
 * De dónde salió cada pantalla.
 *
 * La etapa 4 mezcla dos cosas que no son lo mismo y que en pantalla se veían
 * iguales. Unas las **deriva el código** de la API ya aprobada: a un conjunto
 * de operaciones sobre una entidad le corresponden un listado, un detalle y
 * un formulario, sin que intervenga ningún modelo. Las otras las **propone la
 * IA**, que es a la que se le pide lo que no se deduce de la forma: el
 * recorrido principal, las vistas propias de un rol.
 *
 * La distinción importa al revisar. Una pantalla derivada se discute
 * cambiando la API; una propuesta se discute como se discute una opinión. Y
 * si alguien pregunta cuánto de esto lo decidió un modelo, la respuesta está
 * a la vista en vez de en el código.
 *
 * No se guarda en el estado: se recalcula comparando con lo que el generador
 * produciría hoy. Así los proyectos que ya existen también lo muestran, sin
 * migración ni regenerar nada.
 */

export type Origen = "derivada" | "propuesta";

export type PantallaConOrigen = { pantalla: Pantalla; origen: Origen };

export const EXPLICACION: Record<Origen, string> = {
  derivada:
    "La derivó el código desde la API aprobada. Para cambiarla, se cambia la API.",
  propuesta:
    "La propuso el modelo a partir del recorrido principal. Es la parte opinable.",
};

/** Los nombres que el generador produce hoy para esta API. */
function nombresDerivados(etapa3: Etapa3): Set<string> {
  return new Set(
    pantallasDeLaApi(etapa3).map((pantalla) => normalizarNombre(pantalla.nombre)),
  );
}

export function origenDe(pantalla: Pantalla, derivadas: Set<string>): Origen {
  return derivadas.has(normalizarNombre(pantalla.nombre)) ? "derivada" : "propuesta";
}

export function clasificarPantallas(
  etapa4: Etapa4,
  etapa3: Etapa3,
): PantallaConOrigen[] {
  const derivadas = nombresDerivados(etapa3);

  return etapa4.pantallas.map((pantalla) => ({
    pantalla,
    origen: origenDe(pantalla, derivadas),
  }));
}

export type RecuentoDeOrigen = { derivadas: number; propuestas: number };

export function contarPorOrigen(etapa4: Etapa4, etapa3: Etapa3): RecuentoDeOrigen {
  const clasificadas = clasificarPantallas(etapa4, etapa3);

  return {
    derivadas: clasificadas.filter((una) => una.origen === "derivada").length,
    propuestas: clasificadas.filter((una) => una.origen === "propuesta").length,
  };
}

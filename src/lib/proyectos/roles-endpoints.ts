import type { Endpoint } from "./etapa3";
import { mismoRol } from "./roles";
import { normalizarNombre } from "./texto";

/**
 * Quién puede llamar a cada endpoint derivado del CRUD.
 *
 * El CRUD lo escribe el código a partir del modelo de datos, y el código no
 * puede saber los permisos: que borrar una reserva sea solo del coordinador
 * es una regla de negocio, no algo que se deduzca de que exista la entidad
 * Reserva. Así que esos endpoints nacían con `rolesPermitidos` vacío.
 *
 * El hueco se notaba poco cuando la API se mostraba como una lista. Ahora que
 * se agrupa por quién usa cada operación, quince endpoints sin rol dejan la
 * pantalla diciendo «cualquiera con sesión» para casi todo, y el documento
 * final sale sin una política de acceso que otra persona pueda implementar.
 *
 * Aquí vive lo que se puede comprobar de esa asignación. Pedírsela al modelo
 * es de la capa de IA; decidir qué se acepta de lo que conteste, no.
 */

/** Lo que el modelo devuelve por cada endpoint: su etiqueta y quiénes entran. */
export type Asignacion = { endpoint: string; roles: string[] };

/** «POST /reclamos», como se comparan las etiquetas de endpoint. */
export function etiqueta(endpoint: Endpoint): string {
  return `${endpoint.metodo.toUpperCase()} ${endpoint.ruta.trim()}`;
}

function comparable(texto: string): string {
  return texto.trim().toUpperCase().replace(/\s+/g, " ");
}

/**
 * Los que piden sesión y no dicen quién entra.
 *
 * Un endpoint público no necesita rol: no pedir sesión ya es la respuesta.
 */
export function endpointsSinRol(endpoints: Endpoint[]): Endpoint[] {
  return endpoints.filter(
    (endpoint) => endpoint.requiereAutenticacion && endpoint.rolesPermitidos.length === 0,
  );
}

/**
 * Traduce un rol dicho por el modelo al nombre que usa el proyecto.
 *
 * El modelo escribe «Coordinadores» y la etapa 1 dice «Coordinador». Son el
 * mismo rol, y guardarlo como lo escribió el modelo dejaría la etapa 4 sin
 * poder aprobarse por un plural. Se guarda siempre el nombre del proyecto,
 * que es el único que el resto de las etapas reconoce.
 */
function comoLoLlamaElProyecto(rol: string, roles: string[]): string | null {
  return roles.find((propio) => mismoRol(propio, rol)) ?? null;
}

/**
 * Aplica lo que el modelo asignó, descartando lo que no cuadra.
 *
 * Tres cosas se descartan, y ninguna es un error del que haya que avisar:
 * una etiqueta que no corresponde a ningún endpoint, un rol que el proyecto
 * no declaró, y una asignación sobre un endpoint que ya tenía roles. Esa
 * última importa: los endpoints de negocio los escribió el modelo con su rol
 * puesto, y una segunda pasada no tiene por qué cambiárselos.
 */
export function aplicarRoles(
  endpoints: Endpoint[],
  asignaciones: Asignacion[],
  rolesDelProyecto: string[],
): Endpoint[] {
  const porEtiqueta = new Map(
    asignaciones.map((asignacion) => [comparable(asignacion.endpoint), asignacion.roles]),
  );

  return endpoints.map((endpoint) => {
    if (!endpoint.requiereAutenticacion || endpoint.rolesPermitidos.length > 0) {
      return endpoint;
    }

    const asignados = porEtiqueta.get(comparable(etiqueta(endpoint)));
    if (!asignados) return endpoint;

    const limpios = [
      ...new Set(
        asignados
          .map((rol) => comoLoLlamaElProyecto(rol, rolesDelProyecto))
          .filter((rol): rol is string => rol !== null),
      ),
    ];

    if (limpios.length === 0) return endpoint;

    return { ...endpoint, rolesPermitidos: limpios };
  });
}

/** Cuántos de los que no tenían rol quedaron con uno. */
export function cuantosSeAsignaron(antes: Endpoint[], despues: Endpoint[]): number {
  const faltaban = new Set(endpointsSinRol(antes).map((endpoint) => normalizarNombre(etiqueta(endpoint))));

  return despues.filter(
    (endpoint) =>
      faltaban.has(normalizarNombre(etiqueta(endpoint))) &&
      endpoint.rolesPermitidos.length > 0,
  ).length;
}

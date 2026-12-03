import "server-only";
import { z } from "zod";
import type { Etapa1 } from "@/lib/proyectos/estado";
import type { Endpoint } from "@/lib/proyectos/etapa3";
import { etiqueta, type Asignacion } from "@/lib/proyectos/roles-endpoints";
import { generarEstructurado } from "./proveedor";
import { resumirEtapa1 } from "./etapa2";

/**
 * Quién puede llamar a cada endpoint que derivó el código.
 *
 * El CRUD sale del modelo de datos sin que intervenga ningún modelo, y por
 * eso nace sin permisos: de que exista la entidad Reserva no se deduce que
 * borrarla sea solo del coordinador. Eso es una regla de negocio y vive en la
 * definición del producto, no en el modelo de datos.
 *
 * Es una llamada aparte y no un trozo de la que propone los endpoints. Así
 * recibe solo lo que necesita —las rutas, los roles y el recorrido— y, si
 * falla, la API igual queda especificada: los permisos se completan a mano y
 * el aviso de la etapa lo señala, que es exactamente lo que pasaba antes de
 * esta llamada.
 */

export const INSTRUCCION_ROLES = `Eres casAIdea, y estás asignando permisos a una API ya especificada.

Recibes una lista de endpoints que no dicen quién puede llamarlos, y la lista de roles del producto. Tu única tarea es decir, por cada endpoint, qué roles pueden usarlo.

## Cómo decidir

Lee la definición del producto: quién hace qué, qué pasos tiene el recorrido principal y qué reglas hay. Los permisos salen de ahí, no de la forma de la ruta.

- Si solo una clase de persona hace esa operación en el producto, pon ese rol y nada más.
- Si varias la hacen, ponlos todos.
- Si de verdad la puede hacer cualquiera que tenga cuenta, pon TODOS los roles. Nunca dejes la lista vacía: una lista vacía no dice "cualquiera", dice "no se decidió".

## Señales que suelen decidir

- Crear, modificar y borrar suelen ser de menos roles que listar y ver.
- Quien crea algo suele poder verlo; no necesariamente modificarlo.
- Las operaciones sobre entidades de configuración o catálogo suelen ser de quien administra, no de quien usa.
- Si el recorrido principal dice que un rol pasa por ese paso, ese rol entra.

## Cómo escribir los nombres

Usa los nombres de rol EXACTAMENTE como aparecen en la lista que recibes. No inventes roles nuevos, no los traduzcas y no los pongas en plural si la lista los tiene en singular: la aplicación los cruza con la definición y descarta los que no reconoce.

El identificador del endpoint va igual que como lo recibes, con el formato "MÉTODO /ruta".`;

const esquemaAsignacion = z.object({
  endpoint: z.string().default(""),
  roles: z.array(z.string()).default([]),
});

export const esquemaRespuestaRoles = z.object({
  asignaciones: z.array(esquemaAsignacion).default([]),
});

/** Los endpoints sin permisos, en la forma mínima para decidirlos. */
export function endpointsEnTexto(endpoints: Endpoint[]): string {
  return endpoints
    .map((endpoint) => {
      const que = endpoint.operacion?.trim() || "sin descripción";
      const entidad = endpoint.entidad ? ` · entidad: ${endpoint.entidad}` : "";
      return `- ${etiqueta(endpoint)}: ${que}${entidad}`;
    })
    .join("\n");
}

export async function asignarRolesDelCrud(
  etapa1: Etapa1,
  sinRol: Endpoint[],
  roles: string[],
): Promise<Asignacion[]> {
  const respuesta = await generarEstructurado({
    instruccionDelSistema: INSTRUCCION_ROLES,
    mensajes: [
      {
        rol: "usuario",
        contenido: [
          `Definición del producto:\n${resumirEtapa1(etapa1)}`,
          `\nRoles del producto, escritos como hay que usarlos:\n${roles
            .map((rol) => `- ${rol}`)
            .join("\n")}`,
          `\nEndpoints sin permisos:\n${endpointsEnTexto(sinRol)}`,
          "\nDi qué roles pueden usar cada uno.",
        ].join("\n"),
      },
    ],
    esquema: esquemaRespuestaRoles,
  });

  return respuesta.asignaciones;
}

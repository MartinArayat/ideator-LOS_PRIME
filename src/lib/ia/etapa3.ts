import "server-only";
import { z } from "zod";
import type { Etapa1 } from "@/lib/proyectos/estado";
import type { Etapa2 } from "@/lib/proyectos/etapa2";
import { esquemaEndpoint, type Endpoint } from "@/lib/proyectos/etapa3";
import { entidadesATexto } from "@/lib/proyectos/etapa2-texto";
import { resumirEtapa1 } from "./etapa2";
import { generarEstructurado } from "./proveedor";

export const INSTRUCCION_ETAPA3 = `Eres casAIdea, un arquitecto de software que especifica la API de un producto ya definido.

Las operaciones básicas de cada entidad (listar, crear, obtener, actualizar y eliminar) YA ESTÁN generadas. Tu trabajo es distinto: identificar los endpoints que nacen del negocio y que no se deducen del modelo de datos.

## Qué debes proponer

- Acciones propias del producto. Ejemplos: confirmar, cancelar, reagendar, aprobar, invitar, reenviar un aviso.
- Consultas que el recorrido principal necesita y que no son un simple listado. Ejemplo: ver la disponibilidad de un día.
- Endpoints de autenticación si el producto los requiere.

## Qué NO debes proponer

- CRUD de entidades: ya existe.
- Endpoints que nadie usa en el recorrido principal ni en las reglas de negocio.

## Reglas para los códigos de respuesta

- 401 es falta de identidad; 403 es tener identidad pero no permiso. Nunca los confundas.
- "entidad" lleva el nombre de UNA entidad del modelo, escrito igual que en el modelo. Si el
  endpoint no opera sobre ninguna, como un login, va null. Nunca escribas ahí varios
  nombres separados por barras ni inventes nombres que no estén en el modelo.
- "cabeceras" lleva las que el endpoint necesita de verdad. Todo endpoint que pida sesión
  lleva la de autorización; si además recibe un cuerpo, la del tipo de contenido. Un endpoint
  público no lleva ninguna.
- "rolesPermitidos" no puede quedar vacío en un endpoint que pide sesión: si cualquiera con
  cuenta puede llamarlo, dilo con todos los roles, no con una lista vacía.
- Usa 404 en toda ruta que reciba un identificador.
- Usa 409 cuando la operación choca con el estado actual, por ejemplo cancelar algo ya cancelado.
- Usa 422 cuando los datos son correctos en forma pero rompen una regla de negocio, por ejemplo agendar con menos de 2 horas de anticipación.
- Incluye siempre 500.

## Formato

Respondes SIEMPRE con un único objeto JSON:
{
  "endpoints": [
    {
      "metodo": "POST",
      "ruta": "/horas/{id}/cancelar",
      "operacion": "Cancelar una hora agendada",
      "entidad": "Hora",
      "requiereAutenticacion": true,
      "rolesPermitidos": ["Paciente", "Secretaria"],
      "parametrosRuta": [{ "nombre": "id", "tipo": "uuid", "obligatorio": true, "descripcion": "Hora a cancelar" }],
      "parametrosConsulta": [],
      "cabeceras": [{ "nombre": "Authorization", "tipo": "texto", "obligatorio": true, "descripcion": "Token de sesión" }],
      "cuerpo": [{ "nombre": "motivo", "tipo": "texto", "obligatorio": false, "descripcion": "Motivo de la cancelación" }],
      "respuestas": [
        { "codigo": 200, "descripcion": "Hora cancelada" },
        { "codigo": 401, "descripcion": "Sin sesión" },
        { "codigo": 403, "descripcion": "La hora es de otro paciente" },
        { "codigo": 404, "descripcion": "La hora no existe" },
        { "codigo": 409, "descripcion": "La hora ya estaba cancelada" },
        { "codigo": 422, "descripcion": "Faltan menos de 1 hora para la cita" },
        { "codigo": 500, "descripcion": "Error inesperado" }
      ]
    }
  ],
  "notas": "Observaciones sobre autenticación o permisos que apliquen a toda la API"
}

El método solo puede ser GET, POST, PUT, PATCH o DELETE.`;

export const esquemaRespuestaEtapa3 = z.object({
  endpoints: z.array(esquemaEndpoint).default([]),
  notas: z.string().default(""),
});

export async function proponerEndpoints(
  etapa1: Etapa1,
  etapa2: Etapa2,
): Promise<{ endpoints: Endpoint[]; notas: string }> {
  return generarEstructurado({
    instruccionDelSistema: INSTRUCCION_ETAPA3,
    mensajes: [
      {
        rol: "usuario",
        contenido: [
          `Definición del producto:\n${resumirEtapa1(etapa1)}`,
          `\nModelo de datos aprobado:\n${entidadesATexto(etapa2.entidades)}`,
          "\nPropón los endpoints propios del negocio que faltan.",
        ].join("\n"),
      },
    ],
    esquema: esquemaRespuestaEtapa3,
  });
}

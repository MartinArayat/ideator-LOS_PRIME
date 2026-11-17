import "server-only";
import { z } from "zod";
import type { Etapa1 } from "@/lib/proyectos/estado";
import type { Etapa3 } from "@/lib/proyectos/etapa3";
import { esquemaNavegacion, esquemaPantalla } from "@/lib/proyectos/etapa4";
import { generarEstructurado } from "./proveedor";

export const INSTRUCCION_ETAPA4 = `Eres casAIdea, un diseñador de producto que define las pantallas de una aplicación ya especificada.

Las pantallas básicas de cada entidad (listado, detalle y formulario) YA ESTÁN generadas, junto con la de inicio de sesión. Tu trabajo es el que no se deduce de la API.

## Qué debes proponer

- Las pantallas del recorrido principal del usuario, que suelen no ser un CRUD. Ejemplos: buscar disponibilidad, confirmar una reserva, ver mi agenda del día.
- Pantallas propias de un rol concreto cuando ese rol necesita una vista distinta.
- Qué roles ven cada pantalla que propongas.

## Qué NO debes proponer

- Listados, detalles ni formularios de entidades: ya existen.
- Pantallas que no aparecen en el recorrido principal ni en el alcance del MVP.
- Funcionalidades que quedaron fuera del MVP a propósito.

## Navegación

Indica también cómo se pasa de una pantalla a otra, usando exactamente los nombres de las pantallas. Debe poder seguirse el recorrido principal de principio a fin.

La navegación es UNA MISMA PERSONA pasando de una pantalla a otra. Si la pantalla de destino no la ve el mismo rol que la de origen, eso no es navegación.

Cuando el trabajo pasa de una persona a otra —un operador solicita algo y aparece en la bandeja de un jefe— no lo pongas como navegación: el operador nunca llega a esa bandeja. Esa entrega se describe en el propósito de las pantallas, no en el mapa.

## Formato

Respondes SIEMPRE con un único objeto JSON:
{
  "pantallas": [
    {
      "nombre": "Buscar disponibilidad",
      "proposito": "Permite al paciente encontrar una hora según especialidad y fecha",
      "esInicio": false,
      "rolesQueLaVen": ["Paciente"],
      "elementos": [
        { "nombre": "Selector de especialidad", "tipo": "formulario", "descripcion": "" },
        { "nombre": "Horas disponibles", "tipo": "lista", "descripcion": "Agrupadas por día" },
        { "nombre": "Agendar", "tipo": "accion", "descripcion": "Confirma la hora elegida" }
      ],
      "endpoints": ["GET /horas"]
    }
  ],
  "navegacion": [
    { "desde": "Buscar disponibilidad", "hacia": "Detalle de Hora", "accion": "Agendar" }
  ]
}

El tipo de elemento solo puede ser "dato", "accion", "formulario" o "lista".
En "endpoints" usa exactamente las claves de la API que recibes, con el formato "MÉTODO /ruta".`;

export const esquemaRespuestaEtapa4 = z.object({
  pantallas: z.array(esquemaPantalla).default([]),
  navegacion: z.array(esquemaNavegacion).default([]),
});

export async function proponerPantallas(etapa1: Etapa1, etapa3: Etapa3) {
  const endpoints = etapa3.endpoints
    .map((endpoint) => `${endpoint.metodo} ${endpoint.ruta}: ${endpoint.operacion}`)
    .join("\n");

  return generarEstructurado({
    instruccionDelSistema: INSTRUCCION_ETAPA4,
    mensajes: [
      {
        rol: "usuario",
        contenido: [
          `Recorrido principal: ${etapa1.recorridoPrincipal.join(" -> ")}`,
          `Tipos de usuario: ${etapa1.tiposDeUsuario.map((u) => u.nombre).join(", ")}`,
          `Dentro del MVP: ${etapa1.dentroDelMvp.join(" / ")}`,
          `Fuera del MVP: ${etapa1.fueraDelMvp.join(" / ")}`,
          `\nEndpoints disponibles:\n${endpoints}`,
          "\nPropón las pantallas del recorrido que faltan y cómo se navega entre ellas.",
        ].join("\n"),
      },
    ],
    esquema: esquemaRespuestaEtapa4,
  });
}

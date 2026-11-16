import "server-only";
import { z } from "zod";
import type { Etapa1 } from "@/lib/proyectos/estado";
import type { Decision } from "@/lib/proyectos/certeza";
import { esquemaEntidad, esquemaRelacion, type Etapa2 } from "@/lib/proyectos/etapa2";
import { generarEstructurado } from "./proveedor";
import { INSTRUCCION_ETAPA2 } from "./instruccion-etapa2";

export { INSTRUCCION_ETAPA2 };

export const esquemaRespuestaEtapa2 = z.object({
  explicacion: z.string().default(""),
  entidades: z.array(esquemaEntidad).default([]),
  relaciones: z.array(esquemaRelacion).default([]),
});

/**
 * Todo lo definido en la etapa 1 viaja como contexto: el modelo debe salir de ahí.
 *
 * Las decisiones bloqueantes van aparte porque son las respuestas que más
 * pesan en el modelo de datos (cardinalidades, identificadores, permisos) y
 * viven en su propia lista: si el modelo de la etapa 1 no las copió a las
 * reglas de negocio, no llegaban acá y la decisión se perdía.
 */
export function resumirEtapa1(etapa1: Etapa1, decisiones: Decision[] = []): string {
  const tomadas = decisiones
    .filter((decision) => decision.situacion === "respondida")
    .map((decision) => `- ${decision.pregunta} -> ${decision.respuesta}`);

  return [
    `Problema: ${etapa1.problema}`,
    `Contexto: ${etapa1.contexto}`,
    `Situación a mejorar: ${etapa1.situacionAMejorar}`,
    `Tipos de usuario: ${etapa1.tiposDeUsuario
      .map((usuario) => `${usuario.nombre} (${usuario.caracteristicas}; espera: ${usuario.queEspera})`)
      .join(" / ")}`,
    `Resultados esperados: ${etapa1.resultadosEsperados.join(" / ")}`,
    `Dentro del MVP: ${etapa1.dentroDelMvp.join(" / ")}`,
    `Fuera del MVP: ${etapa1.fueraDelMvp.join(" / ")}`,
    `Recorrido principal: ${etapa1.recorridoPrincipal.join(" -> ")}`,
    `Requisitos funcionales: ${etapa1.requisitosFuncionales.join(" / ")}`,
    `Reglas de negocio: ${etapa1.reglasDeNegocio.join(" / ")}`,
    `Restricciones técnicas: ${etapa1.restriccionesTecnicas.join(" / ")}`,
    `Integraciones externas: ${etapa1.integracionesExternas.join(" / ")}`,
    `Casos borde: ${etapa1.casosBorde.join(" / ")}`,
    ...(tomadas.length > 0 ? ["Decisiones que tomó el equipo:", ...tomadas] : []),
  ].join("\n");
}

export async function proponerModeloDeDatos(
  etapa1: Etapa1,
  decisiones: Decision[] = [],
): Promise<Omit<Etapa2, "aprobado">> {
  const propuesta = await generarEstructurado({
    instruccionDelSistema: INSTRUCCION_ETAPA2,
    mensajes: [
      {
        rol: "usuario",
        contenido: `Definición del producto:\n\n${resumirEtapa1(etapa1, decisiones)}\n\nPropón el modelo físico de base de datos.`,
      },
    ],
    esquema: esquemaRespuestaEtapa2,
  });

  return propuesta;
}

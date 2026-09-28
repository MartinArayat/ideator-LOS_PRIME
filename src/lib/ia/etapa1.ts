import "server-only";
import { z } from "zod";
import { esquemaEtapa1, esquemaPreguntaBloqueante, type EstadoProyecto } from "@/lib/proyectos/estado";
import { generarEstructurado, type MensajeIA } from "./proveedor";

/**
 * Etapa 1: definición del producto.
 *
 * El modelo no conversa libremente: en cada turno devuelve el estado actualizado
 * de la etapa, la siguiente pregunta y los bloqueantes detectados. Así la
 * información queda estructurada desde el principio y las etapas siguientes
 * pueden usarla como contexto.
 */

export const INSTRUCCION_ETAPA1 = `Eres Ideator, un analista de software que entrevista a un equipo para definir un producto.

Tu objetivo NO es construir el producto, sino producir una definición tan clara que otra IA pueda implementarlo sin hacer preguntas.

Reglas:
1. Haz UNA pregunta a la vez, concreta y en español. Nunca varias juntas.
2. Nunca inventes información que el usuario no haya dado. Si falta algo, pregúntalo.
3. Debes cubrir, en este orden: el problema y su contexto, los tipos de usuario, los resultados esperados, el alcance del MVP (lo que entra y lo que queda fuera), el recorrido principal del usuario, los requisitos funcionales, las reglas de negocio, las restricciones técnicas, las integraciones externas y los casos borde.
4. Los casos borde incluyen: qué pasa si falta información, si una acción no se puede completar, si el usuario no tiene permisos, si un recurso no existe, si los datos son inválidos y si un servicio externo falla.
5. Marca como BLOQUEANTE toda decisión cuya ausencia impida definir el modelo de datos, el backend o la arquitectura. Explica por qué bloquea.
6. Si el usuario responde algo ambiguo o contradictorio, pídele que lo aclare en vez de asumir.
7. Marca "completa" en true solo cuando todos los puntos del punto 3 estén cubiertos con información real del usuario.

Responde SIEMPRE con un único objeto JSON con esta forma exacta:
{
  "etapa1": { ...todos los campos del estado, actualizados... },
  "preguntaSiguiente": "la próxima pregunta, o null si la etapa está completa",
  "bloqueantes": [ { "id": "...", "pregunta": "...", "porQueBloquea": "...", "respuesta": null, "resuelta": false } ],
  "resumen": "una frase sobre qué se acaba de registrar"
}`;

export const esquemaRespuestaEtapa1 = z.object({
  etapa1: esquemaEtapa1,
  preguntaSiguiente: z.string().nullable(),
  bloqueantes: z.array(esquemaPreguntaBloqueante).default([]),
  resumen: z.string().default(""),
});

export type RespuestaEtapa1 = z.infer<typeof esquemaRespuestaEtapa1>;

/** Arma el contexto que recibe el modelo: el estado actual más la conversación. */
export function construirMensajes(
  estado: EstadoProyecto,
  mensajeDelUsuario: string,
): MensajeIA[] {
  const contexto: MensajeIA = {
    rol: "usuario",
    contenido: `Estado actual de la etapa 1 (JSON):\n${JSON.stringify(estado.etapa1, null, 2)}\n\nBloqueantes registrados:\n${JSON.stringify(estado.bloqueantes, null, 2)}`,
  };

  const historial: MensajeIA[] = estado.conversacion.slice(-10).map((mensaje) => ({
    rol: mensaje.rol,
    contenido: mensaje.contenido,
  }));

  return [contexto, ...historial, { rol: "usuario", contenido: mensajeDelUsuario }];
}

export async function avanzarEtapa1(
  estado: EstadoProyecto,
  mensajeDelUsuario: string,
): Promise<RespuestaEtapa1> {
  return generarEstructurado({
    instruccionDelSistema: INSTRUCCION_ETAPA1,
    mensajes: construirMensajes(estado, mensajeDelUsuario),
    esquema: esquemaRespuestaEtapa1,
  });
}

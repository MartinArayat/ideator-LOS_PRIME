import "server-only";
import { z } from "zod";
import { esquemaEtapa1, esquemaPreguntaBloqueante, type EstadoProyecto } from "@/lib/proyectos/estado";
import { generarEstructurado, type MensajeIA } from "./proveedor";
import { INSTRUCCION_ETAPA1 } from "./instruccion-etapa1";

export { INSTRUCCION_ETAPA1 };

/**
 * Etapa 1: definición del producto.
 *
 * El modelo no conversa libremente: en cada turno devuelve el estado actualizado
 * de la etapa, la siguiente pregunta y los bloqueantes detectados. Así la
 * información queda estructurada desde el principio y las etapas siguientes
 * pueden usarla como contexto.
 */

export const esquemaRespuestaEtapa1 = z.object({
  etapa1: esquemaEtapa1,
  preguntaSiguiente: z.string().nullable(),
  // A qué sección apunta la pregunta. Se recibe como texto libre y se valida
  // contra las 8 claves conocidas: si el modelo inventa un nombre, la captura
  // automática se desactiva en ese turno en vez de fallar el turno entero.
  seccionSiguiente: z.string().nullable().default(null),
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

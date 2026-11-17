import "server-only";
import { z } from "zod";
import type { Etapa1 } from "@/lib/proyectos/estado";
import { generarEstructurado } from "./proveedor";
import { resumirEtapa1 } from "./etapa2";

/**
 * Lo único del documento que escribe el modelo.
 *
 * Todo el resto se deriva del estado aprobado con plantillas: si la estructura
 * dependiera de la IA, volveríamos a los problemas de formato de las etapas.
 * Aquí solo se le pide lo que sí requiere síntesis.
 */

export const INSTRUCCION_RESUMEN = `Eres casAIdea y estás cerrando la especificación de un producto ya definido.

Escribe dos cosas, en español, para que las lea alguien que no participó en la definición:

1. Un resumen ejecutivo de dos o tres párrafos cortos: qué problema resuelve el producto, para quién, qué hace en su primera versión y cómo se sabrá que funcionó.
2. Una propuesta de valor en UNA sola frase, concreta y sin adjetivos vacíos.

Reglas:
- Usa solamente la información que recibes. No agregues funcionalidades, usuarios ni beneficios que no estén.
- No menciones etapas, entrevistas ni el proceso de definición: el lector quiere saber del producto.
- Nada de "revolucionario", "innovador" ni frases de folleto.

Ejemplo de propuesta de valor bien escrita:
"Todo lo que una persona necesita seguir sobre la agenda legislativa que le interesa, actualizado cada día y ordenado por comisión y materia."

Responde SIEMPRE con un único objeto JSON:
{ "resumenEjecutivo": "...", "propuestaDeValor": "..." }`;

export const esquemaResumen = z.object({
  resumenEjecutivo: z.string().default(""),
  propuestaDeValor: z.string().default(""),
});

export async function redactarResumen(nombreProyecto: string, etapa1: Etapa1) {
  return generarEstructurado({
    instruccionDelSistema: INSTRUCCION_RESUMEN,
    mensajes: [
      {
        rol: "usuario",
        contenido: `Producto: ${nombreProyecto}\n\n${resumirEtapa1(etapa1)}`,
      },
    ],
    esquema: esquemaResumen,
  });
}

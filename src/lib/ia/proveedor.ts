import "server-only";
import { z } from "zod";

/**
 * Única puerta de salida hacia el modelo de lenguaje.
 *
 * Permite alternar entre la API de Claude y un modelo local (Ollama o LM Studio,
 * ambos compatibles con el formato de OpenAI) cambiando una variable de entorno,
 * sin tocar el resto del código.
 */

export type MensajeIA = { rol: "usuario" | "asistente"; contenido: string };

export type PeticionIA<T> = {
  instruccionDelSistema: string;
  mensajes: MensajeIA[];
  esquema: z.ZodType<T>;
};

export class ErrorIA extends Error {}

const MODELO_CLAUDE = process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5";
const MAXIMO_INTENTOS = 2;

type Proveedor = "claude" | "local" | "azure";

function proveedorActivo(): Proveedor {
  const valor = process.env.LLM_PROVIDER;
  if (valor === "local" || valor === "azure") return valor;
  return "claude";
}

/** Extrae el JSON de una respuesta que puede venir envuelta en ```json ... ``` */
function extraerJson(texto: string): unknown {
  const limpio = texto.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "");
  const inicio = limpio.indexOf("{");
  const fin = limpio.lastIndexOf("}");
  if (inicio === -1 || fin === -1) {
    throw new ErrorIA("La respuesta del modelo no contiene un objeto JSON.");
  }
  return JSON.parse(limpio.slice(inicio, fin + 1));
}

async function llamarClaude(peticion: PeticionIA<unknown>): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new ErrorIA("Falta ANTHROPIC_API_KEY. Configúrala o usa LLM_PROVIDER=local.");
  }

  const respuesta = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODELO_CLAUDE,
      max_tokens: 4096,
      system: peticion.instruccionDelSistema,
      messages: peticion.mensajes.map((mensaje) => ({
        role: mensaje.rol === "usuario" ? "user" : "assistant",
        content: mensaje.contenido,
      })),
    }),
  });

  if (!respuesta.ok) {
    throw new ErrorIA(`La API de Claude respondió ${respuesta.status}.`);
  }

  const cuerpo = await respuesta.json();
  return cuerpo?.content?.[0]?.text ?? "";
}

/**
 * Traduce el esquema de Zod a JSON Schema para que el servidor local obligue al
 * modelo a responder con esa forma exacta. Es lo que hace viable usar modelos
 * pequeños, que por sí solos cumplen mal los formatos.
 */
export function aJsonSchema(esquema: z.ZodType<unknown>): object | null {
  try {
    return z.toJSONSchema(esquema, { io: "input", unrepresentable: "any" });
  } catch {
    return null;
  }
}

/**
 * Llamada a cualquier servicio compatible con el formato de OpenAI.
 * Lo son Ollama, LM Studio y Microsoft Foundry, que solo se diferencian en la
 * dirección, el modelo y si piden credencial.
 */
async function llamarCompatibleOpenAI(
  peticion: PeticionIA<unknown>,
  servicio: { nombre: string; base: string; modelo: string; apiKey?: string },
): Promise<string> {
  const jsonSchema = aJsonSchema(peticion.esquema);

  const respuesta = await fetch(`${servicio.base}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(servicio.apiKey ? { authorization: `Bearer ${servicio.apiKey}` } : {}),
    },
    body: JSON.stringify({
      model: servicio.modelo,
      messages: [
        { role: "system", content: peticion.instruccionDelSistema },
        ...peticion.mensajes.map((mensaje) => ({
          role: mensaje.rol === "usuario" ? "user" : "assistant",
          content: mensaje.contenido,
        })),
      ],
      // El esquema restringe la generación a la forma exacta que esperamos.
      ...(jsonSchema
        ? {
            response_format: {
              type: "json_schema",
              json_schema: { name: "respuesta", strict: false, schema: jsonSchema },
            },
          }
        : {}),
      stream: false,
    }),
  });

  if (!respuesta.ok) {
    const detalle = await respuesta.text().catch(() => "");
    throw new ErrorIA(
      `${servicio.nombre} respondió ${respuesta.status}. ${detalle.slice(0, 200)}`,
    );
  }

  const cuerpo = await respuesta.json();
  return cuerpo?.choices?.[0]?.message?.content ?? "";
}

async function llamarLocal(peticion: PeticionIA<unknown>): Promise<string> {
  return llamarCompatibleOpenAI(peticion, {
    nombre: "El modelo local",
    base: process.env.LLM_LOCAL_URL ?? "http://localhost:1234/v1",
    modelo: process.env.LLM_LOCAL_MODEL ?? "qwen2.5-3b-instruct",
  });
}

async function llamarAzure(peticion: PeticionIA<unknown>): Promise<string> {
  const base = process.env.AZURE_AI_ENDPOINT;
  const apiKey = process.env.AZURE_AI_API_KEY;

  if (!base || !apiKey) {
    throw new ErrorIA(
      "Faltan AZURE_AI_ENDPOINT o AZURE_AI_API_KEY para usar Microsoft Foundry.",
    );
  }

  return llamarCompatibleOpenAI(peticion, {
    nombre: "Microsoft Foundry",
    base: base.replace(/\/$/, ""),
    modelo: process.env.AZURE_AI_MODEL ?? "gpt-5",
    apiKey,
  });
}

/**
 * Pide una respuesta estructurada y la valida contra un esquema.
 * Si el modelo devuelve algo que no calza, se reintenta una vez antes de fallar.
 */
export async function generarEstructurado<T>(peticion: PeticionIA<T>): Promise<T> {
  const porProveedor = {
    claude: llamarClaude,
    local: llamarLocal,
    azure: llamarAzure,
  } as const;
  const llamar = porProveedor[proveedorActivo()];
  let ultimoError: unknown;

  for (let intento = 1; intento <= MAXIMO_INTENTOS; intento++) {
    try {
      const texto = await llamar(peticion as PeticionIA<unknown>);
      return peticion.esquema.parse(extraerJson(texto));
    } catch (error) {
      ultimoError = error;
      if (error instanceof ErrorIA && /API|respondió|ANTHROPIC|Faltan/.test(error.message)) {
        throw error; // Fallo de conexión o configuración: reintentar no ayuda.
      }
    }
  }

  throw new ErrorIA(
    `El modelo no devolvió una respuesta válida tras ${MAXIMO_INTENTOS} intentos: ${String(ultimoError)}`,
  );
}

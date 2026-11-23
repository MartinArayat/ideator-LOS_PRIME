import "server-only";
import { GoogleAuth } from "google-auth-library";
import { z } from "zod";

/**
 * Única puerta de salida hacia el modelo de lenguaje.
 *
 * Permite cambiar de proveedor con una variable de entorno y sin tocar el
 * resto del código. Hoy son cuatro: Gemini en Google Cloud, la API de Claude,
 * Microsoft Foundry y un modelo local (Ollama o LM Studio).
 *
 * Que sean intercambiables no es un lujo: a mitad del semestre se acabaron
 * los créditos de Foundry y la aplicación quedó sin poder generar nada.
 * Cambiar de proveedor fue cambiar una variable.
 */

export type MensajeIA = { rol: "usuario" | "asistente"; contenido: string };

export type PeticionIA<T> = {
  instruccionDelSistema: string;
  mensajes: MensajeIA[];
  esquema: z.ZodType<T>;
};

/**
 * Error de la capa del modelo.
 *
 * Lleva el código HTTP cuando lo hubo, porque no todos los fallos son
 * iguales: un 429 significa «ahora no, prueba más tarde» y conviene
 * reintentarlo, mientras que un 401 o un 404 no van a mejorar por insistir.
 */
export class ErrorIA extends Error {
  constructor(
    mensaje: string,
    readonly estado?: number,
  ) {
    super(mensaje);
  }
}

const MODELO_CLAUDE = process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5";
const MAXIMO_INTENTOS = 2;

type Proveedor = "vertex" | "gemini" | "claude" | "local" | "azure";

const PROVEEDORES: Proveedor[] = ["vertex", "gemini", "claude", "local", "azure"];

/**
 * Qué proveedor está configurado.
 *
 * Un valor desconocido cae en Claude en vez de reventar: una variable mal
 * escrita en el despliegue no debería dejar la aplicación sin modelo.
 */
export function proveedorActivo(): Proveedor {
  const valor = process.env.LLM_PROVIDER;
  return PROVEEDORES.find((proveedor) => proveedor === valor) ?? "claude";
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
    throw new ErrorIA(`La API de Claude respondió ${respuesta.status}.`, respuesta.status);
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
      respuesta.status,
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

/**
 * Gemini en Google Cloud.
 *
 * Se usa su endpoint compatible con el formato de OpenAI en vez del propio,
 * para no escribir un cliente aparte: cambia la dirección y la credencial, y
 * el resto es el mismo código que Foundry y el modelo local.
 *
 * Va con llave y no con Vertex AI a propósito. Vertex pide una cuenta de
 * servicio, su archivo de credenciales y renovar tokens OAuth en cada
 * llamada, y ese archivo habría que guardarlo en el despliegue. Si la llave
 * se crea dentro del proyecto de Google Cloud donde se canjeó el crédito, el
 * consumo se cobra contra ese crédito igual. Mismo dinero, bastante menos
 * que mantener.
 */
/**
 * Gemini con llave de API, por la ruta nativa de Vertex AI.
 *
 * Va por la ruta nativa y no por la compatible con OpenAI, que es lo que
 * hacen los otros tres proveedores, porque esa compatible solo acepta tokens
 * OAuth: con una llave responde 401. Es la única excepción del gateway y por
 * eso arma el cuerpo a mano.
 *
 * La región tiene que ser `global`. En las regionales, como us-central1, los
 * modelos de esta familia no existen y la API responde 404 con cualquier
 * nombre, lo que hace parecer que el nombre está mal cuando el problema es
 * dónde se está preguntando.
 */
async function llamarGemini(peticion: PeticionIA<unknown>): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  const proyecto = process.env.GEMINI_PROJECT_ID;

  if (!apiKey || !proyecto) {
    throw new ErrorIA(
      "Faltan GEMINI_API_KEY o GEMINI_PROJECT_ID para usar Gemini, " +
        "o usa LLM_PROVIDER=local.",
    );
  }

  const region = process.env.GCP_LOCATION ?? "global";
  const modelo = process.env.GEMINI_MODEL ?? "gemini-4-carbon";
  const dominio =
    region === "global" ? "aiplatform.googleapis.com" : `${region}-aiplatform.googleapis.com`;

  const respuesta = await fetch(
    `https://${dominio}/v1/projects/${proyecto}/locations/${region}` +
      `/publishers/google/models/${modelo}:generateContent`,
    {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: peticion.instruccionDelSistema }] },
        contents: peticion.mensajes.map((mensaje) => ({
          role: mensaje.rol === "usuario" ? "user" : "model",
          parts: [{ text: mensaje.contenido }],
        })),
        generationConfig: {
          responseMimeType: "application/json",
          // La etapa 3 genera decenas de endpoints y la 6 tablas enteras. Sin
          // un techo alto, la respuesta se corta a la mitad y el JSON queda
          // roto, que se ve igual que si el modelo hubiera contestado mal.
          maxOutputTokens: Number(process.env.GEMINI_MAX_TOKENS ?? 32768),
        },
      }),
    },
  );

  if (!respuesta.ok) {
    const detalle = await respuesta.text().catch(() => "");
    throw new ErrorIA(
      `Gemini respondió ${respuesta.status}. ${detalle.slice(0, 200)}`,
      respuesta.status,
    );
  }

  const cuerpo = await respuesta.json();

  // Las partes vienen separadas cuando el modelo razona antes de responder.
  const partes = cuerpo?.candidates?.[0]?.content?.parts ?? [];
  return partes
    .map((parte: { text?: string }) => parte.text ?? "")
    .join("")
    .trim();
}

/**
 * Credenciales de la cuenta de servicio, leídas una sola vez.
 *
 * El JSON va entero en una variable de entorno y no en un archivo, porque en
 * el despliegue no hay dónde dejar un archivo: Vercel solo entrega variables.
 */
let autenticacionGoogle: GoogleAuth | null = null;

function googleAuth(): GoogleAuth {
  if (autenticacionGoogle) return autenticacionGoogle;

  const crudo = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!crudo) {
    throw new ErrorIA(
      "Falta GOOGLE_SERVICE_ACCOUNT_JSON. Pega ahí el JSON completo de la " +
        "cuenta de servicio, o usa LLM_PROVIDER=local.",
    );
  }

  let credenciales: { project_id?: string };
  try {
    credenciales = JSON.parse(crudo);
  } catch {
    throw new ErrorIA(
      "GOOGLE_SERVICE_ACCOUNT_JSON no es un JSON válido. Tiene que ir el archivo " +
        "entero, en una sola línea y entre comillas simples.",
    );
  }

  if (!credenciales.project_id) {
    throw new ErrorIA("El JSON de la cuenta de servicio no trae project_id.");
  }

  autenticacionGoogle = new GoogleAuth({
    credentials: credenciales,
    scopes: ["https://www.googleapis.com/auth/cloud-platform"],
  });

  return autenticacionGoogle;
}

/**
 * Gemini a través de Vertex AI, con cuenta de servicio.
 *
 * Vertex no acepta una llave: hay que firmar un token OAuth con la clave
 * privada de la cuenta y renovarlo cada hora. De eso se encarga la librería
 * de Google, que además cachea el token entre llamadas.
 *
 * Igual que con Foundry, se usa el endpoint compatible con el formato de
 * OpenAI y no el propio de Vertex, para no escribir un cliente aparte.
 */
async function llamarVertex(peticion: PeticionIA<unknown>): Promise<string> {
  const auth = googleAuth();
  const proyecto = await auth.getProjectId();
  const region = process.env.GCP_LOCATION ?? "global";

  const token = await auth.getAccessToken();
  if (!token) {
    throw new ErrorIA(
      "Google no entregó un token de acceso. Revisa que la cuenta de servicio " +
        "siga activa y que su clave no haya sido eliminada.",
    );
  }

  // El endpoint global vive en un dominio sin prefijo de región.
  const dominio =
    region === "global" ? "aiplatform.googleapis.com" : `${region}-aiplatform.googleapis.com`;

  return llamarCompatibleOpenAI(peticion, {
    nombre: "Vertex AI",
    base: `https://${dominio}/v1/projects/${proyecto}/locations/${region}/endpoints/openapi`,
    modelo: process.env.VERTEX_MODEL ?? "google/gemini-4-carbon",
    apiKey: token,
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
/**
 * Espera creciente entre reintentos por falta de capacidad.
 *
 * Un 429 del proveedor no es un error nuestro: es que en ese momento no hay
 * capacidad. Reintentar al tiro solo empeora la cola, así que se espera.
 *
 * Un solo reintento y corto a propósito. Esto corre dentro de una acción de
 * servidor, con alguien mirando una pantalla que no avanza, y las funciones
 * del despliegue se cortan solas al minuto. Vale más devolver pronto un
 * mensaje que diga qué pasó que agotar el tiempo callado.
 */
async function esperarYSeguir(intento: number): Promise<boolean> {
  const esperas = [5000];
  const espera = esperas[intento - 1];
  if (espera === undefined) return false;

  await new Promise((seguir) => setTimeout(seguir, espera));
  return true;
}

export async function generarEstructurado<T>(peticion: PeticionIA<T>): Promise<T> {
  const porProveedor = {
    vertex: llamarVertex,
    gemini: llamarGemini,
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

      if (error instanceof ErrorIA && error.estado === 429) {
        const siguiente = await esperarYSeguir(intento);
        if (siguiente) continue;
        throw new ErrorIA(
          "El proveedor del modelo está sin capacidad disponible en este momento. " +
            "Vuelve a intentarlo en unos minutos.",
          429,
        );
      }

      if (error instanceof ErrorIA && /API|respondió|ANTHROPIC|Faltan/.test(error.message)) {
        throw error; // Fallo de conexión o configuración: reintentar no ayuda.
      }
    }
  }

  throw new ErrorIA(
    `El modelo no devolvió una respuesta válida tras ${MAXIMO_INTENTOS} intentos: ${String(ultimoError)}`,
  );
}

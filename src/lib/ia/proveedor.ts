import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";

/**
 * Única puerta de salida hacia el modelo de lenguaje.
 *
 * Son dos: la API de Claude, que es la que se usa, y un modelo local para
 * desarrollar sin gastar ni depender de una conexión. Se cambia con una
 * variable de entorno y sin tocar el resto del código.
 *
 * Que sea intercambiable no es un lujo: a mitad del semestre se acabaron los
 * créditos de un proveedor y la aplicación quedó sin poder generar nada.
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

const MAXIMO_INTENTOS = 2;

/**
 * Una variable de entorno, sin lo que el copiar y pegar deja pegado.
 *
 * Las variables de un despliegue se escriben a mano en un panel web, y ahí
 * se cuelan espacios al copiar y comillas al envolver el valor. Un espacio
 * delante del nombre de un modelo da un error del servicio sobre una ruta
 * mal formada, que no se parece en nada a su causa.
 */
function variable(nombre: string, porDefecto: string): string {
  const crudo = process.env[nombre];
  if (!crudo) return porDefecto;

  const limpio = crudo.trim().replace(/^["']|["']$/g, "").trim();
  return limpio.length > 0 ? limpio : porDefecto;
}

type Proveedor = "claude" | "local";

const PROVEEDORES: Proveedor[] = ["claude", "local"];

export function proveedorActivo(): Proveedor {
  const crudo = process.env.LLM_PROVIDER;

  // Sin variable configurada es una decisión, no un error: vale el de siempre.
  if (!crudo || crudo.trim().length === 0) return "claude";

  const valor = variable("LLM_PROVIDER", "claude").toLowerCase();
  const elegido = PROVEEDORES.find((proveedor) => proveedor === valor);

  if (!elegido) {
    // Caer al proveedor por defecto en silencio hacía que el error hablara de
    // la llave de otro servicio: mandaba a buscar el problema donde no estaba.
    throw new ErrorIA(
      `LLM_PROVIDER dice «${crudo}» y no es un proveedor conocido. ` +
        `Los válidos son: ${PROVEEDORES.join(", ")}.`,
    );
  }

  return elegido;
}

/** El modelo de Claude configurado, ya limpio. Se exporta para poder probarlo. */
export function modeloDeClaude(): string {
  return variable("ANTHROPIC_MODEL", "claude-sonnet-5-5");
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

let clienteClaude: Anthropic | null = null;

function cliente(): Anthropic {
  if (clienteClaude) return clienteClaude;

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new ErrorIA(
      "Falta ANTHROPIC_API_KEY. Configúrala o usa LLM_PROVIDER=local.",
    );
  }

  clienteClaude = new Anthropic({ apiKey });
  return clienteClaude;
}

/**
 * Llamada a la API de Claude.
 *
 * La forma de la respuesta se exige, no se pide: el esquema de Zod viaja en
 * la petición y la API obliga al modelo a devolver exactamente eso. Antes
 * solo se describía en la instrucción, y el modelo devolvía una lista de
 * textos donde el esquema esperaba objetos. Una instrucción es una sugerencia;
 * esto es una restricción.
 *
 * Dos ajustes que cuestan plata o fallos si se dejan por defecto:
 *
 * El esfuerzo va en medio. Lo que se le pide es devolver un objeto con una
 * forma fija y justificar decisiones con el contexto del producto, no
 * resolver un problema abierto.
 *
 * El techo de salida es alto porque la etapa 3 genera decenas de endpoints y
 * la 6 tablas enteras. Con un techo bajo la respuesta se corta a la mitad y
 * el JSON queda roto, que se ve igual que si el modelo hubiera contestado mal.
 */
async function llamarClaude(peticion: PeticionIA<unknown>): Promise<unknown> {
  // Se pide en streaming y se espera el mensaje completo. No es por mostrar la
  // respuesta en vivo: el SDK se niega a hacer la llamada sin streaming cuando
  // el techo de salida pasa de unos 21.000 tokens, porque una respuesta de ese
  // tamano puede tardar mas de lo que aguanta una conexion normal. El objeto
  // que llega es el mismo que devolvia messages.parse.
  const flujo = cliente().messages.stream({
    model: modeloDeClaude(),
    // El techo de salida es un tope, no un consumo: subirlo no cuesta nada y
    // evita que el modelo cierre su respuesta antes de terminar. Con 16.000 y
    // un modelo de datos de veinte entidades, el razonamiento y las entidades
    // juntos no cabían: salían las primeras, las relaciones quedaban vacías y
    // nadie se enteraba, porque el JSON igual cerraba bien.
    max_tokens: Number(variable("ANTHROPIC_MAX_TOKENS", "32000")),
    output_config: {
      effort: variable("ANTHROPIC_EFFORT", "medium") as "low" | "medium" | "high",
      format: zodOutputFormat(peticion.esquema),
    },
    system: peticion.instruccionDelSistema,
    messages: peticion.mensajes.map((mensaje) => ({
      role: mensaje.rol === "usuario" ? ("user" as const) : ("assistant" as const),
      content: mensaje.contenido,
    })),
  });

  const respuesta = await flujo.finalMessage();

  if (respuesta.stop_reason === "refusal") {
    throw new ErrorIA(
      "El modelo declinó responder a esta petición por sus salvaguardas. " +
        "Revisa el texto de la etapa y vuelve a intentarlo.",
    );
  }

  // Se comprueba antes de mirar el objeto, no después. Una respuesta cortada
  // puede traer un JSON que cierra bien y aun así le falte la mitad del
  // contenido; darla por buena guarda media etapa sin decir nada.
  if (respuesta.stop_reason === "max_tokens") {
    throw new ErrorIA(
      "La respuesta del modelo se cortó por llegar al techo de salida. " +
        "Sube ANTHROPIC_MAX_TOKENS y vuelve a intentarlo.",
    );
  }

  if (respuesta.parsed_output !== null && respuesta.parsed_output !== undefined) {
    return respuesta.parsed_output;
  }

  // Red de seguridad: la forma venía garantizada y aun así no hubo objeto.
  const texto = respuesta.content
    .map((bloque) => (bloque.type === "text" ? bloque.text : ""))
    .join("")
    .trim();

  return extraerJson(texto);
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
 * Modelo local, por si hay que desarrollar sin gastar o sin conexión.
 * Ollama y LM Studio hablan el formato de OpenAI, así que basta con esto.
 */
async function llamarLocal(peticion: PeticionIA<unknown>): Promise<unknown> {
  const jsonSchema = aJsonSchema(peticion.esquema);
  const base = variable("LLM_LOCAL_URL", "http://localhost:1234/v1");

  const respuesta = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model: variable("LLM_LOCAL_MODEL", "qwen2.5-3b-instruct"),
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
      `El modelo local respondió ${respuesta.status}. ${detalle.slice(0, 200)}`,
      respuesta.status,
    );
  }

  const cuerpo = await respuesta.json();
  return extraerJson(cuerpo?.choices?.[0]?.message?.content ?? "");
}

/**
 * Traduce un fallo del SDK a uno nuestro.
 *
 * Se mira la clase y no el texto del mensaje: un mensaje cambia entre
 * versiones de la librería y un `catch` que lo compara por texto deja de
 * funcionar sin que nadie se entere.
 */
function comoErrorIA(error: unknown): ErrorIA {
  if (error instanceof ErrorIA) return error;

  if (error instanceof Anthropic.AuthenticationError) {
    return new ErrorIA(
      "La llave de Claude no es válida o fue revocada. Revisa ANTHROPIC_API_KEY.",
      error.status,
    );
  }

  if (error instanceof Anthropic.RateLimitError) {
    return new ErrorIA(
      "Se alcanzó el límite de peticiones. Espera un momento y vuelve a intentarlo.",
      error.status,
    );
  }

  if (error instanceof Anthropic.APIError) {
    return new ErrorIA(`La API de Claude respondió ${error.status}. ${error.message}`, error.status);
  }

  return new ErrorIA(String(error));
}

/**
 * Espera antes de reintentar cuando el proveedor está sin capacidad.
 *
 * Un solo reintento y corto a propósito: esto corre dentro de una acción de
 * servidor, con alguien mirando una pantalla que no avanza, y las funciones
 * del despliegue se cortan solas. Vale más devolver pronto un mensaje que
 * diga qué pasó que agotar el tiempo callado.
 */
async function esperarYSeguir(intento: number): Promise<boolean> {
  const esperas = [5000];
  const espera = esperas[intento - 1];
  if (espera === undefined) return false;

  await new Promise((seguir) => setTimeout(seguir, espera));
  return true;
}

/**
 * Pide una respuesta estructurada y la valida contra un esquema.
 * Si el modelo devuelve algo que no calza, se reintenta una vez antes de fallar.
 */
export async function generarEstructurado<T>(peticion: PeticionIA<T>): Promise<T> {
  const llamar = proveedorActivo() === "local" ? llamarLocal : llamarClaude;
  let ultimoError: unknown;

  for (let intento = 1; intento <= MAXIMO_INTENTOS; intento++) {
    try {
      // Se valida igual aunque la API haya garantizado la forma: es lo que
      // aplica los valores por defecto y lo que protege al modelo local.
      return peticion.esquema.parse(await llamar(peticion as PeticionIA<unknown>));
    } catch (bruto) {
      const error = comoErrorIA(bruto);
      ultimoError = error;

      if (error.estado === 429 || error.estado === 503) {
        const siguiente = await esperarYSeguir(intento);
        if (siguiente) continue;
        throw new ErrorIA(
          "El proveedor del modelo está sin capacidad disponible en este momento. " +
            "Vuelve a intentarlo en unos minutos.",
          error.estado,
        );
      }

      // Fallo de conexión o de configuración: reintentar no lo arregla.
      if (error.estado !== undefined || /Falta|LLM_PROVIDER/.test(error.message)) {
        throw error;
      }
    }
  }

  throw new ErrorIA(
    `El modelo no devolvió una respuesta válida tras ${MAXIMO_INTENTOS} intentos: ${String(ultimoError)}`,
  );
}

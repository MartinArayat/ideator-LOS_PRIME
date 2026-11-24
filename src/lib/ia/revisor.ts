import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { decisiones } from "@/lib/proyectos/certeza";
import type { EstadoProyecto } from "@/lib/proyectos/estado";
import { GRAVEDADES, type Hallazgo } from "@/lib/proyectos/revision-profunda";
import { normalizar } from "@/lib/proyectos/texto";
import { resumirEtapa1 } from "./etapa2";
import { arquitecturaEnTexto, endpointsEnTexto, modeloEnTexto } from "./etapa6";
import { ErrorIA, modeloDeClaude } from "./proveedor";

/**
 * El revisor: un agente que busca contradicciones de sentido.
 *
 * Es la única parte de casAIdea donde el modelo decide qué hacer. En las seis
 * etapas el recorrido es fijo y todo lo que vuelve se valida contra lo ya
 * aprobado, que es lo que permite bloquear. Aquí es al revés: no se sabe de
 * antemano qué hay que mirar.
 *
 * La revisión que ya existía compara nombres y cruza referencias, y encuentra
 * lo comprobable. Lo que no puede encontrar es que la etapa 1 diga que alguien
 * trabaja sin señal y la arquitectura haya elegido algo que necesita conexión.
 * Para dar con eso hay que leer una etapa, sospechar, ir a buscar otra y
 * comparar. Ese recorrido no lo puede escribir el código porque depende de lo
 * que se vaya encontrando.
 *
 * Nada de lo que devuelve bloquea: sale de un juicio y los juicios se
 * discuten. Y vive detrás de un botón aparte, nunca en el camino de generar
 * los documentos, porque es más lento, cuesta más y dos corridas pueden no
 * encontrar lo mismo.
 */

export const INSTRUCCION_REVISOR = `Eres un revisor técnico. Recibes una especificación de software repartida en seis etapas y buscas contradicciones entre ellas.

Las etapas son: 1 la definición del producto, 2 el modelo de datos, 3 la API, 4 las pantallas, 5 la arquitectura, 6 las pruebas y los datos de prueba.

## Qué buscas

Contradicciones de sentido entre dos etapas: cosas que, leídas por separado, se ven bien, y juntas no se sostienen.

- Una condición de uso que la arquitectura no respeta. Si la definición dice que alguien trabaja en terreno sin señal y el frontend elegido necesita conexión, eso es una contradicción.
- Una regla de negocio que el modelo de datos no puede hacer cumplir. Si una regla dice que algo no se repite y el modelo no tiene restricción ni campo único que lo impida, la regla queda solo en el código.
- Algo que el producto promete y ninguna pantalla permite hacer.
- Una pantalla o un endpoint que sirve a un rol que la definición no describe.
- Un plazo, un estado o un identificador que la definición menciona y el modelo no guarda.
- Datos de prueba que no permiten ver el recorrido principal funcionando.

## Qué NO es un hallazgo

- Que algo falte porque la etapa todavía no se hizo. Eso no es contradicción.
- Lo que el código ya comprueba: nombres mal escritos, endpoints que no existen, roles desconocidos. Eso ya está revisado y bloqueado antes de llegar a ti.
- Una preferencia tuya sobre cómo lo habrías hecho. No eres el dueño del producto.
- Sugerencias de mejora que no contradicen nada.

Si no encuentras ninguna contradicción, no anotes nada. Es un resultado válido y es mejor que inventar una.

## Cómo trabajas

Lee las etapas que necesites con la herramienta de lectura, y busca términos concretos cuando sospeches algo. No hace falta que las leas todas: ve a las que tengan que ver con lo que estés siguiendo.

Cuando encuentres una contradicción, anótala. Dices qué dice una etapa, qué dice la otra, y por qué no se sostienen juntas. Escríbelo para alguien que no tiene las etapas delante.

La gravedad es alta si obliga a rehacer trabajo, media si hay que decidir algo antes de construir, y baja si conviene revisarlo pero no cambia nada estructural.

Cuando hayas terminado de buscar, responde con una frase diciendo cuántas contradicciones anotaste. No repitas los hallazgos en el texto: ya quedaron anotados.`;

/** Cuántas vueltas puede dar antes de que se corte. */
const MAXIMO_VUELTAS = 14;

/** El texto de una etapa, como se lo entregamos al revisor. */
function textoDeEtapa(estado: EstadoProyecto, numero: number): string {
  switch (numero) {
    case 1:
      return resumirEtapa1(estado.etapa1, decisiones(estado));
    case 2:
      return `${estado.etapa2.explicacion}\n\n${modeloEnTexto(estado)}`;
    case 3:
      return `${endpointsEnTexto(estado)}\n\n${estado.etapa3.notas}`;
    case 4:
      return estado.etapa4.pantallas.length === 0
        ? "Sin pantallas."
        : estado.etapa4.pantallas
            .map((pantalla) =>
              [
                `### ${pantalla.nombre}${pantalla.esInicio ? " (entrada)" : ""}`,
                pantalla.proposito,
                `La ven: ${pantalla.rolesQueLaVen.join(", ") || "sin definir"}`,
                `Elementos: ${pantalla.elementos.map((e) => e.nombre).join(", ")}`,
                `Consume: ${pantalla.endpoints.join(", ") || "nada"}`,
              ].join("\n"),
            )
            .join("\n\n") +
            `\n\nNavegación:\n${estado.etapa4.navegacion
              .map((paso) => `- ${paso.desde} -> ${paso.hacia} (${paso.accion})`)
              .join("\n")}`;
    case 5:
      return (
        `${arquitecturaEnTexto(estado)}\n\nPor qué se eligió cada una:\n` +
        Object.entries(estado.etapa5.justificaciones)
          .map(([dimension, porque]) => `- ${dimension}: ${porque}`)
          .join("\n")
      );
    case 6:
      return [
        `Marco: ${estado.etapa6.marco}. Se corren con: ${estado.etapa6.comando}`,
        "",
        "Casos:",
        estado.etapa6.casos
          .map((caso) => `- [${caso.tipo}] ${caso.titulo}: ${caso.queVerifica}`)
          .join("\n") || "Sin casos.",
        "",
        "Datos de prueba:",
        estado.etapa6.datos
          .map(
            (conjunto) =>
              `- ${conjunto.entidad}: ${conjunto.filas.length} filas. ${conjunto.nota}`,
          )
          .join("\n") || "Sin datos.",
      ].join("\n");
    default:
      return `No existe la etapa ${numero}. Las etapas van de la 1 a la 6.`;
  }
}

/** Dónde aparece un término, para seguir un hilo sin leerlo todo. */
function buscar(estado: EstadoProyecto, termino: string): string {
  const aguja = normalizar(termino);
  if (aguja.length === 0) return "Escribe algo que buscar.";

  const encontrados: string[] = [];

  for (let numero = 1; numero <= 6; numero++) {
    const texto = textoDeEtapa(estado, numero);
    const lineas = texto
      .split("\n")
      .filter((linea) => normalizar(linea).includes(aguja))
      .slice(0, 6);

    if (lineas.length > 0) {
      encontrados.push(`Etapa ${numero}:\n${lineas.map((l) => `  ${l}`).join("\n")}`);
    }
  }

  return encontrados.length > 0
    ? encontrados.join("\n\n")
    : `No aparece «${termino}» en ninguna etapa.`;
}

/**
 * Corre el revisor sobre un proyecto.
 *
 * Devuelve lo que anotó. El tope de vueltas no es una formalidad: sin él, un
 * agente que no encuentra nada puede seguir leyendo etapas indefinidamente, y
 * cada vuelta se paga.
 */
export async function revisarEnProfundidad(
  estado: EstadoProyecto,
): Promise<{ hallazgos: Hallazgo[]; modelo: string }> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new ErrorIA("Falta ANTHROPIC_API_KEY para la revisión profunda.");
  }

  const hallazgos: Hallazgo[] = [];
  const cliente = new Anthropic({ apiKey });
  const modelo = modeloDeClaude();

  const leerEtapa = betaZodTool({
    name: "leer_etapa",
    description:
      "Entrega el contenido de una etapa de la especificación. " +
      "1 definición, 2 modelo de datos, 3 API, 4 pantallas, 5 arquitectura, 6 pruebas.",
    inputSchema: z.object({
      numero: z.number().int().min(1).max(6).describe("Número de la etapa, de 1 a 6"),
    }),
    run: async ({ numero }) => textoDeEtapa(estado, numero),
  });

  const buscarTermino = betaZodTool({
    name: "buscar_en_la_definicion",
    description:
      "Busca una palabra o frase en todas las etapas y devuelve dónde aparece. " +
      "Sirve para seguir un hilo sin leer etapas enteras.",
    inputSchema: z.object({
      termino: z.string().describe("Palabra o frase a buscar, por ejemplo «sin señal»"),
    }),
    run: async ({ termino }) => buscar(estado, termino),
  });

  const anotar = betaZodTool({
    name: "anotar_hallazgo",
    description:
      "Registra una contradicción entre etapas. Úsala una vez por contradicción.",
    inputSchema: z.object({
      etapas: z
        .array(z.number().int().min(1).max(6))
        .describe("Las etapas que se contradicen"),
      texto: z
        .string()
        .describe("Qué dice una etapa, qué dice la otra, y por qué no se sostienen juntas"),
      sugerencia: z.string().describe("Qué habría que mirar o decidir"),
      gravedad: z.enum(GRAVEDADES).describe("alta, media o baja"),
    }),
    run: async (hallazgo) => {
      hallazgos.push(hallazgo);
      return `Anotado. Llevas ${hallazgos.length}.`;
    },
  });

  const runner = cliente.beta.messages.toolRunner({
    model: modelo,
    max_tokens: 8000,
    max_iterations: MAXIMO_VUELTAS,
    system: INSTRUCCION_REVISOR,
    tools: [leerEtapa, buscarTermino, anotar],
    messages: [
      {
        role: "user",
        content:
          "Revisa esta especificación y anota las contradicciones entre etapas que encuentres. " +
          "Empieza por donde creas que vale la pena mirar.",
      },
    ],
  });

  await runner.runUntilDone();

  return { hallazgos, modelo };
}

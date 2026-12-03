import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { decisiones } from "@/lib/proyectos/certeza";
import type { EstadoProyecto } from "@/lib/proyectos/estado";
import { DIMENSIONES, type ClaveDimension, type Receta } from "@/lib/proyectos/etapa5";
import { normalizar } from "@/lib/proyectos/texto";
import { resumirEtapa1 } from "./etapa2";
import { endpointsEnTexto, modeloEnTexto } from "./etapa6";
import { ErrorIA, modeloDeClaude } from "./proveedor";

/**
 * El arquitecto: un agente que propone arquitecturas para este producto.
 *
 * Es la única parte de casAIdea donde el modelo decide qué hacer. En las
 * demás etapas el recorrido es fijo y todo lo que vuelve se valida contra lo
 * ya aprobado, que es lo que permite bloquear.
 *
 * Antes este trabajo no existía: había un catálogo de doce recetas escritas a
 * mano y al modelo se le pedía elegir una por dimensión. Si el producto
 * necesitaba algo que no estuviera en esas doce, el modelo elegía la menos
 * mala y escribía una justificación que sonaba hecha a medida. Quien leía la
 * pantalla no tenía forma de saber que las opciones eran siempre las mismas.
 *
 * Proponer arquitecturas es donde un agente gana de verdad: hay que leer la
 * definición, volver al modelo de datos cuando una regla levanta sospecha,
 * contrastar con las pantallas, y recién entonces decidir. Ese recorrido no
 * lo puede escribir el código porque depende de lo que se vaya encontrando.
 *
 * Lo que devuelve no se guarda tal cual. El código comprueba lo comprobable
 * —que cada dimensión tenga opciones, que los identificadores no choquen, que
 * las familias de datos sean coherentes— y descarta lo que no cuadra.
 */

export const INSTRUCCION_ARQUITECTO = `Eres casAIdea, un arquitecto de software que propone cómo construir un producto ya especificado.

No eliges de una lista: la escribes. Te toca UNA dimensión por vez, y para ella propones las alternativas que de verdad tienen sentido para ESTE producto, y recomiendas una.

Las cuatro dimensiones del proyecto son "datos" (dónde y cómo se guardan), "backend" (qué corre en el servidor), "frontend" (qué ve y usa la persona) y "operacion" (cómo se despliega, se vigila y se respalda). En este turno solo propones para la que se te indique.

## Antes de proponer nada

Ya recibes un resumen del producto. Léelo primero: muchas veces alcanza.

Si algo te falta, usa las herramientas de lectura y búsqueda, pero con cabeza: cada consulta tarda, y con tres o cuatro te sobra.

Lo que decide una arquitectura casi nunca está en una sola etapa:
- Reglas que no se pueden romper, como combinaciones que no se repiten, piden una base que las haga cumplir. Están en el modelo de datos, pero la razón está en la definición.
- Gente trabajando fuera de una oficina, en terreno o sin señal, cambia el frontend y la operación.
- Un equipo chico con una sola aplicación web no necesita dos proyectos separados.
- Exigencias sobre dónde viven los datos descartan las plataformas administradas.
- Lo que el equipo ya sabe hacer pesa: una opción que nadie domina es una opción mala.
- El tamaño importa: tres entidades y diez endpoints no piden lo mismo que cuarenta.

## Cuántas opciones

Dos o tres, y tienen que ser alternativas **reales** para este producto, no relleno. Si de verdad solo hay una razonable, propón una sola y dilo en el porqué.

Dos opciones que se diferencian en el nombre y en nada más no son dos opciones.

## Qué lleva cada una

- "nombre": corto y reconocible, por ejemplo "PostgreSQL administrado" o "SQLite en archivo".
- "descripcion": qué es, en una o dos frases.
- "usarCuando" y "evitarCuando": las condiciones concretas, no generalidades.
- "tecnologias": cada una con la responsabilidad que cumple.
- "archivos": el árbol de archivos o carpetas que habría que crear, una línea por renglón.
- "calidad": qué habría que probar de esta parte.
- "ajuste": de 0 a 100, cuánto calza con este producto.
- "senales": entre dos y cuatro frases cortas que nombran algo concreto de este producto y sustentan el ajuste.

## El ajuste

No es una nota de la tecnología. PostgreSQL no vale 95 por ser PostgreSQL. Mide cuántas señales de este producto empujan hacia esa opción y cuántas empujan en contra:

- 90 a 100: hay señales claras a favor y ninguna en contra.
- 70 a 89: hay señales a favor, y alguna en contra que no es grave.
- 50 a 69: no hay señales fuertes en ninguna dirección.
- Bajo 50: esta opción tiene problemas serios para este caso, y la propones solo para mostrar por qué se descarta.

Mal como señal: "necesita escalabilidad", "es una tecnología moderna".
Bien: "la regla de que no se repite sala + bloque", "hay funcionarios en terreno sin señal", "tres roles con permisos distintos", "el equipo ya usa TypeScript".

Si no puedes nombrar dos señales concretas, el ajuste no puede pasar de 69.

## La recomendada

Exactamente una lleva "recomendada" en verdadero, y es la que tenga mejor ajuste. En ella escribes "porQueEstaYNoOtra": por qué esta y no las otras que propusiste, nombrando las otras.

## La compatibilidad

Las cuatro dimensiones tienen que poder funcionar juntas, aunque las propongas por separado.

Si te toca "datos", cada opción declara en "familia" si es "relacional" o "documental".
En las otras tres, "familiasDeDatos" dice con cuáles trabaja. Si funciona con cualquiera, déjalo vacío.

Cuando ya se haya decidido la base de datos, te lo digo en el resumen: respétalo.

La aplicación comprueba esto y bloquea una combinación que no se sostiene, así que declararlo mal deja al equipo atascado.

## Cuando termines

Responde con una frase diciendo cuántas opciones propusiste. No las repitas en el texto: ya quedaron registradas.`;

/**
 * Cuántas vueltas puede dar antes de que se corte.
 *
 * Bajó de 16 a 10 al pasar a una dimensión por llamada. El tope no es una
 * formalidad: una función del despliegue dura sesenta segundos, y cada vuelta
 * son varios de ellos. Con 16 y las cuatro dimensiones juntas, la página se
 * caía sin guardar nada después de pagar la llamada entera.
 */
const MAXIMO_VUELTAS = 10;

/**
 * El texto de una etapa, como se lo entregamos al arquitecto.
 *
 * Solo las cuatro primeras: la quinta es la que está por decidirse y la sexta
 * todavía no existe cuando esto corre.
 */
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
                `Consume: ${pantalla.endpoints.join(", ") || "nada"}`,
              ].join("\n"),
            )
            .join("\n\n");
    default:
      return `Solo puedes leer las etapas 1 a 4. La 5 es la que estás decidiendo.`;
  }
}

/** Dónde aparece un término, para seguir un hilo sin leerlo todo. */
function buscar(estado: EstadoProyecto, termino: string): string {
  const aguja = normalizar(termino);
  if (aguja.length === 0) return "Escribe algo que buscar.";

  const encontrados: string[] = [];

  for (let numero = 1; numero <= 4; numero++) {
    const lineas = textoDeEtapa(estado, numero)
      .split("\n")
      .filter((linea) => normalizar(linea).includes(aguja))
      .slice(0, 6);

    if (lineas.length > 0) {
      encontrados.push(`Etapa ${numero}:\n${lineas.map((l) => `  ${l}`).join("\n")}`);
    }
  }

  return encontrados.length > 0
    ? encontrados.join("\n\n")
    : `No aparece «${termino}» en las etapas 1 a 4.`;
}

/**
 * Lo que recibe de entrada, ya masticado.
 *
 * Antes solo se le daba el tamaño y tenía que ir a buscar cada etapa con una
 * herramienta, a varios segundos por vuelta. Entregarle el resumen de una vez
 * le ahorra tres o cuatro consultas, que es la diferencia entre caber en el
 * límite de la función y caerse. Las herramientas siguen ahí para cuando
 * quiera mirar algo con más detalle.
 */
function primerVistazo(
  estado: EstadoProyecto,
  dimension: ClaveDimension,
  baseYaElegida: string | null,
): string {
  const titulo =
    DIMENSIONES.find((una) => una.clave === dimension)?.titulo ?? dimension;

  const partes = [
    `Te toca la dimensión "${dimension}" (${titulo}).`,
    "",
    "## El producto",
    resumirEtapa1(estado.etapa1, decisiones(estado)),
    "",
    "## El modelo de datos",
    modeloEnTexto(estado),
    "",
    "## Tamaño",
    `${estado.etapa2.entidades.length} entidades, ` +
      `${estado.etapa3.endpoints.length} endpoints, ` +
      `${estado.etapa4.pantallas.length} pantallas.`,
  ];

  if (baseYaElegida) {
    partes.push(
      "",
      `## Ya decidido`,
      `La base de datos elegida es ${baseYaElegida}. Tus opciones tienen que ` +
        `poder trabajar con ella.`,
    );
  }

  partes.push("", `Propón las opciones de ${titulo.toLowerCase()} para este producto.`);

  return partes.join("\n");
}

/** Un identificador estable a partir del nombre, para poder elegir una opción. */
function identificador(dimension: string, nombre: string, usados: Set<string>): string {
  const base =
    normalizar(nombre)
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "opcion";

  let id = `${dimension}-${base}`;
  let n = 2;
  while (usados.has(id)) {
    id = `${dimension}-${base}-${n}`;
    n += 1;
  }

  usados.add(id);
  return id;
}

export async function proponerArquitecturaDe(
  estado: EstadoProyecto,
  dimension: ClaveDimension,
  /** La base ya elegida, si otra corrida anterior la decidió. */
  baseYaElegida: string | null = null,
): Promise<{ opciones: Receta[]; modelo: string }> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new ErrorIA("Falta ANTHROPIC_API_KEY para proponer la arquitectura.");
  }

  const opciones: Receta[] = [];
  const usados = new Set<string>();
  const cliente = new Anthropic({ apiKey });
  const modelo = modeloDeClaude();

  const leerEtapa = betaZodTool({
    name: "leer_etapa",
    description:
      "Entrega el contenido de una etapa ya aprobada. " +
      "1 definición del producto, 2 modelo de datos, 3 API, 4 pantallas.",
    inputSchema: z.object({
      numero: z.number().int().min(1).max(4).describe("Número de la etapa, de 1 a 4"),
    }),
    run: async ({ numero }) => textoDeEtapa(estado, numero),
  });

  const buscarTermino = betaZodTool({
    name: "buscar_en_la_definicion",
    description:
      "Busca una palabra o frase en las etapas y devuelve dónde aparece. " +
      "Sirve para seguir un hilo sin leer etapas enteras.",
    inputSchema: z.object({
      termino: z.string().describe("Palabra o frase a buscar, por ejemplo «sin señal»"),
    }),
    run: async ({ termino }) => buscar(estado, termino),
  });

  const proponer = betaZodTool({
    name: "proponer_opcion",
    description:
      "Registra una alternativa de arquitectura. Úsala una vez por opción, " +
      "entre dos y tres por dimensión.",
    inputSchema: z.object({
      nombre: z.string().describe("Corto y reconocible"),
      descripcion: z.string().describe("Qué es, en una o dos frases"),
      usarCuando: z.string().describe("Las condiciones concretas en que conviene"),
      evitarCuando: z.string().describe("Las condiciones concretas en que no"),
      tecnologias: z
        .array(z.object({ nombre: z.string(), responsabilidad: z.string() }))
        .describe("Cada tecnología con la responsabilidad que cumple"),
      archivos: z.array(z.string()).describe("Archivos o carpetas a crear, uno por renglón"),
      calidad: z.array(z.string()).describe("Qué habría que probar de esta parte"),
      familia: z
        .enum(["relacional", "documental"])
        .nullable()
        .describe("Solo en «datos»: cómo guarda. En el resto, null"),
      familiasDeDatos: z
        .array(z.enum(["relacional", "documental"]))
        .describe("Fuera de «datos»: con cuáles funciona. Vacío si con cualquiera"),
      ajuste: z.number().min(0).max(100).describe("De 0 a 100, cuánto calza con este producto"),
      senales: z.array(z.string()).describe("Entre dos y cuatro, concretas de este producto"),
      recomendada: z.boolean().describe("Exactamente una por dimensión"),
      porQueEstaYNoOtra: z
        .string()
        .describe("Solo en la recomendada: por qué esta y no las otras que propusiste"),
    }),
    run: async (opcion) => {
      // La dimensión la pone el código, no el modelo: es la de este turno, y
      // dejársela elegir solo abriría la puerta a que la equivoque.
      opciones.push({
        ...opcion,
        dimension,
        id: identificador(dimension, opcion.nombre, usados),
      });

      return `Registrada. Llevas ${opciones.length}.`;
    },
  });

  const runner = cliente.beta.messages.toolRunner({
    model: modelo,
    max_tokens: 8000,
    max_iterations: MAXIMO_VUELTAS,
    system: INSTRUCCION_ARQUITECTO,
    tools: [leerEtapa, buscarTermino, proponer],
    messages: [
      { role: "user", content: primerVistazo(estado, dimension, baseYaElegida) },
    ],
  });

  await runner.runUntilDone();

  if (opciones.length === 0) {
    throw new ErrorIA(
      "El arquitecto no propuso ninguna opción. Vuelve a intentarlo en un momento.",
    );
  }

  return { opciones, modelo };
}

import "server-only";
import { z } from "zod";
import { CATALOGO } from "@/lib/proyectos/catalogo-arquitectura";
import type { EstadoProyecto } from "@/lib/proyectos/estado";
import { DIMENSIONES, recetaElegida } from "@/lib/proyectos/etapa5";
import { generarEstructurado } from "./proveedor";

/**
 * Etapa 6: plan de pruebas y datos de prueba.
 *
 * Es la etapa con más que verificar por código, así que al modelo se le pide
 * poco y comprobable: qué probar de ESTE producto, con qué marco de los que
 * calzan con la arquitectura ya elegida, y filas de ejemplo que respeten el
 * modelo de datos ya aprobado. Todo lo que devuelve se contrasta después
 * contra las etapas anteriores y lo que no calza se bloquea.
 */

export const INSTRUCCION_ETAPA6 = `Eres casAIdea, y te toca la última etapa: decir cómo se comprueba que el producto hace lo que dice, y con qué datos se puede ver funcionando.

Recibes el producto entero ya definido: la definición, el modelo de datos con sus restricciones, la API con sus endpoints y códigos, las pantallas y la arquitectura elegida.

## Lo que entregas

### 1. Opciones de marco de pruebas

Dos o tres alternativas que funcionen con la arquitectura elegida, cada una con una frase de por qué, y UNA marcada como recomendada.

No des una sola opción: decidir por el equipo no es tu trabajo. Tampoco des tres sin recomendar: eso es devolverle el problema entero. Recomienda la que mejor calce con lo que el equipo ya sabe y con el tamaño del producto, y dilo.

### 2. Marco, comando y ubicación

El marco recomendado, el comando exacto con el que se corren las pruebas y dónde viven los archivos. El comando tiene que ser el real del ecosistema elegido, no un ejemplo: quien reciba el documento lo va a copiar y pegar.

### 3. Casos de prueba

Entre ocho y quince casos, de los tres tipos:

- unitaria: una función o una regla de negocio aislada
- integracion: un endpoint contra la base de datos
- e2e: un recorrido completo del usuario en la interfaz

Cada caso lleva:
- titulo: qué se prueba, en una frase que empiece con un verbo
- queVerifica: la afirmación concreta que la prueba comprueba
- porQue: por qué importa EN ESTE producto. Si la razón serviría para cualquier aplicación, el caso está mal pensado
- endpoint: "METODO /ruta" copiado EXACTO de la lista de endpoints que te doy, o null si el caso no toca la API

Prioriza, en este orden: las reglas de negocio que el modelo declaró como restricciones, los códigos de error de la API (sobre todo 401 contra 403), el recorrido principal completo y los casos borde que declaró la etapa 1.

Mal: "Prueba que el endpoint de reclamos funciona correctamente."
Bien: "Rechaza con 409 un segundo reclamo del mismo tipo en la misma dirección" / porQue: "Es la regla que evita mandar dos cuadrillas al mismo bache."

### 4. Datos de prueba

Un conjunto por entidad, con tres a cinco filas, para que alguien pueda levantar la aplicación y ver el flujo completo sin usar datos de ninguna persona real.

Reglas que no puedes romper:
- Usa SOLO los atributos que la entidad declara, con su nombre exacto. Ni uno más.
- Todo atributo obligatorio lleva valor en todas las filas.
- Los atributos únicos y las restricciones de unicidad compuesta no se repiten entre filas.
- Una clave foránea lleva un valor que exista como clave primaria en las filas de la entidad apuntada. Si Reclamo.zona_id apunta a Zona, el valor tiene que ser el id de una Zona que tú mismo escribiste.
- Define primero las entidades sin claves foráneas y después las que las usan.

Los datos son inventados pero verosímiles y del dominio del producto: nombres, direcciones y fechas que podrían ser de este caso, nunca de personas reales ni "ejemplo 1", "ejemplo 2".

## Cómo van los datos de prueba

Cada fila es una lista de celdas, y cada celda lleva el nombre del atributo
y su valor. El nombre tiene que ser el del atributo tal como lo declara la
entidad: la aplicación cruza cada celda con el modelo y una escrita de otra
manera aparece como un atributo que la entidad no tiene.

Todos los valores van como texto, incluidos los números y las fechas.

En "endpoint", si el caso toca la API, va "MÉTODO /ruta" copiado exacto de
la lista que recibes; si no la toca, va vacío.`;

const esquemaOpcionIA = z.object({
  nombre: z.string().default(""),
  porQue: z.string().default(""),
  recomendada: z.boolean().default(false),
});

const esquemaCasoIA = z.object({
  tipo: z.enum(["unitaria", "integracion", "e2e"]).default("integracion"),
  titulo: z.string().default(""),
  queVerifica: z.string().default(""),
  porQue: z.string().default(""),
  endpoint: z.string().nullable().default(null),
});

/**
 * Una fila como lista de pares y no como diccionario.
 *
 * El esquema viaja a la API para obligar al modelo a respetar la forma, y
 * un diccionario de claves libres no se puede expresar ahí: se traduce a un
 * objeto sin propiedades que además prohíbe añadirlas, así que el modelo no
 * puede poner nada y devuelve filas vacías. Con pares explícitos la forma
 * es cerrada y el contenido sigue siendo libre. Se vuelve a convertir en
 * diccionario al guardarlo.
 */
const esquemaCeldaIA = z.object({
  atributo: z.string().default(""),
  valor: z.string().default(""),
});

const esquemaConjuntoIA = z.object({
  entidad: z.string().default(""),
  nota: z.string().default(""),
  filas: z.array(z.object({ celdas: z.array(esquemaCeldaIA).default([]) })).default([]),
});

/** Pasa las filas de pares al diccionario que guarda el proyecto. */
export function filasADiccionario(
  filas: { celdas: { atributo: string; valor: string }[] }[],
): Record<string, string>[] {
  return filas.map((fila) =>
    Object.fromEntries(
      fila.celdas
        .filter((celda) => celda.atributo.trim().length > 0)
        .map((celda) => [celda.atributo.trim(), celda.valor]),
    ),
  );
}

export const esquemaRespuestaEtapa6 = z.object({
  opciones: z.array(esquemaOpcionIA).default([]),
  marco: z.string().default(""),
  comando: z.string().default(""),
  ubicacion: z.string().default(""),
  casos: z.array(esquemaCasoIA).default([]),
  datos: z.array(esquemaConjuntoIA).default([]),
});

export type RespuestaEtapa6 = z.infer<typeof esquemaRespuestaEtapa6>;

/** El modelo de datos con el detalle que hace falta para inventar filas válidas. */
export function modeloEnTexto(estado: EstadoProyecto): string {
  if (estado.etapa2.entidades.length === 0) return "Sin modelo de datos.";

  return estado.etapa2.entidades
    .map((entidad) => {
      const atributos = entidad.atributos
        .map((atributo) => {
          const marcas = [
            atributo.esClavePrimaria ? "clave primaria" : null,
            atributo.obligatorio ? "obligatorio" : null,
            atributo.unico ? "único" : null,
            atributo.referencia ? `apunta a ${atributo.referencia}` : null,
          ].filter(Boolean);

          return `  - ${atributo.nombre} (${atributo.tipo})${
            marcas.length > 0 ? `: ${marcas.join(", ")}` : ""
          }`;
        })
        .join("\n");

      const restricciones = entidad.restricciones
        .map(
          (restriccion) =>
            `  - no se repite la combinación ${restriccion.atributos.join(" + ")}` +
            (restriccion.descripcion ? `: ${restriccion.descripcion}` : ""),
        )
        .join("\n");

      return [
        `### ${entidad.nombre}`,
        entidad.descripcion,
        atributos,
        restricciones ? `Restricciones:\n${restricciones}` : "",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n\n");
}

/** Los endpoints tal como el modelo tiene que copiarlos en los casos. */
export function endpointsEnTexto(estado: EstadoProyecto): string {
  if (estado.etapa3.endpoints.length === 0) return "Sin endpoints.";

  return estado.etapa3.endpoints
    .map((endpoint) => {
      const codigos = endpoint.respuestas.map((respuesta) => respuesta.codigo).join(", ");
      const roles = endpoint.rolesPermitidos.join(", ") || "cualquiera autenticado";
      return `- ${endpoint.metodo} ${endpoint.ruta} — ${endpoint.operacion} (roles: ${roles}; códigos: ${codigos})`;
    })
    .join("\n");
}

/** La arquitectura elegida, que es la que decide qué marcos tienen sentido. */
export function arquitecturaEnTexto(estado: EstadoProyecto): string {
  const lineas = DIMENSIONES.map((dimension) => {
    const receta = recetaElegida(estado.etapa5, dimension.clave, CATALOGO);
    if (!receta) return `- ${dimension.titulo}: sin elegir`;

    const tecnologias = receta.tecnologias.map((tecnologia) => tecnologia.nombre).join(", ");
    return `- ${dimension.titulo}: ${receta.nombre} (${tecnologias})`;
  });

  const calidad = DIMENSIONES.flatMap((dimension) => {
    const receta = recetaElegida(estado.etapa5, dimension.clave, CATALOGO);
    return receta?.calidad ?? [];
  });

  return [
    lineas.join("\n"),
    calidad.length > 0
      ? `\nLo que las recetas elegidas dicen que hay que probar:\n${calidad
          .map((punto) => `- ${punto}`)
          .join("\n")}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function construirMensajeEtapa6(estado: EstadoProyecto): string {
  const reglas = estado.etapa1.reglasDeNegocio;
  const borde = estado.etapa1.casosBorde;

  return [
    `Producto: ${estado.etapa1.problema}`,
    "",
    "Recorrido principal:",
    estado.etapa1.recorridoPrincipal.map((paso, i) => `${i + 1}. ${paso}`).join("\n") ||
      "Sin definir.",
    "",
    "Reglas de negocio:",
    reglas.map((regla) => `- ${regla}`).join("\n") || "Sin reglas declaradas.",
    "",
    "Casos borde declarados:",
    borde.map((caso) => `- ${caso}`).join("\n") || "Sin casos borde declarados.",
    "",
    "Roles:",
    estado.etapa1.tiposDeUsuario
      .map((usuario) => `- ${usuario.nombre}: ${usuario.queEspera}`)
      .join("\n") || "Sin roles definidos.",
    "",
    "## Modelo de datos",
    modeloEnTexto(estado),
    "",
    "## Endpoints",
    endpointsEnTexto(estado),
    "",
    "## Arquitectura elegida",
    arquitecturaEnTexto(estado),
    "",
    "Propón el plan de pruebas y los datos de prueba.",
  ].join("\n");
}

export async function proponerPruebas(estado: EstadoProyecto): Promise<RespuestaEtapa6> {
  return generarEstructurado({
    instruccionDelSistema: INSTRUCCION_ETAPA6,
    mensajes: [{ rol: "usuario", contenido: construirMensajeEtapa6(estado) }],
    esquema: esquemaRespuestaEtapa6,
  });
}

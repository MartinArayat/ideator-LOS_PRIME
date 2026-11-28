import "server-only";
import { z } from "zod";
import type { EstadoProyecto } from "@/lib/proyectos/estado";
import { CATALOGO, recetasDe } from "@/lib/proyectos/catalogo-arquitectura";
import { DIMENSIONES, type ClaveDimension } from "@/lib/proyectos/etapa5";
import { decisiones } from "@/lib/proyectos/certeza";
import { generarEstructurado } from "./proveedor";
import { resumirEtapa1 } from "./etapa2";

/**
 * Etapa 5: recomendación de arquitectura.
 *
 * El catálogo es fijo y la composición la valida el servidor. Lo único que se
 * le pide al modelo es lo que ningún código puede deducir: cuál de las recetas
 * calza con ESTE producto y por qué, en palabras del caso y no del manual.
 */

export const INSTRUCCION_ETAPA5 = `Eres casAIdea, un arquitecto de software que recomienda cómo construir un producto ya definido.

No inventas tecnologías: eliges de un catálogo cerrado que te entregan. Tu trabajo es decidir cuál de las recetas disponibles calza con este producto en particular, y explicar por qué.

## Cómo eliges

Eliges UNA receta por cada dimensión: base de datos, backend, frontend y operación.

Cada receta trae "usar cuando" y "evitar cuando". Léelas contra lo que sabes del producto: quiénes lo usan, dónde lo usan, qué reglas de negocio hay, qué restricciones técnicas declaró el equipo. La respuesta correcta casi siempre está escrita ahí.

Señales que importan y que suelen decidir:
- Reglas que no se pueden romper, como combinaciones que no se repiten, piden una base que las haga cumplir.
- Gente trabajando fuera de una oficina, en terreno o sin señal, cambia el frontend y la operación.
- Un equipo chico con una sola aplicación web no necesita dos proyectos separados.
- Exigencias sobre dónde viven los datos descartan las plataformas administradas.
- Lo que el equipo ya sabe hacer pesa: una receta que nadie del equipo domina es una receta mala.

## Las justificaciones

Una justificación por dimensión, de dos o tres frases, que cumpla estas tres condiciones:

1. Nombra algo concreto de ESTE producto: una regla, un rol, una restricción, un número.
2. Dice qué pasaría si se eligiera otra cosa.
3. No usa frases que servirían para cualquier proyecto. "Es escalable y moderno" no explica nada.

Mal: "PostgreSQL es una base robusta y ampliamente usada en la industria."
Bien: "La regla de que un vecino no puede tener dos solicitudes abiertas del mismo tipo en la misma dirección necesita que la base la haga cumplir. Con una base documental esa regla queda solo en el código, y cualquier error la deja pasar."

Si para alguna dimensión la definición no alcanza para decidir, igual eliges la más razonable y lo dices en la justificación: "con lo definido no hay señales fuertes; se elige X porque…".

## El ajuste

Por cada dimensión das además un "ajuste" de 0 a 100: qué tan bien calza la receta elegida con ESTE producto.

No es una nota de calidad de la tecnología. PostgreSQL no vale 95 por ser PostgreSQL. Mide cuántas señales del producto empujan hacia esa receta y cuántas empujan en contra:

- 90 a 100: hay señales claras a favor y ninguna en contra. La decisión se toma sola.
- 70 a 89: hay señales a favor, y alguna en contra que no es grave.
- 50 a 69: no hay señales fuertes en ninguna dirección. Se elige la más razonable.
- Bajo 50: ninguna receta del catálogo calza bien con lo que este producto necesita, y se elige la menos mala.

Un ajuste bajo no es un fracaso: es información. Dice que el catálogo se queda corto para este caso y que conviene revisar la decisión a mano.

## Las señales

Por cada dimensión, entre dos y cuatro señales. Cada una es una frase corta que nombra algo concreto de ESTE producto y nada más.

Mal: "necesita escalabilidad", "es una aplicación web moderna".
Bien: "la regla de que no se repite sala + bloque", "hay funcionarios trabajando en terreno", "tres roles con permisos distintos", "el equipo ya usa TypeScript".

Son las que sustentan el número. Si no puedes nombrar dos señales concretas, el ajuste no puede pasar de 69.

## El identificador de la receta

"receta" lleva el identificador exacto de una receta del catálogo de esa
dimensión. Nunca un nombre, nunca uno de otra dimensión, nunca uno que no
esté en la lista: la aplicación lo busca tal cual y descarta el que no
encuentra, así que una dimensión queda sin recomendación.`;

const esquemaEleccion = z.object({
  receta: z.string().default(""),
  justificacion: z.string().default(""),
  /** De 0 a 100: qué tan bien calza con este producto. */
  ajuste: z.number().default(0),
  /** Lo del producto que sustenta ese número. Entre dos y cuatro. */
  senales: z.array(z.string()).default([]),
});

export const esquemaRespuestaEtapa5 = z.object({
  datos: esquemaEleccion.prefault({}),
  backend: esquemaEleccion.prefault({}),
  frontend: esquemaEleccion.prefault({}),
  operacion: esquemaEleccion.prefault({}),
});

export type RespuestaEtapa5 = z.infer<typeof esquemaRespuestaEtapa5>;

/** El catálogo, escrito para que el modelo pueda compararlo contra el producto. */
export function catalogoEnTexto(): string {
  return DIMENSIONES.map((dimension) => {
    const recetas = recetasDe(dimension.clave)
      .map(
        (receta) =>
          `- id: ${receta.id}\n` +
          `  nombre: ${receta.nombre}\n` +
          `  qué es: ${receta.descripcion}\n` +
          `  usar cuando: ${receta.usarCuando}\n` +
          `  evitar cuando: ${receta.evitarCuando}\n` +
          `  tecnologías: ${receta.tecnologias.map((t) => t.nombre).join(", ")}`,
      )
      .join("\n");

    return `## ${dimension.titulo} (dimensión "${dimension.clave}")\n${recetas}`;
  }).join("\n\n");
}

/** Lo que define la arquitectura y no estaba en el resumen del producto. */
function contextoTecnico(estado: EstadoProyecto): string {
  const pantallas = estado.etapa4.pantallas.length;
  const endpoints = estado.etapa3.endpoints.length;
  const entidades = estado.etapa2.entidades.length;
  const restricciones = estado.etapa2.entidades.flatMap((entidad) => entidad.restricciones);

  return [
    `Tamaño: ${entidades} entidades, ${endpoints} endpoints, ${pantallas} pantallas.`,
    restricciones.length > 0
      ? `Reglas que la base debe hacer cumplir: ${restricciones
          .map((restriccion) => restriccion.descripcion || restriccion.atributos.join(" + "))
          .join(" / ")}`
      : "No hay restricciones de unicidad en el modelo de datos.",
    `Roles con permisos distintos: ${
      estado.etapa1.tiposDeUsuario.map((usuario) => usuario.nombre).join(", ") || "sin definir"
    }`,
  ].join("\n");
}

export function construirMensajeEtapa5(estado: EstadoProyecto): string {
  return [
    "Definición del producto:",
    resumirEtapa1(estado.etapa1, decisiones(estado)),
    "",
    "Lo que ya se especificó:",
    contextoTecnico(estado),
    "",
    "Catálogo de recetas disponibles:",
    catalogoEnTexto(),
    "",
    "Elige una receta por dimensión. Justifica cada elección con este producto, "+
      "dale su ajuste de 0 a 100 y nombra las señales que lo sustentan.",
  ].join("\n");
}

/** Descarta un identificador que el modelo haya inventado o puesto en otra dimensión. */
export function recetaValida(dimension: ClaveDimension, id: string): string | null {
  const receta = CATALOGO.find((otra) => otra.id === id.trim());
  return receta && receta.dimension === dimension ? receta.id : null;
}

export async function recomendarArquitectura(
  estado: EstadoProyecto,
): Promise<RespuestaEtapa5> {
  return generarEstructurado({
    instruccionDelSistema: INSTRUCCION_ETAPA5,
    mensajes: [{ rol: "usuario", contenido: construirMensajeEtapa5(estado) }],
    esquema: esquemaRespuestaEtapa5,
  });
}

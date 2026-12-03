import { describe, expect, it } from "vitest";
import {
  arquitecturaAprobable,
  dimensionesListas,
  dimensionPendiente,
  avisosDeLaArquitectura,
  buscarOpcion,
  DIMENSIONES,
  leerEtapa5,
  opcionesDe,
  problemasDeLaArquitectura,
  recetaElegida,
} from "./etapa5";

/**
 * Las opciones las genera el agente para cada producto, así que las pruebas
 * se las inventan. Antes venían de un catálogo del repositorio y había que
 * probar el catálogo; ahora lo que hay que probar es qué hace el código con
 * lo que le entreguen, que es lo que de verdad puede variar.
 */
function opcion(
  dimension: "datos" | "backend" | "frontend" | "operacion",
  id: string,
  nombre: string,
  extra: Record<string, unknown> = {},
) {
  return { id, dimension, nombre, usarCuando: "a", evitarCuando: "b", ...extra };
}

const OPCIONES = [
  opcion("datos", "d1", "PostgreSQL", { familia: "relacional", ajuste: 90, recomendada: true }),
  opcion("datos", "d2", "MongoDB", { familia: "documental", ajuste: 40 }),
  opcion("backend", "b1", "Next.js", { ajuste: 85, recomendada: true }),
  opcion("backend", "b2", "Express sobre documentos", {
    familiasDeDatos: ["documental"],
    ajuste: 55,
  }),
  opcion("frontend", "f1", "Next.js App Router", { ajuste: 80, recomendada: true }),
  opcion("operacion", "o1", "Plataforma administrada", { ajuste: 75, recomendada: true }),
];

function etapa5(seleccion: Record<string, string | null>, extra: Record<string, unknown> = {}) {
  return leerEtapa5({
    opciones: OPCIONES,
    recomendadas: { datos: "d1", backend: "b1", frontend: "f1", operacion: "o1" },
    seleccion,
    ...extra,
  });
}

const COHERENTE = { datos: "d1", backend: "b1", frontend: "f1", operacion: "o1" };

describe("las opciones propuestas", () => {
  it("se agrupan por dimensión", () => {
    expect(opcionesDe(etapa5(COHERENTE), "datos").map((una) => una.id)).toEqual(["d1", "d2"]);
    expect(opcionesDe(etapa5(COHERENTE), "frontend").map((una) => una.id)).toEqual(["f1"]);
  });

  it("vienen de mejor a peor ajuste, no en el orden en que las propuso", () => {
    // Arrange: la de ajuste 40 se registró antes que la de 90.
    const desordenadas = leerEtapa5({
      opciones: [
        opcion("datos", "baja", "Una", { ajuste: 40 }),
        opcion("datos", "alta", "Otra", { ajuste: 90 }),
      ],
    });

    // Act + Assert
    expect(opcionesDe(desordenadas, "datos").map((una) => una.id)).toEqual(["alta", "baja"]);
  });

  it("una sin ajuste queda al final, no primera", () => {
    const mezcladas = leerEtapa5({
      opciones: [
        opcion("datos", "sin", "Sin nota"),
        opcion("datos", "con", "Con nota", { ajuste: 10 }),
      ],
    });

    expect(opcionesDe(mezcladas, "datos").map((una) => una.id)).toEqual(["con", "sin"]);
  });

  it("buscar una que no existe devuelve nada, no revienta", () => {
    expect(buscarOpcion(etapa5(COHERENTE), "inventada")).toBeNull();
    expect(buscarOpcion(etapa5(COHERENTE), null)).toBeNull();
  });
});

describe("la opción elegida", () => {
  it("se encuentra por su identificador", () => {
    expect(recetaElegida(etapa5(COHERENTE), "datos")?.nombre).toBe("PostgreSQL");
  });

  it("no se devuelve si pertenece a otra dimensión", () => {
    // Arrange: alguien dejó una opción de datos en la casilla del backend.
    const cruzada = etapa5({ ...COHERENTE, backend: "d1" });

    // Assert
    expect(recetaElegida(cruzada, "backend")).toBeNull();
  });
});

describe("problemas de la arquitectura", () => {
  it("una arquitectura completa y coherente se puede aprobar", () => {
    expect(problemasDeLaArquitectura(etapa5(COHERENTE))).toEqual([]);
    expect(arquitecturaAprobable(etapa5(COHERENTE))).toBe(true);
  });

  it("reclama cada dimensión sin elegir", () => {
    const vacia = etapa5({ datos: null, backend: null, frontend: null, operacion: null });

    expect(problemasDeLaArquitectura(vacia)).toHaveLength(DIMENSIONES.length);
  });

  it("reclama una opción que ya no está entre las propuestas", () => {
    // Pasa si se vuelve a proponer y la elegida de antes desapareció.
    const huerfana = etapa5({ ...COHERENTE, datos: "d9" });

    expect(problemasDeLaArquitectura(huerfana)[0]).toContain("ya no está entre las propuestas");
  });

  it("bloquea un backend de documentos sobre una base relacional", () => {
    // Arrange: las dos son razonables por separado.
    const incompatible = etapa5({ ...COHERENTE, backend: "b2" });

    // Act
    const problemas = problemasDeLaArquitectura(incompatible);

    // Assert: es el error que nadie nota hasta que intenta construirlo.
    expect(problemas).toHaveLength(1);
    expect(problemas[0]).toContain("no se sostienen");
    expect(arquitecturaAprobable(incompatible)).toBe(false);
  });

  it("no bloquea ese mismo backend sobre la base que sí espera", () => {
    const coherente = etapa5({ ...COHERENTE, datos: "d2", backend: "b2" });

    expect(problemasDeLaArquitectura(coherente)).toEqual([]);
  });

  it("una opción que funciona con cualquier familia no choca con ninguna", () => {
    const conMongo = etapa5({ ...COHERENTE, datos: "d2" });

    // b1 no declara familias, así que sirve con las dos.
    expect(problemasDeLaArquitectura(conMongo)).toEqual([]);
  });
});

describe("avisos", () => {
  it("dice cuándo el equipo se apartó de la recomendación", () => {
    const apartada = etapa5({ ...COHERENTE, datos: "d2" });

    expect(avisosDeLaArquitectura(apartada)[0]).toContain("PostgreSQL");
  });

  it("avisa cuando una dimensión trae una sola opción: no hubo qué comparar", () => {
    const avisos = avisosDeLaArquitectura(etapa5(COHERENTE));

    // frontend y operación tienen una sola alternativa en este fixture.
    expect(avisos.filter((aviso) => aviso.includes("una sola opción"))).toHaveLength(2);
  });

  it("no avisa de nada cuando se sigue la recomendación y hubo alternativas", () => {
    const soloDatos = leerEtapa5({
      opciones: OPCIONES.filter((una) => una.dimension === "datos"),
      recomendadas: { datos: "d1" },
      seleccion: { datos: "d1" },
    });

    expect(avisosDeLaArquitectura(soloDatos)).toEqual([]);
  });
});

describe("proponer de a una dimensión", () => {
  it("la pendiente es la primera sin opciones", () => {
    // Arrange: ya están datos y backend.
    const aMedias = leerEtapa5({
      opciones: OPCIONES.filter((una) => ["datos", "backend"].includes(una.dimension)),
    });

    // Act + Assert
    expect(dimensionPendiente(aMedias)).toBe("frontend");
    expect(dimensionesListas(aMedias)).toBe(2);
  });

  it("sin nada propuesto, la primera es datos", () => {
    expect(dimensionPendiente(leerEtapa5({}))).toBe("datos");
    expect(dimensionesListas(leerEtapa5({}))).toBe(0);
  });

  it("con las cuatro hechas no queda ninguna pendiente", () => {
    // Esto es lo que apaga el botón: ya no hay nada que pedirle al agente.
    expect(dimensionPendiente(etapa5(COHERENTE))).toBeNull();
    expect(dimensionesListas(etapa5(COHERENTE))).toBe(4);
  });
});

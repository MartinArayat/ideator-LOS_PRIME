import { describe, expect, test } from "vitest";
import { leerEtapa5, puntajeDeArquitectura } from "./etapa5";

function opcion(
  dimension: "datos" | "backend" | "frontend" | "operacion",
  id: string,
  ajuste: number | null,
) {
  return { id, dimension, nombre: id, ajuste };
}

/** Una propuesta completa con una opción elegida por dimensión. */
function etapa5(ajustes: Record<string, number | null>, cambios = {}) {
  const opciones = Object.entries(ajustes).map(([dimension, ajuste]) =>
    opcion(dimension as "datos", dimension, ajuste),
  );

  const seleccion = Object.fromEntries(Object.keys(ajustes).map((d) => [d, d]));

  return leerEtapa5({ opciones, recomendadas: seleccion, seleccion, ...cambios });
}

describe("el ajuste de la arquitectura elegida", () => {
  test("es el promedio de las cuatro dimensiones", () => {
    // Arrange
    const propuesta = etapa5({ datos: 90, backend: 80, frontend: 70, operacion: 60 });

    // Act
    const puntaje = puntajeDeArquitectura(propuesta);

    // Assert
    expect(puntaje.total).toBe(75);
    expect(puntaje.medidas).toBe(4);
    expect(puntaje.sinMedir).toEqual([]);
  });

  test("redondea en vez de arrastrar decimales a la pantalla", () => {
    expect(
      puntajeDeArquitectura(etapa5({ datos: 90, backend: 85, frontend: 85, operacion: 85 }))
        .total,
    ).toBe(86);
  });

  test("una etapa vacía no tiene puntaje", () => {
    const puntaje = puntajeDeArquitectura(leerEtapa5({}));

    expect(puntaje.total).toBeNull();
    expect(puntaje.medidas).toBe(0);
    expect(puntaje.sinMedir).toHaveLength(4);
  });
});

describe("cuando el equipo elige otra opción", () => {
  test("el número sigue a lo elegido, porque cada alternativa trae su nota", () => {
    // Arrange: el agente recomendó la de 95 y el equipo prefirió la de 60.
    const propuesta = leerEtapa5({
      opciones: [
        opcion("datos", "recomendada", 95),
        opcion("datos", "otra", 60),
        opcion("backend", "b", 80),
        opcion("frontend", "f", 80),
        opcion("operacion", "o", 80),
      ],
      recomendadas: { datos: "recomendada", backend: "b", frontend: "f", operacion: "o" },
      seleccion: { datos: "otra", backend: "b", frontend: "f", operacion: "o" },
    });

    // Act
    const puntaje = puntajeDeArquitectura(propuesta);

    // Assert: 75 y no 85. Antes esa dimensión quedaba sin medir, porque solo
    // se puntuaba la recomendación.
    expect(puntaje.total).toBe(75);
    expect(puntaje.medidas).toBe(4);
    expect(puntaje.sinMedir).toEqual([]);
  });
});

describe("dimensiones sin nota", () => {
  test("una dimensión sin elegir no cuenta y se nombra", () => {
    const propuesta = etapa5({ datos: 80, backend: 80, frontend: 80 });

    const puntaje = puntajeDeArquitectura(propuesta);
    expect(puntaje.total).toBe(80);
    expect(puntaje.sinMedir).toEqual(["operacion"]);
  });

  test("una opción elegida sin ajuste tampoco cuenta", () => {
    const propuesta = etapa5({ datos: null, backend: 80, frontend: 80, operacion: 80 });

    const puntaje = puntajeDeArquitectura(propuesta);
    expect(puntaje.total).toBe(80);
    expect(puntaje.medidas).toBe(3);
    expect(puntaje.sinMedir).toEqual(["datos"]);
  });
});

describe("el rango", () => {
  test("un ajuste fuera de 0 a 100 se descarta solo, sin llevarse el resto", () => {
    // Arrange: un 140 guardado por error.
    const propuesta = leerEtapa5({
      opciones: [opcion("datos", "d", 140)],
      seleccion: { datos: "d" },
    });

    // Assert: se pierde la nota y nada más. Sin el «catch» del esquema, la
    // lectura de la etapa entera fallaría y se irían también las opciones.
    expect(propuesta.opciones).toHaveLength(1);
    expect(propuesta.opciones[0].ajuste).toBeNull();
    expect(puntajeDeArquitectura(propuesta).total).toBeNull();
  });

  test("cero es un ajuste válido, no un valor ausente", () => {
    const propuesta = leerEtapa5({
      opciones: [opcion("datos", "d", 0)],
      seleccion: { datos: "d" },
    });

    expect(puntajeDeArquitectura(propuesta).total).toBe(0);
    expect(puntajeDeArquitectura(propuesta).medidas).toBe(1);
  });
});

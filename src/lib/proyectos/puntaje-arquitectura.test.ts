import { describe, expect, test } from "vitest";
import { leerEtapa5, puntajeDeArquitectura } from "./etapa5";

/** Una recomendación completa, con el equipo de acuerdo en las cuatro. */
function recomendada(ajustes: Record<string, number | null>, cambios = {}) {
  const recetas = {
    datos: "datos-postgres",
    backend: "backend-next",
    frontend: "frontend-next",
    operacion: "operacion-vercel",
  };

  return leerEtapa5({
    recomendadas: recetas,
    seleccion: recetas,
    ajustes,
    ...cambios,
  });
}

describe("el ajuste de la recomendación completa", () => {
  test("es el promedio de las cuatro dimensiones", () => {
    // Arrange
    const etapa5 = recomendada({ datos: 90, backend: 80, frontend: 70, operacion: 60 });

    // Act
    const puntaje = puntajeDeArquitectura(etapa5);

    // Assert
    expect(puntaje.total).toBe(75);
    expect(puntaje.medidas).toBe(4);
    expect(puntaje.sinMedir).toEqual([]);
  });

  test("redondea en vez de arrastrar decimales a la pantalla", () => {
    const etapa5 = recomendada({ datos: 90, backend: 85, frontend: 85, operacion: 85 });
    expect(puntajeDeArquitectura(etapa5).total).toBe(86);
  });

  test("sin ninguna dimensión medida no inventa un total", () => {
    const etapa5 = recomendada({
      datos: null,
      backend: null,
      frontend: null,
      operacion: null,
    });

    const puntaje = puntajeDeArquitectura(etapa5);
    expect(puntaje.total).toBeNull();
    expect(puntaje.medidas).toBe(0);
  });

  test("una etapa vacía no tiene puntaje", () => {
    expect(puntajeDeArquitectura(leerEtapa5({})).total).toBeNull();
  });
});

describe("cuando el equipo elige otra receta", () => {
  test("esa dimensión deja de contar: el número puntuaba lo recomendado", () => {
    // Arrange: el modelo puntuó PostgreSQL con 95 y el equipo eligió MongoDB.
    const etapa5 = recomendada(
      { datos: 95, backend: 80, frontend: 80, operacion: 80 },
      {
        seleccion: {
          datos: "datos-mongodb",
          backend: "backend-next",
          frontend: "frontend-next",
          operacion: "operacion-vercel",
        },
      },
    );

    // Act
    const puntaje = puntajeDeArquitectura(etapa5);

    // Assert: 95 habla de una receta que ya no está sobre la mesa.
    expect(puntaje.total).toBe(80);
    expect(puntaje.medidas).toBe(3);
    expect(puntaje.sinMedir).toEqual(["datos"]);
  });

  test("si cambia las cuatro, no queda nada que promediar", () => {
    const etapa5 = recomendada(
      { datos: 95, backend: 95, frontend: 95, operacion: 95 },
      {
        seleccion: {
          datos: "datos-mongodb",
          backend: "backend-express-mongo",
          frontend: "frontend-react-vite",
          operacion: "operacion-contenedores",
        },
      },
    );

    const puntaje = puntajeDeArquitectura(etapa5);
    expect(puntaje.total).toBeNull();
    expect(puntaje.sinMedir).toHaveLength(4);
  });
});

describe("el rango", () => {
  test("un ajuste fuera de 0 a 100 no se guarda", () => {
    // Arrange: el esquema acota lo que entra, venga de donde venga.
    const etapa5 = leerEtapa5({
      recomendadas: { datos: "datos-postgres" },
      seleccion: { datos: "datos-postgres" },
      ajustes: { datos: 140 },
    });

    // Assert: se descarta ese valor y nada más. Sin esto, un número mal
    // guardado se llevaría por delante las recetas elegidas.
    expect(etapa5.ajustes.datos).toBeNull();
    expect(etapa5.seleccion.datos).toBe("datos-postgres");
    expect(puntajeDeArquitectura(etapa5).total).toBeNull();
  });

  test("cero es un ajuste válido, no un valor ausente", () => {
    const etapa5 = leerEtapa5({
      recomendadas: { datos: "datos-postgres" },
      seleccion: { datos: "datos-postgres" },
      ajustes: { datos: 0 },
    });

    expect(puntajeDeArquitectura(etapa5).total).toBe(0);
    expect(puntajeDeArquitectura(etapa5).medidas).toBe(1);
  });
});

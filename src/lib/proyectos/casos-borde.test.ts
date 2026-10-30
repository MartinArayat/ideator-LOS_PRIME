import { describe, expect, it } from "vitest";
import { situacionesCubiertas, siguienteSituacion } from "./casos-borde";

describe("situacionesCubiertas", () => {
  it("no cuenta una respuesta genérica como varias situaciones distintas", () => {
    // La respuesta con la que la segunda corrida municipal cerró la sección.
    const genericas = ["Mensaje claro y no perder lo escrito"];

    expect(situacionesCubiertas(genericas).length).toBeLessThan(4);
  });

  it("reconoce las situaciones cuando se respondieron una por una", () => {
    const casos = [
      "Si falta la dirección, el reclamo queda sin zona esperando al operador",
      "Si el rol no tiene permiso, no ve la opción de cerrar",
      "Si el folio no existe, se muestra que no se encontró",
      "Si la fecha viene en un formato inválido, se avisa al escribirla",
    ];

    expect(situacionesCubiertas(casos).length).toBeGreaterThanOrEqual(4);
  });
});

describe("siguienteSituacion", () => {
  it("parte por la primera situación cuando no hay nada registrado", () => {
    expect(siguienteSituacion([]).clave).toBe("faltaInformacion");
  });

  it("salta a la situación que todavía nadie respondió", () => {
    const casos = ["Si falta la dirección, queda sin zona"];

    expect(siguienteSituacion(casos).clave).not.toBe("faltaInformacion");
  });
});

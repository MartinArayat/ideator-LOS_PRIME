import { describe, expect, it } from "vitest";
import { describirCambio } from "./historial";

describe("describirCambio", () => {
  it("nombra el proyecto creado", () => {
    expect(describirCambio("proyecto_creado", { nombre: "Agenda médica" })).toBe(
      "creó el proyecto «Agenda médica»",
    );
  });

  it("indica a quién se invitó y con qué rol", () => {
    expect(
      describirCambio("miembro_invitado", { email: "pablo@uai.cl", rol: "editor" }),
    ).toBe("invitó a pablo@uai.cl como editor");
  });

  it("avisa cuántos bloqueantes dejó un avance de la etapa 1", () => {
    expect(
      describirCambio("etapa1_actualizada", {
        resumen: "Se registró el problema",
        bloqueantes: 2,
      }),
    ).toBe("avanzó la etapa 1: Se registró el problema · 2 bloqueantes");
  });

  it("usa singular cuando hay un solo bloqueante", () => {
    expect(describirCambio("etapa1_actualizada", { bloqueantes: 1 })).toBe(
      "avanzó la etapa 1 · 1 bloqueante",
    );
  });

  it("no rompe cuando el detalle viene vacío", () => {
    expect(describirCambio("miembro_invitado", {})).toBe("invitó a alguien");
    expect(describirCambio("accion_desconocida", {})).toBe("accion_desconocida");
  });

  it("dice de qué dimensión es cada propuesta de arquitectura", () => {
    // Son cuatro entradas, una por dimensión. Sin el nombre, las cuatro
    // decían exactamente lo mismo y el historial no servía de nada.
    expect(describirCambio("arquitectura_recomendada", { recetas: 3, dimension: "datos" })).toBe(
      "propuso 3 opciones para la base de datos",
    );
    expect(
      describirCambio("arquitectura_recomendada", { recetas: 2, dimension: "operacion" }),
    ).toBe("propuso 2 opciones para la operación");
  });

  it("una entrada vieja sin dimensión sigue leyéndose", () => {
    expect(describirCambio("arquitectura_recomendada", { recetas: 12 })).toBe(
      "propuso 12 opciones de arquitectura",
    );
  });
});

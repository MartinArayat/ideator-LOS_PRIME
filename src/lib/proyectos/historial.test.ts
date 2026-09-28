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
});

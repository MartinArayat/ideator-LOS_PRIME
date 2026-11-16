import { describe, expect, it } from "vitest";
import { leerEstado } from "@/lib/proyectos/estado";
import type { Decision } from "@/lib/proyectos/certeza";
import { resumirEtapa1 } from "./etapa2";

const etapa1 = leerEstado({
  etapa1: { problema: "Los reclamos se pierden", contexto: "Municipalidad" },
}).etapa1;

const decision = (parcial: Partial<Decision>): Decision => ({
  pregunta: "¿Una cuadrilla atiende solo su zona?",
  porQueImporta: "Cambia la cardinalidad",
  situacion: "respondida",
  respuesta: "Solo su zona, no se cruzan",
  ...parcial,
});

describe("resumirEtapa1", () => {
  it("manda las decisiones que el equipo tomó", () => {
    // Viven en su propia lista: si la etapa 1 no las copió a las reglas de
    // negocio, el modelo de datos nunca se enteraba.
    const resumen = resumirEtapa1(etapa1, [decision({})]);

    expect(resumen).toContain("Solo su zona, no se cruzan");
  });

  it("no manda las que quedaron sin responder ni las descartadas", () => {
    const resumen = resumirEtapa1(etapa1, [
      decision({ situacion: "sin responder", respuesta: null }),
      decision({ situacion: "descartada", respuesta: null }),
    ]);

    expect(resumen).not.toContain("Decisiones que tomó el equipo");
  });
});

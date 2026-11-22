import { describe, expect, it } from "vitest";
import { leerEstado } from "./estado";
import { revisarProyecto } from "./revision";

describe("revisarProyecto", () => {
  it("un proyecto nuevo no está listo y lista lo que falta", () => {
    const revision = revisarProyecto(leerEstado({}));

    expect(revision.listoParaGenerar).toBe(false);
    expect(revision.hallazgos.some((h) => h.texto.includes("Falta definir"))).toBe(true);
    expect(revision.etapas).toHaveLength(6);
  });

  it("informa las decisiones bloqueantes sin resolver", () => {
    const estado = leerEstado({
      bloqueantes: [
        {
          id: "b1",
          pregunta: "¿Quién agenda la hora?",
          porQueBloquea: "Cambia los permisos",
          respuesta: null,
          resuelta: false,
        },
      ],
    });

    expect(revisarProyecto(estado).hallazgos).toContainEqual(
      expect.objectContaining({
        texto: expect.stringContaining("¿Quién agenda la hora?"),
        bloquea: true,
      }),
    );
  });

  it("la arquitectura sin definir impide generar los documentos", () => {
    // Mientras no estuvo implementada era solo un aviso. Ahora que existe, un
    // proyecto sin arquitectura generaria un documento de arquitectura vacio,
    // y el enunciado pide los dos.
    const aviso = revisarProyecto(leerEstado({})).hallazgos.find(
      (hallazgo) => hallazgo.origen === "Etapa 5",
    );

    expect(aviso?.bloquea).toBe(true);
  });

  it("resume el avance de cada etapa", () => {
    const estado = leerEstado({
      etapa1: {
        problema: "Un problema",
        contexto: "Un contexto",
        situacionAMejorar: "Algo que mejorar",
      },
      etapa2: { entidades: [{ nombre: "Hora", atributos: [] }] },
    });

    const revision = revisarProyecto(estado);

    expect(revision.etapas[0].resumen).toBe("1 de 8 secciones definidas");
    expect(revision.etapas[1].resumen).toContain("1 entidades");
  });
});

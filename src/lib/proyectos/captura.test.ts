import { describe, expect, it } from "vitest";
import { leerEstado } from "./estado";
import { capturarRespuesta, separarEnElementos } from "./captura";

const vacia = leerEstado({}).etapa1;

describe("separarEnElementos", () => {
  it("separa por líneas cuando hay varias", () => {
    expect(separarEnElementos("Agendar hora\nVer mis horas")).toEqual([
      "Agendar hora",
      "Ver mis horas",
    ]);
  });

  it("separa por frases cuando viene todo seguido", () => {
    const texto =
      "Si el paciente no tiene teléfono, se avisa a la secretaria. Si WhatsApp falla, se reintenta.";

    expect(separarEnElementos(texto)).toEqual([
      "Si el paciente no tiene teléfono, se avisa a la secretaria",
      "Si WhatsApp falla, se reintenta",
    ]);
  });
});

describe("capturarRespuesta", () => {
  it("guarda la respuesta en una sección de texto", () => {
    const resultado = capturarRespuesta(vacia, "problema", "Los pacientes faltan a sus horas");

    expect(resultado.problema).toBe("Los pacientes faltan a sus horas");
  });

  it("guarda la respuesta como lista en las secciones que lo son", () => {
    const resultado = capturarRespuesta(
      vacia,
      "casosBorde",
      "Si no hay teléfono se avisa. Si WhatsApp falla se reintenta.",
    );

    expect(resultado.casosBorde).toHaveLength(2);
  });

  it("no pisa lo que ya estaba definido", () => {
    const previa = { ...vacia, problema: "Ya definido" };
    const resultado = capturarRespuesta(previa, "problema", "Otra cosa");

    expect(resultado.problema).toBe("Ya definido");
    // Pasa al siguiente campo vacío de la misma sección.
    expect(resultado.contexto).toBe("Otra cosa");
  });

  it("ignora respuestas demasiado cortas", () => {
    expect(capturarRespuesta(vacia, "problema", "ok").problema).toBe("");
  });
});

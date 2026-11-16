import { describe, expect, it } from "vitest";
import { leerEstado } from "./estado";
import {
  capturarRespuesta,
  esEncabezado,
  esNoRespuesta,
  separarEnElementos,
} from "./captura";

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

describe("esEncabezado", () => {
  it("reconoce los títulos que la gente pega junto a su respuesta", () => {
    expect(esEncabezado("Reglas de negocio")).toBe(true);
    expect(esEncabezado("Casos borde:")).toBe(true);
    expect(esEncabezado("RESULTADOS ESPERADOS")).toBe(true);
  });

  it("no descarta contenido real", () => {
    expect(esEncabezado("No se puede agendar con menos de 2 horas")).toBe(false);
    expect(esEncabezado("Reglas de negocio claras para el equipo")).toBe(false);
  });
});

describe("separarEnElementos con encabezados", () => {
  it("descarta la línea del título y conserva el contenido", () => {
    // El caso real: el usuario pegó el bloque completo con su encabezado.
    const texto = [
      "Reglas de negocio",
      "Una solicitud se asigna automáticamente a la zona",
      "Una solicitud cerrada no se puede reabrir",
    ].join("\n");

    expect(separarEnElementos(texto)).toEqual([
      "Una solicitud se asigna automáticamente a la zona",
      "Una solicitud cerrada no se puede reabrir",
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

describe("esNoRespuesta", () => {
  it("reconoce las respuestas que no deciden nada", () => {
    expect(esNoRespuesta("No sé")).toBe(true);
    expect(esNoRespuesta("da lo mismo")).toBe(true);
    expect(esNoRespuesta("Después lo vemos.")).toBe(true);
  });

  it("no descarta contenido real", () => {
    expect(esNoRespuesta("No se puede agendar sin RUT")).toBe(false);
    expect(esNoRespuesta("Ninguna solicitud se cierra sin respuesta")).toBe(false);
  });
});

describe("capturarRespuesta con respuestas vacías de contenido", () => {
  it("no registra una sección cuando el usuario no decidió nada", () => {
    // El caso real: la sección quedaba cubierta, el avance subía y la etapa 1
    // se podía cerrar con "no sé" como requisito funcional.
    const resultado = capturarRespuesta(vacia, "requisitos", "No sé");

    expect(resultado.requisitosFuncionales).toEqual([]);
    expect(resultado.reglasDeNegocio).toEqual([]);
  });

  it("descarta la línea sin contenido y conserva el resto", () => {
    const texto = ["Una solicitud se asigna a la zona", "no sé", "No se puede reabrir"].join("\n");

    expect(separarEnElementos(texto)).toEqual([
      "Una solicitud se asigna a la zona",
      "No se puede reabrir",
    ]);
  });
});

import { describe, expect, it } from "vitest";
import { leerEstado } from "./estado";
import { construirDocumentoProducto } from "./documento-producto";
import { construirDocumentoArquitectura } from "./documento-arquitectura";

/**
 * Los dos documentos salen de la aplicación y los lee alguien más —una persona
 * o la IA que vaya a implementar—. Tienen que decir de dónde vienen.
 */
describe("los documentos declaran que los generó una IA", () => {
  const estado = leerEstado({});

  it("el del producto lo dice", () => {
    const documento = construirDocumentoProducto("Proyecto", estado, {
      resumenEjecutivo: "",
      propuestaDeValor: "",
    });

    expect(documento).toContain("Generado con inteligencia artificial");
    expect(documento).toContain("Puede contener errores");
  });

  it("el de arquitectura lo dice", () => {
    const documento = construirDocumentoArquitectura("Proyecto", estado);

    expect(documento).toContain("Generado con inteligencia artificial");
    expect(documento).toContain("Puede contener errores");
  });
});

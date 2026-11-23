import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { aJsonSchema, proveedorActivo } from "./proveedor";
import { esquemaRespuestaEtapa1 } from "./etapa1";

describe("proveedorActivo", () => {
  const original = process.env.LLM_PROVIDER;

  afterEach(() => {
    if (original === undefined) delete process.env.LLM_PROVIDER;
    else process.env.LLM_PROVIDER = original;
  });

  it("reconoce los cinco proveedores", () => {
    for (const proveedor of ["vertex", "gemini", "claude", "local", "azure"] as const) {
      process.env.LLM_PROVIDER = proveedor;
      expect(proveedorActivo()).toBe(proveedor);
    }
  });

  it("un valor mal escrito cae en Claude en vez de dejar la app sin modelo", () => {
    process.env.LLM_PROVIDER = "gemmini";

    expect(proveedorActivo()).toBe("claude");
  });

  it("sin variable configurada, también cae en Claude", () => {
    delete process.env.LLM_PROVIDER;

    expect(proveedorActivo()).toBe("claude");
  });
});

describe("aJsonSchema", () => {
  it("traduce un esquema simple", () => {
    const esquema = z.object({ nombre: z.string(), edad: z.number() });

    expect(aJsonSchema(esquema)).toMatchObject({
      type: "object",
      properties: { nombre: { type: "string" }, edad: { type: "number" } },
    });
  });

  it("traduce el esquema de la etapa 1 con sus campos principales", () => {
    const generado = aJsonSchema(esquemaRespuestaEtapa1) as {
      properties: Record<string, unknown>;
    };

    expect(Object.keys(generado.properties)).toEqual(
      expect.arrayContaining(["etapa1", "preguntaSiguiente", "bloqueantes", "resumen"]),
    );
  });
});

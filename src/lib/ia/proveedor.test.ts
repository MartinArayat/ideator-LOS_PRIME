import { describe, expect, it } from "vitest";
import { z } from "zod";
import { aJsonSchema } from "./proveedor";
import { esquemaRespuestaEtapa1 } from "./etapa1";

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

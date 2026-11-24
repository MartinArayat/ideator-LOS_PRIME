import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { aJsonSchema, modeloDeVertex, proveedorActivo } from "./proveedor";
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

  it("tolera espacios, comillas y mayúsculas, que es lo que deja el copiar y pegar", () => {
    for (const escrito of ["  vertex ", '"vertex"', "'vertex'", "VERTEX", " Vertex "]) {
      process.env.LLM_PROVIDER = escrito;
      expect(proveedorActivo()).toBe("vertex");
    }
  });

  it("un valor que no existe lo dice, en vez de caer en otro proveedor", () => {
    process.env.LLM_PROVIDER = "gemmini";

    // Caía en Claude en silencio y el error hablaba de la llave de Anthropic,
    // que mandaba a buscar el problema donde no estaba.
    expect(() => proveedorActivo()).toThrowError(/gemmini/);
  });

  it("sin variable configurada no es un error: vale el de siempre", () => {
    delete process.env.LLM_PROVIDER;

    expect(proveedorActivo()).toBe("claude");
  });

  it("una variable vacía se trata como no configurada", () => {
    process.env.LLM_PROVIDER = "   ";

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

describe("limpieza de las variables de entorno", () => {
  const original = process.env.VERTEX_MODEL;

  afterEach(() => {
    if (original === undefined) delete process.env.VERTEX_MODEL;
    else process.env.VERTEX_MODEL = original;
  });

  it("un espacio delante del modelo no llega a la URL", () => {
    // Pasó de verdad: con " google/gemini-4-carbon" el servicio respondió 400
    // quejándose de una ruta mal formada, que no se parece en nada a su causa.
    process.env.VERTEX_MODEL = " google/gemini-4-carbon";

    expect(modeloDeVertex()).toBe("google/gemini-4-carbon");
  });

  it("las comillas tampoco", () => {
    process.env.VERTEX_MODEL = '"google/gemini-4-carbon"';

    expect(modeloDeVertex()).toBe("google/gemini-4-carbon");
  });

  it("una variable vacía usa el valor por defecto", () => {
    process.env.VERTEX_MODEL = "   ";

    expect(modeloDeVertex()).toBe("google/gemini-4-carbon");
  });
});

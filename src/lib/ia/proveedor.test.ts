import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { aJsonSchema, modeloDeClaude, proveedorActivo } from "./proveedor";
import { esquemaRespuestaEtapa1 } from "./etapa1";

describe("proveedorActivo", () => {
  const original = process.env.LLM_PROVIDER;

  afterEach(() => {
    if (original === undefined) delete process.env.LLM_PROVIDER;
    else process.env.LLM_PROVIDER = original;
  });

  it("reconoce los dos proveedores", () => {
    for (const proveedor of ["claude", "local"] as const) {
      process.env.LLM_PROVIDER = proveedor;
      expect(proveedorActivo()).toBe(proveedor);
    }
  });

  it("tolera espacios, comillas y mayúsculas, que es lo que deja el copiar y pegar", () => {
    for (const escrito of ["  claude ", '"claude"', "'claude'", "CLAUDE", " Claude "]) {
      process.env.LLM_PROVIDER = escrito;
      expect(proveedorActivo()).toBe("claude");
    }
  });

  it("un valor que no existe lo dice, en vez de caer en otro proveedor", () => {
    process.env.LLM_PROVIDER = "cloude";

    // Caía en Claude en silencio y el error hablaba de la llave de Anthropic,
    // que mandaba a buscar el problema donde no estaba.
    expect(() => proveedorActivo()).toThrowError(/cloude/);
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
  const original = process.env.ANTHROPIC_MODEL;

  afterEach(() => {
    if (original === undefined) delete process.env.ANTHROPIC_MODEL;
    else process.env.ANTHROPIC_MODEL = original;
  });

  it("un espacio delante del modelo no llega a la petición", () => {
    // Pasó de verdad con otro proveedor: un espacio invisible en una caja de
    // texto daba un error del servicio sobre una ruta mal formada.
    process.env.ANTHROPIC_MODEL = " claude-sonnet-5-5";

    expect(modeloDeClaude()).toBe("claude-sonnet-5-5");
  });

  it("las comillas tampoco", () => {
    process.env.ANTHROPIC_MODEL = '"claude-haiku-5-5"';

    expect(modeloDeClaude()).toBe("claude-haiku-5-5");
  });

  it("una variable vacía usa el valor por defecto", () => {
    process.env.ANTHROPIC_MODEL = "   ";

    expect(modeloDeClaude()).toBe("claude-sonnet-5-5");
  });
});

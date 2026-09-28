import { describe, expect, it } from "vitest";
import { leerEstado } from "@/lib/proyectos/estado";
import { construirMensajes, esquemaRespuestaEtapa1 } from "./etapa1";

describe("etapa 1", () => {
  it("le pasa al modelo el estado actual y el último mensaje", () => {
    const estado = leerEstado({
      etapa1: { problema: "Las pymes pierden facturas" },
      conversacion: [
        { rol: "usuario", contenido: "Quiero una app de facturas", fecha: "2026-09-28" },
        { rol: "asistente", contenido: "¿Quiénes la usarán?", fecha: "2026-09-28" },
      ],
    });

    const mensajes = construirMensajes(estado, "Contadores de pymes");

    expect(mensajes[0].contenido).toContain("Las pymes pierden facturas");
    expect(mensajes.at(-1)).toEqual({
      rol: "usuario",
      contenido: "Contadores de pymes",
    });
  });

  it("acepta una respuesta bien formada del modelo", () => {
    const resultado = esquemaRespuestaEtapa1.safeParse({
      etapa1: { problema: "Un problema" },
      preguntaSiguiente: "¿Quiénes son los usuarios?",
      bloqueantes: [],
      resumen: "Se registró el problema",
    });

    expect(resultado.success).toBe(true);
  });

  it("rechaza una respuesta sin los campos obligatorios", () => {
    const resultado = esquemaRespuestaEtapa1.safeParse({ texto: "bla bla" });

    expect(resultado.success).toBe(false);
  });
});

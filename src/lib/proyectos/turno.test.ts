import { describe, expect, it } from "vitest";
import { leerEstado } from "./estado";
import { mensajeDelAsistente, normalizarBloqueantes } from "./turno";

const bloqueante = (parcial: Partial<Parameters<typeof normalizarBloqueantes>[0][0]>) => ({
  id: "b",
  pregunta: "¿Una pregunta?",
  porQueBloquea: "Porque cambia el modelo",
  respuesta: null,
  resuelta: false,
  ...parcial,
});

describe("normalizarBloqueantes", () => {
  it("descarta los que no explican por qué bloquean", () => {
    const lista = normalizarBloqueantes([
      bloqueante({ porQueBloquea: "   " }),
      bloqueante({ pregunta: "¿Válida?" }),
    ]);

    expect(lista).toHaveLength(1);
    expect(lista[0].pregunta).toBe("¿Válida?");
  });

  it("elimina duplicados y conserva la versión resuelta", () => {
    const lista = normalizarBloqueantes([
      bloqueante({ id: "1", pregunta: "¿Repetida?" }),
      bloqueante({ id: "2", pregunta: "¿repetida?", resuelta: true, respuesta: "Sí" }),
    ]);

    expect(lista).toHaveLength(1);
    expect(lista[0].resuelta).toBe(true);
  });

  it("mantiene como máximo tres pendientes", () => {
    const lista = normalizarBloqueantes([
      bloqueante({ id: "1", pregunta: "¿Uno?" }),
      bloqueante({ id: "2", pregunta: "¿Dos?" }),
      bloqueante({ id: "3", pregunta: "¿Tres?" }),
      bloqueante({ id: "4", pregunta: "¿Cuatro?" }),
    ]);

    expect(lista.filter((p) => !p.resuelta)).toHaveLength(3);
  });
});

describe("mensajeDelAsistente", () => {
  const etapa1Vacia = leerEstado({}).etapa1;

  it("usa la pregunta del modelo cuando existe", () => {
    expect(mensajeDelAsistente("¿Quiénes la usarán?", etapa1Vacia, [])).toBe(
      "¿Quiénes la usarán?",
    );
  });

  it("nunca deja la burbuja vacía si el modelo no preguntó nada", () => {
    const mensaje = mensajeDelAsistente("   ", etapa1Vacia, []);

    expect(mensaje.length).toBeGreaterThan(0);
    expect(mensaje).toContain("falta definir");
  });

  it("prioriza el bloqueante pendiente por sobre las secciones faltantes", () => {
    const mensaje = mensajeDelAsistente(null, etapa1Vacia, [
      {
        id: "b1",
        pregunta: "¿Un paciente puede tener varios médicos?",
        porQueBloquea: "Cambia el modelo",
        respuesta: null,
        resuelta: false,
      },
    ]);

    expect(mensaje).toContain("varios médicos");
  });
});

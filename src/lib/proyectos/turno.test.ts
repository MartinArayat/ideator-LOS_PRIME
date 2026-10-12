import { describe, expect, it } from "vitest";
import { leerEstado } from "./estado";
import {
  limitarSeccionesNuevas,
  mensajeDelAsistente,
  normalizarBloqueantes,
  PREGUNTA_POR_SECCION,
} from "./turno";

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

  it("pregunta por su cuenta cuando el modelo no devuelve pregunta", () => {
    const mensaje = mensajeDelAsistente("   ", etapa1Vacia, []);

    expect(mensaje).toBe(PREGUNTA_POR_SECCION.problema);
  });

  it("continúa por la primera sección pendiente, no por el principio", () => {
    const etapa1 = leerEstado({
      etapa1: {
        problema: "Los pacientes faltan",
        contexto: "Clínica pequeña",
        tiposDeUsuario: [
          { nombre: "Paciente", caracteristicas: "Adulto", queEspera: "No faltar" },
        ],
      },
    }).etapa1;

    expect(mensajeDelAsistente(null, etapa1, [])).toBe(PREGUNTA_POR_SECCION.resultados);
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

describe("limitarSeccionesNuevas", () => {
  const vacia = leerEstado({}).etapa1;

  it("deja pasar un avance razonable de dos secciones", () => {
    const propuesta = leerEstado({
      etapa1: {
        problema: "Los pacientes olvidan sus horas",
        contexto: "Clínicas sin recordatorios",
        tiposDeUsuario: [
          { nombre: "Paciente", caracteristicas: "Adulto", queEspera: "No olvidar" },
        ],
      },
    }).etapa1;

    const resultado = limitarSeccionesNuevas(vacia, propuesta);

    expect(resultado.problema).toBe("Los pacientes olvidan sus horas");
    expect(resultado.tiposDeUsuario).toHaveLength(1);
  });

  it("descarta lo inventado cuando completa media etapa de una vez", () => {
    const propuesta = leerEstado({
      etapa1: {
        problema: "Los pacientes olvidan sus horas",
        contexto: "Clínicas sin recordatorios",
        tiposDeUsuario: [
          { nombre: "Paciente", caracteristicas: "Adulto", queEspera: "No olvidar" },
        ],
        resultadosEsperados: ["Inventado por el modelo"],
        recorridoPrincipal: ["Inventado"],
        reglasDeNegocio: ["Inventada"],
        casosBorde: ["Inventado"],
      },
    }).etapa1;

    const resultado = limitarSeccionesNuevas(vacia, propuesta);

    // Se conservan las dos primeras según el orden de la entrevista.
    expect(resultado.problema).toBe("Los pacientes olvidan sus horas");
    expect(resultado.tiposDeUsuario).toHaveLength(1);
    // El resto vuelve a estar vacío: habrá que preguntarlo.
    expect(resultado.resultadosEsperados).toEqual([]);
    expect(resultado.recorridoPrincipal).toEqual([]);
    expect(resultado.reglasDeNegocio).toEqual([]);
    expect(resultado.casosBorde).toEqual([]);
  });

  it("no toca lo que ya estaba cubierto en turnos anteriores", () => {
    const previa = leerEstado({
      etapa1: { problema: "Ya definido", contexto: "Ya definido" },
    }).etapa1;
    const propuesta = leerEstado({
      etapa1: {
        problema: "Ya definido",
        contexto: "Ya definido",
        resultadosEsperados: ["Nuevo"],
        dentroDelMvp: ["Nuevo"],
      },
    }).etapa1;

    const resultado = limitarSeccionesNuevas(previa, propuesta);

    expect(resultado.resultadosEsperados).toEqual(["Nuevo"]);
    expect(resultado.dentroDelMvp).toEqual(["Nuevo"]);
  });
});

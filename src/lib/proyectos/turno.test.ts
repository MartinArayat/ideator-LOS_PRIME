import { describe, expect, it } from "vitest";
import { leerEstado } from "./estado";
import {
  fusionarBloqueantes,
  limitarSeccionesNuevas,
  normalizarBloqueantes,
  PREGUNTA_POR_SECCION,
  resolverPreguntado,
  siguienteMensaje,
} from "./turno";

const bloqueante = (parcial: Partial<Parameters<typeof normalizarBloqueantes>[0][0]>) => ({
  id: "b",
  pregunta: "¿Es esta una pregunta válida?",
  porQueBloquea: "Porque cambia el modelo",
  respuesta: null,
  resuelta: false,
  ...parcial,
});

describe("normalizarBloqueantes", () => {
  it("descarta los que no explican por qué bloquean", () => {
    const lista = normalizarBloqueantes([
      bloqueante({ porQueBloquea: "   " }),
      bloqueante({ pregunta: "¿Quién agenda la hora?" }),
    ]);

    expect(lista).toHaveLength(1);
    expect(lista[0].pregunta).toBe("¿Quién agenda la hora?");
  });

  it("descarta lo que no es una pregunta", () => {
    const lista = normalizarBloqueantes([
      bloqueante({ pregunta: "Se necesita una aplicación que recuerde las horas." }),
      bloqueante({ pregunta: "¿Quién puede cancelar una hora agendada?" }),
    ]);

    expect(lista).toHaveLength(1);
    expect(lista[0].pregunta).toContain("cancelar");
  });

  it("elimina duplicados y conserva la versión resuelta", () => {
    const lista = normalizarBloqueantes([
      bloqueante({ id: "1", pregunta: "¿Es una pregunta repetida?" }),
      bloqueante({ id: "2", pregunta: "¿es una pregunta repetida?", resuelta: true, respuesta: "Sí" }),
    ]);

    expect(lista).toHaveLength(1);
    expect(lista[0].resuelta).toBe(true);
  });

  it("mantiene como máximo tres pendientes", () => {
    const lista = normalizarBloqueantes([
      bloqueante({ id: "1", pregunta: "¿Es la pregunta uno?" }),
      bloqueante({ id: "2", pregunta: "¿Es la pregunta dos?" }),
      bloqueante({ id: "3", pregunta: "¿Es la pregunta tres?" }),
      bloqueante({ id: "4", pregunta: "¿Es la pregunta cuatro?" }),
    ]);

    expect(lista.filter((p) => !p.resuelta)).toHaveLength(3);
  });
});

describe("siguienteMensaje", () => {
  const etapa1Vacia = leerEstado({}).etapa1;
  const pendiente = {
    id: "b1",
    pregunta: "¿Un paciente puede tener varios médicos?",
    porQueBloquea: "Cambia el modelo",
    respuesta: null,
    resuelta: false,
  };

  it("usa la pregunta del modelo cuando existe", () => {
    const { mensaje, bloqueantePreguntado } = siguienteMensaje(
      "¿Quiénes la usarán?",
      etapa1Vacia,
      [],
    );

    expect(mensaje).toBe("¿Quiénes la usarán?");
    expect(bloqueantePreguntado).toBeNull();
  });

  it("pregunta por su cuenta cuando el modelo no devuelve pregunta", () => {
    expect(siguienteMensaje("   ", etapa1Vacia, []).mensaje).toBe(
      PREGUNTA_POR_SECCION.problema,
    );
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

    expect(siguienteMensaje(null, etapa1, []).mensaje).toBe(
      PREGUNTA_POR_SECCION.resultados,
    );
  });

  it("prioriza el bloqueante pendiente e informa cuál preguntó", () => {
    const { mensaje, bloqueantePreguntado } = siguienteMensaje(
      "¿Otra pregunta?",
      etapa1Vacia,
      [pendiente],
    );

    expect(mensaje).toContain("varios médicos");
    expect(bloqueantePreguntado).toBe("b1");
  });
});

describe("resolverPreguntado", () => {
  const pendiente = {
    id: "b1",
    pregunta: "¿Es esta una pregunta válida?",
    porQueBloquea: "Porque sí",
    respuesta: null,
    resuelta: false,
  };

  it("da por respondido el bloqueante que se preguntó", () => {
    const [resultado] = resolverPreguntado([pendiente], "b1", "Solo uno");

    expect(resultado.resuelta).toBe(true);
    expect(resultado.respuesta).toBe("Solo uno");
  });

  it("no toca nada si no se preguntó ninguno", () => {
    expect(resolverPreguntado([pendiente], null, "Da igual")).toEqual([pendiente]);
  });
});

describe("fusionarBloqueantes", () => {
  it("no reabre un bloqueante que el modelo vuelve a proponer", () => {
    const resuelto = {
      id: "b1",
      pregunta: "¿Quién agenda la hora?",
      porQueBloquea: "Cambia los permisos",
      respuesta: "La secretaria",
      resuelta: true,
    };
    const repetido = { ...resuelto, id: "b9", respuesta: null, resuelta: false };

    const resultado = fusionarBloqueantes([resuelto], [repetido]);

    expect(resultado).toHaveLength(1);
    expect(resultado[0].resuelta).toBe(true);
  });

  it("conserva los resueltos que el modelo dejó de mencionar", () => {
    const resuelto = {
      id: "b1",
      pregunta: "¿Quién agenda?",
      porQueBloquea: "Permisos",
      respuesta: "La secretaria",
      resuelta: true,
    };
    const nuevo = {
      id: "b2",
      pregunta: "¿Se puede cancelar?",
      porQueBloquea: "Cambia el flujo",
      respuesta: null,
      resuelta: false,
    };

    const resultado = fusionarBloqueantes([resuelto], [nuevo]);

    expect(resultado.map((p) => p.id)).toEqual(["b1", "b2"]);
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

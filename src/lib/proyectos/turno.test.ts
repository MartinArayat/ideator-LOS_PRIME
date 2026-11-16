import { describe, expect, it } from "vitest";
import { leerEstado } from "./estado";
import {
  fusionarBloqueantes,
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
        situacionAMejorar: "Que dejen de faltar",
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

describe("bloqueantes que no le tocan al cliente", () => {
  it("descarta las preguntas que piden elegir una tecnología", () => {
    // Caso real de la corrida municipal: la app le preguntó al funcionario
    // qué mecanismo técnico usar para obtener la zona desde la dirección.
    const resultado = normalizarBloqueantes([
      bloqueante({
        id: "b1",
        pregunta: "¿Qué mecanismo técnico debe usarse para obtener la zona a partir de la dirección?",
      }),
      bloqueante({
        id: "b2",
        pregunta: "¿El vecino crea la solicitud directo, o siempre entra por un funcionario?",
      }),
    ]);

    expect(resultado.map((p) => p.id)).toEqual(["b2"]);
  });
});

describe("resolverPreguntado con una no respuesta", () => {
  it("no cierra el bloqueante cuando el equipo no decidió nada", () => {
    // Antes desaparecía del banner y el documento lo daba por resuelto.
    const abierto = [
      bloqueante({ id: "b1", pregunta: "¿Debe funcionar sin conexión en terreno?" }),
    ];

    const resultado = resolverPreguntado(abierto, "b1", "no sé, después lo vemos");

    expect(resultado[0].resuelta).toBe(false);
    expect(resultado[0].respuesta).toBeNull();
  });

  it("sigue cerrando los que sí se respondieron", () => {
    const abierto = [
      bloqueante({ id: "b1", pregunta: "¿Debe funcionar sin conexión en terreno?" }),
    ];

    const resultado = resolverPreguntado(abierto, "b1", "No, solo con internet");

    expect(resultado[0].resuelta).toBe(true);
  });
});

describe("la sección que declara el modelo", () => {
  const etapa1Vacia2 = leerEstado({}).etapa1;

  it("guarda la sección declarada para capturar la respuesta en el mismo turno", () => {
    const { seccionPreguntada } = siguienteMensaje(
      "¿Quiénes van a usar la aplicación?",
      etapa1Vacia2,
      [],
      "usuarios",
    );

    expect(seccionPreguntada).toBe("usuarios");
  });

  it("ignora un nombre de sección que no existe", () => {
    const { seccionPreguntada } = siguienteMensaje(
      "¿Quiénes van a usar la aplicación?",
      etapa1Vacia2,
      [],
      "tipos_de_usuario",
    );

    expect(seccionPreguntada).toBeNull();
  });

  it("no captura en la sección cuando lo que se preguntó fue un bloqueante", () => {
    const pendiente2 = {
      id: "b1",
      pregunta: "¿Debe funcionar sin conexión en terreno?",
      porQueBloquea: "Cambia la arquitectura",
      respuesta: null,
      resuelta: false,
    };

    const { seccionPreguntada, bloqueantePreguntado } = siguienteMensaje(
      "¿Quiénes van a usar la aplicación?",
      etapa1Vacia2,
      [pendiente2],
      "usuarios",
    );

    expect(bloqueantePreguntado).toBe("b1");
    expect(seccionPreguntada).toBeNull();
  });
});

describe("la etapa terminada manda sobre la pregunta del modelo", () => {
  const completa = leerEstado({
    etapa1: {
      problema: "Los reclamos se pierden",
      contexto: "Municipalidad de 90 mil habitantes",
      situacionAMejorar: "Que no se pierda ninguno",
      tiposDeUsuario: [{ nombre: "Vecino", caracteristicas: "Reclama", queEspera: "Folio" }],
      resultadosEsperados: ["Ninguno sin responder"],
      dentroDelMvp: ["Registrar el reclamo"],
      recorridoPrincipal: ["Reclama", "Se asigna", "Se cierra"],
      requisitosFuncionales: ["Folio correlativo"],
      reglasDeNegocio: ["Una solicitud cerrada no se reabre"],
      restriccionesTecnicas: ["Computadores antiguos con Chrome"],
      casosBorde: [
        "Si falta la dirección queda sin zona",
        "Si el rol no tiene permiso no ve la opción",
        "Si el folio no existe se avisa que no se encontró",
        "Si el formato es inválido se avisa al escribir",
      ],
    },
  }).etapa1;

  it("no sigue preguntando después del 100%", () => {
    // En la corrida municipal preguntó por disponibilidad ya terminada la etapa.
    const { mensaje } = siguienteMensaje(
      "¿Existe algún requisito de disponibilidad mínima?",
      completa,
      [],
      "restricciones",
    );

    expect(mensaje).toContain("La etapa 1 está completa");
  });
});

describe("la pregunta de respaldo de los casos borde", () => {
  it("pregunta por la situación pendiente, no por los errores en general", () => {
    const etapa1 = leerEstado({
      etapa1: { casosBorde: ["Si falta la dirección queda sin zona"] },
    }).etapa1;

    const { mensaje } = siguienteMensaje(null, etapa1, []);

    expect(mensaje).not.toContain("algo sale mal");
  });
});

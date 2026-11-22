import { describe, expect, test } from "vitest";
import {
  aplicarCascada,
  cambioLaDefinicion,
  etapasQueSeDesactualizan,
  listarEtapas,
} from "./cascada";
import { estadoInicial, type Etapa1 } from "./estado";

function definicion(cambios: Partial<Etapa1> = {}): Etapa1 {
  return { ...estadoInicial().etapa1, problema: "Los reclamos se pierden", ...cambios };
}

/** Un proyecto con las cinco etapas hechas y los documentos generados. */
function proyectoTerminado() {
  const estado = estadoInicial();
  return {
    ...estado,
    etapa1: definicion(),
    etapa2: { ...estado.etapa2, aprobado: true },
    etapa3: { ...estado.etapa3, aprobado: true },
    etapa4: { ...estado.etapa4, aprobado: true },
    etapa5: { ...estado.etapa5, aprobado: true },
    etapa6: { ...estado.etapa6, aprobado: true },
    documentos: {
      producto: "# Producto",
      arquitectura: "# Arquitectura",
      generadoEn: "2026-11-22T10:00:00.000Z",
    },
  };
}

describe("cambioLaDefinicion", () => {
  test("no detecta cambio cuando se guarda la sección sin tocar nada", () => {
    expect(cambioLaDefinicion(definicion(), definicion())).toBe(false);
  });

  test("detecta un texto distinto", () => {
    const antes = definicion({ problema: "Los reclamos se pierden" });
    const despues = definicion({ problema: "Los reclamos se duplican" });

    expect(cambioLaDefinicion(antes, despues)).toBe(true);
  });

  test("detecta que se agregó un requisito", () => {
    const antes = definicion({ requisitosFuncionales: ["Registrar reclamo"] });
    const despues = definicion({
      requisitosFuncionales: ["Registrar reclamo", "Asignar cuadrilla"],
    });

    expect(cambioLaDefinicion(antes, despues)).toBe(true);
  });

  test("detecta que cambió el orden del recorrido, porque el orden es el flujo", () => {
    const antes = definicion({ recorridoPrincipal: ["Recibe", "Asigna"] });
    const despues = definicion({ recorridoPrincipal: ["Asigna", "Recibe"] });

    expect(cambioLaDefinicion(antes, despues)).toBe(true);
  });

  test("detecta un tipo de usuario con otras características", () => {
    const usuario = { nombre: "Operador", caracteristicas: "Atiende", queEspera: "Rapidez" };
    const antes = definicion({ tiposDeUsuario: [usuario] });
    const despues = definicion({
      tiposDeUsuario: [{ ...usuario, caracteristicas: "Atiende el mesón" }],
    });

    expect(cambioLaDefinicion(antes, despues)).toBe(true);
  });

  test("ignora el indicador de completa, que se recalcula solo", () => {
    const antes = definicion({ completa: false });
    const despues = definicion({ completa: true });

    expect(cambioLaDefinicion(antes, despues)).toBe(false);
  });
});

describe("etapasQueSeDesactualizan", () => {
  test("en un proyecto recién creado no hay nada que desactualizar", () => {
    expect(etapasQueSeDesactualizan(estadoInicial())).toEqual([]);
  });

  test("lista las etapas aprobadas, en orden", () => {
    const afectadas = etapasQueSeDesactualizan(proyectoTerminado());

    expect(afectadas.map((etapa) => etapa.numero)).toEqual([2, 3, 4, 5, 6]);
    expect(afectadas[0].titulo).toBe("Modelo de datos");
  });

  test("una etapa generada pero sin aprobar no cuenta: no pierde nada", () => {
    const estado = estadoInicial();
    const conModelo = {
      ...estado,
      etapa2: { ...estado.etapa2, entidades: [], aprobado: false },
    };

    expect(etapasQueSeDesactualizan(conModelo)).toEqual([]);
  });

  test("solo desde la etapa aprobada hacia abajo", () => {
    const estado = estadoInicial();
    const soloModelo = { ...estado, etapa2: { ...estado.etapa2, aprobado: true } };

    expect(etapasQueSeDesactualizan(soloModelo).map((e) => e.numero)).toEqual([2]);
  });
});

describe("aplicarCascada", () => {
  test("quita la aprobación de las cinco etapas de abajo", () => {
    const despues = aplicarCascada(proyectoTerminado());

    expect(despues.etapa2.aprobado).toBe(false);
    expect(despues.etapa3.aprobado).toBe(false);
    expect(despues.etapa4.aprobado).toBe(false);
    expect(despues.etapa5.aprobado).toBe(false);
    expect(despues.etapa6.aprobado).toBe(false);
  });

  test("borra los documentos, porque se generaron con la definición anterior", () => {
    const despues = aplicarCascada(proyectoTerminado());

    expect(despues.documentos.producto).toBe("");
    expect(despues.documentos.arquitectura).toBe("");
    expect(despues.documentos.generadoEn).toBeNull();
  });

  test("conserva el trabajo hecho: desaprobar no es borrar", () => {
    const antes = proyectoTerminado();
    const conEntidades = {
      ...antes,
      etapa2: {
        ...antes.etapa2,
        entidades: [
          {
            nombre: "Reclamo",
            descripcion: "Un reclamo vecinal",
            atributos: [],
            restricciones: [],
          },
        ],
      },
    };

    const despues = aplicarCascada(conEntidades);

    expect(despues.etapa2.entidades).toHaveLength(1);
    expect(despues.etapa2.entidades[0].nombre).toBe("Reclamo");
  });

  test("no toca la etapa 1 ni la conversación", () => {
    const antes = proyectoTerminado();
    const despues = aplicarCascada(antes);

    expect(despues.etapa1).toEqual(antes.etapa1);
    expect(despues.conversacion).toEqual(antes.conversacion);
  });

  test("no modifica el estado que recibe", () => {
    const antes = proyectoTerminado();
    aplicarCascada(antes);

    expect(antes.etapa2.aprobado).toBe(true);
    expect(antes.documentos.producto).toBe("# Producto");
  });
});

describe("listarEtapas", () => {
  test("sin etapas no dice nada", () => {
    expect(listarEtapas([])).toBe("");
  });

  test("una sola etapa va sin conectores", () => {
    expect(listarEtapas([{ numero: 2, titulo: "Modelo de datos" }])).toBe(
      "la etapa 2 (Modelo de datos)",
    );
  });

  test("la última va con «y» y el resto con comas", () => {
    const frase = listarEtapas(etapasQueSeDesactualizan(proyectoTerminado()));

    expect(frase).toBe(
      "la etapa 2 (Modelo de datos), la etapa 3 (Backend y API), " +
        "la etapa 4 (Frontend), la etapa 5 (Arquitectura) y " +
        "la etapa 6 (Pruebas y datos)",
    );
  });
});

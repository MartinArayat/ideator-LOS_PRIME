import { describe, expect, test } from "vitest";
import { coberturaDePruebas, META, nombreRegla } from "./cobertura-pruebas";
import { leerEtapa2 } from "./etapa2";
import { leerEtapa3 } from "./etapa3";
import { leerEtapa4 } from "./etapa4";
import { leerEtapa6 } from "./etapa6";

const ETAPA2 = leerEtapa2({
  entidades: [
    {
      nombre: "Reserva",
      atributos: [{ nombre: "sala", tipo: "texto" }, { nombre: "bloque", tipo: "texto" }],
      restricciones: [{ atributos: ["sala", "bloque"], descripcion: "No se repite" }],
    },
    { nombre: "Sala", atributos: [{ nombre: "nombre", tipo: "texto" }] },
  ],
});

const ETAPA3 = leerEtapa3({
  endpoints: [
    { metodo: "GET", ruta: "/reservas" },
    { metodo: "POST", ruta: "/reservas" },
  ],
});

function etapa6(casos: unknown[], datos: unknown[] = []) {
  return leerEtapa6({ marco: "Vitest", comando: "npm test", casos, datos });
}

describe("cobertura de endpoints", () => {
  test("cuenta los que tienen al menos un caso", () => {
    // Arrange: dos endpoints, uno probado.
    const plan = etapa6([
      { tipo: "integracion", titulo: "Lista las reservas", endpoint: "GET /reservas" },
    ]);

    // Act
    const cobertura = coberturaDePruebas(plan, ETAPA2, ETAPA3);

    // Assert
    const medida = cobertura.medidas[0];
    expect(medida.cubiertos).toBe(1);
    expect(medida.total).toBe(2);
    expect(medida.porcentaje).toBe(50);
  });

  test("nombra los que quedaron sin probar, no solo cuántos son", () => {
    const plan = etapa6([
      { tipo: "integracion", titulo: "Lista", endpoint: "GET /reservas" },
    ]);

    expect(coberturaDePruebas(plan, ETAPA2, ETAPA3).medidas[0].faltantes).toEqual([
      "POST /reservas",
    ]);
  });

  test("no confunde dos rutas que solo se diferencian en el plural", () => {
    // Arrange: el caso prueba «/reserva» y el endpoint real es «/reservas».
    const etapa3 = leerEtapa3({ endpoints: [{ metodo: "GET", ruta: "/reservas" }] });
    const plan = etapa6([
      { tipo: "integracion", titulo: "Una reserva", endpoint: "GET /reserva" },
    ]);

    // Act
    const cobertura = coberturaDePruebas(plan, ETAPA2, etapa3);

    // Assert: son rutas distintas, así que no está cubierto.
    expect(cobertura.medidas[0].porcentaje).toBe(0);
  });

  test("da lo mismo cómo esté escrito el método o los espacios", () => {
    const plan = etapa6([
      { tipo: "integracion", titulo: "Lista", endpoint: "get   /reservas" },
    ]);

    expect(coberturaDePruebas(plan, ETAPA2, ETAPA3).medidas[0].cubiertos).toBe(1);
  });
});

describe("cobertura de datos de prueba", () => {
  test("una entidad sin filas no cuenta como cubierta", () => {
    // Arrange: el conjunto existe pero viene vacío.
    const plan = etapa6(
      [{ tipo: "unitaria", titulo: "Algo" }],
      [{ entidad: "Reserva", filas: [] }],
    );

    // Act
    const medida = coberturaDePruebas(plan, ETAPA2, ETAPA3).medidas[1];

    // Assert
    expect(medida.cubiertos).toBe(0);
    expect(medida.faltantes).toEqual(["Reserva", "Sala"]);
  });

  test("reconoce la entidad aunque el plural no coincida", () => {
    const plan = etapa6(
      [{ tipo: "unitaria", titulo: "Algo" }],
      [{ entidad: "Reservas", filas: [{ sala: "A", bloque: "1" }] }],
    );

    expect(coberturaDePruebas(plan, ETAPA2, ETAPA3).medidas[1].cubiertos).toBe(1);
  });
});

describe("reglas de negocio", () => {
  test("se da por mencionada si el caso nombra la entidad y un atributo", () => {
    const plan = etapa6([
      {
        tipo: "integracion",
        titulo: "No se puede crear dos veces la misma reserva",
        queVerifica: "Una sala no admite dos reservas en el mismo bloque",
      },
    ]);

    const medida = coberturaDePruebas(plan, ETAPA2, ETAPA3).medidas[2];
    expect(medida.cubiertos).toBe(1);
  });

  test("se declara aproximada, para que no decida si el plan está listo", () => {
    const medida = coberturaDePruebas(etapa6([]), ETAPA2, ETAPA3).medidas[2];
    expect(medida.exacta).toBe(false);
  });

  test("un producto sin reglas de unicidad no queda penalizado", () => {
    // Arrange: no hay ninguna restricción que cubrir.
    const sinReglas = leerEtapa2({ entidades: [{ nombre: "Nota", atributos: [] }] });

    // Act
    const medida = coberturaDePruebas(etapa6([]), sinReglas, ETAPA3).medidas[2];

    // Assert: cubrir cero de cero es no deber nada.
    expect(medida.porcentaje).toBe(100);
  });
});

describe("el veredicto", () => {
  test("la cobertura global es la de la medida más débil, no el promedio", () => {
    // Arrange: todos los endpoints probados, ninguna entidad con datos.
    const plan = etapa6([
      { tipo: "integracion", titulo: "Lista", endpoint: "GET /reservas" },
      { tipo: "integracion", titulo: "Crea", endpoint: "POST /reservas" },
    ]);

    // Act
    const cobertura = coberturaDePruebas(plan, ETAPA2, ETAPA3);

    // Assert: un plan sin datos con los que correr no está «al 50%».
    expect(cobertura.medidas[0].porcentaje).toBe(100);
    expect(cobertura.global).toBe(0);
    expect(cobertura.cumpleMeta).toBe(false);
  });

  test("la medida aproximada no arrastra el veredicto hacia abajo", () => {
    // Arrange: lo comprobable está completo y ninguna regla se menciona.
    const plan = etapa6(
      [
        { tipo: "integracion", titulo: "Lista", endpoint: "GET /reservas" },
        { tipo: "integracion", titulo: "Crea", endpoint: "POST /reservas" },
      ],
      [
        { entidad: "Reserva", filas: [{ sala: "A", bloque: "1" }] },
        { entidad: "Sala", filas: [{ nombre: "A" }] },
      ],
    );

    // Act
    const cobertura = coberturaDePruebas(plan, ETAPA2, ETAPA3);

    // Assert
    expect(cobertura.medidas[2].porcentaje).toBe(0);
    expect(cobertura.global).toBe(100);
    expect(cobertura.cumpleMeta).toBe(true);
  });

  test("sin plan no hay cobertura que informar", () => {
    const cobertura = coberturaDePruebas(etapa6([]), ETAPA2, ETAPA3);

    expect(cobertura.hayPlan).toBe(false);
    expect(cobertura.global).toBe(0);
    expect(cobertura.cumpleMeta).toBe(false);
  });

  test("la meta es la misma que el proyecto se exige a sí mismo", () => {
    expect(META).toBe(80);
  });
});

describe("reparto por tipo", () => {
  test("cuenta cada tipo por separado y deja en cero los que faltan", () => {
    const plan = etapa6([
      { tipo: "unitaria", titulo: "A" },
      { tipo: "unitaria", titulo: "B" },
      { tipo: "integracion", titulo: "C" },
    ]);

    expect(coberturaDePruebas(plan, ETAPA2, ETAPA3).reparto).toEqual([
      { tipo: "unitaria", titulo: "Unitaria", cuantos: 2 },
      { tipo: "integracion", titulo: "Integración", cuantos: 1 },
      { tipo: "e2e", titulo: "Extremo a extremo", cuantos: 0 },
    ]);
  });
});

describe("nombre de una regla", () => {
  test("junta la entidad y sus atributos para poder listarla", () => {
    expect(nombreRegla("Reserva", ["sala", "bloque"])).toBe("Reserva: sala + bloque");
  });
});

/**
 * El denominador de los endpoints.
 *
 * En el caso de salud, 111 de 148 endpoints eran CRUD que ninguna pantalla
 * llama, y medir contra ellos daba 7% a un plan que si cubria el producto.
 */
describe("endpoints que se miden", () => {
  const API = leerEtapa3({
    endpoints: [
      { metodo: "GET", ruta: "/perfiles/{id}/tomas", requiereAutenticacion: true },
      { metodo: "POST", ruta: "/tomas/{id}/tomado", requiereAutenticacion: true },
      { metodo: "GET", ruta: "/usuarios", requiereAutenticacion: true },
      { metodo: "DELETE", ruta: "/usuarios/{id}", requiereAutenticacion: true },
    ],
  });

  const PANTALLAS = leerEtapa4({
    pantallas: [
      {
        nombre: "Tomas del día",
        endpoints: ["GET /perfiles/{id}/tomas", "POST /tomas/{id}/tomado"],
      },
    ],
  });

  const UN_CASO = etapa6([
    { tipo: "integracion", titulo: "Marca Tomado una sola vez", endpoint: "POST /tomas/{id}/tomado" },
  ]);

  test("mide contra lo que alguna pantalla usa, no contra toda la API", () => {
    const medida = coberturaDePruebas(UN_CASO, ETAPA2, API, PANTALLAS).medidas[0];

    expect(medida.total).toBe(2);
    expect(medida.cubiertos).toBe(1);
    expect(medida.porcentaje).toBe(50);
    expect(medida.explicacion).toContain("2");
  });

  test("mide contra toda la API si todavía no hay pantallas", () => {
    const medida = coberturaDePruebas(UN_CASO, ETAPA2, API).medidas[0];

    expect(medida.total).toBe(4);
    expect(medida.explicacion).not.toContain("quedan fuera");
  });

  test("no deja el denominador en cero cuando ninguna pantalla calza", () => {
    const ajenas = leerEtapa4({
      pantallas: [{ nombre: "Otra", endpoints: ["GET /nada"] }],
    });

    expect(coberturaDePruebas(UN_CASO, ETAPA2, API, ajenas).medidas[0].total).toBe(4);
  });
});

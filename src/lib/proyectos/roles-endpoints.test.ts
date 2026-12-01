import { describe, expect, test } from "vitest";
import { leerEtapa3, type Endpoint } from "./etapa3";
import {
  aplicarRoles,
  cuantosSeAsignaron,
  endpointsSinRol,
  etiqueta,
} from "./roles-endpoints";

const ROLES = ["Estudiante", "Coordinador"];

function endpoints(crudos: Partial<Endpoint>[]): Endpoint[] {
  return leerEtapa3({ endpoints: crudos }).endpoints;
}

const API = endpoints([
  { metodo: "GET", ruta: "/reservas", requiereAutenticacion: true },
  { metodo: "DELETE", ruta: "/reservas/{id}", requiereAutenticacion: true },
  { metodo: "POST", ruta: "/sesiones", requiereAutenticacion: false },
  {
    metodo: "POST",
    ruta: "/reservas/{id}/confirmar",
    requiereAutenticacion: true,
    rolesPermitidos: ["Coordinador"],
  },
]);

describe("cuáles no dicen quién entra", () => {
  test("solo los que piden sesión y no declaran rol", () => {
    // Arrange: cuatro endpoints, uno público y uno que ya trae su rol.
    // Act
    const faltan = endpointsSinRol(API);

    // Assert
    expect(faltan.map(etiqueta)).toEqual(["GET /reservas", "DELETE /reservas/{id}"]);
  });

  test("un endpoint público no necesita rol: no pedir sesión ya lo dice", () => {
    const publicos = endpoints([
      { metodo: "POST", ruta: "/sesiones", requiereAutenticacion: false },
    ]);

    expect(endpointsSinRol(publicos)).toEqual([]);
  });
});

describe("aplicar lo que asignó el modelo", () => {
  test("completa solo los que estaban sin rol", () => {
    // Arrange
    const asignaciones = [
      { endpoint: "GET /reservas", roles: ["Estudiante", "Coordinador"] },
      { endpoint: "DELETE /reservas/{id}", roles: ["Coordinador"] },
    ];

    // Act
    const resultado = aplicarRoles(API, asignaciones, ROLES);

    // Assert
    expect(resultado[0].rolesPermitidos).toEqual(["Estudiante", "Coordinador"]);
    expect(resultado[1].rolesPermitidos).toEqual(["Coordinador"]);
  });

  test("no le cambia el rol a un endpoint que ya lo traía", () => {
    // Arrange: el modelo intenta reasignar uno que ya escribió con su rol.
    const asignaciones = [
      { endpoint: "POST /reservas/{id}/confirmar", roles: ["Estudiante"] },
    ];

    // Act
    const resultado = aplicarRoles(API, asignaciones, ROLES);

    // Assert: una segunda pasada no reabre lo que ya estaba decidido.
    expect(resultado[3].rolesPermitidos).toEqual(["Coordinador"]);
  });

  test("no le pone rol a un endpoint público", () => {
    const resultado = aplicarRoles(
      API,
      [{ endpoint: "POST /sesiones", roles: ["Estudiante"] }],
      ROLES,
    );

    expect(resultado[2].rolesPermitidos).toEqual([]);
  });

  test("traduce el plural al nombre que usa el proyecto", () => {
    // El modelo escribe «Coordinadores» y la etapa 1 dice «Coordinador».
    const resultado = aplicarRoles(
      API,
      [{ endpoint: "GET /reservas", roles: ["Coordinadores"] }],
      ROLES,
    );

    // Se guarda el nombre del proyecto: es el único que el resto reconoce.
    expect(resultado[0].rolesPermitidos).toEqual(["Coordinador"]);
  });

  test("descarta un rol que el proyecto no declaró", () => {
    const resultado = aplicarRoles(
      API,
      [{ endpoint: "GET /reservas", roles: ["Administrador"] }],
      ROLES,
    );

    expect(resultado[0].rolesPermitidos).toEqual([]);
  });

  test("se queda con los válidos aunque venga alguno inventado", () => {
    const resultado = aplicarRoles(
      API,
      [{ endpoint: "GET /reservas", roles: ["Administrador", "Estudiante"] }],
      ROLES,
    );

    expect(resultado[0].rolesPermitidos).toEqual(["Estudiante"]);
  });

  test("no repite un rol que venga dos veces escrito distinto", () => {
    const resultado = aplicarRoles(
      API,
      [{ endpoint: "GET /reservas", roles: ["Estudiante", "Estudiantes"] }],
      ROLES,
    );

    expect(resultado[0].rolesPermitidos).toEqual(["Estudiante"]);
  });

  test("ignora una etiqueta que no corresponde a ningún endpoint", () => {
    const resultado = aplicarRoles(
      API,
      [{ endpoint: "GET /inventado", roles: ["Estudiante"] }],
      ROLES,
    );

    expect(resultado).toEqual(API);
  });

  test("da lo mismo cómo esté escrito el método o los espacios", () => {
    const resultado = aplicarRoles(
      API,
      [{ endpoint: "get   /reservas", roles: ["Estudiante"] }],
      ROLES,
    );

    expect(resultado[0].rolesPermitidos).toEqual(["Estudiante"]);
  });

  test("sin asignaciones, la API queda igual", () => {
    expect(aplicarRoles(API, [], ROLES)).toEqual(API);
  });

  test("sin roles en el proyecto no se inventa ninguno", () => {
    const resultado = aplicarRoles(
      API,
      [{ endpoint: "GET /reservas", roles: ["Estudiante"] }],
      [],
    );

    expect(resultado[0].rolesPermitidos).toEqual([]);
  });
});

describe("el recuento", () => {
  test("cuenta solo los que pasaron de no tener rol a tenerlo", () => {
    const despues = aplicarRoles(
      API,
      [{ endpoint: "GET /reservas", roles: ["Estudiante"] }],
      ROLES,
    );

    expect(cuantosSeAsignaron(API, despues)).toBe(1);
  });

  test("sin cambios, no cuenta ninguno", () => {
    expect(cuantosSeAsignaron(API, API)).toBe(0);
  });
});

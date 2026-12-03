import { describe, expect, test } from "vitest";
import { leerEtapa3 } from "./etapa3";
import { pantallasDeLaApi, PANTALLA_LOGIN } from "./etapa4-pantallas";

function api(crudos: Record<string, unknown>[]) {
  return leerEtapa3({ endpoints: crudos });
}

const CRUD = api([
  { metodo: "POST", ruta: "/sesiones", requiereAutenticacion: false },
  {
    metodo: "GET",
    ruta: "/turnos",
    entidad: "Turno",
    requiereAutenticacion: true,
    rolesPermitidos: ["Ayudante", "Coordinador"],
  },
  {
    metodo: "GET",
    ruta: "/turnos/{id}",
    entidad: "Turno",
    requiereAutenticacion: true,
    rolesPermitidos: ["Ayudante", "Coordinador"],
  },
  {
    metodo: "POST",
    ruta: "/turnos",
    entidad: "Turno",
    requiereAutenticacion: true,
    rolesPermitidos: ["Coordinador"],
  },
]);

function buscar(nombre: string, etapa3 = CRUD) {
  return pantallasDeLaApi(etapa3).find((pantalla) => pantalla.nombre === nombre);
}

describe("quién ve cada pantalla derivada", () => {
  test("hereda los roles de los endpoints que consume", () => {
    // Arrange: listar lo pueden hacer los dos roles.
    // Act
    const listado = buscar("Listado de Turno");

    // Assert: antes quedaban todas sin rol y la etapa las agrupaba bajo
    // «Sin rol asignado», que con trece pantallas no informa nada.
    expect(listado?.rolesQueLaVen).toEqual(["Ayudante", "Coordinador"]);
  });

  test("un formulario que solo crea el coordinador lo ve solo él", () => {
    expect(buscar("Formulario de Turno")?.rolesQueLaVen).toEqual(["Coordinador"]);
  });

  test("no repite un rol que aparece en dos endpoints de la misma pantalla", () => {
    // El detalle consume el GET y el DELETE, y los dos nombran al coordinador.
    const conBorrado = api([
      {
        metodo: "GET",
        ruta: "/turnos/{id}",
        entidad: "Turno",
        requiereAutenticacion: true,
        rolesPermitidos: ["Coordinador"],
      },
      {
        metodo: "DELETE",
        ruta: "/turnos/{id}",
        entidad: "Turno",
        requiereAutenticacion: true,
        rolesPermitidos: ["Coordinador"],
      },
    ]);

    expect(buscar("Detalle de Turno", conBorrado)?.rolesQueLaVen).toEqual(["Coordinador"]);
  });

  test("si los endpoints no declaran rol, la pantalla tampoco lo inventa", () => {
    const sinRoles = api([
      { metodo: "GET", ruta: "/turnos", entidad: "Turno", requiereAutenticacion: true },
    ]);

    expect(buscar("Listado de Turno", sinRoles)?.rolesQueLaVen).toEqual([]);
  });
});

describe("la pantalla de inicio de sesión", () => {
  test("consume el endpoint por el que se entra", () => {
    // Sin esto, la etapa avisaba de que «POST /sesiones no lo usa ninguna
    // pantalla» con la pantalla de inicio de sesión ahí mismo en la lista.
    expect(buscar(PANTALLA_LOGIN)?.endpoints).toEqual(["POST /sesiones"]);
  });

  test("no se queda con un endpoint que pide sesión", () => {
    // Arrange: una ruta que se llama «auth» pero exige estar dentro.
    const rara = api([
      { metodo: "POST", ruta: "/auth/refresh", requiereAutenticacion: true },
      { metodo: "GET", ruta: "/turnos", entidad: "Turno", requiereAutenticacion: true },
    ]);

    // Assert: entrar es justamente lo que se hace sin sesión.
    expect(buscar(PANTALLA_LOGIN, rara)?.endpoints).toEqual([]);
  });

  test("sigue sin rol, porque se llega a ella antes de tener uno", () => {
    expect(buscar(PANTALLA_LOGIN)?.rolesQueLaVen).toEqual([]);
  });

  test("no aparece si ningún endpoint pide sesión", () => {
    const abierta = api([{ metodo: "GET", ruta: "/turnos", requiereAutenticacion: false }]);

    expect(buscar(PANTALLA_LOGIN, abierta)).toBeUndefined();
  });
});

import { describe, expect, test } from "vitest";
import { leerEtapa3 } from "./etapa3";
import {
  combinarPantallas,
  pantallasDeLaApi,
  PANTALLA_LOGIN,
} from "./etapa4-pantallas";
import type { Pantalla } from "./etapa4";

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

describe("los estados de cada pantalla", () => {
  test("una pantalla derivada trae las cinco situaciones", () => {
    // El enunciado las exige: carga, vacío, error, sin permiso y sesión
    // vencida. Para el CRUD las escribe el código, porque la respuesta no
    // depende del producto.
    const listado = buscar("Listado de Turno");

    expect(listado?.estados.map((estado) => estado.situacion)).toEqual([
      "carga",
      "vacio",
      "error",
      "sinPermiso",
      "sesionVencida",
    ]);
  });

  test("ninguna queda con el texto en blanco", () => {
    for (const pantalla of pantallasDeLaApi(CRUD)) {
      for (const estado of pantalla.estados) {
        expect(estado.queMuestra.length).toBeGreaterThan(0);
      }
    }
  });

  test("el listado distingue «no hay nada» de «el filtro no encontró nada»", () => {
    // Son dos cosas distintas y confundirlas manda a limpiar un filtro que
    // no existe, o a creer que falta cargar datos que nunca hubo.
    const vacio = buscar("Listado de Turno")?.estados.find(
      (estado) => estado.situacion === "vacio",
    );

    expect(vacio?.queMuestra).toContain("filtro");
  });

  test("el inicio de sesión no promete lo que no aplica", () => {
    const login = buscar(PANTALLA_LOGIN);
    const sinPermiso = login?.estados.find((e) => e.situacion === "sinPermiso");

    // Se llega a esta pantalla justamente antes de tener un rol.
    expect(sinPermiso?.queMuestra).toContain("No aplica");
  });

  test("el error nunca pierde lo que la persona escribió", () => {
    const formulario = buscar("Formulario de Turno")?.estados.find(
      (estado) => estado.situacion === "error",
    );

    expect(formulario?.queMuestra).toContain("No se pierde");
  });

  test("sin permiso no se revela si el registro existe", () => {
    const detalle = buscar("Detalle de Turno")?.estados.find(
      (estado) => estado.situacion === "sinPermiso",
    );

    expect(detalle?.queMuestra).toContain("sin revelar");
  });
});

/**
 * Lo derivado se retira cuando el producto ya tiene pantalla para la entidad.
 *
 * Las dos juntas se contradicen: en el caso de salud el medico que recibe un
 * resumen tenia su pantalla de solo lectura y ademas un detalle de Archivo
 * con boton de eliminar.
 */
describe("combinarPantallas", () => {
  const DOBLE = api([
    { metodo: "GET", ruta: "/archivos", entidad: "Archivo", requiereAutenticacion: true,
      rolesPermitidos: ["Cuidador administrador"] },
    { metodo: "GET", ruta: "/archivos/{id}", entidad: "Archivo", requiereAutenticacion: true,
      rolesPermitidos: ["Cuidador administrador"] },
    { metodo: "POST", ruta: "/perfiles/{perfilId}/archivos", entidad: "Archivo",
      requiereAutenticacion: true, rolesPermitidos: ["Cuidador administrador"] },
    { metodo: "GET", ruta: "/especialidades", entidad: "Especialidad",
      requiereAutenticacion: true, rolesPermitidos: ["Cuidador administrador"] },
  ]);

  const CARGAR: Pantalla = {
    nombre: "Cargar examen o receta",
    proposito: "Sube el documento al espacio privado",
    esInicio: false,
    rolesQueLaVen: ["Cuidador administrador"],
    elementos: [],
    endpoints: ["POST /perfiles/{perfilId}/archivos"],
    estados: [],
  };

  test("retira el CRUD derivado de una entidad que ya tiene pantalla propia", () => {
    const base = pantallasDeLaApi(DOBLE);
    expect(base.some((pantalla) => pantalla.nombre === "Detalle de Archivo")).toBe(true);

    const juntas = combinarPantallas(base, [CARGAR], DOBLE);

    expect(juntas.some((pantalla) => pantalla.nombre.includes("de Archivo"))).toBe(false);
    expect(juntas.some((pantalla) => pantalla.nombre === "Cargar examen o receta")).toBe(true);
  });

  test("conserva las entidades que ninguna pantalla del producto atiende", () => {
    const juntas = combinarPantallas(pantallasDeLaApi(DOBLE), [CARGAR], DOBLE);

    expect(juntas.some((pantalla) => pantalla.nombre === "Listado de Especialidad")).toBe(true);
  });

  test("no retira nada cuando la llamada al modelo no aporto pantallas", () => {
    const base = pantallasDeLaApi(DOBLE);

    expect(combinarPantallas(base, [], DOBLE)).toHaveLength(base.length);
    expect(combinarPantallas(base, [])).toHaveLength(base.length);
  });

  test("retira el CRUD de la entidad que atiende la pantalla de entrada", () => {
    const conSesiones = api([
      { metodo: "POST", ruta: "/auth/login", entidad: "Sesion", requiereAutenticacion: false },
      { metodo: "GET", ruta: "/sesiones", entidad: "Sesion", requiereAutenticacion: true,
        rolesPermitidos: ["Cuidador administrador"] },
      { metodo: "GET", ruta: "/sesiones/{id}", entidad: "Sesion", requiereAutenticacion: true,
        rolesPermitidos: ["Cuidador administrador"] },
    ]);

    const base = pantallasDeLaApi(conSesiones);
    expect(base.some((pantalla) => pantalla.nombre === "Listado de Sesion")).toBe(true);

    const juntas = combinarPantallas(base, [], conSesiones);

    expect(juntas.some((pantalla) => pantalla.nombre.includes("de Sesion"))).toBe(false);
    expect(juntas.some((pantalla) => pantalla.nombre === PANTALLA_LOGIN)).toBe(true);
  });

  test("nunca retira la pantalla de entrada", () => {
    const base = pantallasDeLaApi(DOBLE);
    const juntas = combinarPantallas(base, [CARGAR], DOBLE);

    expect(juntas.some((pantalla) => pantalla.esInicio)).toBe(true);
    expect(juntas.some((pantalla) => pantalla.nombre === PANTALLA_LOGIN)).toBe(true);
  });
});

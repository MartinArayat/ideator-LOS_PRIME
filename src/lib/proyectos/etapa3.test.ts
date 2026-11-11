import { describe, expect, it } from "vitest";
import { leerEtapa2 } from "./etapa2";
import { apiAprobable, avisosDeLaApi, leerEtapa3, problemasDeLaApi } from "./etapa3";
import { aRuta, combinarEndpoints, endpointsDeEntidad, endpointsDelModelo } from "./etapa3-crud";

const modelo = leerEtapa2({
  entidades: [
    {
      nombre: "Paciente",
      atributos: [
        { nombre: "id", tipo: "uuid", esClavePrimaria: true },
        { nombre: "email", tipo: "texto", unico: true, obligatorio: true },
      ],
    },
    {
      nombre: "Hora",
      atributos: [
        { nombre: "id", tipo: "uuid", esClavePrimaria: true },
        { nombre: "paciente_id", tipo: "uuid", referencia: "Paciente", obligatorio: true },
      ],
    },
  ],
});

describe("aRuta", () => {
  it("pluraliza según la terminación", () => {
    expect(aRuta("Paciente")).toBe("/pacientes");
    expect(aRuta("Hora")).toBe("/horas");
    expect(aRuta("Doctor")).toBe("/doctores");
    expect(aRuta("Vez")).toBe("/veces");
  });
});

describe("endpoints derivados del modelo", () => {
  it("genera las cinco operaciones de cada entidad", () => {
    expect(endpointsDeEntidad(modelo.entidades[0])).toHaveLength(5);
    expect(endpointsDelModelo(modelo)).toHaveLength(10);
  });

  it("usa 201 al crear y 204 al eliminar", () => {
    const endpoints = endpointsDeEntidad(modelo.entidades[1]);
    const crear = endpoints.find((e) => e.metodo === "POST");
    const eliminar = endpoints.find((e) => e.metodo === "DELETE");

    expect(crear?.respuestas.map((r) => r.codigo)).toContain(201);
    expect(eliminar?.respuestas.map((r) => r.codigo)).toContain(204);
  });

  it("documenta 409 solo donde hay valores únicos", () => {
    const conUnico = endpointsDeEntidad(modelo.entidades[0]).find((e) => e.metodo === "POST");
    const sinUnico = endpointsDeEntidad(modelo.entidades[1]).find((e) => e.metodo === "POST");

    expect(conUnico?.respuestas.map((r) => r.codigo)).toContain(409);
    expect(sinUnico?.respuestas.map((r) => r.codigo)).not.toContain(409);
  });

  it("documenta 404 en las rutas que reciben un identificador", () => {
    const porId = endpointsDeEntidad(modelo.entidades[0]).filter((e) => e.ruta.includes("{id}"));

    for (const endpoint of porId) {
      expect(endpoint.respuestas.map((r) => r.codigo)).toContain(404);
    }
  });

  it("deja opcionales los campos al actualizar", () => {
    const actualizar = endpointsDeEntidad(modelo.entidades[0]).find((e) => e.metodo === "PATCH");

    expect(actualizar?.cuerpo.every((campo) => !campo.obligatorio)).toBe(true);
  });

  it("no duplica un endpoint que la IA propone y ya existe", () => {
    const base = endpointsDelModelo(modelo);
    const extra = { ...base[0], operacion: "Repetido" };
    const nuevo = { ...base[0], metodo: "POST" as const, ruta: "/horas/{id}/cancelar" };

    expect(combinarEndpoints(base, [extra, nuevo])).toHaveLength(base.length + 1);
  });
});

describe("problemasDeLaApi", () => {
  const entidades = ["Paciente", "Hora"];

  it("acepta la especificación derivada del modelo", () => {
    const etapa3 = leerEtapa3({ endpoints: endpointsDelModelo(modelo) });

    expect(problemasDeLaApi(etapa3, entidades)).toEqual([]);
    expect(apiAprobable(etapa3, entidades)).toBe(true);
  });

  it("avisa del 401 que falta, sin impedir aprobar", () => {
    const etapa3 = leerEtapa3({
      endpoints: [
        {
          metodo: "GET",
          ruta: "/horas",
          requiereAutenticacion: true,
          respuestas: [{ codigo: 200 }],
        },
      ],
    });

    expect(avisosDeLaApi(etapa3)).toContainEqual(expect.stringContaining("401"));
    expect(apiAprobable(etapa3, entidades)).toBe(true);
  });

  it("avisa del 403 que falta, sin impedir aprobar", () => {
    const etapa3 = leerEtapa3({
      endpoints: [
        {
          metodo: "POST",
          ruta: "/horas",
          rolesPermitidos: ["Secretaria"],
          respuestas: [{ codigo: 201 }, { codigo: 401 }],
        },
      ],
    });

    // Es un hueco de documentación, no algo que impida construir la API.
    expect(avisosDeLaApi(etapa3)).toContainEqual(expect.stringContaining("403"));
    expect(apiAprobable(etapa3, entidades)).toBe(true);
  });

  it("detecta un endpoint sobre una entidad que no existe en el modelo", () => {
    const etapa3 = leerEtapa3({
      endpoints: [
        {
          metodo: "GET",
          ruta: "/facturas",
          entidad: "Factura",
          respuestas: [{ codigo: 200 }, { codigo: 401 }],
        },
      ],
    });

    expect(problemasDeLaApi(etapa3, entidades)).toContainEqual(
      expect.stringContaining("no existe en el modelo"),
    );
  });

  it("detecta endpoints repetidos", () => {
    const etapa3 = leerEtapa3({
      endpoints: [
        { metodo: "GET", ruta: "/horas", respuestas: [{ codigo: 200 }, { codigo: 401 }] },
        { metodo: "GET", ruta: "/horas", respuestas: [{ codigo: 200 }, { codigo: 401 }] },
      ],
    });

    expect(problemasDeLaApi(etapa3, entidades)).toContainEqual(
      expect.stringContaining("más de una vez"),
    );
  });
});

describe("conflicto por unicidad compuesta", () => {
  it("el POST responde 409 cuando la entidad tiene una restricción compuesta", () => {
    const entidad = leerEtapa2({
      entidades: [
        {
          nombre: "Solicitud",
          atributos: [
            { nombre: "id", tipo: "uuid", esClavePrimaria: true },
            { nombre: "vecino_id", tipo: "uuid" },
            { nombre: "tipo", tipo: "texto" },
          ],
          restricciones: [
            { atributos: ["vecino_id", "tipo"], descripcion: "No se repite por vecino y tipo" },
          ],
        },
      ],
    }).entidades[0];

    const post = endpointsDeEntidad(entidad).find((endpoint) => endpoint.metodo === "POST");

    expect(post?.respuestas.map((respuesta) => respuesta.codigo)).toContain(409);
  });
});

describe("endpoints que no operan sobre una sola entidad", () => {
  const conEntidad = (entidad: string | null) =>
    leerEtapa3({
      endpoints: [
        {
          metodo: "POST",
          ruta: "/auth/login",
          operacion: "Iniciar sesión",
          entidad,
          requiereAutenticacion: false,
          respuestas: [{ codigo: 200, descripcion: "Sesión iniciada" }],
        },
      ],
    });

  it("acepta un endpoint que toca varias entidades que sí existen", () => {
    // El modelo escribió "Reclamo / Reporte" en un campo de un solo nombre.
    expect(problemasDeLaApi(conEntidad("Reclamo / Reporte"), ["Reclamo", "Reporte"])).toEqual([]);
  });

  it("acepta los nombres que no son entidades, como Auth", () => {
    expect(problemasDeLaApi(conEntidad("Usuario / Auth"), ["Usuario"])).toEqual([]);
  });

  it("sigue detectando una entidad que no existe", () => {
    expect(problemasDeLaApi(conEntidad("Pedido"), ["Reclamo"])).toContainEqual(
      expect.stringContaining("Pedido"),
    );
  });
});

describe("avisosDeLaApi", () => {
  it("avisa cuando un endpoint con sesión no declara roles", () => {
    const etapa3 = leerEtapa3({
      endpoints: [
        {
          metodo: "GET",
          ruta: "/usuarios",
          operacion: "Listar usuarios",
          requiereAutenticacion: true,
          rolesPermitidos: [],
          respuestas: [
            { codigo: 200, descripcion: "Listado" },
            { codigo: 401, descripcion: "Sin sesión" },
          ],
        },
      ],
    });

    expect(avisosDeLaApi(etapa3)).toHaveLength(1);
    expect(apiAprobable(etapa3, [])).toBe(true);
  });
});

describe("el 403 y los endpoints abiertos a todos", () => {
  const ROLES = ["Vecino", "Operador", "Jefe de zona", "Director"];

  const conRoles = (rolesPermitidos: string[]) =>
    leerEtapa3({
      endpoints: [
        {
          metodo: "POST",
          ruta: "/auth/logout",
          operacion: "Cerrar sesión",
          requiereAutenticacion: true,
          rolesPermitidos,
          respuestas: [
            { codigo: 200, descripcion: "Sesión cerrada" },
            { codigo: 401, descripcion: "Sin sesión" },
          ],
        },
      ],
    });

  it("ni siquiera avisa cuando el endpoint acepta a todos los roles", () => {
    // Caso real: el cierre de sesión nombraba los cuatro roles y la app pedía
    // un 403 que no tiene a quién negarle el paso.
    expect(avisosDeLaApi(conRoles(ROLES), ROLES)).toEqual([]);
  });

  it("avisa cuando de verdad restringe", () => {
    expect(avisosDeLaApi(conRoles(["Jefe de zona"]), ROLES)).toContainEqual(
      expect.stringContaining("403"),
    );
  });

  it("reconoce el mismo rol nombrado distinto entre etapas", () => {
    // La etapa 1 dijo "Jefe de zona" y la API escribió "Jefe".
    const permitidos = ["Vecino", "Operador", "Jefe", "Director"];

    expect(avisosDeLaApi(conRoles(permitidos), ROLES)).toEqual([]);
  });

  it("nada de esto impide aprobar la API", () => {
    expect(apiAprobable(conRoles(["Jefe de zona"]), [])).toBe(true);
  });
});

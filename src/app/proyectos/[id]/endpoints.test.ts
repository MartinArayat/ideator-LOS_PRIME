import { describe, expect, it } from "vitest";
import type { Endpoint } from "@/lib/proyectos/etapa3";
import { porRol } from "./endpoints";

/**
 * El agrupado de la pantalla de la API.
 *
 * Lo que se prueba no es la presentación sino que los dos vocabularios de rol
 * que convive la etapa 3 caigan en un solo grupo. El CRUD queda con el nombre
 * de la etapa 1 y los endpoints de negocio con el que escribió el modelo.
 */

function endpoint(parcial: Partial<Endpoint>): Endpoint {
  return {
    metodo: "GET",
    ruta: "/cosas",
    operacion: "Listar cosas",
    entidad: null,
    requiereAutenticacion: true,
    rolesPermitidos: [],
    cabeceras: [],
    respuestas: [],
    ...parcial,
  } as Endpoint;
}

describe("porRol", () => {
  it("junta el nombre corto del modelo con el que declaró la etapa 1", () => {
    const grupos = porRol(
      [
        endpoint({ ruta: "/perfil-pacientes", rolesPermitidos: ["Cuidador colaborador"] }),
        endpoint({ ruta: "/auth/logout", metodo: "POST", rolesPermitidos: ["colaborador"] }),
      ],
      ["Cuidador administrador", "Cuidador colaborador", "Titular del perfil"],
    );

    expect([...grupos.keys()]).toEqual(["Cuidador colaborador"]);
    expect(grupos.get("Cuidador colaborador")).toHaveLength(2);
  });

  it("deja el nombre tal cual si el proyecto no declara ninguno parecido", () => {
    const grupos = porRol(
      [endpoint({ rolesPermitidos: ["Auditor externo"] })],
      ["Cuidador administrador"],
    );

    expect([...grupos.keys()]).toEqual(["Auditor externo"]);
  });

  it("no repite el endpoint cuando dos nombres suyos caen en el mismo rol", () => {
    const grupos = porRol(
      [endpoint({ rolesPermitidos: ["colaborador", "Cuidador colaborador"] })],
      ["Cuidador colaborador"],
    );

    expect(grupos.get("Cuidador colaborador")).toHaveLength(1);
  });

  it("separa lo público de lo que pide sesión sin rol", () => {
    const grupos = porRol([
      endpoint({ ruta: "/publico/algo", requiereAutenticacion: false }),
      endpoint({ ruta: "/privado/algo" }),
    ]);

    expect([...grupos.keys()]).toEqual(["Sin iniciar sesión", "Cualquiera con sesión"]);
  });
});

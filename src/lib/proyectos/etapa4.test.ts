import { describe, expect, it } from "vitest";
import { leerEtapa2 } from "./etapa2";
import { leerEtapa3 } from "./etapa3";
import { endpointsDelModelo } from "./etapa3-crud";
import {
  avisosDelFrontend,
  frontendAprobable,
  leerEtapa4,
  problemasDelFrontend,
} from "./etapa4";
import {
  combinarPantallas,
  mereceInterfazPropia,
  navegacionBasica,
  pantallasDeLaApi,
  PANTALLA_LOGIN,
} from "./etapa4-pantallas";

const modelo = leerEtapa2({
  entidades: [
    {
      nombre: "Hora",
      atributos: [
        { nombre: "id", tipo: "uuid", esClavePrimaria: true },
        { nombre: "fecha", tipo: "fecha_hora", obligatorio: true },
      ],
    },
  ],
});

const api = leerEtapa3({ endpoints: endpointsDelModelo(modelo), aprobado: true });

describe("pantallas derivadas de la API", () => {
  const pantallas = pantallasDeLaApi(api);

  it("incluye el inicio de sesión cuando la API exige autenticación", () => {
    const login = pantallas.find((pantalla) => pantalla.nombre === PANTALLA_LOGIN);

    expect(login?.esInicio).toBe(true);
  });

  it("crea listado, detalle y formulario por entidad", () => {
    expect(pantallas.map((p) => p.nombre)).toEqual([
      PANTALLA_LOGIN,
      "Listado de Hora",
      "Detalle de Hora",
      "Formulario de Hora",
    ]);
  });

  it("cada pantalla declara los endpoints que usa", () => {
    const listado = pantallas.find((p) => p.nombre === "Listado de Hora");

    expect(listado?.endpoints).toEqual(["GET /horas"]);
  });

  it("no repite una pantalla que la IA vuelve a proponer", () => {
    const extra = { ...pantallas[1], proposito: "Otra cosa" };
    const nueva = { ...pantallas[1], nombre: "Buscar disponibilidad" };

    expect(combinarPantallas(pantallas, [extra, nueva])).toHaveLength(pantallas.length + 1);
  });
});

describe("navegación básica", () => {
  it("conecta el login con el listado y el listado con detalle y formulario", () => {
    const pasos = navegacionBasica(pantallasDeLaApi(api));
    const comoTexto = pasos.map((paso) => `${paso.desde}>${paso.hacia}`);

    expect(comoTexto).toContain(`${PANTALLA_LOGIN}>Listado de Hora`);
    expect(comoTexto).toContain("Listado de Hora>Detalle de Hora");
    expect(comoTexto).toContain("Detalle de Hora>Formulario de Hora");
  });
});

describe("problemasDelFrontend", () => {
  const completa = () => {
    const pantallas = pantallasDeLaApi(api);
    // Las pantallas derivadas no cubren el borrado: se agrega para quedar coherente.
    pantallas[2].endpoints.push("DELETE /horas/{id}");
    return leerEtapa4({ pantallas, navegacion: navegacionBasica(pantallas) });
  };

  it("acepta un conjunto coherente de pantallas", () => {
    expect(problemasDelFrontend(completa(), api, [])).toEqual([]);
    expect(frontendAprobable(completa(), api, [])).toBe(true);
  });

  it("detecta una pantalla que usa un endpoint inexistente", () => {
    const etapa4 = completa();
    etapa4.pantallas[1].endpoints.push("GET /facturas");

    expect(problemasDelFrontend(etapa4, api, [])).toContainEqual(
      expect.stringContaining("que no existe en la API"),
    );
  });

  it("avisa de los endpoints sin pantalla, sin impedir aprobar", () => {
    // Puede estar bien: el CRUD de un catálogo que nadie administra todavía.
    const etapa4 = completa();
    etapa4.pantallas[1].endpoints = [];

    expect(avisosDelFrontend(etapa4, api)).toContainEqual(
      expect.stringContaining("no los usa ninguna pantalla"),
    );
    expect(frontendAprobable(etapa4, api, [])).toBe(true);
  });

  it("detecta un rol que no es un tipo de usuario definido", () => {
    const etapa4 = completa();
    etapa4.pantallas[1].rolesQueLaVen = ["Administrador"];

    expect(problemasDelFrontend(etapa4, api, ["Paciente"])).toContainEqual(
      expect.stringContaining("no es un tipo de usuario definido"),
    );
  });

  it("detecta navegación hacia una pantalla que no existe", () => {
    const etapa4 = completa();
    etapa4.navegacion.push({ desde: "Listado de Hora", hacia: "Pagos", accion: "Pagar" });

    expect(problemasDelFrontend(etapa4, api, [])).toContainEqual(
      expect.stringContaining("no es una pantalla"),
    );
  });

  it("exige una pantalla de entrada", () => {
    const etapa4 = completa();
    etapa4.pantallas = etapa4.pantallas.map((pantalla) => ({ ...pantalla, esInicio: false }));

    expect(problemasDelFrontend(etapa4, api, [])).toContainEqual(
      expect.stringContaining("punto de entrada"),
    );
  });
});

describe("pantallas que no merecen interfaz propia", () => {
  it("descarta tablas de unión y de historial", () => {
    // El caso real: "Listado de Zona_funcionario" y "Formulario de Solicitud_estado".
    expect(mereceInterfazPropia("Zona_funcionario")).toBe(false);
    expect(mereceInterfazPropia("Solicitud_estado")).toBe(false);
    expect(mereceInterfazPropia("Bitacora")).toBe(false);
  });

  it("conserva las entidades que el equipo sí administra", () => {
    expect(mereceInterfazPropia("Solicitud")).toBe(true);
    expect(mereceInterfazPropia("Usuario")).toBe(true);
    expect(mereceInterfazPropia("Hora")).toBe(true);
  });
});

describe("navegación entre roles", () => {
  const conPantallas = (pantallas: unknown[], navegacion: unknown[]) =>
    leerEtapa4({ pantallas, navegacion });

  it("avisa de una transición hacia una pantalla que el rol no puede ver", () => {
    // El caso real: "Mis solicitudes - Vecino" llevaba a la vista del funcionario.
    const etapa4 = conPantallas(
      [
        { nombre: "Mis solicitudes", esInicio: true, rolesQueLaVen: ["Vecino"] },
        { nombre: "Detalle de tarea", rolesQueLaVen: ["Funcionario de terreno"] },
      ],
      [{ desde: "Mis solicitudes", hacia: "Detalle de tarea", accion: "Abrir" }],
    );

    // Avisa y no bloquea: a veces es un callejón sin salida y a veces es un
    // traspaso de trabajo entre personas, y desde fuera no se distinguen.
    expect(frontendAprobable(etapa4, leerEtapa3({}), [])).toBe(true);
    expect(avisosDelFrontend(etapa4, leerEtapa3({}))).toContainEqual(
      expect.stringContaining("que ese rol no puede ver"),
    );
  });

  it("acepta una transición entre pantallas del mismo rol", () => {
    const etapa4 = conPantallas(
      [
        { nombre: "Inicio", esInicio: true, rolesQueLaVen: ["Vecino"] },
        { nombre: "Reportar", rolesQueLaVen: ["Vecino"] },
      ],
      [{ desde: "Inicio", hacia: "Reportar", accion: "Reportar" }],
    );

    expect(problemasDelFrontend(etapa4, leerEtapa3({}), [])).not.toContainEqual(
      expect.stringContaining("no puede ver"),
    );
  });

  it("no reclama cuando una pantalla es común a todos los roles", () => {
    const etapa4 = conPantallas(
      [
        { nombre: "Inicio de sesión", esInicio: true, rolesQueLaVen: [] },
        { nombre: "Panel", rolesQueLaVen: ["Jefatura"] },
      ],
      [{ desde: "Inicio de sesión", hacia: "Panel", accion: "Entrar" }],
    );

    expect(problemasDelFrontend(etapa4, leerEtapa3({}), [])).not.toContainEqual(
      expect.stringContaining("no puede ver"),
    );
  });
});

describe("nombres de pantalla escritos distinto", () => {
  const conPantallas = (pantallas: unknown[], navegacion: unknown[]) =>
    leerEtapa4({ pantallas, navegacion });

  it("no reclama por una mayúscula de diferencia", () => {
    // El modelo escribió «Listado de Reclamos» y la pantalla era
    // «Listado de reclamos»: la etapa entera quedó sin poder aprobarse.
    const etapa4 = conPantallas(
      [
        { nombre: "Listado de reclamos", esInicio: true, rolesQueLaVen: [] },
        { nombre: "Detalle del reclamo", rolesQueLaVen: [] },
      ],
      [{ desde: "Listado de Reclamos", hacia: "Detalle del reclamo", accion: "Abrir" }],
    );

    expect(problemasDelFrontend(etapa4, leerEtapa3({}), [])).toEqual([]);
    expect(frontendAprobable(etapa4, leerEtapa3({}), [])).toBe(true);
  });

  it("sigue reclamando por una pantalla que no existe", () => {
    const etapa4 = conPantallas(
      [{ nombre: "Listado de reclamos", esInicio: true, rolesQueLaVen: [] }],
      [{ desde: "Listado de reclamos", hacia: "Pantalla fantasma", accion: "Abrir" }],
    );

    expect(problemasDelFrontend(etapa4, leerEtapa3({}), [])).toContainEqual(
      expect.stringContaining("Pantalla fantasma"),
    );
  });
});

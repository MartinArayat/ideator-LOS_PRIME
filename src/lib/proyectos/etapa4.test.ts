import { describe, expect, it } from "vitest";
import { leerEtapa2 } from "./etapa2";
import { leerEtapa3 } from "./etapa3";
import { endpointsDelModelo } from "./etapa3-crud";
import { frontendAprobable, leerEtapa4, problemasDelFrontend } from "./etapa4";
import {
  combinarPantallas,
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

  it("avisa cuando un endpoint no lo usa ninguna pantalla", () => {
    const etapa4 = completa();
    etapa4.pantallas[1].endpoints = [];

    expect(problemasDelFrontend(etapa4, api, [])).toContainEqual(
      expect.stringContaining("no lo usa ninguna pantalla"),
    );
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

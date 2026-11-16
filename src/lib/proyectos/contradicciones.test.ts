import { describe, expect, it } from "vitest";
import { leerEstado } from "./estado";
import { leerEtapa2 } from "./etapa2";
import { leerEtapa3 } from "./etapa3";
import { leerEtapa4 } from "./etapa4";
import { buscarContradicciones } from "./contradicciones";

const etapa1 = leerEstado({
  etapa1: {
    tiposDeUsuario: [
      { nombre: "Paciente", caracteristicas: "Adulto", queEspera: "No faltar" },
      { nombre: "Secretaria", caracteristicas: "Administrativa", queEspera: "Agendar" },
    ],
    fueraDelMvp: ["Pagos en línea"],
  },
}).etapa1;

const vacio = { etapa2: leerEtapa2({}), etapa3: leerEtapa3({}), etapa4: leerEtapa4({}) };

describe("buscarContradicciones", () => {
  it("no inventa contradicciones cuando las etapas están vacías", () => {
    expect(buscarContradicciones(etapa1, vacio.etapa2, vacio.etapa3, vacio.etapa4)).toEqual([]);
  });

  it("detecta un rol definido que no ve ninguna pantalla", () => {
    const etapa4 = leerEtapa4({
      pantallas: [{ nombre: "Agenda", rolesQueLaVen: ["Secretaria"] }],
    });

    expect(buscarContradicciones(etapa1, vacio.etapa2, vacio.etapa3, etapa4)).toContainEqual(
      expect.objectContaining({ texto: expect.stringContaining("«Paciente»") }),
    );
  });

  it("detecta un rol usado en la API que nadie definió", () => {
    const etapa3 = leerEtapa3({
      endpoints: [{ metodo: "GET", ruta: "/horas", rolesPermitidos: ["Administrador"] }],
    });

    expect(buscarContradicciones(etapa1, vacio.etapa2, etapa3, vacio.etapa4)).toContainEqual(
      expect.objectContaining({ texto: expect.stringContaining("Administrador") }),
    );
  });

  it("detecta una entidad del modelo sin ningún endpoint", () => {
    const etapa2 = leerEtapa2({
      entidades: [
        { nombre: "Hora", atributos: [{ nombre: "id", tipo: "uuid", esClavePrimaria: true }] },
        { nombre: "Receta", atributos: [{ nombre: "id", tipo: "uuid", esClavePrimaria: true }] },
      ],
    });
    const etapa3 = leerEtapa3({ endpoints: [{ metodo: "GET", ruta: "/horas", entidad: "Hora" }] });

    expect(buscarContradicciones(etapa1, etapa2, etapa3, vacio.etapa4)).toContainEqual(
      expect.objectContaining({ texto: expect.stringContaining("«Receta»") }),
    );
  });

  it("detecta algo excluido del MVP que reaparece en la solución", () => {
    const etapa3 = leerEtapa3({
      endpoints: [{ metodo: "POST", ruta: "/pagos", operacion: "Registrar un pago en línea" }],
    });

    expect(buscarContradicciones(etapa1, vacio.etapa2, etapa3, vacio.etapa4)).toContainEqual(
      expect.objectContaining({ texto: expect.stringContaining("fuera del MVP") }),
    );
  });

  it("detecta aprobaciones fuera de orden", () => {
    const etapa2 = leerEtapa2({ entidades: [], aprobado: false });
    const etapa3 = leerEtapa3({ endpoints: [], aprobado: true });

    expect(buscarContradicciones(etapa1, etapa2, etapa3, vacio.etapa4)).toContainEqual(
      expect.objectContaining({
        texto: expect.stringContaining("modelo de datos que la sostiene"),
      }),
    );
  });
});

describe("falsos positivos de la corrida municipal", () => {
  const base = leerEstado({
    etapa1: {
      tiposDeUsuario: [
        { nombre: "Vecinos", caracteristicas: "Reclaman", queEspera: "Su folio" },
        { nombre: "Operador", caracteristicas: "Registra", queEspera: "No tipear dos veces" },
      ],
      fueraDelMvp: [
        "Notificaciones automáticas al vecino por SMS/WhatsApp con folio y estado.",
        "Posibilidad de que el vecino adjunte fotos al hacer el reclamo.",
      ],
    },
  });

  const etapa4 = leerEtapa4({
    pantallas: [
      {
        nombre: "Cola de reclamos",
        proposito: "El operador registra el reclamo del vecino y entrega el folio con su estado",
        esInicio: true,
        rolesQueLaVen: ["Operador"],
      },
    ],
  });

  const encontradas = () =>
    buscarContradicciones(base.etapa1, leerEtapa2({}), leerEtapa3({}), etapa4);

  it("un rol que no ve pantallas se informa, pero no impide generar", () => {
    // El vecino recibe su folio en el mesón y nunca entra a la aplicación.
    const sobreElRol = encontradas().find((c) => c.texto.includes("Vecinos"));

    expect(sobreElRol).toBeDefined();
    expect(sobreElRol?.bloquea).toBe(false);
  });

  it("compartir una palabra suelta no es una contradicción", () => {
    // "vecino", "folio" y "estado" aparecen en media aplicación.
    const sobreElMvp = encontradas().filter((c) => c.texto.includes("fuera del MVP"));

    expect(sobreElMvp).toEqual([]);
  });
});

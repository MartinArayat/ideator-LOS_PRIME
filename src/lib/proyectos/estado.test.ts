import { describe, expect, it } from "vitest";
import {
  bloqueantesPendientes,
  estadoInicial,
  leerEstado,
} from "./estado";

describe("estado del proyecto", () => {
  it("parte con la etapa 1 vacía y sin bloqueantes", () => {
    const estado = estadoInicial();

    expect(estado.version).toBe(1);
    expect(estado.etapa1.completa).toBe(false);
    expect(estado.etapa1.tiposDeUsuario).toEqual([]);
    expect(estado.bloqueantes).toEqual([]);
  });

  it("conserva los datos guardados y completa los campos que falten", () => {
    const estado = leerEstado({
      version: 1,
      etapa1: { problema: "Los pacientes olvidan sus horas médicas" },
    });

    expect(estado.etapa1.problema).toBe("Los pacientes olvidan sus horas médicas");
    expect(estado.etapa1.casosBorde).toEqual([]);
  });

  it("no rompe cuando el estado guardado es inválido", () => {
    expect(leerEstado("basura").version).toBe(1);
    expect(leerEstado(null).etapa1.completa).toBe(false);
  });

  it("distingue los bloqueantes resueltos de los pendientes", () => {
    const estado = leerEstado({
      bloqueantes: [
        {
          id: "b1",
          pregunta: "¿Los usuarios se autentican con correo o con RUT?",
          porQueBloquea: "Define el modelo de datos de usuarios.",
          respuesta: "Con correo",
          resuelta: true,
        },
        {
          id: "b2",
          pregunta: "¿Puede haber más de un médico por hora?",
          porQueBloquea: "Cambia la cardinalidad entre horas y médicos.",
          respuesta: null,
          resuelta: false,
        },
      ],
    });

    const pendientes = bloqueantesPendientes(estado);

    expect(pendientes).toHaveLength(1);
    expect(pendientes[0].id).toBe("b2");
  });
});

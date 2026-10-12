import { describe, expect, it } from "vitest";
import { leerEtapa2, modeloAprobable, problemasDelModelo } from "./etapa2";

const modeloValido = {
  explicacion: "Pacientes que agendan horas",
  entidades: [
    {
      nombre: "Paciente",
      descripcion: "Quien agenda",
      atributos: [
        { nombre: "id", tipo: "uuid", esClavePrimaria: true, obligatorio: true },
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
  relaciones: [
    { desde: "Paciente", hacia: "Hora", cardinalidad: "1-N", descripcion: "Muchas horas" },
  ],
};

describe("problemasDelModelo", () => {
  it("acepta un modelo coherente", () => {
    expect(problemasDelModelo(leerEtapa2(modeloValido))).toEqual([]);
    expect(modeloAprobable(leerEtapa2(modeloValido))).toBe(true);
  });

  it("detecta una entidad sin clave primaria", () => {
    const modelo = leerEtapa2({
      entidades: [{ nombre: "Paciente", atributos: [{ nombre: "email", tipo: "texto" }] }],
    });

    expect(problemasDelModelo(modelo)).toContainEqual(
      expect.stringContaining("no tiene clave primaria"),
    );
  });

  it("detecta una clave foránea que apunta a una entidad inexistente", () => {
    const modelo = leerEtapa2({
      entidades: [
        {
          nombre: "Hora",
          atributos: [
            { nombre: "id", tipo: "uuid", esClavePrimaria: true },
            { nombre: "medico_id", tipo: "uuid", referencia: "Medico" },
          ],
        },
      ],
    });

    expect(problemasDelModelo(modelo)).toContainEqual(expect.stringContaining("no existe"));
  });

  it("detecta entidades duplicadas", () => {
    const modelo = leerEtapa2({
      entidades: [
        { nombre: "Paciente", atributos: [{ nombre: "id", tipo: "uuid", esClavePrimaria: true }] },
        { nombre: "Paciente", atributos: [{ nombre: "id", tipo: "uuid", esClavePrimaria: true }] },
      ],
    });

    expect(problemasDelModelo(modelo)).toContainEqual(
      expect.stringContaining("más de una vez"),
    );
  });

  it("detecta una relación con una entidad que no existe", () => {
    const modelo = leerEtapa2({
      ...modeloValido,
      relaciones: [{ desde: "Paciente", hacia: "Factura", cardinalidad: "1-N" }],
    });

    expect(problemasDelModelo(modelo)).toContainEqual(expect.stringContaining("Factura"));
  });

  it("detecta una clave foránea con tipo distinto al de la clave que apunta", () => {
    // El caso real: el modelo marcó «email» (texto) como clave foránea a Paciente.id (uuid).
    const modelo = leerEtapa2({
      entidades: [
        {
          nombre: "Paciente",
          atributos: [{ nombre: "id", tipo: "uuid", esClavePrimaria: true }],
        },
        {
          nombre: "Hora",
          atributos: [
            { nombre: "id", tipo: "uuid", esClavePrimaria: true },
            { nombre: "email", tipo: "texto", referencia: "Paciente" },
          ],
        },
      ],
    });

    expect(problemasDelModelo(modelo)).toContainEqual(
      expect.stringContaining("es texto pero apunta a"),
    );
  });

  it("acepta una clave foránea del mismo tipo que su destino", () => {
    const modelo = leerEtapa2({
      entidades: [
        {
          nombre: "Paciente",
          atributos: [{ nombre: "id", tipo: "uuid", esClavePrimaria: true }],
        },
        {
          nombre: "Hora",
          atributos: [
            { nombre: "id", tipo: "uuid", esClavePrimaria: true },
            { nombre: "paciente_id", tipo: "UUID", referencia: "Paciente" },
          ],
        },
      ],
    });

    expect(problemasDelModelo(modelo)).toEqual([]);
  });

  it("detecta dos relaciones contradictorias sobre el mismo par", () => {
    // El caso real: Paciente 1-N Secretaria y Secretaria 1-N Paciente a la vez.
    const modelo = leerEtapa2({
      ...modeloValido,
      relaciones: [
        { desde: "Paciente", hacia: "Hora", cardinalidad: "1-N" },
        { desde: "Hora", hacia: "Paciente", cardinalidad: "1-N" },
      ],
    });

    expect(problemasDelModelo(modelo)).toContainEqual(
      expect.stringContaining("Hay dos relaciones"),
    );
    expect(modeloAprobable(modelo)).toBe(false);
  });

  it("un modelo vacío no se puede aprobar", () => {
    expect(modeloAprobable(leerEtapa2({}))).toBe(false);
  });
});

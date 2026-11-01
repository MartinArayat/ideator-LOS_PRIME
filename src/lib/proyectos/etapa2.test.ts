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

describe("restricciones de unicidad compuesta", () => {
  const conRestriccion = (atributos: string[], descripcion = "") => ({
    entidades: [
      {
        nombre: "Hora",
        atributos: [
          { nombre: "id", tipo: "uuid", esClavePrimaria: true },
          { nombre: "paciente_id", tipo: "uuid" },
          { nombre: "medico_id", tipo: "uuid" },
          { nombre: "fecha", tipo: "fecha" },
        ],
        restricciones: [{ atributos, descripcion }],
      },
    ],
  });

  it("acepta una restricción sobre atributos que existen", () => {
    const modelo = leerEtapa2(
      conRestriccion(["paciente_id", "medico_id", "fecha"], "No se repite el médico el mismo día"),
    );

    expect(problemasDelModelo(modelo)).toEqual([]);
  });

  it("detecta una restricción sobre un atributo que no existe", () => {
    const modelo = leerEtapa2(conRestriccion(["paciente_id", "sala_id"]));

    expect(problemasDelModelo(modelo)).toContainEqual(expect.stringContaining("sala_id"));
  });

  it("rechaza una restricción de un solo atributo", () => {
    const modelo = leerEtapa2(conRestriccion(["medico_id"]));

    expect(problemasDelModelo(modelo)).toContainEqual(expect.stringContaining("un solo atributo"));
  });
});

describe("reglas de negocio que piden unicidad", () => {
  const modeloSinRestricciones = leerEtapa2({
    entidades: [
      {
        nombre: "Solicitud",
        atributos: [
          { nombre: "id", tipo: "uuid", esClavePrimaria: true },
          { nombre: "vecino_id", tipo: "uuid" },
          { nombre: "tipo", tipo: "texto" },
        ],
      },
    ],
  });

  it("avisa cuando el modelo no recoge la regla", () => {
    // La regla del caso municipal, que antes moria en la etapa 1.
    const reglas = [
      "Un vecino no puede tener dos solicitudes abiertas del mismo tipo en la misma dirección",
    ];

    expect(problemasDelModelo(modeloSinRestricciones, reglas)).toContainEqual(
      expect.stringContaining("restricción de unicidad"),
    );
  });

  it("no avisa cuando una restricción ya la recoge", () => {
    const modelo = leerEtapa2({
      entidades: [
        {
          nombre: "Solicitud",
          atributos: [
            { nombre: "id", tipo: "uuid", esClavePrimaria: true },
            { nombre: "vecino_id", tipo: "uuid" },
            { nombre: "tipo", tipo: "texto" },
            { nombre: "direccion", tipo: "texto" },
          ],
          restricciones: [
            {
              atributos: ["vecino_id", "tipo", "direccion"],
              descripcion:
                "Un vecino no puede tener dos solicitudes abiertas del mismo tipo en la misma dirección",
            },
          ],
        },
      ],
    });

    const reglas = [
      "Un vecino no puede tener dos solicitudes abiertas del mismo tipo en la misma dirección",
    ];

    expect(problemasDelModelo(modelo, reglas)).toEqual([]);
  });

  it("ignora las reglas que no hablan de repeticiones", () => {
    const reglas = ["El jefe de zona debe escribir qué se hizo para cerrar"];

    expect(problemasDelModelo(modeloSinRestricciones, reglas)).toEqual([]);
  });
});

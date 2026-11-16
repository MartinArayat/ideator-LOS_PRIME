import { describe, expect, it } from "vitest";
import {
  avisosDelModelo,
  leerEtapa2,
  modeloAprobable,
  problemasDelModelo,
} from "./etapa2";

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

    expect(avisosDelModelo(modeloSinRestricciones, reglas)).toContainEqual(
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

    expect(avisosDelModelo(modelo, reglas)).toEqual([]);
  });

  it("ignora las reglas que no hablan de repeticiones", () => {
    const reglas = ["El jefe de zona debe escribir qué se hizo para cerrar"];

    expect(avisosDelModelo(modeloSinRestricciones, reglas)).toEqual([]);
  });
});

describe("el caso real de la corrida municipal", () => {
  // El modelo SI produjo la restriccion, y la app igual la reclamaba: la regla
  // habla de "vecino" y la restriccion de "reportante_id".
  const modelo = leerEtapa2({
    entidades: [
      {
        nombre: "Reclamo",
        atributos: [
          { nombre: "id", tipo: "uuid", esClavePrimaria: true },
          { nombre: "reportante_id", tipo: "uuid" },
          { nombre: "tipo_problema_id", tipo: "uuid" },
          { nombre: "direccion_texto", tipo: "texto" },
        ],
        restricciones: [
          {
            atributos: ["reportante_id", "tipo_problema_id", "direccion_texto"],
            descripcion:
              "No puede existir más de un reclamo abierto con la misma combinación reportante + tipo_problema + direccion_texto",
          },
        ],
      },
    ],
  });

  it("no reclama una regla que la restricción sí recoge", () => {
    const reglas = [
      "Un reclamo se considera duplicado cuando es el mismo vecino, el mismo tipo de problema y la misma dirección y todavía hay una solicitud abierta; en ese caso no se crea otro reclamo sino que se adjunta al existente",
    ];

    expect(avisosDelModelo(modelo, reglas)).toEqual([]);
  });

  it("sigue avisando sobre una regla de proceso, que ninguna restricción recoge", () => {
    // "El operador debe revisar y evitar registrar duplicados" habla de lo que
    // hace una persona, no de una combinación que no se repite. El aviso es
    // discutible, y por eso es un aviso y no algo que impida aprobar.
    const reglas = ["El operador debe revisar y evitar registrar reclamos duplicados."];

    expect(avisosDelModelo(modelo, reglas)).toHaveLength(1);
    expect(modeloAprobable(modelo)).toBe(true);
  });

  it("una sospecha de texto no impide aprobar el modelo", () => {
    expect(problemasDelModelo(modelo)).toEqual([]);
    expect(modeloAprobable(modelo)).toBe(true);
  });
});

describe("relaciones que contradicen las claves", () => {
  it("detecta un N-M sostenido por una clave foránea directa", () => {
    // Usuario -> Zona quedó N-M con Usuario.zona_id apuntando a Zona.
    const modelo = leerEtapa2({
      entidades: [
        {
          nombre: "Usuario",
          atributos: [
            { nombre: "id", tipo: "uuid", esClavePrimaria: true },
            { nombre: "zona_id", tipo: "uuid", referencia: "Zona" },
          ],
        },
        {
          nombre: "Zona",
          atributos: [{ nombre: "id", tipo: "uuid", esClavePrimaria: true }],
        },
      ],
      relaciones: [{ desde: "Usuario", hacia: "Zona", cardinalidad: "N-M" }],
    });

    expect(problemasDelModelo(modelo)).toContainEqual(expect.stringContaining("N-M"));
  });
});

describe("restricciones que en realidad son obligaciones", () => {
  it("avisa cuando la descripción habla de un campo obligatorio", () => {
    const modelo = leerEtapa2({
      entidades: [
        {
          nombre: "Reclamo",
          atributos: [
            { nombre: "id", tipo: "uuid", esClavePrimaria: true },
            { nombre: "estado", tipo: "texto" },
            { nombre: "descripcion_cierre", tipo: "texto" },
          ],
          restricciones: [
            {
              atributos: ["estado", "descripcion_cierre"],
              descripcion:
                "Si el reclamo tiene estado cerrado, debe existir descripcion_cierre; no se permite cerrar sin descripción",
            },
          ],
        },
      ],
    });

    expect(avisosDelModelo(modelo)).toContainEqual(
      expect.stringContaining("campo obligatorio"),
    );
    // Pero no bloquea: el equipo decide.
    expect(modeloAprobable(modelo)).toBe(true);
  });
});

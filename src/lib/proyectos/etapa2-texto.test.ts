import { describe, expect, it } from "vitest";
import {
  entidadesATexto,
  relacionesATexto,
  textoAEntidades,
  textoARelaciones,
} from "./etapa2-texto";
import type { Entidad, Relacion } from "./etapa2";

const entidades: Entidad[] = [
  {
    nombre: "Paciente",
    descripcion: "Persona que agenda horas",
    atributos: [
      {
        nombre: "id",
        tipo: "uuid",
        esClavePrimaria: true,
        referencia: null,
        obligatorio: true,
        unico: false,
        indice: false,
      },
      {
        nombre: "email",
        tipo: "texto",
        esClavePrimaria: false,
        referencia: null,
        obligatorio: true,
        unico: true,
        indice: false,
      },
    ],
  },
];

describe("entidades en texto", () => {
  it("mantiene la estructura al ir y volver", () => {
    expect(textoAEntidades(entidadesATexto(entidades))).toEqual(entidades);
  });

  it("lee una clave foránea escrita a mano", () => {
    const [entidad] = textoAEntidades("# Hora\nid | uuid | pk\npaciente_id | uuid | fk:Paciente, obligatorio");

    expect(entidad.atributos[1]).toMatchObject({
      nombre: "paciente_id",
      referencia: "Paciente",
      obligatorio: true,
    });
  });

  it("acepta la clave foránea escrita con la columna incluida", () => {
    const [entidad] = textoAEntidades(
      ["# Hora", "id | uuid | pk", "paciente_id | uuid | fk:Paciente.id"].join("\n"),
    );

    expect(entidad.atributos[1].referencia).toBe("Paciente");
  });

  it("una clave primaria siempre es obligatoria", () => {
    const [entidad] = textoAEntidades("# Paciente\nid | uuid | pk");

    expect(entidad.atributos[0].obligatorio).toBe(true);
  });

  it("ignora atributos escritos antes de declarar la entidad", () => {
    expect(textoAEntidades("suelto | texto |\n# Paciente\nid | uuid | pk")).toHaveLength(1);
  });
});

describe("relaciones en texto", () => {
  const relaciones: Relacion[] = [
    { desde: "Paciente", hacia: "Hora", cardinalidad: "1-N", descripcion: "Muchas horas" },
  ];

  it("mantiene la estructura al ir y volver", () => {
    expect(textoARelaciones(relacionesATexto(relaciones))).toEqual(relaciones);
  });

  it("usa 1-N cuando la cardinalidad escrita no es válida", () => {
    const [relacion] = textoARelaciones("Paciente -> Hora | muchas | algo");

    expect(relacion.cardinalidad).toBe("1-N");
  });

  it("descarta líneas sin los dos extremos", () => {
    expect(textoARelaciones("Paciente | 1-N | incompleta")).toEqual([]);
  });
});

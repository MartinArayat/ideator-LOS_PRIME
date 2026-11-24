import { describe, expect, test } from "vitest";
import { filasADiccionario } from "./etapa6";

/**
 * Las filas viajan como pares porque un diccionario de claves libres no se
 * puede expresar en el esquema que obliga al modelo a respetar la forma: se
 * traduce a un objeto que prohíbe tener propiedades, y el modelo devuelve
 * filas vacías. Esta es la vuelta atrás.
 */
describe("filasADiccionario", () => {
  test("arma la fila con el nombre de cada atributo", () => {
    const filas = filasADiccionario([
      {
        celdas: [
          { atributo: "id", valor: "u-1" },
          { atributo: "correo", valor: "ana@ejemplo.cl" },
        ],
      },
    ]);

    expect(filas).toEqual([{ id: "u-1", correo: "ana@ejemplo.cl" }]);
  });

  test("descarta las celdas sin nombre de atributo, que no van a ninguna columna", () => {
    const filas = filasADiccionario([
      {
        celdas: [
          { atributo: "id", valor: "u-1" },
          { atributo: "   ", valor: "sobra" },
        ],
      },
    ]);

    expect(filas).toEqual([{ id: "u-1" }]);
  });

  test("conserva un valor vacío: que un dato falte es información", () => {
    const filas = filasADiccionario([
      { celdas: [{ atributo: "telefono", valor: "" }] },
    ]);

    expect(filas).toEqual([{ telefono: "" }]);
  });

  test("limpia los espacios del nombre, que no formarían columna con el modelo", () => {
    const filas = filasADiccionario([
      { celdas: [{ atributo: " correo ", valor: "ana@ejemplo.cl" }] },
    ]);

    expect(filas).toEqual([{ correo: "ana@ejemplo.cl" }]);
  });

  test("sin celdas, la fila queda vacía en vez de romper", () => {
    expect(filasADiccionario([{ celdas: [] }])).toEqual([{}]);
  });
});

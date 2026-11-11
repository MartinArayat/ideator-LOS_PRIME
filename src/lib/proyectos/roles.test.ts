import { describe, expect, it } from "vitest";
import { mismoRol, rolConocido } from "./roles";

describe("mismoRol", () => {
  it("reconoce el mismo nombre escrito distinto", () => {
    expect(mismoRol("Jefatura", "jefatura")).toBe(true);
    expect(mismoRol("  Vecino ", "vecino")).toBe(true);
  });

  it("ignora los acentos", () => {
    expect(mismoRol("Jefatura Técnica", "jefatura tecnica")).toBe(true);
  });

  it("reconoce la versión corta y la larga del mismo rol", () => {
    // El caso real: la etapa 1 lo llamó "Funcionario de terreno" y la API "Funcionario".
    expect(mismoRol("Funcionario", "Funcionario de terreno")).toBe(true);
    expect(mismoRol("Funcionario de terreno", "Funcionario")).toBe(true);
  });

  it("no confunde roles distintos", () => {
    expect(mismoRol("Vecino", "Funcionario")).toBe(false);
    expect(mismoRol("Jefatura", "Jefe de obra")).toBe(false);
    expect(mismoRol("Administrador", "Funcionario de terreno")).toBe(false);
  });

  it("no acepta coincidencias parciales dentro de una palabra", () => {
    // "Func" no debe pasar por "Funcionario": se exige palabra completa.
    expect(mismoRol("Func", "Funcionario")).toBe(false);
  });

  it("no trata el vacío como coincidencia", () => {
    expect(mismoRol("", "Vecino")).toBe(false);
  });
});

describe("rolConocido", () => {
  const definidos = ["Vecino", "Funcionario de terreno", "Jefatura"];

  it("acepta un rol definido aunque se nombre más corto", () => {
    expect(rolConocido("Funcionario", definidos)).toBe(true);
  });

  it("rechaza un rol que nadie definió", () => {
    expect(rolConocido("Administrador", definidos)).toBe(false);
  });
});

describe("rol en plural", () => {
  it("reconoce el mismo rol en singular y en plural", () => {
    // La etapa 1 definió "Vecinos" y la pantalla dice "Vecino": es el mismo.
    expect(mismoRol("Vecinos", "Vecino")).toBe(true);
    expect(mismoRol("Jefes de zona", "Jefe de zona")).toBe(true);
    expect(mismoRol("Operadores", "Operador")).toBe(true);
  });

  it("no confunde roles distintos", () => {
    expect(mismoRol("Vecino", "Director")).toBe(false);
    expect(mismoRol("Jefe de zona", "Administrador")).toBe(false);
  });
});

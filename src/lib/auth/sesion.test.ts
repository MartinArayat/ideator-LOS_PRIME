import { describe, expect, test } from "vitest";
import { leerClaims, SIN_SESION, tokenMencionaProyecto } from "./sesion";

const UNO = "0e6b2f31-0e98-4072-b4a5-e5f00e91c534";
const OTRO = "7a1c9d55-3b21-4a7e-9f02-1cc3e2b84d10";

describe("leer los claims del token", () => {
  test("saca el usuario y sus proyectos", () => {
    // Arrange
    const crudos = { sub: "usuario-1", proyectos: [UNO, OTRO], exp: 1800000000 };

    // Act
    const claims = leerClaims(crudos);

    // Assert
    expect(claims.usuarioId).toBe("usuario-1");
    expect(claims.proyectos).toEqual([UNO, OTRO]);
    expect(claims.expira?.toISOString()).toBe("2027-01-15T08:00:00.000Z");
  });

  test("un token sin el claim no es un error: es alguien sin proyectos", () => {
    // El claim lo agrega el hook, y un token emitido antes no lo trae.
    expect(leerClaims({ sub: "usuario-1" }).proyectos).toEqual([]);
  });

  test("descarta identificadores repetidos y vacíos", () => {
    const claims = leerClaims({ proyectos: [UNO, UNO, "  ", OTRO] });

    expect(claims.proyectos).toEqual([UNO, OTRO]);
  });

  test("recorta los espacios que vengan alrededor", () => {
    expect(leerClaims({ proyectos: [` ${UNO} `] }).proyectos).toEqual([UNO]);
  });

  test("un claim con la forma equivocada se descarta sin tumbar la lectura", () => {
    // Arrange: el claim viene como texto en vez de lista.
    const claims = leerClaims({ sub: "usuario-1", proyectos: "no-es-una-lista" });

    // Assert: se pierde la lista y nada más. El usuario se sigue leyendo.
    expect(claims.usuarioId).toBe("usuario-1");
    expect(claims.proyectos).toEqual([]);
  });

  test("sin token no hay sesión que leer", () => {
    expect(leerClaims(null)).toEqual(SIN_SESION);
    expect(leerClaims(undefined)).toEqual(SIN_SESION);
  });

  test("sin fecha de expiración no se inventa una", () => {
    expect(leerClaims({ sub: "usuario-1" }).expira).toBeNull();
  });
});

describe("si el token menciona un proyecto", () => {
  test("lo encuentra cuando está", () => {
    expect(tokenMencionaProyecto(leerClaims({ proyectos: [UNO] }), UNO)).toBe(true);
  });

  test("y dice que no cuando no está", () => {
    // Esto es informativo, no autorización: quien decide es la política de
    // la base, que consulta la tabla y no el token.
    expect(tokenMencionaProyecto(leerClaims({ proyectos: [UNO] }), OTRO)).toBe(false);
  });
});

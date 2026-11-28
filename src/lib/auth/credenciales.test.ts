import { describe, expect, test } from "vitest";
import { esquemaCredenciales, esquemaRegistro, LARGO_MINIMO } from "./credenciales";

describe("el correo", () => {
  test("se limpia antes de comprobarlo, no después", () => {
    // Arrange: lo que deja un copiar y pegar.
    const crudo = { email: "  Martin@Ejemplo.CL  ", password: "cualquiera" };

    // Act
    const resultado = esquemaCredenciales.safeParse(crudo);

    // Assert: pasa, y llega en minúsculas para que coincida con lo guardado.
    expect(resultado.success).toBe(true);
    expect(resultado.data?.email).toBe("martin@ejemplo.cl");
  });

  test("uno sin arroba no pasa, y lo dice en castellano", () => {
    const resultado = esquemaCredenciales.safeParse({
      email: "martin",
      password: "cualquiera",
    });

    expect(resultado.success).toBe(false);
    expect(resultado.error?.issues[0].message).toBe("Ese correo no parece válido.");
  });

  test("un correo en blanco no pasa", () => {
    expect(
      esquemaCredenciales.safeParse({ email: "   ", password: "cualquiera" }).success,
    ).toBe(false);
  });
});

describe("la contraseña al iniciar sesión", () => {
  test("no se le exige largo: ya existe y el problema sería otro", () => {
    const resultado = esquemaCredenciales.safeParse({
      email: "martin@ejemplo.cl",
      password: "corta",
    });

    expect(resultado.success).toBe(true);
  });

  test("pero vacía no sirve", () => {
    const resultado = esquemaCredenciales.safeParse({
      email: "martin@ejemplo.cl",
      password: "",
    });

    expect(resultado.success).toBe(false);
    expect(resultado.error?.issues[0].message).toBe("Escribe tu contraseña.");
  });
});

describe("la contraseña al crear la cuenta", () => {
  test("se rechaza una más corta que el mínimo, antes de llamar a Supabase", () => {
    const resultado = esquemaRegistro.safeParse({
      email: "martin@ejemplo.cl",
      password: "a".repeat(LARGO_MINIMO - 1),
    });

    expect(resultado.success).toBe(false);
    expect(resultado.error?.issues[0].message).toContain(String(LARGO_MINIMO));
  });

  test("una del largo justo pasa", () => {
    expect(
      esquemaRegistro.safeParse({
        email: "martin@ejemplo.cl",
        password: "a".repeat(LARGO_MINIMO),
      }).success,
    ).toBe(true);
  });

  test("el mínimo es el mismo que exige Supabase", () => {
    expect(LARGO_MINIMO).toBe(8);
  });
});

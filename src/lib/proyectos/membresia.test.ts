import { describe, expect, test } from "vitest";
import {
  activos,
  candidatosATraspaso,
  inicial,
  nombreVisible,
  pendientes,
  puedeSalir,
} from "./membresia";
import type { EstadoMiembro, Miembro, RolProyecto } from "./tipos";

function miembro(
  usuario_id: string,
  rol: RolProyecto,
  estado: EstadoMiembro,
  perfiles: Miembro["perfiles"] = null,
): Miembro {
  return { usuario_id, rol, estado, creado_en: "2026-01-01T00:00:00Z", perfiles };
}

const EQUIPO: Miembro[] = [
  miembro("1", "propietario", "activo"),
  miembro("2", "editor", "activo"),
  miembro("3", "lector", "pendiente"),
  miembro("4", "editor", "pendiente"),
];

describe("quién participa", () => {
  test("solo cuenta como participante quien aceptó la invitación", () => {
    // Arrange: dos aceptaron y dos todavía no contestan.
    // Act
    const dentro = activos(EQUIPO);

    // Assert
    expect(dentro.map((m) => m.usuario_id)).toEqual(["1", "2"]);
  });

  test("las invitaciones sin contestar se pueden listar aparte", () => {
    expect(pendientes(EQUIPO).map((m) => m.usuario_id)).toEqual(["3", "4"]);
  });

  test("un equipo vacío no rompe ninguna de las dos listas", () => {
    expect(activos([])).toEqual([]);
    expect(pendientes([])).toEqual([]);
  });
});

describe("a quién se le puede traspasar el proyecto", () => {
  test("excluye al propietario actual, que es quien traspasa", () => {
    expect(candidatosATraspaso(EQUIPO).map((m) => m.usuario_id)).toEqual(["2"]);
  });

  test("excluye a quien fue invitado y todavía no acepta", () => {
    // Arrange: el único acompañante tiene la invitación sin contestar.
    const solo = [miembro("1", "propietario", "activo"), miembro("9", "editor", "pendiente")];

    // Act
    const candidatos = candidatosATraspaso(solo);

    // Assert: no hay a quién dejarle el proyecto todavía.
    expect(candidatos).toEqual([]);
  });
});

describe("quién se puede ir solo", () => {
  test("el propietario no puede salir sin traspasar primero", () => {
    expect(puedeSalir("propietario")).toBe(false);
  });

  test("un editor y un lector sí pueden salir", () => {
    expect(puedeSalir("editor")).toBe(true);
    expect(puedeSalir("lector")).toBe(true);
  });

  test("quien no participa no tiene de dónde salir", () => {
    expect(puedeSalir(null)).toBe(false);
  });
});

describe("cómo se escribe el nombre de alguien", () => {
  test("usa el nombre que la persona se puso", () => {
    expect(nombreVisible({ nombre: "Martín", email: "m27araya@ejemplo.cl" })).toBe("Martín");
  });

  test("sin nombre, usa el correo sin la parte de después de la arroba", () => {
    // El correo entero nunca se escribe: aparecería en cada captura.
    expect(nombreVisible({ nombre: null, email: "felipe.castro@ejemplo.cl" })).toBe(
      "felipe.castro",
    );
  });

  test("un nombre en blanco no cuenta como nombre", () => {
    expect(nombreVisible({ nombre: "   ", email: "pablo@ejemplo.cl" })).toBe("pablo");
  });

  test("sin perfil, no se inventa una identidad", () => {
    expect(nombreVisible(null)).toBe("alguien");
    expect(nombreVisible(undefined)).toBe("alguien");
  });

  test("la inicial va en mayúscula aunque el correo esté en minúsculas", () => {
    expect(inicial({ nombre: null, email: "pablo@ejemplo.cl" })).toBe("P");
  });
});

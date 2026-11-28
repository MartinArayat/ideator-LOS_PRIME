import { describe, expect, test } from "vitest";
import { leerEtapa3 } from "./etapa3";
import { leerEtapa4 } from "./etapa4";
import { clasificarPantallas, contarPorOrigen, EXPLICACION } from "./origen-pantallas";

/** Una API con un CRUD completo sobre Reserva y nada más. */
const ETAPA3 = leerEtapa3({
  endpoints: [
    { metodo: "GET", ruta: "/reservas", entidad: "Reserva", requiereAutenticacion: true },
    { metodo: "GET", ruta: "/reservas/{id}", entidad: "Reserva", requiereAutenticacion: true },
    { metodo: "POST", ruta: "/reservas", entidad: "Reserva", requiereAutenticacion: true },
  ],
});

function etapa4(nombres: string[]) {
  return leerEtapa4({
    pantallas: nombres.map((nombre) => ({ nombre, elementos: [] })),
  });
}

describe("de dónde salió cada pantalla", () => {
  test("un listado derivado de la API se reconoce como derivado", () => {
    // Arrange
    const pantallas = etapa4(["Listado de Reserva"]);

    // Act
    const clasificadas = clasificarPantallas(pantallas, ETAPA3);

    // Assert
    expect(clasificadas[0].origen).toBe("derivada");
  });

  test("el inicio de sesión también lo pone el código, no el modelo", () => {
    const clasificadas = clasificarPantallas(etapa4(["Inicio de sesión"]), ETAPA3);
    expect(clasificadas[0].origen).toBe("derivada");
  });

  test("una pantalla del recorrido no sale de la API, así que es propuesta", () => {
    // Arrange: nada en la API produce una pantalla con este nombre.
    const pantallas = etapa4(["Buscar disponibilidad"]);

    // Act
    const clasificadas = clasificarPantallas(pantallas, ETAPA3);

    // Assert
    expect(clasificadas[0].origen).toBe("propuesta");
  });

  test("una diferencia de plural no convierte una derivada en propuesta", () => {
    // El nombre guardado puede venir en plural de una regeneración anterior.
    const clasificadas = clasificarPantallas(etapa4(["Listado de Reservas"]), ETAPA3);
    expect(clasificadas[0].origen).toBe("derivada");
  });

  test("sin endpoints, todo lo que haya es propuesto", () => {
    const vacia = leerEtapa3({ endpoints: [] });
    const clasificadas = clasificarPantallas(etapa4(["Listado de Reserva"]), vacia);

    expect(clasificadas[0].origen).toBe("propuesta");
  });

  test("conserva el orden y no pierde ni agrega pantallas", () => {
    const pantallas = etapa4(["Inicio de sesión", "Buscar disponibilidad", "Detalle de Reserva"]);

    expect(clasificarPantallas(pantallas, ETAPA3).map((una) => una.pantalla.nombre)).toEqual([
      "Inicio de sesión",
      "Buscar disponibilidad",
      "Detalle de Reserva",
    ]);
  });
});

describe("el recuento", () => {
  test("separa cuántas puso el código y cuántas el modelo", () => {
    // Arrange: tres derivadas de la API y una del recorrido.
    const pantallas = etapa4([
      "Inicio de sesión",
      "Listado de Reserva",
      "Detalle de Reserva",
      "Confirmar la reserva",
    ]);

    // Act
    const recuento = contarPorOrigen(pantallas, ETAPA3);

    // Assert
    expect(recuento).toEqual({ derivadas: 3, propuestas: 1 });
  });

  test("sin pantallas no cuenta nada", () => {
    expect(contarPorOrigen(etapa4([]), ETAPA3)).toEqual({ derivadas: 0, propuestas: 0 });
  });
});

describe("la explicación de cada origen", () => {
  test("dice cómo se discute cada una, que es para lo que sirve saberlo", () => {
    expect(EXPLICACION.derivada).toContain("se cambia la API");
    expect(EXPLICACION.propuesta).toContain("opinable");
  });
});

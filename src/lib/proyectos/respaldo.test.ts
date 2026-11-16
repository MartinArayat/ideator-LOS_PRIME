import { describe, expect, it } from "vitest";
import { leerEstado } from "./estado";
import { descartarSinRespaldo, tieneRespaldo } from "./respaldo";

// Lo que el funcionario municipal escribió durante la corrida real.
const dicho = [
  "Somos la Dirección de Operaciones y queremos ordenar los reclamos de la calle",
  "Los vecinos reclaman por luminarias quemadas, baches y basura acumulada",
  "El jefe de zona asigna las cuadrillas y cierra las solicitudes",
  "Una solicitud cerrada no se reabre",
  "El vecino a veces no tiene correo ni celular",
].join(" \n ");

describe("tieneRespaldo", () => {
  it("acepta lo que el equipo dijo, aunque el modelo lo reformule", () => {
    expect(tieneRespaldo("Una solicitud cerrada no se puede reabrir", dicho)).toBe(true);
    expect(tieneRespaldo("El vecino no tiene correo ni celular", dicho)).toBe(true);
  });

  it("rechaza lo que el modelo agregó de su cosecha", () => {
    // Invenciones textuales de la corrida municipal.
    expect(tieneRespaldo("Dashboard con métricas en tiempo real", dicho)).toBe(false);
    expect(tieneRespaldo("Posibilidad de que el vecino adjunte fotos", dicho)).toBe(false);
    expect(tieneRespaldo("Si un servicio externo falla, se reintenta", dicho)).toBe(false);
  });
});

describe("descartarSinRespaldo", () => {
  it("deja los elementos respaldados y saca los inventados", () => {
    const previa = leerEstado({}).etapa1;
    const propuesta = leerEstado({
      etapa1: {
        reglasDeNegocio: [
          "Una solicitud cerrada no se reabre",
          "Validación de tipo no válido",
        ],
        casosBorde: ["El vecino no tiene correo ni celular", "Errores por permisos"],
      },
    }).etapa1;

    const resultado = descartarSinRespaldo(previa, propuesta, dicho);

    expect(resultado.reglasDeNegocio).toEqual(["Una solicitud cerrada no se reabre"]);
    expect(resultado.casosBorde).toEqual(["El vecino no tiene correo ni celular"]);
  });

  it("no toca lo que ya estaba guardado", () => {
    // Pudo haberlo escrito el equipo en el editor manual.
    const previa = leerEstado({
      etapa1: { casosBorde: ["Algo que escribió el equipo a mano"] },
    }).etapa1;

    const resultado = descartarSinRespaldo(previa, previa, dicho);

    expect(resultado.casosBorde).toEqual(["Algo que escribió el equipo a mano"]);
  });
});

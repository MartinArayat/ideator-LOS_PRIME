import { describe, expect, it } from "vitest";
import { leerEstado } from "./estado";
import { clasificarDecision, decisionesAbiertas, MOTIVO_DESCARTE } from "./certeza";

const bloqueante = (parcial: Record<string, unknown>) => ({
  id: "b1",
  pregunta: "¿Los vecinos deben autenticarse para crear reportes?",
  porQueBloquea: "Cambia el modelo de usuarios y los permisos",
  respuesta: null,
  resuelta: false,
  ...parcial,
});

describe("clasificarDecision", () => {
  it("marca como sin responder la que sigue abierta", () => {
    expect(clasificarDecision(bloqueante({})).situacion).toBe("sin responder");
  });

  it("marca como respondida la que tiene una respuesta con contenido", () => {
    const decision = clasificarDecision(
      bloqueante({ resuelta: true, respuesta: "Sí, con cuenta obligatoria" }),
    );

    expect(decision.situacion).toBe("respondida");
    expect(decision.respuesta).toBe("Sí, con cuenta obligatoria");
  });

  it("no da por decidida una pregunta cerrada con un «sí» suelto", () => {
    // El caso real: el usuario respondió "si" a una pregunta de tres opciones.
    const decision = clasificarDecision(bloqueante({ resuelta: true, respuesta: "si" }));

    expect(decision.situacion).toBe("sin responder");
  });

  it("distingue una decisión descartada de una respondida", () => {
    const decision = clasificarDecision(
      bloqueante({ resuelta: true, respuesta: MOTIVO_DESCARTE }),
    );

    expect(decision.situacion).toBe("descartada");
    expect(decision.respuesta).toBeNull();
  });
});

describe("decisionesAbiertas", () => {
  it("deja fuera las respondidas y las descartadas", () => {
    const estado = leerEstado({
      bloqueantes: [
        bloqueante({ id: "a", resuelta: true, respuesta: "Con cuenta obligatoria" }),
        bloqueante({ id: "b", resuelta: true, respuesta: MOTIVO_DESCARTE }),
        bloqueante({ id: "c", pregunta: "¿Se puede cancelar una solicitud?" }),
      ],
    });

    const abiertas = decisionesAbiertas(estado);

    expect(abiertas).toHaveLength(1);
    expect(abiertas[0].pregunta).toContain("cancelar");
  });
});

describe("decisiones cerradas con una no respuesta", () => {
  it("deja la decisión abierta cuando se respondió 'no sé'", () => {
    const decision = clasificarDecision(
      bloqueante({ resuelta: true, respuesta: "no sé, después lo vemos" }),
    );

    expect(decision.situacion).toBe("sin responder");
  });
});

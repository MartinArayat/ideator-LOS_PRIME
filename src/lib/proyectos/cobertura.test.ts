import { describe, expect, it } from "vitest";
import { leerEstado } from "./estado";
import { avanceEtapa1, etapa1Terminada, seccionesFaltantes } from "./cobertura";

const etapa1Completa = {
  problema: "Los pacientes olvidan sus horas",
  contexto: "Clínicas pequeñas sin recordatorios",
  situacionAMejorar: "Reducir las inasistencias",
  tiposDeUsuario: [{ nombre: "Paciente", caracteristicas: "Adulto", queEspera: "No olvidar" }],
  resultadosEsperados: ["Bajar las inasistencias a la mitad"],
  dentroDelMvp: ["Agendar hora"],
  fueraDelMvp: ["Pagos en línea"],
  recorridoPrincipal: ["Entra", "Agenda", "Recibe recordatorio"],
  requisitosFuncionales: ["Enviar recordatorio 24h antes"],
  reglasDeNegocio: ["No se puede agendar con menos de 2 horas"],
  restriccionesTecnicas: ["Debe funcionar en móvil"],
  integracionesExternas: ["WhatsApp"],
  casosBorde: ["El paciente no tiene teléfono registrado"],
  completa: false,
};

describe("cobertura de la etapa 1", () => {
  it("un proyecto nuevo no tiene ninguna sección cubierta", () => {
    const estado = leerEstado({});

    expect(seccionesFaltantes(estado.etapa1)).toHaveLength(8);
    expect(avanceEtapa1(estado.etapa1)).toBe(0);
  });

  it("no da por cubierto el problema si falta el contexto", () => {
    const estado = leerEstado({ etapa1: { problema: "Algo duele" } });
    const faltantes = seccionesFaltantes(estado.etapa1).map((s) => s.clave);

    expect(faltantes).toContain("problema");
  });

  it("cuenta el avance a medida que se completan secciones", () => {
    const estado = leerEstado({
      etapa1: { problema: "Un problema", contexto: "Un contexto" },
    });

    expect(avanceEtapa1(estado.etapa1)).toBe(13);
  });

  it("reconoce la etapa terminada cuando todo está cubierto y sin bloqueantes", () => {
    const estado = leerEstado({ etapa1: etapa1Completa });

    expect(etapa1Terminada(estado.etapa1, [])).toBe(true);
    expect(avanceEtapa1(estado.etapa1)).toBe(100);
  });

  it("no termina la etapa si queda un bloqueante sin resolver", () => {
    const estado = leerEstado({ etapa1: etapa1Completa });
    const bloqueante = {
      id: "b1",
      pregunta: "¿Un paciente puede tener varios médicos?",
      porQueBloquea: "Cambia la cardinalidad del modelo",
      respuesta: null,
      resuelta: false,
    };

    expect(etapa1Terminada(estado.etapa1, [bloqueante])).toBe(false);
  });
});

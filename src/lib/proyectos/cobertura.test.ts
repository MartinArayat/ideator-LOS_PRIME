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
  casosBorde: [
    "Si falta el teléfono del paciente, la hora se agenda igual y se avisa en el mesón",
    "Si el usuario no tiene permiso para anular, no ve el botón",
    "Si la hora no existe o ya fue anulada, se muestra que no se encontró",
    "Si WhatsApp no responde, se reintenta y se avisa por correo",
  ],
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
      etapa1: {
        problema: "Un problema",
        contexto: "Un contexto",
        situacionAMejorar: "Algo que mejorar",
      },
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

describe("secciones que exigen sus dos campos", () => {
  it("no da por cubiertos los requisitos si faltan las reglas de negocio", () => {
    const estado = leerEstado({
      etapa1: { requisitosFuncionales: ["Enviar recordatorio"] },
    });

    expect(seccionesFaltantes(estado.etapa1).map((s) => s.clave)).toContain("requisitos");
  });

  it("no da por cubierto el problema si falta la situación a mejorar", () => {
    const estado = leerEstado({
      etapa1: { problema: "Algo duele", contexto: "En algún lado" },
    });

    expect(seccionesFaltantes(estado.etapa1).map((s) => s.clave)).toContain("problema");
  });

  it("no acepta una política general como casos borde", () => {
    // La corrida municipal cerró la sección con un solo elemento.
    const estado = leerEstado({
      etapa1: { casosBorde: ["Política mixta ante errores"] },
    });

    expect(seccionesFaltantes(estado.etapa1).map((s) => s.clave)).toContain("casosBorde");
  });
});

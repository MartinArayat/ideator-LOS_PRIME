import { describe, expect, it } from "vitest";
import { leerEstado } from "./estado";
import { construirDocumentoProducto } from "./documento-producto";

const resumen = {
  resumenEjecutivo: "Un sistema para no perder horas médicas.",
  propuestaDeValor: "Que ningún paciente olvide su hora.",
};

const proyecto = leerEstado({
  etapa1: {
    problema: "Los pacientes faltan a sus horas",
    contexto: "Clínica pequeña sin recordatorios",
    situacionAMejorar: "Reducir las inasistencias",
    tiposDeUsuario: [
      { nombre: "Paciente", caracteristicas: "Adulto mayor", queEspera: "No olvidar" },
      { nombre: "Secretaria", caracteristicas: "Administrativa", queEspera: "Agendar rápido" },
    ],
    resultadosEsperados: ["Bajar las inasistencias a la mitad"],
    dentroDelMvp: ["Agendar hora"],
    fueraDelMvp: ["Pagos en línea"],
    recorridoPrincipal: ["Entra", "Agenda", "Recibe recordatorio"],
    requisitosFuncionales: ["Enviar recordatorio 24 horas antes"],
    reglasDeNegocio: ["No se puede agendar con menos de 2 horas de anticipación"],
    restriccionesTecnicas: ["Debe funcionar en celular"],
    integracionesExternas: ["WhatsApp Business"],
    casosBorde: ["El paciente no tiene teléfono registrado"],
  },
  etapa2: {
    explicacion: "Pacientes que agendan horas.",
    entidades: [
      {
        nombre: "Hora",
        descripcion: "Cita médica",
        atributos: [
          { nombre: "id", tipo: "uuid", esClavePrimaria: true, obligatorio: true },
          { nombre: "paciente_id", tipo: "uuid", referencia: "Paciente", obligatorio: true },
        ],
      },
    ],
    relaciones: [
      { desde: "Paciente", hacia: "Hora", cardinalidad: "1-N", descripcion: "Muchas horas" },
    ],
    aprobado: true,
  },
  etapa3: {
    endpoints: [
      {
        metodo: "POST",
        ruta: "/horas",
        operacion: "Agendar una hora",
        entidad: "Hora",
        requiereAutenticacion: true,
        rolesPermitidos: ["Secretaria"],
        cuerpo: [{ nombre: "fecha", tipo: "fecha_hora", obligatorio: true }],
        respuestas: [{ codigo: 201 }, { codigo: 401 }, { codigo: 403 }, { codigo: 422 }],
      },
    ],
    aprobado: true,
  },
  etapa4: {
    pantallas: [
      {
        nombre: "Agendar",
        proposito: "Elegir una hora disponible",
        esInicio: true,
        rolesQueLaVen: ["Paciente"],
        elementos: [{ nombre: "Calendario", tipo: "lista" }],
        endpoints: ["POST /horas"],
      },
    ],
    navegacion: [{ desde: "Agendar", hacia: "Agendar", accion: "Confirmar" }],
    aprobado: true,
  },
});

describe("construirDocumentoProducto", () => {
  const documento = construirDocumentoProducto("Horas médicas", proyecto, resumen);

  it("incluye el resumen y la propuesta de valor que redactó la IA", () => {
    expect(documento).toContain("Un sistema para no perder horas médicas.");
    expect(documento).toContain("Que ningún paciente olvide su hora.");
  });

  it("explica los tres niveles de certeza", () => {
    expect(documento).toContain("*Confirmado*");
    expect(documento).toContain("*Propuesto*");
    expect(documento).toContain("*Pendiente*");
  });

  it("marca lo que viene del usuario como confirmado y lo de la IA como propuesto", () => {
    expect(documento).toContain("## 3. Problema *Confirmado*");
    expect(documento).toContain("## 10. Modelo de datos *Propuesto*");
    expect(documento).toContain("## 11. API *Propuesto*");
  });

  it("construye la matriz de permisos cruzando roles con endpoints", () => {
    expect(documento).toContain("### Matriz de permisos");
    // Decia "—" cuando el rol no puede; ahora lo dice con palabras.
    expect(documento).toContain("| `POST /horas` | No | Sí |");
  });

  it("advierte que lo excluido del MVP no debe implementarse", () => {
    expect(documento).toContain("Pagos en línea");
    expect(documento).toContain("no debe implementarse");
  });

  it("numera los requisitos funcionales", () => {
    expect(documento).toContain("| RF-01 | Enviar recordatorio 24 horas antes | Confirmado |");
  });

  it("deriva criterios de aceptación de las reglas y los casos borde", () => {
    expect(documento).toContain("**CA-01**");
    expect(documento).toContain("**CA-02**");
    expect(documento).toContain("no falla en silencio");
  });

  it("documenta cada endpoint con sus códigos de respuesta", () => {
    expect(documento).toContain("### `POST /horas`");
    expect(documento).toContain("| 422 |");
    expect(documento).toContain("**Roles permitidos:** Secretaria");
  });

  it("incluye las pantallas con lo que consumen", () => {
    expect(documento).toContain("### Agendar _(punto de entrada)_");
    expect(documento).toContain("**Consume:** `POST /horas`");
  });

  it("informa cuando no surgieron decisiones bloqueantes", () => {
    expect(documento).toContain("No surgieron decisiones bloqueantes durante la definición.");
  });

  it("lista las decisiones que quedaron abiertas", () => {
    const conPendientes = leerEstado({
      bloqueantes: [
        {
          id: "b1",
          pregunta: "¿Quién agenda la hora?",
          porQueBloquea: "Cambia los permisos",
          respuesta: null,
          resuelta: false,
        },
      ],
    });

    const texto = construirDocumentoProducto("Prueba", conPendientes, resumen);

    expect(texto).toContain("¿Quién agenda la hora?");
    expect(texto).toContain("sin responder");
    // La advertencia evita que quien implemente decida por su cuenta.
    expect(texto).toContain("No deben resolverse por cuenta propia");
  });

  it("no se rompe con un proyecto vacío", () => {
    const vacio = construirDocumentoProducto("Vacío", leerEstado({}), resumen);

    expect(vacio).toContain("# Especificación del producto · Vacío");
    expect(vacio).toContain("_Sin definir._");
  });
});

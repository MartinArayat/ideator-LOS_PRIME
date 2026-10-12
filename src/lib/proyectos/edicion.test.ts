import { describe, expect, it } from "vitest";
import { leerEstado } from "./estado";
import {
  CAMPOS_EDITABLES,
  listaATexto,
  textoALista,
  textoAUsuarios,
  usuariosATexto,
  valorParaEstado,
  valorParaFormulario,
} from "./edicion";

describe("edición de listas", () => {
  it("convierte una lista en líneas y de vuelta", () => {
    const original = ["Agendar hora", "Recibir recordatorio"];

    expect(textoALista(listaATexto(original))).toEqual(original);
  });

  it("ignora líneas vacías y espacios sobrantes", () => {
    expect(textoALista("  Uno  \n\n   \n Dos ")).toEqual(["Uno", "Dos"]);
  });
});

describe("edición de tipos de usuario", () => {
  const usuarios = [
    { nombre: "Paciente", caracteristicas: "Adulto mayor", queEspera: "No olvidar su hora" },
    { nombre: "Secretaria", caracteristicas: "Administrativa", queEspera: "Agendar rápido" },
  ];

  it("mantiene la estructura al ir y volver", () => {
    expect(textoAUsuarios(usuariosATexto(usuarios))).toEqual(usuarios);
  });

  it("no pierde la línea cuando falta una parte", () => {
    const resultado = textoAUsuarios("Paciente | Adulto mayor");

    expect(resultado).toEqual([
      { nombre: "Paciente", caracteristicas: "Adulto mayor", queEspera: "" },
    ]);
  });
});

describe("campos del formulario", () => {
  it("muestra el texto guardado tal cual", () => {
    const etapa1 = leerEstado({ etapa1: { problema: "Los pacientes olvidan" } }).etapa1;
    const campo = CAMPOS_EDITABLES.problema[0];

    expect(valorParaFormulario(etapa1, campo)).toBe("Los pacientes olvidan");
  });

  it("guarda el texto sin espacios al inicio ni al final", () => {
    const campo = CAMPOS_EDITABLES.problema[0];

    expect(valorParaEstado(campo, "  Un problema  ")).toBe("Un problema");
  });

  it("guarda las listas separadas por línea", () => {
    const campo = CAMPOS_EDITABLES.casosBorde[0];

    expect(valorParaEstado(campo, "Sin teléfono\nSin conexión")).toEqual([
      "Sin teléfono",
      "Sin conexión",
    ]);
  });
});

import type { ClaveSeccion } from "./cobertura";
import type { Etapa1 } from "./estado";

/**
 * Edición manual de la etapa 1.
 *
 * El enunciado exige que el equipo pueda revisar y ajustar lo que propone la
 * Inteligencia Artificial. Aquí se define qué campos tiene cada sección y cómo
 * se traducen entre el formulario y el estado guardado.
 */

export type TipoCampo = "texto" | "lista" | "usuarios";

export type CampoEditable = {
  campo: keyof Etapa1;
  etiqueta: string;
  tipo: TipoCampo;
  ayuda?: string;
};

export const CAMPOS_EDITABLES: Record<ClaveSeccion, CampoEditable[]> = {
  problema: [
    { campo: "problema", etiqueta: "Problema", tipo: "texto" },
    { campo: "contexto", etiqueta: "Contexto en que ocurre", tipo: "texto" },
    { campo: "situacionAMejorar", etiqueta: "Qué debería mejorar", tipo: "texto" },
  ],
  usuarios: [
    {
      campo: "tiposDeUsuario",
      etiqueta: "Tipos de usuario",
      tipo: "usuarios",
      ayuda: "Uno por línea, con el formato: nombre | características | qué espera conseguir",
    },
  ],
  resultados: [
    {
      campo: "resultadosEsperados",
      etiqueta: "Resultados esperados",
      tipo: "lista",
      ayuda: "Uno por línea",
    },
  ],
  mvp: [
    { campo: "dentroDelMvp", etiqueta: "Entra en el MVP", tipo: "lista", ayuda: "Uno por línea" },
    { campo: "fueraDelMvp", etiqueta: "Queda fuera del MVP", tipo: "lista", ayuda: "Uno por línea" },
  ],
  recorrido: [
    {
      campo: "recorridoPrincipal",
      etiqueta: "Recorrido principal",
      tipo: "lista",
      ayuda: "Un paso por línea, en orden",
    },
  ],
  requisitos: [
    { campo: "requisitosFuncionales", etiqueta: "Requisitos funcionales", tipo: "lista" },
    { campo: "reglasDeNegocio", etiqueta: "Reglas de negocio", tipo: "lista" },
  ],
  restricciones: [
    { campo: "restriccionesTecnicas", etiqueta: "Restricciones técnicas", tipo: "lista" },
    { campo: "integracionesExternas", etiqueta: "Integraciones externas", tipo: "lista" },
  ],
  casosBorde: [
    {
      campo: "casosBorde",
      etiqueta: "Casos borde",
      tipo: "lista",
      ayuda: "Qué ocurre cuando algo falla o falta. Uno por línea",
    },
  ],
};

const SEPARADOR_USUARIO = "|";

export function listaATexto(valores: string[]): string {
  return valores.join("\n");
}

export function textoALista(texto: string): string[] {
  return texto
    .split("\n")
    .map((linea) => linea.trim())
    .filter((linea) => linea.length > 0);
}

export function usuariosATexto(usuarios: Etapa1["tiposDeUsuario"]): string {
  return usuarios
    .map((usuario) =>
      [usuario.nombre, usuario.caracteristicas, usuario.queEspera].join(
        ` ${SEPARADOR_USUARIO} `,
      ),
    )
    .join("\n");
}

/**
 * Convierte el texto del formulario en tipos de usuario.
 * Las partes que falten quedan vacías en vez de perderse la línea completa.
 */
export function textoAUsuarios(texto: string): Etapa1["tiposDeUsuario"] {
  return textoALista(texto).map((linea) => {
    const [nombre = "", caracteristicas = "", queEspera = ""] = linea
      .split(SEPARADOR_USUARIO)
      .map((parte) => parte.trim());
    return { nombre, caracteristicas, queEspera };
  });
}

/** Valor que se muestra en el formulario para un campo. */
export function valorParaFormulario(etapa1: Etapa1, campo: CampoEditable): string {
  switch (campo.tipo) {
    case "texto":
      return etapa1[campo.campo] as string;
    case "lista":
      return listaATexto(etapa1[campo.campo] as string[]);
    case "usuarios":
      return usuariosATexto(etapa1.tiposDeUsuario);
  }
}

/** Valor que se guarda en el estado a partir del formulario. */
export function valorParaEstado(
  campo: CampoEditable,
  texto: string,
): string | string[] | Etapa1["tiposDeUsuario"] {
  switch (campo.tipo) {
    case "texto":
      return texto.trim();
    case "lista":
      return textoALista(texto);
    case "usuarios":
      return textoAUsuarios(texto);
  }
}

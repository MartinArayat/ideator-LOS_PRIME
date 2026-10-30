import type { Etapa1, PreguntaBloqueante } from "./estado";

/**
 * Las 8 secciones que el enunciado exige cubrir en la etapa 1.
 * Sirven para dos cosas: mostrarle al equipo qué falta, y decidir en el backend
 * si la etapa puede cerrarse, sin depender de que el modelo lo declare.
 */
export const SECCIONES_ETAPA1 = [
  { clave: "problema", titulo: "Problema y contexto" },
  { clave: "usuarios", titulo: "Usuarios objetivo" },
  { clave: "resultados", titulo: "Resultados esperados" },
  { clave: "mvp", titulo: "Alcance del MVP" },
  { clave: "recorrido", titulo: "Recorrido principal" },
  { clave: "requisitos", titulo: "Requisitos y reglas de negocio" },
  { clave: "restricciones", titulo: "Restricciones e integraciones" },
  { clave: "casosBorde", titulo: "Casos borde" },
] as const;

export type ClaveSeccion = (typeof SECCIONES_ETAPA1)[number]["clave"];

/** El modelo declara a qué sección apunta su pregunta; puede equivocarse de nombre. */
export function esClaveSeccion(valor: string | null): valor is ClaveSeccion {
  return SECCIONES_ETAPA1.some((seccion) => seccion.clave === valor);
}

/** Qué campos del estado alimenta cada sección. */
export const CAMPOS_POR_SECCION: Record<ClaveSeccion, (keyof Etapa1)[]> = {
  problema: ["problema", "contexto", "situacionAMejorar"],
  usuarios: ["tiposDeUsuario"],
  resultados: ["resultadosEsperados"],
  mvp: ["dentroDelMvp", "fueraDelMvp"],
  recorrido: ["recorridoPrincipal"],
  requisitos: ["requisitosFuncionales", "reglasDeNegocio"],
  restricciones: ["restriccionesTecnicas", "integracionesExternas"],
  casosBorde: ["casosBorde"],
};

export type EstadoSeccion = {
  clave: ClaveSeccion;
  titulo: string;
  cubierta: boolean;
};

const hayTexto = (valor: string) => valor.trim().length > 0;
const hayLista = (valor: unknown[]) => valor.length > 0;

/**
 * Un solo caso borde es una política general, no los casos.
 *
 * La instrucción pide cubrir seis situaciones distintas —falta información,
 * la acción no se puede completar, sin permisos, el recurso no existe, datos
 * inválidos y el servicio externo no responde—, y con un único elemento la
 * sección se daba por cubierta igual.
 */
const MINIMO_CASOS_BORDE = 3;

/**
 * Una sección está cubierta cuando tiene información real, no solo el campo creado.
 *
 * Las secciones con dos campos exigen los dos: con un `||`, la etapa llegaba
 * al 100% con la mitad de los campos vacíos y el documento final salía sin
 * reglas de negocio.
 */
function estaCubierta(etapa1: Etapa1, clave: ClaveSeccion): boolean {
  switch (clave) {
    case "problema":
      return (
        hayTexto(etapa1.problema) &&
        hayTexto(etapa1.contexto) &&
        hayTexto(etapa1.situacionAMejorar)
      );
    case "usuarios":
      return hayLista(etapa1.tiposDeUsuario);
    case "resultados":
      return hayLista(etapa1.resultadosEsperados);
    case "mvp":
      return hayLista(etapa1.dentroDelMvp);
    case "recorrido":
      return hayLista(etapa1.recorridoPrincipal);
    case "requisitos":
      return hayLista(etapa1.requisitosFuncionales) && hayLista(etapa1.reglasDeNegocio);
    // Las integraciones externas pueden no existir; las restricciones técnicas
    // siempre existen, aunque sea el navegador en el que corre.
    case "restricciones":
      return hayLista(etapa1.restriccionesTecnicas);
    case "casosBorde":
      return etapa1.casosBorde.length >= MINIMO_CASOS_BORDE;
  }
}

export function revisarCobertura(etapa1: Etapa1): EstadoSeccion[] {
  return SECCIONES_ETAPA1.map((seccion) => ({
    clave: seccion.clave,
    titulo: seccion.titulo,
    cubierta: estaCubierta(etapa1, seccion.clave),
  }));
}

export function seccionesFaltantes(etapa1: Etapa1): EstadoSeccion[] {
  return revisarCobertura(etapa1).filter((seccion) => !seccion.cubierta);
}

/**
 * Decide en el servidor si la etapa 1 puede darse por terminada.
 * No se confía en el "completa" que declara el modelo: se verifica.
 */
export function etapa1Terminada(
  etapa1: Etapa1,
  bloqueantes: PreguntaBloqueante[],
): boolean {
  const sinPendientes = bloqueantes.every((pregunta) => pregunta.resuelta);
  return seccionesFaltantes(etapa1).length === 0 && sinPendientes;
}

/** Porcentaje de avance, para mostrarlo en la interfaz. */
export function avanceEtapa1(etapa1: Etapa1): number {
  const cubiertas = revisarCobertura(etapa1).filter((s) => s.cubierta).length;
  return Math.round((cubiertas / SECCIONES_ETAPA1.length) * 100);
}

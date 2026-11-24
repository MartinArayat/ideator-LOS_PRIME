import type { EstadoProyecto, Etapa1 } from "./estado";

/**
 * Cascada: qué pasa con las etapas de abajo cuando cambia la definición.
 *
 * Las etapas 2 a 5 se derivan de la 1. El modelo de datos sale de los
 * requisitos, la API sale del modelo, las pantallas salen de la API y la
 * arquitectura sale de todo lo anterior. Si la definición cambia, lo de
 * abajo deja de corresponder con ella, le guste a quien le guste.
 *
 * Por eso al editar la etapa 1 se les quita la aprobación: hay que volver a
 * mirar cada una con la definición nueva delante. Lo que no se hace es
 * borrar el trabajo. Desaprobar obliga a revisar; borrar obligaría a
 * empezar de cero, y eso castiga al que corrige una palabra.
 */

export type EtapaAfectada = { numero: number; titulo: string };

const TITULOS: Record<number, string> = {
  2: "Modelo de datos",
  3: "Backend y API",
  4: "Frontend",
  5: "Arquitectura",
  6: "Pruebas y datos",
};

/**
 * Campos de la etapa 1 que describen el producto.
 *
 * Queda fuera `completa`, que no es parte de la definición sino un cálculo
 * sobre ella: si entrara, guardar una sección sin tocar nada podría contar
 * como cambio solo porque el indicador se recalculó.
 */
const CAMPOS_DE_LA_DEFINICION = [
  "problema",
  "contexto",
  "situacionAMejorar",
  "tiposDeUsuario",
  "resultadosEsperados",
  "dentroDelMvp",
  "fueraDelMvp",
  "recorridoPrincipal",
  "requisitosFuncionales",
  "reglasDeNegocio",
  "restriccionesTecnicas",
  "integracionesExternas",
  "casosBorde",
] as const satisfies readonly (keyof Etapa1)[];

/**
 * Si cambió algo de la definición.
 *
 * Se compara el contenido entero y no campo a campo con reglas propias: el
 * orden de las listas también importa, porque el recorrido principal es un
 * flujo y cambiarle el orden cambia el producto.
 */
export function cambioLaDefinicion(antes: Etapa1, despues: Etapa1): boolean {
  return CAMPOS_DE_LA_DEFINICION.some(
    (campo) => JSON.stringify(antes[campo]) !== JSON.stringify(despues[campo]),
  );
}

/**
 * Etapas que perderían algo si la definición cambia ahora.
 *
 * Solo las aprobadas: una etapa generada pero todavía sin aprobar no pierde
 * nada, porque ya estaba pendiente de revisión.
 */
export function etapasQueSeDesactualizan(estado: EstadoProyecto): EtapaAfectada[] {
  const aprobadas = [
    estado.etapa2.aprobado,
    estado.etapa3.aprobado,
    estado.etapa4.aprobado,
    estado.etapa5.aprobado,
    estado.etapa6.aprobado,
  ];

  return aprobadas.flatMap((aprobada, indice) => {
    const numero = indice + 2;
    return aprobada ? [{ numero, titulo: TITULOS[numero] }] : [];
  });
}

/** Si al cambiar la definición se perdería algo: etapas aprobadas o documentos. */
export function hayAlgoQueDesactualizar(estado: EstadoProyecto): boolean {
  return (
    etapasQueSeDesactualizan(estado).length > 0 ||
    estado.documentos.generadoEn !== null
  );
}

/**
 * Nuevo estado con las etapas de abajo pendientes de revisión otra vez.
 *
 * Los documentos se borran porque se escribieron a partir de la definición
 * anterior: dejarlos descargables sería entregar algo que ya no describe el
 * producto.
 */
export function aplicarCascada(estado: EstadoProyecto): EstadoProyecto {
  return {
    ...estado,
    etapa2: { ...estado.etapa2, aprobado: false },
    etapa3: { ...estado.etapa3, aprobado: false },
    etapa4: { ...estado.etapa4, aprobado: false },
    etapa5: { ...estado.etapa5, aprobado: false },
    etapa6: { ...estado.etapa6, aprobado: false },
    // Leyó una especificación que ya no es esta.
    revisionProfunda: { hallazgos: [], generadoEn: null, modelo: "" },
    documentos: { producto: "", arquitectura: "", generadoEn: null },
  };
}

/** Las etapas afectadas en una frase: «el modelo de datos, la API y el frontend». */
export function listarEtapas(afectadas: EtapaAfectada[]): string {
  const nombres = afectadas.map((etapa) => `la etapa ${etapa.numero} (${etapa.titulo})`);
  if (nombres.length === 0) return "";
  if (nombres.length === 1) return nombres[0];
  return `${nombres.slice(0, -1).join(", ")} y ${nombres[nombres.length - 1]}`;
}

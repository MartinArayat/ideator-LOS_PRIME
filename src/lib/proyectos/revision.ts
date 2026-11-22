import { bloqueantesPendientes, type EstadoProyecto } from "./estado";
import { etapa1Terminada, seccionesFaltantes } from "./cobertura";
import { leerEtapa2, problemasDelModelo } from "./etapa2";
import { leerEtapa3, problemasDeLaApi } from "./etapa3";
import { leerEtapa4, problemasDelFrontend } from "./etapa4";
import { DIMENSIONES, leerEtapa5, problemasDeLaArquitectura } from "./etapa5";
import { leerEtapa6, problemasDeLasPruebas } from "./etapa6";
import { CATALOGO } from "./catalogo-arquitectura";
import { buscarContradicciones } from "./contradicciones";

/**
 * Revisión consolidada previa a generar los documentos.
 *
 * El enunciado es explícito: antes de permitir la generación definitiva hay que
 * comprobar que no existan decisiones críticas pendientes, inconsistencias
 * importantes ni preguntas bloqueantes sin resolver.
 */

export type Hallazgo = {
  origen: string;
  texto: string;
  /** Un pendiente impide generar; un aviso solo se informa. */
  bloquea: boolean;
};

export type EstadoEtapa = {
  numero: number;
  titulo: string;
  completa: boolean;
  aprobada: boolean | null;
  resumen: string;
};

export type Revision = {
  etapas: EstadoEtapa[];
  hallazgos: Hallazgo[];
  listoParaGenerar: boolean;
};

export function revisarProyecto(estado: EstadoProyecto): Revision {
  const etapa2 = leerEtapa2(estado.etapa2);
  const etapa3 = leerEtapa3(estado.etapa3);
  const etapa4 = leerEtapa4(estado.etapa4);
  const etapa5 = leerEtapa5(estado.etapa5);
  const etapa6 = leerEtapa6(estado.etapa6);
  const entidades = etapa2.entidades.map((entidad) => entidad.nombre);
  const roles = estado.etapa1.tiposDeUsuario.map((usuario) => usuario.nombre);

  const hallazgos: Hallazgo[] = [];

  const faltantes = seccionesFaltantes(estado.etapa1);
  for (const seccion of faltantes) {
    hallazgos.push({
      origen: "Etapa 1",
      texto: `Falta definir «${seccion.titulo}».`,
      bloquea: true,
    });
  }
  for (const pregunta of bloqueantesPendientes(estado)) {
    hallazgos.push({
      origen: "Etapa 1",
      texto: `Decisión bloqueante sin resolver: ${pregunta.pregunta}`,
      bloquea: true,
    });
  }

  const porEtapa: [string, boolean, string[], boolean][] = [
    ["Etapa 2", etapa2.entidades.length > 0, problemasDelModelo(etapa2), etapa2.aprobado],
    ["Etapa 3", etapa3.endpoints.length > 0, problemasDeLaApi(etapa3, entidades), etapa3.aprobado],
    ["Etapa 4", etapa4.pantallas.length > 0, problemasDelFrontend(etapa4, etapa3, roles), etapa4.aprobado],
    [
      "Etapa 5",
      Object.values(etapa5.seleccion).some(Boolean),
      problemasDeLaArquitectura(etapa5, CATALOGO),
      etapa5.aprobado,
    ],
    [
      "Etapa 6",
      etapa6.casos.length > 0,
      problemasDeLasPruebas(etapa6, etapa2, etapa3),
      etapa6.aprobado,
    ],
  ];

  for (const [titulo, existe, problemas, aprobada] of porEtapa) {
    if (!existe) {
      hallazgos.push({ origen: titulo, texto: "Todavía no se ha generado.", bloquea: true });
      continue;
    }
    for (const problema of problemas) {
      hallazgos.push({ origen: titulo, texto: problema, bloquea: true });
    }
    if (!aprobada) {
      hallazgos.push({ origen: titulo, texto: "Está generada pero sin aprobar.", bloquea: true });
    }
  }

  for (const contradiccion of buscarContradicciones(estado.etapa1, etapa2, etapa3, etapa4)) {
    hallazgos.push({
      origen: contradiccion.entre,
      texto: contradiccion.texto,
      bloquea: contradiccion.bloquea,
    });
  }

  const elegidas = Object.values(etapa5.seleccion).filter(Boolean).length;

  const etapas: EstadoEtapa[] = [
    {
      numero: 1,
      titulo: "Definición del producto",
      completa: etapa1Terminada(estado.etapa1, estado.bloqueantes),
      aprobada: null,
      resumen: `${8 - faltantes.length} de 8 secciones definidas`,
    },
    {
      numero: 2,
      titulo: "Modelo de datos",
      completa: etapa2.entidades.length > 0,
      aprobada: etapa2.aprobado,
      resumen: `${etapa2.entidades.length} entidades, ${etapa2.relaciones.length} relaciones`,
    },
    {
      numero: 3,
      titulo: "Backend y API",
      completa: etapa3.endpoints.length > 0,
      aprobada: etapa3.aprobado,
      resumen: `${etapa3.endpoints.length} endpoints`,
    },
    {
      numero: 4,
      titulo: "Frontend",
      completa: etapa4.pantallas.length > 0,
      aprobada: etapa4.aprobado,
      resumen: `${etapa4.pantallas.length} pantallas, ${etapa4.navegacion.length} transiciones`,
    },
    {
      numero: 5,
      titulo: "Arquitectura",
      completa: elegidas === DIMENSIONES.length,
      aprobada: etapa5.aprobado,
      resumen: `${elegidas} de ${DIMENSIONES.length} recetas elegidas`,
    },
    {
      numero: 6,
      titulo: "Pruebas y datos de prueba",
      completa: etapa6.casos.length > 0,
      aprobada: etapa6.aprobado,
      resumen: `${etapa6.casos.length} casos, ${etapa6.datos.length} conjuntos de datos`,
    },
  ];

  return {
    etapas,
    hallazgos,
    listoParaGenerar: !hallazgos.some((hallazgo) => hallazgo.bloquea),
  };
}

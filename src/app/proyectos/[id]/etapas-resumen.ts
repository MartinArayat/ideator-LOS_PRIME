import { etapa1Terminada, revisarCobertura } from "@/lib/proyectos/cobertura";
import type { EstadoProyecto } from "@/lib/proyectos/estado";
import { leerEtapa2 } from "@/lib/proyectos/etapa2";
import { leerEtapa3 } from "@/lib/proyectos/etapa3";
import { leerEtapa4 } from "@/lib/proyectos/etapa4";
import { DIMENSIONES, leerEtapa5 } from "@/lib/proyectos/etapa5";
import { leerEtapa6 } from "@/lib/proyectos/etapa6";

/**
 * Estado de las cinco etapas, en una sola lectura.
 *
 * Lo usan el menú lateral y la pantalla de resumen. Antes cada pantalla lo
 * calculaba por su cuenta y era fácil que una dijera una cosa y otra, otra.
 */

export type ResumenEtapa = {
  numero: number;
  titulo: string;
  /**
   * Nombre de una palabra, para el riel de la barra.
   *
   * Seis títulos completos en fila no caben en una pantalla normal, y la
   * alternativa era que la barra scrollara. En el riel el número y la
   * posición ya dan el contexto; el título completo está en la pantalla.
   */
  corto: string;
  /** Terminada o aprobada, según corresponda a la etapa. */
  lista: boolean;
  empezada: boolean;
  detalle: string;
};

export function resumirEtapas(estado: EstadoProyecto): ResumenEtapa[] {
  const etapa2 = leerEtapa2(estado.etapa2);
  const etapa3 = leerEtapa3(estado.etapa3);
  const etapa4 = leerEtapa4(estado.etapa4);
  const etapa5 = leerEtapa5(estado.etapa5);
  const etapa6 = leerEtapa6(estado.etapa6);

  const cubiertas = revisarCobertura(estado.etapa1).filter((s) => s.cubierta).length;
  const recetas = Object.values(etapa5.seleccion).filter(Boolean).length;

  return [
    {
      numero: 1,
      titulo: "Definición",
      corto: "Definición",
      lista: etapa1Terminada(estado.etapa1, estado.bloqueantes),
      empezada: estado.conversacion.length > 0,
      detalle: `${cubiertas} de 8 secciones`,
    },
    {
      numero: 2,
      titulo: "Modelo de datos",
      corto: "Datos",
      lista: etapa2.aprobado,
      empezada: etapa2.entidades.length > 0,
      detalle: etapa2.entidades.length > 0 ? `${etapa2.entidades.length} entidades` : "sin generar",
    },
    {
      numero: 3,
      titulo: "Backend y API",
      corto: "API",
      lista: etapa3.aprobado,
      empezada: etapa3.endpoints.length > 0,
      detalle: etapa3.endpoints.length > 0 ? `${etapa3.endpoints.length} endpoints` : "sin generar",
    },
    {
      numero: 4,
      titulo: "Frontend",
      corto: "Frontend",
      lista: etapa4.aprobado,
      empezada: etapa4.pantallas.length > 0,
      detalle: etapa4.pantallas.length > 0 ? `${etapa4.pantallas.length} pantallas` : "sin generar",
    },
    {
      numero: 5,
      titulo: "Arquitectura",
      corto: "Arquitectura",
      lista: etapa5.aprobado,
      empezada: recetas > 0,
      detalle: recetas > 0 ? `${recetas} de ${DIMENSIONES.length} recetas` : "sin recomendar",
    },
    {
      numero: 6,
      titulo: "Pruebas y datos",
      corto: "Pruebas",
      lista: etapa6.aprobado,
      empezada: etapa6.casos.length > 0,
      detalle:
        etapa6.casos.length > 0
          ? `${etapa6.casos.length} casos · ${etapa6.datos.length} conjuntos`
          : "sin proponer",
    },
  ];
}

/** En qué etapa conviene seguir: la primera que no esté lista. */
export function etapaEnCurso(etapas: ResumenEtapa[]): ResumenEtapa | null {
  return etapas.find((etapa) => !etapa.lista) ?? null;
}

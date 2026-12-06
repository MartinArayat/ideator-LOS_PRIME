/** Cómo se lee en el historial el nombre de cada dimensión. */
const NOMBRE_DIMENSION: Record<string, string> = {
  datos: "la base de datos",
  backend: "el backend",
  frontend: "el frontend",
  operacion: "la operación",
};

/**
 * Describe cada entrada del historial usando el detalle guardado, para que se
 * vea qué cambió exactamente y no solo que "algo" pasó.
 */
export function describirCambio(accion: string, detalle: Record<string, unknown>): string {
  const texto = (clave: string) =>
    typeof detalle[clave] === "string" ? (detalle[clave] as string) : null;

  switch (accion) {
    case "proyecto_creado": {
      const nombre = texto("nombre");
      return nombre ? `creó el proyecto «${nombre}»` : "creó el proyecto";
    }
    case "miembro_invitado": {
      const email = texto("email");
      const rol = texto("rol");
      if (email && rol) return `invitó a ${email} como ${rol}`;
      return email ? `invitó a ${email}` : "invitó a alguien";
    }
    case "invitacion_aceptada":
      return "aceptó la invitación y entró al proyecto";
    case "invitacion_rechazada":
      return "rechazó la invitación";
    case "miembro_salio":
      return "salió del proyecto";
    case "propiedad_traspasada": {
      const quien = texto("nuevo");
      return quien
        ? `traspasó la propiedad del proyecto a ${quien}`
        : "traspasó la propiedad del proyecto";
    }
    case "miembro_eliminado": {
      const email = texto("email");
      return email ? `quitó a ${email}` : "quitó a un miembro";
    }
    case "modelo_propuesto": {
      const n = detalle.entidades;
      return typeof n === "number" ? `generó el modelo de datos con ${n} entidades` : "generó el modelo de datos";
    }
    case "api_generada": {
      const n = detalle.endpoints;
      return typeof n === "number" ? `especificó la API con ${n} endpoints` : "especificó la API";
    }
    case "pantallas_generadas": {
      const n = detalle.pantallas;
      return typeof n === "number" ? `definió ${n} pantallas` : "definió las pantallas";
    }
    case "documentos_generados":
      return "generó los documentos finales";
    case "pruebas_propuestas": {
      const casos = detalle.casos;
      return typeof casos === "number"
        ? `propuso el plan de pruebas con ${casos} casos`
        : "propuso el plan de pruebas";
    }
    case "pruebas_aprobadas":
      return "aprobó el plan de pruebas y los datos de prueba";
    case "etapas_desactualizadas": {
      const etapas = texto("etapas");
      return etapas
        ? `cambió la definición, así que ${etapas} quedaron pendientes otra vez`
        : "cambió la definición y las etapas de abajo quedaron pendientes otra vez";
    }
    case "pantallas_aprobadas":
      return "aprobó las pantallas y la navegación";
    case "arquitectura_recomendada": {
      // La arquitectura se propone de a una dimensión, así que son cuatro
      // entradas. Sin decir cuál, las cuatro quedaban con el mismo texto.
      const n = detalle.recetas;
      const dimension = texto("dimension");
      const cuantas = typeof n === "number" ? `${n} opciones` : "opciones";

      if (!dimension) return `propuso ${cuantas} de arquitectura`;
      return `propuso ${cuantas} para ${NOMBRE_DIMENSION[dimension] ?? dimension}`;
    }
    case "arquitectura_aprobada":
      return "aprobó la arquitectura";
    case "api_aprobada":
      return "aprobó la especificación de la API";
    case "modelo_editado":
      return "editó el modelo de datos";
    case "modelo_aprobado":
      return "aprobó el modelo de datos";
    case "bloqueante_descartado": {
      const pregunta = texto("pregunta");
      return pregunta ? `descartó la pregunta «${pregunta}»` : "descartó una pregunta bloqueante";
    }
    case "etapa1_editada": {
      const seccion = texto("seccion");
      return seccion ? `editó a mano «${seccion}»` : "editó la etapa 1 a mano";
    }
    case "etapa1_actualizada": {
      const resumen = texto("resumen");
      const bloqueantes = detalle.bloqueantes;
      const aviso =
        typeof bloqueantes === "number" && bloqueantes > 0
          ? ` · ${bloqueantes} bloqueante${bloqueantes === 1 ? "" : "s"}`
          : "";
      return resumen ? `avanzó la etapa 1: ${resumen}${aviso}` : `avanzó la etapa 1${aviso}`;
    }
    default:
      return accion;
  }
}

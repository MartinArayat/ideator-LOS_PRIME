export type RolProyecto = "propietario" | "editor" | "lector";

export type Proyecto = {
  id: string;
  nombre: string;
  descripcion: string | null;
  creador_id: string;
  estado: unknown;
  etapa_actual: number;
  creado_en: string;
  actualizado_en: string;
};

export type Miembro = {
  usuario_id: string;
  rol: RolProyecto;
  creado_en: string;
  perfiles: { email: string; nombre: string | null } | null;
};

export type EntradaHistorial = {
  id: number;
  accion: string;
  detalle: Record<string, unknown>;
  creado_en: string;
  perfiles: { email: string; nombre: string | null } | null;
};

/** Acciones que quedan registradas en el historial del proyecto. */
export const ACCIONES = {
  proyectoCreado: "proyecto_creado",
  miembroInvitado: "miembro_invitado",
  miembroEliminado: "miembro_eliminado",
  etapa1Actualizada: "etapa1_actualizada",
  etapa1Editada: "etapa1_editada",
  bloqueanteDescartado: "bloqueante_descartado",
  modeloPropuesto: "modelo_propuesto",
  modeloEditado: "modelo_editado",
  modeloAprobado: "modelo_aprobado",
  apiGenerada: "api_generada",
  apiAprobada: "api_aprobada",
  pantallasGeneradas: "pantallas_generadas",
  pantallasAprobadas: "pantallas_aprobadas",
  arquitecturaRecomendada: "arquitectura_recomendada",
  arquitecturaAprobada: "arquitectura_aprobada",
  documentosGenerados: "documentos_generados",
  revisionProfunda: "revision_profunda",
  pruebasPropuestas: "pruebas_propuestas",
  pruebasAprobadas: "pruebas_aprobadas",
  etapasDesactualizadas: "etapas_desactualizadas",
} as const;

export type Accion = (typeof ACCIONES)[keyof typeof ACCIONES];

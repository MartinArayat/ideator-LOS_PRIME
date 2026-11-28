export type RolProyecto = "propietario" | "editor" | "lector";

/** Una invitación sin contestar no da acceso a nada. */
export type EstadoMiembro = "pendiente" | "activo";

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
  estado: EstadoMiembro;
  creado_en: string;
  perfiles: { email: string; nombre: string | null } | null;
};

/** Una invitación que me llegó y todavía no contesto. */
export type Invitacion = {
  proyecto_id: string;
  nombre: string;
  rol: RolProyecto;
  /** Quién invita, por su nombre. Nunca su correo. */
  invitado_por: string | null;
  creado_en: string;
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
  invitacionAceptada: "invitacion_aceptada",
  invitacionRechazada: "invitacion_rechazada",
  miembroSalio: "miembro_salio",
  propiedadTraspasada: "propiedad_traspasada",
} as const;

export type Accion = (typeof ACCIONES)[keyof typeof ACCIONES];

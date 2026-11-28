import type { Miembro, RolProyecto } from "./tipos";

/**
 * Quién participa de verdad y quién todavía no contestó.
 *
 * Son cuatro funciones de una línea, pero estaban escritas a mano en tres
 * pantallas distintas y con criterios que ya empezaban a no coincidir: la
 * barra contaba las invitaciones sin contestar como si fueran participantes.
 * Aquí la respuesta es una sola y se puede probar sin levantar la base.
 */

/** Perfil mínimo: lo que hace falta para escribir el nombre de alguien. */
type Perfil = { nombre?: string | null; email?: string | null } | null | undefined;

/** Los que aceptaron. Son los únicos que ven el proyecto. */
export function activos(miembros: Miembro[]): Miembro[] {
  return miembros.filter((miembro) => miembro.estado === "activo");
}

/** Invitaciones enviadas y sin contestar. */
export function pendientes(miembros: Miembro[]): Miembro[] {
  return miembros.filter((miembro) => miembro.estado === "pendiente");
}

/**
 * A quién se le puede dejar el proyecto.
 *
 * Tiene que haber aceptado: dejarle un proyecto a alguien que ni siquiera
 * contestó la invitación lo deja sin dueño efectivo. Y no puede ser el
 * propietario actual, que es quien está traspasando.
 */
export function candidatosATraspaso(miembros: Miembro[]): Miembro[] {
  return activos(miembros).filter((miembro) => miembro.rol !== "propietario");
}

/**
 * Si alguien se puede ir por su cuenta.
 *
 * El propietario no: su proyecto quedaría sin nadie que pueda invitar, cambiar
 * roles ni borrarlo. Primero traspasa, y entonces sí.
 */
export function puedeSalir(rol: RolProyecto | null): boolean {
  return rol !== null && rol !== "propietario";
}

/**
 * Con qué nombre se ve a alguien.
 *
 * El nombre que se puso, y si no tiene, la parte del correo antes de la
 * arroba. El correo entero no se escribe nunca en una pantalla compartida:
 * aparece en cualquier captura y en cualquier demostración.
 */
export function nombreVisible(perfil: Perfil): string {
  const nombre = perfil?.nombre?.trim();
  if (nombre) return nombre;

  const correo = perfil?.email?.trim() ?? "";
  return correo.split("@")[0] || "alguien";
}

/** La primera letra, para la ficha redonda. */
export function inicial(perfil: Perfil): string {
  return nombreVisible(perfil).slice(0, 1).toUpperCase();
}

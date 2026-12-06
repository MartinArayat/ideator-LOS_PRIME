import { z } from "zod";
import type { Etapa3 } from "./etapa3";
import { rolConocido } from "./roles";
import { normalizarNombre } from "./texto";

/**
 * Etapa 4: frontend.
 *
 * El enunciado pide las pantallas principales con una representación visual, un
 * mapa de navegación entre ellas, coherencia con el alcance (ni pantallas de
 * más ni funcionalidades sin pantalla) y vistas distintas según el rol.
 */

export const esquemaElemento = z.object({
  nombre: z.string().min(1),
  tipo: z.enum(["dato", "accion", "formulario", "lista"]).default("dato"),
  descripcion: z.string().default(""),
});

/**
 * Las cinco situaciones que toda pantalla de datos tiene que resolver.
 *
 * Una pantalla no es solo lo que se ve cuando todo sale bien. Lo que hace
 * mientras carga, cuando no hay nada, cuando falla, cuando el rol no alcanza
 * y cuando la sesión venció es parte de su definición, y es donde las
 * implementaciones se separan de la especificación.
 */
export const SITUACIONES = [
  { clave: "carga", titulo: "Mientras carga" },
  { clave: "vacio", titulo: "Sin datos" },
  { clave: "error", titulo: "Si falla" },
  { clave: "sinPermiso", titulo: "Sin permiso" },
  { clave: "sesionVencida", titulo: "Sesión vencida" },
] as const;

export const esquemaSituacion = z.enum([
  "carga",
  "vacio",
  "error",
  "sinPermiso",
  "sesionVencida",
]);

export const esquemaEstado = z.object({
  situacion: esquemaSituacion,
  queMuestra: z.string().default(""),
});

export type Situacion = z.infer<typeof esquemaSituacion>;
export type EstadoDePantalla = z.infer<typeof esquemaEstado>;

export const esquemaPantalla = z.object({
  nombre: z.string().min(1),
  proposito: z.string().default(""),
  esInicio: z.boolean().default(false),
  rolesQueLaVen: z.array(z.string()).default([]),
  elementos: z.array(esquemaElemento).default([]),
  /** Endpoints que la pantalla consume, en formato "MÉTODO /ruta". */
  endpoints: z.array(z.string()).default([]),
  /** Qué muestra en cada una de las cinco situaciones. */
  estados: z.array(esquemaEstado).default([]),
});

export const esquemaNavegacion = z.object({
  desde: z.string().min(1),
  hacia: z.string().min(1),
  accion: z.string().default(""),
});

export const esquemaEtapa4 = z.object({
  pantallas: z.array(esquemaPantalla).default([]),
  navegacion: z.array(esquemaNavegacion).default([]),
  aprobado: z.boolean().default(false),
});

export type Elemento = z.infer<typeof esquemaElemento>;
export type Pantalla = z.infer<typeof esquemaPantalla>;
export type Navegacion = z.infer<typeof esquemaNavegacion>;
export type Etapa4 = z.infer<typeof esquemaEtapa4>;

export function etapa4Vacia(): Etapa4 {
  return esquemaEtapa4.parse({});
}

export function leerEtapa4(valor: unknown): Etapa4 {
  const resultado = esquemaEtapa4.safeParse(valor ?? {});
  return resultado.success ? resultado.data : etapa4Vacia();
}

/**
 * Busca una pantalla por nombre sin tropezar con una mayúscula.
 *
 * El modelo escribió «Listado de Reclamos» en la navegación y la pantalla se
 * llamaba «Listado de Reclamo». Son la misma: la comparación ignora
 * mayúsculas, tildes y el plural.
 */
export function buscarPantalla(pantallas: Pantalla[], nombre: string): Pantalla | null {
  const buscado = normalizarNombre(nombre);
  return pantallas.find((pantalla) => normalizarNombre(pantalla.nombre) === buscado) ?? null;
}

export function clavesDeEndpoints(etapa3: Etapa3): string[] {
  return etapa3.endpoints.map((endpoint) => `${endpoint.metodo} ${endpoint.ruta}`);
}

/**
 * Comprueba la coherencia en los dos sentidos que exige el enunciado: que la
 * interfaz no ofrezca lo que el backend no tiene, y que ninguna operación del
 * backend quede sin pantalla.
 */
/**
 * Avisos del frontend: no impiden aprobar.
 *
 * Un endpoint sin pantalla es un hueco de cobertura, no algo que impida
 * construir la interfaz, y muchas veces es correcto: el CRUD de un catálogo
 * que nadie administra todavía, o el login, que la pantalla de sesión usa sin
 * declararlo. Con 64 endpoints esto dejaba la etapa bloqueada por quince
 * avisos de los cuales ninguno era un error.
 */
export function avisosDelFrontend(etapa4: Etapa4, etapa3: Etapa3): string[] {
  if (etapa4.pantallas.length === 0) return [];

  const avisos: string[] = [];

  const usados = new Set(etapa4.pantallas.flatMap((pantalla) => pantalla.endpoints));
  const huerfanos = clavesDeEndpoints(etapa3).filter((clave) => !usados.has(clave));

  if (huerfanos.length > 0) {
    avisos.push(
      `${huerfanos.length} endpoints no los usa ninguna pantalla ` +
        `(por ejemplo ${huerfanos.slice(0, 3).join(", ")}). Puede estar bien, pero conviene ` +
        `mirar si falta una pantalla o sobra un endpoint.`,
    );
  }

  avisos.push(...navegacionEntreRoles(etapa4));

  return avisos;
}

export function problemasDelFrontend(
  etapa4: Etapa4,
  etapa3: Etapa3,
  rolesConocidos: string[],
): string[] {
  const problemas: string[] = [];

  if (etapa4.pantallas.length === 0) {
    problemas.push("No hay ninguna pantalla definida.");
    return problemas;
  }

  const nombres = etapa4.pantallas.map((pantalla) => pantalla.nombre);
  const disponibles = clavesDeEndpoints(etapa3);
  const usados = new Set<string>();

  const repetidas = nombres.filter((nombre, i) => nombres.indexOf(nombre) !== i);
  for (const nombre of new Set(repetidas)) {
    problemas.push(`La pantalla «${nombre}» está definida más de una vez.`);
  }

  if (!etapa4.pantallas.some((pantalla) => pantalla.esInicio)) {
    problemas.push("Ninguna pantalla está marcada como punto de entrada.");
  }

  for (const pantalla of etapa4.pantallas) {
    for (const clave of pantalla.endpoints) {
      usados.add(clave);
      if (!disponibles.includes(clave)) {
        problemas.push(`«${pantalla.nombre}» usa «${clave}», que no existe en la API.`);
      }
    }

    for (const rol of pantalla.rolesQueLaVen) {
      if (rolesConocidos.length > 0 && !rolConocido(rol, rolesConocidos)) {
        problemas.push(
          `«${pantalla.nombre}» la ve el rol «${rol}», que no es un tipo de usuario definido.`,
        );
      }
    }
  }

  for (const paso of etapa4.navegacion) {
    for (const extremo of [paso.desde, paso.hacia]) {
      if (!buscarPantalla(etapa4.pantallas, extremo)) {
        problemas.push(`La navegación menciona «${extremo}», que no es una pantalla.`);
      }
    }
  }

  return problemas;
}

export function frontendAprobable(
  etapa4: Etapa4,
  etapa3: Etapa3,
  roles: string[],
): boolean {
  return problemasDelFrontend(etapa4, etapa3, roles).length === 0;
}

/**
 * Transiciones hacia pantallas que el rol de origen no puede ver.
 *
 * Es un error fácil de cometer y difícil de notar: una pantalla de vecino que
 * lleva a la vista operativa del funcionario. Implementado tal cual, sería una
 * fuga de permisos.
 */
/**
 * Pasos que llevan a una pantalla que el rol de origen no puede ver.
 *
 * A veces es un callejón sin salida de verdad, y a veces el modelo está
 * describiendo un traspaso entre personas: el operador pide el cierre y eso
 * aparece en la bandeja del jefe de zona. Nadie navega ahí, el trabajo pasa
 * de manos. Como no se distinguen desde fuera, avisa en vez de bloquear:
 * bloqueando, regenerar cambiaba un caso por otro equivalente sin salir
 * nunca del problema.
 */
function navegacionEntreRoles(etapa4: Etapa4): string[] {
  const problemas: string[] = [];

  for (const paso of etapa4.navegacion) {
    const desde = buscarPantalla(etapa4.pantallas, paso.desde);
    const hacia = buscarPantalla(etapa4.pantallas, paso.hacia);
    if (!desde || !hacia) continue;

    // Una pantalla sin roles declarados es común a todos.
    if (desde.rolesQueLaVen.length === 0 || hacia.rolesQueLaVen.length === 0) continue;

    const compartido = desde.rolesQueLaVen.some((rol) =>
      hacia.rolesQueLaVen.some((otro) => rolConocido(rol, [otro])),
    );

    if (!compartido) {
      problemas.push(
        `«${paso.desde}» (${desde.rolesQueLaVen.join(", ")}) lleva a ` +
          `«${paso.hacia}» (${hacia.rolesQueLaVen.join(", ")}), que ese rol no puede ver.`,
      );
    }
  }

  return problemas;
}

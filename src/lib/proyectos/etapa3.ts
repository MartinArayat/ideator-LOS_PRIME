import { z } from "zod";
import { normalizar } from "./texto";
import { rolConocido } from "./roles";

/**
 * Etapa 3: especificación del backend.
 *
 * El enunciado pide método, ruta, operación, qué recibe, qué devuelve y qué
 * códigos de respuesta corresponden a cada caso, distinguiendo autenticación
 * (401) de autorización (403).
 */

export const METODOS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;

export const esquemaParametro = z.object({
  nombre: z.string().min(1),
  tipo: z.string().default("texto"),
  obligatorio: z.boolean().default(false),
  descripcion: z.string().default(""),
});

export const esquemaRespuesta = z.object({
  codigo: z.number().int(),
  descripcion: z.string().default(""),
});

export const esquemaEndpoint = z.object({
  metodo: z.enum(METODOS),
  ruta: z.string().min(1),
  operacion: z.string().default(""),
  /** Entidad del modelo sobre la que opera, si corresponde. */
  entidad: z.string().nullable().default(null),
  requiereAutenticacion: z.boolean().default(true),
  rolesPermitidos: z.array(z.string()).default([]),
  parametrosRuta: z.array(esquemaParametro).default([]),
  parametrosConsulta: z.array(esquemaParametro).default([]),
  /** Cabeceras que el endpoint espera, como la de autorización. */
  cabeceras: z.array(esquemaParametro).default([]),
  cuerpo: z.array(esquemaParametro).default([]),
  respuestas: z.array(esquemaRespuesta).default([]),
});

export const esquemaEtapa3 = z.object({
  endpoints: z.array(esquemaEndpoint).default([]),
  notas: z.string().default(""),
  aprobado: z.boolean().default(false),
});

export type Parametro = z.infer<typeof esquemaParametro>;
export type RespuestaEndpoint = z.infer<typeof esquemaRespuesta>;
export type Endpoint = z.infer<typeof esquemaEndpoint>;
export type Etapa3 = z.infer<typeof esquemaEtapa3>;

export function etapa3Vacia(): Etapa3 {
  return esquemaEtapa3.parse({});
}

export function leerEtapa3(valor: unknown): Etapa3 {
  const resultado = esquemaEtapa3.safeParse(valor ?? {});
  return resultado.success ? resultado.data : etapa3Vacia();
}

export const SIGNIFICADO_CODIGO: Record<number, string> = {
  200: "Operación exitosa",
  201: "Recurso creado",
  204: "Operación exitosa sin contenido que devolver",
  400: "La petición está mal formada",
  401: "Falta identidad válida: no hay sesión",
  403: "Autenticado, pero sin permiso sobre este recurso",
  404: "El recurso no existe, o el usuario no puede verlo",
  409: "Conflicto con el estado actual, por ejemplo un valor único repetido",
  422: "Los datos son válidos en forma pero no cumplen una regla de negocio",
  500: "Error inesperado del servidor",
};

/** Revisa que la especificación sea coherente con el modelo de datos aprobado. */
/**
 * Nombres que no son entidades y aun así son respuestas válidas.
 *
 * Un login o una ruta pública no operan sobre una tabla del modelo. El modelo
 * escribió «Usuario / Auth» y «Reclamo / Reporte / Reporter» en un campo que
 * esperaba un solo nombre, y los tres endpoints quedaron marcados como
 * inconsistentes, bloqueando la aprobación de una API que estaba bien.
 */
const NO_SON_ENTIDADES = [
  "auth",
  "autenticacion",
  "general",
  "sistema",
  "transversal",
  "publico",
  "varias",
  "ninguna",
];

/** Un endpoint puede tocar varias entidades, o ninguna. */
export function entidadesDelEndpoint(entidad: string | null): string[] {
  if (!entidad) return [];

  return entidad
    .split("/")
    .map((parte) => parte.trim())
    .filter((parte) => parte.length > 0)
    .filter((parte) => !NO_SON_ENTIDADES.includes(normalizar(parte)));
}

/**
 * Un endpoint que acepta a todos los roles no está restringiendo nada.
 *
 * A la instrucción se le pide que, cuando cualquiera con sesión pueda llamar
 * un endpoint, lo diga nombrando todos los roles en vez de dejar la lista
 * vacía. Exigirle después el 403 por "restringir por rol" se contradice con
 * eso: en un cierre de sesión no hay ningún autenticado a quien negarle el
 * paso. Es lo que dejó la API del caso municipal sin poder aprobarse.
 */
function restringePorRol(permitidos: string[], rolesDelProyecto: string[]): boolean {
  if (permitidos.length === 0) return false;
  if (rolesDelProyecto.length === 0) return true;

  return !rolesDelProyecto.every((rol) => rolConocido(rol, permitidos));
}

export function problemasDeLaApi(etapa3: Etapa3, entidades: string[]): string[] {
  const problemas: string[] = [];

  if (etapa3.endpoints.length === 0) {
    problemas.push("La especificación no tiene endpoints.");
    return problemas;
  }

  const vistos = new Set<string>();
  for (const endpoint of etapa3.endpoints) {
    const clave = `${endpoint.metodo} ${endpoint.ruta}`;

    if (vistos.has(clave)) {
      problemas.push(`«${clave}» está definido más de una vez.`);
    }
    vistos.add(clave);

    if (!endpoint.ruta.startsWith("/")) {
      problemas.push(`La ruta de «${clave}» debería empezar con «/».`);
    }

    for (const nombre of entidadesDelEndpoint(endpoint.entidad)) {
      if (!entidades.includes(nombre)) {
        problemas.push(
          `«${clave}» opera sobre «${nombre}», que no existe en el modelo de datos.`,
        );
      }
    }

    if (endpoint.respuestas.length === 0) {
      problemas.push(`«${clave}» no documenta ninguna respuesta.`);
      continue;
    }

    const codigos = endpoint.respuestas.map((respuesta) => respuesta.codigo);

    if (!codigos.some((codigo) => codigo >= 200 && codigo < 300)) {
      problemas.push(`«${clave}» no documenta ninguna respuesta exitosa.`);
    }

  }

  return problemas;
}

/**
 * Avisos de la API: no bloquean la aprobación.
 *
 * El enunciado pide que los permisos estén definidos, y en la corrida
 * municipal los endpoints de negocio declaraban su rol pero los CRUD no
 * decían nada. Es un hueco real, pero decidirlo es del equipo.
 */
export function avisosDeLaApi(etapa3: Etapa3, rolesDelProyecto: string[] = []): string[] {
  const avisos: string[] = [];

  const sinRol = etapa3.endpoints.filter(
    (endpoint) => endpoint.requiereAutenticacion && endpoint.rolesPermitidos.length === 0,
  );

  if (sinRol.length > 0) {
    const ejemplos = sinRol
      .slice(0, 3)
      .map((endpoint) => `${endpoint.metodo} ${endpoint.ruta}`)
      .join(", ");

    avisos.push(
      `${sinRol.length} endpoints piden sesión pero no dicen qué rol puede usarlos ` +
        `(por ejemplo ${ejemplos}). Cualquiera con cuenta podría llamarlos.`,
    );
  }

  // Códigos sin documentar. Ninguno impide construir la API: son huecos de la
  // especificación, y con 64 endpoints basta uno olvidado para dejar la etapa
  // entera sin poder aprobarse.
  const resume = (lista: Endpoint[], texto: string) => {
    if (lista.length === 0) return;
    const ejemplos = lista
      .slice(0, 3)
      .map((endpoint) => `${endpoint.metodo} ${endpoint.ruta}`)
      .join(", ");
    avisos.push(`${lista.length} ${texto} (por ejemplo ${ejemplos}).`);
  };

  resume(
    etapa3.endpoints.filter(
      (endpoint) =>
        endpoint.requiereAutenticacion &&
        !endpoint.respuestas.some((respuesta) => respuesta.codigo === 401),
    ),
    "endpoints piden sesión y no documentan el 401",
  );

  resume(
    etapa3.endpoints.filter(
      (endpoint) =>
        endpoint.ruta.includes("{") &&
        !endpoint.respuestas.some((respuesta) => respuesta.codigo === 404),
    ),
    "endpoints reciben un identificador y no documentan el 404",
  );

  // Falta el 403: mismo caso. Bloqueaba, y dejó sin aprobar una
  // especificación correcta porque el cierre de sesión aceptaba a todos los
  // roles del proyecto.
  const sin403 = etapa3.endpoints.filter(
    (endpoint) =>
      restringePorRol(endpoint.rolesPermitidos, rolesDelProyecto) &&
      !endpoint.respuestas.some((respuesta) => respuesta.codigo === 403),
  );

  if (sin403.length > 0) {
    const ejemplos = sin403
      .slice(0, 3)
      .map((endpoint) => `${endpoint.metodo} ${endpoint.ruta}`)
      .join(", ");

    avisos.push(
      `${sin403.length} endpoints se limitan a ciertos roles y no documentan el 403 ` +
        `(por ejemplo ${ejemplos}). El 401 es no tener sesión; el 403 es tenerla y no poder.`,
    );
  }

  return avisos;
}

export function apiAprobable(etapa3: Etapa3, entidades: string[]): boolean {
  return problemasDeLaApi(etapa3, entidades).length === 0;
}

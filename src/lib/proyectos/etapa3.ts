import { z } from "zod";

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

    if (endpoint.entidad && !entidades.includes(endpoint.entidad)) {
      problemas.push(
        `«${clave}» opera sobre «${endpoint.entidad}», que no existe en el modelo de datos.`,
      );
    }

    if (endpoint.respuestas.length === 0) {
      problemas.push(`«${clave}» no documenta ninguna respuesta.`);
      continue;
    }

    const codigos = endpoint.respuestas.map((respuesta) => respuesta.codigo);

    if (!codigos.some((codigo) => codigo >= 200 && codigo < 300)) {
      problemas.push(`«${clave}» no documenta ninguna respuesta exitosa.`);
    }

    if (endpoint.requiereAutenticacion && !codigos.includes(401)) {
      problemas.push(`«${clave}» requiere sesión pero no documenta el 401.`);
    }

    if (endpoint.rolesPermitidos.length > 0 && !codigos.includes(403)) {
      problemas.push(
        `«${clave}» restringe por rol pero no documenta el 403, que es distinto del 401.`,
      );
    }

    // Las rutas con parámetro pueden recibir un identificador que no existe.
    if (endpoint.ruta.includes("{") && !codigos.includes(404)) {
      problemas.push(`«${clave}» recibe un identificador pero no documenta el 404.`);
    }
  }

  return problemas;
}

export function apiAprobable(etapa3: Etapa3, entidades: string[]): boolean {
  return problemasDeLaApi(etapa3, entidades).length === 0;
}

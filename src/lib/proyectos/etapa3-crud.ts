import type { Entidad, Etapa2 } from "./etapa2";
import type { Endpoint, Parametro, RespuestaEndpoint } from "./etapa3";
import { SIGNIFICADO_CODIGO } from "./etapa3";

/**
 * Deriva los endpoints básicos desde el modelo de datos aprobado.
 *
 * Esta parte es mecánica: dada una entidad, sus operaciones y sus códigos de
 * respuesta son siempre los mismos. Resolverla aquí deja al modelo de IA solo
 * lo que de verdad requiere criterio: los endpoints propios del negocio.
 */

const TERMINACIONES: [RegExp, string][] = [
  [/z$/i, "ces"],
  [/[aeiou]$/i, "s"],
  [/[^aeiou]$/i, "es"],
];

/** Convierte el nombre de una entidad en el segmento de ruta en plural. */
export function aRuta(nombre: string): string {
  const base = nombre
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9áéíóúñ]+/gi, "-");

  for (const [patron, sufijo] of TERMINACIONES) {
    if (patron.test(base)) return `/${base.replace(/z$/i, "")}${sufijo}`;
  }
  return `/${base}s`;
}

/** Todo endpoint con sesión viaja con su token en la cabecera. */
const CABECERA_SESION: Parametro[] = [
  {
    nombre: "Authorization",
    tipo: "texto",
    obligatorio: true,
    descripcion: "Token de sesión, con el prefijo Bearer",
  },
];

function respuestas(...codigos: number[]): RespuestaEndpoint[] {
  return codigos.map((codigo) => ({
    codigo,
    descripcion: SIGNIFICADO_CODIGO[codigo] ?? "",
  }));
}

function cuerpoDesdeEntidad(entidad: Entidad): Parametro[] {
  return entidad.atributos
    .filter((atributo) => !atributo.esClavePrimaria)
    .map((atributo) => ({
      nombre: atributo.nombre,
      tipo: atributo.tipo,
      obligatorio: atributo.obligatorio,
      descripcion: [
        atributo.unico ? "único" : null,
        atributo.referencia ? `referencia a ${atributo.referencia}` : null,
      ]
        .filter(Boolean)
        .join(", "),
    }));
}

/**
 * Una restricción de unicidad compuesta también produce un 409.
 *
 * Si no se mira, la regla "un vecino no puede tener dos solicitudes abiertas
 * del mismo tipo en la misma dirección" llega al modelo de datos y se pierde
 * otra vez en la API, que es donde tiene que rechazarse el duplicado.
 */
function tieneUnicos(entidad: Entidad): boolean {
  return (
    entidad.atributos.some((atributo) => atributo.unico) ||
    entidad.restricciones.length > 0
  );
}

export function endpointsDeEntidad(entidad: Entidad): Endpoint[] {
  const ruta = aRuta(entidad.nombre);
  const cuerpo = cuerpoDesdeEntidad(entidad);
  const identificador: Parametro = {
    nombre: "id",
    tipo: "uuid",
    obligatorio: true,
    descripcion: `Identificador de ${entidad.nombre}`,
  };

  // El 409 solo aplica donde hay valores que no se pueden repetir.
  const conflicto = tieneUnicos(entidad) ? [409] : [];

  return [
    {
      metodo: "GET",
      ruta,
      operacion: `Listar ${entidad.nombre}`,
      entidad: entidad.nombre,
      requiereAutenticacion: true,
      rolesPermitidos: [],
      parametrosRuta: [],
      parametrosConsulta: [
        { nombre: "pagina", tipo: "entero", obligatorio: false, descripcion: "Número de página" },
        { nombre: "limite", tipo: "entero", obligatorio: false, descripcion: "Elementos por página" },
      ],
      cabeceras: CABECERA_SESION,
      cuerpo: [],
      respuestas: respuestas(200, 401, 403, 500),
    },
    {
      metodo: "POST",
      ruta,
      operacion: `Crear ${entidad.nombre}`,
      entidad: entidad.nombre,
      requiereAutenticacion: true,
      rolesPermitidos: [],
      parametrosRuta: [],
      parametrosConsulta: [],
      cabeceras: CABECERA_SESION,
      cuerpo,
      respuestas: respuestas(201, 400, 401, 403, ...conflicto, 422, 500),
    },
    {
      metodo: "GET",
      ruta: `${ruta}/{id}`,
      operacion: `Obtener ${entidad.nombre}`,
      entidad: entidad.nombre,
      requiereAutenticacion: true,
      rolesPermitidos: [],
      parametrosRuta: [identificador],
      parametrosConsulta: [],
      cabeceras: CABECERA_SESION,
      cuerpo: [],
      respuestas: respuestas(200, 401, 403, 404, 500),
    },
    {
      metodo: "PATCH",
      ruta: `${ruta}/{id}`,
      operacion: `Actualizar ${entidad.nombre}`,
      entidad: entidad.nombre,
      requiereAutenticacion: true,
      rolesPermitidos: [],
      parametrosRuta: [identificador],
      parametrosConsulta: [],
      cabeceras: CABECERA_SESION,
      cuerpo: cuerpo.map((campo) => ({ ...campo, obligatorio: false })),
      respuestas: respuestas(200, 400, 401, 403, 404, ...conflicto, 422, 500),
    },
    {
      metodo: "DELETE",
      ruta: `${ruta}/{id}`,
      operacion: `Eliminar ${entidad.nombre}`,
      entidad: entidad.nombre,
      requiereAutenticacion: true,
      rolesPermitidos: [],
      parametrosRuta: [identificador],
      parametrosConsulta: [],
      cabeceras: CABECERA_SESION,
      cuerpo: [],
      respuestas: respuestas(204, 401, 403, 404, 500),
    },
  ];
}

export function endpointsDelModelo(etapa2: Etapa2): Endpoint[] {
  return etapa2.entidades.flatMap(endpointsDeEntidad);
}

/** Une los endpoints derivados con los que propone la IA, sin duplicar. */
export function combinarEndpoints(base: Endpoint[], extras: Endpoint[]): Endpoint[] {
  const clave = (endpoint: Endpoint) => `${endpoint.metodo} ${endpoint.ruta}`;
  const vistos = new Set(base.map(clave));

  return [...base, ...extras.filter((endpoint) => !vistos.has(clave(endpoint)))];
}

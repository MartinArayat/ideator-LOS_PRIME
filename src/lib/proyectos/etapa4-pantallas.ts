import type { Endpoint, Etapa3 } from "./etapa3";
import type { Navegacion, Pantalla } from "./etapa4";

/**
 * Deriva las pantallas básicas desde la API ya especificada.
 *
 * Igual que con el CRUD: a cada conjunto de operaciones sobre una entidad le
 * corresponden un listado, un detalle y un formulario. Lo mecánico se resuelve
 * aquí y la IA solo aporta las pantallas propias del recorrido del producto.
 */

const clave = (endpoint: Endpoint) => `${endpoint.metodo} ${endpoint.ruta}`;

function porEntidad(etapa3: Etapa3): Map<string, Endpoint[]> {
  const grupos = new Map<string, Endpoint[]>();
  for (const endpoint of etapa3.endpoints) {
    if (!endpoint.entidad) continue;
    grupos.set(endpoint.entidad, [...(grupos.get(endpoint.entidad) ?? []), endpoint]);
  }
  return grupos;
}

export const PANTALLA_LOGIN = "Inicio de sesión";

export function pantallasDeLaApi(etapa3: Etapa3): Pantalla[] {
  const pantallas: Pantalla[] = [];
  const necesitaSesion = etapa3.endpoints.some((endpoint) => endpoint.requiereAutenticacion);

  if (necesitaSesion) {
    pantallas.push({
      nombre: PANTALLA_LOGIN,
      proposito: "Permite identificarse antes de acceder al resto de la aplicación",
      esInicio: true,
      rolesQueLaVen: [],
      elementos: [
        { nombre: "Formulario de acceso", tipo: "formulario", descripcion: "Correo y contraseña" },
        { nombre: "Entrar con proveedor externo", tipo: "accion", descripcion: "Single Sign-On" },
      ],
      endpoints: [],
    });
  }

  for (const [entidad, endpoints] of porEntidad(etapa3)) {
    const listar = endpoints.find((e) => e.metodo === "GET" && !e.ruta.includes("{"));
    const obtener = endpoints.find((e) => e.metodo === "GET" && e.ruta.includes("{"));
    const crear = endpoints.find((e) => e.metodo === "POST");
    const actualizar = endpoints.find((e) => e.metodo === "PATCH" || e.metodo === "PUT");
    const eliminar = endpoints.find((e) => e.metodo === "DELETE");

    if (listar) {
      pantallas.push({
        nombre: `Listado de ${entidad}`,
        proposito: `Ver y buscar ${entidad.toLowerCase()}`,
        esInicio: false,
        rolesQueLaVen: [],
        elementos: [
          { nombre: "Tabla de resultados", tipo: "lista", descripcion: "Con paginación" },
          { nombre: "Crear", tipo: "accion", descripcion: `Abre el formulario de ${entidad}` },
        ],
        endpoints: [clave(listar)],
      });
    }

    if (obtener) {
      pantallas.push({
        nombre: `Detalle de ${entidad}`,
        proposito: `Ver toda la información de un ${entidad.toLowerCase()}`,
        esInicio: false,
        rolesQueLaVen: [],
        elementos: [
          { nombre: "Datos del registro", tipo: "dato", descripcion: "" },
          ...(eliminar
            ? [{ nombre: "Eliminar", tipo: "accion" as const, descripcion: "Pide confirmación" }]
            : []),
        ],
        endpoints: [clave(obtener), ...(eliminar ? [clave(eliminar)] : [])],
      });
    }

    if (crear || actualizar) {
      pantallas.push({
        nombre: `Formulario de ${entidad}`,
        proposito: `Crear o editar un ${entidad.toLowerCase()}`,
        esInicio: false,
        rolesQueLaVen: [],
        elementos: [
          { nombre: "Campos del registro", tipo: "formulario", descripcion: "Con validaciones" },
          { nombre: "Guardar", tipo: "accion", descripcion: "" },
        ],
        endpoints: [crear, actualizar].filter(Boolean).map((e) => clave(e as Endpoint)),
      });
    }
  }

  return pantallas;
}

export function navegacionBasica(pantallas: Pantalla[]): Navegacion[] {
  const existe = (nombre: string) => pantallas.some((pantalla) => pantalla.nombre === nombre);
  const pasos: Navegacion[] = [];

  const listados = pantallas.filter((pantalla) => pantalla.nombre.startsWith("Listado de "));

  for (const listado of listados) {
    const entidad = listado.nombre.replace("Listado de ", "");

    if (existe(PANTALLA_LOGIN)) {
      pasos.push({
        desde: PANTALLA_LOGIN,
        hacia: listado.nombre,
        accion: "Iniciar sesión",
      });
    }
    if (existe(`Detalle de ${entidad}`)) {
      pasos.push({ desde: listado.nombre, hacia: `Detalle de ${entidad}`, accion: "Abrir" });
    }
    if (existe(`Formulario de ${entidad}`)) {
      pasos.push({ desde: listado.nombre, hacia: `Formulario de ${entidad}`, accion: "Crear" });
      if (existe(`Detalle de ${entidad}`)) {
        pasos.push({
          desde: `Detalle de ${entidad}`,
          hacia: `Formulario de ${entidad}`,
          accion: "Editar",
        });
      }
    }
  }

  return pasos;
}

/** Une lo derivado con lo que propone la IA, sin repetir pantallas ni pasos. */
export function combinarPantallas(base: Pantalla[], extras: Pantalla[]): Pantalla[] {
  const vistas = new Set(base.map((pantalla) => pantalla.nombre));
  return [...base, ...extras.filter((pantalla) => !vistas.has(pantalla.nombre))];
}

export function combinarNavegacion(base: Navegacion[], extras: Navegacion[]): Navegacion[] {
  const id = (paso: Navegacion) => `${paso.desde}->${paso.hacia}`;
  const vistos = new Set(base.map(id));
  return [...base, ...extras.filter((paso) => !vistos.has(id(paso)))];
}

import type { Endpoint, Etapa3 } from "./etapa3";
import { buscarPantalla, type Navegacion, type Pantalla } from "./etapa4";

/**
 * Deriva las pantallas básicas desde la API ya especificada.
 *
 * Igual que con el CRUD: a cada conjunto de operaciones sobre una entidad le
 * corresponden un listado, un detalle y un formulario. Lo mecánico se resuelve
 * aquí y la IA solo aporta las pantallas propias del recorrido del producto.
 */

const clave = (endpoint: Endpoint) => `${endpoint.metodo} ${endpoint.ruta}`;

/**
 * Entidades que no merecen pantallas propias.
 *
 * Las tablas de historial y las de unión existen por necesidad del modelo, no
 * porque alguien quiera administrarlas: nadie entra a "Formulario de
 * Solicitud_estado". Derivarlas llena la interfaz de pantallas que el enunciado
 * considera fuera de alcance y esconde las que sí importan.
 */
export function mereceInterfazPropia(nombre: string): boolean {
  const limpio = nombre.trim().toLowerCase();

  // "Solicitud_estado" o "Zona_funcionario": relacionan dos entidades.
  if (limpio.includes("_")) return false;

  const palabrasTecnicas = ["historial", "bitacora", "bitácora", "log", "auditoria", "auditoría"];
  return !palabrasTecnicas.some((palabra) => limpio.includes(palabra));
}

function porEntidad(etapa3: Etapa3): Map<string, Endpoint[]> {
  const grupos = new Map<string, Endpoint[]>();
  for (const endpoint of etapa3.endpoints) {
    if (!endpoint.entidad) continue;
    grupos.set(endpoint.entidad, [...(grupos.get(endpoint.entidad) ?? []), endpoint]);
  }
  return grupos;
}

export const PANTALLA_LOGIN = "Inicio de sesión";

/**
 * Los endpoints por los que se entra.
 *
 * La pantalla de inicio de sesión no declaraba ninguno, así que la etapa
 * avisaba de que «POST /auth/login no lo usa ninguna pantalla» mientras la
 * pantalla de inicio de sesión estaba ahí mismo en la lista. Las dos cosas
 * eran ciertas y juntas no tenían sentido.
 */
function endpointsDeEntrada(etapa3: Etapa3): string[] {
  return etapa3.endpoints
    .filter((endpoint) => {
      if (endpoint.requiereAutenticacion) return false;
      const ruta = endpoint.ruta.toLowerCase();
      return (
        endpoint.metodo === "POST" &&
        ["login", "sesion", "sesión", "session", "auth", "token", "registro", "signup"].some(
          (palabra) => ruta.includes(palabra),
        )
      );
    })
    .map(clave);
}

/**
 * Los roles que pueden llamar a un conjunto de endpoints.
 *
 * Una pantalla derivada la ve quien puede usar lo que esa pantalla consume.
 * Antes quedaban todas sin rol y la etapa 4 las agrupaba bajo «Sin rol
 * asignado», que con trece pantallas deja la pantalla sin informar nada.
 * Ahora que los endpoints sí declaran sus roles, el dato ya está y solo
 * había que heredarlo.
 */
function rolesDe(endpoints: Endpoint[]): string[] {
  return [...new Set(endpoints.flatMap((endpoint) => endpoint.rolesPermitidos))];
}

export function pantallasDeLaApi(etapa3: Etapa3): Pantalla[] {
  const pantallas: Pantalla[] = [];
  const necesitaSesion = etapa3.endpoints.some((endpoint) => endpoint.requiereAutenticacion);

  if (necesitaSesion) {
    pantallas.push({
      nombre: PANTALLA_LOGIN,
      proposito: "Permite identificarse antes de acceder al resto de la aplicación",
      esInicio: true,
      // Sin rol a propósito: a esta pantalla se llega justamente antes de
      // tener uno.
      rolesQueLaVen: [],
      elementos: [
        { nombre: "Formulario de acceso", tipo: "formulario", descripcion: "Correo y contraseña" },
        { nombre: "Entrar con proveedor externo", tipo: "accion", descripcion: "Single Sign-On" },
      ],
      endpoints: endpointsDeEntrada(etapa3),
    });
  }

  for (const [entidad, endpoints] of porEntidad(etapa3)) {
    if (!mereceInterfazPropia(entidad)) continue;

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
        elementos: [
          { nombre: "Tabla de resultados", tipo: "lista", descripcion: "Con paginación" },
          { nombre: "Crear", tipo: "accion", descripcion: `Abre el formulario de ${entidad}` },
        ],
        rolesQueLaVen: rolesDe([listar]),
        endpoints: [clave(listar)],
      });
    }

    if (obtener) {
      pantallas.push({
        nombre: `Detalle de ${entidad}`,
        proposito: `Ver toda la información de un ${entidad.toLowerCase()}`,
        esInicio: false,
        elementos: [
          { nombre: "Datos del registro", tipo: "dato", descripcion: "" },
          ...(eliminar
            ? [{ nombre: "Eliminar", tipo: "accion" as const, descripcion: "Pide confirmación" }]
            : []),
        ],
        rolesQueLaVen: rolesDe([obtener, ...(eliminar ? [eliminar] : [])]),
        endpoints: [clave(obtener), ...(eliminar ? [clave(eliminar)] : [])],
      });
    }

    if (crear || actualizar) {
      pantallas.push({
        nombre: `Formulario de ${entidad}`,
        proposito: `Crear o editar un ${entidad.toLowerCase()}`,
        esInicio: false,
        elementos: [
          { nombre: "Campos del registro", tipo: "formulario", descripcion: "Con validaciones" },
          { nombre: "Guardar", tipo: "accion", descripcion: "" },
        ],
        rolesQueLaVen: rolesDe([crear, actualizar].filter(Boolean) as Endpoint[]),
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

    // Solo el primer listado cuelga del login: encadenarlos todos convierte el
    // mapa en una lista sin forma y no refleja ninguna navegación real.
    if (existe(PANTALLA_LOGIN) && listado === listados[0]) {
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

/**
 * Deja los nombres de la navegación escritos igual que las pantallas.
 *
 * Así la diferencia de una mayúscula no llega al documento final ni al mapa.
 */
export function ajustarNombres(navegacion: Navegacion[], pantallas: Pantalla[]): Navegacion[] {
  const canonico = (nombre: string) => buscarPantalla(pantallas, nombre)?.nombre ?? nombre;

  return navegacion.map((paso) => ({
    ...paso,
    desde: canonico(paso.desde),
    hacia: canonico(paso.hacia),
  }));
}

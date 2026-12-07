import type { Endpoint, Etapa3 } from "./etapa3";
import type { Etapa4 } from "./etapa4";
import {
  buscarPantalla,
  type EstadoDePantalla,
  type Navegacion,
  type Pantalla,
} from "./etapa4";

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

/**
 * Los cinco estados de una pantalla derivada.
 *
 * Los escribe el código y no el modelo, porque para una pantalla derivada del
 * CRUD la respuesta es siempre la misma: lo que hace un listado mientras
 * carga no depende del producto. Al modelo se le piden solo los de las
 * pantallas que él propone, que son las que sí dependen del recorrido.
 *
 * Que estén es un requisito, no un adorno: una pantalla sin estados definidos
 * es la mitad de una especificación, y es justo donde dos implementaciones de
 * la misma pantalla terminan distintas.
 */
function estadosDe(
  que: "login" | "listado" | "detalle" | "formulario",
  entidad = "",
): EstadoDePantalla[] {
  const cosa = entidad ? entidad.toLowerCase() : "el registro";

  const comunes: EstadoDePantalla[] = [
    {
      situacion: "error",
      queMuestra:
        "Un mensaje con qué falló y un botón de reintentar. No se pierde lo que " +
        "la persona haya escrito.",
    },
    {
      situacion: "sinPermiso",
      queMuestra:
        "Un aviso de que esta pantalla no corresponde a su rol, sin revelar el " +
        "contenido ni si el registro existe.",
    },
    {
      situacion: "sesionVencida",
      queMuestra:
        "Se pide iniciar sesión de nuevo y se vuelve a esta pantalla al entrar.",
    },
  ];

  if (que === "login") {
    return [
      { situacion: "carga", queMuestra: "El botón queda deshabilitado mientras se comprueban las credenciales." },
      { situacion: "vacio", queMuestra: "No aplica: la pantalla es un formulario." },
      {
        situacion: "error",
        queMuestra:
          "Credenciales incorrectas, sin distinguir si el error fue el correo o la contraseña.",
      },
      { situacion: "sinPermiso", queMuestra: "No aplica: se llega aquí antes de tener un rol." },
      { situacion: "sesionVencida", queMuestra: "No aplica: aquí es donde se renueva la sesión." },
    ];
  }

  if (que === "listado") {
    return [
      { situacion: "carga", queMuestra: "Filas de carga con la forma de la tabla, no una pantalla en blanco." },
      {
        situacion: "vacio",
        queMuestra:
          `Se distingue «todavía no hay ${cosa}» de «ningún resultado para este filtro», ` +
          "y en el segundo caso se ofrece limpiarlo.",
      },
      ...comunes,
    ];
  }

  if (que === "detalle") {
    return [
      { situacion: "carga", queMuestra: "La estructura del detalle con los campos en gris." },
      {
        situacion: "vacio",
        queMuestra: `Si ${cosa} no existe o fue archivado, se dice y se vuelve al listado.`,
      },
      ...comunes,
    ];
  }

  return [
    { situacion: "carga", queMuestra: "Los campos quedan deshabilitados mientras se guarda." },
    { situacion: "vacio", queMuestra: "No aplica: un formulario vacío es su estado normal." },
    ...comunes,
  ];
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
      estados: estadosDe("login"),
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
        estados: estadosDe("listado", entidad),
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
        estados: estadosDe("detalle", entidad),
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
        estados: estadosDe("formulario", entidad),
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
/**
 * Las entidades que el producto ya atiende con una pantalla suya.
 *
 * Se mira por los endpoints que declara cada pantalla del recorrido, no por
 * el nombre: la pantalla que carga un examen usa «POST
 * /perfiles/{perfilId}/archivos», que no se parece a «POST /archivos» pero
 * opera sobre la misma entidad.
 */
export function entidadesYaAtendidas(pantallas: Pantalla[], etapa3: Etapa3): Set<string> {
  const entidadPorClave = new Map(
    etapa3.endpoints
      .filter((endpoint) => endpoint.entidad)
      .map((endpoint) => [clave(endpoint), endpoint.entidad as string]),
  );

  return new Set(
    pantallas
      .flatMap((pantalla) => pantalla.endpoints)
      .map((ruta) => entidadPorClave.get(ruta))
      .filter((entidad): entidad is string => entidad !== undefined),
  );
}

/**
 * Junta lo derivado con lo que propuso el modelo.
 *
 * Una pantalla derivada se retira cuando el producto ya tiene una suya para
 * esa entidad. No es por ahorrar pantallas: es que las dos juntas se
 * contradicen. En la corrida del caso de salud, el médico que recibe un
 * resumen tenía su pantalla de solo lectura, que dice textualmente que no
 * navega al resto de la aplicación, y además un «Detalle de Archivo» con
 * botón de eliminar. Un «Formulario de Sesion» para el adulto mayor y un
 * «Eliminar» en el detalle de una toma, que existe justamente para no
 * borrarse, venían del mismo sitio.
 *
 * Si la llamada al modelo falla solo se retira lo que atiende la pantalla de
 * entrada, y el resto de la interfaz derivada queda completa como antes.
 */
export function combinarPantallas(
  base: Pantalla[],
  extras: Pantalla[],
  etapa3?: Etapa3,
): Pantalla[] {
  // La pantalla de entrada cuenta como pantalla del producto para sus
  // entidades. El inicio de sesion usa POST /auth/login, asi que Sesion ya
  // esta atendida y su listado, detalle y formulario derivados sobran: nadie
  // administra sesiones a mano en una tabla paginada.
  const atendidas = etapa3
    ? entidadesYaAtendidas([...extras, ...base.filter((pantalla) => pantalla.esInicio)], etapa3)
    : new Set<string>();

  const entidadPorClave = new Map(
    (etapa3?.endpoints ?? [])
      .filter((endpoint) => endpoint.entidad)
      .map((endpoint) => [clave(endpoint), endpoint.entidad as string]),
  );

  const sobrevive = (pantalla: Pantalla) => {
    if (pantalla.esInicio) return true;
    const suyas = pantalla.endpoints
      .map((ruta) => entidadPorClave.get(ruta))
      .filter((entidad): entidad is string => entidad !== undefined);

    if (suyas.length === 0) return true;
    return !suyas.every((entidad) => atendidas.has(entidad));
  };

  const derivadas = base.filter(sobrevive);
  const vistas = new Set(derivadas.map((pantalla) => pantalla.nombre));

  return [...derivadas, ...extras.filter((pantalla) => !vistas.has(pantalla.nombre))];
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

/**
 * Los endpoints contra los que tiene sentido medir.
 *
 * El CRUD lo deriva el codigo del modelo de datos, asi que la API termina con
 * muchas operaciones que ninguna pantalla llama. En el caso de salud eran 111
 * de 148, y medir contra ellas daba 7% a un plan que si cubria lo que el
 * producto hace. Se mide contra lo que alguna pantalla usa, y se dice.
 *
 * Si la etapa 4 todavia no tiene pantallas no hay con que filtrar, y se mide
 * contra todos: es preferible un denominador grande a uno inventado.
 */
export function endpointsQueElProductoUsa(etapa3: Etapa3, etapa4?: Etapa4): string[] {
  // «get /tomas» y «GET  /tomas» son el mismo endpoint escrito distinto.
  const comparable = (etiqueta: string) =>
    etiqueta.trim().toUpperCase().replace(/\s+/g, " ");

  const todos = etapa3.endpoints.map(clave);

  if (!etapa4 || etapa4.pantallas.length === 0) return todos;

  const usados = new Set(
    etapa4.pantallas
      .flatMap((pantalla) => pantalla.endpoints)
      .map(comparable),
  );

  const delProducto = todos.filter((etiqueta) => usados.has(comparable(etiqueta)));
  return delProducto.length > 0 ? delProducto : todos;
}

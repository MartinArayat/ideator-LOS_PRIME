import type { EstadoProyecto } from "./estado";
import { leerEtapa2 } from "./etapa2";
import { leerEtapa3 } from "./etapa3";
import { rolConocido } from "./roles";
import {
  avisosDeLaArquitectura,
  DIMENSIONES,
  leerEtapa5,
  puntajeDeArquitectura,
  recetaElegida,
  buscarOpcion,
  opcionesDe,
} from "./etapa5";

/**
 * Documento 2: especificación de arquitectura.
 *
 * Igual que el del producto, se arma con plantillas sobre lo ya aprobado. La
 * IA solo eligió las recetas y escribió las justificaciones; la estructura del
 * documento no depende de ella.
 *
 * Está escrito para que otra Inteligencia Artificial lo use como instrucción
 * de construcción, así que lleva el árbol de archivos y, sobre todo, las
 * reglas del negocio que la base de datos tiene que hacer cumplir: son las que
 * se pierden cuando alguien implementa mirando solo las tecnologías.
 */

function lista(items: string[], vacio = "_Sin información._"): string {
  if (items.length === 0) return vacio;
  return items.map((item) => `- ${item}`).join("\n");
}

function seccionResumen(estado: EstadoProyecto): string {
  const etapa5 = leerEtapa5(estado.etapa5);

  const filas = DIMENSIONES.map((dimension) => {
    const receta = recetaElegida(etapa5, dimension.clave);
    if (!receta) return `| ${dimension.titulo} | _sin elegir_ | |`;
    return `| ${dimension.titulo} | **${receta.nombre}** | ${receta.descripcion} |`;
  });

  return [
    "| Dimensión | Receta | Qué resuelve |",
    "|---|---|---|",
    ...filas,
  ].join("\n");
}

function seccionPorQue(estado: EstadoProyecto): string {
  const etapa5 = leerEtapa5(estado.etapa5);

  const bloques = DIMENSIONES.map((dimension) => {
    const receta = recetaElegida(etapa5, dimension.clave);
    const justificacion = etapa5.justificaciones[dimension.clave];
    const recomendada = etapa5.recomendadas[dimension.clave];

    if (!receta) return null;

    const partes = [`### ${dimension.titulo}: ${receta.nombre}`, ""];

    // Si el equipo se apartó de la recomendación, el documento lo dice: quien
    // lea esto después tiene que saber que fue una decisión y no un descuido.
    if (recomendada && recomendada !== receta.id) {
      const sugerida = buscarOpcion(etapa5, recomendada);
      partes.push(
        `_El equipo eligió esta receta en lugar de la recomendada` +
          `${sugerida ? ` («${sugerida.nombre}»)` : ""}._`,
        "",
      );
    }

    // La justificación guardada y el «por qué esta y no otra» de la opción
    // son el mismo texto: la acción copia uno en el otro al guardar. Se
    // escribe una sola vez, y más abajo solo si no salió acá.
    const porQue = justificacion?.trim() || receta.porQueEstaYNoOtra.trim();
    partes.push(porQue || "_Sin justificación registrada._");

    // El ajuste va con la opción elegida, sea la recomendada o no: cada
    // alternativa trae su propia nota, así que el número siempre habla de lo
    // que está sobre la mesa.
    if (receta.ajuste !== null) {
      partes.push(
        "",
        `**Ajuste con este producto:** ${receta.ajuste}/100.`,
        ...(receta.senales.length > 0
          ? [
              "",
              "Señales que lo sustentan:",
              "",
              ...receta.senales.map((senal) => `- ${senal}`),
            ]
          : []),
      );
    }

    // Y por qué no las otras. Es la parte que un catálogo fijo no podía dar:
    // las alternativas eran siempre las mismas tres y nadie las comparaba.
    const otras = opcionesDe(etapa5, dimension.clave).filter(
      (opcion) => opcion.id !== receta.id,
    );

    if (otras.length > 0) {
      partes.push(
        "",
        "**Alternativas que se consideraron:**",
        "",
        ...otras.map(
          (opcion) =>
            `- **${opcion.nombre}**${
              opcion.ajuste !== null ? ` (${opcion.ajuste}/100)` : ""
            }: ${opcion.evitarCuando || opcion.descripcion || "sin detalle"}`,
        ),
      );
    }

    // Solo si la justificación de arriba no era ya este mismo texto.
    const extra = receta.porQueEstaYNoOtra.trim();
    if (extra && extra !== porQue) {
      partes.push("", extra);
    }

    return partes.join("\n");
  }).filter((bloque): bloque is string => bloque !== null);

  if (bloques.length === 0) return "_Todavía no se eligió ninguna receta._";

  const puntaje = puntajeDeArquitectura(etapa5);
  const encabezado =
    puntaje.total === null
      ? []
      : [
          `**Ajuste de la recomendación: ${puntaje.total}/100**, promediando ` +
            `${puntaje.medidas} de ${DIMENSIONES.length} dimensiones. Mide qué tan ` +
            "bien el catálogo cubre a este producto, no si la tecnología es buena: " +
            "un ajuste bajo dice que ninguna receta disponible calza del todo. No " +
            "incluye las dimensiones donde el equipo eligió algo distinto de lo " +
            "recomendado, porque ahí el número puntuaba otra receta.",
          "",
        ];

  return [...encabezado, ...bloques].join("\n\n");
}

function seccionDimension(estado: EstadoProyecto, clave: string, titulo: string): string {
  const etapa5 = leerEtapa5(estado.etapa5);
  const receta = DIMENSIONES.some((dimension) => dimension.clave === clave)
    ? recetaElegida(etapa5, clave as (typeof DIMENSIONES)[number]["clave"])
    : null;

  if (!receta) return `## ${titulo}\n\n_Sin receta elegida._`;

  const tecnologias = receta.tecnologias
    .map((tecnologia) => `| ${tecnologia.nombre} | ${tecnologia.responsabilidad} |`)
    .join("\n");

  return [
    `## ${titulo}: ${receta.nombre}`,
    "",
    receta.descripcion,
    "",
    `**Cuándo conviene:** ${receta.usarCuando}`,
    "",
    `**Cuándo no:** ${receta.evitarCuando}`,
    "",
    "### Tecnologías",
    "",
    "| Tecnología | De qué se hace cargo |",
    "|---|---|",
    tecnologias,
    "",
    "### Archivos y estructura que hay que crear",
    "",
    "```",
    receta.archivos.join("\n"),
    "```",
    "",
    "### Qué habría que probar",
    "",
    lista(receta.calidad),
  ].join("\n");
}

/**
 * Las reglas que la base tiene que hacer cumplir.
 *
 * Vienen del modelo de datos y no de la arquitectura, pero es acá donde hacen
 * falta: quien construya la base necesita saber qué índices únicos crear, y
 * esa es justamente la parte que se pierde entre una etapa y otra.
 */
function seccionReglasEnLaBase(estado: EstadoProyecto): string {
  const etapa2 = leerEtapa2(estado.etapa2);

  const restricciones = etapa2.entidades.flatMap((entidad) =>
    entidad.restricciones.map(
      (restriccion) =>
        `**${entidad.nombre}**: no se puede repetir la combinación de ` +
        `\`${restriccion.atributos.join("` + `")}\`` +
        `${restriccion.descripcion ? `. ${restriccion.descripcion}` : ""}`,
    ),
  );

  const unicos = etapa2.entidades.flatMap((entidad) =>
    entidad.atributos
      .filter((atributo) => atributo.unico)
      .map((atributo) => `**${entidad.nombre}.${atributo.nombre}**: no se repite.`),
  );

  const todas = [...restricciones, ...unicos];

  if (todas.length === 0) {
    return "_El modelo de datos no declaró restricciones de unicidad._";
  }

  return [
    "Estas reglas se implementan como restricciones en la base de datos, no solo",
    "como validaciones en el código. Si quedan únicamente en el código, cualquier",
    "camino que no pase por esa validación las rompe.",
    "",
    lista(todas),
  ].join("\n");
}

/**
 * Autenticación, sesión y autorización.
 *
 * El enunciado la pide como parte explícita de la arquitectura, y es lo
 * primero que una IA tiene que decidir al empezar a construir. Todo sale de
 * lo ya definido: los roles de la etapa 1 y los permisos por endpoint de la
 * etapa 3. Si no se escribe acá, quien reciba el documento lo inventa.
 */
function seccionAcceso(estado: EstadoProyecto): string {
  const etapa3 = leerEtapa3(estado.etapa3);
  const roles = estado.etapa1.tiposDeUsuario;
  const etapa5 = leerEtapa5(estado.etapa5);
  const backend = recetaElegida(etapa5, "backend");

  const conSesion = etapa3.endpoints.filter((endpoint) => endpoint.requiereAutenticacion);
  const publicos = etapa3.endpoints.filter((endpoint) => !endpoint.requiereAutenticacion);

  const partes: string[] = [];

  partes.push(
    "### Cómo se valida la identidad",
    "",
    backend
      ? `La identidad la valida el backend (${backend.nombre}). El frontend nunca decide ` +
        "permisos por su cuenta: solo esconde lo que la persona no puede hacer, y el backend " +
        "lo vuelve a comprobar en cada llamada."
      : "_Falta elegir la receta de backend para definir dónde se valida la identidad._",
    "",
    `De los ${etapa3.endpoints.length} endpoints, ${conSesion.length} ` +
      `${conSesion.length === 1 ? "exige" : "exigen"} sesión y ${publicos.length} ` +
      `${publicos.length === 1 ? "es público" : "son públicos"}.`,
  );

  if (publicos.length > 0) {
    partes.push(
      "",
      "Los públicos no pueden exponer datos personales ni permitir escrituras sin control:",
      "",
      lista(publicos.slice(0, 8).map((e) => `\`${e.metodo} ${e.ruta}\` — ${e.operacion}`)),
    );
  }

  partes.push(
    "",
    "### Cómo se establece la sesión",
    "",
    "- Al iniciar sesión, el backend entrega un token firmado con vencimiento.",
    "- El cliente lo manda en la cabecera `Authorization` de cada llamada.",
    "- Sin token válido la respuesta es **401**. Con token válido pero sin permiso, **403**.",
    "- Al cerrar sesión el token se invalida; un token vencido devuelve 401 y la interfaz vuelve al inicio.",
  );

  partes.push("", "### Quién puede qué", "");

  if (roles.length === 0) {
    partes.push("_No se definieron tipos de usuario._");
    return partes.join("\n");
  }

  const conRoles = conSesion.filter((endpoint) => endpoint.rolesPermitidos.length > 0);

  if (conRoles.length === 0) {
    partes.push(
      "_Ningún endpoint declara qué rol puede usarlo. Antes de construir hay que decidirlo: " +
        "tal como está, cualquiera con una cuenta podría llamarlos todos._",
    );
    return partes.join("\n");
  }

  const encabezado = `| Operación | ${roles.map((rol) => rol.nombre).join(" | ")} |`;
  const separador = `|---|${roles.map(() => "---").join("|")}|`;
  const filas = conRoles.map((endpoint) => {
    const celdas = roles.map((rol) =>
      rolConocido(rol.nombre, endpoint.rolesPermitidos) ? "Sí" : "No",
    );
    return `| \`${endpoint.metodo} ${endpoint.ruta}\` | ${celdas.join(" | ")} |`;
  });

  partes.push(
    "El backend comprueba esta tabla en cada llamada, no la interfaz.",
    "",
    encabezado,
    separador,
    ...filas,
  );

  const sinRol = conSesion.length - conRoles.length;
  if (sinRol > 0) {
    partes.push(
      "",
      `Quedan ${sinRol} endpoints que exigen sesión y no dicen qué rol puede usarlos. ` +
        "Hay que decidirlo antes de construir.",
    );
  }

  return partes.join("\n");
}

function seccionPendientes(estado: EstadoProyecto): string {
  const etapa5 = leerEtapa5(estado.etapa5);
  const avisos = avisosDeLaArquitectura(etapa5);

  const sinElegir = DIMENSIONES.filter(
    (dimension) => !recetaElegida(etapa5, dimension.clave),
  ).map((dimension) => `Falta elegir la receta de ${dimension.titulo}.`);

  const todos = [...sinElegir, ...avisos];

  return todos.length > 0 ? lista(todos) : "_No quedan decisiones de arquitectura pendientes._";
}

export function construirDocumentoArquitectura(
  nombre: string,
  estado: EstadoProyecto,
): string {
  const etapa5 = leerEtapa5(estado.etapa5);

  return [
    `# ${nombre} · Arquitectura`,
    "",
    "Este documento acompaña a la especificación del producto. Define con qué se",
    "construye y cómo se opera. La arquitectura no se eligió de una lista: se",
    "compone de una receta por dimensión, y cada elección se justifica con este",
    "producto en particular.",
    "",
    "> **Generado con inteligencia artificial.** Las recetas salen de un catálogo fijo,",
    "> pero la elección y las justificaciones las escribió un modelo de lenguaje a",
    "> partir de lo definido en las etapas anteriores.",
    ">",
    "> Puede contener errores: revísalo antes de construir sobre él.",
    "",
    etapa5.aprobado
      ? "_Arquitectura aprobada por el equipo._"
      : "_Arquitectura todavía no aprobada por el equipo._",
    "",
    "## Resumen",
    "",
    seccionResumen(estado),
    "",
    "## Por qué esta arquitectura",
    "",
    seccionPorQue(estado),
    "",
    seccionDimension(estado, "datos", "Base de datos"),
    "",
    "### Reglas que la base debe hacer cumplir",
    "",
    seccionReglasEnLaBase(estado),
    "",
    seccionDimension(estado, "backend", "Backend"),
    "",
    seccionDimension(estado, "frontend", "Frontend"),
    "",
    seccionDimension(estado, "operacion", "Operación"),
    "",
    "## Acceso: identidad, sesión y permisos",
    "",
    seccionAcceso(estado),
    "",
    "## Antes de empezar a construir",
    "",
    lista([
      "Fijar versiones estables y compatibles de cada tecnología, y dejarlas en el archivo de bloqueo de dependencias.",
      "Crear el archivo de variables de entorno de ejemplo, sin valores reales, y dejarlo en el repositorio.",
      "No subir ningún secreto al repositorio.",
    ]),
    "",
    "## Decisiones pendientes",
    "",
    seccionPendientes(estado),
    "",
  ].join("\n");
}

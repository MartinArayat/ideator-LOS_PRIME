import type { EstadoProyecto } from "./estado";
import { leerEtapa2 } from "./etapa2";
import { CATALOGO } from "./catalogo-arquitectura";
import { avisosDeLaArquitectura, DIMENSIONES, leerEtapa5, recetaElegida } from "./etapa5";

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
    const receta = recetaElegida(etapa5, dimension.clave, CATALOGO);
    if (!receta) return `| ${dimension.titulo} | _sin elegir_ | — |`;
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
    const receta = recetaElegida(etapa5, dimension.clave, CATALOGO);
    const justificacion = etapa5.justificaciones[dimension.clave];
    const recomendada = etapa5.recomendadas[dimension.clave];

    if (!receta) return null;

    const partes = [`### ${dimension.titulo}: ${receta.nombre}`, ""];

    // Si el equipo se apartó de la recomendación, el documento lo dice: quien
    // lea esto después tiene que saber que fue una decisión y no un descuido.
    if (recomendada && recomendada !== receta.id) {
      const sugerida = CATALOGO.find((otra) => otra.id === recomendada);
      partes.push(
        `_El equipo eligió esta receta en lugar de la recomendada` +
          `${sugerida ? ` («${sugerida.nombre}»)` : ""}._`,
        "",
      );
    }

    partes.push(justificacion?.trim() || "_Sin justificación registrada._");

    return partes.join("\n");
  }).filter((bloque): bloque is string => bloque !== null);

  return bloques.length > 0 ? bloques.join("\n\n") : "_Todavía no se eligió ninguna receta._";
}

function seccionDimension(estado: EstadoProyecto, clave: string, titulo: string): string {
  const etapa5 = leerEtapa5(estado.etapa5);
  const receta = DIMENSIONES.some((dimension) => dimension.clave === clave)
    ? recetaElegida(etapa5, clave as (typeof DIMENSIONES)[number]["clave"], CATALOGO)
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
        `**${entidad.nombre}** — no se puede repetir la combinación de ` +
        `\`${restriccion.atributos.join("` + `")}\`` +
        `${restriccion.descripcion ? `. ${restriccion.descripcion}` : ""}`,
    ),
  );

  const unicos = etapa2.entidades.flatMap((entidad) =>
    entidad.atributos
      .filter((atributo) => atributo.unico)
      .map((atributo) => `**${entidad.nombre}.${atributo.nombre}** — no se repite.`),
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

function seccionPendientes(estado: EstadoProyecto): string {
  const etapa5 = leerEtapa5(estado.etapa5);
  const avisos = avisosDeLaArquitectura(etapa5, CATALOGO);

  const sinElegir = DIMENSIONES.filter(
    (dimension) => !recetaElegida(etapa5, dimension.clave, CATALOGO),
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

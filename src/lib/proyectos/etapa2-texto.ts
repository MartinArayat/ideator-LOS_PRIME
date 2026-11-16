import type { Atributo, Entidad, Relacion, Restriccion } from "./etapa2";

/**
 * Representación en texto del modelo, para poder editarlo a mano.
 *
 * Entidades:
 *   # Paciente: persona que agenda horas
 *   id | uuid | pk, obligatorio
 *   email | texto | unico, obligatorio
 *   @unico: medico_id, fecha | un paciente no repite médico el mismo día
 *
 * Relaciones:
 *   Paciente -> Hora | 1-N | un paciente puede tener muchas horas
 */

const CARDINALIDADES = ["1-1", "1-N", "N-M"] as const;

function marcasDeAtributo(atributo: Atributo): string {
  const marcas = [
    atributo.esClavePrimaria ? "pk" : null,
    atributo.referencia ? `fk:${atributo.referencia}` : null,
    atributo.obligatorio ? "obligatorio" : null,
    atributo.unico ? "unico" : null,
    atributo.indice ? "indice" : null,
  ].filter(Boolean);
  return marcas.join(", ");
}

export function entidadesATexto(entidades: Entidad[]): string {
  return entidades
    .map((entidad) => {
      const encabezado = entidad.descripcion
        ? `# ${entidad.nombre}: ${entidad.descripcion}`
        : `# ${entidad.nombre}`;
      const lineas = entidad.atributos.map(
        (atributo) => `${atributo.nombre} | ${atributo.tipo} | ${marcasDeAtributo(atributo)}`,
      );
      const restricciones = entidad.restricciones.map((restriccion) =>
        restriccion.descripcion
          ? `@unico: ${restriccion.atributos.join(", ")} | ${restriccion.descripcion}`
          : `@unico: ${restriccion.atributos.join(", ")}`,
      );
      return [encabezado, ...lineas, ...restricciones].join("\n");
    })
    .join("\n\n");
}

function leerAtributo(linea: string): Atributo | null {
  const partes = linea.split("|").map((parte) => parte.trim());
  const [nombre, tipo = "texto", marcasTexto = ""] = partes;
  if (!nombre) return null;

  const marcas = marcasTexto
    .split(",")
    .map((marca) => marca.trim().toLowerCase())
    .filter(Boolean);

  // Se acepta tanto "fk:Paciente" como "fk:Paciente.id": lo natural al escribir
  // es nombrar la columna, pero la referencia apunta a la entidad.
  const referencia = marcas
    .find((marca) => marca.startsWith("fk:"))
    ?.slice(3)
    .split(".")[0]
    .trim();

  return {
    nombre,
    tipo,
    esClavePrimaria: marcas.includes("pk"),
    referencia: referencia ? capitalizar(referencia) : null,
    obligatorio: marcas.includes("obligatorio") || marcas.includes("pk"),
    unico: marcas.includes("unico") || marcas.includes("único"),
    indice: marcas.includes("indice") || marcas.includes("índice"),
  };
}

/** "@unico: medico_id, fecha | un paciente no repite médico el mismo día" */
function leerRestriccion(linea: string): Restriccion | null {
  const [cabeza, ...resto] = linea.split("|");
  const atributos = cabeza
    .slice(cabeza.indexOf(":") + 1)
    .split(",")
    .map((nombre) => nombre.trim())
    .filter(Boolean);

  if (atributos.length === 0) return null;
  return { atributos, descripcion: resto.join("|").trim() };
}

function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function textoAEntidades(texto: string): Entidad[] {
  const entidades: Entidad[] = [];
  let actual: Entidad | null = null;

  for (const bruta of texto.split("\n")) {
    const linea = bruta.trim();
    if (linea.length === 0) continue;

    if (linea.startsWith("#")) {
      const sinNumeral = linea.slice(1).trim();
      const [nombre, ...resto] = sinNumeral.split(":");
      actual = {
        nombre: nombre.trim(),
        descripcion: resto.join(":").trim(),
        atributos: [],
        restricciones: [],
      };
      entidades.push(actual);
      continue;
    }

    // Una línea de atributo sin entidad abierta se ignora: no hay dónde ponerla.
    if (!actual) continue;

    if (linea.toLowerCase().startsWith("@unico")) {
      const restriccion = leerRestriccion(linea);
      if (restriccion) actual.restricciones.push(restriccion);
      continue;
    }

    const atributo = leerAtributo(linea);
    if (atributo) actual.atributos.push(atributo);
  }

  return entidades;
}

export function relacionesATexto(relaciones: Relacion[]): string {
  return relaciones
    .map(
      (relacion) =>
        `${relacion.desde} -> ${relacion.hacia} | ${relacion.cardinalidad} | ${relacion.descripcion}`,
    )
    .join("\n");
}

export function textoARelaciones(texto: string): Relacion[] {
  const relaciones: Relacion[] = [];

  for (const bruta of texto.split("\n")) {
    const linea = bruta.trim();
    if (linea.length === 0) continue;

    const [extremos, cardinalidad = "1-N", ...resto] = linea
      .split("|")
      .map((parte) => parte.trim());
    const [desde, hacia] = extremos.split("->").map((parte) => parte.trim());
    if (!desde || !hacia) continue;

    const valida = CARDINALIDADES.find((opcion) => opcion === cardinalidad) ?? "1-N";
    relaciones.push({
      desde,
      hacia,
      cardinalidad: valida,
      descripcion: resto.join("|").trim(),
    });
  }

  return relaciones;
}

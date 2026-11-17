import type { EstadoProyecto } from "./estado";
import { leerEtapa2, type Etapa2 } from "./etapa2";
import { leerEtapa3, SIGNIFICADO_CODIGO, type Etapa3 } from "./etapa3";
import { leerEtapa4, type Etapa4 } from "./etapa4";
import { decisiones, marcar } from "./certeza";
import { rolConocido } from "./roles";

/**
 * Documento 1: especificación del producto.
 *
 * Se arma con plantillas sobre el estado ya aprobado, sin pedirle nada al
 * modelo. Si la estructura dependiera de la IA, volveríamos a los problemas de
 * formato que tuvimos en las etapas: aquí no puede romperla.
 */

function lista(items: string[], vacio = "_Sin información._"): string {
  if (items.length === 0) return vacio;
  return items.map((item) => `- ${item}`).join("\n");
}

function seccionUsuarios(estado: EstadoProyecto, etapa3: Etapa3): string {
  const roles = estado.etapa1.tiposDeUsuario;
  if (roles.length === 0) return "_No se definieron tipos de usuario._";

  const detalle = roles
    .map(
      (usuario) =>
        `### ${usuario.nombre}\n\n` +
        `- **Características:** ${usuario.caracteristicas || "_sin detallar_"}\n` +
        `- **Qué espera conseguir:** ${usuario.queEspera || "_sin detallar_"}`,
    )
    .join("\n\n");

  // La matriz cruza los roles declarados con los permisos de cada endpoint.
  const conRoles = etapa3.endpoints.filter((e) => e.rolesPermitidos.length > 0);
  if (conRoles.length === 0) {
    return `${detalle}\n\n_La API no restringe operaciones por rol._`;
  }

  const encabezado = `| Operación | ${roles.map((r) => r.nombre).join(" | ")} |`;
  const separador = `|---|${roles.map(() => "---").join("|")}|`;
  const filas = conRoles.map((endpoint) => {
    const celdas = roles.map((rol) =>
      rolConocido(rol.nombre, endpoint.rolesPermitidos) ? "Sí" : "No",
    );
    return `| \`${endpoint.metodo} ${endpoint.ruta}\` | ${celdas.join(" | ")} |`;
  });

  return `${detalle}\n\n### Matriz de permisos\n\n${encabezado}\n${separador}\n${filas.join("\n")}`;
}

function seccionModelo(etapa2: Etapa2): string {
  if (etapa2.entidades.length === 0) return "_El modelo de datos no está definido._";

  const entidades = etapa2.entidades
    .map((entidad) => {
      const filas = entidad.atributos.map((atributo) => {
        const restricciones = [
          atributo.esClavePrimaria ? "clave primaria" : null,
          atributo.referencia ? `referencia a ${atributo.referencia}` : null,
          atributo.obligatorio ? "obligatorio" : null,
          atributo.unico ? "único" : null,
          atributo.indice ? "índice" : null,
        ]
          .filter(Boolean)
          .join(", ");
        return `| \`${atributo.nombre}\` | ${atributo.tipo} | ${restricciones || ""} |`;
      });

      return (
        `### ${entidad.nombre}\n\n` +
        (entidad.descripcion ? `${entidad.descripcion}\n\n` : "") +
        `| Atributo | Tipo | Restricciones |\n|---|---|---|\n${filas.join("\n")}`
      );
    })
    .join("\n\n");

  const relaciones =
    etapa2.relaciones.length > 0
      ? `\n\n### Relaciones\n\n| Desde | Hacia | Cardinalidad | Descripción |\n|---|---|---|---|\n` +
        etapa2.relaciones
          .map((r) => `| ${r.desde} | ${r.hacia} | ${r.cardinalidad} | ${r.descripcion || ""} |`)
          .join("\n")
      : "";

  const explicacion = etapa2.explicacion ? `${etapa2.explicacion}\n\n` : "";
  return `${explicacion}${entidades}${relaciones}`;
}

function seccionApi(etapa3: Etapa3): string {
  if (etapa3.endpoints.length === 0) return "_La API no está especificada._";

  const bloques = etapa3.endpoints.map((endpoint) => {
    const partes: string[] = [`### \`${endpoint.metodo} ${endpoint.ruta}\``];
    if (endpoint.operacion) partes.push(endpoint.operacion);

    partes.push(`**Requiere sesión:** ${endpoint.requiereAutenticacion ? "sí" : "no"}`);
    if (endpoint.rolesPermitidos.length > 0) {
      partes.push(`**Roles permitidos:** ${endpoint.rolesPermitidos.join(", ")}`);
    }

    const grupos = [
      ["Parámetros de ruta", endpoint.parametrosRuta],
      ["Parámetros de consulta", endpoint.parametrosConsulta],
      ["Cabeceras", endpoint.cabeceras],
      ["Cuerpo", endpoint.cuerpo],
    ] as const;

    for (const [titulo, items] of grupos) {
      if (items.length === 0) continue;
      partes.push(
        `**${titulo}**\n\n| Campo | Tipo | Obligatorio | Detalle |\n|---|---|---|---|\n` +
          items
            .map(
              (p) =>
                `| \`${p.nombre}\` | ${p.tipo} | ${p.obligatorio ? "sí" : "no"} | ${p.descripcion || ""} |`,
            )
            .join("\n"),
      );
    }

    partes.push(
      `**Respuestas**\n\n| Código | Significado |\n|---|---|\n` +
        endpoint.respuestas
          .map((r) => `| ${r.codigo} | ${r.descripcion || SIGNIFICADO_CODIGO[r.codigo] || ""} |`)
          .join("\n"),
    );

    return partes.join("\n\n");
  });

  const notas = etapa3.notas ? `${etapa3.notas}\n\n` : "";
  return `${notas}${bloques.join("\n\n")}`;
}

function seccionPantallas(etapa4: Etapa4): string {
  if (etapa4.pantallas.length === 0) return "_Las pantallas no están definidas._";

  const pantallas = etapa4.pantallas
    .map((pantalla) => {
      const partes: string[] = [
        `### ${pantalla.nombre}${pantalla.esInicio ? " _(punto de entrada)_" : ""}`,
      ];
      if (pantalla.proposito) partes.push(pantalla.proposito);
      if (pantalla.rolesQueLaVen.length > 0) {
        partes.push(`**La ven:** ${pantalla.rolesQueLaVen.join(", ")}`);
      }
      if (pantalla.elementos.length > 0) {
        partes.push(
          pantalla.elementos
            .map(
              (e) =>
                `- **${e.nombre}** (${e.tipo})${e.descripcion ? `: ${e.descripcion}` : ""}`,
            )
            .join("\n"),
        );
      }
      if (pantalla.endpoints.length > 0) {
        partes.push(`**Consume:** ${pantalla.endpoints.map((e) => `\`${e}\``).join(", ")}`);
      }
      return partes.join("\n\n");
    })
    .join("\n\n");

  const navegacion =
    etapa4.navegacion.length > 0
      ? `\n\n### Navegación\n\n| Desde | Acción | Hacia |\n|---|---|---|\n` +
        etapa4.navegacion
          .map((n) => `| ${n.desde} | ${n.accion || "ir a"} | ${n.hacia} |`)
          .join("\n")
      : "";

  return `${pantallas}${navegacion}`;
}

/** Los criterios de aceptación salen de las reglas de negocio y los casos borde. */
function seccionCriterios(estado: EstadoProyecto): string {
  const reglas = estado.etapa1.reglasDeNegocio.map(
    (regla, i) => `**CA-${String(i + 1).padStart(2, "0")}** · Se debe cumplir que: ${regla}`,
  );
  const bordes = estado.etapa1.casosBorde.map(
    (caso, i) =>
      `**CA-${String(reglas.length + i + 1).padStart(2, "0")}** · Ante la situación «${caso}», ` +
      `el sistema responde de forma explícita y no falla en silencio.`,
  );

  const todos = [...reglas, ...bordes];
  return todos.length > 0 ? todos.join("\n\n") : "_Sin criterios definidos._";
}

function seccionRequisitos(estado: EstadoProyecto): string {
  const funcionales = estado.etapa1.requisitosFuncionales;
  if (funcionales.length === 0) return "_Sin requisitos funcionales definidos._";

  const filas = funcionales.map(
    (requisito, i) => `| RF-${String(i + 1).padStart(2, "0")} | ${requisito} | Confirmado |`,
  );
  return `| ID | Requisito | Certeza |\n|---|---|---|\n${filas.join("\n")}`;
}

function seccionDecisiones(estado: EstadoProyecto): string {
  const todas = decisiones(estado);
  if (todas.length === 0) return "No surgieron decisiones bloqueantes durante la definición.";

  const abiertas = todas.filter((decision) => decision.situacion === "sin responder");

  const filas = todas.map(
    (d) => `| ${d.pregunta} | ${d.porQueImporta} | ${d.situacion} | ${d.respuesta ?? ""} |`,
  );
  const tabla = [
    "| Pregunta | Por qué importa | Situación | Respuesta |",
    "|---|---|---|---|",
    ...filas,
  ].join("\n");

  if (abiertas.length === 0) return tabla;

  // Sin este aviso, quien implemente elegiría por su cuenta algo que el equipo
  // nunca decidió, que es justo lo que este documento busca evitar.
  const cuantas =
    abiertas.length === 1 ? "1 decisión sigue abierta" : `${abiertas.length} decisiones siguen abiertas`;
  const aviso =
    `\n\n> **Atención:** ${cuantas}. No deben resolverse por cuenta propia: ` +
    `hay que consultarlas con el equipo antes de implementar.`;

  return `${tabla}${aviso}`;
}

export type ResumenGenerado = { resumenEjecutivo: string; propuestaDeValor: string };

/** Arma el documento completo. El resumen lo redacta la IA; el resto es derivado. */
export function construirDocumentoProducto(
  nombreProyecto: string,
  estado: EstadoProyecto,
  resumen: ResumenGenerado,
): string {
  const etapa2 = leerEtapa2(estado.etapa2);
  const etapa3 = leerEtapa3(estado.etapa3);
  const etapa4 = leerEtapa4(estado.etapa4);
  const hoy = new Date().toISOString().slice(0, 10);

  const recorrido =
    estado.etapa1.recorridoPrincipal.map((paso, i) => `${i + 1}. ${paso}`).join("\n") ||
    "_Sin definir._";

  return `# Especificación del producto · ${nombreProyecto}

> Documento generado por casAIdea el ${hoy}. Contiene toda la información necesaria
> para implementar el producto sin recurrir a conversaciones previas.
>
> **Generado con inteligencia artificial.** Las preguntas de la entrevista y las
> propuestas de cada etapa las produjo un modelo de lenguaje, y el equipo las
> revisó y aprobó. Puede contener errores: lo marcado como *Pendiente* no está
> decidido, y nada de lo que sigue debe implementarse sin leerlo.

## 1. Resumen ejecutivo

${resumen.resumenEjecutivo}

**Propuesta de valor:** ${resumen.propuestaDeValor}

## 2. Alcance y nivel de certeza

Cada afirmación de este documento tiene uno de tres niveles:

- ${marcar("confirmado")}: el equipo lo definió explícitamente durante la entrevista.
- ${marcar("propuesto")}: lo propuso casAIdea a partir de lo anterior y el equipo lo aprobó.
- ${marcar("pendiente")}: falta una decisión del equipo. **No debe asumirse una respuesta.**

## 3. Problema ${marcar("confirmado")}

${estado.etapa1.problema || "_Sin definir._"}

**Contexto en que ocurre:** ${estado.etapa1.contexto || "_sin definir_"}

**Qué debería mejorar:** ${estado.etapa1.situacionAMejorar || "_sin definir_"}

## 4. Usuarios y permisos ${marcar("confirmado")}

${seccionUsuarios(estado, etapa3)}

## 5. Resultados esperados ${marcar("confirmado")}

${lista(estado.etapa1.resultadosEsperados)}

## 6. Alcance del MVP ${marcar("confirmado")}

### Entra en la primera versión

${lista(estado.etapa1.dentroDelMvp)}

### Queda fuera a propósito

${lista(estado.etapa1.fueraDelMvp, "_No se excluyó nada explícitamente._")}

> Lo que aparece como fuera de alcance **no debe implementarse**, aunque parezca natural.

## 7. Recorrido principal ${marcar("confirmado")}

${recorrido}

## 8. Requisitos funcionales

${seccionRequisitos(estado)}

### Reglas de negocio ${marcar("confirmado")}

${lista(estado.etapa1.reglasDeNegocio)}

### Restricciones técnicas ${marcar("confirmado")}

${lista(estado.etapa1.restriccionesTecnicas)}

### Integraciones externas ${marcar("confirmado")}

${lista(estado.etapa1.integracionesExternas)}

## 9. Casos borde ${marcar("confirmado")}

${lista(estado.etapa1.casosBorde)}

## 10. Modelo de datos ${marcar("propuesto")}

${seccionModelo(etapa2)}

## 11. API ${marcar("propuesto")}

${seccionApi(etapa3)}

## 12. Interfaz ${marcar("propuesto")}

${seccionPantallas(etapa4)}

## 13. Criterios de aceptación

${seccionCriterios(estado)}

## 14. Decisiones pendientes ${marcar("pendiente")}

${seccionDecisiones(estado)}
`;
}

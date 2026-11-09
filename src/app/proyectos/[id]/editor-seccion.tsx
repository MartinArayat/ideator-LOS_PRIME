"use client";

import { useActionState } from "react";
import {
  guardarSeccion,
  type EstadoEdicion,
} from "@/lib/proyectos/edicion-accion";
import {
  CAMPOS_EDITABLES,
  valorParaFormulario,
  type CampoEditable,
} from "@/lib/proyectos/edicion";
import type { ClaveSeccion } from "@/lib/proyectos/cobertura";
import type { Etapa1 } from "@/lib/proyectos/estado";

const INICIAL: EstadoEdicion = { error: null };

export function EditorSeccion({
  proyectoId,
  seccion,
  titulo,
  etapa1,
}: {
  proyectoId: string;
  seccion: ClaveSeccion;
  titulo: string;
  etapa1: Etapa1;
}) {
  const [estado, accion, guardando] = useActionState(guardarSeccion, INICIAL);
  const campos = CAMPOS_EDITABLES[seccion];

  return (
    <form action={accion} className="flex flex-col gap-3 pt-2">
      <input type="hidden" name="proyectoId" value={proyectoId} />
      <input type="hidden" name="seccion" value={seccion} />

      {campos.map((campo: CampoEditable) => (
        <label key={campo.campo} className="flex flex-col gap-1 text-sm">
          <span className="text-[var(--texto-suave)]">{campo.etiqueta}</span>
          <textarea
            name={campo.campo}
            rows={campo.tipo === "texto" ? 2 : 4}
            defaultValue={valorParaFormulario(etapa1, campo)}
            className="campo w-full"
          />
          {campo.ayuda && (
            <span className="text-xs text-[var(--texto-tenue)]">{campo.ayuda}</span>
          )}
        </label>
      ))}

      {estado.error && <p className="text-sm text-red-600">{estado.error}</p>}
      {estado.guardado && !estado.error && (
        <p className="text-sm text-green-600">Cambios guardados en «{titulo}».</p>
      )}

      <div className="flex gap-2">
        <button
          disabled={guardando}
          className="boton boton-principal"
        >
          {guardando ? "Guardando…" : "Guardar"}
        </button>
        <button
          type="button"
          onClick={(evento) => {
            // Cierra el <details> que contiene este formulario.
            evento.currentTarget.closest("details")?.removeAttribute("open");
          }}
          className="boton boton-secundario"
        >
          Cerrar
        </button>
      </div>
    </form>
  );
}

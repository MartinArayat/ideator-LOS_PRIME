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
import type { EtapaAfectada } from "@/lib/proyectos/cascada";
import type { Etapa1 } from "@/lib/proyectos/estado";

const INICIAL: EstadoEdicion = { error: null };

export function EditorSeccion({
  proyectoId,
  seccion,
  titulo,
  etapa1,
  afectadas,
  hayDocumentos,
}: {
  proyectoId: string;
  seccion: ClaveSeccion;
  titulo: string;
  etapa1: Etapa1;
  /** Etapas aprobadas que volverían a quedar pendientes si se guarda. */
  afectadas: EtapaAfectada[];
  hayDocumentos: boolean;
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

      {/* El aviso va antes del botón, no después de guardar: la idea es que
          se pueda decidir con la consecuencia a la vista. */}
      {(afectadas.length > 0 || hayDocumentos) && !estado.guardado && (
        <div className="caja-alerta text-sm">
          <p className="font-medium">Esto desactualiza lo que viene después.</p>
          <p className="mt-1">
            Las etapas de abajo se derivan de esta definición, así que si cambia
            dejan de corresponder con ella. Al guardar
            {afectadas.length > 0 && (
              <>
                {" "}vuelven a quedar pendientes de aprobación{" "}
                {afectadas.map((etapa) => `${etapa.numero}. ${etapa.titulo}`).join(", ")}
              </>
            )}
            {afectadas.length > 0 && hayDocumentos && " y"}
            {hayDocumentos && " se borran los documentos generados"}. Lo que ya
            está hecho no se pierde: hay que volver a revisarlo, no a crearlo.
          </p>
        </div>
      )}

      {estado.error && <p className="text-sm text-[var(--peligro)]">{estado.error}</p>}
      {estado.guardado && !estado.error && (
        <div className="text-sm text-[var(--logro)]">
          <p>Cambios guardados en «{titulo}».</p>
          {estado.desactualizadas && estado.desactualizadas.length > 0 && (
            <p className="mt-1 text-[var(--texto-suave)]">
              Quedaron pendientes otra vez: {estado.desactualizadas.join(", ")}.
            </p>
          )}
        </div>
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

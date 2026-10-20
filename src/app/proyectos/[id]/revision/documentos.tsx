"use client";

import { useActionState } from "react";
import {
  generarDocumentos,
  type EstadoDocumentos,
} from "@/lib/proyectos/documentos-accion";

const INICIAL: EstadoDocumentos = { error: null };

export function GenerarDocumentos({
  proyectoId,
  listo,
  yaExiste,
}: {
  proyectoId: string;
  listo: boolean;
  yaExiste: boolean;
}) {
  const [estado, accion, generando] = useActionState(generarDocumentos, INICIAL);

  return (
    <form action={accion} className="flex flex-col gap-2">
      <input type="hidden" name="proyectoId" value={proyectoId} />
      <button
        disabled={generando || !listo}
        className="self-start rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {generando
          ? "Generando…"
          : yaExiste
            ? "Volver a generar los documentos"
            : "Generar los documentos"}
      </button>
      {!listo && (
        <p className="text-xs text-zinc-500">
          Se habilita cuando no queden pendientes.
        </p>
      )}
      {estado.error && <p className="text-sm text-red-600">{estado.error}</p>}
      {estado.mensaje && <p className="text-sm text-green-600">{estado.mensaje}</p>}
    </form>
  );
}

/** Descarga el documento como archivo .md, sin pasar por el servidor. */
export function DescargarDocumento({
  nombreArchivo,
  contenido,
  etiqueta,
}: {
  nombreArchivo: string;
  contenido: string;
  etiqueta: string;
}) {
  function descargar() {
    const blob = new Blob([contenido], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = nombreArchivo;
    enlace.click();
    URL.revokeObjectURL(url);
  }

  return (
    <button
      type="button"
      onClick={descargar}
      className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm transition hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
    >
      {etiqueta}
    </button>
  );
}

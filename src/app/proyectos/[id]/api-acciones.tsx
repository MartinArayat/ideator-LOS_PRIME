"use client";

import { useActionState } from "react";
import { aprobarApi, generarApi, type EstadoEtapa3 } from "@/lib/proyectos/etapa3-accion";

const INICIAL: EstadoEtapa3 = { error: null };

function Aviso({ estado }: { estado: EstadoEtapa3 }) {
  if (estado.error) return <p className="text-sm text-red-600">{estado.error}</p>;
  if (estado.mensaje) return <p className="text-sm text-green-600">{estado.mensaje}</p>;
  return null;
}

export function GenerarApi({ proyectoId, yaExiste }: { proyectoId: string; yaExiste: boolean }) {
  const [estado, accion, generando] = useActionState(generarApi, INICIAL);

  return (
    <form action={accion} className="flex flex-col gap-2">
      <input type="hidden" name="proyectoId" value={proyectoId} />
      <button
        disabled={generando}
        className="self-start rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {generando
          ? "Generando…"
          : yaExiste
            ? "Volver a generar la API"
            : "Especificar la API"}
      </button>
      <Aviso estado={estado} />
    </form>
  );
}

export function AprobarApi({
  proyectoId,
  puedeAprobar,
}: {
  proyectoId: string;
  puedeAprobar: boolean;
}) {
  const [estado, accion, aprobando] = useActionState(aprobarApi, INICIAL);

  return (
    <form action={accion} className="flex flex-col gap-2">
      <input type="hidden" name="proyectoId" value={proyectoId} />
      <button
        disabled={aprobando || !puedeAprobar}
        className="self-start rounded-md border border-zinc-900 px-3 py-1.5 text-sm font-medium transition hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-100 dark:hover:bg-zinc-900"
      >
        {aprobando ? "Aprobando…" : "Aprobar especificación"}
      </button>
      <Aviso estado={estado} />
    </form>
  );
}

"use client";

import { useActionState } from "react";
import {
  aprobarPantallas,
  generarPantallas,
  type EstadoEtapa4,
} from "@/lib/proyectos/etapa4-accion";

const INICIAL: EstadoEtapa4 = { error: null };

function Aviso({ estado }: { estado: EstadoEtapa4 }) {
  if (estado.error) return <p className="text-sm text-red-600">{estado.error}</p>;
  if (estado.mensaje) return <p className="text-sm text-green-600">{estado.mensaje}</p>;
  return null;
}

export function GenerarPantallas({
  proyectoId,
  yaExiste,
}: {
  proyectoId: string;
  yaExiste: boolean;
}) {
  const [estado, accion, generando] = useActionState(generarPantallas, INICIAL);

  return (
    <form action={accion} className="flex flex-col gap-2">
      <input type="hidden" name="proyectoId" value={proyectoId} />
      <button
        disabled={generando}
        className="self-start rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {generando ? "Generando…" : yaExiste ? "Volver a generar las pantallas" : "Definir las pantallas"}
      </button>
      <Aviso estado={estado} />
    </form>
  );
}

export function AprobarPantallas({
  proyectoId,
  puedeAprobar,
}: {
  proyectoId: string;
  puedeAprobar: boolean;
}) {
  const [estado, accion, aprobando] = useActionState(aprobarPantallas, INICIAL);

  return (
    <form action={accion} className="flex flex-col gap-2">
      <input type="hidden" name="proyectoId" value={proyectoId} />
      <button
        disabled={aprobando || !puedeAprobar}
        className="self-start rounded-md border border-zinc-900 px-3 py-1.5 text-sm font-medium transition hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-100 dark:hover:bg-zinc-900"
      >
        {aprobando ? "Aprobando…" : "Aprobar pantallas"}
      </button>
      <Aviso estado={estado} />
    </form>
  );
}

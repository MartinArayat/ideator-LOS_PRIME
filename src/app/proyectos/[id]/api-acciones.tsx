"use client";

import { useActionState } from "react";
import { aprobarApi, generarApi, type EstadoEtapa3 } from "@/lib/proyectos/etapa3-accion";

const INICIAL: EstadoEtapa3 = { error: null };

function Aviso({ estado }: { estado: EstadoEtapa3 }) {
  if (estado.error) return <p className="text-sm text-[var(--peligro)]">{estado.error}</p>;
  if (estado.mensaje) return <p className="text-sm text-[var(--logro)]">{estado.mensaje}</p>;
  return null;
}

export function GenerarApi({ proyectoId, yaExiste }: { proyectoId: string; yaExiste: boolean }) {
  const [estado, accion, generando] = useActionState(generarApi, INICIAL);

  return (
    <form action={accion} className="flex flex-col gap-2">
      <input type="hidden" name="proyectoId" value={proyectoId} />
      <button
        disabled={generando}
        className="boton boton-principal self-start"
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
        className="boton boton-secundario self-start"
      >
        {aprobando ? "Aprobando…" : "Aprobar especificación"}
      </button>
      <Aviso estado={estado} />
    </form>
  );
}

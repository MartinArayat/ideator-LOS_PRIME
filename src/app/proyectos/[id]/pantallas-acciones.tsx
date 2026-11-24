"use client";

import { useActionState } from "react";
import {
  aprobarPantallas,
  generarPantallas,
  type EstadoEtapa4,
} from "@/lib/proyectos/etapa4-accion";

const INICIAL: EstadoEtapa4 = { error: null };

function Aviso({ estado }: { estado: EstadoEtapa4 }) {
  if (estado.error) return <p className="text-sm text-[var(--peligro)]">{estado.error}</p>;
  if (estado.mensaje) return <p className="text-sm text-[var(--logro)]">{estado.mensaje}</p>;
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
        className="boton boton-principal self-start"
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
        className="boton boton-secundario self-start"
      >
        {aprobando ? "Aprobando…" : "Aprobar pantallas"}
      </button>
      <Aviso estado={estado} />
    </form>
  );
}

import { avanceEtapa1, revisarCobertura } from "@/lib/proyectos/cobertura";
import type { Etapa1 } from "@/lib/proyectos/estado";

/** Muestra qué secciones de la etapa 1 ya tienen información y cuáles faltan. */
export function AvanceEtapa1({ etapa1 }: { etapa1: Etapa1 }) {
  const secciones = revisarCobertura(etapa1);
  const porcentaje = avanceEtapa1(etapa1);

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">Avance de la definición</h3>
        <span className="text-sm text-zinc-500">{porcentaje}%</span>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
        <div
          className="h-full rounded-full bg-zinc-900 transition-all dark:bg-zinc-100"
          style={{ width: `${porcentaje}%` }}
        />
      </div>

      <ul className="flex flex-col gap-1 text-sm">
        {secciones.map((seccion) => (
          <li
            key={seccion.clave}
            className={
              seccion.cubierta
                ? "text-zinc-900 dark:text-zinc-100"
                : "text-zinc-400 dark:text-zinc-500"
            }
          >
            <span aria-hidden="true">{seccion.cubierta ? "✓" : "○"}</span>{" "}
            {seccion.titulo}
          </li>
        ))}
      </ul>
    </div>
  );
}

import { avanceEtapa1, revisarCobertura } from "@/lib/proyectos/cobertura";
import { situacionesCubiertas, SITUACIONES_BORDE } from "@/lib/proyectos/casos-borde";
import type { Etapa1 } from "@/lib/proyectos/estado";
import { EditorSeccion } from "./editor-seccion";

/**
 * Avance de la etapa 1. Cada sección se puede abrir y corregir a mano, que es
 * lo que permite arreglar cualquier cosa que la IA haya dado por supuesta.
 */
export function AvanceEtapa1({
  proyectoId,
  etapa1,
  soloLectura,
}: {
  proyectoId: string;
  etapa1: Etapa1;
  soloLectura: boolean;
}) {
  const secciones = revisarCobertura(etapa1);
  const porcentaje = avanceEtapa1(etapa1);

  // Los casos borde son seis situaciones y el porcentaje no se mueve hasta que
  // hay suficientes. Sin este detalle, cinco turnos seguidos parecen trabados.
  const situaciones = situacionesCubiertas(etapa1.casosBorde).length;
  const detalle = (clave: string) =>
    clave === "casosBorde" && situaciones < SITUACIONES_BORDE.length
      ? `${situaciones} de ${SITUACIONES_BORDE.length} situaciones`
      : null;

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

      <ul className="flex flex-col divide-y divide-zinc-100 text-sm dark:divide-zinc-900">
        {secciones.map((seccion) => (
          <li key={seccion.clave} className="py-1">
            {soloLectura ? (
              <span
                className={
                  seccion.cubierta
                    ? "text-zinc-900 dark:text-zinc-100"
                    : "text-zinc-400 dark:text-zinc-500"
                }
              >
                {seccion.cubierta ? "✓" : "○"} {seccion.titulo}
                {detalle(seccion.clave) ? (
                  <span className="ml-2 text-xs text-zinc-500">{detalle(seccion.clave)}</span>
                ) : null}
              </span>
            ) : (
              <details>
                <summary
                  className={`cursor-pointer list-none ${
                    seccion.cubierta
                      ? "text-zinc-900 dark:text-zinc-100"
                      : "text-zinc-400 dark:text-zinc-500"
                  }`}
                >
                  {seccion.cubierta ? "✓" : "○"} {seccion.titulo}
                  {detalle(seccion.clave) ? (
                    <span className="ml-2 text-xs text-zinc-500">{detalle(seccion.clave)}</span>
                  ) : null}
                  <span className="ml-2 text-xs text-zinc-500">editar</span>
                </summary>
                <EditorSeccion
                  proyectoId={proyectoId}
                  seccion={seccion.clave}
                  titulo={seccion.titulo}
                  etapa1={etapa1}
                />
              </details>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

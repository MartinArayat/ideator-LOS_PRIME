import { etapasQueSeDesactualizan } from "@/lib/proyectos/cascada";
import { avanceEtapa1, revisarCobertura } from "@/lib/proyectos/cobertura";
import { situacionesCubiertas, SITUACIONES_BORDE } from "@/lib/proyectos/casos-borde";
import type { EstadoProyecto } from "@/lib/proyectos/estado";
import { EditorSeccion } from "./editor-seccion";

/**
 * Avance de la etapa 1. Cada sección se puede abrir y corregir a mano, que es
 * lo que permite arreglar cualquier cosa que la IA haya dado por supuesta.
 */
export function AvanceEtapa1({
  proyectoId,
  estado,
  soloLectura,
}: {
  proyectoId: string;
  estado: EstadoProyecto;
  soloLectura: boolean;
}) {
  const etapa1 = estado.etapa1;
  const secciones = revisarCobertura(etapa1);
  const porcentaje = avanceEtapa1(etapa1);

  // Qué perdería el proyecto si se corrige la definición ahora.
  const afectadas = etapasQueSeDesactualizan(estado);
  const hayDocumentos = estado.documentos.generadoEn !== null;

  // Los casos borde son seis situaciones y el porcentaje no se mueve hasta que
  // hay suficientes. Sin este detalle, cinco turnos seguidos parecen trabados.
  const situaciones = situacionesCubiertas(etapa1.casosBorde).length;
  const detalle = (clave: string) =>
    clave === "casosBorde" && situaciones < SITUACIONES_BORDE.length
      ? `${situaciones} de ${SITUACIONES_BORDE.length} situaciones`
      : null;

  return (
    <div className="vidrio flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">Avance de la definición</h3>
        <span className="text-sm text-[var(--texto-tenue)]">{porcentaje}%</span>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--medianoche)_60%,transparent)]">
        <div
          className="h-full rounded-full bg-[var(--blanco)] transition-all"
          style={{ width: `${porcentaje}%` }}
        />
      </div>

      <ul className="flex flex-col divide-y divide-[var(--vidrio-borde)] text-sm">
        {secciones.map((seccion) => (
          <li key={seccion.clave} className="py-1">
            {soloLectura ? (
              <span
                className={
                  seccion.cubierta ? "text-[var(--texto)]" : "text-[var(--texto-tenue)]"
                }
              >
                {seccion.cubierta ? "✓" : "○"} {seccion.titulo}
                {detalle(seccion.clave) ? (
                  <span className="ml-2 text-xs text-[var(--texto-tenue)]">{detalle(seccion.clave)}</span>
                ) : null}
              </span>
            ) : (
              <details>
                <summary
                  className={`cursor-pointer list-none transition hover:text-[var(--texto)] ${
                    seccion.cubierta ? "text-[var(--texto)]" : "text-[var(--texto-tenue)]"
                  }`}
                >
                  {seccion.cubierta ? "✓" : "○"} {seccion.titulo}
                  {detalle(seccion.clave) ? (
                    <span className="ml-2 text-xs text-[var(--texto-tenue)]">{detalle(seccion.clave)}</span>
                  ) : null}
                  <span className="ml-2 text-xs text-[var(--texto-tenue)]">editar</span>
                </summary>
                <EditorSeccion
                  proyectoId={proyectoId}
                  seccion={seccion.clave}
                  titulo={seccion.titulo}
                  etapa1={etapa1}
                  afectadas={afectadas}
                  hayDocumentos={hayDocumentos}
                />
              </details>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

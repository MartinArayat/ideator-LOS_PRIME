import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerMiRol, obtenerProyecto } from "@/lib/proyectos/consultas";
import { leerEstado } from "@/lib/proyectos/estado";
import { leerModo } from "@/lib/proyectos/modo";
import { resumirEtapas } from "./etapas-resumen";
import { InterruptorModo } from "./interruptor-modo";
import { Navegacion } from "./navegacion";

/**
 * Marco del proyecto: barra superior con el nombre y el proceso.
 *
 * Se comparte entre el resumen, las etapas, la revisión final y los
 * ajustes, así que la navegación no se vuelve a dibujar al cambiar de
 * pantalla y la barra queda donde estaba.
 *
 * El proceso va arriba y no al costado porque las etapas son una secuencia:
 * puestas en fila se lee de un vistazo dónde empieza, dónde vas y cuánto
 * falta. Además deja el ancho completo de la pantalla para el contenido,
 * que es lo que de verdad necesita espacio.
 *
 * La barra no queda pegada al hacer scroll: se va con la página y no tapa
 * nada. Las etapas son pantallas largas que se leen de arriba abajo, así
 * que el espacio vale más que tener la navegación siempre a mano.
 */
export default async function ProyectoLayout({
  children,
  params,
}: LayoutProps<"/proyectos/[id]">) {
  const { id } = await params;

  // Si el proyecto no existe o no tengo acceso, RLS devuelve null y se
  // responde 404: no se revela que el proyecto existe.
  const proyecto = await obtenerProyecto(id);
  if (!proyecto) notFound();

  const [rol, modo] = await Promise.all([obtenerMiRol(id), leerModo()]);
  const etapas = resumirEtapas(leerEstado(proyecto.estado));
  const listas = etapas.filter((etapa) => etapa.lista).length;
  const avance = Math.round((listas / etapas.length) * 100);

  return (
    <>
      <div className="vidrio-barra">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-1 px-6 pt-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <Link
                href="/proyectos"
                aria-label="Volver a proyectos"
                className="shrink-0 text-xs tracking-[0.15em] text-[var(--texto-tenue)] transition hover:text-[var(--texto)]"
              >
                casAIdea
              </Link>
              <span aria-hidden className="text-[var(--texto-tenue)]">
                /
              </span>
              <span className="truncate text-sm font-medium">{proyecto.nombre}</span>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <InterruptorModo modo={modo} />
              <span className="hidden text-xs text-[var(--texto-tenue)] sm:block">
                {listas} de {etapas.length} listas
              </span>
              <span className="insignia">{rol ?? "sin acceso"}</span>
            </div>
          </div>

          <Navegacion proyectoId={id} etapas={etapas} />
        </div>

        {/* Cuánto del proceso está listo, al pie de la barra. */}
        <div
          role="progressbar"
          aria-label="Avance del proyecto"
          aria-valuenow={avance}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-[2px] w-full bg-[color-mix(in_oklab,var(--blanco)_8%,transparent)]"
        >
          <div className="barra-avance" style={{ width: `${avance}%` }} />
        </div>
      </div>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-6 py-10">
        {children}
      </main>
    </>
  );
}

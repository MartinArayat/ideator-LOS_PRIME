import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerMiRol, obtenerProyecto } from "@/lib/proyectos/consultas";
import { leerEstado } from "@/lib/proyectos/estado";
import { resumirEtapas } from "./etapas-resumen";
import { Navegacion } from "./navegacion";

/**
 * Marco del proyecto: barra con el nombre y menú al costado.
 *
 * Se comparte entre el resumen, las cinco etapas, la revisión final y los
 * ajustes, así que la navegación no se vuelve a dibujar al cambiar de
 * pantalla y el menú queda donde estaba.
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

  const rol = await obtenerMiRol(id);
  const etapas = resumirEtapas(leerEstado(proyecto.estado));

  return (
    <>
      <div className="vidrio-barra sticky top-0 z-20">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-6 py-3">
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
          <span className="insignia shrink-0">{rol ?? "sin acceso"}</span>
        </div>
      </div>

      <div className="mx-auto w-full max-w-5xl flex-1 px-6 py-10 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10">
        <div className="mb-6 lg:mb-0">
          <Navegacion proyectoId={id} etapas={etapas} />
        </div>

        <main className="flex min-w-0 flex-col gap-6">{children}</main>
      </div>
    </>
  );
}

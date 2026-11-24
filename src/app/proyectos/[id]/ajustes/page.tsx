import { notFound } from "next/navigation";
import {
  listarHistorial,
  listarMiembros,
  obtenerMiNombre,
  obtenerMiRol,
  obtenerProyecto,
} from "@/lib/proyectos/consultas";
import { describirCambio } from "@/lib/proyectos/historial";
import { EliminarProyecto } from "../eliminar";
import { Invitar } from "../invitar";
import { MiNombre } from "../mi-nombre";

/**
 * Ajustes del proyecto: quién participa, qué se hizo y cómo borrarlo.
 *
 * Son cosas de administrar el proyecto, no de definir el producto, así que
 * viven aparte de las etapas en vez de colgar al final de la pantalla.
 */
export default async function AjustesPage({ params }: PageProps<"/proyectos/[id]/ajustes">) {
  const { id } = await params;

  const proyecto = await obtenerProyecto(id);
  if (!proyecto) notFound();

  const [rol, miembros, historial, miNombre] = await Promise.all([
    obtenerMiRol(id),
    listarMiembros(id),
    listarHistorial(id),
    obtenerMiNombre(),
  ]);

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Ajustes</h1>

      <section className="vidrio p-6">
        <MiNombre nombre={miNombre} />
      </section>

      <section className="vidrio flex flex-col gap-4 p-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-medium">Participantes</h2>
          <p className="text-sm text-[var(--texto-tenue)]">
            Un editor puede avanzar las etapas; un lector solo mira.
          </p>
        </div>

        <ul className="flex flex-col gap-1.5">
          {miembros.map((miembro) => {
            const correo = miembro.perfiles?.email ?? miembro.usuario_id;
            return (
              <li
                key={miembro.usuario_id}
                className="vidrio-interior flex items-center gap-3 px-3 py-2"
              >
                <span
                  aria-hidden
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_oklab,var(--artico)_30%,transparent)] text-xs uppercase"
                >
                  {correo.slice(0, 1)}
                </span>
                <span className="truncate text-sm">{correo}</span>
                <span className="insignia ml-auto shrink-0">{miembro.rol}</span>
              </li>
            );
          })}
        </ul>

        {rol === "propietario" && <Invitar proyectoId={id} />}
      </section>

      <section className="vidrio flex flex-col gap-3 p-6">
        <h2 className="font-medium">Historial</h2>
        {historial.length === 0 ? (
          <p className="text-sm text-[var(--texto-tenue)]">Todavía no hay movimientos.</p>
        ) : (
          <ul className="flex flex-col gap-1 text-sm text-[var(--texto-suave)]">
            {historial.map((entrada) => (
              <li key={entrada.id}>
                <span className="text-[var(--texto)]">
                  {entrada.perfiles?.email ?? "alguien"}
                </span>{" "}
                {describirCambio(entrada.accion, entrada.detalle)} ·{" "}
                {new Date(entrada.creado_en).toLocaleString("es-CL")}
              </li>
            ))}
          </ul>
        )}
      </section>

      {rol === "propietario" && (
        <section className="flex flex-col gap-2 border-t border-[var(--vidrio-borde)] pt-6">
          <h2 className="font-medium">Eliminar proyecto</h2>
          <p className="text-sm text-[var(--texto-suave)]">
            Se borrarán la definición, los participantes y el historial. No se puede
            deshacer.
          </p>
          <EliminarProyecto proyectoId={id} nombre={proyecto.nombre} />
        </section>
      )}
    </>
  );
}

import { notFound } from "next/navigation";
import {
  listarHistorial,
  listarMiembros,
  obtenerClaims,
  obtenerMiNombre,
  obtenerMiRol,
  obtenerProyecto,
} from "@/lib/proyectos/consultas";
import { describirCambio } from "@/lib/proyectos/historial";
import {
  activos,
  candidatosATraspaso,
  inicial,
  nombreVisible,
  pendientes,
} from "@/lib/proyectos/membresia";
import { TituloPantalla } from "../cajas";
import { EliminarProyecto } from "../eliminar";
import { SalirDelProyecto, TraspasarPropiedad } from "../membresia";
import { Invitar } from "../invitar";
import { MiNombre } from "../mi-nombre";
import { Fecha } from "../fecha";
import { Sesion } from "../sesion";

/**
 * Ajustes del proyecto, en dos columnas.
 *
 * A la izquierda lo mío y lo irreversible: cómo me llamo y cómo se borra el
 * proyecto. A la derecha lo del proyecto: quién participa y qué ha pasado.
 *
 * El historial crece sin tope y antes empujaba el resto de los ajustes fuera
 * de la pantalla. Ahora scrollea dentro de su columna, igual que el chat de
 * las etapas: lo largo se mueve dentro de su ventana, no arrastra la página.
 */
export default async function AjustesPage({ params }: PageProps<"/proyectos/[id]/ajustes">) {
  const { id } = await params;

  const proyecto = await obtenerProyecto(id);
  if (!proyecto) notFound();

  const [rol, miembros, historial, miNombre, claims] = await Promise.all([
    obtenerMiRol(id),
    listarMiembros(id),
    listarHistorial(id),
    obtenerMiNombre(),
    obtenerClaims(),
  ]);

  const esPropietario = rol === "propietario";
  const dentro = activos(miembros);
  const sinContestar = pendientes(miembros);
  const candidatos = candidatosATraspaso(miembros);

  return (
    <>
      <TituloPantalla
        titulo="Ajustes"
        descripcion="Quién participa, qué se ha hecho y cómo se borra el proyecto."
      />

      <div className="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[23rem_minmax(0,1fr)]">
        <div className="flex flex-col gap-4 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
          {/* Sin encabezado propio: el formulario ya se titula «Tu nombre» y
              lo explica. Dos títulos a diez píxeles diciendo lo mismo. */}
          <section className="vidrio flex flex-col p-4">
            <MiNombre nombre={miNombre} />
          </section>

          <Sesion claims={claims} proyectoId={id} />

          {esPropietario ? (
            <>
              <section className="vidrio flex flex-col gap-2 p-4">
                <h2 className="text-sm font-medium">Traspasar la propiedad</h2>
                <TraspasarPropiedad proyectoId={id} candidatos={candidatos} />
              </section>

              <section className="caja-alerta flex flex-col gap-2">
                <h2 className="text-sm font-medium">Eliminar el proyecto</h2>
                <p className="text-sm opacity-80">
                  Se borrarán la definición, los participantes y el historial. No se
                  puede deshacer.
                </p>
                <EliminarProyecto proyectoId={id} nombre={proyecto.nombre} />
              </section>
            </>
          ) : (
            <section className="caja-alerta flex flex-col gap-2">
              <h2 className="text-sm font-medium">Salir del proyecto</h2>
              <SalirDelProyecto proyectoId={id} nombre={proyecto.nombre} />
            </section>
          )}
        </div>

        <div className="vidrio flex flex-col gap-4 p-4 lg:min-h-0">
          {/* La barra del proyecto enlaza aquí: scroll-mt deja el título por
              debajo de la barra en vez de escondido detrás de ella. */}
          <section id="participantes" className="flex shrink-0 scroll-mt-6 flex-col gap-3">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-sm font-medium">Participantes</h2>
              <span className="text-xs text-[var(--texto-tenue)]">
                {dentro.length} {dentro.length === 1 ? "persona" : "personas"}
                {sinContestar.length > 0 &&
                  ` · ${sinContestar.length} sin contestar`}
              </span>
            </div>
            <p className="text-xs text-[var(--texto-tenue)]">
              Un editor puede avanzar las etapas; un lector solo mira.
            </p>

            <ul className="flex flex-col gap-1.5">
              {miembros.map((miembro) => {
                const nombre = nombreVisible(miembro.perfiles);
                return (
                  <li
                    key={miembro.usuario_id}
                    className="vidrio-interior flex items-center gap-3 px-3 py-2"
                  >
                    <span aria-hidden className="equipo-ficha shrink-0">
                      {inicial(miembro.perfiles)}
                    </span>
                    <span className="truncate text-sm">{nombre}</span>
                    <span className="ml-auto flex shrink-0 items-center gap-1.5">
                      {miembro.estado === "pendiente" && (
                        <span className="insignia insignia-alerta">invitación enviada</span>
                      )}
                      <span className="insignia">{miembro.rol}</span>
                    </span>
                  </li>
                );
              })}
            </ul>

            {esPropietario && <Invitar proyectoId={id} />}
          </section>

          <section className="flex min-h-0 flex-1 flex-col gap-2">
            <div className="flex shrink-0 items-baseline justify-between gap-3">
              <h2 className="text-sm font-medium">Historial</h2>
              <span className="text-xs text-[var(--texto-tenue)]">
                {historial.length} {historial.length === 1 ? "movimiento" : "movimientos"}
              </span>
            </div>

            {historial.length === 0 ? (
              <p className="text-sm text-[var(--texto-tenue)]">
                Todavía no hay movimientos.
              </p>
            ) : (
              <ul className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto pr-1 text-sm text-[var(--texto-suave)]">
                {historial.map((entrada) => (
                  <li key={entrada.id}>
                    <span className="text-[var(--texto)]">
                      {entrada.perfiles?.nombre ??
                        entrada.perfiles?.email?.split("@")[0] ??
                        "alguien"}
                    </span>{" "}
                    {describirCambio(entrada.accion, entrada.detalle)} ·{" "}
                    <Fecha valor={entrada.creado_en} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

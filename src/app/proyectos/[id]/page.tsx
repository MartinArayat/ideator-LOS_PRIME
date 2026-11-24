import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerMiRol, obtenerProyecto } from "@/lib/proyectos/consultas";
import { bloqueantesPendientes, leerEstado } from "@/lib/proyectos/estado";
import { Bloqueantes } from "./bloqueantes";
import { TituloPantalla } from "./cajas";
import { etapaEnCurso, resumirEtapas } from "./etapas-resumen";

/**
 * Resumen del proyecto, en dos columnas.
 *
 * Es lo primero que se ve al entrar y está pensado para quien vuelve después
 * de días. A la izquierda la única pregunta que trae esa persona —por dónde
 * sigo— y lo que la bloquea; a la derecha las seis etapas, que es el mapa
 * completo.
 *
 * Ya no hay una tarjeta de «revisión final» al pie: el riel de arriba
 * termina en la revisión y, cuando las seis etapas están listas, el botón de
 * esta pantalla lleva ahí. Decirlo tres veces no lo hacía más claro.
 */
export default async function ResumenProyecto({ params }: PageProps<"/proyectos/[id]">) {
  const { id } = await params;

  const proyecto = await obtenerProyecto(id);
  if (!proyecto) notFound();

  const rol = await obtenerMiRol(id);
  const estado = leerEstado(proyecto.estado);
  const etapas = resumirEtapas(estado);
  const pendientes = bloqueantesPendientes(estado);
  const enCurso = etapaEnCurso(etapas);
  const listas = etapas.filter((etapa) => etapa.lista).length;
  const terminado = enCurso === null;

  return (
    <>
      <TituloPantalla titulo="Resumen" descripcion={proyecto.descripcion ?? undefined} />

      <div className="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[23rem_minmax(0,1fr)]">
        <div className="flex flex-col gap-4 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
          {/* Por dónde seguir, que es lo que se viene a buscar al entrar. */}
          <section className="vidrio-alto flex flex-col gap-2 p-5">
            <span className="numero-etapa">
              {listas} de {etapas.length} etapas listas
            </span>
            <p className="text-lg font-medium tracking-tight">
              {terminado
                ? `Las ${etapas.length} etapas están listas`
                : `Vas en la etapa ${enCurso.numero}: ${enCurso.titulo}`}
            </p>
            <p className="text-sm text-[var(--texto-suave)]">
              {terminado
                ? "Queda revisar que no haya contradicciones y generar los documentos."
                : enCurso.detalle}
            </p>

            <Link
              href={
                terminado
                  ? `/proyectos/${id}/revision`
                  : `/proyectos/${id}/etapa/${enCurso.numero}`
              }
              className="boton boton-principal mt-2 self-start"
            >
              {terminado ? "Ir a la revisión final" : "Continuar"}
            </Link>
          </section>

          <Bloqueantes
            proyectoId={id}
            pendientes={pendientes}
            soloLectura={rol === "lector"}
          />
        </div>

        <div className="vidrio flex flex-col gap-3 p-3 lg:min-h-0">
          <div className="flex shrink-0 items-baseline justify-between gap-3 px-1">
            <h2 className="text-sm font-medium">Las {etapas.length} etapas</h2>
            <span className="text-xs text-[var(--texto-tenue)]">
              {listas} listas · {etapas.length - listas} por delante
            </span>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            <ul className="grid gap-2 sm:grid-cols-2 2xl:grid-cols-3">
              {etapas.map((etapa) => (
                <li key={etapa.numero}>
                  <Link
                    href={`/proyectos/${id}/etapa/${etapa.numero}`}
                    className="vidrio-tarjeta flex h-full flex-col gap-1 p-4"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="numero-etapa">
                        {String(etapa.numero).padStart(2, "0")}
                      </span>
                      <span
                        className={`insignia shrink-0 ${etapa.lista ? "insignia-logro" : ""}`}
                      >
                        {etapa.lista ? "Lista" : etapa.empezada ? "En curso" : "Sin empezar"}
                      </span>
                    </div>
                    <span className="font-medium">{etapa.titulo}</span>
                    <span className="text-sm text-[var(--texto-suave)]">
                      {etapa.detalle}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}

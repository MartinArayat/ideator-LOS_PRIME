import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerMiRol, obtenerProyecto } from "@/lib/proyectos/consultas";
import { bloqueantesPendientes, leerEstado } from "@/lib/proyectos/estado";
import { Bloqueantes } from "./bloqueantes";
import { etapaEnCurso, resumirEtapas } from "./etapas-resumen";

/**
 * Resumen del proyecto.
 *
 * Es lo primero que se ve al entrar, y está pensado para quien vuelve
 * después de días: en qué etapa va, qué queda y por dónde seguir. El trabajo
 * de cada etapa vive en su propia pantalla.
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
      {/* Titula la sección y no el proyecto, igual que las demás pantallas.
          El nombre del proyecto vive en la barra, donde se ve siempre;
          repetirlo aquí lo decía dos veces a setenta píxeles de distancia. */}
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Resumen</h1>
        {proyecto.descripcion && (
          <p className="max-w-xl text-[var(--texto-suave)]">{proyecto.descripcion}</p>
        )}
      </header>

      <Bloqueantes
        proyectoId={id}
        pendientes={pendientes}
        soloLectura={rol === "lector"}
      />

      {/* Por dónde seguir, que es lo que se viene a buscar al entrar. */}
      <section className="vidrio-alto flex flex-wrap items-center justify-between gap-4 p-6">
        <div className="flex flex-col gap-1">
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
        </div>

        <Link
          href={terminado ? `/proyectos/${id}/revision` : `/proyectos/${id}/etapa/${enCurso.numero}`}
          className="boton boton-principal shrink-0"
        >
          {terminado ? "Ir a la revisión final" : "Continuar"}
        </Link>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium">Las {etapas.length} etapas</h2>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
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
                <span className="text-sm text-[var(--texto-suave)]">{etapa.detalle}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="vidrio flex flex-wrap items-center justify-between gap-4 p-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-medium">Revisión final</h2>
          <p className="text-sm text-[var(--texto-suave)]">
            Comprueba que no queden pendientes ni contradicciones, y genera los dos
            documentos.
          </p>
        </div>
        <Link href={`/proyectos/${id}/revision`} className="boton boton-secundario shrink-0">
          Revisar
        </Link>
      </section>
    </>
  );
}

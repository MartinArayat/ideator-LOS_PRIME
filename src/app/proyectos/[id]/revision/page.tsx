import { notFound } from "next/navigation";
import { obtenerProyecto } from "@/lib/proyectos/consultas";
import { leerEstado } from "@/lib/proyectos/estado";
import { revisarProyecto } from "@/lib/proyectos/revision";
import { obtenerMiRol } from "@/lib/proyectos/consultas";
import {
  nombrarEtapas,
  ordenarHallazgos,
} from "@/lib/proyectos/revision-profunda";
import { DescargarDocumento, GenerarDocumentos } from "./documentos";
import { LanzarRevisor } from "./revisor";

/**
 * Las acciones de esta pantalla llaman al modelo, que tarda entre 10 y 25
 * segundos. El limite por defecto de una funcion en el despliegue es mucho
 * menor, asi que sin esto la peticion se corta antes de que el modelo
 * responda y el error no dice por que.
 */
export const maxDuration = 60;

export default async function RevisionPage({
  params,
}: PageProps<"/proyectos/[id]/revision">) {
  const { id } = await params;

  const proyecto = await obtenerProyecto(id);
  if (!proyecto) notFound();

  const estado = leerEstado(proyecto.estado);
  const revision = revisarProyecto(estado);
  const rol = await obtenerMiRol(id);
  const puedeEditar = rol === "propietario" || rol === "editor";

  const documentoProducto = estado.documentos.producto;
  const documentoArquitectura = estado.documentos.arquitectura;
  const base = proyecto.nombre.toLowerCase().replace(/[^a-z0-9]+/gi, "-");
  const nombreArchivo = `${base}-producto.md`;
  const nombreArquitectura = `${base}-arquitectura.md`;

  const profunda = estado.revisionProfunda;
  const pendientes = revision.hallazgos.filter((hallazgo) => hallazgo.bloquea);
  const avisos = revision.hallazgos.filter((hallazgo) => !hallazgo.bloquea);

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Revisión final</h1>
        <p className="text-sm text-[var(--texto-suave)]">
          Antes de generar los documentos, se comprueba que no queden decisiones
          pendientes ni contradicciones entre etapas.
        </p>
      </header>

      <section className="flex flex-col gap-2">
        <h2 className="font-medium">Estado de las etapas</h2>
        <ul className="flex flex-col divide-y divide-[var(--vidrio-borde)]">
          {revision.etapas.map((etapa) => (
            <li key={etapa.numero} className="flex items-baseline justify-between gap-3 py-2">
              <span className="text-sm">
                <span aria-hidden="true">{etapa.completa ? "✓" : "○"}</span> Etapa{" "}
                {etapa.numero} · {etapa.titulo}
              </span>
              <span className="text-xs text-[var(--texto-tenue)]">
                {etapa.resumen}
                {etapa.aprobada === true && " · aprobada"}
                {etapa.aprobada === false && etapa.completa && " · sin aprobar"}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section
        className={`rounded-lg border p-4 ${
          revision.listoParaGenerar
            ? "border-green-400 bg-green-50 dark:bg-green-950/30"
            : "border-amber-400 bg-amber-50 dark:bg-amber-950/30"
        }`}
      >
        {revision.listoParaGenerar ? (
          <p className="text-sm text-green-800 dark:text-green-300">
            No quedan decisiones pendientes. El proyecto está listo para generar sus
            documentos.
          </p>
        ) : (
          <>
            <h2 className="font-medium text-amber-900 dark:text-amber-200">
              Pendientes que impiden generar ({pendientes.length})
            </h2>
            <ul className="mt-2 flex flex-col gap-1.5 text-sm">
              {pendientes.map((hallazgo, i) => (
                <li key={`${hallazgo.origen}-${i}`} className="flex flex-col">
                  <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                    {hallazgo.origen}
                  </span>
                  <span className="text-amber-900 dark:text-amber-200">{hallazgo.texto}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {avisos.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-medium">Avisos</h2>
          <ul className="flex flex-col gap-1 text-sm text-[var(--texto-suave)]">
            {avisos.map((hallazgo, i) => (
              <li key={`${hallazgo.origen}-${i}`}>
                <span className="text-[var(--texto)]">{hallazgo.origen}:</span>{" "}
                {hallazgo.texto}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* El revisor va aparte y antes de los documentos: lo que encuentra se
          mira antes de generar, pero nada de lo que dice bloquea. */}
      <section className="flex flex-col gap-3 border-t border-[var(--vidrio-borde)] pt-6">
        <div>
          <h2 className="font-medium">Revisión profunda</h2>
          <p className="max-w-2xl text-sm text-[var(--texto-suave)]">
            La revisión de arriba compara nombres y cruza referencias: encuentra lo
            que se puede comprobar. Esta lee las seis etapas buscando lo otro, las
            contradicciones de sentido. Nada de lo que diga bloquea, porque sale de
            un juicio y un juicio se discute.
          </p>
        </div>

        {profunda.hallazgos.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {ordenarHallazgos(profunda.hallazgos).map((hallazgo, i) => (
              <li
                key={`${hallazgo.texto.slice(0, 40)}-${i}`}
                className="vidrio-interior flex flex-col gap-1 p-3"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-medium">
                    {nombrarEtapas(hallazgo.etapas)}
                  </span>
                  <span
                    className={`insignia shrink-0 ${
                      hallazgo.gravedad === "alta" ? "insignia-alerta" : ""
                    }`}
                  >
                    {hallazgo.gravedad}
                  </span>
                </div>
                <p className="text-sm">{hallazgo.texto}</p>
                {hallazgo.sugerencia && (
                  <p className="text-sm text-[var(--texto-tenue)]">
                    {hallazgo.sugerencia}
                  </p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          profunda.generadoEn && (
            <p className="caja-aviso text-sm">
              El revisor no encontró contradicciones entre las etapas.
            </p>
          )
        )}

        {profunda.generadoEn && (
          <p className="text-xs text-[var(--texto-tenue)]">
            Revisado el {new Date(profunda.generadoEn).toLocaleString("es-CL")}
            {profunda.modelo && ` por ${profunda.modelo}`}.
          </p>
        )}

        {puedeEditar && (
          <LanzarRevisor proyectoId={id} yaHubo={profunda.generadoEn !== null} />
        )}
      </section>

      <section className="flex flex-col gap-3 border-t border-[var(--vidrio-borde)] pt-6">
        <div>
          <h2 className="font-medium">Documentos finales</h2>
          <p className="text-sm text-[var(--texto-suave)]">
            Pensados para entregárselos a otra Inteligencia Artificial: contienen
            toda la información necesaria sin depender de esta conversación.
          </p>
        </div>

        {puedeEditar && (
          <GenerarDocumentos
            proyectoId={id}
            listo={revision.listoParaGenerar}
            yaExiste={documentoProducto.length > 0}
          />
        )}

        {documentoProducto.length > 0 && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <DescargarDocumento
                nombreArchivo={nombreArchivo}
                contenido={documentoProducto}
                etiqueta="Descargar especificación del producto"
              />
              <span className="text-xs text-[var(--texto-tenue)]">
                {documentoProducto.length.toLocaleString("es-CL")} caracteres
                {estado.documentos.generadoEn &&
                  ` · generado el ${new Date(estado.documentos.generadoEn).toLocaleString("es-CL")}`}
              </span>
            </div>

            <details className="vidrio-interior p-3">
              <summary className="cursor-pointer text-sm text-[var(--texto-suave)] transition hover:text-[var(--texto)]">
                Ver el documento
              </summary>
              <pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap text-xs">
                {documentoProducto}
              </pre>
            </details>
          </div>
        )}

        {documentoArquitectura.length > 0 ? (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <DescargarDocumento
                nombreArchivo={nombreArquitectura}
                contenido={documentoArquitectura}
                etiqueta="Descargar especificación de arquitectura"
              />
              <span className="text-xs text-[var(--texto-tenue)]">
                {documentoArquitectura.length.toLocaleString("es-CL")} caracteres
              </span>
            </div>

            <details className="vidrio-interior p-3">
              <summary className="cursor-pointer text-sm text-[var(--texto-suave)] transition hover:text-[var(--texto)]">
                Ver el documento
              </summary>
              <pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap text-xs">
                {documentoArquitectura}
              </pre>
            </details>
          </div>
        ) : (
          <p className="text-sm text-[var(--texto-tenue)]">
            El documento de arquitectura aparece acá en cuanto se generen los documentos.
          </p>
        )}
      </section>
    </>
  );
}

import { notFound } from "next/navigation";
import { obtenerMiRol, obtenerProyecto } from "@/lib/proyectos/consultas";
import { leerEstado } from "@/lib/proyectos/estado";
import { revisarProyecto } from "@/lib/proyectos/revision";
import {
  nombrarEtapas,
  ordenarHallazgos,
} from "@/lib/proyectos/revision-profunda";
import { TituloPantalla } from "../cajas";
import { DescargarDocumento, GenerarDocumentos } from "./documentos";
import { LanzarRevisor } from "./revisor";

/**
 * Las acciones de esta pantalla llaman al modelo, que tarda entre 10 y 25
 * segundos. El limite por defecto de una funcion en el despliegue es mucho
 * menor, asi que sin esto la peticion se corta antes de que el modelo
 * responda y el error no dice por que.
 */
export const maxDuration = 60;

/**
 * La revisión final, en dos columnas.
 *
 * A la izquierda el veredicto, el estado de las seis etapas y los botones;
 * a la derecha lo que hay que leer: los avisos, lo que encontró el revisor y
 * los documentos. Es la misma división que las etapas.
 *
 * Los colores vuelven a la paleta del proyecto. Esta pantalla se dibujaba
 * con ámbar y verde de Tailwind, que son otro producto: en medio de una
 * aplicación de medianoche y ártico, un recuadro verde claro no se lee como
 * «salió bien», se lee como un error de estilos.
 */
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
  const hallazgos = ordenarHallazgos(profunda.hallazgos);
  const hayDocumentos = documentoProducto.length > 0;

  return (
    <>
      <TituloPantalla
        titulo="Revisión final"
        descripcion="Antes de generar los documentos se comprueba que no queden decisiones pendientes ni contradicciones entre etapas."
      >
        {revision.listoParaGenerar && (
          <span className="insignia insignia-logro shrink-0">Listo para generar</span>
        )}
      </TituloPantalla>

      <div className="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[23rem_minmax(0,1fr)]">
        <div className="flex flex-col gap-4 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
          {/* El veredicto, primero: es la pregunta con la que se entra. */}
          {revision.listoParaGenerar ? (
            <p className="caja-logro text-sm">
              No quedan decisiones pendientes. El proyecto está listo para generar
              sus documentos.
            </p>
          ) : (
            <div className="caja-alerta">
              <h2 className="text-sm font-medium">
                Impiden generar ({pendientes.length})
              </h2>
              <ul className="mt-1.5 flex flex-col gap-1.5 text-sm">
                {pendientes.map((hallazgo, i) => (
                  <li key={`${hallazgo.origen}-${i}`} className="flex flex-col">
                    <span className="text-xs opacity-75">{hallazgo.origen}</span>
                    <span>{hallazgo.texto}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <section className="vidrio flex flex-col gap-2 p-4">
            <h2 className="text-sm font-medium">Estado de las etapas</h2>
            <ul className="flex flex-col divide-y divide-[var(--vidrio-borde)]">
              {revision.etapas.map((etapa) => (
                <li key={etapa.numero} className="flex flex-col gap-0.5 py-1.5">
                  <span className="flex items-baseline gap-2 text-sm">
                    <span
                      aria-hidden
                      className={
                        etapa.completa
                          ? "text-[var(--logro)]"
                          : "text-[var(--texto-tenue)]"
                      }
                    >
                      {etapa.completa ? "✓" : "○"}
                    </span>
                    <span className="numero-etapa">
                      {String(etapa.numero).padStart(2, "0")}
                    </span>
                    {etapa.titulo}
                    {etapa.aprobada === false && etapa.completa && (
                      <span className="insignia insignia-alerta ml-auto shrink-0">
                        sin aprobar
                      </span>
                    )}
                  </span>
                  <span className="pl-5 text-xs text-[var(--texto-tenue)]">
                    {etapa.resumen}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {puedeEditar && (
            <section className="flex flex-col gap-2">
              <h2 className="text-sm font-medium">Qué puedes hacer</h2>
              <LanzarRevisor proyectoId={id} yaHubo={profunda.generadoEn !== null} />
              <GenerarDocumentos
                proyectoId={id}
                listo={revision.listoParaGenerar}
                yaExiste={hayDocumentos}
              />
            </section>
          )}

          {hayDocumentos && (
            <section className="flex flex-col gap-2">
              <h2 className="text-sm font-medium">Descargar</h2>
              <DescargarDocumento
                nombreArchivo={nombreArchivo}
                contenido={documentoProducto}
                etiqueta="Especificación del producto"
              />
              {documentoArquitectura.length > 0 && (
                <DescargarDocumento
                  nombreArchivo={nombreArquitectura}
                  contenido={documentoArquitectura}
                  etiqueta="Especificación de arquitectura"
                />
              )}
              {estado.documentos.generadoEn && (
                <p className="text-xs text-[var(--texto-tenue)]">
                  Generados el{" "}
                  {new Date(estado.documentos.generadoEn).toLocaleString("es-CL")}.
                </p>
              )}
            </section>
          )}
        </div>

        <div className="vidrio flex flex-col gap-3 p-3 lg:min-h-0">
          <div className="flex shrink-0 items-baseline justify-between gap-3 px-1">
            <h2 className="text-sm font-medium">Qué hay que mirar</h2>
            <span className="text-xs text-[var(--texto-tenue)]">
              {avisos.length + hallazgos.length} para revisar
            </span>
          </div>

          <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto pr-1">
            {avisos.length > 0 && (
              <section className="flex flex-col gap-2">
                <h3 className="text-sm font-medium">Comprobaciones automáticas</h3>
                <p className="text-xs text-[var(--texto-tenue)]">
                  Salen de comparar nombres y cruzar referencias entre etapas. No
                  impiden generar.
                </p>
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

            {/* Lo que encontró el revisor. Va aparte porque sale de un juicio
                y un juicio se discute, no se cumple. */}
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-medium">Revisión profunda</h3>
              <p className="text-xs text-[var(--texto-tenue)]">
                Las comprobaciones de arriba encuentran lo que se puede medir. Esta
                lee las seis etapas buscando lo otro: las contradicciones de
                sentido. Nada de lo que diga bloquea.
              </p>

              {hallazgos.length > 0 ? (
                <ul className="flex flex-col gap-2">
                  {hallazgos.map((hallazgo, i) => (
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
              ) : profunda.generadoEn ? (
                <p className="caja-logro text-sm">
                  El revisor no encontró contradicciones entre las etapas.
                </p>
              ) : (
                <p className="text-sm text-[var(--texto-tenue)]">
                  Todavía no se ha lanzado.
                </p>
              )}

              {profunda.generadoEn && (
                <p className="text-xs text-[var(--texto-tenue)]">
                  Revisado el {new Date(profunda.generadoEn).toLocaleString("es-CL")}
                  {profunda.modelo && ` por ${profunda.modelo}`}.
                </p>
              )}
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-medium">Documentos finales</h3>
              <p className="text-xs text-[var(--texto-tenue)]">
                Pensados para entregárselos a otra Inteligencia Artificial:
                contienen toda la información necesaria sin depender de esta
                conversación.
              </p>

              {hayDocumentos ? (
                <div className="flex flex-col gap-2">
                  <Documento
                    titulo="Especificación del producto"
                    contenido={documentoProducto}
                  />
                  {documentoArquitectura.length > 0 && (
                    <Documento
                      titulo="Especificación de arquitectura"
                      contenido={documentoArquitectura}
                    />
                  )}
                </div>
              ) : (
                <p className="text-sm text-[var(--texto-tenue)]">
                  Aparecen acá en cuanto se generen.
                </p>
              )}
            </section>
          </div>
        </div>
      </div>
    </>
  );
}

/** Un documento generado, plegado. Abierto ocupa miles de líneas. */
function Documento({ titulo, contenido }: { titulo: string; contenido: string }) {
  return (
    <details className="group vidrio-interior p-3">
      <summary className="flex cursor-pointer list-none items-baseline gap-2 text-sm">
        <span
          aria-hidden
          className="text-[var(--texto-tenue)] transition-transform group-open:rotate-90"
        >
          ▸
        </span>
        <span className="font-medium">{titulo}</span>
        <span className="ml-auto shrink-0 text-xs text-[var(--texto-tenue)]">
          {contenido.length.toLocaleString("es-CL")} caracteres
        </span>
      </summary>
      <pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap text-xs">
        {contenido}
      </pre>
    </details>
  );
}

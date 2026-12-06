import { notFound } from "next/navigation";
import { obtenerMiRol, obtenerProyecto } from "@/lib/proyectos/consultas";
import { leerEstado } from "@/lib/proyectos/estado";
import { revisarProyecto } from "@/lib/proyectos/revision";
import { TituloPantalla } from "../cajas";
import { Fecha } from "../fecha";
import { DescargarDocumento, GenerarDocumentos } from "./documentos";

/**
 * Las llamadas al modelo de esta pantalla pueden tardar.
 *
 * El límite por defecto de una función en el despliegue es de un minuto, y
 * con un caso grande —veinte entidades, sesenta endpoints— una etapa no cabe:
 * la página se cae, no se guarda nada y la llamada se pagó igual. Ya pasó una
 * vez con la arquitectura.
 *
 * Cinco minutos es techo, no objetivo: si una etapa de verdad tarda tanto, el
 * arreglo es partirla, no esperar más. Pero con una entrega grabada en una
 * sola toma, caerse es peor que demorar.
 */
export const maxDuration = 300;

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

  const pendientes = revision.hallazgos.filter((hallazgo) => hallazgo.bloquea);
  const avisos = revision.hallazgos.filter((hallazgo) => !hallazgo.bloquea);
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
                  <Fecha valor={estado.documentos.generadoEn} />.
                </p>
              )}
            </section>
          )}
        </div>

        <div className="vidrio flex flex-col gap-3 p-3 lg:min-h-0">
          <div className="flex shrink-0 items-baseline justify-between gap-3 px-1">
            <h2 className="text-sm font-medium">Qué conviene mirar</h2>
            <span className="text-xs text-[var(--texto-tenue)]">
              {avisos.length} para revisar
            </span>
          </div>

          <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto pr-1">
            {avisos.length > 0 && (
              <section className="flex flex-col gap-2">
                <h3 className="text-sm font-medium">Comprobaciones automáticas</h3>
                <p className="text-xs text-[var(--texto-tenue)]">
                  Salen de comparar nombres y cruzar referencias entre etapas, sin
                  pasar por ningún modelo. No impiden generar.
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

import { CATALOGO } from "@/lib/proyectos/catalogo-arquitectura";
import type { EstadoProyecto } from "@/lib/proyectos/estado";
import type { Modo } from "@/lib/proyectos/modo";
import { leerEtapa4 } from "@/lib/proyectos/etapa4";
import {
  arquitecturaAprobable,
  avisosDeLaArquitectura,
  DIMENSIONES,
  leerEtapa5,
  problemasDeLaArquitectura,
  puntajeDeArquitectura,
} from "@/lib/proyectos/etapa5";
import { AprobarArquitectura, Arquitectura, Recomendar } from "../arquitectura";
import { Bloqueada, ParaRevisar, Problemas, TituloEtapa } from "../cajas";

/**
 * La arquitectura, en dos columnas.
 *
 * A la izquierda qué pasa y qué se puede hacer; a la derecha las cuatro
 * dimensiones con sus recetas y la justificación de cada una, que es lo que
 * hay que leer para decidir si la elección es la correcta.
 */
export function Etapa5({
  proyectoId,
  estado,
  soloLectura,
}: {
  proyectoId: string;
  estado: EstadoProyecto;
  soloLectura: boolean;
  /** Lo recibe por la firma que comparten las etapas; aquí no hay jerga que traducir. */
  modo?: Modo;
}) {
  const etapa4 = leerEtapa4(estado.etapa4);
  const etapa5 = leerEtapa5(estado.etapa5);
  const hayArquitectura = Object.values(etapa5.seleccion).some(Boolean);

  const puntaje = puntajeDeArquitectura(etapa5);
  const problemas = hayArquitectura ? problemasDeLaArquitectura(etapa5, CATALOGO) : [];
  const avisos = hayArquitectura ? avisosDeLaArquitectura(etapa5, CATALOGO) : [];

  return (
    <>
      <TituloEtapa
        numero={5}
        titulo="Arquitectura"
        aprobada={etapa5.aprobado && problemas.length === 0}
      />

      <div className="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[23rem_minmax(0,1fr)]">
        <div className="flex flex-col gap-4 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
          {!etapa4.aprobado && !hayArquitectura && (
            <Bloqueada>
              La arquitectura se recomienda a partir de todo lo definido, así que
              primero hay que aprobar las pantallas.
            </Bloqueada>
          )}

          {hayArquitectura && puntaje.total !== null && (
            <section className="vidrio flex flex-col gap-2 p-4">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-sm font-medium">Ajuste de la recomendación</h3>
                <span className="text-lg tabular-nums">{puntaje.total}/100</span>
              </div>

              <p className="text-xs text-[var(--texto-tenue)]">
                Promedio de {puntaje.medidas} de {DIMENSIONES.length} dimensiones.
                Mide qué tan bien el catálogo cubre a este producto, no si la
                tecnología es buena: un ajuste bajo dice que ninguna receta
                disponible calza del todo y que conviene revisar a mano.
              </p>

              {puntaje.sinMedir.length > 0 && (
                <p className="text-xs text-[var(--texto-suave)]">
                  Sin medir:{" "}
                  {puntaje.sinMedir
                    .map(
                      (clave) =>
                        DIMENSIONES.find((una) => una.clave === clave)?.titulo ?? clave,
                    )
                    .join(", ")}
                  . El equipo eligió algo distinto de lo recomendado, así que ahí
                  el número no habla de lo que hay sobre la mesa.
                </p>
              )}

              <p className="text-xs text-[var(--texto-tenue)]">
                No se mezcla con la compatibilidad entre recetas: que dos no se
                sostengan juntas es un hecho y bloquea; esto es un juicio y no
                bloquea nada.
              </p>
            </section>
          )}

          <Problemas titulo="Problemas de la arquitectura" items={problemas} />
          <ParaRevisar items={avisos} />

          {!soloLectura && (etapa4.aprobado || hayArquitectura) && (
            <div className="flex flex-col gap-3">
              <Recomendar proyectoId={proyectoId} yaExiste={hayArquitectura} />
              {hayArquitectura && !etapa5.aprobado && (
                <AprobarArquitectura
                  proyectoId={proyectoId}
                  puedeAprobar={arquitecturaAprobable(etapa5, CATALOGO)}
                />
              )}
            </div>
          )}
        </div>

        <div className="vidrio flex flex-col gap-3 p-3 lg:min-h-0">
          {hayArquitectura ? (
            <>
              <div className="flex shrink-0 items-baseline justify-between gap-3 px-1">
                <h3 className="text-sm font-medium">Con qué se construye</h3>
                <span className="text-xs text-[var(--texto-tenue)]">
                  4 dimensiones
                </span>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                <Arquitectura
                  proyectoId={proyectoId}
                  etapa5={etapa5}
                  soloLectura={soloLectura}
                />
              </div>
            </>
          ) : (
            <p className="m-auto max-w-xs text-center text-sm text-[var(--texto-tenue)]">
              La arquitectura aparece acá en cuanto se recomiende.
            </p>
          )}
        </div>
      </div>
    </>
  );
}

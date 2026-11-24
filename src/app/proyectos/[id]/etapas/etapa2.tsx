import { etapa1Terminada } from "@/lib/proyectos/cobertura";
import type { EstadoProyecto } from "@/lib/proyectos/estado";
import type { Modo } from "@/lib/proyectos/modo";
import { avisosDelModelo, leerEtapa2, problemasDelModelo } from "@/lib/proyectos/etapa2";
import { Bloqueada, ParaRevisar, Problemas, TituloEtapa } from "../cajas";
import { Diagrama } from "../diagrama";
import { Aprobar, EditorModelo, Proponer } from "../modelo-datos";

/**
 * El modelo de datos, en dos columnas.
 *
 * A la izquierda qué pasa y qué se puede hacer; a la derecha el modelo, que
 * es lo que hay que leer con calma y lo único que crece sin tope.
 *
 * El modelo ya no va plegado. Estaba así porque la página era larga y había
 * que recorrerla entera con la rueda; ahora que su columna scrollea sola, el
 * desplegable solo agregaba un clic entre la persona y lo que vino a ver.
 */
export function Etapa2({
  proyectoId,
  estado,
  soloLectura,
  modo,
}: {
  proyectoId: string;
  estado: EstadoProyecto;
  soloLectura: boolean;
  modo: Modo;
}) {
  const etapa2 = leerEtapa2(estado.etapa2);
  const hayModelo = etapa2.entidades.length > 0;
  const problemas = hayModelo ? problemasDelModelo(etapa2) : [];
  const avisos = hayModelo ? avisosDelModelo(etapa2, estado.etapa1.reglasDeNegocio) : [];
  const etapa1Lista = etapa1Terminada(estado.etapa1, estado.bloqueantes);

  return (
    <>
      <TituloEtapa
        numero={2}
        titulo="Modelo de datos"
        aprobada={etapa2.aprobado && problemas.length === 0}
        etiqueta="Aprobado"
      />

      <div className="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[23rem_minmax(0,1fr)]">
        <div className="flex flex-col gap-4 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
          {etapa2.aprobado && problemas.length > 0 && (
            <p className="text-sm text-[var(--alerta)]">
              Está aprobado, pero volvió a quedar inconsistente.
            </p>
          )}

          {!etapa1Lista && !hayModelo && (
            <Bloqueada>
              El modelo de datos se propone cuando la etapa 1 esté completa y sin
              decisiones bloqueantes pendientes.
            </Bloqueada>
          )}

          {etapa2.explicacion && (
            <p className="vidrio p-4 text-sm text-[var(--texto-suave)]">
              {etapa2.explicacion}
            </p>
          )}

          <Problemas titulo="Inconsistencias que hay que resolver" items={problemas} />
          <ParaRevisar
            items={avisos}
            nota="No impiden aprobar el modelo. Si ya están resueltas, ignóralas."
          />

          {!soloLectura && (
            <div className="flex flex-col gap-3">
              {(etapa1Lista || hayModelo) && (
                <Proponer proyectoId={proyectoId} yaExiste={hayModelo} />
              )}
              {hayModelo && (
                <>
                  <EditorModelo proyectoId={proyectoId} etapa2={etapa2} />
                  {!etapa2.aprobado && (
                    <Aprobar
                      proyectoId={proyectoId}
                      puedeAprobar={problemas.length === 0}
                    />
                  )}
                </>
              )}
            </div>
          )}
        </div>

        <div className="vidrio flex flex-col gap-3 p-3 lg:min-h-0">
          {hayModelo ? (
            <>
              <div className="flex shrink-0 items-baseline justify-between gap-3 px-1">
                <h3 className="text-sm font-medium">Entidades y relaciones</h3>
                <span className="text-xs text-[var(--texto-tenue)]">
                  {etapa2.entidades.length} entidades · {etapa2.relaciones.length} relaciones
                </span>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                <Diagrama etapa2={etapa2} modo={modo} />
              </div>
            </>
          ) : (
            <p className="m-auto max-w-xs text-center text-sm text-[var(--texto-tenue)]">
              El modelo aparece acá en cuanto se genere.
            </p>
          )}
        </div>
      </div>
    </>
  );
}

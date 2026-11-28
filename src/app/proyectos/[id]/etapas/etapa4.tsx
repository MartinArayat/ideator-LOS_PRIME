import type { EstadoProyecto } from "@/lib/proyectos/estado";
import type { Modo } from "@/lib/proyectos/modo";
import { leerEtapa3 } from "@/lib/proyectos/etapa3";
import { avisosDelFrontend, leerEtapa4, problemasDelFrontend } from "@/lib/proyectos/etapa4";
import { contarPorOrigen } from "@/lib/proyectos/origen-pantallas";
import { Bloqueada, ParaRevisar, Problemas, TituloEtapa } from "../cajas";
import { Pantallas } from "../pantallas";
import { AprobarPantallas, GenerarPantallas } from "../pantallas-acciones";

/**
 * Las pantallas, en dos columnas.
 *
 * A la izquierda qué pasa y qué se puede hacer; a la derecha las maquetas,
 * que son lo más visual de toda la aplicación y lo que más gana con el
 * ancho entero.
 */
export function Etapa4({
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
  const etapa3 = leerEtapa3(estado.etapa3);
  const etapa4 = leerEtapa4(estado.etapa4);
  const hayPantallas = etapa4.pantallas.length > 0;
  const roles = estado.etapa1.tiposDeUsuario.map((usuario) => usuario.nombre);

  const origen = contarPorOrigen(etapa4, etapa3);
  const problemas = hayPantallas ? problemasDelFrontend(etapa4, etapa3, roles) : [];
  const avisos = hayPantallas ? avisosDelFrontend(etapa4, etapa3) : [];

  return (
    <>
      <TituloEtapa
        numero={4}
        titulo="Frontend"
        aprobada={etapa4.aprobado && problemas.length === 0}
        etiqueta="Aprobadas"
      />

      <div className="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[23rem_minmax(0,1fr)]">
        <div className="flex flex-col gap-4 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
          {hayPantallas && (
            <section className="vidrio flex flex-col gap-2 p-4">
              <h3 className="text-sm font-medium">De dónde salen</h3>
              <p className="text-xs text-[var(--texto-tenue)]">
                Las pantallas no salen todas del mismo sitio, y la diferencia
                cambia cómo se discute cada una.
              </p>

              <ul className="flex flex-col gap-2 text-sm">
                <li className="flex flex-col gap-0.5">
                  <span className="flex items-baseline gap-2">
                    <span className="insignia shrink-0">de la API</span>
                    <span className="tabular-nums">{origen.derivadas}</span>
                  </span>
                  <span className="text-xs text-[var(--texto-suave)]">
                    Las deriva el código desde la API ya aprobada: a cada
                    entidad con sus operaciones le corresponden un listado, un
                    detalle y un formulario. No interviene ningún modelo. Para
                    cambiarlas, se cambia la API.
                  </span>
                </li>

                <li className="flex flex-col gap-0.5">
                  <span className="flex items-baseline gap-2">
                    <span
                      className="insignia shrink-0"
                      style={{
                        borderColor:
                          "color-mix(in oklab, var(--artico) 45%, transparent)",
                      }}
                    >
                      de la IA
                    </span>
                    <span className="tabular-nums">{origen.propuestas}</span>
                  </span>
                  <span className="text-xs text-[var(--texto-suave)]">
                    Las propone el modelo a partir del recorrido principal: lo
                    que no se deduce de la API. Es la parte opinable, y la que
                    conviene revisar con calma.
                  </span>
                </li>
              </ul>
            </section>
          )}

          {!etapa3.aprobado && !hayPantallas && (
            <Bloqueada>
              Las pantallas se derivan de la API, así que primero hay que aprobarla.
            </Bloqueada>
          )}

          <Problemas titulo="Inconsistencias en la interfaz" items={problemas} />
          <ParaRevisar items={avisos} />

          {!soloLectura && (etapa3.aprobado || hayPantallas) && (
            <div className="flex flex-col gap-3">
              <GenerarPantallas proyectoId={proyectoId} yaExiste={hayPantallas} />
              {hayPantallas && !etapa4.aprobado && (
                <AprobarPantallas
                  proyectoId={proyectoId}
                  puedeAprobar={problemas.length === 0}
                />
              )}
            </div>
          )}
        </div>

        <div className="vidrio flex flex-col gap-3 p-3 lg:min-h-0">
          {hayPantallas ? (
            <>
              <div className="flex shrink-0 items-baseline justify-between gap-3 px-1">
                <h3 className="text-sm font-medium">Pantallas y recorridos</h3>
                <span className="text-xs text-[var(--texto-tenue)]">
                  {etapa4.pantallas.length} pantallas ·{" "}
                  {etapa4.navegacion.length} transiciones
                </span>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                <Pantallas etapa4={etapa4} etapa3={etapa3} modo={modo} />
              </div>
            </>
          ) : (
            <p className="m-auto max-w-xs text-center text-sm text-[var(--texto-tenue)]">
              Las pantallas aparecen acá en cuanto se generen.
            </p>
          )}
        </div>
      </div>
    </>
  );
}

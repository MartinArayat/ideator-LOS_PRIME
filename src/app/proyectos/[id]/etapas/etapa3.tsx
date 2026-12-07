import type { EstadoProyecto } from "@/lib/proyectos/estado";
import type { Modo } from "@/lib/proyectos/modo";
import { leerEtapa2 } from "@/lib/proyectos/etapa2";
import { avisosDeLaApi, leerEtapa3, problemasDeLaApi } from "@/lib/proyectos/etapa3";
import { endpointsSinRol } from "@/lib/proyectos/roles-endpoints";
import { AprobarApi, AsignarPermisos, GenerarApi } from "../api-acciones";
import { Bloqueada, ParaRevisar, Problemas, TituloEtapa } from "../cajas";
import { Endpoints } from "../endpoints";

/**
 * La API, en dos columnas.
 *
 * A la izquierda qué pasa y qué se puede hacer; a la derecha las operaciones,
 * que son la lista más larga de todas las etapas: un producto mediano pasa de
 * las cuarenta.
 */
export function Etapa3({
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
  const etapa3 = leerEtapa3(estado.etapa3);
  const hayApi = etapa3.endpoints.length > 0;
  const roles = estado.etapa1.tiposDeUsuario.map((usuario) => usuario.nombre);

  const problemas = hayApi
    ? problemasDeLaApi(
        etapa3,
        etapa2.entidades.map((entidad) => entidad.nombre),
      )
    : [];
  const avisos = hayApi ? avisosDeLaApi(etapa3, roles) : [];
  const sinPermisos = endpointsSinRol(etapa3.endpoints).length;

  return (
    <>
      <TituloEtapa
        numero={3}
        titulo="Backend y API"
        aprobada={etapa3.aprobado && problemas.length === 0}
      />

      <div className="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[23rem_minmax(0,1fr)]">
        <div className="flex flex-col gap-4 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
          {!etapa2.aprobado && !hayApi && (
            <Bloqueada>
              La API se especifica a partir del modelo de datos, así que primero hay
              que aprobarlo.
            </Bloqueada>
          )}

          <Problemas titulo="Inconsistencias en la API" items={problemas} />
          <ParaRevisar items={avisos} nota="No impiden aprobar la API." />

          {!soloLectura && (etapa2.aprobado || hayApi) && (
            <div className="flex flex-col gap-3">
              <GenerarApi proyectoId={proyectoId} yaExiste={hayApi} />
              {hayApi && (
                <AsignarPermisos proyectoId={proyectoId} sinPermisos={sinPermisos} />
              )}
              {hayApi && !etapa3.aprobado && (
                <AprobarApi
                  proyectoId={proyectoId}
                  puedeAprobar={problemas.length === 0}
                />
              )}
            </div>
          )}
        </div>

        <div className="vidrio flex flex-col gap-3 p-3 lg:min-h-0">
          {hayApi ? (
            <>
              <div className="flex shrink-0 items-baseline justify-between gap-3 px-1">
                <h3 className="text-sm font-medium">Qué se puede hacer</h3>
                <span className="text-xs text-[var(--texto-tenue)]">
                  {etapa3.endpoints.length} operaciones
                </span>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                <Endpoints etapa3={etapa3} modo={modo} roles={roles} />
              </div>
            </>
          ) : (
            <p className="m-auto max-w-xs text-center text-sm text-[var(--texto-tenue)]">
              Las operaciones aparecen acá en cuanto se genere la API.
            </p>
          )}
        </div>
      </div>
    </>
  );
}

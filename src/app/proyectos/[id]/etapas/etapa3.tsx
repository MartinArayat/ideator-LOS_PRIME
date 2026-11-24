import type { EstadoProyecto } from "@/lib/proyectos/estado";
import type { Modo } from "@/lib/proyectos/modo";
import { leerEtapa2 } from "@/lib/proyectos/etapa2";
import { avisosDeLaApi, leerEtapa3, problemasDeLaApi } from "@/lib/proyectos/etapa3";
import { AprobarApi, GenerarApi } from "../api-acciones";
import { Bloqueada, ParaRevisar, Problemas, TituloEtapa } from "../cajas";
import { Desplegable } from "../desplegable";
import { Endpoints } from "../endpoints";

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

  return (
    <>
      <TituloEtapa
        numero={3}
        titulo="Backend y API"
        aprobada={etapa3.aprobado && problemas.length === 0}
      />

      {!etapa2.aprobado && !hayApi && (
        <Bloqueada>
          La API se especifica a partir del modelo de datos, así que primero hay que
          aprobarlo.
        </Bloqueada>
      )}

      {hayApi && (
        <Desplegable
          titulo="Qué se puede hacer"
          cuantos={`${etapa3.endpoints.length} en total`}
          abiertoPorDefecto
        >
          <Endpoints etapa3={etapa3} modo={modo} />
        </Desplegable>
      )}

      <Problemas titulo="Inconsistencias en la API" items={problemas} />
      <ParaRevisar items={avisos} nota="No impiden aprobar la API." />

      {!soloLectura && (etapa2.aprobado || hayApi) && (
        <div className="flex flex-col gap-3">
          <GenerarApi proyectoId={proyectoId} yaExiste={hayApi} />
          {hayApi && !etapa3.aprobado && (
            <AprobarApi proyectoId={proyectoId} puedeAprobar={problemas.length === 0} />
          )}
        </div>
      )}
    </>
  );
}

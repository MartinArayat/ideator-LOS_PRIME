import { etapa1Terminada } from "@/lib/proyectos/cobertura";
import type { EstadoProyecto } from "@/lib/proyectos/estado";
import type { Modo } from "@/lib/proyectos/modo";
import { avisosDelModelo, leerEtapa2, problemasDelModelo } from "@/lib/proyectos/etapa2";
import { Bloqueada, ParaRevisar, Problemas, TituloEtapa } from "../cajas";
import { Desplegable } from "../desplegable";
import { Diagrama } from "../diagrama";
import { Aprobar, EditorModelo, Proponer } from "../modelo-datos";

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

      {etapa2.aprobado && problemas.length > 0 && (
        <p className="text-sm text-[var(--alerta)]">
          Está aprobado, pero volvió a quedar inconsistente.
        </p>
      )}

      {!etapa1Lista && !hayModelo && (
        <Bloqueada>
          El modelo de datos se propone cuando la etapa 1 esté completa y sin decisiones
          bloqueantes pendientes.
        </Bloqueada>
      )}

      {etapa2.explicacion && (
        <p className="text-sm text-[var(--texto-suave)]">{etapa2.explicacion}</p>
      )}

      {hayModelo && (
        <Desplegable
          titulo="Entidades y relaciones"
          cuantos={`${etapa2.entidades.length} entidades · ${etapa2.relaciones.length} relaciones`}
          abiertoPorDefecto
        >
          <Diagrama etapa2={etapa2} modo={modo} />
        </Desplegable>
      )}

      <Problemas titulo="Inconsistencias que hay que resolver" items={problemas} />
      <ParaRevisar
        items={avisos}
        nota="No impiden aprobar el modelo. Si ya están resueltas, ignóralas."
      />

      {!soloLectura && (
        <div className="flex flex-col gap-3">
          {(etapa1Lista || hayModelo) && <Proponer proyectoId={proyectoId} yaExiste={hayModelo} />}
          {hayModelo && (
            <>
              <EditorModelo proyectoId={proyectoId} etapa2={etapa2} />
              {!etapa2.aprobado && (
                <Aprobar proyectoId={proyectoId} puedeAprobar={problemas.length === 0} />
              )}
            </>
          )}
        </div>
      )}
    </>
  );
}

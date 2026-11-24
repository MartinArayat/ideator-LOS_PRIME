import type { EstadoProyecto } from "@/lib/proyectos/estado";
import type { Modo } from "@/lib/proyectos/modo";
import { leerEtapa2 } from "@/lib/proyectos/etapa2";
import { leerEtapa3 } from "@/lib/proyectos/etapa3";
import { leerEtapa5 } from "@/lib/proyectos/etapa5";
import {
  avisosDeLasPruebas,
  hayPlanDePruebas,
  leerEtapa6,
  problemasDeLasPruebas,
} from "@/lib/proyectos/etapa6";
import { Bloqueada, ParaRevisar, Problemas, TituloEtapa } from "../cajas";
import { Desplegable } from "../desplegable";
import { ComoSeCorren, DatosDePrueba, OpcionesDeMarco, PlanDePruebas } from "../pruebas";
import {
  AprobarPruebas,
  EditarComando,
  ElegirMarco,
  ProponerPruebas,
} from "../pruebas-acciones";

export function Etapa6({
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
  const etapa2 = leerEtapa2(estado.etapa2);
  const etapa3 = leerEtapa3(estado.etapa3);
  const etapa5 = leerEtapa5(estado.etapa5);
  const etapa6 = leerEtapa6(estado.etapa6);
  const hayPlan = hayPlanDePruebas(etapa6);

  const problemas = hayPlan ? problemasDeLasPruebas(etapa6, etapa2, etapa3) : [];
  const avisos = hayPlan ? avisosDeLasPruebas(etapa6, etapa2, etapa3) : [];

  return (
    <>
      <TituloEtapa
        numero={6}
        titulo="Pruebas y datos de prueba"
        aprobada={etapa6.aprobado && problemas.length === 0}
      />

      <p className="max-w-2xl text-[var(--texto-suave)]">
        Las cinco etapas anteriores dicen qué construir. Esta dice cómo comprobar
        que lo construido hace lo que dice, y con qué datos mirarlo funcionando
        sin usar datos de ninguna persona real.
      </p>

      {!etapa5.aprobado && !hayPlan && (
        <Bloqueada>
          El plan de pruebas depende del marco, y el marco depende de la
          arquitectura, así que primero hay que aprobarla.
        </Bloqueada>
      )}

      {hayPlan && (
        <>
          <ComoSeCorren etapa6={etapa6} />

          {etapa6.opciones.length > 0 && (
            <Desplegable
              titulo="Marcos que se consideraron"
              cuantos={`${etapa6.opciones.length} opciones`}
            >
              <div className="flex flex-col gap-3">
                <OpcionesDeMarco etapa6={etapa6} />
                {!soloLectura && <ElegirMarco proyectoId={proyectoId} etapa6={etapa6} />}
              </div>
            </Desplegable>
          )}

          <Desplegable
            titulo="Casos de prueba"
            cuantos={`${etapa6.casos.length} casos`}
            abiertoPorDefecto
          >
            <PlanDePruebas etapa6={etapa6} />
          </Desplegable>

          <Desplegable
            titulo="Datos de prueba"
            cuantos={`${etapa6.datos.length} conjuntos`}
          >
            <DatosDePrueba etapa6={etapa6} etapa2={etapa2} />
          </Desplegable>

          {!soloLectura && (
            <Desplegable titulo="Corregir el comando y la ubicación">
              <EditarComando proyectoId={proyectoId} etapa6={etapa6} />
            </Desplegable>
          )}
        </>
      )}

      <Problemas titulo="Problemas del plan de pruebas" items={problemas} />
      <ParaRevisar
        items={avisos}
        nota="Nada de esto impide aprobar, pero conviene decidirlo a propósito."
      />

      {!soloLectura && (etapa5.aprobado || hayPlan) && (
        <div className="flex flex-col gap-3">
          <ProponerPruebas proyectoId={proyectoId} yaExiste={hayPlan} />
          {hayPlan && !etapa6.aprobado && (
            <AprobarPruebas
              proyectoId={proyectoId}
              puedeAprobar={problemas.length === 0}
            />
          )}
        </div>
      )}
    </>
  );
}

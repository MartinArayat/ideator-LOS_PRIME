import type { EstadoProyecto } from "@/lib/proyectos/estado";
import type { Modo } from "@/lib/proyectos/modo";
import { leerEtapa2 } from "@/lib/proyectos/etapa2";
import { leerEtapa3 } from "@/lib/proyectos/etapa3";
import { leerEtapa4 } from "@/lib/proyectos/etapa4";
import { leerEtapa5 } from "@/lib/proyectos/etapa5";
import {
  avisosDeLasPruebas,
  hayPlanDePruebas,
  leerEtapa6,
  problemasDeLasPruebas,
} from "@/lib/proyectos/etapa6";
import { Bloqueada, ParaRevisar, Problemas, TituloEtapa } from "../cajas";
import { Cobertura } from "../cobertura";
import { Desplegable } from "../desplegable";
import { ComoSeCorren, DatosDePrueba, OpcionesDeMarco, PlanDePruebas } from "../pruebas";

import {
  AprobarPruebas,
  EditarComando,
  ElegirMarco,
  ProponerPruebas,
} from "../pruebas-acciones";

/**
 * Las pruebas y los datos, en dos columnas.
 *
 * A la izquierda cómo se corren, qué problemas hay y qué se puede hacer; a
 * la derecha los casos y las tablas de datos, que son dos listas largas.
 */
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
  const avisos = hayPlan ? avisosDeLasPruebas(etapa6, etapa2, etapa3, leerEtapa4(estado.etapa4)) : [];

  return (
    <>
      <TituloEtapa
        numero={6}
        titulo="Pruebas y datos de prueba"
        aprobada={etapa6.aprobado && problemas.length === 0}
      />

      <div className="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[23rem_minmax(0,1fr)]">
        <div className="flex flex-col gap-4 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
          <p className="text-sm text-[var(--texto-suave)]">
            Las cinco etapas anteriores dicen qué construir. Esta dice cómo
            comprobar que lo construido hace lo que dice, y con qué datos mirarlo
            funcionando sin usar datos de ninguna persona real.
          </p>

          {!etapa5.aprobado && !hayPlan && (
            <Bloqueada>
              El plan de pruebas depende del marco, y el marco depende de la
              arquitectura, así que primero hay que aprobarla.
            </Bloqueada>
          )}

          {hayPlan && <ComoSeCorren etapa6={etapa6} />}

          {/* Antes de los problemas: lo primero que se pregunta de un plan
              de pruebas es cuánto cubre, no qué le falta por nombre. */}
          {hayPlan && <Cobertura etapa6={etapa6} etapa2={etapa2} etapa3={etapa3} etapa4={leerEtapa4(estado.etapa4)} />}

          <Problemas titulo="Problemas del plan de pruebas" items={problemas} />
          <ParaRevisar
            items={avisos}
            nota="Nada de esto impide aprobar, pero conviene decidirlo a propósito."
          />

          {hayPlan && etapa6.opciones.length > 0 && (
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

          {hayPlan && !soloLectura && (
            <Desplegable titulo="Corregir el comando y la ubicación">
              <EditarComando proyectoId={proyectoId} etapa6={etapa6} />
            </Desplegable>
          )}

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
        </div>

        <div className="vidrio flex flex-col gap-3 p-3 lg:min-h-0">
          {hayPlan ? (
            <>
              <div className="flex shrink-0 items-baseline justify-between gap-3 px-1">
                <h3 className="text-sm font-medium">Qué se prueba y con qué datos</h3>
                <span className="text-xs text-[var(--texto-tenue)]">
                  {etapa6.casos.length} casos · {etapa6.datos.length} conjuntos
                </span>
              </div>

              <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto pr-1">
                <PlanDePruebas etapa6={etapa6} />

                {etapa6.datos.length > 0 && (
                  <section className="flex flex-col gap-2">
                    <h4 className="text-sm font-medium">Datos de prueba</h4>
                    <p className="text-xs text-[var(--texto-tenue)]">
                      Inventados, para levantar la aplicación y recorrerla. No
                      corresponden a ninguna persona real.
                    </p>
                    <DatosDePrueba etapa6={etapa6} etapa2={etapa2} />
                  </section>
                )}
              </div>
            </>
          ) : (
            <p className="m-auto max-w-xs text-center text-sm text-[var(--texto-tenue)]">
              Los casos y los datos aparecen acá en cuanto se propongan.
            </p>
          )}
        </div>
      </div>
    </>
  );
}

import { bloqueantesPendientes, type EstadoProyecto } from "@/lib/proyectos/estado";
import { AvanceEtapa1 } from "../avance";
import { Bloqueantes } from "../bloqueantes";
import { Conversacion } from "../conversacion";
import { TituloEtapa } from "../cajas";

/**
 * La etapa 1, en dos columnas.
 *
 * Es la única etapa que es una conversación, y conversar mirando el avance
 * es distinto de conversar a ciegas: se ve qué falta mientras se responde.
 * Apilados, el avance quedaba arriba y desaparecía apenas el chat crecía,
 * justo cuando más sirve saber cuánto queda.
 *
 * En pantallas angostas vuelven a apilarse, con el avance primero: ahí no
 * caben dos columnas y leer el estado antes de empezar a escribir es el
 * orden que tiene sentido.
 */
export function Etapa1({
  proyectoId,
  estado,
  soloLectura,
  terminada,
}: {
  proyectoId: string;
  estado: EstadoProyecto;
  soloLectura: boolean;
  terminada: boolean;
}) {
  return (
    <>
      <TituloEtapa
        numero={1}
        titulo="Definición del producto"
        aprobada={terminada}
        etiqueta="Completa"
      />

      {/* En dos columnas pide el alto que sobre, sin calcularlo: el marco ya
          descontó la barra y el pie. Apilado, cada bloque ocupa lo suyo. */}
      <div className="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[23rem_minmax(0,1fr)]">
        <div className="flex flex-col gap-4 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
          <Bloqueantes
            proyectoId={proyectoId}
            pendientes={bloqueantesPendientes(estado)}
            soloLectura={soloLectura}
          />

          <AvanceEtapa1
            proyectoId={proyectoId}
            estado={estado}
            soloLectura={soloLectura}
          />
        </div>

        <div className="vidrio flex flex-col p-3 lg:min-h-0">
          <Conversacion
            proyectoId={proyectoId}
            mensajes={estado.conversacion}
            soloLectura={soloLectura}
          />
        </div>
      </div>
    </>
  );
}

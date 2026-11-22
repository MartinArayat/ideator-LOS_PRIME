import { bloqueantesPendientes, type EstadoProyecto } from "@/lib/proyectos/estado";
import { AvanceEtapa1 } from "../avance";
import { Bloqueantes } from "../bloqueantes";
import { Conversacion } from "../conversacion";
import { TituloEtapa } from "../cajas";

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

      <Bloqueantes
        proyectoId={proyectoId}
        pendientes={bloqueantesPendientes(estado)}
        soloLectura={soloLectura}
      />

      <AvanceEtapa1 proyectoId={proyectoId} etapa1={estado.etapa1} soloLectura={soloLectura} />

      <Conversacion
        proyectoId={proyectoId}
        mensajes={estado.conversacion}
        soloLectura={soloLectura}
      />
    </>
  );
}

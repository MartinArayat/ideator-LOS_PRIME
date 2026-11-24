import { CATALOGO } from "@/lib/proyectos/catalogo-arquitectura";
import type { EstadoProyecto } from "@/lib/proyectos/estado";
import type { Modo } from "@/lib/proyectos/modo";
import { leerEtapa4 } from "@/lib/proyectos/etapa4";
import {
  arquitecturaAprobable,
  avisosDeLaArquitectura,
  leerEtapa5,
  problemasDeLaArquitectura,
} from "@/lib/proyectos/etapa5";
import { AprobarArquitectura, Arquitectura, Recomendar } from "../arquitectura";
import { Bloqueada, ParaRevisar, Problemas, TituloEtapa } from "../cajas";
import { Desplegable } from "../desplegable";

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

  const problemas = hayArquitectura ? problemasDeLaArquitectura(etapa5, CATALOGO) : [];
  const avisos = hayArquitectura ? avisosDeLaArquitectura(etapa5, CATALOGO) : [];

  return (
    <>
      <TituloEtapa
        numero={5}
        titulo="Arquitectura"
        aprobada={etapa5.aprobado && problemas.length === 0}
      />

      {!etapa4.aprobado && !hayArquitectura && (
        <Bloqueada>
          La arquitectura se recomienda a partir de todo lo definido, así que primero hay
          que aprobar las pantallas.
        </Bloqueada>
      )}

      {hayArquitectura && (
        <Desplegable titulo="Recetas por dimensión" cuantos="4 dimensiones" abiertoPorDefecto>
          <Arquitectura proyectoId={proyectoId} etapa5={etapa5} soloLectura={soloLectura} />
        </Desplegable>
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
    </>
  );
}

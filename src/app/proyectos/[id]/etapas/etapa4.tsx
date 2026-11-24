import type { EstadoProyecto } from "@/lib/proyectos/estado";
import type { Modo } from "@/lib/proyectos/modo";
import { leerEtapa3 } from "@/lib/proyectos/etapa3";
import { avisosDelFrontend, leerEtapa4, problemasDelFrontend } from "@/lib/proyectos/etapa4";
import { Bloqueada, ParaRevisar, Problemas, TituloEtapa } from "../cajas";
import { Desplegable } from "../desplegable";
import { Pantallas } from "../pantallas";
import { AprobarPantallas, GenerarPantallas } from "../pantallas-acciones";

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

      {!etapa3.aprobado && !hayPantallas && (
        <Bloqueada>
          Las pantallas se derivan de la API, así que primero hay que aprobarla.
        </Bloqueada>
      )}

      {hayPantallas && (
        <Desplegable
          titulo="Pantallas y navegación"
          cuantos={`${etapa4.pantallas.length} pantallas`}
          abiertoPorDefecto
        >
          <Pantallas etapa4={etapa4} modo={modo} />
        </Desplegable>
      )}

      <Problemas titulo="Inconsistencias en la interfaz" items={problemas} />
      <ParaRevisar items={avisos} />

      {!soloLectura && (etapa3.aprobado || hayPantallas) && (
        <div className="flex flex-col gap-3">
          <GenerarPantallas proyectoId={proyectoId} yaExiste={hayPantallas} />
          {hayPantallas && !etapa4.aprobado && (
            <AprobarPantallas proyectoId={proyectoId} puedeAprobar={problemas.length === 0} />
          )}
        </div>
      )}
    </>
  );
}

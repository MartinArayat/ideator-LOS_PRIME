import { notFound } from "next/navigation";
import { obtenerMiRol, obtenerProyecto } from "@/lib/proyectos/consultas";
import { etapa1Terminada } from "@/lib/proyectos/cobertura";
import { leerEstado } from "@/lib/proyectos/estado";
import { leerModo } from "@/lib/proyectos/modo";
import { Etapa1 } from "../../etapas/etapa1";
import { Etapa2 } from "../../etapas/etapa2";
import { Etapa3 } from "../../etapas/etapa3";
import { Etapa4 } from "../../etapas/etapa4";
import { Etapa5 } from "../../etapas/etapa5";
import { Etapa6 } from "../../etapas/etapa6";

/**
 * Las llamadas al modelo de esta pantalla pueden tardar.
 *
 * El límite por defecto de una función en el despliegue es de un minuto, y
 * con un caso grande —veinte entidades, sesenta endpoints— una etapa no cabe:
 * la página se cae, no se guarda nada y la llamada se pagó igual. Ya pasó una
 * vez con la arquitectura.
 *
 * Cinco minutos es techo, no objetivo: si una etapa de verdad tarda tanto, el
 * arreglo es partirla, no esperar más. Pero con una entrega grabada en una
 * sola toma, caerse es peor que demorar.
 */
export const maxDuration = 300;

export default async function EtapaPage({
  params,
}: PageProps<"/proyectos/[id]/etapa/[numero]">) {
  const { id, numero } = await params;
  const n = Number(numero);

  if (!Number.isInteger(n) || n < 1 || n > 6) notFound();

  const proyecto = await obtenerProyecto(id);
  if (!proyecto) notFound();

  const [rol, modo] = await Promise.all([obtenerMiRol(id), leerModo()]);
  const estado = leerEstado(proyecto.estado);
  const soloLectura = rol === "lector";

  if (n === 1) {
    return (
      <Etapa1
        proyectoId={id}
        estado={estado}
        soloLectura={soloLectura}
        terminada={etapa1Terminada(estado.etapa1, estado.bloqueantes)}
      />
    );
  }

  const porNumero = { 2: Etapa2, 3: Etapa3, 4: Etapa4, 5: Etapa5, 6: Etapa6 } as const;
  const Contenido = porNumero[n as 2 | 3 | 4 | 5 | 6];

  return <Contenido proyectoId={id} estado={estado} soloLectura={soloLectura} modo={modo} />;
}

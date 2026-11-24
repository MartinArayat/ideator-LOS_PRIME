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
 * Una etapa por pantalla.
 *
 * Todas comparten el marco y el menú del layout, así que acá solo vive el
 * contenido de la etapa que se está mirando.
 */
/**
 * Las acciones de esta pantalla llaman al modelo, que tarda entre 10 y 25
 * segundos. El limite por defecto de una funcion en el despliegue es mucho
 * menor, asi que sin esto la peticion se corta antes de que el modelo
 * responda y el error no dice por que.
 */
export const maxDuration = 60;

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

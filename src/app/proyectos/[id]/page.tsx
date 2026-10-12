import Link from "next/link";
import { notFound } from "next/navigation";
import {
  listarHistorial,
  listarMiembros,
  obtenerMiRol,
  obtenerProyecto,
} from "@/lib/proyectos/consultas";
import { bloqueantesPendientes, leerEstado } from "@/lib/proyectos/estado";
import { describirCambio } from "@/lib/proyectos/historial";
import { Invitar } from "./invitar";
import { Conversacion } from "./conversacion";
import { AvanceEtapa1 } from "./avance";
import { EliminarProyecto } from "./eliminar";

export default async function ProyectoPage({ params }: PageProps<"/proyectos/[id]">) {
  const { id } = await params;

  // Si el proyecto no existe o no tengo acceso, RLS devuelve null y se
  // responde 404: no se revela que el proyecto existe.
  const proyecto = await obtenerProyecto(id);
  if (!proyecto) notFound();

  const [rol, miembros, historial] = await Promise.all([
    obtenerMiRol(id),
    listarMiembros(id),
    listarHistorial(id),
  ]);

  const estado = leerEstado(proyecto.estado);
  const pendientes = bloqueantesPendientes(estado);
  const soloLectura = rol === "lector";

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-6 py-12">
      <header className="flex flex-col gap-1">
        <Link href="/proyectos" className="text-sm text-zinc-500 hover:underline">
          ← Proyectos
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">{proyecto.nombre}</h1>
        {proyecto.descripcion && (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{proyecto.descripcion}</p>
        )}
        <p className="text-xs text-zinc-500">Tu rol: {rol ?? "sin acceso"}</p>
      </header>

      {pendientes.length > 0 && (
        <section className="rounded-lg border border-amber-400 bg-amber-50 p-4 dark:bg-amber-950/30">
          <h2 className="font-medium text-amber-900 dark:text-amber-200">
            Decisiones bloqueantes ({pendientes.length})
          </h2>
          <p className="mb-2 text-sm text-amber-800 dark:text-amber-300">
            No se puede avanzar a la etapa siguiente hasta resolverlas.
          </p>
          <ul className="flex flex-col gap-2">
            {pendientes.map((pregunta) => (
              <li key={pregunta.id} className="text-sm">
                <span className="font-medium">{pregunta.pregunta}</span>
                <span className="block text-amber-700 dark:text-amber-400">
                  {pregunta.porQueBloquea}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="font-medium">Etapa 1 · Definición del producto</h2>
        <AvanceEtapa1
          proyectoId={id}
          etapa1={estado.etapa1}
          soloLectura={soloLectura}
        />
        <Conversacion
          proyectoId={id}
          mensajes={estado.conversacion}
          soloLectura={soloLectura}
        />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-medium">Participantes</h2>
        <ul className="flex flex-col gap-1 text-sm">
          {miembros.map((miembro) => (
            <li key={miembro.usuario_id} className="flex justify-between gap-3">
              <span>{miembro.perfiles?.email ?? miembro.usuario_id}</span>
              <span className="text-zinc-500">{miembro.rol}</span>
            </li>
          ))}
        </ul>
        {rol === "propietario" && <Invitar proyectoId={id} />}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-medium">Historial</h2>
        <ul className="flex flex-col gap-1 text-sm text-zinc-600 dark:text-zinc-400">
          {historial.map((entrada) => (
            <li key={entrada.id}>
              <span className="text-zinc-900 dark:text-zinc-100">
                {entrada.perfiles?.email ?? "alguien"}
              </span>{" "}
              {describirCambio(entrada.accion, entrada.detalle)} ·{" "}
              {new Date(entrada.creado_en).toLocaleString("es-CL")}
            </li>
          ))}
        </ul>
      </section>

      {rol === "propietario" && (
        <section className="flex flex-col gap-2 border-t border-zinc-200 pt-6 dark:border-zinc-800">
          <h2 className="font-medium">Eliminar proyecto</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Se borrarán la definición, los participantes y el historial. No se puede deshacer.
          </p>
          <EliminarProyecto proyectoId={id} nombre={proyecto.nombre} />
        </section>
      )}
    </main>
  );
}

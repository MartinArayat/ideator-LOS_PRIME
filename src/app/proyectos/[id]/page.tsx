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
import { Bloqueantes } from "./bloqueantes";
import { Diagrama } from "./diagrama";
import { Aprobar, EditorModelo, Proponer } from "./modelo-datos";
import { avisosDelModelo, leerEtapa2, problemasDelModelo } from "@/lib/proyectos/etapa2";
import { avisosDeLaApi, leerEtapa3, problemasDeLaApi } from "@/lib/proyectos/etapa3";
import {
  arquitecturaAprobable,
  avisosDeLaArquitectura,
  leerEtapa5,
  problemasDeLaArquitectura,
} from "@/lib/proyectos/etapa5";
import { CATALOGO } from "@/lib/proyectos/catalogo-arquitectura";
import { Arquitectura, AprobarArquitectura, Recomendar } from "./arquitectura";
import { Endpoints } from "./endpoints";
import { AprobarApi, GenerarApi } from "./api-acciones";
import { leerEtapa4, problemasDelFrontend } from "@/lib/proyectos/etapa4";
import { Pantallas } from "./pantallas";
import { AprobarPantallas, GenerarPantallas } from "./pantallas-acciones";
import { etapa1Terminada } from "@/lib/proyectos/cobertura";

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

  const etapa2 = leerEtapa2(estado.etapa2);
  const hayModelo = etapa2.entidades.length > 0;
  const problemas = hayModelo ? problemasDelModelo(etapa2) : [];
  const avisos = hayModelo ? avisosDelModelo(etapa2, estado.etapa1.reglasDeNegocio) : [];
  const etapa1Lista = etapa1Terminada(estado.etapa1, estado.bloqueantes);

  const etapa3 = leerEtapa3(estado.etapa3);
  const hayApi = etapa3.endpoints.length > 0;
  const avisosApi = hayApi ? avisosDeLaApi(etapa3) : [];
  const etapa5 = leerEtapa5(estado.etapa5);
  const hayArquitectura = Object.values(etapa5.seleccion).some(Boolean);
  const problemasArquitectura = hayArquitectura
    ? problemasDeLaArquitectura(etapa5, CATALOGO)
    : [];
  const avisosArquitectura = hayArquitectura ? avisosDeLaArquitectura(etapa5, CATALOGO) : [];
  const problemasApi = hayApi
    ? problemasDeLaApi(etapa3, etapa2.entidades.map((entidad) => entidad.nombre))
    : [];

  const etapa4 = leerEtapa4(estado.etapa4);
  const hayPantallas = etapa4.pantallas.length > 0;
  const problemasFrontend = hayPantallas
    ? problemasDelFrontend(
        etapa4,
        etapa3,
        estado.etapa1.tiposDeUsuario.map((usuario) => usuario.nombre),
      )
    : [];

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

      <Bloqueantes proyectoId={id} pendientes={pendientes} soloLectura={soloLectura} />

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
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-medium">Etapa 2 · Modelo de datos</h2>
          {etapa2.aprobado &&
            (problemas.length === 0 ? (
              <span className="text-xs text-green-600">Aprobado</span>
            ) : (
              <span className="text-xs text-amber-600">
                Aprobado, pero volvió a quedar inconsistente
              </span>
            ))}
        </div>

        {!etapa1Lista && !hayModelo && (
          <p className="text-sm text-zinc-500">
            El modelo de datos se propone cuando la etapa 1 esté completa y sin
            decisiones bloqueantes pendientes.
          </p>
        )}

        {etapa2.explicacion && (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{etapa2.explicacion}</p>
        )}

        <Diagrama etapa2={etapa2} />

        {problemas.length > 0 && (
          <div className="rounded-lg border border-amber-400 bg-amber-50 p-3 dark:bg-amber-950/30">
            <h3 className="text-sm font-medium text-amber-900 dark:text-amber-200">
              Inconsistencias que hay que resolver ({problemas.length})
            </h3>
            <ul className="mt-1 flex list-disc flex-col gap-0.5 pl-5 text-sm text-amber-800 dark:text-amber-300">
              {problemas.map((problema) => (
                <li key={problema}>{problema}</li>
              ))}
            </ul>
          </div>
        )}

        {avisos.length > 0 && (
          <div className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
            <h3 className="text-sm font-medium">Para revisar ({avisos.length})</h3>
            <p className="mt-0.5 text-xs text-zinc-500">
              No impiden aprobar el modelo. Si ya están resueltas, ignóralas.
            </p>
            <ul className="mt-1 flex list-disc flex-col gap-0.5 pl-5 text-sm text-zinc-600 dark:text-zinc-400">
              {avisos.map((aviso) => (
                <li key={aviso}>{aviso}</li>
              ))}
            </ul>
          </div>
        )}

        {!soloLectura && (
          <div className="flex flex-col gap-3">
            {(etapa1Lista || hayModelo) && (
              <Proponer proyectoId={id} yaExiste={hayModelo} />
            )}
            {hayModelo && (
              <>
                <EditorModelo proyectoId={id} etapa2={etapa2} />
                {!etapa2.aprobado && (
                  <Aprobar proyectoId={id} puedeAprobar={problemas.length === 0} />
                )}
              </>
            )}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-medium">Etapa 3 · Backend y API</h2>
          {etapa3.aprobado && problemasApi.length === 0 && (
            <span className="text-xs text-green-600">Aprobada</span>
          )}
        </div>

        {!etapa2.aprobado && !hayApi && (
          <p className="text-sm text-zinc-500">
            La API se especifica a partir del modelo de datos, así que primero hay
            que aprobarlo.
          </p>
        )}

        <Endpoints etapa3={etapa3} />

        {problemasApi.length > 0 && (
          <div className="rounded-lg border border-amber-400 bg-amber-50 p-3 dark:bg-amber-950/30">
            <h3 className="text-sm font-medium text-amber-900 dark:text-amber-200">
              Inconsistencias en la API ({problemasApi.length})
            </h3>
            <ul className="mt-1 flex list-disc flex-col gap-0.5 pl-5 text-sm text-amber-800 dark:text-amber-300">
              {problemasApi.map((problema) => (
                <li key={problema}>{problema}</li>
              ))}
            </ul>
          </div>
        )}

        {avisosApi.length > 0 && (
          <div className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
            <h3 className="text-sm font-medium">Para revisar ({avisosApi.length})</h3>
            <p className="mt-0.5 text-xs text-zinc-500">
              No impiden aprobar la API.
            </p>
            <ul className="mt-1 flex list-disc flex-col gap-0.5 pl-5 text-sm text-zinc-600 dark:text-zinc-400">
              {avisosApi.map((aviso) => (
                <li key={aviso}>{aviso}</li>
              ))}
            </ul>
          </div>
        )}

        {!soloLectura && (etapa2.aprobado || hayApi) && (
          <div className="flex flex-col gap-3">
            <GenerarApi proyectoId={id} yaExiste={hayApi} />
            {hayApi && !etapa3.aprobado && (
              <AprobarApi proyectoId={id} puedeAprobar={problemasApi.length === 0} />
            )}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-medium">Etapa 4 · Frontend</h2>
          {etapa4.aprobado && problemasFrontend.length === 0 && (
            <span className="text-xs text-green-600">Aprobadas</span>
          )}
        </div>

        {!etapa3.aprobado && !hayPantallas && (
          <p className="text-sm text-zinc-500">
            Las pantallas se derivan de la API, así que primero hay que aprobarla.
          </p>
        )}

        <Pantallas etapa4={etapa4} />

        {problemasFrontend.length > 0 && (
          <div className="rounded-lg border border-amber-400 bg-amber-50 p-3 dark:bg-amber-950/30">
            <h3 className="text-sm font-medium text-amber-900 dark:text-amber-200">
              Inconsistencias en la interfaz ({problemasFrontend.length})
            </h3>
            <ul className="mt-1 flex list-disc flex-col gap-0.5 pl-5 text-sm text-amber-800 dark:text-amber-300">
              {problemasFrontend.map((problema) => (
                <li key={problema}>{problema}</li>
              ))}
            </ul>
          </div>
        )}

        {!soloLectura && (etapa3.aprobado || hayPantallas) && (
          <div className="flex flex-col gap-3">
            <GenerarPantallas proyectoId={id} yaExiste={hayPantallas} />
            {hayPantallas && !etapa4.aprobado && (
              <AprobarPantallas proyectoId={id} puedeAprobar={problemasFrontend.length === 0} />
            )}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-medium">Etapa 5 · Arquitectura</h2>
          {etapa5.aprobado && problemasArquitectura.length === 0 && (
            <span className="text-xs text-green-600">Aprobada</span>
          )}
        </div>

        {!etapa4.aprobado && !hayArquitectura && (
          <p className="text-sm text-zinc-500">
            La arquitectura se recomienda a partir de todo lo definido, así que primero
            hay que aprobar las pantallas.
          </p>
        )}

        {hayArquitectura && (
          <Arquitectura proyectoId={id} etapa5={etapa5} soloLectura={soloLectura} />
        )}

        {problemasArquitectura.length > 0 && (
          <div className="rounded-lg border border-amber-400 bg-amber-50 p-3 dark:bg-amber-950/30">
            <h3 className="text-sm font-medium text-amber-900 dark:text-amber-200">
              Problemas de la arquitectura ({problemasArquitectura.length})
            </h3>
            <ul className="mt-1 flex list-disc flex-col gap-0.5 pl-5 text-sm text-amber-800 dark:text-amber-300">
              {problemasArquitectura.map((problema) => (
                <li key={problema}>{problema}</li>
              ))}
            </ul>
          </div>
        )}

        {avisosArquitectura.length > 0 && (
          <div className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
            <h3 className="text-sm font-medium">Para revisar ({avisosArquitectura.length})</h3>
            <ul className="mt-1 flex list-disc flex-col gap-0.5 pl-5 text-sm text-zinc-600 dark:text-zinc-400">
              {avisosArquitectura.map((aviso) => (
                <li key={aviso}>{aviso}</li>
              ))}
            </ul>
          </div>
        )}

        {!soloLectura && (etapa4.aprobado || hayArquitectura) && (
          <div className="flex flex-col gap-3">
            <Recomendar proyectoId={id} yaExiste={hayArquitectura} />
            {hayArquitectura && !etapa5.aprobado && (
              <AprobarArquitectura
                proyectoId={id}
                puedeAprobar={arquitecturaAprobable(etapa5, CATALOGO)}
              />
            )}
          </div>
        )}
      </section>

      <section className="flex items-center justify-between gap-4 rounded-lg border border-zinc-300 bg-zinc-50 p-4 dark:border-zinc-700 dark:bg-zinc-900/50">
        <div>
          <h2 className="font-medium">Revisión final</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Comprueba que no queden pendientes ni contradicciones, y genera los documentos.
          </p>
        </div>
        <Link
          href={`/proyectos/${id}/revision`}
          className="shrink-0 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900"
        >
          Revisar
        </Link>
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

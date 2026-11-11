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
import { Desplegable } from "./desplegable";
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
import { avisosDelFrontend, leerEtapa4, problemasDelFrontend } from "@/lib/proyectos/etapa4";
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
  const avisosApi = hayApi
    ? avisosDeLaApi(
        etapa3,
        estado.etapa1.tiposDeUsuario.map((usuario) => usuario.nombre),
      )
    : [];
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
  const avisosFrontend = hayPantallas ? avisosDelFrontend(etapa4, etapa3) : [];
  const problemasFrontend = hayPantallas
    ? problemasDelFrontend(
        etapa4,
        etapa3,
        estado.etapa1.tiposDeUsuario.map((usuario) => usuario.nombre),
      )
    : [];

  const etapas = [
    { titulo: "Definición", lista: etapa1Lista },
    { titulo: "Modelo de datos", lista: etapa2.aprobado },
    { titulo: "Backend y API", lista: etapa3.aprobado },
    { titulo: "Frontend", lista: etapa4.aprobado },
    { titulo: "Arquitectura", lista: etapa5.aprobado },
  ];

  return (
    <>
      <div className="vidrio-barra sticky top-0 z-20">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-6 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/proyectos"
              aria-label="Volver a proyectos"
              className="shrink-0 text-xs tracking-[0.25em] uppercase text-[var(--texto-tenue)] transition hover:text-[var(--texto)]"
            >
              Ideator
            </Link>
            <span aria-hidden className="text-[var(--texto-tenue)]">/</span>
            <span className="truncate text-sm font-medium">{proyecto.nombre}</span>
          </div>
          <span className="insignia shrink-0">{rol ?? "sin acceso"}</span>
        </div>
      </div>

      <div className="mx-auto w-full max-w-5xl flex-1 px-6 py-10 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10">
        {/* Menú al costado: la pantalla es larga y la barra de arriba, al ser
            translúcida, tapaba el contenido cuando llevaba también las etapas. */}
        <nav aria-label="Etapas" className="mb-6 lg:sticky lg:top-24 lg:mb-0 lg:self-start">
          <ul className="flex gap-1.5 overflow-x-auto pb-2 lg:flex-col lg:gap-1 lg:overflow-visible lg:pb-0">
            {etapas.map((etapa, i) => (
              <li key={etapa.titulo} className="shrink-0 lg:shrink">
                <a
                  href={`#etapa-${i + 1}`}
                  className="flex items-center gap-2 rounded-[var(--radio-pastilla)] border border-[var(--vidrio-borde)] px-3 py-2 text-sm text-[var(--texto-suave)] transition hover:border-[color-mix(in_oklab,var(--alabastro)_45%,transparent)] hover:text-[var(--texto)] lg:rounded-[var(--radio-chico)] lg:border-transparent lg:hover:bg-[color-mix(in_oklab,var(--pizarra)_26%,transparent)]"
                >
                  <span className="numero-etapa">{String(i + 1).padStart(2, "0")}</span>
                  <span className="truncate">{etapa.titulo}</span>
                  {etapa.lista && (
                    <span aria-hidden className="ml-auto text-[var(--logro)]">
                      ✓
                    </span>
                  )}
                </a>
              </li>
            ))}
            <li className="shrink-0 lg:shrink lg:pt-2">
              <a
                href="#revision"
                className="flex items-center gap-2 rounded-[var(--radio-pastilla)] border border-[var(--vidrio-borde)] px-3 py-2 text-sm text-[var(--texto-suave)] transition hover:border-[color-mix(in_oklab,var(--alabastro)_45%,transparent)] hover:text-[var(--texto)] lg:rounded-[var(--radio-chico)] lg:border-t lg:border-r-0 lg:border-b-0 lg:border-l-0 lg:hover:bg-[color-mix(in_oklab,var(--pizarra)_26%,transparent)]"
              >
                Revisión final
              </a>
            </li>
          </ul>
        </nav>

        <main className="flex min-w-0 flex-col gap-8">
        {proyecto.descripcion && (
          <p className="max-w-xl text-[var(--texto-suave)]">{proyecto.descripcion}</p>
        )}

      <Bloqueantes proyectoId={id} pendientes={pendientes} soloLectura={soloLectura} />

      <section id="etapa-1" className="vidrio flex scroll-mt-24 flex-col gap-4 p-6">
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

      <section id="etapa-2" className="vidrio flex scroll-mt-24 flex-col gap-4 p-6">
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
          <p className="text-sm text-[var(--texto-tenue)]">
            El modelo de datos se propone cuando la etapa 1 esté completa y sin
            decisiones bloqueantes pendientes.
          </p>
        )}

        {etapa2.explicacion && (
          <p className="text-sm text-[var(--texto-suave)]">{etapa2.explicacion}</p>
        )}

        {hayModelo && (
          <Desplegable
            titulo="Entidades y relaciones"
            cuantos={`${etapa2.entidades.length} entidades · ${etapa2.relaciones.length} relaciones`}
          >
            <Diagrama etapa2={etapa2} />
          </Desplegable>
        )}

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
          <div className="vidrio-interior p-3">
            <h3 className="text-sm font-medium">Para revisar ({avisos.length})</h3>
            <p className="mt-0.5 text-xs text-[var(--texto-tenue)]">
              No impiden aprobar el modelo. Si ya están resueltas, ignóralas.
            </p>
            <ul className="mt-1 flex list-disc flex-col gap-0.5 pl-5 text-sm text-[var(--texto-suave)]">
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

      <section id="etapa-3" className="vidrio flex scroll-mt-24 flex-col gap-4 p-6">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-medium">Etapa 3 · Backend y API</h2>
          {etapa3.aprobado && problemasApi.length === 0 && (
            <span className="text-xs text-green-600">Aprobada</span>
          )}
        </div>

        {!etapa2.aprobado && !hayApi && (
          <p className="text-sm text-[var(--texto-tenue)]">
            La API se especifica a partir del modelo de datos, así que primero hay
            que aprobarlo.
          </p>
        )}

        {hayApi && (
          <Desplegable titulo="Endpoints" cuantos={`${etapa3.endpoints.length} en total`}>
            <Endpoints etapa3={etapa3} />
          </Desplegable>
        )}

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
          <div className="vidrio-interior p-3">
            <h3 className="text-sm font-medium">Para revisar ({avisosApi.length})</h3>
            <p className="mt-0.5 text-xs text-[var(--texto-tenue)]">
              No impiden aprobar la API.
            </p>
            <ul className="mt-1 flex list-disc flex-col gap-0.5 pl-5 text-sm text-[var(--texto-suave)]">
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

      <section id="etapa-4" className="vidrio flex scroll-mt-24 flex-col gap-4 p-6">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-medium">Etapa 4 · Frontend</h2>
          {etapa4.aprobado && problemasFrontend.length === 0 && (
            <span className="text-xs text-green-600">Aprobadas</span>
          )}
        </div>

        {!etapa3.aprobado && !hayPantallas && (
          <p className="text-sm text-[var(--texto-tenue)]">
            Las pantallas se derivan de la API, así que primero hay que aprobarla.
          </p>
        )}

        {hayPantallas && (
          <Desplegable
            titulo="Pantallas y navegación"
            cuantos={`${etapa4.pantallas.length} pantallas`}
          >
            <Pantallas etapa4={etapa4} />
          </Desplegable>
        )}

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

        {avisosFrontend.length > 0 && (
          <div className="caja-aviso">
            <h3 className="text-sm font-medium text-[var(--texto)]">
              Para revisar ({avisosFrontend.length})
            </h3>
            <ul className="mt-1 flex list-disc flex-col gap-0.5 pl-5 text-sm">
              {avisosFrontend.map((aviso) => (
                <li key={aviso}>{aviso}</li>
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

      <section id="etapa-5" className="vidrio flex scroll-mt-24 flex-col gap-4 p-6">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-medium">Etapa 5 · Arquitectura</h2>
          {etapa5.aprobado && problemasArquitectura.length === 0 && (
            <span className="text-xs text-green-600">Aprobada</span>
          )}
        </div>

        {!etapa4.aprobado && !hayArquitectura && (
          <p className="text-sm text-[var(--texto-tenue)]">
            La arquitectura se recomienda a partir de todo lo definido, así que primero
            hay que aprobar las pantallas.
          </p>
        )}

        {hayArquitectura && (
          <Desplegable titulo="Recetas por dimensión" cuantos="4 dimensiones">
            <Arquitectura proyectoId={id} etapa5={etapa5} soloLectura={soloLectura} />
          </Desplegable>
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
          <div className="vidrio-interior p-3">
            <h3 className="text-sm font-medium">Para revisar ({avisosArquitectura.length})</h3>
            <ul className="mt-1 flex list-disc flex-col gap-0.5 pl-5 text-sm text-[var(--texto-suave)]">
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

      <section id="revision" className="vidrio-alto flex scroll-mt-24 items-center justify-between gap-4 p-6">
        <div>
          <h2 className="font-medium">Revisión final</h2>
          <p className="text-sm text-[var(--texto-suave)]">
            Comprueba que no queden pendientes ni contradicciones, y genera los documentos.
          </p>
        </div>
        <Link
          href={`/proyectos/${id}/revision`}
          className="boton boton-principal shrink-0"
        >
          Revisar
        </Link>
      </section>

      <section className="vidrio flex flex-col gap-4 p-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-medium">Participantes</h2>
          <p className="text-sm text-[var(--texto-tenue)]">
            Un editor puede avanzar las etapas; un lector solo mira.
          </p>
        </div>

        <ul className="flex flex-col gap-1.5">
          {miembros.map((miembro) => {
            const correo = miembro.perfiles?.email ?? miembro.usuario_id;
            return (
              <li
                key={miembro.usuario_id}
                className="vidrio-interior flex items-center gap-3 px-3 py-2"
              >
                <span
                  aria-hidden
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_oklab,var(--pizarra)_55%,transparent)] text-xs uppercase"
                >
                  {correo.slice(0, 1)}
                </span>
                <span className="truncate text-sm">{correo}</span>
                <span className="insignia ml-auto shrink-0">{miembro.rol}</span>
              </li>
            );
          })}
        </ul>

        {rol === "propietario" && <Invitar proyectoId={id} />}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-medium">Historial</h2>
        <ul className="flex flex-col gap-1 text-sm text-[var(--texto-suave)]">
          {historial.map((entrada) => (
            <li key={entrada.id}>
              <span className="text-[var(--texto)]">
                {entrada.perfiles?.email ?? "alguien"}
              </span>{" "}
              {describirCambio(entrada.accion, entrada.detalle)} ·{" "}
              {new Date(entrada.creado_en).toLocaleString("es-CL")}
            </li>
          ))}
        </ul>
      </section>

      {rol === "propietario" && (
        <section className="flex flex-col gap-2 border-t border-[var(--vidrio-borde)] pt-6">
          <h2 className="font-medium">Eliminar proyecto</h2>
          <p className="text-sm text-[var(--texto-suave)]">
            Se borrarán la definición, los participantes y el historial. No se puede deshacer.
          </p>
          <EliminarProyecto proyectoId={id} nombre={proyecto.nombre} />
        </section>
      )}
        </main>
      </div>
    </>
  );
}

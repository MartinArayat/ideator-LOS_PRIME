import Link from "next/link";
import { notFound } from "next/navigation";
import {
  listarMiembros,
  obtenerMiRol,
  obtenerProyecto,
} from "@/lib/proyectos/consultas";
import { leerEstado } from "@/lib/proyectos/estado";
import { leerModo } from "@/lib/proyectos/modo";
import { resumirEtapas } from "./etapas-resumen";
import { InterruptorModo } from "./interruptor-modo";
import { Navegacion } from "./navegacion";
import { AvisoIA } from "@/app/aviso-ia";

/** Cuántas fichas de participante caben antes de resumir en «+N». */
const FICHAS_VISIBLES = 3;

/**
 * Con qué letra se dibuja a alguien.
 *
 * Se prefiere el nombre que la persona se puso; el correo es el último
 * recurso y solo se usa su inicial, nunca el correo entero.
 */
function comoSeLlama(perfil: { nombre?: string | null; email?: string | null } | null | undefined) {
  const nombre = perfil?.nombre?.trim();
  if (nombre) return nombre;
  const correo = perfil?.email ?? "";
  return correo.split("@")[0] || "alguien";
}

function inicial(nombre: string | null | undefined, correo: string | null | undefined) {
  const texto = (nombre ?? correo ?? "?").trim();
  return texto.slice(0, 1) || "?";
}

export default async function ProyectoLayout({
  children,
  params,
}: LayoutProps<"/proyectos/[id]">) {
  const { id } = await params;

  // Si el proyecto no existe o no tengo acceso, RLS devuelve null y se
  // responde 404: no se revela que el proyecto existe.
  const proyecto = await obtenerProyecto(id);
  if (!proyecto) notFound();

  const [rol, modo, miembros] = await Promise.all([
    obtenerMiRol(id),
    leerModo(),
    listarMiembros(id),
  ]);

  const etapas = resumirEtapas(leerEstado(proyecto.estado));
  const listas = etapas.filter((etapa) => etapa.lista).length;
  const avance = Math.round((listas / etapas.length) * 100);

  const visibles = miembros.slice(0, FICHAS_VISIBLES);
  const restantes = miembros.length - visibles.length;
  const esPropietario = rol === "propietario";

  return (
    <>
      <div className="vidrio-barra shrink-0">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-6 pt-3">
          {/* Primera fila: dónde estoy, quién está conmigo y cómo salgo.
              La salida lleva su nombre escrito. Antes eran dos cosas sin
              etiqueta —la marca y una flecha en un círculo— y ninguna decía
              a dónde llevaba. */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <Link href="/proyectos" className="barra-enlace shrink-0">
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-3.5 w-3.5"
                >
                  <path d="M15 5 8 12l7 7" />
                </svg>
                Mis proyectos
              </Link>

              <span aria-hidden className="text-[var(--texto-tenue)]">
                /
              </span>

              <span className="truncate text-base font-medium">{proyecto.nombre}</span>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <InterruptorModo modo={modo} />

              {/* El equipo, a la vista. Estaba escondido dentro de Ajustes y
                  nada en la pantalla decía que se podía invitar a alguien. */}
              <Link
                href={`/proyectos/${id}/ajustes#participantes`}
                className="equipo"
                aria-label={
                  esPropietario
                    ? `Participantes (${miembros.length}) e invitaciones`
                    : `Participantes (${miembros.length})`
                }
                title={miembros
                  .map((miembro) => comoSeLlama(miembro.perfiles))
                  .join(", ")}
              >
                {visibles.map((miembro) => (
                  <span key={miembro.usuario_id} aria-hidden className="equipo-ficha">
                    {inicial(miembro.perfiles?.nombre, miembro.perfiles?.email)}
                  </span>
                ))}
                {(restantes > 0 || esPropietario) && (
                  <span aria-hidden className="equipo-mas">
                    {restantes > 0 ? `+${restantes}` : "Invitar"}
                  </span>
                )}
              </Link>

              <span className="insignia">{rol ?? "sin acceso"}</span>

              <Link
                href={`/proyectos/${id}/ajustes`}
                className="barra-enlace"
                aria-label="Ajustes del proyecto"
              >
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-3.5 w-3.5"
                >
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
                Ajustes
              </Link>
            </div>
          </div>

          {/* Segunda fila: el recorrido completo, de principio a fin. */}
          <div className="flex items-center justify-between gap-4">
            <Navegacion proyectoId={id} etapas={etapas} />
            <span className="hidden shrink-0 text-xs text-[var(--texto-tenue)] sm:block">
              {listas} de {etapas.length} etapas listas
            </span>
          </div>
        </div>

        {/* Cuánto del proceso está listo, al pie de la barra. */}
        <div
          role="progressbar"
          aria-label="Avance del proyecto"
          aria-valuenow={avance}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-[2px] w-full bg-[color-mix(in_oklab,var(--blanco)_8%,transparent)]"
        >
          <div className="barra-avance" style={{ width: `${avance}%` }} />
        </div>
      </div>

      {/* La barra y el riel se quedan; lo que scrollea es la etapa. Una
          conversación larga ya no arrastra la navegación fuera de la vista.
          El alto lo reparte este marco: la etapa que quiera llenarlo pide
          flex-1 y no tiene que adivinar cuánto ocupan la barra y el pie. */}
      <main className="mx-auto flex w-full min-h-0 max-w-7xl flex-1 flex-col gap-4 overflow-y-auto px-6 py-4">
        {children}
      </main>
      <AvisoIA compacto />
    </>
  );
}

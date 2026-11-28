import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  listarInvitaciones,
  listarProyectos,
  obtenerMiNombre,
} from "@/lib/proyectos/consultas";
import { cerrarSesion } from "../login/actions";
import { Invitaciones } from "./invitaciones";
import { NuevoProyecto } from "./nuevo-proyecto";
import { VerEjemplo } from "./ver-ejemplo";
import { AvisoIA } from "../aviso-ia";

/** El nombre de `etapa_actual`. El último es el estado final, no una etapa. */
const NOMBRE_ETAPA = [
  "Sin empezar",
  "Definición del producto",
  "Modelo de datos",
  "Backend y API",
  "Frontend",
  "Arquitectura",
  "Pruebas y datos",
  "Documentos",
];

export default async function ProyectosPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [proyectos, nombre, invitaciones] = await Promise.all([
    listarProyectos(),
    obtenerMiNombre(),
    listarInvitaciones(),
  ]);

  return (
    <>
      <header className="vidrio-barra shrink-0">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-4 px-6 py-3">
          <div className="flex items-center gap-3">
            {/* La marca: cinco trazos, uno por etapa, del tenue al claro. */}
            <span aria-hidden className="flex items-end gap-[3px]">
              {[0.3, 0.45, 0.6, 0.78, 1].map((opacidad) => (
                <span
                  key={opacidad}
                  className="w-[3px] rounded-full bg-[var(--blanco)]"
                  style={{ height: `${8 + opacidad * 8}px`, opacity: opacidad }}
                />
              ))}
            </span>
            <span className="text-sm font-medium tracking-[0.12em]">casAIdea</span>
          </div>

          <div className="flex items-center gap-4">
            {/* El nombre y no el correo: dice en qué cuenta estás sin dejar
                una dirección a la vista en cada captura de pantalla. */}
            {nombre && (
              <span className="hidden text-xs text-[var(--texto-tenue)] sm:block">
                {nombre}
              </span>
            )}
            <form action={cerrarSesion}>
              <button className="boton boton-tenue text-sm">Cerrar sesión</button>
            </form>
          </div>
        </div>
      </header>

      {/* Solo el listado scrollea: la barra con el nombre y el cierre de
          sesión se queda donde está. */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <main className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-6 py-12">
        <div className="flex flex-col gap-2">
          <h1 className="text-4xl font-semibold tracking-tight">Tus proyectos</h1>
          <p className="max-w-lg text-sm text-[var(--texto-suave)]">
            Cada proyecto recorre seis etapas y termina en dos documentos listos para
            que otra persona, o una IA, construya el producto.
          </p>
        </div>

        {/* Antes del formulario: contestar una invitación es más urgente
            que empezar un proyecto nuevo, y si se pone abajo del listado
            alguien con varios proyectos no la ve. */}
        <Invitaciones invitaciones={invitaciones} />

        <NuevoProyecto />

        {/* Debajo del formulario cuando ya hay proyectos, y destacado cuando no
            hay ninguno: ahí es cuando de verdad hace falta ver uno hecho. */}
        <VerEjemplo esElPrimero={proyectos.length === 0} />

        <section className="flex flex-col gap-3">
          {proyectos.length === 0 ? (
            <p className="vidrio px-6 py-12 text-center text-sm text-[var(--texto-tenue)]">
              {invitaciones.length > 0
                ? "Todavía no participas en ningún proyecto. Acepta la invitación de arriba para entrar al primero."
                : "Todavía no participas en ningún proyecto."}
            </p>
          ) : (
            proyectos.map((proyecto) => (
              <Link
                key={proyecto.id}
                href={`/proyectos/${proyecto.id}`}
                className="vidrio-tarjeta flex flex-col gap-1 px-6 py-5"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-lg font-medium tracking-tight">{proyecto.nombre}</span>
                  <span className="numero-etapa shrink-0">
                    {String(proyecto.etapa_actual).padStart(2, "0")} ·{" "}
                    {NOMBRE_ETAPA[proyecto.etapa_actual] ?? "En curso"}
                  </span>
                </div>
                {proyecto.descripcion && (
                  <p className="text-sm text-[var(--texto-suave)]">{proyecto.descripcion}</p>
                )}
              </Link>
            ))
          )}
        </section>
        </main>
        <AvisoIA />
      </div>
    </>
  );
}

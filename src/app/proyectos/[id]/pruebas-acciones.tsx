"use client";

import { useActionState } from "react";
import {
  aprobarPruebas,
  elegirMarco,
  guardarComando,
  proponerPruebasAccion,
  type EstadoEtapa6,
} from "@/lib/proyectos/etapa6-accion";
import type { Etapa6 } from "@/lib/proyectos/etapa6";

const INICIAL: EstadoEtapa6 = { error: null };

function Aviso({ estado }: { estado: EstadoEtapa6 }) {
  if (estado.error) return <p className="text-sm text-[var(--peligro)]">{estado.error}</p>;
  if (estado.mensaje) return <p className="text-sm text-[var(--logro)]">{estado.mensaje}</p>;
  return null;
}

export function ProponerPruebas({
  proyectoId,
  yaExiste,
}: {
  proyectoId: string;
  yaExiste: boolean;
}) {
  const [estado, accion, generando] = useActionState(proponerPruebasAccion, INICIAL);

  return (
    <form action={accion} className="flex flex-col gap-2">
      <input type="hidden" name="proyectoId" value={proyectoId} />
      <button disabled={generando} className="boton boton-principal self-start">
        {generando
          ? "Proponiendo…"
          : yaExiste
            ? "Volver a proponer"
            : "Proponer las pruebas y los datos"}
      </button>
      {yaExiste && (
        <p className="text-xs text-[var(--texto-tenue)]">
          Volver a proponer reemplaza los casos y los datos de prueba.
        </p>
      )}
      <Aviso estado={estado} />
    </form>
  );
}

/** Cambiar de marco entre las opciones que se propusieron. */
export function ElegirMarco({
  proyectoId,
  etapa6,
}: {
  proyectoId: string;
  etapa6: Etapa6;
}) {
  const [estado, accion] = useActionState(elegirMarco, INICIAL);

  if (etapa6.opciones.length < 2) return null;

  return (
    <form action={accion} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="proyectoId" value={proyectoId} />
      <label className="text-sm text-[var(--texto-suave)]" htmlFor="marco">
        Marco
      </label>
      <select id="marco" name="marco" defaultValue={etapa6.marco} className="campo">
        {etapa6.opciones.map((opcion) => (
          <option key={opcion.nombre} value={opcion.nombre}>
            {opcion.nombre}
            {opcion.recomendada ? " (recomendada)" : ""}
          </option>
        ))}
      </select>
      <button className="boton boton-secundario">Cambiar</button>
      <Aviso estado={estado} />
    </form>
  );
}

/**
 * Corregir el comando y la ubicación a mano.
 *
 * El modelo propone el comando del ecosistema elegido, pero el del proyecto
 * real puede llamarse de otra manera. Quien reciba el documento lo va a
 * copiar y pegar, así que tiene que poder quedar exacto.
 */
export function EditarComando({
  proyectoId,
  etapa6,
}: {
  proyectoId: string;
  etapa6: Etapa6;
}) {
  const [estado, accion, guardando] = useActionState(guardarComando, INICIAL);

  return (
    <form action={accion} className="flex flex-col gap-3">
      <input type="hidden" name="proyectoId" value={proyectoId} />

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-[var(--texto-suave)]">Comando para correr las pruebas</span>
        <input
          name="comando"
          defaultValue={etapa6.comando}
          placeholder="npm test"
          className="campo w-full"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-[var(--texto-suave)]">Dónde viven los archivos</span>
        <input
          name="ubicacion"
          defaultValue={etapa6.ubicacion}
          placeholder="tests/, junto al código que prueban"
          className="campo w-full"
        />
      </label>

      <button disabled={guardando} className="boton boton-secundario self-start">
        {guardando ? "Guardando…" : "Guardar"}
      </button>
      <Aviso estado={estado} />
    </form>
  );
}

export function AprobarPruebas({
  proyectoId,
  puedeAprobar,
}: {
  proyectoId: string;
  puedeAprobar: boolean;
}) {
  const [estado, accion, enviando] = useActionState(aprobarPruebas, INICIAL);

  return (
    <form action={accion} className="flex flex-col gap-2">
      <input type="hidden" name="proyectoId" value={proyectoId} />
      <button
        disabled={enviando || !puedeAprobar}
        className="boton boton-principal self-start"
      >
        {enviando ? "Aprobando…" : "Aprobar el plan de pruebas"}
      </button>
      {!puedeAprobar && (
        <p className="text-xs text-[var(--texto-tenue)]">
          Primero hay que resolver los problemas de arriba.
        </p>
      )}
      <Aviso estado={estado} />
    </form>
  );
}

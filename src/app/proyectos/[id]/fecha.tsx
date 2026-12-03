"use client";

import { useSyncExternalStore } from "react";

/**
 * Una fecha escrita en la hora de quien mira.
 *
 * Formatearla en el servidor la escribía en la hora del servidor, que en el
 * despliegue es UTC: el historial decía que algo pasó a las 12:55 a. m. del 3
 * cuando habían sido las 21:55 del 2. Tres horas de diferencia en una lista
 * cuyo único propósito es decir cuándo pasó cada cosa.
 *
 * El huso solo se sabe en el navegador, así que servidor y cliente tienen que
 * escribir cosas distintas. Eso se resuelve con useSyncExternalStore, que
 * recibe una versión para cada lado, y no con un efecto que cambie el estado
 * al montar: lo segundo dispara un segundo dibujo de toda la lista.
 */

/** No hay nada a lo que suscribirse: la hora de un instante no cambia. */
const nuncaCambia = () => () => {};

export function Fecha({ valor }: { valor: string | Date }) {
  const fecha = typeof valor === "string" ? new Date(valor) : valor;
  const valida = !Number.isNaN(fecha.getTime());

  const texto = useSyncExternalStore(
    nuncaCambia,
    () =>
      valida
        ? fecha.toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" })
        : "",
    // Lo que se dibuja en el servidor y en la primera pasada del cliente.
    // Recortado a minutos para que las dos coincidan.
    () => (valida ? fecha.toISOString().slice(0, 16).replace("T", " ") : ""),
  );

  if (!valida) return null;

  return (
    <time dateTime={fecha.toISOString()} suppressHydrationWarning>
      {texto}
    </time>
  );
}

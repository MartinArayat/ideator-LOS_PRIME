import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

/** Permite simular una petición con o sin sesión iniciada. */
const usuarioActual = vi.hoisted(() => ({ valor: null as { id: string } | null }));

vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: {
      getUser: async () => ({ data: { user: usuarioActual.valor } }),
    },
  }),
}));

const { actualizarSesion } = await import("./proxy");

function peticion(ruta: string) {
  return new NextRequest(`http://localhost:3000${ruta}`);
}

beforeEach(() => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://ejemplo.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ejemplo";
  usuarioActual.valor = null;
});

describe("protección de rutas privadas", () => {
  it("redirige al login cuando no hay sesión", async () => {
    const respuesta = await actualizarSesion(peticion("/proyectos"));
    const destino = new URL(respuesta.headers.get("location") ?? "");

    expect(respuesta.status).toBe(307);
    expect(destino.pathname).toBe("/login");
    expect(destino.searchParams.get("redirectTo")).toBe("/proyectos");
  });

  it("deja pasar cuando hay sesión", async () => {
    usuarioActual.valor = { id: "usuario-1" };

    const respuesta = await actualizarSesion(peticion("/proyectos"));

    expect(respuesta.headers.get("location")).toBeNull();
  });

  it("no exige sesión en rutas públicas", async () => {
    const respuesta = await actualizarSesion(peticion("/"));

    expect(respuesta.headers.get("location")).toBeNull();
  });

  it("saca del login a quien ya inició sesión", async () => {
    usuarioActual.valor = { id: "usuario-1" };

    const respuesta = await actualizarSesion(peticion("/login"));
    const destino = new URL(respuesta.headers.get("location") ?? "");

    expect(destino.pathname).toBe("/proyectos");
  });
});

import { describe, expect, it, vi } from "vitest";

/**
 * El guardado con control de concurrencia se prueba sobre la consulta que
 * arma, no sobre Supabase: lo que importa es que el UPDATE lleve la condición
 * de versión y que una escritura sin filas se entienda como conflicto.
 */
const actualizaciones: Record<string, unknown>[] = [];
let filasAfectadas: { id: string }[] = [];
let condicionVersion: string | null = null;

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    from: () => ({
      update: (cambios: Record<string, unknown>) => {
        actualizaciones.push(cambios);
        const consulta = {
          eq: (columna: string, valor: string) => {
            if (columna === "actualizado_en") condicionVersion = valor;
            return consulta;
          },
          select: async () => ({ data: filasAfectadas, error: null }),
        };
        return consulta;
      },
    }),
  }),
}));

const { guardarSiNadieEscribio, AVISO_CONFLICTO } = await import("./guardado");

describe("guardarSiNadieEscribio", () => {
  it("guarda cuando el proyecto sigue como estaba", async () => {
    filasAfectadas = [{ id: "p1" }];
    condicionVersion = null;

    const resultado = await guardarSiNadieEscribio("p1", "2026-11-16T10:00:00Z", {
      estado: { algo: true },
    });

    expect(resultado.error).toBeNull();
    expect(condicionVersion).toBe("2026-11-16T10:00:00Z");
  });

  it("avisa del conflicto cuando otra persona escribió antes", async () => {
    // El UPDATE no alcanza ninguna fila porque la versión ya no coincide.
    filasAfectadas = [];

    const resultado = await guardarSiNadieEscribio("p1", "2026-11-16T10:00:00Z", {
      estado: { algo: true },
    });

    expect(resultado.conflicto).toBe(true);
    expect(resultado.error).toBe(AVISO_CONFLICTO);
  });

  it("no compara versión en un proyecto que nunca se guardó", async () => {
    filasAfectadas = [{ id: "p1" }];
    condicionVersion = null;

    await guardarSiNadieEscribio("p1", null, { estado: {} });

    expect(condicionVersion).toBeNull();
  });

  it("deja la marca de tiempo nueva en cada guardado", async () => {
    filasAfectadas = [{ id: "p1" }];
    actualizaciones.length = 0;

    await guardarSiNadieEscribio("p1", "2026-11-16T10:00:00Z", { estado: {} });

    expect(actualizaciones[0]).toHaveProperty("actualizado_en");
  });
});

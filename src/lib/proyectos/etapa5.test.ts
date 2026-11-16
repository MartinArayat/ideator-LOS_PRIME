import { describe, expect, it } from "vitest";
import { CATALOGO, recetasDe } from "./catalogo-arquitectura";
import {
  arquitecturaAprobable,
  avisosDeLaArquitectura,
  DIMENSIONES,
  leerEtapa5,
  problemasDeLaArquitectura,
  recetaElegida,
} from "./etapa5";

const completa = {
  seleccion: {
    datos: "datos-postgres",
    backend: "backend-django",
    frontend: "frontend-next",
    operacion: "operacion-compose",
  },
};

describe("el catálogo", () => {
  it("tiene recetas en las cuatro dimensiones", () => {
    for (const dimension of DIMENSIONES) {
      expect(recetasDe(dimension.clave).length).toBeGreaterThan(0);
    }
  });

  it("cada receta dice cuándo conviene y cuándo no", () => {
    // Una lista de tecnologías sin esto no ayuda a decidir.
    for (const receta of CATALOGO) {
      expect(receta.usarCuando.length, receta.nombre).toBeGreaterThan(0);
      expect(receta.evitarCuando.length, receta.nombre).toBeGreaterThan(0);
      expect(receta.tecnologias.length, receta.nombre).toBeGreaterThan(0);
      expect(receta.archivos.length, receta.nombre).toBeGreaterThan(0);
      expect(receta.calidad.length, receta.nombre).toBeGreaterThan(0);
    }
  });

  it("no hay dos recetas con el mismo identificador", () => {
    const ids = CATALOGO.map((receta) => receta.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("solo las recetas de datos declaran familia", () => {
    for (const receta of CATALOGO) {
      if (receta.dimension === "datos") {
        expect(receta.familia, receta.nombre).not.toBeNull();
      } else {
        expect(receta.familia, receta.nombre).toBeNull();
      }
    }
  });
});

describe("problemasDeLaArquitectura", () => {
  it("una arquitectura completa y coherente se puede aprobar", () => {
    const etapa5 = leerEtapa5(completa);

    expect(problemasDeLaArquitectura(etapa5, CATALOGO)).toEqual([]);
    expect(arquitecturaAprobable(etapa5, CATALOGO)).toBe(true);
  });

  it("reclama las dimensiones sin elegir", () => {
    const etapa5 = leerEtapa5({ seleccion: { datos: "datos-postgres" } });

    expect(problemasDeLaArquitectura(etapa5, CATALOGO)).toContainEqual(
      expect.stringContaining("Backend"),
    );
  });

  it("reclama una receta que no está en el catálogo", () => {
    const etapa5 = leerEtapa5({ ...completa, seleccion: { ...completa.seleccion, datos: "datos-oracle" } });

    expect(problemasDeLaArquitectura(etapa5, CATALOGO)).toContainEqual(
      expect.stringContaining("no existe en el catálogo"),
    );
  });

  it("detecta dos recetas que por separado están bien y juntas no", () => {
    // Express con Mongoose sobre PostgreSQL: nadie lo nota hasta construirlo.
    const etapa5 = leerEtapa5({
      seleccion: { ...completa.seleccion, backend: "backend-express-mongo" },
    });

    expect(problemasDeLaArquitectura(etapa5, CATALOGO)).toContainEqual(
      expect.stringContaining("no se sostienen"),
    );
  });

  it("deja pasar el backend que sí calza con la base elegida", () => {
    const etapa5 = leerEtapa5({
      seleccion: {
        ...completa.seleccion,
        datos: "datos-mongodb",
        backend: "backend-express-mongo",
      },
    });

    expect(problemasDeLaArquitectura(etapa5, CATALOGO)).toEqual([]);
  });

  it("un backend sin exigencias funciona con cualquier base", () => {
    const etapa5 = leerEtapa5({
      seleccion: { ...completa.seleccion, datos: "datos-mongodb", backend: "backend-next" },
    });

    expect(problemasDeLaArquitectura(etapa5, CATALOGO)).toEqual([]);
  });
});

describe("avisosDeLaArquitectura", () => {
  it("avisa cuando el equipo eligió distinto de lo recomendado, sin bloquear", () => {
    const etapa5 = leerEtapa5({
      ...completa,
      recomendadas: { ...completa.seleccion, datos: "datos-sqlite" },
    });

    expect(avisosDeLaArquitectura(etapa5, CATALOGO)).toHaveLength(1);
    expect(arquitecturaAprobable(etapa5, CATALOGO)).toBe(true);
  });

  it("no avisa cuando el equipo siguió la recomendación", () => {
    const etapa5 = leerEtapa5({ ...completa, recomendadas: completa.seleccion });

    expect(avisosDeLaArquitectura(etapa5, CATALOGO)).toEqual([]);
  });
});

describe("recetaElegida", () => {
  it("devuelve la receta de esa dimensión", () => {
    const etapa5 = leerEtapa5(completa);

    expect(recetaElegida(etapa5, "operacion", CATALOGO)?.nombre).toBe(
      "Contenedores con Docker Compose",
    );
  });

  it("devuelve null cuando todavía no se elige", () => {
    expect(recetaElegida(leerEtapa5({}), "datos", CATALOGO)).toBeNull();
  });
});

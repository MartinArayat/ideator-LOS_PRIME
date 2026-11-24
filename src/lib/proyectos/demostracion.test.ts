import { describe, expect, test } from "vitest";
import { estadoDeDemostracion } from "./demostracion";
import { revisarProyecto } from "./revision";

/**
 * El proyecto de ejemplo tiene que pasar la revisión final.
 *
 * No es una prueba de adorno: es lo que impide entregar un ejemplo con
 * contradicciones. Si alguien va a abrir casAIdea por primera vez y lo
 * primero que ve es un proyecto que la propia aplicación declara inconsistente,
 * el ejemplo enseña lo contrario de lo que queremos mostrar.
 */
describe("proyecto de demostración", () => {
  const revision = revisarProyecto(estadoDeDemostracion());

  test("no deja ningún hallazgo que impida generar los documentos", () => {
    const bloqueantes = revision.hallazgos.filter((hallazgo) => hallazgo.bloquea);

    // El mensaje de error lista qué falló, para no tener que adivinar.
    expect(bloqueantes.map((h) => `${h.origen}: ${h.texto}`)).toEqual([]);
    expect(revision.listoParaGenerar).toBe(true);
  });

  test("las seis etapas quedan completas y aprobadas", () => {
    expect(revision.etapas).toHaveLength(6);

    for (const etapa of revision.etapas) {
      expect(etapa.completa, `etapa ${etapa.numero} sin completar`).toBe(true);
      if (etapa.aprobada !== null) {
        expect(etapa.aprobada, `etapa ${etapa.numero} sin aprobar`).toBe(true);
      }
    }
  });
});

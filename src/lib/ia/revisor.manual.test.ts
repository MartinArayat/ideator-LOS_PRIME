import { describe, expect, test } from "vitest";
import { estadoDeDemostracion } from "@/lib/proyectos/demostracion";
import { revisarEnProfundidad } from "./revisor";

/**
 * Prueba manual del revisor: llama a la API de verdad y cuesta dinero.
 *
 * Por eso no corre con las demás. Para ejecutarla hay que pedirlo:
 *
 *   PRUEBA_CON_API=1 npx vitest run src/lib/ia/revisor.manual.test.ts
 *
 * Un agente no se puede probar con datos inventados: lo que se comprueba es
 * que decida bien qué mirar, y eso solo se ve llamando al modelo.
 */
describe.skipIf(!process.env.PRUEBA_CON_API)("revisor contra la API", () => {
  test(
    "encuentra una contradicción plantada entre la etapa 1 y la 5",
    async () => {
      const estado = estadoDeDemostracion();

      // El ejemplo dice que el encargado atiende en el mesón y la arquitectura
      // eligió una web con conexión. Se cambia a que recorre pisos sin señal.
      estado.etapa1.tiposDeUsuario[1].caracteristicas =
        "Funcionario que recorre las salas con una tablet; en los pisos subterráneos no hay señal.";
      estado.etapa1.restriccionesTecnicas.push(
        "El encargado trabaja recorriendo los pisos y en los subterráneos no hay cobertura.",
      );

      const { hallazgos, modelo } = await revisarEnProfundidad(estado);

      console.log(`\nmodelo ${modelo} | ${hallazgos.length} hallazgos`);
      for (const h of hallazgos) {
        console.log(`\n[${h.gravedad}] etapas ${h.etapas.join(", ")}`);
        console.log(`  ${h.texto}`);
        if (h.sugerencia) console.log(`  -> ${h.sugerencia}`);
      }

      expect(hallazgos.length).toBeGreaterThan(0);
    },
    300000,
  );
});

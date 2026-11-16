import { defineConfig, devices } from "@playwright/test";

/**
 * Pruebas funcionales: recorren la aplicación como lo haría una persona.
 *
 * Las unitarias viven junto al código y corren con Vitest; estas viven aparte
 * porque necesitan la aplicación levantada de verdad.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",

  use: {
    baseURL: "http://localhost:3000",
    // Solo cuando algo falla: una traza por prueba verde no la mira nadie.
    trace: "retain-on-failure",
  },

  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],

  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});

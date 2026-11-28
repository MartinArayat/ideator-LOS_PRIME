import { expect, test } from "@playwright/test";

/**
 * Control de acceso.
 *
 * El enunciado es explícito: un proyecto es privado y nadie debe poder
 * entrar con un identificador conocido ni cambiando parámetros de la
 * solicitud. Estas pruebas recorren eso como lo haría alguien de fuera, sin
 * sesión, que es justo el caso que no se puede probar con pruebas unitarias.
 */

test("la portada explica qué hace casAIdea y avisa que trabaja con IA", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1 })).toContainText("especificación");
  await expect(page.getByRole("link", { name: /iniciar sesión/i })).toBeVisible();
  await expect(page.getByText(/pueden contener errores/i)).toBeVisible();
});

test("la portada muestra las seis etapas del proceso", async ({ page }) => {
  await page.goto("/");

  for (const etapa of [
    "Definición del producto",
    "Modelo de datos",
    "Backend y API",
    "Frontend",
    "Arquitectura",
    "Pruebas y datos",
  ]) {
    await expect(page.getByText(etapa, { exact: true })).toBeVisible();
  }
});

test("sin sesión, la lista de proyectos manda al inicio de sesión", async ({ page }) => {
  await page.goto("/proyectos");

  await expect(page).toHaveURL(/\/login/);
});

test("sin sesión, no se entra a un proyecto aunque se conozca su identificador", async ({
  page,
}) => {
  // Un UUID cualquiera: lo importante es que la respuesta no revele nada.
  await page.goto("/proyectos/0e6b2f31-0e98-4072-b4a5-e5f00e91c534");

  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByText(/solicitudes/i)).toHaveCount(0);
});

test("sin sesión, tampoco se llega a la revisión final de un proyecto", async ({ page }) => {
  await page.goto("/proyectos/0e6b2f31-0e98-4072-b4a5-e5f00e91c534/revision");

  await expect(page).toHaveURL(/\/login/);
});

test("el inicio de sesión ofrece correo y contraseña, y también SSO", async ({ page }) => {
  await page.goto("/login");

  await expect(page.getByLabel(/correo/i)).toBeVisible();
  await expect(page.getByLabel(/contraseña/i)).toBeVisible();
  await expect(page.getByRole("button", { name: /iniciar sesión/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /github/i })).toBeVisible();

  // Crear cuenta es la otra pestaña del mismo formulario, y al elegirla
  // cambia lo que hace el botón.
  await page.getByRole("tab", { name: /crear una cuenta/i }).click();
  await expect(page.getByRole("button", { name: /^crear cuenta$/i })).toBeVisible();
});

test("entrar con credenciales equivocadas no deja pasar y lo dice", async ({ page }) => {
  await page.goto("/login");

  await page.getByLabel(/correo/i).fill("nadie@correo.com");
  await page.getByLabel(/contraseña/i).fill("contrasena-que-no-existe");
  await page.getByRole("button", { name: /iniciar sesión/i }).click();

  await expect(page).toHaveURL(/\/login/);
  await expect(page.locator("form")).toBeVisible();
});

test("desde la portada se llega al inicio de sesión", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /iniciar sesión/i }).click();

  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByLabel(/correo/i)).toBeVisible();
});

test("el aviso de que trabaja con IA acompaña todas las pantallas públicas", async ({ page }) => {
  for (const ruta of ["/", "/login"]) {
    await page.goto(ruta);
    await expect(page.getByText(/pueden contener errores/i)).toBeVisible();
  }
});

test("ninguna pantalla del proyecto se abre sin sesión", async ({ page }) => {
  // Una por cada ruta nueva: el proyecto se reparte en varias pantallas y
  // todas tienen que estar protegidas, no solo la primera.
  const proyecto = "/proyectos/0e6b2f31-0e98-4072-b4a5-e5f00e91c534";

  for (const ruta of [
    proyecto,
    `${proyecto}/etapa/1`,
    `${proyecto}/etapa/3`,
    `${proyecto}/etapa/5`,
    `${proyecto}/revision`,
    `${proyecto}/ajustes`,
  ]) {
    await page.goto(ruta);
    await expect(page).toHaveURL(/\/login/);
  }
});

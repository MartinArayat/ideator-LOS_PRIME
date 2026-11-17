# casAIdea

Proyecto semestral de **Programación Profesional (TICS420)** — grupo **LOS_PRIME**.

casAIdea es una aplicación web que acompaña a una persona o equipo a transformar una idea inicial en una
especificación de software completa. A través de un proceso guiado por etapas, formula preguntas, detecta
ambigüedades y decisiones bloqueantes, y al final genera dos documentos Markdown pensados para que otra
Inteligencia Artificial pueda implementar el producto sin necesidad de más contexto:

1. **Especificación del producto** — problema, usuarios, MVP, reglas de negocio, modelo de datos, API y pantallas.
2. **Especificación de arquitectura** — tecnologías, despliegue, autenticación, autorización y operación.

## Etapas del proceso

| Etapa | Contenido |
|---|---|
| 1. Definición del producto | Problema, contexto, usuarios objetivo, resultados esperados, alcance del MVP, recorrido principal, requisitos y preguntas bloqueantes |
| 2. Modelo de datos | Entidades, atributos, claves, relaciones y restricciones, editable por el equipo |
| 3. Backend y API | Endpoints con método, ruta, parámetros, cuerpo, respuestas y códigos de error |
| 4. Frontend | Pantallas, mockups y mapa de navegación |
| 5. Arquitectura | Selección justificada entre cinco arquitecturas base |
| Revisión final | Validación de consistencia y generación de los dos documentos |

## Stack

| Capa | Tecnología |
|---|---|
| Frontend y backend | Next.js (App Router) + TypeScript |
| Estilos | Tailwind CSS |
| Base de datos y autenticación | Supabase (PostgreSQL, Auth, SSO con Google) |
| Motor conversacional | Claude API |

## Requisitos

- Node.js 22 o superior
- npm

## Cómo levantar el proyecto

```bash
git clone https://github.com/MartinArayat/ideator-LOS_PRIME.git
cd ideator-LOS_PRIME
npm install
cp .env.example .env.local   # completar los valores
npm run dev
```

La aplicación queda disponible en http://localhost:3000.

### Base de datos

Las migraciones están en `supabase/migrations/`, numeradas y en orden. Para un
proyecto nuevo de Supabase, abre el **SQL Editor** y ejecuta cada archivo de
menor a mayor:

| Archivo | Contenido |
|---|---|
| `0001_modelo_inicial.sql` | Perfiles, proyectos, membresías con rol e historial de cambios |
| `0002_politicas_acceso.sql` | Row Level Security: quién puede ver y modificar cada proyecto |

Los proyectos son privados: solo se acceden si existe una fila en
`proyecto_miembros`, y eso lo verifica la base de datos, no la interfaz.

### Variables de entorno

| Variable | Descripción |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto en Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clave publicable de Supabase (va al navegador) |
| `SUPABASE_SECRET_KEY` | Clave secreta de Supabase. Solo servidor |
| `LLM_PROVIDER` | `claude`, `azure` (Microsoft Foundry) o `local` (Ollama / LM Studio) |
| `AZURE_AI_ENDPOINT` | URL del proyecto en Foundry, terminada en `/openai/v1` |
| `AZURE_AI_API_KEY` | Clave del proyecto de Foundry |
| `AZURE_AI_MODEL` | Nombre de la implementación, por ejemplo `gpt-5` |
| `ANTHROPIC_API_KEY` | Clave de la API de Claude |
| `ANTHROPIC_MODEL` | Modelo de Claude a usar |
| `LLM_LOCAL_URL` | URL del modelo local, si `LLM_PROVIDER=local` |
| `LLM_LOCAL_MODEL` | Nombre del modelo local |

### Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción |
| `npm run lint` | ESLint |
| `npm run typecheck` | Chequeo de tipos de TypeScript |
| `npm test` | Pruebas unitarias con Vitest |
| `npm run test:e2e` | Pruebas funcionales con Playwright |
| `npm run test:watch` | Pruebas en modo interactivo |

## Pruebas

Hay dos tipos y corren por separado.

Las **unitarias** usan [Vitest](https://vitest.dev) y viven junto al código que prueban, con extensión `.test.ts`. Cubren la lógica de negocio: la cobertura de la entrevista, las validaciones de cada etapa, la composición de la arquitectura y la construcción de los documentos.

Las **funcionales** usan [Playwright](https://playwright.dev), viven en `e2e/` y recorren la aplicación levantada como lo haría una persona. Hoy cubren el control de acceso: que un proyecto no se abra con un identificador conocido, que sin sesión todo lleve al login, y que el inicio de sesión ofrezca correo y SSO.

```bash
npm run test:e2e
```

La primera vez hay que bajar el navegador con `npx playwright install chromium`.

```bash
npm test          # una pasada
npm run test:watch  # se re-ejecutan al guardar
```

El CI las corre en cada Pull Request, así que una prueba rota bloquea el merge.

## Flujo de trabajo

### Ramas

| Rama | Uso |
|---|---|
| `main` | Versiones estables. No se commitea directo |
| `develop` | Integración. Todo llega aquí por Pull Request |
| `feature/*` | Una rama por épica |

| Épica | Rama |
|---|---|
| 1 · Infraestructura y configuración | `feature/infraestructura` |
| 2 · Autenticación y SSO | `feature/auth-sso` |
| 3 · Proyectos y permisos | `feature/proyectos-permisos` |
| 4 · Etapa 1: Definición del producto | `feature/etapa1-definicion` |
| 5 · Etapa 2: Modelo de datos | `feature/etapa2-modelo-datos` |
| 6 · Etapa 3: Backend y API | `feature/etapa3-backend-api` |
| 7 · Etapa 4: Frontend | `feature/etapa4-frontend` |
| 8 · Etapa 5: Arquitectura | `feature/etapa5-arquitectura` |
| 9 · Revisión y generación de documentos | `feature/generacion-docs` |

### Commits

```
<tipo>: descripción
```

Tipos: `feat`, `fix`, `docs`, `style`. Cada commit corresponde a una tarea de Jira.

### Sprints

Sprints de una semana que cierran los lunes a las 23:59. La planificación vive en Jira.

## Integrantes

- Martín Vicente Araya Tejada
- Felipe Antonio Castro Muñoz
- Pablo Ignacio Alarcón González

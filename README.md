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
| 5. Arquitectura | Una receta por dimensión (datos, backend, frontend, operación), elegida del catálogo y justificada contra este producto |
| 6. Pruebas y datos | Casos de prueba por tipo, comando para correrlas y datos inventados para levantar la aplicación |
| Revisión final | Validación de consistencia y generación de los dos documentos |

## Stack

| Capa | Tecnología |
|---|---|
| Frontend y backend | Next.js (App Router) + TypeScript |
| Estilos | Tailwind CSS |
| Base de datos y autenticación | Supabase (PostgreSQL, Auth, SSO con GitHub) |
| Motor conversacional | Un único gateway, intercambiable por variable de entorno |
| Pruebas | Vitest (unitarias) y Playwright (funcionales) |

## Mapa del código

Lo que cuesta entender al llegar no es dónde están los archivos sino por dónde pasa una petición, así que el mapa va por ahí.

```mermaid
flowchart TD
    Navegador["Navegador<br/><i>componentes cliente</i>"]
    Proxy["proxy.ts<br/><i>sesión en cada petición</i>"]
    Pantalla["app/proyectos/[id]<br/><i>componentes servidor</i>"]
    Accion["*-accion.ts<br/><i>Server Actions</i>"]
    Dominio["lib/proyectos<br/><i>reglas y validaciones</i>"]
    Gateway["lib/ia/proveedor.ts<br/><i>gateway del modelo</i>"]
    Modelo[("Modelo de lenguaje")]
    Guardado["guardado.ts<br/><i>escritura con versión</i>"]
    BD[("Supabase<br/>PostgreSQL + RLS")]
    Doc["documento-*.ts<br/><i>los dos Markdown</i>"]

    Navegador -->|petición| Proxy
    Proxy --> Pantalla
    Pantalla -->|lee| BD
    Navegador -->|formulario| Accion
    Accion -->|valida permisos| BD
    Accion --> Gateway
    Gateway --> Modelo
    Modelo -->|JSON| Gateway
    Gateway -->|Zod| Accion
    Accion -->|revisa| Dominio
    Accion --> Guardado
    Guardado --> BD
    Dominio --> Doc
    Doc --> BD
```

Tres cosas que explican casi todo el resto:

**No hay API propia.** Next.js corre el servidor y el cliente en el mismo proyecto, así que los formularios llaman Server Actions directamente. No existe una carpeta de endpoints porque no hace falta inventar un protocolo entre dos mitades del mismo programa.

**Nada de lo que devuelve el modelo entra sin pasar por Zod.** El gateway valida la forma y el dominio valida el contenido contra lo ya aprobado. Un endpoint inventado o una entidad que no existe se bloquean ahí, no en la pantalla.

**La base también decide.** Las políticas de Row Level Security viven en PostgreSQL, así que un proyecto ajeno devuelve vacío aunque el código se equivoque. El permiso no depende solo de que la aplicación se acuerde de revisarlo.

### Dónde vive cada cosa

```
src/
├── app/                        rutas y pantallas (App Router)
│   ├── login/                  correo y SSO
│   ├── proyectos/              listado y creación
│   │   └── [id]/               el proyecto
│   │       ├── layout.tsx      barra y riel de etapas, compartidos
│   │       ├── page.tsx        resumen: por dónde seguir
│   │       ├── etapa/[numero]/ una etapa por pantalla
│   │       ├── etapas/         el contenido de cada una
│   │       ├── revision/       consistencia y documentos
│   │       └── ajustes/        participantes, historial, eliminar
│   └── globals.css             el sistema visual entero
│
├── lib/
│   ├── proyectos/              el dominio: reglas, validaciones, documentos
│   │   ├── estado.ts           el estado del proyecto, en Zod
│   │   ├── etapa1..6.ts        qué es válido en cada etapa
│   │   ├── *-accion.ts         Server Actions: permisos, IA, guardado
│   │   ├── cascada.ts          qué se desactualiza al cambiar la definición
│   │   ├── contradicciones.ts  choques entre etapas
│   │   ├── guardado.ts         escritura con control de versión
│   │   └── documento-*.ts      los dos Markdown finales
│   │
│   ├── ia/                     todo lo que habla con el modelo
│   │   ├── proveedor.ts        gateway único, intercambiable
│   │   ├── instruccion-*.ts    las instrucciones largas, aparte
│   │   └── etapa1..6.ts        qué se le pide y qué se acepta
│   │
│   └── supabase/               clientes de servidor, de cliente y el proxy
│
└── e2e/                        pruebas funcionales con Playwright
```

Las pruebas unitarias viven junto al archivo que prueban, con extensión `.test.ts`, para que se note cuando un módulo no tiene ninguna.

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
| `0003_lectura_del_creador.sql` | El creador lee su proyecto aunque todavía no haya membresía |
| `0004_permisos_funciones.sql` | Quita de la API REST las funciones que no deben llamarse desde fuera |
| `0005_relacion_con_perfiles.sql` | Relación entre membresías, historial y perfiles |
| `0006_token_sin_datos_personales.sql` | Saca el correo y los datos del proveedor del token de sesión |
| `0007_token_vacia_en_vez_de_borrar.sql` | Corrige la anterior: vacía las claves en vez de borrarlas |

Los proyectos son privados: solo se acceden si existe una fila en
`proyecto_miembros`, y eso lo verifica la base de datos, no la interfaz.

**Las dos últimas necesitan un paso extra.** El token de sesión es un JWT:
viaja en cada petición y su contenido está firmado, no cifrado, así que
cualquiera que lo copie del navegador y lo pegue en un decodificador lee el
payload entero. Por defecto Supabase mete ahí el correo de la persona y lo que
mande el proveedor de identidad. Las migraciones crean la función que lo
limpia, pero no basta con crearla: hay que activarla en el panel, en
**Authentication → Auth Hooks → Customize Access Token (JWT) Claims**,
apuntando a `public.token_sin_datos_personales`. Mientras no esté activada, la
función existe y no se ejecuta.

La 0007 corrige un error de la 0006 que valía caro: borrar las claves `email`
y `phone` del token deja el inicio de sesión inservible. El servicio de
autenticación valida lo que devuelve el hook contra un esquema que exige que
existan, así que al faltar no emite ningún token y nadie puede entrar. Se
vacían, no se borran. Si el login deja de funcionar después de activar el
hook, apaga el toggle en el panel para volver a entrar y revisa que la función
sea la de la 0007.

Nada se rompe al sacarlo: las políticas se apoyan solo en `auth.uid()`, y el
correo, cuando hace falta para invitar a alguien o para decir quién hizo un
cambio, se lee de `perfiles` con las políticas puestas.

### Variables de entorno

| Variable | Descripción |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto en Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clave publicable de Supabase (va al navegador) |
| `SUPABASE_SECRET_KEY` | Clave secreta de Supabase. Solo servidor |
| `LLM_PROVIDER` | `claude` o `local` (Ollama / LM Studio) |
| `ANTHROPIC_API_KEY` | Clave de la API de Claude |
| `ANTHROPIC_MODEL` | Modelo a usar. Por defecto `claude-sonnet-5-5` |
| `ANTHROPIC_EFFORT` | Cuánto razona antes de responder: `low`, `medium` o `high` |
| `ANTHROPIC_MAX_TOKENS` | Techo de salida. Por defecto 16000 |
| `LLM_LOCAL_URL` | URL del modelo local, si `LLM_PROVIDER=local` |
| `LLM_LOCAL_MODEL` | Nombre del modelo local |

**Sobre el modelo y el gasto.** Lo que la aplicación le pide al modelo es
devolver un objeto con una forma fija y justificar decisiones con el contexto
del producto, no resolver un problema abierto. Medido contra la etapa 5, una
llamada cuesta unos 1.500 tokens de entrada y 1.700 de salida, y una corrida
completa son unas quince llamadas. Con `claude-haiku-5-5` eso son menos de dos
centavos por corrida, con calidad suficiente; `claude-sonnet-5-5` cuesta unas
veinte veces más. Conviene desarrollar con el primero y decidir el segundo
solo si alguna etapa lo pide.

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

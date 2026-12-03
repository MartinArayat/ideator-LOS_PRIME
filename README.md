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

## Decisiones de diseño

Lo que sigue son decisiones que se tomaron a propósito y que a primera vista parecen omisiones. Están aquí porque la pregunta se repite.

### El token lleva los proyectos, pero la autorización no se apoya en ellos

El JWT trae un claim `proyectos` con los identificadores de los proyectos donde la persona participa. Lo agrega el hook `token_sin_datos_personales`, que consulta `proyecto_miembros` al emitir cada token. Se puede ver en los ajustes de cualquier proyecto, en «Tu sesión».

Lo que **no** hace es decidir nada. Las políticas de Row Level Security siguen llamando a `es_miembro()`, que consulta la tabla en cada query.

Esa separación es el punto, y es lo que hace que el claim salga gratis. Un token es una foto del momento en que se emitió y dura una hora:

- Si las políticas confiaran en él, quitarle el acceso a alguien no surtiría efecto hasta que su token expirara.
- Un cambio de rol —de editor a lector— tampoco tendría efecto hasta entonces.
- Quien se sale de un proyecto seguiría apareciendo dentro durante esa hora.

Consultando la tabla, revocar es inmediato, y el costo es una subconsulta sobre un índice (`proyecto_miembros_usuario_idx`). El claim sirve para otra cosa: que el cliente sepa de entrada dónde participa sin tener que preguntarlo.

Una invitación sin contestar no entra en el claim. Todavía no da acceso a nada, y ponerla ahí diría lo contrario.

Lo que sí se **saca** del token son los datos personales: el mismo hook vacía el correo, el teléfono y los metadatos del proveedor de identidad antes de emitirlo.

### La autorización vive en la base de datos

Las reglas de quién puede ver y hacer qué están en políticas de Row Level Security y en funciones `SECURITY DEFINER`, no en el código de la aplicación. «El propietario no puede salir del proyecto» o «solo se acepta una invitación pendiente» se validan en PostgreSQL.

La consecuencia práctica: aunque hubiera un error en una pantalla, o alguien llamara directo a la API con su token, la base no devuelve ni acepta lo que no corresponde.

### Una invitación no es una membresía

Invitar crea una fila en estado `pendiente`, que no da acceso a nada: ni al contenido del proyecto, ni a la lista de miembros, ni al historial. Solo al aceptar pasa a `activo`.

La bandeja de invitaciones se lee con la función `mis_invitaciones()` y no con una política de lectura sobre `proyectos`. Para contestar hace falta el nombre del proyecto y quién invita; dejar leer la fila entregaría además el JSON con las seis etapas completas a alguien que todavía no aceptó.

### Los perfiles no se pueden listar

Leer `perfiles` está limitado al perfil propio y al de quienes comparten un proyecto contigo. Buscar a alguien por correo para invitarlo pasa por `buscar_perfil_por_correo()`, que responde de a uno, con coincidencia exacta, y solo al propietario del proyecto.

«Buscar uno» y «listar todos» no son el mismo permiso, aunque la primera versión los resolviera con la misma política.

### La cobertura del plan de pruebas es la de su medida más débil

La etapa 6 informa tres coberturas: endpoints con al menos un caso, entidades con datos de prueba y reglas de negocio mencionadas. La cifra global es el **mínimo** de las comprobables, no el promedio.

Un plan que prueba todos los endpoints y no trae un solo dato con el que levantar la aplicación no está «a medio camino»: no se puede correr. Promediar escondería justo eso.

La tercera medida se declara aproximada —un caso no dice qué regla cubre, así que se busca la entidad y sus atributos en su texto— y por eso no entra en la cifra global. Un número que puede estar mal no debería decidir si un plan está listo.

### Los permisos no se deducen del modelo de datos

La API se arma igual que las pantallas: el CRUD lo deriva el código del modelo aprobado y la IA agrega lo propio del negocio. Pero los permisos no salen de ninguno de los dos.

De que exista la entidad `Reserva` no se deduce que borrarla sea solo del coordinador. Eso es una regla de negocio y vive en la definición del producto, así que el CRUD derivado nacía con `rolesPermitidos` vacío: en una corrida de dieciocho endpoints, quince no decían quién entraba.

Se resuelve con una llamada aparte que recibe solo lo que necesita —las rutas sin permisos, los roles del producto y el recorrido principal— y asigna los roles. Es una llamada y no un trozo de la que propone los endpoints por dos razones: recibe mucho menos contexto, y si falla la API igual queda especificada, con los permisos por completar a mano y el aviso de la etapa señalándolo.

Lo que contesta se filtra: una ruta que no existe se ignora, un rol que el proyecto no declaró se descarta, y un endpoint que ya traía permisos no se toca. Los nombres se guardan como los escribe la etapa 1, no como los escribió el modelo, porque un plural de diferencia dejaba la etapa 4 sin poder aprobarse.

### Las pantallas no las propone la IA, salvo las que no se deducen

La etapa 4 produce pantallas de dos orígenes distintos, y la aplicación los marca uno por uno.

**De la API.** Las deriva el código en `etapa4-pantallas.ts`, leyendo la API ya aprobada: a una entidad con sus operaciones le corresponden un listado, un detalle y un formulario, más el inicio de sesión si algún endpoint pide autenticación. No interviene ningún modelo. Ahí mismo vive `mereceInterfazPropia()`, que descarta las tablas de unión y de historial: nadie entra a «Formulario de Solicitud_estado», y derivarlas llenaría la interfaz de pantallas que esconden las que importan.

**De la IA.** El modelo recibe la instrucción de que las pantallas básicas ya están generadas y de que su trabajo es el que no se deduce de la API: el recorrido principal —buscar disponibilidad, confirmar una reserva, ver mi agenda del día—, las vistas propias de un rol y el mapa de navegación. Tiene prohibido proponer listados, detalles y formularios.

Lo que propone se vuelve a comprobar contra lo aprobado: que los endpoints que dice consumir existan en la API, que los roles existan en la etapa 1, y que los nombres del mapa coincidan con pantallas reales.

Por qué se marca el origen: una pantalla derivada se discute **cambiando la API**; una propuesta se discute como se discute una opinión. Son dos conversaciones distintas y antes se veían iguales.

El origen no se guarda: se recalcula comparando con lo que el generador produciría hoy, así que los proyectos antiguos también lo muestran.

### El agente vive en la arquitectura, no en una revisión final

casAIdea es un flujo de trabajo: en cinco de las seis etapas el recorrido está escrito en el código, y lo que devuelve el modelo se valida contra lo ya aprobado. Hay **un solo agente**, y está en la etapa 5.

Antes estaba al final, revisando la especificación terminada en busca de contradicciones. Se quitó por dos razones. La primera es que revisaba una recomendación de arquitectura que en realidad había salido de un catálogo de doce recetas escritas a mano: quien leía la pantalla creía que algo había pensado su caso, y no. La segunda es que una revisión final que nadie vuelve a leer produce menos que una decisión bien tomada.

Proponer arquitecturas es donde un agente gana de verdad. Hay que leer la definición, volver al modelo de datos cuando una regla levanta sospecha, contrastar con las pantallas y recién entonces decidir. Ese recorrido no se puede escribir por adelantado porque depende de lo que se vaya encontrando: por eso el agente tiene herramientas para leer etapas y buscar términos, y decide él en qué orden usarlas.

Las comprobaciones automáticas de la revisión final se quedaron. Esas cruzan nombres y referencias, no usan IA, y son las que bloquean la generación de documentos.

### Las opciones de arquitectura son de cada proyecto, no del repositorio

El agente **escribe** las alternativas, no las elige de una lista. Entre dos y tres por dimensión, con su cuándo conviene, cuándo no, tecnologías, archivos a crear, qué probar, su ajuste y las señales que lo sustentan. Se guardan con el proyecto.

Antes había doce recetas fijas en el repositorio. Si un producto necesitaba algo que no estuviera ahí —trabajo sin conexión, tiempo real, un monolito modular—, lo que se recomendaba era la menos mala de doce con una justificación que sonaba hecha a medida.

Lo que no se perdió al soltar el catálogo es la validación. Cada opción de datos declara si es relacional o documental, y las demás con cuáles trabajan. Elegir un backend de documentos sobre una base relacional **sigue bloqueando**: es un hecho comprobable y no dependía de que las opciones estuvieran escritas a mano.

### El ajuste mide el calce, no la calidad

Cada opción lleva un número de 0 a 100 y entre dos y cuatro señales concretas del producto que lo sustentan.

No es una nota de la tecnología: PostgreSQL no vale 95 por ser PostgreSQL. Mide cuántas señales de **este** producto empujan hacia esa opción y cuántas empujan en contra. Un ajuste bajo no es un fracaso, es información: dice que ni la mejor alternativa que se encontró termina de calzar, y que conviene decidir a mano.

Las señales van siempre al lado del número, porque un número solo no se puede discutir. «87» no dice nada hasta que se lee que lo sustentan la regla de unicidad, los tres roles con permisos distintos y lo que el equipo ya sabe hacer.

Tres reglas sobre ese número:

- **El código no se lo cree.** El esquema lo acota a 0–100, y un valor inválido se descarta solo, sin arrastrar la lectura de la etapa entera, que se llevaría también las opciones y lo elegido.
- **Mide lo elegido, no lo recomendado.** Cada alternativa trae su propia nota, así que cambiar de opción no deja esa dimensión sin medir: el total sigue a lo que el equipo decidió.
- **No se mezcla con la compatibilidad.** Que dos opciones no se sostengan juntas es un hecho comprobable y bloquea. El ajuste es un juicio y no bloquea nada. Meterlos en el mismo número borraría la diferencia que organiza toda la aplicación.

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

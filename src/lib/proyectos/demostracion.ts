import { leerEstado, type EstadoProyecto } from "./estado";

/**
 * Proyecto de demostración.
 *
 * Quien abre casAIdea por primera vez se encuentra con la pantalla vacía y no
 * tiene cómo saber qué hace, porque todo lo interesante aparece recién
 * después de recorrer seis etapas. Este proyecto llega completo: se puede
 * entrar, mirar cada etapa, leer las justificaciones y generar los dos
 * documentos sin haber conversado con el modelo.
 *
 * Es una copia por persona y no un proyecto compartido. Así se puede tocar,
 * romper y borrar sin afectar a nadie, y las políticas de la base siguen
 * valiendo igual: cada quien es dueño del suyo.
 *
 * Los datos son inventados. El caso es una biblioteca universitaria porque
 * se entiende sin explicaciones y tiene una regla de negocio de verdad: un
 * estudiante no puede ocupar dos salas a la misma hora.
 */

export const NOMBRE_DEMOSTRACION = "Reserva de salas de estudio (ejemplo)";

export const DESCRIPCION_DEMOSTRACION =
  "Proyecto de ejemplo, con las seis etapas completas. Los datos son inventados: " +
  "sirve para ver cómo queda una especificación terminada sin tener que crearla.";

const ETAPA1 = {
  problema:
    "Las salas de estudio de la biblioteca se piden en papel, en un cuaderno del mesón. " +
    "Nadie sabe qué salas están libres sin ir a preguntar, y es frecuente que dos grupos " +
    "lleguen a la misma sala a la misma hora.",
  contexto:
    "Biblioteca de una universidad con ocho salas de estudio y cerca de 3.000 estudiantes. " +
    "El mesón atiende de 8 a 21 horas y lo opera una persona a la vez.",
  situacionAMejorar:
    "Que un estudiante pueda ver desde su teléfono qué salas quedan libres y reservar una " +
    "sin pasar por el mesón, y que el encargado deje de arbitrar choques entre grupos.",
  tiposDeUsuario: [
    {
      nombre: "Estudiante",
      caracteristicas: "Alumno de pregrado, reserva desde el teléfono entre clases.",
      queEspera: "Encontrar una sala libre y reservarla en menos de un minuto.",
    },
    {
      nombre: "Encargado",
      caracteristicas: "Funcionario del mesón de la biblioteca, atiende presencialmente.",
      queEspera: "Ver la ocupación del día y liberar salas cuando un grupo no llega.",
    },
  ],
  resultadosEsperados: [
    "Ningún grupo llega a una sala que ya está ocupada por otro.",
    "El encargado deja de registrar reservas a mano.",
    "Se puede saber qué salas se usan más y en qué horarios.",
  ],
  dentroDelMvp: [
    "Ver las salas libres por bloque horario",
    "Reservar una sala para un bloque",
    "Cancelar la propia reserva",
    "Que el encargado libere una sala si el grupo no llegó",
  ],
  fueraDelMvp: [
    "Reservas recurrentes todas las semanas",
    "Cobro por uso de salas",
    "Integración con el calendario académico",
  ],
  recorridoPrincipal: [
    "El estudiante entra y ve los bloques del día con las salas libres.",
    "Elige un bloque y una sala.",
    "Confirma la reserva y la ve en su listado.",
    "Llega a la sala y el encargado la ve ocupada en su pantalla.",
  ],
  requisitosFuncionales: [
    "Listar las salas libres de un bloque horario.",
    "Crear una reserva para un estudiante, una sala y un bloque.",
    "Cancelar una reserva propia antes de que empiece el bloque.",
    "Marcar una reserva como no presentada y liberar la sala.",
  ],
  reglasDeNegocio: [
    "Un estudiante no puede tener dos reservas activas en el mismo bloque horario.",
    "Una sala no puede estar reservada dos veces en el mismo bloque.",
    "Solo el encargado puede marcar una reserva como no presentada.",
    "Una reserva se puede cancelar hasta que el bloque empieza, no después.",
  ],
  restriccionesTecnicas: [
    "Tiene que funcionar bien en el teléfono: la mayoría reserva caminando.",
    "La universidad exige iniciar sesión con la cuenta institucional.",
  ],
  integracionesExternas: [
    "Inicio de sesión con la cuenta de la universidad.",
    "Envío de correo para confirmar la reserva.",
  ],
  casosBorde: [
    "Si al crear la reserva falta el bloque o la sala, no se guarda incompleta: se rechaza y se avisa qué falta.",
    "Si alguien intenta reservar un bloque que se acaba de ocupar, no se puede completar y se le muestran los que siguen libres, sin perder lo que eligió.",
    "Si un estudiante intenta marcar una reserva como no presentada, no tiene permisos para eso y la opción ni siquiera le aparece.",
    "Si alguien abre el enlace de una reserva que ya no existe porque fue cancelada, se muestra que no existe en vez de una pantalla en blanco.",
    "Si el bloque horario viene con un formato inválido, se avisa al momento y no al guardar.",
    "Si el servicio de correo no responde, la reserva igual se guarda y el envío se reintenta: no se pierde la reserva por una falla del correo.",
  ],
  completa: true,
};

const ETAPA2 = {
  explicacion:
    "Tres entidades: quién reserva, qué se reserva y la reserva misma. La regla de que " +
    "un estudiante no puede ocupar dos salas a la misma hora vive como restricción de " +
    "unicidad, para que la base la haga cumplir y no dependa del código.",
  entidades: [
    {
      nombre: "Estudiante",
      descripcion: "Quien reserva una sala. Llega desde la cuenta institucional.",
      atributos: [
        {
          nombre: "id",
          tipo: "uuid",
          esClavePrimaria: true,
          referencia: null,
          obligatorio: true,
          unico: true,
          indice: true,
        },
        {
          nombre: "correo",
          tipo: "texto",
          esClavePrimaria: false,
          referencia: null,
          obligatorio: true,
          unico: true,
          indice: true,
        },
        {
          nombre: "nombre",
          tipo: "texto",
          esClavePrimaria: false,
          referencia: null,
          obligatorio: true,
          unico: false,
          indice: false,
        },
      ],
      restricciones: [],
    },
    {
      nombre: "Sala",
      descripcion: "Una sala de estudio de la biblioteca.",
      atributos: [
        {
          nombre: "id",
          tipo: "uuid",
          esClavePrimaria: true,
          referencia: null,
          obligatorio: true,
          unico: true,
          indice: true,
        },
        {
          nombre: "nombre",
          tipo: "texto",
          esClavePrimaria: false,
          referencia: null,
          obligatorio: true,
          unico: true,
          indice: false,
        },
        {
          nombre: "capacidad",
          tipo: "entero",
          esClavePrimaria: false,
          referencia: null,
          obligatorio: true,
          unico: false,
          indice: false,
        },
      ],
      restricciones: [],
    },
    {
      nombre: "Reserva",
      descripcion: "Una sala tomada por un estudiante en un bloque horario.",
      atributos: [
        {
          nombre: "id",
          tipo: "uuid",
          esClavePrimaria: true,
          referencia: null,
          obligatorio: true,
          unico: true,
          indice: true,
        },
        {
          nombre: "estudiante_id",
          tipo: "uuid",
          esClavePrimaria: false,
          referencia: "Estudiante",
          obligatorio: true,
          unico: false,
          indice: true,
        },
        {
          nombre: "sala_id",
          tipo: "uuid",
          esClavePrimaria: false,
          referencia: "Sala",
          obligatorio: true,
          unico: false,
          indice: true,
        },
        {
          nombre: "bloque",
          tipo: "texto",
          esClavePrimaria: false,
          referencia: null,
          obligatorio: true,
          unico: false,
          indice: true,
        },
        {
          nombre: "estado",
          tipo: "texto",
          esClavePrimaria: false,
          referencia: null,
          obligatorio: true,
          unico: false,
          indice: false,
        },
      ],
      restricciones: [
        {
          atributos: ["estudiante_id", "bloque"],
          descripcion: "Un estudiante no puede tener dos reservas en el mismo bloque.",
        },
        {
          atributos: ["sala_id", "bloque"],
          descripcion: "Una sala no puede estar reservada dos veces en el mismo bloque.",
        },
      ],
    },
  ],
  relaciones: [
    {
      desde: "Estudiante",
      hacia: "Reserva",
      cardinalidad: "1-N" as const,
      descripcion: "Un estudiante puede tener varias reservas, en bloques distintos.",
    },
    {
      desde: "Sala",
      hacia: "Reserva",
      cardinalidad: "1-N" as const,
      descripcion: "Una sala se reserva muchas veces a lo largo del día.",
    },
  ],
  aprobado: true,
};

function parametro(nombre: string, tipo: string, descripcion: string) {
  return { nombre, tipo, obligatorio: true, descripcion };
}

const ETAPA3 = {
  notas:
    "Todo pide sesión. El 401 es no haber iniciado sesión; el 403 es haberla iniciado " +
    "y no tener el rol que la operación necesita.",
  endpoints: [
    {
      metodo: "GET" as const,
      ruta: "/salas/disponibles",
      operacion: "Listar las salas libres de un bloque horario",
      entidad: "Sala",
      requiereAutenticacion: true,
      rolesPermitidos: ["Estudiante", "Encargado"],
      parametrosRuta: [],
      parametrosConsulta: [parametro("bloque", "texto", "Bloque horario, por ejemplo 2026-11-24T10:00")],
      cabeceras: [parametro("Authorization", "texto", "Token de sesión")],
      cuerpo: [],
      respuestas: [
        { codigo: 200, descripcion: "Salas libres en ese bloque" },
        { codigo: 400, descripcion: "El bloque viene con formato inválido" },
        { codigo: 401, descripcion: "Sin sesión iniciada" },
      ],
    },
    {
      metodo: "POST" as const,
      ruta: "/reservas",
      operacion: "Reservar una sala para un bloque",
      entidad: "Reserva",
      requiereAutenticacion: true,
      rolesPermitidos: ["Estudiante"],
      parametrosRuta: [],
      parametrosConsulta: [],
      cabeceras: [parametro("Authorization", "texto", "Token de sesión")],
      cuerpo: [
        parametro("sala_id", "uuid", "Sala que se quiere reservar"),
        parametro("bloque", "texto", "Bloque horario"),
      ],
      respuestas: [
        { codigo: 201, descripcion: "Reserva creada" },
        { codigo: 400, descripcion: "Faltan datos o el bloque es inválido" },
        { codigo: 401, descripcion: "Sin sesión iniciada" },
        { codigo: 409, descripcion: "La sala ya está tomada o el estudiante ya reservó ese bloque" },
      ],
    },
    {
      metodo: "GET" as const,
      ruta: "/estudiantes/yo",
      operacion: "Ver los datos del estudiante conectado",
      entidad: "Estudiante",
      requiereAutenticacion: true,
      rolesPermitidos: ["Estudiante"],
      parametrosRuta: [],
      parametrosConsulta: [],
      cabeceras: [parametro("Authorization", "texto", "Token de sesión")],
      cuerpo: [],
      respuestas: [
        { codigo: 200, descripcion: "Nombre y correo del estudiante" },
        { codigo: 401, descripcion: "Sin sesión iniciada" },
      ],
    },
    {
      metodo: "GET" as const,
      ruta: "/reservas",
      operacion: "Listar las reservas propias",
      entidad: "Reserva",
      requiereAutenticacion: true,
      rolesPermitidos: ["Estudiante"],
      parametrosRuta: [],
      parametrosConsulta: [],
      cabeceras: [parametro("Authorization", "texto", "Token de sesión")],
      cuerpo: [],
      respuestas: [
        { codigo: 200, descripcion: "Reservas del estudiante" },
        { codigo: 401, descripcion: "Sin sesión iniciada" },
      ],
    },
    {
      metodo: "DELETE" as const,
      ruta: "/reservas/{id}",
      operacion: "Cancelar una reserva propia antes de que empiece el bloque",
      entidad: "Reserva",
      requiereAutenticacion: true,
      rolesPermitidos: ["Estudiante"],
      parametrosRuta: [parametro("id", "uuid", "Reserva a cancelar")],
      parametrosConsulta: [],
      cabeceras: [parametro("Authorization", "texto", "Token de sesión")],
      cuerpo: [],
      respuestas: [
        { codigo: 204, descripcion: "Reserva cancelada" },
        { codigo: 401, descripcion: "Sin sesión iniciada" },
        { codigo: 403, descripcion: "La reserva es de otra persona" },
        { codigo: 404, descripcion: "La reserva no existe" },
        { codigo: 409, descripcion: "El bloque ya empezó" },
      ],
    },
    {
      metodo: "GET" as const,
      ruta: "/ocupacion",
      operacion: "Ver la ocupación de todas las salas del día",
      entidad: "Reserva",
      requiereAutenticacion: true,
      rolesPermitidos: ["Encargado"],
      parametrosRuta: [],
      parametrosConsulta: [parametro("fecha", "texto", "Día que se quiere mirar")],
      cabeceras: [parametro("Authorization", "texto", "Token de sesión")],
      cuerpo: [],
      respuestas: [
        { codigo: 200, descripcion: "Ocupación del día" },
        { codigo: 401, descripcion: "Sin sesión iniciada" },
        { codigo: 403, descripcion: "Solo el encargado ve la ocupación completa" },
      ],
    },
    {
      metodo: "PATCH" as const,
      ruta: "/reservas/{id}/no-presentado",
      operacion: "Marcar una reserva como no presentada y liberar la sala",
      entidad: "Reserva",
      requiereAutenticacion: true,
      rolesPermitidos: ["Encargado"],
      parametrosRuta: [parametro("id", "uuid", "Reserva que nadie ocupó")],
      parametrosConsulta: [],
      cabeceras: [parametro("Authorization", "texto", "Token de sesión")],
      cuerpo: [],
      respuestas: [
        { codigo: 200, descripcion: "Sala liberada" },
        { codigo: 401, descripcion: "Sin sesión iniciada" },
        { codigo: 403, descripcion: "Solo el encargado puede marcarla" },
        { codigo: 404, descripcion: "La reserva no existe" },
      ],
    },
  ],
  aprobado: true,
};

const ETAPA4 = {
  pantallas: [
    {
      nombre: "Salas libres",
      proposito: "Ver qué salas quedan libres en cada bloque del día y elegir una.",
      esInicio: true,
      rolesQueLaVen: ["Estudiante"],
      elementos: [
        { nombre: "Bloques del día", tipo: "lista" as const, descripcion: "Un bloque por hora" },
        { nombre: "Salas libres", tipo: "lista" as const, descripcion: "Salas del bloque elegido" },
        { nombre: "Reservar", tipo: "accion" as const, descripcion: "Toma la sala elegida" },
      ],
      endpoints: ["GET /salas/disponibles", "POST /reservas"],
    },
    {
      nombre: "Mis reservas",
      proposito: "Ver las reservas propias y cancelar la que ya no se va a usar.",
      esInicio: false,
      rolesQueLaVen: ["Estudiante"],
      elementos: [
        { nombre: "Tu nombre", tipo: "dato" as const, descripcion: "Con quién está la sesión" },
        { nombre: "Reservas", tipo: "lista" as const, descripcion: "Las del estudiante" },
        { nombre: "Cancelar", tipo: "accion" as const, descripcion: "Libera la sala" },
      ],
      endpoints: ["GET /estudiantes/yo", "GET /reservas", "DELETE /reservas/{id}"],
    },
    {
      nombre: "Ocupación del día",
      proposito: "Ver todas las salas y quién las tiene, para atender en el mesón.",
      esInicio: false,
      rolesQueLaVen: ["Encargado"],
      elementos: [
        { nombre: "Salas por bloque", tipo: "lista" as const, descripcion: "Ocupación completa" },
        { nombre: "Marcar no presentado", tipo: "accion" as const, descripcion: "Libera la sala" },
      ],
      endpoints: ["GET /ocupacion", "PATCH /reservas/{id}/no-presentado"],
    },
  ],
  navegacion: [
    { desde: "Salas libres", hacia: "Mis reservas", accion: "Tras confirmar una reserva" },
    { desde: "Mis reservas", hacia: "Salas libres", accion: "Reservar otra" },
  ],
  aprobado: true,
};

/**
 * Las opciones de arquitectura que el arquitecto propuso para la demo.
 *
 * Están escritas a mano porque el proyecto de demostración no llama al
 * modelo: tiene que abrirse sin gastar nada y verse siempre igual. En un
 * proyecto de verdad las escribe el agente, y por eso son distintas en cada
 * uno.
 */
const OPCIONES_ARQUITECTURA = [
  {
    id: "datos-postgres",
    dimension: "datos" as const,
    nombre: "PostgreSQL administrado",
    descripcion:
      "Base relacional con migraciones versionadas, en una plataforma que la opera por ti.",
    usarCuando:
      "Hay reglas que no se pueden romper y conviene que las haga cumplir la propia base.",
    evitarCuando: "El esquema todavía cambia a diario y nadie quiere escribir migraciones.",
    familia: "relacional" as const,
    ajuste: 94,
    senales: [
      "Una sala no se reserva dos veces en el mismo bloque",
      "Un estudiante no ocupa dos salas a la misma hora",
      "Tres entidades estables, el esquema no va a moverse mucho",
    ],
    recomendada: true,
    porQueEstaYNoOtra:
      "Las dos reglas que sostienen el producto son restricciones de unicidad sobre " +
      "combinaciones de columnas, y una base relacional las hace cumplir ella misma. " +
      "Con SQLite en archivo el respaldo sería copiar un archivo desde un servidor que " +
      "nadie vigila, y dos reservas simultáneas desde el teléfono podrían colarse.",
    tecnologias: [
      { nombre: "PostgreSQL", responsabilidad: "Motor de base de datos" },
      { nombre: "Migraciones", responsabilidad: "Cada cambio de esquema queda versionado" },
      {
        nombre: "Restricciones de unicidad",
        responsabilidad: "La regla de sala y bloque la hace cumplir la base",
      },
    ],
    archivos: [
      "supabase/migrations/0001_salas_y_reservas.sql",
      "supabase/migrations/0002_unicidad_sala_bloque.sql",
    ],
    calidad: [
      "Que dos reservas de la misma sala y bloque no entren",
      "Que el respaldo se pueda restaurar en una base vacía",
    ],
  },
  {
    id: "datos-sqlite",
    dimension: "datos" as const,
    nombre: "SQLite en archivo",
    descripcion: "Una base relacional que vive en un archivo junto a la aplicación.",
    usarCuando: "Un solo proceso escribe y el volumen es chico.",
    evitarCuando: "Varias personas reservan a la vez desde el teléfono.",
    familia: "relacional" as const,
    ajuste: 48,
    senales: [
      "Los estudiantes reservan desde el teléfono al mismo tiempo",
      "El respaldo quedaría en manos de quien atiende el mesón",
    ],
    tecnologias: [{ nombre: "SQLite", responsabilidad: "Motor en archivo" }],
    archivos: ["datos/reservas.db"],
    calidad: ["Que dos escrituras simultáneas no se pisen"],
  },
  {
    id: "backend-next",
    dimension: "backend" as const,
    nombre: "Next.js con acciones de servidor",
    descripcion: "La interfaz y la lógica en el mismo proyecto, sin una API aparte.",
    usarCuando: "Hay una sola aplicación web y un equipo chico que la mantiene.",
    evitarCuando: "Hay otros clientes que van a consumir la misma API.",
    ajuste: 88,
    senales: [
      "Una sola aplicación web para dos roles",
      "Equipo de tres personas",
      "No hay ningún otro cliente que consuma la API",
    ],
    recomendada: true,
    porQueEstaYNoOtra:
      "Separar la API en un proyecto aparte obligaría a sostener dos despliegues y un " +
      "contrato entre ellos sin que exista nadie más que lo consuma.",
    tecnologias: [
      { nombre: "Next.js", responsabilidad: "Rutas, renderizado y acciones de servidor" },
      { nombre: "TypeScript", responsabilidad: "Tipos compartidos entre pantalla y servidor" },
      { nombre: "Zod", responsabilidad: "Validación de todo lo que entra" },
    ],
    archivos: ["src/app/", "src/lib/reservas/", "src/lib/salas/"],
    calidad: ["Las reglas de reserva, sin levantar la base"],
  },
  {
    id: "backend-api-aparte",
    dimension: "backend" as const,
    nombre: "API REST en un proyecto aparte",
    descripcion: "Un servicio independiente que la interfaz consume por HTTP.",
    usarCuando: "Habrá más de un cliente, o equipos distintos para interfaz y servidor.",
    evitarCuando: "Un equipo chico tendría que mantener dos despliegues.",
    ajuste: 52,
    senales: [
      "No hay un segundo cliente previsto en el MVP",
      "Tres personas para todo el proyecto",
    ],
    tecnologias: [{ nombre: "Express", responsabilidad: "Rutas y middleware" }],
    archivos: ["api/", "web/"],
    calidad: ["El contrato entre los dos proyectos"],
  },
  {
    id: "frontend-next",
    dimension: "frontend" as const,
    nombre: "Next.js App Router",
    descripcion: "Pantallas renderizadas en el servidor, con el mínimo de código en el cliente.",
    usarCuando: "La primera pantalla tiene que abrir rápido y con poca señal.",
    evitarCuando: "La aplicación es casi toda interacción sin recargas.",
    ajuste: 90,
    senales: [
      "Los estudiantes reservan desde el teléfono caminando entre clases",
      "La pantalla de salas libres es lo primero que se abre",
    ],
    recomendada: true,
    porQueEstaYNoOtra:
      "Con React y Vite la primera lista de salas necesitaría una ida y vuelta extra " +
      "después de cargar la página, que es justo lo que no sobra caminando entre clases.",
    tecnologias: [
      { nombre: "React", responsabilidad: "Componentes" },
      { nombre: "Tailwind", responsabilidad: "Estilos" },
    ],
    archivos: ["src/app/salas/", "src/app/mis-reservas/"],
    calidad: ["Que reservar y cancelar funcionen de punta a punta"],
  },
  {
    id: "frontend-react-vite",
    dimension: "frontend" as const,
    nombre: "React con Vite",
    descripcion: "Una aplicación que se arma entera en el navegador.",
    usarCuando: "La interfaz es muy interactiva y el servidor solo entrega datos.",
    evitarCuando: "La primera pantalla tiene que verse rápido con mala señal.",
    ajuste: 58,
    senales: ["La primera carga pesa más", "No hay interacción compleja en el MVP"],
    tecnologias: [{ nombre: "Vite", responsabilidad: "Empaquetado y servidor de desarrollo" }],
    archivos: ["src/paginas/", "src/componentes/"],
    calidad: ["Que la aplicación cargue sin sesión y redirija"],
  },
  {
    id: "operacion-administrada",
    dimension: "operacion" as const,
    nombre: "Plataforma administrada",
    descripcion: "Despliegue continuo desde el repositorio, sin servidores que vigilar.",
    usarCuando: "No hay equipo de infraestructura.",
    evitarCuando: "Los datos no pueden salir de la institución.",
    ajuste: 86,
    senales: [
      "La biblioteca no tiene equipo de infraestructura",
      "El encargado atiende el mesón, no servidores",
    ],
    recomendada: true,
    porQueEstaYNoOtra:
      "Con contenedores propios, una caída un lunes por la mañana dejaría el mesón sin " +
      "saber qué salas están tomadas y sin nadie a quien llamar.",
    tecnologias: [
      { nombre: "Despliegue continuo", responsabilidad: "Cada cambio en la rama sale solo" },
      { nombre: "Respaldos automáticos", responsabilidad: "Copia diaria de la base" },
    ],
    archivos: [".github/workflows/ci.yml"],
    calidad: ["Que el despliegue falle si las pruebas fallan"],
  },
  {
    id: "operacion-contenedores",
    dimension: "operacion" as const,
    nombre: "Contenedores en un servidor propio",
    descripcion: "Docker Compose en una máquina de la universidad.",
    usarCuando: "Los datos tienen que quedarse dentro de la institución.",
    evitarCuando: "Nadie va a vigilar ese servidor.",
    ajuste: 44,
    senales: [
      "No hay nadie que atienda una caída",
      "Los datos de reservas no tienen exigencia de residencia",
    ],
    tecnologias: [{ nombre: "Docker Compose", responsabilidad: "Levanta la base y la app" }],
    archivos: ["docker-compose.yml"],
    calidad: ["Que el respaldo se pueda restaurar"],
  },
];

const ETAPA5 = {
  opciones: OPCIONES_ARQUITECTURA,
  recomendadas: {
    datos: "datos-postgres",
    backend: "backend-next",
    frontend: "frontend-next",
    operacion: "operacion-administrada",
  },
  justificaciones: {
    datos:
      "Las dos reglas que sostienen el producto, que un estudiante no ocupe dos salas a " +
      "la misma hora y que una sala no se reserve dos veces, son restricciones de " +
      "unicidad sobre combinaciones de columnas. Una base relacional las hace cumplir " +
      "ella misma; con una documental quedarían solo en el código y dos reservas " +
      "simultáneas desde el teléfono podrían colarse.",
    backend:
      "Es una sola aplicación web para dos roles, mantenida por un equipo chico. Separar " +
      "la API en un proyecto aparte obligaría a sostener dos despliegues y un contrato " +
      "entre ellos sin que exista ningún otro cliente que lo justifique.",
    frontend:
      "Los estudiantes reservan desde el teléfono caminando entre clases, así que la " +
      "pantalla de salas libres tiene que abrir rápido y con poca señal. El mismo " +
      "proyecto sirve la interfaz y los datos, sin una ida y vuelta extra para pintar " +
      "la primera lista.",
    operacion:
      "La biblioteca no tiene equipo de infraestructura: el encargado atiende el mesón. " +
      "Una plataforma administrada evita que alguien tenga que vigilar servidores, y si " +
      "se eligiera operar en servidores propios, una caída un lunes por la mañana " +
      "dejaría el mesón sin saber qué salas están tomadas.",
  },
  seleccion: {
    datos: "datos-postgres",
    backend: "backend-next",
    frontend: "frontend-next",
    operacion: "operacion-administrada",
  },
  aprobado: true,
};

const ETAPA6 = {
  marco: "Vitest y Playwright",
  comando: "npm test && npm run test:e2e",
  ubicacion: "Las unitarias junto al código, con extensión .test.ts. Las funcionales en e2e/.",
  opciones: [
    {
      nombre: "Vitest y Playwright",
      porQue: "Vitest corre rápido sobre el mismo proyecto y Playwright cubre el recorrido en el navegador.",
      recomendada: true,
    },
    {
      nombre: "Jest y Cypress",
      porQue: "Más conocidos, pero Jest necesita más configuración y Cypress es más lento en CI.",
      recomendada: false,
    },
  ],
  casos: [
    {
      tipo: "unitaria" as const,
      titulo: "Rechaza un bloque horario con formato inválido",
      queVerifica: "La validación del bloque devuelve error antes de tocar la base.",
      porQue: "El bloque llega desde el teléfono y es el dato que más se escribe mal.",
      endpoint: null,
    },
    {
      tipo: "integracion" as const,
      titulo: "Rechaza con 409 una segunda reserva del mismo estudiante en el mismo bloque",
      queVerifica: "La segunda petición responde 409 y no crea la reserva.",
      porQue: "Es la regla que evita que un grupo bloquee dos salas a la vez.",
      endpoint: "POST /reservas",
    },
    {
      tipo: "integracion" as const,
      titulo: "Rechaza con 409 una sala ya tomada en ese bloque",
      queVerifica: "La sala ocupada no se puede volver a reservar.",
      porQue: "Es el choque que hoy se resuelve discutiendo en la puerta de la sala.",
      endpoint: "POST /reservas",
    },
    {
      tipo: "integracion" as const,
      titulo: "Un estudiante no puede marcar una reserva como no presentada",
      queVerifica: "Responde 403 y la reserva queda igual.",
      porQue: "Distingue no tener sesión de no tener el rol, que es lo que pide el enunciado.",
      endpoint: "PATCH /reservas/{id}/no-presentado",
    },
    {
      tipo: "integracion" as const,
      titulo: "Cancelar una reserva ajena responde 403",
      queVerifica: "Solo quien reservó puede cancelar.",
      porQue: "El identificador de la reserva viaja en la URL y es fácil de cambiar a mano.",
      endpoint: "DELETE /reservas/{id}",
    },
    {
      tipo: "integracion" as const,
      titulo: "Listar salas libres excluye las ya reservadas",
      queVerifica: "Una sala con reserva en ese bloque no aparece en la lista.",
      porQue: "Si apareciera, el estudiante elegiría una sala que va a rebotar al confirmar.",
      endpoint: "GET /salas/disponibles",
    },
    {
      tipo: "integracion" as const,
      titulo: "El listado propio solo trae las reservas del estudiante conectado",
      queVerifica: "No devuelve reservas de otras personas.",
      porQue: "Saber quién ocupa cada sala es dato de otra persona.",
      endpoint: "GET /reservas",
    },
    {
      tipo: "integracion" as const,
      titulo: "La ocupación del día es solo para el encargado",
      queVerifica: "Un estudiante recibe 403.",
      porQue: "La vista completa muestra los nombres de todos los que reservaron.",
      endpoint: "GET /ocupacion",
    },
    {
      tipo: "e2e" as const,
      titulo: "Un estudiante ve salas libres, reserva y la encuentra en su listado",
      queVerifica: "El recorrido principal completo, de punta a punta.",
      porQue: "Es lo que hace un estudiante cada vez que entra.",
      endpoint: null,
    },
    {
      tipo: "e2e" as const,
      titulo: "El encargado libera una sala y vuelve a aparecer disponible",
      queVerifica: "Tras marcar no presentado, la sala se puede reservar de nuevo.",
      porQue: "Es lo que el encargado hace cuando un grupo no llega.",
      endpoint: null,
    },
  ],
  datos: [
    {
      entidad: "Estudiante",
      nota: "Dos estudiantes, para poder probar que nadie ve las reservas del otro.",
      filas: [
        { id: "est-1", correo: "ana.soto@ejemplo.cl", nombre: "Ana Soto" },
        { id: "est-2", correo: "luis.vega@ejemplo.cl", nombre: "Luis Vega" },
      ],
    },
    {
      entidad: "Sala",
      nota: "Tres salas de distinto tamaño, para ver el listado con variedad.",
      filas: [
        { id: "sala-1", nombre: "Sala 1", capacidad: "4" },
        { id: "sala-2", nombre: "Sala 2", capacidad: "6" },
        { id: "sala-3", nombre: "Sala 3", capacidad: "10" },
      ],
    },
    {
      entidad: "Reserva",
      nota: "Dos reservas en bloques distintos: dejan ver el listado propio y la ocupación.",
      filas: [
        {
          id: "res-1",
          estudiante_id: "est-1",
          sala_id: "sala-1",
          bloque: "2026-11-24T10:00",
          estado: "activa",
        },
        {
          id: "res-2",
          estudiante_id: "est-2",
          sala_id: "sala-2",
          bloque: "2026-11-24T11:00",
          estado: "activa",
        },
      ],
    },
  ],
  aprobado: true,
};

/**
 * El estado completo del proyecto de ejemplo.
 *
 * Pasa por `leerEstado` para que lo validen los mismos esquemas que el resto:
 * si alguna vez un esquema cambia y este ejemplo deja de calzar, se nota aquí
 * y no en la pantalla de alguien.
 */
export function estadoDeDemostracion(): EstadoProyecto {
  return leerEstado({
    etapa1: ETAPA1,
    etapa2: ETAPA2,
    etapa3: ETAPA3,
    etapa4: ETAPA4,
    etapa5: ETAPA5,
    etapa6: ETAPA6,
    bloqueantes: [],
    conversacion: [
      {
        rol: "usuario",
        contenido:
          "Quiero algo para que los estudiantes reserven las salas de estudio de la biblioteca.",
        fecha: "2026-11-24T09:00:00.000Z",
      },
      {
        rol: "asistente",
        contenido:
          "¿Qué pasa hoy cuando dos grupos quieren la misma sala a la misma hora?",
        fecha: "2026-11-24T09:00:30.000Z",
      },
    ],
  });
}

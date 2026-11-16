import { esquemaReceta, type Receta } from "./etapa5";

/**
 * Catálogo de recetas de arquitectura.
 *
 * Vive en código y no en la base de datos a propósito: es conocimiento del
 * equipo, no datos de un proyecto. Cada receta dice cuándo conviene y cuándo
 * no, porque una lista de tecnologías sin esa parte no ayuda a decidir nada.
 */

const RECETAS: unknown[] = [
  {
    id: "datos-postgres",
    dimension: "datos",
    nombre: "PostgreSQL relacional",
    descripcion: "Datos con reglas que la base hace cumplir por su cuenta.",
    usarCuando:
      "Hay reglas de negocio que no se pueden romper: combinaciones que no se repiten, relaciones obligatorias, totales que deben cuadrar.",
    evitarCuando:
      "El esquema todavía cambia cada semana y nadie sabe qué campos van a existir.",
    familia: "relacional",
    tecnologias: [
      { nombre: "PostgreSQL", responsabilidad: "Motor de base de datos" },
      { nombre: "Migraciones", responsabilidad: "Cada cambio de esquema queda versionado" },
      { nombre: "Índices", responsabilidad: "Las búsquedas frecuentes no recorren la tabla entera" },
      {
        nombre: "Restricciones de unicidad",
        responsabilidad: "Las reglas del negocio viven en la base, no solo en el código",
      },
      { nombre: "Respaldos", responsabilidad: "Copia periódica y prueba de restauración" },
    ],
    archivos: [
      "base-de-datos/",
      "├── migraciones/",
      "├── semillas/",
      "├── indices/",
      "└── README.md",
    ],
    calidad: [
      "Cada restricción de unicidad del modelo tiene su índice en la base",
      "Las migraciones corren de cero y también sobre datos existentes",
      "El respaldo se restaura en un entorno limpio al menos una vez",
    ],
  },
  {
    id: "datos-mongodb",
    dimension: "datos",
    nombre: "MongoDB documental",
    descripcion: "Documentos flexibles cuando el esquema todavía se está descubriendo.",
    usarCuando:
      "El contenido de cada registro varía, o el producto está en exploración y el modelo cambia seguido.",
    evitarCuando:
      "El negocio depende de cruces entre entidades o de que la base impida combinaciones repetidas.",
    familia: "documental",
    tecnologias: [
      { nombre: "MongoDB", responsabilidad: "Motor de base de datos" },
      {
        nombre: "Validación de esquema",
        responsabilidad: "Lo que la base sí exige, documento por documento",
      },
      { nombre: "Índices", responsabilidad: "Búsquedas y unicidad por combinación de campos" },
      { nombre: "Respaldos", responsabilidad: "Copia periódica y prueba de restauración" },
    ],
    archivos: ["base-de-datos/", "├── esquemas/", "├── indices/", "├── semillas/", "└── README.md"],
    calidad: [
      "Cada regla de unicidad está como índice único compuesto",
      "La validación de esquema rechaza un documento incompleto",
    ],
  },
  {
    id: "datos-sqlite",
    dimension: "datos",
    nombre: "SQLite en archivo",
    descripcion: "Una base relacional entera en un archivo, sin servidor que administrar.",
    usarCuando:
      "Es un MVP, una demo o una herramienta interna con un solo servidor y poca escritura simultánea.",
    evitarCuando: "Varios procesos escriben al mismo tiempo, o hace falta crecer a más de una máquina.",
    familia: "relacional",
    tecnologias: [
      { nombre: "SQLite", responsabilidad: "Motor en archivo" },
      { nombre: "Migraciones", responsabilidad: "Cambios de esquema versionados" },
      { nombre: "Respaldo por copia", responsabilidad: "El respaldo es copiar el archivo" },
    ],
    archivos: ["base-de-datos/", "├── migraciones/", "├── datos.sqlite", "└── README.md"],
    calidad: [
      "El archivo de base no se versiona en el repositorio",
      "Hay una prueba que corre las migraciones desde cero",
    ],
  },

  {
    id: "backend-next",
    dimension: "backend",
    nombre: "Next.js con acciones de servidor",
    descripcion: "El mismo proyecto atiende las pantallas y la lógica, sin API aparte.",
    usarCuando:
      "El frontend es web y el equipo es chico: un solo despliegue, un solo lenguaje, sin mantener dos proyectos.",
    evitarCuando:
      "Hay más de un cliente consumiendo la misma lógica, como una aplicación móvil nativa.",
    familiasDeDatos: [],
    tecnologias: [
      { nombre: "Next.js", responsabilidad: "Rutas, renderizado y acciones de servidor" },
      { nombre: "TypeScript", responsabilidad: "Tipos compartidos entre pantalla y servidor" },
      { nombre: "Zod", responsabilidad: "Validación de todo lo que entra" },
      { nombre: "Vitest", responsabilidad: "Pruebas de la lógica de negocio" },
    ],
    archivos: ["src/", "├── app/", "├── lib/", "│   ├── acciones/", "│   └── dominio/", "└── test/"],
    calidad: [
      "Toda acción de servidor valida su entrada antes de tocar la base",
      "Los permisos se verifican en el servidor, nunca solo en la pantalla",
    ],
  },
  {
    id: "backend-django",
    dimension: "backend",
    nombre: "Python + Django REST Framework",
    descripcion: "API de negocio con permisos, serialización y panel de administración.",
    usarCuando:
      "Hay varios roles con permisos distintos y alguien va a necesitar un panel para administrar datos desde el primer día.",
    evitarCuando: "El equipo no escribe Python, o el producto es una pantalla sin API.",
    familiasDeDatos: ["relacional"],
    tecnologias: [
      { nombre: "Django", responsabilidad: "Modelo, migraciones y administración" },
      { nombre: "Django REST Framework", responsabilidad: "Endpoints, serialización y permisos" },
      { nombre: "SimpleJWT", responsabilidad: "Autenticación por token" },
      { nombre: "pytest", responsabilidad: "Pruebas" },
    ],
    archivos: [
      "backend/",
      "├── manage.py",
      "├── aplicaciones/",
      "│   ├── modelos/",
      "│   ├── serializadores/",
      "│   └── permisos/",
      "└── pruebas/",
    ],
    calidad: [
      "Cada endpoint declara qué rol puede usarlo, y hay una prueba que lo verifica",
      "Las migraciones están en el repositorio y corren en orden",
    ],
  },
  {
    id: "backend-express-mongo",
    dimension: "backend",
    nombre: "Node.js + Express sobre documentos",
    descripcion: "API separada en TypeScript, pensada para una base documental.",
    usarCuando: "Varios clientes consumen la misma API y los datos son documentos que cambian de forma.",
    evitarCuando: "La base es relacional: el mapeo documental sobra y estorba.",
    familiasDeDatos: ["documental"],
    tecnologias: [
      { nombre: "Express", responsabilidad: "Rutas y middleware" },
      { nombre: "TypeScript", responsabilidad: "Tipos del dominio" },
      { nombre: "Mongoose", responsabilidad: "Esquemas y acceso a MongoDB" },
      { nombre: "Zod", responsabilidad: "Validación de entrada" },
    ],
    archivos: [
      "backend/",
      "├── src/",
      "│   ├── rutas/",
      "│   ├── dominio/",
      "│   └── esquemas/",
      "└── test/",
    ],
    calidad: [
      "Cada ruta valida su cuerpo antes de llegar al dominio",
      "Los códigos de error no se confunden: 401, 403, 404, 409 y 422 significan cosas distintas",
    ],
  },

  {
    id: "frontend-next",
    dimension: "frontend",
    nombre: "Next.js App Router",
    descripcion: "Aplicación web con renderizado de servidor y rutas por archivos.",
    usarCuando:
      "Es un portal web, hay contenido público que conviene que cargue rápido, o el backend ya es Next.",
    evitarCuando: "El producto es principalmente una aplicación móvil.",
    familiasDeDatos: [],
    tecnologias: [
      { nombre: "Next.js", responsabilidad: "Rutas y renderizado" },
      { nombre: "React", responsabilidad: "Componentes" },
      { nombre: "Tailwind", responsabilidad: "Estilos" },
      { nombre: "Playwright", responsabilidad: "Pruebas de los recorridos principales" },
    ],
    archivos: ["src/app/", "├── (publico)/", "├── (privado)/", "└── componentes/"],
    calidad: [
      "El recorrido principal tiene una prueba de punta a punta",
      "Cada pantalla se ve distinta según el rol de quien entra",
    ],
  },
  {
    id: "frontend-react-vite",
    dimension: "frontend",
    nombre: "React + Vite",
    descripcion: "Aplicación de una sola página, liviana y separada del backend.",
    usarCuando: "Es una herramienta interna detrás de un login, que nadie necesita encontrar en Google.",
    evitarCuando: "Hay contenido público que tiene que aparecer en buscadores.",
    familiasDeDatos: [],
    tecnologias: [
      { nombre: "React", responsabilidad: "Componentes" },
      { nombre: "Vite", responsabilidad: "Construcción y desarrollo" },
      { nombre: "TanStack Query", responsabilidad: "Datos del servidor y su caché" },
      { nombre: "Vitest", responsabilidad: "Pruebas" },
    ],
    archivos: ["src/", "├── paginas/", "├── componentes/", "└── servicios/"],
    calidad: [
      "Los estados de carga y error están en pantalla, no solo el caso feliz",
      "La sesión caducada devuelve al login sin dejar la pantalla a medias",
    ],
  },
  {
    id: "frontend-flutter",
    dimension: "frontend",
    nombre: "Flutter multiplataforma",
    descripcion: "Una sola interfaz para móvil, web y escritorio.",
    usarCuando: "Hay gente usando el producto en terreno desde el celular y también desde un computador.",
    evitarCuando: "El equipo no escribe Dart, o todo el uso es web desde una oficina.",
    familiasDeDatos: [],
    tecnologias: [
      { nombre: "Flutter", responsabilidad: "Interfaz" },
      { nombre: "Dart", responsabilidad: "Lenguaje" },
      { nombre: "Riverpod", responsabilidad: "Estado de la aplicación" },
    ],
    archivos: ["lib/", "├── pantallas/", "├── widgets/", "└── servicios/"],
    calidad: [
      "La aplicación se prueba en un teléfono real, no solo en el emulador",
      "Se decide qué pasa sin conexión antes de construir, no después",
    ],
  },

  {
    id: "operacion-compose",
    dimension: "operacion",
    nombre: "Contenedores con Docker Compose",
    descripcion: "Entorno reproducible que corre igual en el computador y en el servidor.",
    usarCuando:
      "Hay que desplegar en infraestructura propia, o el proyecto tiene varias piezas que levantar juntas.",
    evitarCuando: "Es una sola aplicación web y nadie va a administrar un servidor.",
    familiasDeDatos: [],
    tecnologias: [
      { nombre: "Docker", responsabilidad: "Imagen de cada pieza" },
      { nombre: "Docker Compose", responsabilidad: "Levantar todo junto" },
      { nombre: "Healthchecks", responsabilidad: "Saber si una pieza quedó arriba de verdad" },
      { nombre: "Variables de entorno", responsabilidad: "La configuración no vive en el código" },
      { nombre: "CI/CD", responsabilidad: "Pruebas y despliegue automáticos" },
    ],
    archivos: [
      "ops/",
      "├── Dockerfile",
      "├── docker-compose.yml",
      "├── entornos/",
      "│   └── ejemplo.env",
      "└── README.md",
    ],
    calidad: [
      "El proyecto levanta de cero con un comando y lo que dice el README",
      "Ningún secreto está en el repositorio: hay un archivo de ejemplo sin valores",
      "El despliegue se puede revertir a la versión anterior",
    ],
  },
  {
    id: "operacion-administrada",
    dimension: "operacion",
    nombre: "Plataforma administrada",
    descripcion: "Alguien más se hace cargo del servidor, la base y los certificados.",
    usarCuando: "El equipo es chico y prefiere escribir producto antes que administrar infraestructura.",
    evitarCuando: "Hay una exigencia de que los datos vivan en una infraestructura determinada.",
    familiasDeDatos: [],
    tecnologias: [
      {
        nombre: "Despliegue administrado",
        responsabilidad: "Construcción y publicación en cada cambio",
      },
      {
        nombre: "Base de datos gestionada",
        responsabilidad: "Respaldos y actualizaciones incluidos",
      },
      { nombre: "Variables de entorno", responsabilidad: "Configuración por ambiente" },
      { nombre: "CI/CD", responsabilidad: "Las pruebas bloquean el despliegue" },
    ],
    archivos: ["ops/", "├── entornos/", "│   └── ejemplo.env", "└── README.md"],
    calidad: [
      "Hay un ambiente de prueba separado del de producción",
      "Una prueba rota impide desplegar",
    ],
  },
  {
    id: "operacion-observable",
    dimension: "operacion",
    nombre: "Servicios observables",
    descripcion: "Contenedores con métricas, trazas y registros estructurados desde el principio.",
    usarCuando:
      "El producto es crítico para quien lo usa y hay que poder explicar qué pasó cuando algo falla.",
    evitarCuando: "Es un MVP sin usuarios todavía: agrega trabajo sin nadie a quien responderle.",
    familiasDeDatos: [],
    tecnologias: [
      { nombre: "Docker", responsabilidad: "Empaquetado" },
      { nombre: "OpenTelemetry", responsabilidad: "Trazas y métricas" },
      {
        nombre: "Registros estructurados",
        responsabilidad: "Buscar por campos y no por texto suelto",
      },
      { nombre: "Alertas", responsabilidad: "Avisar antes de que reclame un usuario" },
    ],
    archivos: ["ops/", "├── contenedores/", "├── observabilidad/", "├── entornos/", "└── README.md"],
    calidad: [
      "Un error en producción se puede seguir desde la pantalla hasta la base",
      "Los registros no contienen datos personales ni secretos",
    ],
  },
];

export const CATALOGO: Receta[] = RECETAS.map((receta) => esquemaReceta.parse(receta));

export function recetasDe(dimension: string): Receta[] {
  return CATALOGO.filter((receta) => receta.dimension === dimension);
}

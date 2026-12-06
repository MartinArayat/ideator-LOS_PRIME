import { describe, expect, it } from "vitest";
import { leerEstado } from "./estado";
import { construirDocumentoArquitectura } from "./documento-arquitectura";

/**
 * Las opciones que el agente habría propuesto para este producto.
 *
 * Antes salían de un catálogo del repositorio y la prueba se apoyaba en él.
 * Ahora viven con el proyecto, así que el fixture las trae: es más largo,
 * pero prueba lo que el documento hace con lo que le entreguen y no lo que
 * alguien escribió una vez en otro archivo.
 */
const OPCIONES = [
  {
    id: "datos-postgres",
    dimension: "datos" as const,
    nombre: "PostgreSQL relacional",
    descripcion: "Base relacional administrada.",
    usarCuando: "Hay reglas que la base tiene que hacer cumplir.",
    evitarCuando: "El esquema cambia a diario.",
    familia: "relacional" as const,
    ajuste: 92,
    senales: ["La regla del vecino con la misma dirección y tipo"],
    recomendada: true,
    porQueEstaYNoOtra: "MongoDB dejaría esa regla solo en el código.",
    archivos: ["migraciones/0001_inicial.sql"],
    calidad: ["Que dos solicitudes iguales no entren"],
  },
  {
    id: "datos-mongodb",
    dimension: "datos" as const,
    nombre: "MongoDB documental",
    descripcion: "Base documental.",
    usarCuando: "El esquema varía mucho entre registros.",
    evitarCuando: "Hay restricciones de unicidad compuesta.",
    familia: "documental" as const,
    ajuste: 45,
  },
  {
    id: "backend-django",
    dimension: "backend" as const,
    nombre: "Django REST",
    descripcion: "API con Django REST Framework.",
    usarCuando: "El equipo sabe Python.",
    evitarCuando: "No hay quien mantenga dos despliegues.",
    familiasDeDatos: ["relacional" as const],
    ajuste: 80,
    recomendada: true,
    archivos: ["api/models.py", "api/views.py"],
    calidad: ["Permisos por rol"],
  },
  {
    id: "backend-express-mongo",
    dimension: "backend" as const,
    nombre: "Express sobre documentos",
    descripcion: "Node con Mongoose.",
    usarCuando: "La base es documental.",
    evitarCuando: "La base es relacional.",
    familiasDeDatos: ["documental" as const],
    ajuste: 50,
  },
  {
    id: "frontend-next",
    dimension: "frontend" as const,
    nombre: "Next.js App Router",
    descripcion: "Interfaz y datos en el mismo proyecto.",
    usarCuando: "Una sola aplicación web.",
    evitarCuando: "Hay varios clientes.",
    ajuste: 85,
    recomendada: true,
    archivos: ["app/page.tsx"],
    calidad: ["Los recorridos principales"],
  },
  {
    id: "operacion-compose",
    dimension: "operacion" as const,
    nombre: "Contenedores propios",
    descripcion: "Docker Compose en un servidor del municipio.",
    usarCuando: "Los datos no pueden salir de la institución.",
    evitarCuando: "No hay nadie que vigile servidores.",
    ajuste: 70,
    recomendada: true,
    archivos: ["docker-compose.yml"],
    calidad: ["Que el respaldo se pueda restaurar"],
  },
];

const estado = leerEstado({
  etapa2: {
    entidades: [
      {
        nombre: "Solicitud",
        atributos: [
          { nombre: "id", tipo: "uuid", esClavePrimaria: true },
          { nombre: "folio", tipo: "texto", unico: true },
          { nombre: "vecino_id", tipo: "uuid" },
          { nombre: "tipo", tipo: "texto" },
          { nombre: "direccion", tipo: "texto" },
        ],
        restricciones: [
          {
            atributos: ["vecino_id", "tipo", "direccion"],
            descripcion: "Un vecino no repite solicitud abierta del mismo tipo y dirección",
          },
        ],
      },
    ],
  },
  etapa5: {
    opciones: OPCIONES,
    recomendadas: {
      datos: "datos-postgres",
      backend: "backend-django",
      frontend: "frontend-next",
      operacion: "operacion-compose",
    },
    seleccion: {
      datos: "datos-postgres",
      backend: "backend-django",
      frontend: "frontend-next",
      operacion: "operacion-compose",
    },
    justificaciones: {
      datos: "La regla del vecino necesita que la base la haga cumplir.",
    },
    aprobado: true,
  },
});

describe("construirDocumentoArquitectura", () => {
  const documento = construirDocumentoArquitectura("Solicitudes vecinales", estado);

  it("encabeza con el nombre del proyecto", () => {
    expect(documento).toContain("# Solicitudes vecinales · Arquitectura");
  });

  it("nombra la opción elegida en cada dimensión", () => {
    expect(documento).toContain("PostgreSQL relacional");
    expect(documento).toContain("Django REST");
    expect(documento).toContain("Next.js App Router");
    expect(documento).toContain("Contenedores propios");
  });

  it("nombra también las alternativas que se descartaron", () => {
    // Es lo que un catálogo fijo no podía dar: las opciones eran siempre las
    // mismas y nadie las comparaba contra este producto.
    expect(documento).toContain("Alternativas que se consideraron");
    expect(documento).toContain("MongoDB documental");
  });

  it("no repite la justificación dos veces en la misma dimensión", () => {
    // La justificación guardada y el «por qué esta y no otra» de la opción
    // son el mismo texto, y salían los dos: antes y después de las
    // alternativas, en cada una de las cuatro dimensiones.
    const veces = documento.split(
      "MongoDB dejaría esa regla solo en el código.",
    ).length - 1;

    expect(veces).toBe(1);
  });

  it("lleva el ajuste de la elegida con las señales que lo sustentan", () => {
    expect(documento).toContain("92/100");
    expect(documento).toContain("La regla del vecino con la misma dirección y tipo");
  });

  it("incluye la justificación escrita para este producto", () => {
    expect(documento).toContain("La regla del vecino necesita que la base la haga cumplir.");
  });

  it("lleva el árbol de archivos de cada opción", () => {
    expect(documento).toContain("migraciones/0001_inicial.sql");
    expect(documento).toContain("docker-compose.yml");
  });

  it("arrastra hasta la base las reglas de unicidad del modelo", () => {
    // Es lo que se pierde cuando alguien implementa mirando solo tecnologías.
    expect(documento).toContain("vecino_id");
    expect(documento).toContain("Un vecino no repite solicitud abierta");
    expect(documento).toContain("Solicitud.folio");
  });

  it("dice si la arquitectura está aprobada", () => {
    expect(documento).toContain("Arquitectura aprobada por el equipo");
  });
});

describe("cuando el equipo se aparta de la recomendación", () => {
  it("el documento lo deja escrito", () => {
    const otro = leerEstado({
      etapa5: {
        opciones: OPCIONES,
        recomendadas: { datos: "datos-postgres" },
        seleccion: {
          datos: "datos-mongodb",
          backend: "backend-express-mongo",
          frontend: "frontend-next",
          operacion: "operacion-compose",
        },
      },
    });

    const documento = construirDocumentoArquitectura("Otro", otro);

    expect(documento).toContain("en lugar de la recomendada");
    expect(documento).toContain("PostgreSQL relacional");
  });
});

describe("la sección de acceso", () => {
  const conApi = leerEstado({
    etapa1: {
      tiposDeUsuario: [
        { nombre: "Operador", caracteristicas: "Registra", queEspera: "Rapidez" },
        { nombre: "Jefe de zona", caracteristicas: "Asigna", queEspera: "Su zona" },
      ],
    },
    etapa3: {
      endpoints: [
        {
          metodo: "POST",
          ruta: "/reclamos/{id}/cerrar",
          operacion: "Cerrar un reclamo",
          requiereAutenticacion: true,
          rolesPermitidos: ["Jefe de zona"],
          respuestas: [{ codigo: 200, descripcion: "Cerrado" }],
        },
        {
          metodo: "GET",
          ruta: "/reclamos/folio/{folio}",
          operacion: "Consulta pública por folio",
          requiereAutenticacion: false,
          rolesPermitidos: [],
          respuestas: [{ codigo: 200, descripcion: "Estado del reclamo" }],
        },
      ],
    },
    etapa5: {
      opciones: OPCIONES,
      seleccion: {
        datos: "datos-postgres",
        backend: "backend-django",
        frontend: "frontend-next",
        operacion: "operacion-compose",
      },
    },
  });

  const documento = construirDocumentoArquitectura("Municipio", conApi);

  it("explica cómo se valida la identidad y dónde", () => {
    // El enunciado lo pide como parte explícita de la arquitectura.
    expect(documento).toContain("Acceso: identidad, sesión y permisos");
    expect(documento).toContain("Django REST");
  });

  it("distingue el 401 del 403 y nombra la cabecera", () => {
    expect(documento).toContain("Authorization");
    expect(documento).toContain("**401**");
    expect(documento).toContain("**403**");
  });

  it("cruza cada operación con el rol que puede usarla", () => {
    expect(documento).toContain("| `POST /reclamos/{id}/cerrar` | No | Sí |");
  });

  it("deja listados los endpoints públicos", () => {
    expect(documento).toContain("/reclamos/folio/{folio}");
  });
});

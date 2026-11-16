import { describe, expect, it } from "vitest";
import { leerEstado } from "./estado";
import { construirDocumentoArquitectura } from "./documento-arquitectura";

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

  it("nombra la receta elegida en cada dimensión", () => {
    expect(documento).toContain("PostgreSQL relacional");
    expect(documento).toContain("Python + Django REST Framework");
    expect(documento).toContain("Next.js App Router");
    expect(documento).toContain("Contenedores con Docker Compose");
  });

  it("incluye la justificación escrita para este producto", () => {
    expect(documento).toContain("La regla del vecino necesita que la base la haga cumplir.");
  });

  it("lleva el árbol de archivos de cada receta", () => {
    expect(documento).toContain("base-de-datos/");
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
    expect(documento).toContain("Python + Django REST Framework");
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

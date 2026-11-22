import { describe, expect, test } from "vitest";
import { etapa2Vacia, type Etapa2 } from "./etapa2";
import { etapa3Vacia, type Etapa3 } from "./etapa3";
import {
  avisosDeLasPruebas,
  etapa6Vacia,
  leerEtapa6,
  problemasDeLasPruebas,
  pruebasAprobables,
  type Etapa6,
} from "./etapa6";

/**
 * Un modelo pequeño pero con todo lo que la etapa 6 tiene que verificar:
 * clave primaria, atributo obligatorio, atributo único, clave foránea y una
 * restricción de unicidad compuesta.
 */
function modelo(): Etapa2 {
  return {
    ...etapa2Vacia(),
    entidades: [
      {
        nombre: "Zona",
        descripcion: "Unidad geográfica",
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
        ],
        restricciones: [],
      },
      {
        nombre: "Reclamo",
        descripcion: "Un reclamo vecinal",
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
            nombre: "folio",
            tipo: "texto",
            esClavePrimaria: false,
            referencia: null,
            obligatorio: true,
            unico: true,
            indice: true,
          },
          {
            nombre: "direccion",
            tipo: "texto",
            esClavePrimaria: false,
            referencia: null,
            obligatorio: false,
            unico: false,
            indice: false,
          },
          {
            nombre: "tipo",
            tipo: "texto",
            esClavePrimaria: false,
            referencia: null,
            obligatorio: false,
            unico: false,
            indice: false,
          },
          {
            nombre: "zona_id",
            tipo: "uuid",
            esClavePrimaria: false,
            referencia: "Zona",
            obligatorio: true,
            unico: false,
            indice: true,
          },
        ],
        restricciones: [
          {
            atributos: ["direccion", "tipo"],
            descripcion: "Un vecino no repite el mismo tipo en la misma dirección",
          },
        ],
      },
    ],
    aprobado: true,
  };
}

function api(): Etapa3 {
  return {
    ...etapa3Vacia(),
    endpoints: [
      {
        metodo: "POST",
        ruta: "/reclamos",
        operacion: "Registrar un reclamo",
        entidad: "Reclamo",
        requiereAutenticacion: true,
        rolesPermitidos: ["operador"],
        parametrosRuta: [],
        parametrosConsulta: [],
        cabeceras: [],
        cuerpo: [],
        respuestas: [{ codigo: 201, descripcion: "Creado" }],
      },
      {
        metodo: "GET",
        ruta: "/reclamos",
        operacion: "Listar reclamos",
        entidad: "Reclamo",
        requiereAutenticacion: true,
        rolesPermitidos: ["operador"],
        parametrosRuta: [],
        parametrosConsulta: [],
        cabeceras: [],
        cuerpo: [],
        respuestas: [{ codigo: 200, descripcion: "Listado" }],
      },
    ],
    aprobado: true,
  };
}

const ZONA = { id: "z-1", nombre: "Centro" };

/** Un plan de pruebas correcto, del que parten los casos que rompen algo. */
function plan(cambios: Partial<Etapa6> = {}): Etapa6 {
  return {
    ...etapa6Vacia(),
    marco: "Vitest",
    comando: "npm test",
    ubicacion: "tests/, junto al código que prueban",
    casos: [
      {
        tipo: "integracion",
        titulo: "Rechaza un reclamo duplicado en la misma dirección",
        queVerifica: "Responde 409 al repetir tipo y dirección",
        porQue: "Es la regla que evita cuadrillas duplicadas",
        endpoint: "POST /reclamos",
      },
      {
        tipo: "e2e",
        titulo: "Un operador registra un reclamo y lo ve en el listado",
        queVerifica: "El recorrido principal completo",
        porQue: "Es lo que hace el operador todo el día",
        endpoint: null,
      },
    ],
    datos: [
      { entidad: "Zona", nota: "Una zona", filas: [ZONA] },
      {
        entidad: "Reclamo",
        nota: "Dos reclamos de distinto tipo",
        filas: [
          { id: "r-1", folio: "2026-001", direccion: "Alameda 100", tipo: "bache", zona_id: "z-1" },
          { id: "r-2", folio: "2026-002", direccion: "Alameda 100", tipo: "luminaria", zona_id: "z-1" },
        ],
      },
    ],
    ...cambios,
  };
}

describe("leerEtapa6", () => {
  test("un valor corrupto devuelve la etapa vacía en vez de romper la página", () => {
    expect(leerEtapa6("no es un objeto")).toEqual(etapa6Vacia());
  });
});

describe("problemasDeLasPruebas", () => {
  test("un plan correcto no tiene problemas", () => {
    expect(problemasDeLasPruebas(plan(), modelo(), api())).toEqual([]);
  });

  test("bloquea si no hay ningún caso", () => {
    const problemas = problemasDeLasPruebas(plan({ casos: [] }), modelo(), api());

    expect(problemas.some((p) => p.includes("ningún caso de prueba"))).toBe(true);
  });

  test("bloquea si no se dice con qué comando se corren", () => {
    const problemas = problemasDeLasPruebas(plan({ comando: "   " }), modelo(), api());

    expect(problemas.some((p) => p.includes("comando"))).toBe(true);
  });

  test("bloquea un caso que prueba un endpoint que no existe en la API", () => {
    const roto = plan({
      casos: [
        {
          tipo: "integracion",
          titulo: "Borra un reclamo",
          queVerifica: "Responde 204",
          porQue: "",
          endpoint: "DELETE /reclamos/:id",
        },
      ],
    });

    const problemas = problemasDeLasPruebas(roto, modelo(), api());

    expect(problemas.some((p) => p.includes("no está en la API aprobada"))).toBe(true);
  });

  test("acepta el endpoint aunque venga en minúsculas o con espacios de más", () => {
    const flexible = plan({
      casos: [
        {
          tipo: "integracion",
          titulo: "Registra un reclamo",
          queVerifica: "Responde 201",
          porQue: "",
          endpoint: "  post   /reclamos ",
        },
      ],
    });

    expect(problemasDeLasPruebas(flexible, modelo(), api())).toEqual([]);
  });

  test("bloquea datos de una entidad que no está en el modelo", () => {
    const roto = plan({
      datos: [...plan().datos, { entidad: "Factura", nota: "", filas: [{ id: "f-1" }] }],
    });

    const problemas = problemasDeLasPruebas(roto, modelo(), api());

    expect(problemas.some((p) => p.includes("no es una entidad del modelo"))).toBe(true);
  });

  test("bloquea una fila con un atributo que la entidad no declara", () => {
    const roto = plan({
      datos: [
        { entidad: "Zona", nota: "", filas: [{ ...ZONA, comuna: "Santiago" }] },
        ...plan().datos.slice(1),
      ],
    });

    const problemas = problemasDeLasPruebas(roto, modelo(), api());

    expect(problemas.some((p) => p.includes("«comuna»"))).toBe(true);
  });

  test("bloquea una fila a la que le falta un atributo obligatorio", () => {
    const roto = plan({
      datos: [{ entidad: "Zona", nota: "", filas: [{ id: "z-1" }] }],
    });

    const problemas = problemasDeLasPruebas(roto, modelo(), api());

    expect(problemas.some((p) => p.includes("«nombre»") && p.includes("obligatorio"))).toBe(
      true,
    );
  });

  test("bloquea un valor repetido en un atributo único", () => {
    const roto = plan({
      datos: [
        {
          entidad: "Zona",
          nota: "",
          filas: [
            { id: "z-1", nombre: "Centro" },
            { id: "z-2", nombre: "Centro" },
          ],
        },
      ],
    });

    const problemas = problemasDeLasPruebas(roto, modelo(), api());

    expect(problemas.some((p) => p.includes("declaró único"))).toBe(true);
  });

  test("bloquea dos filas que rompen una restricción de unicidad compuesta", () => {
    const base = plan();
    const roto = plan({
      datos: [
        base.datos[0],
        {
          entidad: "Reclamo",
          nota: "",
          filas: [
            { id: "r-1", folio: "2026-001", direccion: "Alameda 100", tipo: "bache", zona_id: "z-1" },
            { id: "r-2", folio: "2026-002", direccion: "Alameda 100", tipo: "bache", zona_id: "z-1" },
          ],
        },
      ],
    });

    const problemas = problemasDeLasPruebas(roto, modelo(), api());

    expect(problemas.some((p) => p.includes("direccion + tipo"))).toBe(true);
  });

  test("bloquea una clave foránea que apunta a una fila que no existe", () => {
    const base = plan();
    const roto = plan({
      datos: [
        base.datos[0],
        {
          entidad: "Reclamo",
          nota: "",
          filas: [
            { id: "r-1", folio: "2026-001", direccion: "Alameda 100", tipo: "bache", zona_id: "z-9" },
          ],
        },
      ],
    });

    const problemas = problemasDeLasPruebas(roto, modelo(), api());

    expect(problemas.some((p) => p.includes("z-9") && p.includes("no existe"))).toBe(true);
  });

  test("bloquea si la entidad apuntada no tiene datos de prueba", () => {
    const base = plan();
    const roto = plan({ datos: [base.datos[1]] });

    const problemas = problemasDeLasPruebas(roto, modelo(), api());

    expect(problemas.some((p) => p.includes("no hay datos de prueba de Zona"))).toBe(true);
  });

  test("un conjunto sin filas no inventa problemas de referencias", () => {
    const vacio = plan({
      datos: [{ entidad: "Reclamo", nota: "Pendiente", filas: [] }],
    });

    const problemas = problemasDeLasPruebas(vacio, modelo(), api());

    expect(problemas.filter((p) => p.includes("Zona"))).toEqual([]);
  });
});

describe("avisosDeLasPruebas", () => {
  test("avisa de los endpoints que nadie prueba, sin bloquear", () => {
    const avisos = avisosDeLasPruebas(plan(), modelo(), api());

    expect(avisos.some((a) => a.includes("GET /reclamos"))).toBe(true);
    expect(problemasDeLasPruebas(plan(), modelo(), api())).toEqual([]);
  });

  test("avisa de las entidades que se verán vacías", () => {
    const sinZona = plan({ datos: [plan().datos[1]] });
    const avisos = avisosDeLasPruebas(sinZona, modelo(), api());

    expect(avisos.some((a) => a.includes("Sin datos de prueba: Zona"))).toBe(true);
  });

  test("avisa si nadie probó el recorrido de punta a punta", () => {
    const sinE2e = plan({ casos: [plan().casos[0]] });
    const avisos = avisosDeLasPruebas(sinE2e, modelo(), api());

    expect(avisos.some((a) => a.includes("extremo a extremo"))).toBe(true);
  });

  test("no avisa de e2e cuando todavía no hay ningún caso: eso ya lo bloquea", () => {
    const avisos = avisosDeLasPruebas(plan({ casos: [] }), modelo(), api());

    expect(avisos.some((a) => a.includes("extremo a extremo"))).toBe(false);
  });

  test("avisa si no se dijo dónde viven los archivos", () => {
    const avisos = avisosDeLasPruebas(plan({ ubicacion: "" }), modelo(), api());

    expect(avisos.some((a) => a.includes("dónde viven"))).toBe(true);
  });
});

describe("pruebasAprobables", () => {
  test("un plan correcto se puede aprobar aunque tenga avisos", () => {
    expect(pruebasAprobables(plan(), modelo(), api())).toBe(true);
    expect(avisosDeLasPruebas(plan(), modelo(), api()).length).toBeGreaterThan(0);
  });

  test("con un problema comprobable no se puede aprobar", () => {
    expect(pruebasAprobables(plan({ comando: "" }), modelo(), api())).toBe(false);
  });
});

import type { Etapa1 } from "./estado";
import type { Etapa2 } from "./etapa2";
import type { Etapa3 } from "./etapa3";
import type { Etapa4 } from "./etapa4";
import { mismoRol, rolConocido } from "./roles";

/**
 * Contradicciones entre etapas.
 *
 * Cada etapa por separado puede ser válida y aun así contradecir a otra: un rol
 * que nadie ve, una entidad sin endpoints, algo que se dejó fuera del MVP y
 * reaparece en la interfaz. El enunciado exige detectarlas e informarlas antes
 * de generar los documentos.
 */

export type Contradiccion = {
  entre: string;
  texto: string;
  /** Si impide generar los documentos o solo se informa. */
  bloquea: boolean;
};

/** Palabras sin valor para comparar textos entre etapas. */
const VACIAS = new Set([
  "para","con","sin","una","uno","los","las","del","por","que","como","desde",
  "hasta","entre","sobre","cada","este","esta","estos","estas","mas","pero",
]);

/** Qué parte de lo excluido tiene que reaparecer para contar como contradicción. */
const COINCIDENCIA_MINIMA = 0.65;

function palabrasClave(texto: string): string[] {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((palabra) => palabra.length > 4 && !VACIAS.has(palabra));
}

export function buscarContradicciones(
  etapa1: Etapa1,
  etapa2: Etapa2,
  etapa3: Etapa3,
  etapa4: Etapa4,
): Contradiccion[] {
  const contradicciones: Contradiccion[] = [];
  const roles = etapa1.tiposDeUsuario.map((usuario) => usuario.nombre);

  // Roles definidos que no aparecen en ninguna pantalla.
  if (etapa4.pantallas.length > 0) {
    const rolesConPantalla = etapa4.pantallas.flatMap((pantalla) => pantalla.rolesQueLaVen);
    for (const rol of roles) {
      const loVe = rolesConPantalla.some((visto) => mismoRol(visto, rol));
      if (rolesConPantalla.length > 0 && !loVe) {
        contradicciones.push({
          entre: "Etapa 1 ↔ Etapa 4",
          // No siempre es un error: el vecino de un municipio recibe su folio
          // en el mesón y nunca entra a la aplicación. Es un actor del
          // problema, no un usuario del sistema.
          texto: `El rol «${rol}» está definido pero no ve ninguna pantalla.`,
          bloquea: false,
        });
      }
    }
  }

  // Roles usados en la API que nadie definió.
  for (const endpoint of etapa3.endpoints) {
    for (const rol of endpoint.rolesPermitidos) {
      if (roles.length > 0 && !rolConocido(rol, roles)) {
        contradicciones.push({
          entre: "Etapa 1 ↔ Etapa 3",
          texto: `«${endpoint.metodo} ${endpoint.ruta}» permite el rol «${rol}», que no es un tipo de usuario definido.`,
          bloquea: true,
        });
      }
    }
  }

  // Entidades del modelo que no tienen ninguna operación.
  if (etapa3.endpoints.length > 0) {
    const conEndpoints = new Set(
      etapa3.endpoints.map((endpoint) => endpoint.entidad).filter(Boolean),
    );
    for (const entidad of etapa2.entidades) {
      if (!conEndpoints.has(entidad.nombre)) {
        contradicciones.push({
          entre: "Etapa 2 ↔ Etapa 3",
          texto: `La entidad «${entidad.nombre}» no tiene ningún endpoint: nada puede leerla ni modificarla.`,
          bloquea: true,
        });
      }
    }
  }

  // Algo que se dejó fuera del MVP y reaparece en la API o en las pantallas.
  const superficie = [
    ...etapa3.endpoints.map((endpoint) => `${endpoint.ruta} ${endpoint.operacion}`),
    ...etapa4.pantallas.map((pantalla) => `${pantalla.nombre} ${pantalla.proposito}`),
  ].join(" ");
  const palabrasSuperficie = new Set(palabrasClave(superficie));

  for (const excluido of etapa1.fueraDelMvp) {
    const claves = palabrasClave(excluido);
    const coincidencias = claves.filter((palabra) => palabrasSuperficie.has(palabra));

    // Una palabra suelta no es una contradicción. "Notificaciones al vecino con
    // folio y estado" comparte "vecino", "folio" y "estado" con media
    // aplicación, y eso bastaba para dejar sin generar los documentos.
    if (claves.length > 0 && coincidencias.length / claves.length >= COINCIDENCIA_MINIMA) {
      contradicciones.push({
        entre: "Etapa 1 ↔ Etapas 3 y 4",
        texto: `«${excluido}» quedó fuera del MVP, pero aparece en la solución (${coincidencias.join(", ")}).`,
        bloquea: false,
      });
    }
  }

  // Las aprobaciones deben ir en orden: cada etapa se apoya en la anterior.
  if (etapa3.aprobado && !etapa2.aprobado) {
    contradicciones.push({
      entre: "Etapa 2 ↔ Etapa 3",
      texto: "La API está aprobada pero el modelo de datos que la sostiene no.",
      bloquea: true,
    });
  }
  if (etapa4.aprobado && !etapa3.aprobado) {
    contradicciones.push({
      entre: "Etapa 3 ↔ Etapa 4",
      texto: "Las pantallas están aprobadas pero la API que consumen no.",
      bloquea: true,
    });
  }

  return contradicciones;
}

import { normalizar } from "./texto";

/**
 * Las seis situaciones que el enunciado exige cubrir en los casos borde.
 *
 * En la segunda corrida municipal la sección se cerró con un solo caso
 * concreto más una respuesta genérica sobre errores, y cinco de las seis
 * situaciones nunca se preguntaron. La pregunta genérica venía de la propia
 * aplicación: su pregunta de respaldo para esta sección era una sola, del
 * tipo "qué debería pasar cuando algo sale mal". Ahora son seis, y se
 * pregunta la que todavía no está cubierta.
 */

export type Situacion = {
  clave: string;
  pregunta: string;
  /** Raíces que delatan que la situación ya quedó cubierta. */
  senales: string[];
};

export const SITUACIONES_BORDE: Situacion[] = [
  {
    clave: "faltaInformacion",
    pregunta:
      "Cuando a un registro le falta información importante, ¿qué debería pasar? ¿Se guarda igual, se rechaza, o queda esperando a que alguien la complete?",
    senales: ["falta", "incompl", "vacio", "sin dato", "no sabe", "no indic"],
  },
  {
    clave: "noSePuedeCompletar",
    pregunta:
      "Cuando alguien intenta hacer algo que en ese momento no se puede completar, ¿qué debería ver y qué pasa con lo que ya había escrito?",
    senales: ["no se puede", "no pudo", "no permit", "cancel", "interrump", "pierde"],
  },
  {
    clave: "sinPermisos",
    pregunta:
      "Cuando una persona intenta algo que su rol no le permite, ¿qué debería pasar? ¿Se le avisa, no ve esa opción, o queda registrado el intento?",
    senales: ["permis", "autoriz", "rol no", "no puede ver", "acceso"],
  },
  {
    clave: "noExiste",
    pregunta:
      "Cuando alguien busca algo que no existe, como un folio equivocado o un registro borrado, ¿qué debería mostrarse?",
    senales: ["no exist", "no encontr", "no aparec", "inexist", "equivocad", "errone"],
  },
  {
    clave: "datosInvalidos",
    pregunta:
      "Cuando los datos que alguien escribe no son válidos, ¿qué debería pasar? ¿Se avisa al momento, al guardar, o se corrige solo?",
    senales: ["invalid", "no valid", "mal escrit", "formato", "validac"],
  },
  {
    clave: "servicioCaido",
    pregunta:
      "Cuando un servicio del que dependen no responde, sea el correo, un sistema externo o la conexión, ¿qué debería pasar con lo que la persona estaba haciendo?",
    senales: ["no respond", "caido", "fuera de servicio", "sin conexion", "reintent", "falla"],
  },
];

/** Cuántas de las seis situaciones distintas tienen que estar cubiertas. */
export const SITUACIONES_MINIMAS = 4;

/** Qué situaciones reconoce el texto de los casos borde ya registrados. */
export function situacionesCubiertas(casosBorde: string[]): Situacion[] {
  const texto = normalizar(casosBorde.join(" "));
  return SITUACIONES_BORDE.filter((situacion) =>
    situacion.senales.some((senal) => texto.includes(senal)),
  );
}

/** La primera situación que todavía nadie respondió. */
export function siguienteSituacion(casosBorde: string[]): Situacion {
  const cubiertas = new Set(situacionesCubiertas(casosBorde).map((s) => s.clave));
  return (
    SITUACIONES_BORDE.find((situacion) => !cubiertas.has(situacion.clave)) ??
    SITUACIONES_BORDE[0]
  );
}

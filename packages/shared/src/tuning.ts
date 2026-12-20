// TODAS las constantes de ajuste del juego viven aquí.

/** Frecuencia del bucle de física (pasos por segundo). */
export const PHYSICS_HZ = 60;
export const PHYSICS_DT = 1 / PHYSICS_HZ;

/** Veces por segundo que cada cliente envía su estado al servidor. */
export const NET_SEND_HZ = 20;

/** Jugadores por sala. */
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 8;

/**
 * Constantes del kart. Es un objeto mutable a propósito: el panel de debug (F1)
 * las cambia en vivo. Unidades: metros, segundos, radianes.
 *
 * Los valores imitan el comportamiento documentado de los juegos de karts de referencia
 * (ver docs/FISICAS.md): aceleración en dos fases, salto antes del derrape, carga del
 * mini-turbo más rápida girando hacia dentro y tres niveles con duraciones y fuerza crecientes.
 */
export const KART = {
  /** Velocidad punta (m/s). */
  maxSpeed: 26,
  /**
   * Aceleración en dos fases: hasta `accelLimit` (m/s²) cuando vas lento, y luego
   * `accelRelative` (1/s) × lo que falta hasta la punta. Arranque fuerte y final suave.
   */
  accelLimit: 16.4,
  accelRelative: 1.2,
  /** Frenada (m/s²). */
  brake: 30,
  /** Velocidad máxima marcha atrás (m/s). */
  maxReverse: 8,
  /** Aceleración marcha atrás (m/s²). */
  reverseAccel: 10,
  /** Deceleración sin pisar nada (m/s²). */
  coastDrag: 6,
  /** Giro máximo sin derrapar (rad/s). */
  turnRate: 2.0,
  /** Velocidad a partir de la cual se gira al máximo (m/s). */
  turnFullSpeed: 8,
  /** Fracción del giro que se conserva a velocidad punta (0–1). */
  turnAtTopSpeed: 0.85,
  /** Radio de colisión del kart (m). */
  radius: 0.9,

  /** Salto que inicia el derrape (s en el aire) y su altura (m, solo visual). */
  hopTime: 0.3,
  hopHeight: 0.4,
  /** Velocidad mínima para empezar a derrapar (m/s). */
  driftMinSpeed: 10,
  /** Giro derrapando con el control neutro (rad/s): el derrape cierra más que el giro normal. */
  driftTurnBase: 1.6,
  /**
   * Contravolante. `driftTurnClose` = giro extra (rad/s) al cerrar el derrape (girar hacia su lado).
   * Al abrirlo (girar al lado contrario) el giro baja de forma continua y monótona: llega a 0 con
   * `driftStraightAt` de contravolante (0–1, el kart va recto estando cruzado) con pendiente nula a ambos lados
   * (curvas cúbicas), así que alrededor hay una banda ancha donde |giro| ≤ 0,05 rad/s. Sigue bajando hasta
   * `-driftOpenMax · driftTurnBase` a tope, es decir, abre un poco hacia el lado contrario. `driftDir` no cambia.
   */
  driftTurnClose: 1.2,
  driftStraightAt: 0.6,
  driftOpenMax: 0.13,
  /** Entrada: durante el saltito el giro sube de `driftEntryMin` (fracción) a 1 en `driftEntryTime` s (smoothstep). */
  driftEntryMin: 0.3,
  driftEntryTime: 0.3,
  /** Ángulo de la carrocería respecto al rumbo (rad): neutro y variación con el control. Va aparte del rumbo. */
  driftSlipBase: 0.7,
  /** Cerrando a tope la carrocería sube a base + driftSlipRange (≈57°). */
  driftSlipRange: 0.3,
  /** Con contravolante a tope baja a base - driftSlipRangeOpen (≈22°): rango total cerrar↔abrir ≈35° (referencia Mario Kart). */
  driftSlipRangeOpen: 0.32,
  /** Constante de tiempo (s) con la que el ángulo llega al objetivo al derrapar y vuelve a 0 al soltar. */
  driftSlipTau: 0.1,
  driftSlipTauOut: 0.12,
  /** Rapidez con la que el giro se acerca al input durante el derrape (unidades de giro/s). */
  driftSteerRate: 10,
  /** Mínimo de giro (0–1) para que un cambio de lado cuente como zigzag. */
  driftZigzagThreshold: 0.6,
  /** Tras un zigzag, la carga va más rápida este tiempo (s) y este multiplicador. */
  driftZigzagTime: 0.5,
  driftZigzagMult: 1.25,
  /** Velocidad que se pierde derrapando (fracción de la punta). Casi nada. */
  driftSpeedLoss: 0.02,
  /** Carga por segundo girando hacia dentro de la curva / en neutro o hacia fuera (5 y 4 por fotograma a 60 fps). */
  driftChargeFast: 300,
  driftChargeSlow: 180,
  /** A partir de qué parte del giro hacia dentro se carga rápido (0–1). */
  driftInsideThreshold: 0.4,
  /** Carga necesaria para cada nivel de chispas: azul, naranja, morado. */
  driftLevel1: 270,
  driftLevel2: 570,
  driftLevel3: 870,
  /** Multiplicador de carga (el coche Derrapín tendrá +15 %). */
  driftChargeMult: 1,
  /** Ángulo visual base del kart derrapando (rad). Solo estético (ver driftVisualSlip). */
  driftVisualAngle: 0.45,

  /** Duración del mini-turbo por nivel (s). */
  boostTime1: 0.85,
  boostTime2: 1.5,
  boostTime3: 2.2,
  /** Velocidad punta durante el mini-turbo por nivel (multiplicador). */
  boostMult1: 1.28,
  boostMult2: 1.4,
  boostMult3: 1.45,
  /** Aceleración durante cualquier turbo (m/s²). */
  boostAccel: 55,

  /** Velocidad que se conserva al chocar con un borde de frente (0–1). */
  wallBounceKeep: 0.45,
  /** Velocidad que se conserva rozando un borde en paralelo (0–1). */
  wallScrapeKeep: 0.97,
  /** Choque entre karts: velocidad que conserva el que embiste de frente (0–1). */
  bumpSpeedKeep: 0.75,
  /** Empujón lateral extra al chocar (m), para que se note el golpe. */
  bumpPush: 0.25,
};

export type KartTuning = typeof KART;

/** Reglas de la carrera. */
export const RACE = {
  /** Duración de la cuenta atrás 3-2-1 (s). El "2" sale en el segundo 1. */
  countdown: 3,
  /** Vueltas por defecto (cada circuito puede cambiarlo). */
  laps: 3,
  /** Un checkpoint cada tantos metros. */
  checkpointSpacing: 50,
  /** Reaparecer si estás casi parado (m/s) durante tantos segundos. */
  stuckSpeed: 1.5,
  stuckTime: 3,
  /**
   * Salida con turbo: empezar a mantener el acelerador entre `startPerfectFrom` y `startPerfectTo`
   * (justo al salir el "2") da el turbo largo; hasta `startGoodTo`, uno corto; antes del "2", se cala.
   */
  startPerfectFrom: 1,
  startPerfectTo: 1.4,
  startGoodTo: 2.2,
  startPerfectBoost: 1.2,
  startGoodBoost: 0.5,
  startBoostMult: 1.3,
  startStallTime: 1,
};

/**
 * Superficies. Los turbos (mini-turbo, nitro, paneles) ignoran el terreno, como en la referencia.
 * Fuera de pista: MK7 usa ×0,78 / ×0,43 / ×0,31 según lo malo que sea el terreno.
 */
export const SURFACE = {
  /** Velocidad punta en el arcén (hierba, tierra). */
  offroadSpeedMult: 0.45,
  /** Velocidad punta en zonas lentas (arena profunda, barro). */
  slowSpeedMult: 0.35,
  /** Frenada al entrar en una superficie lenta yendo más rápido que su punta (m/s²). */
  roughDecel: 20,
  /** Hielo: fracción del giro y de la aceleración que se conserva. */
  lowGripTurnMult: 0.55,
  lowGripAccelMult: 0.6,
  /** Panel de turbo: duración y fuerza. */
  boostPadTime: 1,
  boostPadMult: 1.4,
  /** Rampa: salto largo si llegas con velocidad. Sin `size`, el salto dura `rampHopTime`. */
  rampMinSpeed: 12,
  rampHopTime: 0.55,
  rampHopHeight: 1.4,
  /** Choque con un obstáculo periódico (tren): trompo corto. */
  hazardSpinTime: 0.9,
};

/**
 * Turbos de suelo del circuito nuevo (azul y naranja), con ancho completo o franja estrecha.
 * Como el resto de turbos, no se multiplican entre sí ni con el mini-turbo: gana el mayor `mult`
 * y la duración se alarga (ver `giveBoost`). Se pisan cada paso, así que `time` cuenta desde el último paso encima.
 * Revisar al rebasar sobre el port de Hydrogen (mini-turbo N3 ≈ ×1,52, casi un azul): ver docs/circuito-nuevo/FASE1_HECHO.md.
 */
export const PADS = {
  boostBlue: { mult: 1.5, time: 1.5 },
  boostBlueNarrow: { mult: 1.5, time: 2 },
  boostOrange: { mult: 1.75, time: 2.5 },
  boostOrangeNarrow: { mult: 1.75, time: 3 },
  /** Raíl triturbo: ×3 (78 m/s). Se refresca mientras estás encima y dura 0,8 s más al salir. */
  boostTri: { mult: 3, time: 0.8 },
} as const;

/**
 * Raíl triturbo. `halfWidth`: semiancho de la franja (m) medido desde el centro del kart; el kart mide ±0,9,
 * así que ±1,0 es «exactamente del ancho de un kart» (subir hasta 1,4 si resulta demasiado duro).
 * `decel`: frenada (m/s²) al acabar el turbo mientras vas por encima de la punta del naranja, para que la
 * inercia no dure 4 s y 220 m (con la frenada normal, `coastDrag·2` = 12 m/s²).
 */
export const TRI_RAIL = {
  halfWidth: 1.0,
  decel: 20,
};

/** Velocidad máxima que se espera de un kart legítimo (m/s): la del triturbo. */
export const TOP_SPEED = KART.maxSpeed * PADS.boostTri.mult;
/** El servidor da por «salto sospechoso» lo que pase de esto entre dos estados (TOP_SPEED con un 15 % de margen). */
export const MAX_PLAUSIBLE_SPEED = TOP_SPEED * 1.15;

export type PadType = keyof typeof PADS;

export function isPadType(type: string): type is PadType {
  return type in PADS;
}

/**
 * Cuestas. Solo en circuitos con relieve (`Track.relief`): en el resto la altura sigue siendo visual.
 * `k·g·sin(pendiente)` empuja en las bajadas y frena en las subidas, con tope para no cambiar la punta.
 */
export const SLOPE = {
  k: 0.35,
  gGame: 14,
  maxAccel: 3.5,
};

/**
 * Agarre lateral en circuitos con relieve. Es el modelo de la simulación de diseño
 * (μ = 1,1, g real): sin él el peralte no cambia la velocidad de paso.
 * En el resto de circuitos no se aplica.
 */
export const GRIP = {
  mu: 1.1,
  g: 9.81,
};

/** Peralte. Con bank 0 todas las reglas quedan en el comportamiento de siempre. */
export const BANK = {
  /** El giro hacia el lado del peralte se multiplica por `1 + turnBonus·sin(|bank|)`. */
  turnBonus: 0.35,
  /** Por debajo de esta velocidad el kart resbala hacia el borde bajo (m/s). */
  slideSpeed: 8,
  /** Fracción de `g·sin(bank)` de ese resbalón. */
  slide: 0.5,
  /** A partir de este peralte (grados), derrapar carga un poco más. */
  driftFrom: 25,
  driftCharge: 1.15,
};

export type RampSize = "S" | "M" | "L" | "XL";

/** Rampas-mueble (`landBoost`): turbo al aterrizar limpio. No se apila (ver `giveBoost`: gana el mayor). */
export const LANDING = {
  mult: 1.5,
  time: 0.5,
  /**
   * Cabeceo máximo (grados) respecto a la pista para cobrar el turbo. Algo más generoso que el aterrizaje
   * «limpio» (15°): con un turbo de aterrizaje el kart sale de la rampa más rápido y el salto es más alto.
   */
  maxPitch: 22,
};

/** Vuelo balístico de las rampas con tamaño. `lip` alto del labio (m), `len` largo (m). */
export const RAMP = {
  S: { lip: 0.6, len: 4, trick: 0.4 },
  M: { lip: 1.5, len: 8, trick: 0.6 },
  L: { lip: 3, len: 12, trick: 0.9 },
  /** Rampa gigante del Desván (mueble enorme): labio de 4 m en 16 m. */
  XL: { lip: 4, len: 16, trick: 1.2 },
  gGame: 14,
  /** Giro que se conserva en el aire. */
  airTurn: 0.3,
  /** Los muros miden esto (m). Por encima se pasa volando. */
  wallHeight: 0.9,
  /** En los saltos L y XL hay un muro invisible más alto, para no atajar por el aire. */
  tallWall: 4,
  /** Metros de vuelo tras el labio L en los que ese muro sigue contando. */
  tallSpan: 50,
  /** Lo mismo para la rampa gigante XL: vuela más lejos (hasta ≈90 m a ×1,75). */
  tallSpanXL: 95,
};

/** Puntos de copa por posición (1º…8º). */
export const CUP = {
  points: [10, 8, 6, 5, 4, 3, 2, 1] as const,
  /** Segundos de pausa entre carreras de una copa antes de poder empezar la siguiente. */
  betweenRaces: 4,
};

/** Objetos y cajas. Tiempos en s, distancias en m. */
export const ITEMS = {
  /** Segundos que tarda una caja en reaparecer. */
  boxRespawn: 3,
  /** Distancia para recoger una caja. */
  boxRadius: 2,
  /** Duración de la ruleta antes de poder usar el objeto. */
  rollTime: 1,
  /** Nitro: duración del acelerón y velocidad punta (más fuerte que un mini-turbo). */
  nitroTime: 1.5,
  nitroSpeedMult: 1.3,
  /** Escudo: duración (bloquea un golpe). */
  shieldTime: 8,
  /** Trompo al pisar aceite o recibir un cohete. */
  oilSpinTime: 1,
  rocketSpinTime: 1.2,
  /** Frenada durante el trompo (m/s²). */
  spinDecel: 22,
  /** Aceite: radio, distancia al lanzarlo adelante, distancia al soltarlo detrás y máximo en pista. */
  oilRadius: 1.7,
  oilThrowDistance: 22,
  oilDropBack: 3,
  maxOils: 12,
  /** Cohete: velocidad, duración, radio de impacto y rapidez con la que se cambia de carril hacia el objetivo. */
  rocketSpeed: 45,
  rocketLife: 6,
  rocketHitRadius: 2,
  rocketHoming: 5,
  /**
   * Barrido de objetos estáticos (cajas, aceite): el kart recoge lo que toca su segmento entre dos
   * posiciones. Un salto mayor que esto (m) es un teletransporte (reaparecer) y no barre nada.
   * A 78 m/s y 20 Hz el segmento mide 3,9 m, más que el diámetro de una caja.
   */
  sweepMax: 24,
};

/**
 * Probabilidad de cada objeto según la posición (pesos relativos).
 * Los de delante reciben objetos defensivos; los de detrás, de remontada.
 */
export const ITEM_ODDS = {
  front: { nitro: 2, oil: 5, rocket: 1, shield: 3 },
  middle: { nitro: 3, oil: 3, rocket: 3, shield: 2 },
  back: { nitro: 5, oil: 1, rocket: 4, shield: 1 },
};

/** Controles táctiles (móvil en vertical). Distancias en píxeles CSS, tiempos en ms. */
export const TOUCH = {
  /** Arrastre horizontal para girar al máximo (px). Probar 70/80/100. */
  steerRange: 80,
  /** Zona muerta del giro (fracción de steerRange). El resto se reescala: sin escalón al salir de ella. */
  deadZone: 0.08,
  /** Curva del giro: exponente (1 = lineal). Más de 1 afina las correcciones pequeñas. */
  steerCurve: 1.35,
  /** Fracción de steerRange a partir de la cual el giro se convierte en derrape... */
  driftTrigger: 0.55,
  /** Contravolante: fracción de steerRange al lado contrario del origen donde se llega a contravolante a tope. */
  driftCounterRange: 0.45,
  /** ...si el dedo se queda ahí al menos este tiempo (ms): una esquiva rápida no derrapa. */
  driftDwellMs: 80,
  /** Un derrape pedido que el kart no puede empezar (poca velocidad) se guarda este tiempo (ms) y luego se descarta. */
  driftBufferMs: 120,
  /** Tras soltar un derrape, un toque corto no lanza objeto durante este tiempo (ms). */
  useSuppressMs: 150,
  /** Filtro 1€ del giro del dedo: corte mínimo (Hz), pendiente con la velocidad y corte de la derivada (Hz). */
  filterMinCutoff: 1.5,
  filterBeta: 3,
  filterDCutoff: 1,
  /** Un toque: dura menos que esto... */
  tapMaxMs: 250,
  /** ...y el dedo se mueve menos que esto. */
  tapSlop: 14,
  /** Un deslizamiento vertical: dura menos que esto... */
  swipeMaxMs: 400,
  /** ...y recorre al menos esto en vertical. */
  swipeMin: 45,
};

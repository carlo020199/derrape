// Circuito 15 — Tobogán de las Ánimas (extra, fuera de copa, ★★★). Diseño original, inspirado en la forma de un autódromo de montaña rusa
// (largas subidas y bajadas, rasantes ciegas y una última curva enorme peraltada hacia meta). Una vuelta en sentido horario (curvas a derechas):
//  - recta de meta con una rasante que lanza a la «Caída» (curva derecha en picado, 10 m de bajada), una izquierda y una derecha rápida hasta el valle;
//  - la Horquilla del Valle (150° a derechas, el punto más bajo) y la Subida Ciega: una curva a izquierdas peraltada en plena subida y una recta que
//    acaba en una cresta con el salto gigante XL sobre un barranco;
//  - tras el salto, la bajada de las Eses (izquierda y dos derechas enlazadas) y la Gran Curva Final: 215° a derechas casi sin recta, peraltada,
//    que se abre hacia la recta de meta con el raíl triturbo ×3 antes de la línea.
// Se traza como una poligonal con redondeos de clotoide (ver `clotoide.ts`): sin saltos de radio y con cierre exacto, radio mínimo ≥ 40 m.
// El peralte sale de la curvatura como en la Laguna (11) y la Cresta (14). Turbos de suelo azul ×1,5 y naranja ×1,75, raíl ×3 y rampas con turbo de
// aterrizaje como en el Desván (13).
//
// Coordenadas en el sistema del juego: x, z en metros; rumbo 0 = +z, girar a la izquierda sube el rumbo. Longitud ≈ 1 957 m, desnivel ≈ 20 m.

import { smoothTrack } from "../track";
import { GRIP, TRI_RAIL } from "../tuning";
import { integrarTrazado, perfilAltura, peralteParaCurvatura, piezasDesdeVertices, remuestrear, suavizarCircular, type Vertice } from "./clotoide";
import type { TrackDef, ZoneDef } from "./types";

/** Esquinas de la poligonal (x, z, radio y espiral de su redondeo), en el orden de la vuelta. El vértice 0 es la unión con la recta de meta. */
const V = (x: number, z: number, radio: number, espiral: number): Vertice => ({ x, z, radio, espiral });
export const VERTICES: Vertice[] = [
  V(0, 0, 85, 35), // Gran Curva Final (derecha, peraltada) → recta de meta
  V(0, 432.57, 80, 25), // La Caída (derecha, en picado)
  V(-166.58, 528.74, 90, 25), // Izquierda del Barranco
  V(-219.84, 675.08, 70, 25), // Derecha rápida hacia el valle
  V(-418.7, 675.08, 42, 15), // Horquilla del Valle, primer giro
  V(-454.79, 575.92, 42, 15), // Horquilla del Valle, segundo giro
  V(-319.39, 497.75, 110, 30), // La Subida Ciega (izquierda peraltada en la subida)
  V(-219.21, 222.49, 75, 25), // Las Eses, izquierda (en bajada)
  V(-298.98, 108.56, 70, 25), // Las Eses, primera derecha
  V(-271.21, 4.91, 75, 25), // Las Eses, segunda derecha
  V(-152.51, -26.89, 75, 25), // Entrada a la Gran Curva Final
];
/** Metros de la poligonal (desde el final de la unión) en los que está la salida: 50 m de recta de meta detrás de la línea. */
const DESDE = 50;
/** Se desplaza para centrar el circuito en el terreno del tema (x de −380 a 380, z de −300 a 497). */
const DESPLAZA = { x: 227, z: -225 };

const { piezas, inicio } = piezasDesdeVertices(VERTICES);
const muestras = integrarTrazado(piezas, inicio, 0.25);
const LARGO = muestras[muestras.length - 1]!.s;
const N = Math.round(LARGO / 9);
const puntos = remuestrear(muestras, N, DESDE);

// Peralte (°, + = curva a la izquierda) y ancho a partir de la curvatura, suavizados para que suban y bajen progresivamente.
const PERALTE = { velocidad: 30, mu: GRIP.mu, g: GRIP.g, estilo: 30, tope: 28 };
const bank = suavizarCircular(puntos.map((q) => peralteParaCurvatura(q.k, PERALTE)), 2, 2);
const ancho = suavizarCircular(puntos.map((q) => 16 + 2 * Math.min(1, Math.max(0, (Math.abs(q.k) - 0.012) / 0.012))), 3, 2);

/**
 * Altura de la línea central (m) por claves (metros de vuelta, altura): cresta suave tras la meta que cae en picado a la primera curva, valle
 * de la horquilla (−4 m), subida sostenida de 17 m hasta la cresta del salto XL, bajada de las Eses y subida final hacia meta.
 */
const altura = perfilAltura(
  [
    [0, 9.6],
    [64, 10.4],
    [128, 11.4],
    [209, 10.6],
    [260, 8],
    [330, 3.8],
    [400, 1.8],
    [450, 3],
    [500, 5.2],
    [525, 5.4],
    [570, 3.2],
    [653, 0.5],
    [720, -1.5],
    [800, -4],
    [870, -3.2],
    [919, -2.2],
    [1000, 2.5],
    [1084, 9],
    [1140, 13.5],
    [1200, 10.3],
    [1260, 8.4],
    [1330, 6.5],
    [1400, 3.2],
    [1450, 1.5],
    [1520, 2],
    [1612, 4],
    [1690, 2.8],
    [1760, 2],
    [1830, 2.5],
    [1907, 6],
  ],
  LARGO,
);

const control = puntos.map((q, i) => ({
  x: +(q.x + DESPLAZA.x).toFixed(2),
  z: +(q.z + DESPLAZA.z).toFixed(2),
  y: +altura(q.s).toFixed(2),
  w: +ancho[i]!.toFixed(2),
  bank: +bank[i]!.toFixed(2),
}));

const WIDTH = 16;
const VERGE = 3;
/** Longitud real de la pista suavizada (m): las zonas se escriben en metros desde meta y aquí se pasan a fracciones. */
const LENGTH = smoothTrack(control, WIDTH, 3, VERGE).length;
const m = (d: number) => d / LENGTH;

/** Franja ancha: casi todo el asfalto. Las franjas estrechas son de 3 m (el kart mide 1,8 m). */
const WIDE = { lateralMin: -7.5, lateralMax: 7.5 };
const pad = (type: ZoneDef["type"], from: number, to: number, lateralMin = WIDE.lateralMin, lateralMax = WIDE.lateralMax): ZoneDef => ({
  type,
  from: m(from),
  to: m(to),
  lateralMin,
  lateralMax,
});

// Turbos de suelo (metros desde meta, franja lateral con + = izquierda): en la línea interior de cada apoyo o en las rectas, nunca sobre una rampa.
const pads: ZoneDef[] = [
  // Recta de meta y La Caída
  pad("boostBlue", 22, 28),
  pad("boostOrangeNarrow", 80, 90, -1.5, 1.5),
  pad("boostBlueNarrow", 236, 244, -6, -3),
  pad("boostBlueNarrow", 290, 298, -6, -3),
  // Bajada al valle, izquierda del Barranco y cresta con salto S
  pad("boostOrange", 372, 380),
  pad("boostBlueNarrow", 420, 428, 3, 6),
  pad("boostBlueNarrow", 462, 470, -1, 2),
  pad("boostBlueNarrow", 548, 556, -6, -3),
  // Derecha rápida (abanico) y la recta hasta la horquilla
  pad("boostBlueNarrow", 590, 598, -6, -3),
  pad("boostBlueNarrow", 614, 622, -1, 2),
  pad("boostOrangeNarrow", 640, 650, -1.5, 1.5),
  pad("boostBlue", 700, 706),
  // Horquilla del Valle: línea interior y naranja a la salida
  pad("boostBlueNarrow", 770, 778, -6, -3),
  pad("boostBlueNarrow", 868, 876, -6, -3),
  pad("boostOrange", 930, 938),
  // La Subida Ciega (izquierda peraltada) y la recta hasta la cresta
  pad("boostBlueNarrow", 988, 996, 3, 6),
  pad("boostBlueNarrow", 1028, 1036, -1, 2),
  pad("boostBlueNarrow", 1068, 1076, -6, -3),
  pad("boostOrangeNarrow", 1096, 1104, -1.5, 1.5),
  // Naranja en el labio del salto XL
  pad("boostOrangeNarrow", 1112, 1120, -1.5, 1.5),
  // Aterrizaje y bajada a las Eses
  pad("boostBlue", 1250, 1256),
  pad("boostBlueNarrow", 1290, 1298, 3, 6),
  pad("boostBlueNarrow", 1334, 1342, -1, 2),
  pad("boostOrangeNarrow", 1372, 1380, -1.5, 1.5),
  // Las Eses
  pad("boostBlueNarrow", 1440, 1448, -6, -3),
  pad("boostBlueNarrow", 1516, 1524, -6, -3),
  pad("boostOrange", 1560, 1568),
  // Gran Curva Final: abanico peraltado (del exterior al interior) y naranja a la salida
  pad("boostBlueNarrow", 1724, 1732, 3, 6),
  pad("boostBlueNarrow", 1768, 1776, -1, 2),
  pad("boostBlueNarrow", 1812, 1820, -6, -3),
  pad("boostOrangeNarrow", 1856, 1866, -1.5, 1.5),
  // Raíl triturbo ×3: del ancho de un kart en la recta de meta, antes de la línea. La parrilla (6…36 m detrás) cae dentro, pero sale a ±3 m del eje,
  // fuera de la franja de ±1 m.
  pad("boostTri", LENGTH - 48, LENGTH - 4, -TRI_RAIL.halfWidth, TRI_RAIL.halfWidth),
];

/** Rampa con turbo al aterrizar (S = 4 m, M = 8 m). Solo en la calzada: el arcén queda libre para esquivarla. */
const ramp = (size: "S" | "M", from: number): ZoneDef => ({
  type: "ramp",
  size,
  from: m(from),
  to: m(from + (size === "S" ? 4 : 8)),
  lateralMin: -WIDTH / 2,
  lateralMax: WIDTH / 2,
  landBoost: true,
});

/** Rampa gigante (16 m, labio de 4 m) en la cresta de la recta de la subida, sobre el barranco, con turbo de aterrizaje. */
const giant = (from: number): ZoneDef => ({
  type: "ramp",
  size: "XL",
  from: m(from),
  to: m(from + 16),
  lateralMin: -WIDTH / 2,
  lateralMax: WIDTH / 2,
  landBoost: true,
});

/** Salto gigante de la cresta (el labio está a `JUMP + 16`); debajo, el barranco (fuera de la calzada no hay suelo). */
export const JUMP = 1124;
const ramps: ZoneDef[] = [
  ramp("S", 124), // S · cresta de la recta de meta
  ramp("S", 500), // S · cresta entre la izquierda y la derecha rápida
  giant(JUMP), // XL · cresta de la Subida Ciega, sobre el barranco
  ramp("S", 1388), // S · recta de las Eses
  ramp("M", 1612), // M · entre la segunda derecha y la entrada a la Gran Curva
];
const voids: ZoneDef[] = [1, -1].map((side) => ({
  type: "fall" as const,
  from: m(JUMP + 8),
  to: m(JUMP + 16 + 92),
  lateralMin: side > 0 ? 8.5 : -40,
  lateralMax: side > 0 ? 40 : -8.5,
}));

const def: TrackDef = {
  id: "tobogan-de-las-animas",
  name: "Tobogán de las Ánimas",
  theme: "tobogan",
  laps: 3,
  width: WIDTH,
  verge: VERGE,
  control,
  // Cajas de objetos (m desde meta). Nunca sobre un turbo ni una rampa.
  itemRows: [44, 440, 720, 1012, 1318, 1660].map(m),
  zones: [...pads, ...ramps, ...voids],
  landmarks: [{ kind: "arco-calavera", x: control[0]!.x, z: control[0]!.z }],
  seed: 1515,
};

export default def;

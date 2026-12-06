// Circuito 14 — Cresta del Páramo (extra, fuera de copa, ★★★). Diseño original, inspirado en la forma de un gran premio de bosque y colinas:
// una vuelta larga y fina en sentido antihorario con
//  - una bajada desde la recta de meta hasta una compresión (valle) y una gran subida peraltada en S (la Subida del Sepulcro) con una cima que lanza a
//    una recta de cresta con rampas;
//  - una chicane (derecha-izquierda), una horquilla doble (la Horquilla de las Ánimas) y una cadena de curvas rápidas enlazadas (el Vórtice, un cuenco
//    peraltado de 70° a la izquierda) bajando hasta el valle;
//  - una subida con curva rápida, una gran curva ancha a la izquierda con abanico de turbos y la recta larga del oeste, con un salto gigante XL
//    sobre un barranco y, antes de meta, el raíl triturbo ×3.
// Se traza como una poligonal con redondeos de clotoide (ver `clotoide.ts`): sin saltos de radio y con cierre exacto. El peralte sale de la curvatura
// como en la Laguna (circuito 11). Turbos de suelo azul ×1,5 y naranja ×1,75, raíl ×3 y rampas con turbo de aterrizaje como en el Desván (13).
//
// Coordenadas en el sistema del juego: x, z en metros; rumbo 0 = +z, girar a la izquierda sube el rumbo. En el plano de diseño (este, norte) el
// circuito es antihorario; el juego tiene +x a la izquierda, así que se espeja (x = −este). Longitud ≈ 1 921 m, desnivel ≈ 18 m.

import { smoothTrack } from "../track";
import { GRIP, TRI_RAIL } from "../tuning";
import { integrarTrazado, perfilAltura, peralteParaCurvatura, piezasDesdeVertices, remuestrear, suavizarCircular, type Vertice } from "./clotoide";
import type { TrackDef, ZoneDef } from "./types";

/** Esquinas de la poligonal en el plano de diseño (este, norte, radio y espiral de su redondeo), en el orden de la vuelta. El vértice 0 es la unión con la recta de meta. */
const V = (este: number, norte: number, radio: number, espiral: number): Vertice => ({ x: -este, z: norte, radio, espiral });
export const VERTICES: Vertice[] = [
  V(-350, -50, 70, 25), // Unión: curva del oeste que desemboca en la recta de meta
  V(-85, -50, 55, 20), // La Compresión (izquierda, valle)
  V(-16, -10, 65, 25), // Subida del Sepulcro (derecha, peraltada)
  V(88, -59, 80, 25), // Cima (izquierda) y salida a la recta de cresta
  V(285, 79, 55, 20), // Chicane, primera curva (izquierda)
  V(307, 161, 55, 20), // Chicane, segunda curva (derecha)
  V(377, 210, 34, 12), // La Horquilla, primer giro
  V(272, 293, 40, 15), // La Horquilla, segundo giro
  V(162, 303, 70, 25), // Entrada al Vórtice (derecha)
  V(78, 374, 65, 22), // El Vórtice (izquierda, peralte máximo)
  V(-22, 316, 85, 25), // Salida del Vórtice (derecha)
  V(-138, 347, 120, 25), // Curva rápida de la Lanzadera (izquierda)
  V(-350, 327, 90, 25), // Gran curva ancha del oeste (izquierda)
];
/** Metros de la poligonal (desde el final de la unión) en los que está la salida: 50 m de recta de meta detrás de la línea. */
const DESDE = 50;
/** Se desplaza para centrar el circuito en el mundo del tema (el terreno cubre x de -380 a 380 y z de -300 a 497). */
const DESPLAZA = { x: 13, z: -64 };

const { piezas, inicio } = piezasDesdeVertices(VERTICES);
const muestras = integrarTrazado(piezas, inicio, 0.25);
const LARGO = muestras[muestras.length - 1]!.s;
const N = Math.round(LARGO / 9);
const puntos = remuestrear(muestras, N, DESDE);

// Peralte (°, + = curva a la izquierda) y ancho a partir de la curvatura, suavizados para que suban y bajen progresivamente.
const PERALTE = { velocidad: 30, mu: GRIP.mu, g: GRIP.g, estilo: 30, tope: 28 };
const bank = suavizarCircular(puntos.map((q) => peralteParaCurvatura(q.k, PERALTE)), 2, 2);
const ancho = suavizarCircular(puntos.map((q) => 16 + 2 * Math.min(1, Math.max(0, (Math.abs(q.k) - 0.012) / 0.012))), 3, 2);

/** Altura de la línea central (m) por claves (metros de vuelta, altura): baja al valle de la Compresión, sube por el Sepulcro a la cresta, desciende al Vórtice y sube a meta. */
const altura = perfilAltura(
  [
    [0, 20],
    [40, 19.5],
    [110, 14.5],
    [190, 3],
    [265, 10],
    [335, 16.5],
    [400, 18],
    [520, 17],
    [600, 15.5],
    [700, 13],
    [800, 11],
    [900, 9],
    [985, 6],
    [1040, 3.5],
    [1100, 4],
    [1190, 7],
    [1300, 10.5],
    [1379, 13],
    [1450, 16],
    [1537, 18.5],
    [1700, 19.5],
    [1850, 20.2],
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
// 21 azules (×1,5) y 8 naranjas (×1,75), más el raíl.
const pads: ZoneDef[] = [
  // Recta de meta y bajada
  pad("boostBlue", 22, 28),
  pad("boostOrangeNarrow", 66, 74, 3, 6),
  // La Compresión (izquierda) y la Subida del Sepulcro (derecha, peraltada)
  pad("boostBlueNarrow", 130, 138, 3, 6),
  pad("boostBlueNarrow", 192, 200, -6, -3),
  pad("boostOrangeNarrow", 236, 246, -1.5, 1.5),
  // Cima y lanzamiento a la recta de cresta
  pad("boostBlueNarrow", 292, 300, 3, 6),
  pad("boostOrange", 354, 362),
  pad("boostBlue", 430, 436),
  pad("boostBlueNarrow", 496, 502, -1, 2),
  // Chicane
  pad("boostBlueNarrow", 540, 548, 3, 6),
  pad("boostBlueNarrow", 586, 594, -1, 2),
  pad("boostBlueNarrow", 622, 630, -6, -3),
  // La Horquilla: línea interior y naranja a la salida
  pad("boostBlueNarrow", 700, 708, 3, 6),
  pad("boostOrange", 752, 760),
  pad("boostBlue", 820, 826),
  // Entrada al Vórtice y abanico dentro del cuenco (del exterior al interior)
  pad("boostBlueNarrow", 925, 933, -6, -3),
  pad("boostBlueNarrow", 996, 1004, -6, -3),
  pad("boostBlueNarrow", 1030, 1038, -1, 2),
  pad("boostBlueNarrow", 1062, 1070, 3, 6),
  pad("boostOrangeNarrow", 1074, 1084, -1.5, 1.5),
  // Salida del Vórtice y la Lanzadera
  pad("boostBlueNarrow", 1130, 1138, -6, -3),
  pad("boostBlue", 1250, 1256),
  pad("boostBlueNarrow", 1280, 1288, 3, 6),
  pad("boostOrangeNarrow", 1330, 1340, -1.5, 1.5),
  // Gran curva ancha del oeste: abanico y naranja a la salida
  pad("boostBlueNarrow", 1400, 1408, -6, -3),
  pad("boostBlueNarrow", 1440, 1448, -1, 2),
  pad("boostBlueNarrow", 1480, 1488, 3, 6),
  pad("boostOrange", 1520, 1528),
  // Naranja en el labio del salto grande
  pad("boostOrangeNarrow", 1542, 1552, -1.5, 1.5),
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

/** Rampa gigante (16 m, labio de 4 m) sobre el barranco de la recta del oeste, con turbo de aterrizaje. */
const giant = (from: number): ZoneDef => ({
  type: "ramp",
  size: "XL",
  from: m(from),
  to: m(from + 16),
  lateralMin: -WIDTH / 2,
  lateralMax: WIDTH / 2,
  landBoost: true,
});

/** Salto gigante de la recta del oeste (el labio está a `JUMP + 16`); debajo, el barranco (fuera de la calzada no hay suelo). */
export const JUMP = 1560;
const ramps: ZoneDef[] = [
  ramp("M", 392), // M · recta de cresta, tras la cima
  ramp("S", 470), // S · recta de cresta
  ramp("S", 776), // S · salida de la Horquilla
  ramp("S", 1318), // S · recta de la Lanzadera
  giant(JUMP), // XL · recta del oeste, sobre el barranco
];
const voids: ZoneDef[] = [1, -1].map((side) => ({
  type: "fall" as const,
  from: m(JUMP + 8),
  to: m(JUMP + 16 + 92),
  lateralMin: side > 0 ? 8.5 : -40,
  lateralMax: side > 0 ? 40 : -8.5,
}));

const def: TrackDef = {
  id: "cresta-del-paramo",
  name: "Cresta del Páramo",
  theme: "cresta",
  laps: 3,
  width: WIDTH,
  verge: VERGE,
  control,
  // Cajas de objetos (m desde meta). Nunca sobre un turbo ni una rampa.
  itemRows: [40, 340, 640, 880, 1200, 1506].map(m),
  zones: [...pads, ...ramps, ...voids],
  landmarks: [{ kind: "arco-calavera", x: control[0]!.x, z: control[0]!.z }],
  seed: 1414,
};

export default def;

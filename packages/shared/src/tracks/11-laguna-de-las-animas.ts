// Circuito 11 — Laguna de las Ánimas (extra, fuera de copa, ★★★). Diseño original.
//
// REDISEÑO (T4): mismo espíritu antihorario de gran premio clásico (bajada tras meta, curva amplia, esses rápidas,
// zambullida y subida hasta meta), sin nombres ni logos oficiales, pero pensado para que un kart a fondo NO pierda velocidad:
//  - Se traza como una poligonal con redondeos de clotoide (ver `clotoide.ts`): la curvatura sube y baja linealmente, sin
//    saltos de radio entre recta y curva, y la vuelta cierra exactamente.
//  - Radio mínimo 30 m (la horquilla); el resto, 35–90 m. El peralte sale de la curvatura (`peralteParaCurvatura`): el agarre
//    lateral (μ = 1,1, g) sostiene 30 m/s en cada curva, así que el tope de agarre del kart (`gripCap`) nunca baja de la punta.
//  - Una gran curva peraltada rápida (la del Sol Negro: dos arcos de R 70–75 m con ~28° de peralte) y esses a derechas e
//    izquierdas con peralte que cambia de signo de forma progresiva.
//  - Turbos de suelo (azul ×1,5 y naranja ×1,75, ancho y franja), raíl triturbo ×3 antes de meta y rampas-mueble con turbo
//    de aterrizaje como en el Desván (circuito 13): saltos de aterrizaje limpio sobre rectas con peralte < 10°.
//
// Coordenadas en el sistema del juego: x, z en metros; rumbo 0 = +z, girar a la izquierda sube el rumbo.
// Desnivel ≈ 34 m. Longitud ≈ 1 885 m.

import { smoothTrack } from "../track";
import { GRIP, TRI_RAIL } from "../tuning";
import { integrarTrazado, perfilAltura, peralteParaCurvatura, piezasDesdeVertices, remuestrear, suavizarCircular, type Vertice } from "./clotoide";
import type { TrackDef, ZoneDef } from "./types";

/** Esquinas de la poligonal (x, z, radio y espiral de su redondeo), en el orden de la vuelta. El vértice 0 es la unión con la recta de meta. */
const V = (x: number, z: number, radio: number, espiral: number): Vertice => ({ x, z, radio, espiral });
const VERTICES: Vertice[] = [
  V(0, 0, 55, 25), // Unión: sube hacia la recta de meta
  V(4.94, 283.08, 80, 25), // Ese del Sepulturero (izquierda)
  V(38.39, 343.43, 60, 20), // Ese del Sepulturero (derecha)
  V(30.98, 428.11, 70, 25), // Curva del Sol Negro, primer arco
  V(116.78, 500.1, 75, 25), // Curva del Sol Negro, segundo arco
  V(372.75, 431.51, 75, 25), // Fin de la diagonal alta
  V(401.22, 325.26, 90, 20), // Esses del Osario (derecha)
  V(446.22, 247.32, 90, 20), // Esses del Osario (izquierda)
  V(442.03, 127.39, 90, 25), // Bajada de la Laguna
  V(395.55, 27.7, 70, 25), // Bajada de la Laguna
  V(274.81, -4.66, 45, 25), // La Herradura
  V(220.45, 198.19, 30, 15), // La Calabaza, primer giro de la horquilla (derecha)
  V(141.67, 184.3, 30, 15), // La Calabaza, segundo giro
  V(157.79, 0, 35, 20), // Zambullido
];
/** Metros de la poligonal (desde el final de la unión) en los que está la salida: 60 m de recta de meta detrás de la línea. */
const DESDE = 60;
/** Se desplaza para centrar el circuito en el mundo del tema (el terreno cubre x de -380 a 380 y z de -300 a 497): queda en x -223…222, z -190…302. */
const DESPLAZA = { x: -223, z: -190 };

const { piezas, inicio } = piezasDesdeVertices(VERTICES);
const muestras = integrarTrazado(piezas, inicio, 0.25);
const LARGO = muestras[muestras.length - 1]!.s;
const N = Math.round(LARGO / 9);
const puntos = remuestrear(muestras, N, DESDE);

// Peralte (° , + = curva a la izquierda) y ancho a partir de la curvatura. Se suaviza ±18 m para que suba y baje progresivamente.
const PERALTE = { velocidad: 30, mu: GRIP.mu, g: GRIP.g, estilo: 30, tope: 28 };
const bankRaw = puntos.map((q) => peralteParaCurvatura(q.k, PERALTE));
const bank = suavizarCircular(bankRaw, 2, 2);
const anchoRaw = puntos.map((q) => 16 + 2 * Math.min(1, Math.max(0, (Math.abs(q.k) - 0.012) / 0.012)));
const ancho = suavizarCircular(anchoRaw, 3, 2);

/** Altura de la línea central (m) por claves (metros de vuelta, altura): baja hasta la Herradura y sube por el infield hasta meta. */
const altura = perfilAltura(
  [
    [0, 34],
    [60, 34],
    [122, 32.5],
    [257, 28.5],
    [457, 23],
    [615, 19.5],
    [750, 15.5],
    [950, 10],
    [1131, 4.5],
    [1200, 1],
    [1248, 0.5],
    [1365, 8],
    [1430, 11.5],
    [1494, 12],
    [1560, 10.5],
    [1620, 8],
    [1672, 8.5],
    [1750, 17.5],
    [1825, 27.5],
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

// Turbos de suelo (metros desde meta, franja lateral con + = izquierda). Siempre en salidas de curva o en rectas, nunca sobre una rampa.
const pads: ZoneDef[] = [
  // Esses del Sepulturero: línea interior de cada apoyo
  pad("boostBlueNarrow", 176, 184, 2, 5),
  pad("boostBlueNarrow", 240, 248, -5, -2),
  // Curva del Sol Negro: abanico del exterior al interior y naranja en la salida
  pad("boostBlueNarrow", 288, 296, -6, -3),
  pad("boostBlueNarrow", 322, 330, -1, 2),
  pad("boostBlueNarrow", 404, 412, 3, 6),
  pad("boostOrange", 448, 456),
  // Esses del Osario
  pad("boostBlue", 722, 728),
  pad("boostBlueNarrow", 760, 768, -5, -2),
  pad("boostBlueNarrow", 842, 850, 2, 5),
  pad("boostOrangeNarrow", 898, 908, -1.5, 1.5),
  // Bajada de la Laguna y Herradura
  pad("boostBlueNarrow", 984, 992, 3, 6),
  pad("boostBlueNarrow", 1122, 1130, 3, 6),
  pad("boostOrange", 1134, 1142),
  pad("boostBlueNarrow", 1204, 1212, 3, 6),
  // La Calabaza: línea interior (derecha) y naranja de franja a la salida
  pad("boostBlueNarrow", 1468, 1476, -6, -3),
  pad("boostOrangeNarrow", 1498, 1508, -1.5, 1.5),
  // Zambullido y unión
  pad("boostOrangeNarrow", 1652, 1660, 3, 6),
  pad("boostBlueNarrow", 1676, 1684, -1.5, 1.5),
  pad("boostBlueNarrow", 1740, 1748, -6, -3),
  pad("boostBlueNarrow", 1768, 1776, -1, 2),
  pad("boostBlueNarrow", 1796, 1804, 3, 6),
  // Raíl triturbo ×3: 50 m del ancho de un kart en la recta de meta, antes de la línea. La parrilla (6…36 m detrás) cae dentro, pero sale
  // a ±3 m del eje, fuera de la franja de ±1 m.
  pad("boostTri", LENGTH - 55, LENGTH - 5, -TRI_RAIL.halfWidth, TRI_RAIL.halfWidth),
];

/** Rampa-mueble (S = 4 m, M = 8 m) con turbo al aterrizar. Solo en la calzada: el arcén queda libre para esquivarla. */
const ramp = (size: "S" | "M", from: number): ZoneDef => ({
  type: "ramp",
  size,
  from: m(from),
  to: m(from + (size === "S" ? 4 : 8)),
  lateralMin: -WIDTH / 2,
  lateralMax: WIDTH / 2,
  landBoost: true,
});

/** Rampa gigante (16 m, labio de 4 m) sobre la laguna: el salto grande del circuito, con turbo de aterrizaje. */
const giant = (from: number): ZoneDef => ({
  type: "ramp",
  size: "XL",
  from: m(from),
  to: m(from + 16),
  lateralMin: -WIDTH / 2,
  lateralMax: WIDTH / 2,
  landBoost: true,
});

/** Salto gigante de la diagonal alta (lip a 502 m) y laguna espectral debajo (fuera de la calzada no hay suelo). */
const JUMP = 486;
const ramps: ZoneDef[] = [
  giant(JUMP), // XL · diagonal alta, sobre la laguna
  ramp("S", 912), // S · salida de las Esses del Osario
  ramp("M", 1272), // M · Cuesta de los Faroles
  ramp("S", 1314), // S · Cuesta de los Faroles
  ramp("S", 1528), // S · bajada tras la Calabaza
];
const voids: ZoneDef[] = [1, -1].map((side) => ({
  type: "fall" as const,
  from: m(JUMP + 8),
  to: m(JUMP + 16 + 92),
  lateralMin: side > 0 ? 8.5 : -40,
  lateralMax: side > 0 ? 40 : -8.5,
}));

const def: TrackDef = {
  id: "laguna-de-las-animas",
  name: "Laguna de las Ánimas",
  theme: "animas",
  laps: 3,
  width: WIDTH,
  verge: VERGE,
  control,
  // Cajas de objetos (m desde meta). Nunca sobre un turbo ni una rampa.
  itemRows: [40, 335, 640, 1000, 1330, 1580].map(m),
  zones: [...pads, ...ramps, ...voids],
  landmarks: [
    { kind: "campanario", x: -150, z: 40 },
    { kind: "laguna", x: 60, z: 30 },
    { kind: "calabaza", x: -35, z: 10 },
    { kind: "arco-calavera", x: control[0]!.x, z: control[0]!.z }, // sustituye al arco de salida genérico
  ],
  seed: 1111,
};

export default def;

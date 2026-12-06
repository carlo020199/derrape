import { describe, expect, it } from "vitest";
import { botInput } from "./bot";
import { createKart } from "./kart";
import { createProgress, needsRespawn, respawnKart, updateProgress } from "./race";
import { pointAt, stepKartOnTrack, type Track } from "./track";
import { findTrack } from "./tracks/index";
import { buildTrackFromDef, type TrackDef } from "./tracks/types";
import { measureSmoothness } from "./trackSmoothness";
import { KART, PADS, PHYSICS_DT, TRI_RAIL, isPadType } from "./tuning";

// Trazado de la Laguna ANTES del rediseño de la noche T4 (commit 7cf9d86): (x, z, altura, ancho, peralte).
// Se conserva aquí solo para demostrar el «antes» de la velocidad en curva con la misma simulación.
const ANTIGUO: [number, number, number, number, number][] = [
  [-75, 95, 34, 16, 0],
  [-62, 150, 31.4, 16, 0],
  [-52, 185, 25.2, 18, 26],
  [-35, 200, 21.4, 18, 10],
  [-12, 190, 18, 18, -8],
  [12, 196, 16, 16, 0],
  [40, 202, 14, 16, 23],
  [68, 190, 12, 16, 23],
  [85, 160, 10, 16, 5],
  [97, 120, 8, 16, 0],
  [110, 60, 2, 16, 0],
  [125, 0, -1, 16, 0],
  [135, -40, -3, 16, 26],
  [128, -68, -4, 16, 18],
  [100, -78, -3, 16, 26],
  [68, -72, 1, 15, 26],
  [45, -52, 6, 15, 10],
  [20, -15, 11, 15, 0],
  [-5, 20, 14, 15, -5],
  [-25, 42, 15, 16, -26],
  [-45, 47, 15, 16, -11],
  [-56, 35, 14, 16, -12],
  [-60, 5, 13, 15, -20],
  [-57, -18, 12, 15, -26],
  [-46, -33, 11, 15, -9],
  [-32, -40, 10, 15, 5],
  [-28, -53, 9, 15, 10],
  [-40, -68, 8, 15, 18],
  [-58, -82, 7, 15, -3],
  [-64, -100, 7, 16, -10],
  [-50, -113, 6.4, 16, -11],
  [-30, -106, 3, 15, -24],
  [-12, -90, -1.1, 15, -2],
  [0, -77, -3.9, 15, 8],
  [20, -78, -5.2, 15, 24],
  [35, -90, -3.1, 16, 26],
  [48, -110, 1, 16, 15],
  [58, -135, 5.6, 16, 26],
  [55, -158, 9.5, 16, 17],
  [35, -170, 13.5, 16, 26],
  [5, -170, 18.6, 16, 10],
  [-30, -162, 24.7, 16, 25],
  [-60, -140, 28, 16, 0],
  [-92, -112, 31, 16, 26],
  [-102, -75, 33, 16, 5],
  [-104, -30, 34, 16, 0],
  [-96, 20, 35, 16, 0],
  [-86, 60, 35, 16, 0],
];

const antiguo = (): TrackDef => ({
  id: "laguna-antigua",
  name: "Laguna (antes de T4)",
  theme: "animas",
  laps: 3,
  width: 14,
  verge: 3,
  control: ANTIGUO.map(([x, z, y, w, bank]) => ({ x, z, y, w, bank })),
  itemRows: [],
  zones: [],
  seed: 1111,
});

/** Radio de curva (m) con el que se mide: cuerda de ±8 m, como el tope de agarre del kart (`curveRadius` en track.ts). */
function radio(track: Track, d: number): number {
  const a = pointAt(track, d - 8);
  const b = pointAt(track, d);
  const c = pointAt(track, d + 8);
  const ab = Math.hypot(b.x - a.x, b.z - a.z);
  const bc = Math.hypot(c.x - b.x, c.z - b.z);
  const ac = Math.hypot(c.x - a.x, c.z - a.z);
  const area2 = Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x));
  return area2 < 1e-3 ? Infinity : (ab * bc * ac) / (2 * area2);
}

/**
 * Una vuelta del piloto automático sin turbos de suelo ni rampas (el bot solo suelta el gas si la curva no cabe).
 * Devuelve la velocidad mínima dentro de las curvas de radio < 100 m (descontando la salida parado), el peor tramo y el tiempo.
 */
function vueltaSinTurbos(def: TrackDef) {
  const track = buildTrackFromDef({ ...def, zones: [] });
  const pose = pointAt(track, 0);
  const s = createKart(pose.x, pose.z, pose.heading);
  s.speed = 12;
  const p = createProgress();
  let time = 0;
  let respawns = 0;
  let min = Infinity;
  let at = 0;
  let curvasM = 0;
  while (p.finishTime === null && time < 150) {
    const c = stepKartOnTrack(s, botInput({ lane: 0, lookAhead: 12 }, s, track), PHYSICS_DT, track);
    time += PHYSICS_DT;
    if (c.distance > 80 && radio(track, c.distance) < 100) {
      curvasM += s.speed * PHYSICS_DT;
      if (s.speed < min) [min, at] = [s.speed, c.distance];
    }
    updateProgress(p, track, c.distance, time, 1);
    if (needsRespawn(s, p, PHYSICS_DT)) {
      respawnKart(s, p, track);
      respawns++;
    }
  }
  return { min, at, time: p.finishTime, respawns, curvasM, track };
}

/** Vuelta del bot con todo (turbos, raíl y rampas): tiempo, reapariciones y saltos aterrizados. */
function vueltaConTodo(def: TrackDef) {
  const track = buildTrackFromDef(def);
  const pose = pointAt(track, 0);
  const s = createKart(pose.x, pose.z, pose.heading);
  s.speed = 12;
  const p = createProgress();
  let time = 0;
  let respawns = 0;
  let saltos = 0;
  while (p.finishTime === null && time < 150) {
    const was = s.airborne;
    const c = stepKartOnTrack(s, botInput({ lane: 0, lookAhead: 12 }, s, track), PHYSICS_DT, track);
    if (was && !s.airborne) saltos++;
    time += PHYSICS_DT;
    updateProgress(p, track, c.distance, time, 1);
    if (needsRespawn(s, p, PHYSICS_DT)) {
      respawnKart(s, p, track);
      respawns++;
    }
  }
  return { time: p.finishTime, respawns, saltos };
}

describe("Laguna de las Ánimas: curvas fluidas", () => {
  it("antes del rediseño el kart a fondo caía a ≈13 m/s en las curvas estrechas (agarre, no peralte mal orientado)", () => {
    const r = vueltaSinTurbos(antiguo());
    expect(r.respawns).toBe(0);
    expect(r.min).toBeLessThan(0.55 * KART.maxSpeed);
  });

  it("ahora la velocidad mínima en curva es ≥ 95 % de la punta, sin turbos y sin rampas", async () => {
    const r = vueltaSinTurbos(await findTrack("laguna-de-las-animas")!.load());
    expect(r.respawns).toBe(0);
    expect(r.time).not.toBeNull();
    expect(r.curvasM).toBeGreaterThan(500);
    expect(r.min, `mínima ${r.min.toFixed(1)} m/s en ${r.at.toFixed(0)} m`).toBeGreaterThanOrEqual(0.95 * KART.maxSpeed);
  });

  it("el radio de curva no baja de 29 m en toda la vuelta y el peralte va hacia dentro de la curva", async () => {
    const track = buildTrackFromDef(await findTrack("laguna-de-las-animas")!.load());
    let minRadius = Infinity;
    let wrong = 0;
    for (let d = 0; d < track.length; d += 1) {
      const r = radio(track, d);
      minRadius = Math.min(minRadius, r);
      const a = pointAt(track, d - 6);
      const b = pointAt(track, d + 6);
      let dh = b.heading - a.heading;
      while (dh > Math.PI) dh -= Math.PI * 2;
      while (dh < -Math.PI) dh += Math.PI * 2;
      // dh > 0: gira a la izquierda, y el peralte positivo es hacia la izquierda.
      if (r < 120 && Math.abs(pointAt(track, d).bank) > 5 && Math.sign(dh) !== Math.sign(pointAt(track, d).bank)) wrong++;
    }
    expect(minRadius).toBeGreaterThanOrEqual(29);
    expect(wrong).toBe(0);
  });

  it("es antihoraria (una vuelta de giro neto a la izquierda), cierra y mide ≈1 885 m", async () => {
    const track = buildTrackFromDef(await findTrack("laguna-de-las-animas")!.load());
    expect(track.length).toBeGreaterThan(1850);
    expect(track.length).toBeLessThan(1920);
    let turned = 0;
    for (let d = 0; d < track.length; d += 2) {
      let dh = pointAt(track, d + 2).heading - pointAt(track, d).heading;
      while (dh > Math.PI) dh -= Math.PI * 2;
      while (dh < -Math.PI) dh += Math.PI * 2;
      turned += dh;
    }
    expect(turned).toBeGreaterThan(Math.PI * 2 - 0.2);
    expect(turned).toBeLessThan(Math.PI * 2 + 0.2);
  });

  it("cumple los límites de suavidad del Desván (pendiente, peralte y su ritmo) y los tramos no contiguos están a ≥ 38 m", async () => {
    const track = buildTrackFromDef(await findTrack("laguna-de-las-animas")!.load());
    const m = measureSmoothness(track);
    expect(m.maxGrade).toBeLessThanOrEqual(0.22);
    expect(m.maxBank).toBeLessThanOrEqual(30);
    expect(m.maxBankRate).toBeLessThanOrEqual(1.5);
    expect(m.maxBankAccel).toBeLessThanOrEqual(0.15);
    expect(m.maxNormalJump).toBeLessThanOrEqual(3);
    const pts = track.points;
    let min = Infinity;
    for (let i = 0; i < pts.length; i += 2) {
      for (let j = i + 1; j < pts.length; j += 2) {
        const gap = Math.abs(track.lengths[j]! - track.lengths[i]!);
        if (Math.min(gap, track.length - gap) < 120) continue;
        min = Math.min(min, Math.hypot(pts[i]!.x - pts[j]!.x, pts[i]!.z - pts[j]!.z));
      }
    }
    expect(min).toBeGreaterThanOrEqual(38);
  });
});

describe("Laguna de las Ánimas: turbos y saltos como el Desván", () => {
  it("tiene azules (×1,5), naranjas (×1,75) y el raíl triturbo (×3) de 50 m, y los pads no se solapan", async () => {
    const track = buildTrackFromDef(await findTrack("laguna-de-las-animas")!.load());
    const pads = track.zones.filter((z) => isPadType(z.type));
    expect(pads.filter((z) => z.type.startsWith("boostBlue")).length).toBeGreaterThanOrEqual(10);
    expect(pads.filter((z) => z.type.startsWith("boostOrange")).length).toBeGreaterThanOrEqual(4);
    expect(PADS.boostBlue.mult).toBe(1.5);
    expect(PADS.boostOrange.mult).toBe(1.75);
    const tri = pads.filter((z) => z.type === "boostTri");
    expect(tri).toHaveLength(1);
    expect(tri[0]!.to - tri[0]!.from).toBeCloseTo(50, 0);
    expect(tri[0]!.lateralMax).toBe(TRI_RAIL.halfWidth);
    const sorted = [...pads].sort((a, b) => a.from - b.from);
    for (let i = 1; i < sorted.length; i++) expect(sorted[i]!.from, `solape en ${sorted[i]!.from.toFixed(0)} m`).toBeGreaterThan(sorted[i - 1]!.to);
    for (const z of pads) {
      expect(z.lateralMin).toBeGreaterThanOrEqual(-track.width / 2);
      expect(z.lateralMax).toBeLessThanOrEqual(track.width / 2);
    }
  });

  it("las rampas (S, M y XL) llevan turbo de aterrizaje y ninguna cae encima de un turbo ni de otra rampa", async () => {
    const track = buildTrackFromDef(await findTrack("laguna-de-las-animas")!.load());
    const ramps = track.zones.filter((z) => z.type === "ramp" && z.size);
    expect(ramps.map((z) => z.size).sort()).toEqual(["M", "S", "S", "S", "XL"]);
    for (const z of ramps) expect(z.landBoost, `${z.size} @${z.from.toFixed(0)}`).toBe(true);
    for (const z of ramps) {
      for (const other of track.zones.filter((q) => q !== z && (isPadType(q.type) || q.type === "ramp") && q.lateralMax > z.lateralMin && q.lateralMin < z.lateralMax)) {
        expect(other.to <= z.from || other.from >= z.to, `${z.size} @${z.from.toFixed(0)} con ${other.type} @${other.from.toFixed(0)}`).toBe(true);
      }
    }
  });

  it("el bot da la vuelta con turbos y rampas sin reaparecer y más rápido que sin ellos", async () => {
    const def = await findTrack("laguna-de-las-animas")!.load();
    const con = vueltaConTodo(def);
    expect(con.respawns).toBe(0);
    expect(con.time).not.toBeNull();
    expect(con.time!).toBeLessThan(vueltaSinTurbos(def).time! - 8);
    expect(con.saltos).toBe(5);
  });
});


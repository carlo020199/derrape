import { describe, expect, it } from "vitest";
import { botInput } from "./bot";
import { createKart, giveBoost, stepKart, type KartInput } from "./kart";
import { createProgress, needsRespawn, respawnKart, updateProgress } from "./race";
import { closestPoint, gridPose, pointAt, stepKartOnTrack, surfaceAt, type Track } from "./track";
import { measureSmoothness } from "./trackSmoothness";
import { findTrack, TRACKS } from "./tracks/index";
import { buildTrackFromDef, type TrackDef } from "./tracks/types";
import { KART, LANDING, PADS, PHYSICS_DT, TRI_RAIL, isPadType } from "./tuning";

const ID = "tobogan-de-las-animas";
const GAS: KartInput = { steer: 0, throttle: true, brake: false, drift: false };

async function load(): Promise<{ def: TrackDef; track: Track }> {
  const def = await findTrack(ID)!.load();
  return { def, track: buildTrackFromDef(def) };
}

/** Una vuelta de bot. Devuelve el tiempo (s), las reapariciones y la velocidad mínima en curva cerrada (R < 100 m) sobre el suelo. */
function botLap(track: Track): { time: number | null; respawns: number } {
  const pose = pointAt(track, 0);
  const s = createKart(pose.x, pose.z, pose.heading);
  s.speed = 12;
  const p = createProgress();
  let time = 0;
  let respawns = 0;
  while (p.finishTime === null && time < 150) {
    const c = stepKartOnTrack(s, botInput({ lane: 0, lookAhead: 12 }, s, track), PHYSICS_DT, track);
    time += PHYSICS_DT;
    updateProgress(p, track, c.distance, time, 1);
    if (needsRespawn(s, p, PHYSICS_DT)) {
      respawnKart(s, p, track);
      respawns++;
    }
  }
  return { time: p.finishTime, respawns };
}

/** Radio de curva (m) con cuerda de ±8 m, como el tope de agarre del kart. */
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

describe("Tobogán de las Ánimas: trazado", () => {
  it("está en el selector (número 15), fuera de copa, con 3 vueltas, ancho 16 y relieve", async () => {
    const entry = findTrack(ID)!;
    expect(entry.number).toBe(15);
    expect(entry.cup).toBeNull();
    expect(TRACKS.filter((t) => t.number === 15)).toHaveLength(1);
    const { def, track } = await load();
    expect(def.id).toBe(ID);
    expect(def.theme).toBe("tobogan");
    expect(def.laps).toBe(3);
    expect(track.width).toBe(16);
    expect(track.relief).toBe(true);
    expect(track.length).toBeGreaterThan(1900);
    expect(track.length).toBeLessThan(2050);
  });

  it("los tramos no contiguos están a ≥ 55 m entre ejes (closestPoint es global)", async () => {
    const { track } = await load();
    const pts = track.points;
    let min = Infinity;
    for (let i = 0; i < pts.length; i += 2) {
      for (let j = i + 1; j < pts.length; j += 2) {
        const gap = Math.abs(track.lengths[j]! - track.lengths[i]!);
        if (Math.min(gap, track.length - gap) < 150) continue;
        min = Math.min(min, Math.hypot(pts[i]!.x - pts[j]!.x, pts[i]!.z - pts[j]!.z));
      }
    }
    expect(min).toBeGreaterThanOrEqual(55);
  });

  it("es fluido: radio mínimo ≥ 40 m, peralte progresivo y pendiente moderada", async () => {
    const { track } = await load();
    let minR = Infinity;
    for (let d = 10; d < track.length - 10; d += 2) minR = Math.min(minR, radio(track, d));
    expect(minR).toBeGreaterThanOrEqual(40);
    const m = measureSmoothness(track);
    expect(m.maxGrade).toBeLessThanOrEqual(0.2);
    expect(m.maxBank).toBeLessThanOrEqual(30);
    expect(m.maxBankRate).toBeLessThanOrEqual(1.5);
    expect(m.maxBankAccel).toBeLessThanOrEqual(0.15);
    expect(m.maxNormalJump).toBeLessThanOrEqual(3);
  });

  it("un bot completa la vuelta sin reaparecer, sin turbos (≈ 70–80 s) y con ellos es más rápido (≈ 45–60 s)", async () => {
    const { track } = await load();
    const plain = botLap({ ...track, zones: [] });
    expect(plain.respawns).toBe(0);
    expect(plain.time).not.toBeNull();
    expect(plain.time!).toBeGreaterThan(70);
    expect(plain.time!).toBeLessThan(80);
    const boosted = botLap(track);
    expect(boosted.respawns).toBe(0);
    expect(boosted.time).not.toBeNull();
    expect(boosted.time!).toBeLessThan(plain.time!);
    expect(boosted.time!).toBeGreaterThan(45);
  });

  it("el bot a fondo no pierde velocidad en las curvas (≥ 90 % de la punta) sin turbos ni rampas", async () => {
    const { track } = await load();
    const flat = { ...track, zones: [] };
    const pose = pointAt(track, 0);
    const s = createKart(pose.x, pose.z, pose.heading);
    s.speed = 12;
    const p = createProgress();
    let time = 0;
    let vmin = Infinity;
    while (p.finishTime === null && time < 150) {
      const c = stepKartOnTrack(s, botInput({ lane: 0, lookAhead: 12 }, s, flat), PHYSICS_DT, flat);
      time += PHYSICS_DT;
      updateProgress(p, flat, c.distance, time, 1);
      if (c.distance > 150 && c.distance < track.length - 100 && radio(track, c.distance) < 100) vmin = Math.min(vmin, s.speed);
    }
    expect(vmin).toBeGreaterThan(KART.maxSpeed * 0.9);
  });
});

describe("Tobogán de las Ánimas: forma de montaña rusa (desnivel, rasantes ciegas, curva final peraltada)", () => {
  /** Giro neto (°, + izquierda) del rumbo entre dos distancias. */
  async function giro(a: number, b: number) {
    const { track } = await load();
    let d = ((pointAt(track, b).heading - pointAt(track, a).heading) * 180) / Math.PI;
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    return d;
  }
  /** Pendiente (fracción, + = sube) a `d`. */
  const grade = (track: Track, d: number) => (pointAt(track, d + 3).y - pointAt(track, d - 3).y) / 6;

  it("el desnivel total es de ≥ 17 m (valle −4 m, cresta del salto XL a +13 m)", async () => {
    const { track } = await load();
    const ys = Array.from({ length: Math.floor(track.length) }, (_, d) => pointAt(track, d).y);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThanOrEqual(17);
    expect(ys.indexOf(Math.min(...ys))).toBeGreaterThan(780);
    expect(ys.indexOf(Math.min(...ys))).toBeLessThan(830);
    expect(ys.indexOf(Math.max(...ys))).toBeGreaterThan(1110);
    expect(ys.indexOf(Math.max(...ys))).toBeLessThan(1160);
  });

  it("la Caída: tras la recta de meta, una derecha peraltada en picado (≥ 6 m de bajada); luego izquierda y derecha rápida al valle", async () => {
    const { track } = await load();
    expect(await giro(200, 330)).toBeLessThan(-45);
    expect(pointAt(track, 260).y - pointAt(track, 400).y).toBeGreaterThan(6);
    expect(pointAt(track, 265).bank).toBeLessThan(-15);
    expect(await giro(400, 500)).toBeGreaterThan(30);
    expect(await giro(540, 660)).toBeLessThan(-55);
  });

  it("la Horquilla del Valle gira ≥ 135° a derechas con radio < 45 m, en el punto más bajo", async () => {
    const { track } = await load();
    expect(await giro(745, 930)).toBeLessThan(-135);
    let minR = Infinity;
    for (let d = 755; d < 920; d += 2) minR = Math.min(minR, radio(track, d));
    expect(minR).toBeLessThan(45);
    expect(pointAt(track, 800).y).toBeLessThan(-3);
  });

  it("la Subida Ciega: curva a izquierdas peraltada en plena subida y recta de ≥ 120 m hasta la cresta del salto XL", async () => {
    const { track } = await load();
    expect(await giro(970, 1090)).toBeGreaterThan(30);
    expect(pointAt(track, 1030).bank).toBeGreaterThan(8);
    expect(pointAt(track, 1084).y - pointAt(track, 970).y).toBeGreaterThan(7);
    expect(Math.abs(await giro(1100, 1230))).toBeLessThan(3);
  });

  it("cambios de rasante: cada rampa está en una cresta (la pendiente baja al pasar el labio) y el salto XL cae de +10 % a −4 %", async () => {
    const { track } = await load();
    const ramps = track.zones.filter((z) => z.type === "ramp" && z.size !== "L");
    for (const z of ramps.filter((q) => q.size !== "S" || q.from > 400)) {
      if (z.size === "S" && z.from > 1300) continue;
      expect(grade(track, z.to + 25), `${z.size} en ${z.from.toFixed(0)}`).toBeLessThan(grade(track, z.from - 25) - 0.005);
    }
    const xl = ramps.find((z) => z.size === "XL")!;
    expect(grade(track, xl.from - 25)).toBeGreaterThan(0.08);
    expect(grade(track, xl.to + 25)).toBeLessThan(-0.03);
    // Cresta ciega: la calzada se pierde de vista justo detrás del labio (cae ≥ 3 m en 60 m).
    expect(pointAt(track, xl.to).y - pointAt(track, xl.to + 60).y).toBeGreaterThan(3);
  });

  it("Las Eses: izquierda de ≥ 50° en bajada y dos derechas enlazadas, todas peraltadas", async () => {
    const { track } = await load();
    expect(await giro(1265, 1370)).toBeGreaterThan(45);
    expect(await giro(1405, 1500)).toBeLessThan(-40);
    expect(await giro(1500, 1610)).toBeLessThan(-50);
    expect(pointAt(track, 1320).bank).toBeGreaterThan(15);
    expect(pointAt(track, 1450).bank).toBeLessThan(-12);
    expect(pointAt(track, 1555).bank).toBeLessThan(-12);
    expect(pointAt(track, 1265).y - pointAt(track, 1450).y).toBeGreaterThan(5);
  });

  it("la Gran Curva Final es larga (≥ 175 m con peralte), gira ≥ 80° a derechas con peralte ≤ −15° y acaba en la recta de meta subiendo", async () => {
    const { track } = await load();
    expect(await giro(1700, 1920)).toBeLessThan(-80);
    let largo = 0;
    for (let d = 1650; d < track.length; d += 2) if (pointAt(track, d).bank < -6) largo += 2;
    expect(largo).toBeGreaterThanOrEqual(175);
    expect(pointAt(track, 1810).bank).toBeLessThan(-15);
    expect(pointAt(track, track.length - 5).y).toBeGreaterThan(pointAt(track, 1850).y + 3);
  });
});

describe("Tobogán de las Ánimas: turbos de suelo (azul ×1,5, naranja ×1,75) y raíl triturbo ×3", () => {
  it("22 azules y 9 naranjas dentro de la vuelta, dentro de la calzada y sin solaparse", async () => {
    const { track } = await load();
    const pads = track.zones.filter((z) => isPadType(z.type) && z.type !== "boostTri");
    expect(pads.filter((z) => z.type.startsWith("boostBlue"))).toHaveLength(22);
    expect(pads.filter((z) => z.type.startsWith("boostOrange"))).toHaveLength(9);
    for (const z of pads) {
      expect(z.from).toBeGreaterThanOrEqual(0);
      expect(z.to).toBeLessThanOrEqual(track.length);
      expect(z.to).toBeGreaterThan(z.from);
      expect(z.lateralMin).toBeGreaterThanOrEqual(-track.width / 2);
      expect(z.lateralMax).toBeLessThanOrEqual(track.width / 2);
      const span = z.lateralMax - z.lateralMin;
      if (z.type.endsWith("Narrow")) expect(span, z.type).toBeLessThanOrEqual(6);
      else expect(span, z.type).toBeGreaterThanOrEqual(12);
    }
    const sorted = [...track.zones.filter((z) => isPadType(z.type) || z.type === "ramp")].sort((a, b) => a.from - b.from);
    for (let i = 1; i < sorted.length; i++) expect(sorted[i]!.from, `solape en ${sorted[i]!.from}`).toBeGreaterThan(sorted[i - 1]!.to);
  });

  it("hay un único raíl triturbo del ancho de un kart en recta, antes de meta, y la parrilla no cae en su franja", async () => {
    const { track } = await load();
    const rails = track.zones.filter((z) => z.type === "boostTri");
    expect(rails).toHaveLength(1);
    const rail = rails[0]!;
    expect(rail.lateralMax - rail.lateralMin).toBeLessThan(3);
    expect(rail.lateralMax).toBe(TRI_RAIL.halfWidth);
    expect(rail.to - rail.from).toBeGreaterThanOrEqual(40);
    expect(Math.abs(pointAt(track, rail.to).heading - pointAt(track, rail.from).heading)).toBeLessThan(0.05);
    expect(rail.to).toBeGreaterThan(track.length - 10);
    for (let slot = 0; slot < 8; slot++) {
      const g = gridPose(track, slot);
      expect(surfaceAt(track, closestPoint(track, g.x, g.z)), `parrilla ${slot}`).not.toBe("boostTri");
    }
  });

  it("las cajas de objetos no están sobre turbos ni rampas", async () => {
    const { def, track } = await load();
    expect(def.itemRows).toHaveLength(6);
    for (const f of def.itemRows) {
      const d = f * track.length;
      for (const z of track.zones.filter((q) => isPadType(q.type) || q.type === "ramp")) expect(d < z.from - 8 || d > z.to + 8, `caja en ${d.toFixed(0)} y ${z.type} en ${z.from.toFixed(0)}`).toBe(true);
    }
  });

  it("un kart que pasa por un azul, un naranja y el raíl recibe el multiplicador de cada uno", async () => {
    const { track } = await load();
    const cross = (type: "boostBlueNarrow" | "boostOrangeNarrow" | "boostTri", pick: (z: Track["zones"][number]) => boolean) => {
      const z = track.zones.find((q) => q.type === type && pick(q))!;
      const start = pointAt(track, z.from - 6, (z.lateralMin + z.lateralMax) / 2);
      const s = createKart(start.x, start.z, start.heading);
      s.speed = KART.maxSpeed;
      let got = 0;
      for (let i = 0; i < 60; i++) {
        stepKartOnTrack(s, GAS, PHYSICS_DT, track);
        got = Math.max(got, s.triTime > 0 ? PADS.boostTri.mult : s.boostTime > 0 ? s.boostMult : 0);
      }
      return got;
    };
    expect(cross("boostOrangeNarrow", (z) => z.from > 1360 && z.from < 1390)).toBe(PADS.boostOrangeNarrow.mult);
    expect(cross("boostBlueNarrow", (z) => z.from > 1330 && z.from < 1350)).toBe(PADS.boostBlueNarrow.mult);
    expect(cross("boostTri", () => true)).toBe(PADS.boostTri.mult);
  });
});

describe("Tobogán de las Ánimas: rampas y saltos", () => {
  it("1 XL, 1 M y 3 S, todas con turbo de aterrizaje y solo en la calzada, más el barranco bajo la XL", async () => {
    const { track } = await load();
    const ramps = track.zones.filter((z) => z.type === "ramp");
    expect(ramps.filter((z) => z.size === "XL")).toHaveLength(1);
    expect(ramps.filter((z) => z.size === "M")).toHaveLength(1);
    expect(ramps.filter((z) => z.size === "S")).toHaveLength(3);
    for (const z of ramps) {
      expect(z.landBoost).toBe(true);
      expect(z.lateralMax - z.lateralMin).toBe(track.width);
    }
    const xl = ramps.find((z) => z.size === "XL")!;
    const falls = track.zones.filter((z) => z.type === "fall");
    expect(falls).toHaveLength(2);
    for (const f of falls) expect(f.from).toBeGreaterThan(xl.from);
  });

  it("una rampa S o M a ≥ 20 m/s lanza al kart al aire y aterriza en la calzada con turbo de aterrizaje", async () => {
    const { track } = await load();
    for (const size of ["S", "M"] as const) {
      const z = track.zones.find((q) => q.type === "ramp" && q.size === size)!;
      const start = pointAt(track, z.from - 30);
      const s = createKart(start.x, start.z, start.heading);
      s.speed = 32;
      let flew = false;
      let landed = false;
      let boost = 0;
      for (let i = 0; i < 60 * 6 && !landed; i++) {
        const was = s.airborne;
        stepKartOnTrack(s, botInput({ lane: 0, lookAhead: 12 }, s, track), PHYSICS_DT, track);
        if (s.airborne) flew = true;
        if (was && !s.airborne) {
          landed = true;
          boost = s.boostMult;
        }
      }
      expect(flew, size).toBe(true);
      expect(landed, size).toBe(true);
      expect(boost, size).toBeGreaterThanOrEqual(LANDING.mult);
    }
  });

  it("el salto gigante XL, entrado con el naranja del labio, aterriza antes de Las Eses sin caer al barranco", async () => {
    const { track } = await load();
    const xl = track.zones.find((z) => z.size === "XL")!;
    const pose = pointAt(track, xl.from - 40);
    const s = createKart(pose.x, pose.z, pose.heading);
    s.speed = 40;
    giveBoost(s, 3, 1.75);
    let lipD = 0;
    let landD = 0;
    let fell = false;
    let was = false;
    for (let i = 0; i < 60 * 12 && !landD; i++) {
      const c = stepKartOnTrack(s, botInput({ lane: 0, lookAhead: 12 }, s, track), PHYSICS_DT, track);
      if (s.airborne && !was) lipD = c.distance;
      if (!s.airborne && was) landD = c.distance;
      if (s.surface === "fall") fell = true;
      was = s.airborne;
    }
    expect(fell).toBe(false);
    expect(lipD).toBeGreaterThan(xl.to - 4);
    expect(landD - lipD).toBeGreaterThan(50);
    // Aterriza antes de la izquierda de Las Eses (1 265 m) con margen para frenar.
    expect(landD).toBeLessThan(1265 - 20);
  });

  it("el bot, con turbos y rampas, vuela 5 saltos en la vuelta y aterriza todos", async () => {
    const { track } = await load();
    const pose = pointAt(track, 0);
    const s = createKart(pose.x, pose.z, pose.heading);
    s.speed = 12;
    const p = createProgress();
    let time = 0;
    let flights = 0;
    let was = false;
    while (p.finishTime === null && time < 150) {
      const c = stepKartOnTrack(s, botInput({ lane: 0, lookAhead: 12 }, s, track), PHYSICS_DT, track);
      time += PHYSICS_DT;
      updateProgress(p, track, c.distance, time, 1);
      if (!s.airborne && was) flights++;
      was = s.airborne;
    }
    expect(flights).toBe(5);
  });
});

describe("turbos: el kart de nuevo en la pista (Tobogán)", () => {
  it("los azules y naranjas siguen valiendo ×1,5 y ×1,75 con sus duraciones", () => {
    const s = createKart();
    s.speed = 20;
    s.surface = "boostBlueNarrow";
    stepKart(s, GAS, PHYSICS_DT);
    expect(s.boostMult).toBe(1.5);
    s.surface = "boostOrangeNarrow";
    stepKart(s, GAS, PHYSICS_DT);
    expect(s.boostMult).toBe(1.75);
  });
});

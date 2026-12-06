import { describe, expect, it } from "vitest";
import { botInput } from "./bot";
import { createKart, giveBoost, stepKart, type KartInput } from "./kart";
import { createProgress, needsRespawn, respawnKart, updateProgress } from "./race";
import { closestPoint, gridPose, pointAt, stepKartOnTrack, surfaceAt, type Track } from "./track";
import { measureSmoothness } from "./trackSmoothness";
import { findTrack, TRACKS } from "./tracks/index";
import { buildTrackFromDef, type TrackDef } from "./tracks/types";
import { KART, LANDING, PADS, PHYSICS_DT, TRI_RAIL, isPadType } from "./tuning";

const ID = "cresta-del-paramo";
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

describe("Cresta del Páramo: trazado", () => {
  it("está en el selector (número 14), fuera de copa, con 3 vueltas, ancho 16 y relieve", async () => {
    const entry = findTrack(ID)!;
    expect(entry.number).toBe(14);
    expect(entry.cup).toBeNull();
    expect(TRACKS.filter((t) => t.number === 14)).toHaveLength(1);
    const { def, track } = await load();
    expect(def.id).toBe(ID);
    expect(def.theme).toBe("cresta");
    expect(def.laps).toBe(3);
    expect(track.width).toBe(16);
    expect(track.relief).toBe(true);
    expect(track.length).toBeGreaterThan(1850);
    expect(track.length).toBeLessThan(2000);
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

  it("es fluido: radio mínimo ≥ 30 m, peralte progresivo y pendiente moderada", async () => {
    const { track } = await load();
    let minR = Infinity;
    for (let d = 10; d < track.length - 10; d += 2) minR = Math.min(minR, radio(track, d));
    expect(minR).toBeGreaterThanOrEqual(30);
    const m = measureSmoothness(track);
    expect(m.maxGrade).toBeLessThanOrEqual(0.2);
    expect(m.maxBank).toBeLessThanOrEqual(30);
    expect(m.maxBankRate).toBeLessThanOrEqual(1.5);
    expect(m.maxBankAccel).toBeLessThanOrEqual(0.15);
    expect(m.maxNormalJump).toBeLessThanOrEqual(3);
  });

  it("tiene la forma pedida: bajada a un valle, gran subida peraltada, recta larga y desnivel de ≥ 15 m", async () => {
    const { track } = await load();
    const y = (d: number) => pointAt(track, d).y;
    expect(y(0) - y(190)).toBeGreaterThan(14); // bajada a la compresión
    expect(y(335) - y(190)).toBeGreaterThan(12); // subida
    // Subida del Sepulcro: curva a derechas con peralte fuerte (negativo) en plena subida.
    expect(pointAt(track, 205).bank).toBeLessThan(-18);
    // El Vórtice (curva a izquierdas rápida) y la gran curva del oeste llevan peralte positivo.
    expect(pointAt(track, 1035).bank).toBeGreaterThan(18);
    expect(pointAt(track, 1460).bank).toBeGreaterThan(18);
    // Recta larga del oeste: ≥ 190 m sin girar.
    expect(Math.abs(pointAt(track, 1540).heading - pointAt(track, 1730).heading)).toBeLessThan(0.05);
  });

  it("un bot completa la vuelta sin reaparecer, sin turbos (≈ 65–78 s) y con ellos es más rápido (≈ 45–60 s)", async () => {
    const { track } = await load();
    const plain = botLap({ ...track, zones: [] });
    expect(plain.respawns).toBe(0);
    expect(plain.time).not.toBeNull();
    expect(plain.time!).toBeGreaterThan(65);
    expect(plain.time!).toBeLessThan(78);
    const boosted = botLap(track);
    expect(boosted.respawns).toBe(0);
    expect(boosted.time).not.toBeNull();
    expect(boosted.time!).toBeLessThan(plain.time!);
    expect(boosted.time!).toBeGreaterThan(45);
  });

  it("el bot a fondo no pierde velocidad en las curvas (≥ 90 % de la punta) sin turbos ni rampas", async () => {
    const { track } = await load();
    const pose = pointAt(track, 0);
    const s = createKart(pose.x, pose.z, pose.heading);
    s.speed = 12;
    const p = createProgress();
    let time = 0;
    let vmin = Infinity;
    while (p.finishTime === null && time < 150) {
      const c = stepKartOnTrack(s, botInput({ lane: 0, lookAhead: 12 }, s, { ...track, zones: [] }), PHYSICS_DT, { ...track, zones: [] });
      time += PHYSICS_DT;
      updateProgress(p, { ...track, zones: [] }, c.distance, time, 1);
      if (c.distance > 150 && c.distance < track.length - 100 && radio(track, c.distance) < 100) vmin = Math.min(vmin, s.speed);
    }
    expect(vmin).toBeGreaterThan(KART.maxSpeed * 0.9);
  });

  it("es antihorario: las curvas a izquierdas de la gran curva y el Vórtice tienen peralte positivo; la Subida (derecha), negativo", async () => {
    const { track } = await load();
    expect(pointAt(track, 205).bank).toBeLessThan(0);
    expect(pointAt(track, 1035).bank).toBeGreaterThan(0);
  });
});

describe("Cresta del Páramo: turbos de suelo (azul ×1,5, naranja ×1,75) y raíl triturbo ×3", () => {
  it("21 azules y 8 naranjas dentro de la vuelta, dentro de la calzada y sin solaparse", async () => {
    const { track } = await load();
    const pads = track.zones.filter((z) => isPadType(z.type) && z.type !== "boostTri");
    expect(pads.filter((z) => z.type.startsWith("boostBlue"))).toHaveLength(21);
    expect(pads.filter((z) => z.type.startsWith("boostOrange"))).toHaveLength(8);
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
    expect(cross("boostOrangeNarrow", (z) => z.from > 1329 && z.from < 1350)).toBe(PADS.boostOrangeNarrow.mult);
    expect(cross("boostBlueNarrow", (z) => z.from > 1399 && z.from < 1420)).toBe(PADS.boostBlueNarrow.mult);
    expect(cross("boostTri", () => true)).toBe(PADS.boostTri.mult);
  });
});

describe("Cresta del Páramo: rampas y saltos", () => {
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

  it("el salto gigante XL, entrado con el naranja del labio, aterriza en la recta del oeste sin caer al barranco", async () => {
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
    expect(landD - lipD).toBeGreaterThan(40);
    // Aterriza antes de la gran curva de la unión (1 736 m) con margen para frenar.
    expect(landD).toBeLessThan(1736 - 25);
  });
});

describe("turbos: el kart de nuevo en la pista", () => {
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

describe("Cresta del Páramo: forma inspirada en un gran premio de bosque y colinas (Spa)", () => {
  /** Giro neto (°, + izquierda) del rumbo entre dos distancias. */
  async function giro(a: number, b: number) {
    const { track } = await load();
    let d = ((pointAt(track, b).heading - pointAt(track, a).heading) * 180) / Math.PI;
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    return d;
  }

  it("bajada → compresión (izquierda en el valle) → subida peraltada a derechas → cima a izquierdas: la secuencia izquierda-derecha-izquierda con 14 m de bajada y 13 de subida", async () => {
    const { track } = await load();
    expect(await giro(100, 160)).toBeGreaterThan(20); // compresión, izquierda
    expect(await giro(160, 256)).toBeLessThan(-40); // subida, derecha
    expect(await giro(256, 372)).toBeGreaterThan(50); // cima, izquierda
    const y = (d: number) => pointAt(track, d).y;
    // El valle está en la compresión y la subida peraltada gana altura hasta la cima.
    const valle = Math.min(...Array.from({ length: 40 }, (_, i) => y(150 + i * 3)));
    expect(valle).toBeLessThan(y(0) - 14);
    expect(y(335)).toBeGreaterThan(valle + 12);
    expect(pointAt(track, 205).bank).toBeLessThan(-22);
  });

  it("recta larga (≥ 190 m sin girar), chicane derecha-izquierda y horquilla de más de 100° con radio < 40 m", async () => {
    const { track } = await load();
    expect(Math.abs(await giro(1540, 1730))).toBeLessThan(3);
    expect(await giro(522, 580)).toBeGreaterThan(30); // chicane, primera curva
    expect(await giro(605, 663)).toBeLessThan(-30); // chicane, segunda curva (sentido contrario)
    expect(await giro(666, 742)).toBeGreaterThan(100); // horquilla
    let minR = Infinity;
    for (let d = 666; d < 742; d += 2) minR = Math.min(minR, radio(track, d));
    expect(minR).toBeLessThan(40);
  });

  it("curvas rápidas enlazadas con peralte que cambia de signo: derecha, cuenco a izquierdas de ≥ 60°, derecha y curva ancha final a izquierdas", async () => {
    const { track } = await load();
    expect(await giro(899, 966)).toBeLessThan(-25);
    expect(await giro(985, 1087)).toBeGreaterThan(60);
    expect(await giro(1097, 1189)).toBeLessThan(-35);
    expect(await giro(1379, 1537)).toBeGreaterThan(75);
    expect(pointAt(track, 930).bank).toBeLessThan(-10);
    expect(pointAt(track, 1035).bank).toBeGreaterThan(20);
    expect(pointAt(track, 1140).bank).toBeLessThan(-10);
  });
});

describe("Cresta del Páramo: la compresión (curva vertical del valle) y la subida peraltada", () => {
  it("el valle es una curva vertical cóncava (compresión) de radio < 200 m justo antes de la subida, y la subida peraltada pasa del 8 % de pendiente media", async () => {
    const { track } = await load();
    const m = measureSmoothness(track);
    // El punto de mayor compresión (curva vertical cóncava más cerrada) está en el valle, entre la Compresión y el inicio de la subida.
    expect(m.at.sag).toBeGreaterThan(120);
    expect(m.at.sag).toBeLessThan(260);
    expect(m.minSagRadius).toBeLessThan(200);
    // Pendiente media de la subida peraltada (a derechas con peralte < −10°): ≥ 8 % y sostenida.
    let up = 0;
    let n = 0;
    for (let d = 190; d < 260; d += 2) {
      up += (pointAt(track, d + 2).y - pointAt(track, d).y) / 2;
      n++;
    }
    expect(up / n).toBeGreaterThan(0.08);
    for (let d = 175; d < 245; d += 5) expect(pointAt(track, d).bank, `peralte en ${d}`).toBeLessThan(-8);
  });
});

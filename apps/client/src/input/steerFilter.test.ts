import { describe, expect, it } from "vitest";
import { TOUCH } from "@derrape/shared";
import { OneEuro, shapeSteer, SteerPipeline, touchSteerParams, type SteerParams } from "./steerFilter";

const DT = 1 / 60;
const P = touchSteerParams();
/** Sin filtro: mismo reescalado y curva, para comparar. */
const RAW: SteerParams = { ...P, minCutoff: 1e9, beta: 0 };

// PRNG determinista
let seed = 12345;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296 - 0.5) * 2;

const run = (p: SteerParams, trace: number[]) => {
  const pl = new SteerPipeline(p);
  return trace.map((x) => pl.step(x, DT));
};
const ramp = (from: number, to: number, ms: number) => {
  const n = Math.max(1, Math.round(ms / 1000 / DT));
  return Array.from({ length: n }, (_, i) => from + ((to - from) * (i + 1)) / n);
};
const hold = (v: number, ms: number) => Array.from({ length: Math.round(ms / 1000 / DT) }, () => v);

describe("shapeSteer", () => {
  it("es continua en el borde de la zona muerta (salto ≤ 0,01) y alcanza ±1", () => {
    const borde = P.deadZone * P.range;
    expect(shapeSteer(borde - 1e-6, P)).toBe(0);
    expect(Math.abs(shapeSteer(borde + 0.3, P))).toBeLessThanOrEqual(0.01);
    expect(shapeSteer(P.range, P)).toBe(1);
    expect(shapeSteer(-P.range * 5, P)).toBe(-1);
  });

  it("es simétrica y creciente", () => {
    let prev = -1;
    for (let px = -P.range; px <= P.range; px += 1) {
      const v = shapeSteer(px, P);
      expect(v).toBeGreaterThanOrEqual(prev);
      expect(shapeSteer(-px, P)).toBeCloseTo(-v, 12);
      prev = v;
    }
  });

  it("el 25 % del recorrido da ≤ 0,15", () => {
    expect(shapeSteer(P.range * 0.25, P)).toBeLessThanOrEqual(0.15);
  });
});

describe("filtro 1€", () => {
  it("latencia al 90 % en un flick (0 → 60 px en 80 ms) ≤ 100 ms", () => {
    const flick = [...hold(0, 200), ...ramp(0, 60, 80), ...hold(60, 600)];
    const out = run(P, flick);
    const ideal = run(RAW, flick);
    const meta = ideal[ideal.length - 1]!;
    const inicio = Math.round(0.2 / DT);
    const t90 = (arr: number[]) => (arr.findIndex((v, i) => i >= inicio && v >= 0.9 * meta) - inicio) * DT * 1000;
    expect(t90(out)).toBeLessThanOrEqual(100);
  });

  it("temblor con el dedo quieto (σ de steer, ±1,2 px de ruido) ≤ 0,006", () => {
    seed = 12345;
    const quieto = hold(30, 3000).map((x, i) => x + rnd() * 1.2 + Math.sin(i / 60));
    const out = run(P, quieto).slice(30);
    const media = out.reduce((a, b) => a + b, 0) / out.length;
    const sigma = Math.sqrt(out.reduce((a, b) => a + (b - media) ** 2, 0) / out.length);
    expect(sigma).toBeLessThanOrEqual(0.006);
  });

  it("sin cola al volver al centro: dentro de la zona muerta la salida es exactamente 0", () => {
    const trace = [...hold(50, 500), ...hold(0, 1500)];
    const out = run(P, trace);
    expect(out[out.length - 1]).toBe(0);
    // Y no parpadea de signo con ruido dentro de la zona muerta.
    seed = 99;
    const cerca = hold(3, 2000).map((x) => x + rnd() * 1.5);
    const sn = run(P, cerca);
    expect(sn.every((v) => v === 0)).toBe(true);
  });

  it("reset() tras un hueco: el primer valor no arrastra el viejo", () => {
    const f = new OneEuro();
    f.step(1, DT, P);
    f.step(1, DT, P);
    f.reset();
    expect(f.step(0, DT, P)).toBe(0);
  });

  it("los parámetros por defecto son los de TOUCH", () => {
    expect(P.range).toBe(TOUCH.steerRange);
    expect(P.minCutoff).toBe(TOUCH.filterMinCutoff);
  });
});

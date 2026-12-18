// Integración sin DOM: dedo (FingerGesture + DriftRequest) -> KartInput -> stepKart a 60 Hz.
import { describe, expect, it } from "vitest";
import { createKart, stepKart, TOUCH, PHYSICS_DT, type KartInput } from "@derrape/shared";
import { DriftRequest, FingerGesture } from "./gestures";

/** Un dedo que sigue `fingerX(t)` (px relativos al origen) mientras el kart corre recto por una pista sin muros. */
function jugar(fingerX: (t: number) => number, seconds: number) {
  const s = createKart(0, 0, 0);
  s.speed = 26;
  const g = new FingerGesture(200, 500, 0);
  const req = new DriftRequest();
  let now = 0;
  const trace: { t: number; heading: number; driftDir: number; slip: number; drift: boolean }[] = [];
  for (let i = 0; i < Math.round(seconds / PHYSICS_DT); i++) {
    now += PHYSICS_DT * 1000;
    g.move(200 + fingerX(now / 1000), 500, now);
    const wanted = g.driftSide !== 0;
    const drift = req.update(now, wanted, s.driftDir !== 0);
    const input: KartInput = {
      steer: drift || !wanted ? g.steer : g.plainSteer,
      throttle: true,
      brake: false,
      drift,
      driftSide: drift ? g.driftSide : 0,
    };
    stepKart(s, input, PHYSICS_DT);
    trace.push({ t: now / 1000, heading: s.heading, driftDir: s.driftDir, slip: s.driftSlip, drift });
  }
  return { s, trace };
}

describe("del dedo al kart", () => {
  const trig = TOUCH.driftTrigger * TOUCH.steerRange;
  /** Va despacio hasta el disparo (1 s) y se queda 0,5 s ahí. */
  const aDisparo = (t: number, lado: number) => lado * Math.min(trig + 8, (t / 1) * (trig + 8));

  it("arrastrar y quedarse lejos empieza un derrape a ese lado, con el ángulo de carrocería cruzado", () => {
    const { s, trace } = jugar((t) => aDisparo(t, 1), 2);
    expect(s.driftDir).toBe(-1); // derecha
    const primero = trace.find((p) => p.driftDir !== 0)!;
    expect(primero.t).toBeGreaterThan(0.9); // no antes de llegar al disparo
    expect(Math.abs(s.driftSlip) * (180 / Math.PI)).toBeGreaterThan(15);
  });

  it("una esquiva rápida (sale y vuelve en < 80 ms) no derrapa", () => {
    const { trace } = jugar((t) => (t > 0.5 && t < 0.54 ? trig + 10 : 0), 1.5);
    expect(trace.every((p) => p.driftDir === 0)).toBe(true);
  });

  it("volviendo el dedo hacia el origen (≈ 13 px) el kart sigue cruzado pero casi recto", () => {
    const vuelta = (t: number) => (t < 1 ? aDisparo(t, 1) : t < 1.4 ? trig + 8 - ((t - 1) / 0.4) * (trig + 8 - 13) : 13);
    const { trace } = jugar(vuelta, 5);
    const a = trace.find((p) => p.t >= 3)!;
    const b = trace[trace.length - 1]!;
    expect(b.driftDir).toBe(-1);
    expect(Math.abs(b.slip) * (180 / Math.PI)).toBeGreaterThan(12);
    // En 2 s con el dedo quieto en 13 px: el rumbo cambia poco (el neutro lo marca driftStraightAt, no es exacto al píxel).
    expect(Math.abs(b.heading - a.heading) * (180 / Math.PI)).toBeLessThan(15);
  });

  it("recto cruzado cómodo: mantener el dedo en -10, 0 y +8 px del origen cambia el rumbo < 9° en 3 s y no cambia el lado", () => {
    for (const px of [-10, 0, 8]) {
      const { s, trace } = jugar((t) => (t < 1 ? aDisparo(t, 1) : t < 1.4 ? trig + 8 + ((t - 1) / 0.4) * (px - trig - 8) : px), 6);
      const a = trace.find((p) => p.t >= 3)!;
      const b = trace[trace.length - 1]!;
      expect(s.driftDir).toBe(-1);
      expect(trace.every((p) => p.driftDir === 0 || p.driftDir === -1)).toBe(true);
      expect(Math.abs(b.heading - a.heading) * (180 / Math.PI) * (3 / (b.t - a.t))).toBeLessThan(9);
      expect(Math.abs(b.slip) * (180 / Math.PI)).toBeGreaterThan(25);
    }
  });

  it("contravolante a tope (dedo 36 px al lado contrario del origen) abre solo un poco: 6°–15° en 3 s", () => {
    const px = -TOUCH.driftCounterRange * TOUCH.steerRange;
    const { s, trace } = jugar((t) => (t < 1 ? aDisparo(t, 1) : t < 1.4 ? trig + 8 + ((t - 1) / 0.4) * (px - trig - 8) : px), 6);
    const a = trace.find((p) => p.t >= 3)!;
    const b = trace[trace.length - 1]!;
    const grados = (Math.abs(b.heading - a.heading) * (180 / Math.PI) * 3) / (b.t - a.t);
    expect(s.driftDir).toBe(-1);
    expect(grados).toBeGreaterThan(6);
    expect(grados).toBeLessThan(15);
  });

  it("soltar el dedo acaba el derrape y el ángulo vuelve a 0", () => {
    const suelta = (t: number) => (t < 1.5 ? aDisparo(t, -1) : 0);
    const { s, trace } = jugar(suelta, 1.5);
    expect(s.driftDir).toBe(1);
    // Sin dedo: drift false (el gesto termina). Se simula con la entrada vacía.
    for (let i = 0; i < 60; i++) stepKart(s, { steer: 0, throttle: true, brake: false, drift: false }, PHYSICS_DT);
    expect(s.driftDir).toBe(0);
    expect(Math.abs(s.driftSlip) * (180 / Math.PI)).toBeLessThan(2);
    expect(trace.length).toBeGreaterThan(0);
  });

  it("a menos de la velocidad mínima el derrape pedido se descarta a los 120 ms y el giro vuelve a ser normal", () => {
    const s = createKart(0, 0, 0);
    s.speed = 5;
    const g = new FingerGesture(200, 500, 0);
    const req = new DriftRequest();
    let now = 0;
    let vivo = 0;
    for (let i = 0; i < 90; i++) {
      now += PHYSICS_DT * 1000;
      g.move(200 + trig + 10, 500, now);
      const drift = req.update(now, g.driftSide !== 0, s.driftDir !== 0);
      if (drift) vivo++;
      stepKart(s, { steer: drift ? g.steer : g.plainSteer, throttle: false, brake: false, drift, driftSide: drift ? g.driftSide : 0 }, PHYSICS_DT);
      s.speed = 5; // el kart no llega a la velocidad mínima
    }
    expect(s.driftDir).toBe(0);
    // Vivo solo durante el tiempo de espera del derrape + el buffer (≈ 120 ms), no todo el rato.
    expect(vivo * PHYSICS_DT * 1000).toBeLessThanOrEqual(TOUCH.driftBufferMs + 40);
  });
});

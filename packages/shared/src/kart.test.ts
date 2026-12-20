import { describe, expect, it } from "vitest";
import {
  bounceKart,
  collideKarts,
  createKart,
  driftLevel,
  driftTurnRate,
  driftVisualSlip,
  giveBoost,
  hopHeight,
  stepKart,
  type KartInput,
} from "./kart";
import { closestPoint, collideKartWithTrack, createOvalTrack } from "./track";
import { KART, PADS, PHYSICS_DT } from "./tuning";

const GAS: KartInput = { steer: 0, throttle: true, brake: false, drift: false };

function run(s: ReturnType<typeof createKart>, input: KartInput, seconds: number) {
  for (let i = 0; i < Math.round(seconds / PHYSICS_DT); i++) stepKart(s, input, PHYSICS_DT);
}

describe("kart", () => {
  it("acelera hasta la velocidad punta y no la supera", () => {
    const s = createKart();
    let max = 0;
    for (let i = 0; i < 60 * 10; i++) {
      stepKart(s, GAS, PHYSICS_DT);
      max = Math.max(max, s.speed);
    }
    expect(s.speed).toBeCloseTo(KART.maxSpeed, 2);
    expect(max).toBeLessThanOrEqual(KART.maxSpeed + 1e-9);
  });

  it("frena y luego va marcha atrás sin pasar del límite", () => {
    const s = createKart();
    run(s, GAS, 3);
    run(s, { ...GAS, throttle: false, brake: true }, 6);
    expect(s.speed).toBeCloseTo(-KART.maxReverse, 5);
  });

  it("parado no gira", () => {
    const s = createKart();
    run(s, { ...GAS, throttle: false, steer: 1 }, 1);
    expect(s.heading).toBe(0);
  });

  it("aceleración en dos fases: arranque fuerte y final suave", () => {
    const s = createKart();
    run(s, GAS, 0.5);
    // Primera fase: aceleración al tope.
    expect(s.speed).toBeCloseTo(KART.accelLimit * 0.5, 0);
    run(s, GAS, 2.5);
    // A los 3 s ya casi en la punta, pero sin pasarse.
    expect(s.speed).toBeGreaterThan(KART.maxSpeed * 0.93);
    expect(s.speed).toBeLessThanOrEqual(KART.maxSpeed);
  });

  it("pulsar derrape sin girar solo hace un saltito", () => {
    const s = createKart();
    run(s, GAS, 4);
    stepKart(s, { ...GAS, drift: true }, PHYSICS_DT);
    expect(s.hopTime).toBeGreaterThan(0);
    expect(hopHeight(s)).toBeGreaterThanOrEqual(0);
    run(s, { ...GAS, drift: true }, KART.hopTime + 0.1);
    expect(s.hopTime).toBe(0);
    expect(s.driftDir).toBe(0);
  });

  it("el derrape arranca durante el hop sin esperar al aterrizaje", () => {
    const s = createKart();
    run(s, GAS, 4);
    const drifting: KartInput = { steer: -1, throttle: true, brake: false, drift: true };
    stepKart(s, drifting, PHYSICS_DT);
    expect(s.hopTime).toBeGreaterThan(0);
    expect(s.driftDir).toBe(1);
    expect(hopHeight(s)).toBeGreaterThan(0);
  });

  it("no carga el mini-turbo mientras dura el hop ni en el aire", () => {
    const s = createKart();
    run(s, GAS, 4);
    const drifting: KartInput = { steer: -1, throttle: true, brake: false, drift: true };
    run(s, drifting, KART.hopTime * 0.5);
    expect(s.driftDir).toBe(1);
    expect(s.hopTime).toBeGreaterThan(0);
    expect(s.driftCharge).toBe(0);

    run(s, drifting, KART.hopTime);
    expect(s.hopTime).toBe(0);
    const beforeAir = s.driftCharge;
    expect(beforeAir).toBeGreaterThan(0);
    s.airborne = true;
    s.vy = 5;
    run(s, drifting, 0.2);
    expect(s.driftCharge).toBe(beforeAir);
  });

  it("con driftSide del gesto arranca el derrape aunque steer sea ~0", () => {
    const s = createKart();
    run(s, GAS, 4);
    stepKart(s, { steer: 0.02, throttle: true, brake: false, drift: true, driftSide: -1 }, PHYSICS_DT);
    expect(s.driftDir).toBe(1);

    const sRight = createKart();
    run(sRight, GAS, 4);
    stepKart(sRight, { steer: -0.02, throttle: true, brake: false, drift: true, driftSide: 1 }, PHYSICS_DT);
    expect(sRight.driftDir).toBe(-1);
  });

  it("el derrape carga los niveles en orden y al soltar da turbo", () => {
    const s = createKart();
    run(s, GAS, 4);
    const drifting: KartInput = { steer: -1, throttle: true, brake: false, drift: true };
    const levels: number[] = [];
    for (let i = 0; i < 60 * 3.5; i++) {
      stepKart(s, drifting, PHYSICS_DT);
      levels.push(driftLevel(s));
    }
    expect(s.driftDir).toBe(1);
    // Nunca baja de nivel y pasa por 0, 1, 2, 3.
    for (let i = 1; i < levels.length; i++) expect(levels[i]!).toBeGreaterThanOrEqual(levels[i - 1]!);
    expect(new Set(levels)).toEqual(new Set([0, 1, 2, 3]));

    stepKart(s, GAS, PHYSICS_DT);
    expect(s.driftDir).toBe(0);
    expect(s.boostTime).toBeGreaterThan(KART.boostTime3 - 0.05);
    run(s, GAS, 0.5);
    expect(s.speed).toBeGreaterThan(KART.maxSpeed);
    expect(s.speed).toBeLessThanOrEqual(KART.maxSpeed * KART.boostMult3 + 1e-9);
  });

  it("el mini-turbo III queda por debajo del turbo azul de suelo (el azul se sigue notando)", () => {
    expect(KART.boostMult1).toBeLessThan(KART.boostMult2);
    expect(KART.boostMult2).toBeLessThan(KART.boostMult3);
    expect(KART.boostMult3).toBeLessThan(PADS.boostBlue.mult);
  });

  it("el turbo de nivel 3 da más velocidad y dura más que el de nivel 1", () => {
    const chargeAndRelease = (holdSeconds: number) => {
      const s = createKart();
      run(s, GAS, 4);
      run(s, { steer: -1, throttle: true, brake: false, drift: true }, KART.hopTime + holdSeconds);
      stepKart(s, GAS, PHYSICS_DT);
      return s;
    };
    const lv1 = chargeAndRelease(KART.driftLevel1 / KART.driftChargeFast + 0.05);
    const lv3 = chargeAndRelease(KART.driftLevel3 / KART.driftChargeFast + 0.05);
    expect(lv3.boostTime).toBeGreaterThan(lv1.boostTime);
    expect(lv3.boostMult).toBeGreaterThan(lv1.boostMult);
    expect(lv3.speed).toBeGreaterThan(lv1.speed);
    run(lv1, GAS, 0.3);
    run(lv3, GAS, 0.3);
    expect(lv3.speed).toBeGreaterThan(lv1.speed);
  });

  it("empujón inicial al soltar el derrape", () => {
    const custom = { ...KART, maxSpeed: 30 };
    const s = createKart();
    s.speed = custom.maxSpeed;
    const drifting: KartInput = { steer: -1, throttle: true, brake: false, drift: true };
    const steps = Math.round((custom.hopTime + custom.driftLevel2 / custom.driftChargeFast + 0.05) / PHYSICS_DT);
    for (let i = 0; i < steps; i++) stepKart(s, drifting, PHYSICS_DT, custom);
    expect(driftLevel(s, custom)).toBe(2);
    const speedBeforeRelease = s.speed;
    stepKart(s, GAS, PHYSICS_DT, custom);
    const expectedPunch = custom.maxSpeed + (custom.boostMult2 - 1) * custom.maxSpeed * 0.75;
    expect(speedBeforeRelease).toBeLessThan(custom.maxSpeed);
    expect(s.speed).toBeGreaterThanOrEqual(expectedPunch);
  });

  it("girar hacia dentro carga más rápido que abrir el derrape", () => {
    const charge = (steer: number) => {
      const s = createKart();
      run(s, GAS, 4);
      run(s, { steer: -1, throttle: true, brake: false, drift: true }, KART.hopTime + 0.05);
      run(s, { steer, throttle: true, brake: false, drift: true }, 1);
      return s.driftCharge;
    };
    const inside = charge(-1); // derrape a la izquierda, girando a la izquierda
    const outside = charge(0.5);
    expect(inside / outside).toBeCloseTo(KART.driftChargeFast / KART.driftChargeSlow, 0);
  });

  it("soltar el derrape sin carga no da turbo", () => {
    const s = createKart();
    run(s, GAS, 4);
    run(s, { steer: 1, throttle: true, brake: false, drift: true }, 0.2);
    stepKart(s, GAS, PHYSICS_DT);
    expect(s.boostTime).toBe(0);
  });

  it("el turbo dura lo que toca y vuelve a la punta normal", () => {
    const s = createKart();
    run(s, GAS, 4);
    giveBoost(s, KART.boostTime2, KART.boostMult2);
    run(s, GAS, KART.boostTime2 + 3);
    expect(s.boostTime).toBe(0);
    expect(s.speed).toBeCloseTo(KART.maxSpeed, 3);
  });

  it("driftVisualSlip crece al cerrar y baja al abrir", () => {
    const s = createKart();
    expect(driftVisualSlip(s)).toBe(0);
    s.driftDir = 1;
    s.driftSteer = -1; // cierra a la izquierda
    const close = driftVisualSlip(s);
    s.driftSteer = 0; // neutro
    const neutral = driftVisualSlip(s);
    s.driftSteer = 1; // abre (contravolante)
    const open = driftVisualSlip(s);
    expect(close).toBeCloseTo(0.6, 5);
    expect(neutral).toBeCloseTo(0.44, 5);
    expect(open).toBeCloseTo(0.28, 5);
    expect(close).toBeGreaterThan(neutral);
    expect(neutral).toBeGreaterThan(open);

    s.driftDir = -1;
    s.driftSteer = 1;
    expect(Math.abs(driftVisualSlip(s))).toBeCloseTo(0.6, 5);
    s.driftSteer = -1;
    expect(Math.abs(driftVisualSlip(s))).toBeCloseTo(0.28, 5);
  });
});

describe("pista", () => {
  const track = createOvalTrack();

  it("el rebote contra el borde no atraviesa la pista", () => {
    // Acelerar recto hacia fuera desde varios puntos y comprobar que nunca sale.
    for (const p of track.points.filter((_, i) => i % 7 === 0)) {
      const s = createKart(p.x, p.z, Math.atan2(p.x, p.z)); // mirando hacia fuera del óvalo
      s.speed = KART.maxSpeed * KART.boostMult3;
      for (let i = 0; i < 60 * 3; i++) {
        stepKart(s, GAS, PHYSICS_DT);
        collideKartWithTrack(s, track);
        const c = closestPoint(track, s.x, s.z);
        expect(Math.abs(c.lateral)).toBeLessThanOrEqual(track.width / 2 - KART.radius + 1e-6);
      }
    }
  });

  it("chocar de frente frena más que rozar", () => {
    // Borde con normal hacia -Z; un kart va hacia +Z (de frente) y otro casi en paralelo.
    const frontal = createKart(0, 0, 0);
    const scrape = createKart(0, 0, Math.PI / 2 - 0.1);
    frontal.speed = scrape.speed = 20;
    bounceKart(frontal, 0, -1, 0.1);
    bounceKart(scrape, 0, -1, 0.1);
    expect(frontal.speed).toBeLessThan(scrape.speed);
    expect(frontal.speed).toBeGreaterThan(0);
  });
});

describe("choques entre karts", () => {
  it("separa a los dos y frena al que embiste por detrás", () => {
    const front = createKart(0, 1, 0);
    const back = createKart(0, 0, 0);
    front.speed = 15;
    back.speed = 25;
    expect(collideKarts(back, front)).toBe(true);
    expect(Math.hypot(front.x - back.x, front.z - back.z)).toBeGreaterThanOrEqual(KART.radius * 2);
    expect(back.speed).toBeLessThan(25);
    expect(front.speed).toBe(15); // al de delante no se le frena
  });

  it("si no se tocan no pasa nada", () => {
    const a = createKart(0, 0, 0);
    const b = createKart(5, 0, 0);
    expect(collideKarts(a, b)).toBe(false);
  });

  it("en red solo se mueve el propio kart", () => {
    const me = createKart(0.5, 0, 0);
    const other = createKart(0, 0, 0);
    collideKarts(me, other, false);
    expect(other.x).toBe(0);
    expect(me.x).toBeGreaterThan(0.5);
  });
});

describe("contravolante", () => {
  /** Kart ya derrapando hacia la izquierda (rumbo positivo), a velocidad punta. */
  function drifting(): ReturnType<typeof createKart> {
    const s = createKart();
    run(s, GAS, 4);
    run(s, { steer: -1, throttle: true, brake: false, drift: true }, KART.hopTime + 0.05);
    expect(s.driftDir).toBe(1);
    return s;
  }
  const hold = (steer: number): KartInput => ({ steer, throttle: true, brake: false, drift: true });
  /** Giro (rad/s) en régimen con ese input. */
  function turnRate(steer: number): number {
    const s = drifting();
    run(s, hold(steer), 1);
    const h = s.heading;
    run(s, hold(steer), 0.5);
    return (s.heading - h) / 0.5;
  }

  it("cerrar gira más que neutro y abrir gira menos", () => {
    const close = turnRate(-1);
    const neutral = turnRate(0);
    const open = turnRate(1);
    expect(close).toBeGreaterThan(neutral);
    expect(neutral).toBeGreaterThan(open);
    expect(neutral).toBeCloseTo(KART.driftTurnBase, 1);
  });

  it("contravolantear a tope nunca invierte el lado del derrape (driftDir) y solo abre un poco hacia el otro", () => {
    const s = drifting();
    run(s, hold(1), 2);
    expect(s.driftDir).toBe(1);
    // A tope el giro ya es negativo (abre), pero acotado a driftOpenMax · driftTurnBase.
    expect(turnRate(1)).toBeCloseTo(-KART.driftOpenMax * KART.driftTurnBase, 2);
    for (const steer of [-1, -0.5, 0, 0.3, 0.7, 1]) {
      const k = drifting();
      for (let i = 0; i < 60; i++) {
        stepKart(k, hold(steer), PHYSICS_DT);
        expect(k.driftDir).toBe(1);
      }
      const h = k.heading;
      stepKart(k, hold(steer), PHYSICS_DT);
      const w = (k.heading - h) / PHYSICS_DT;
      expect(w).toBeGreaterThanOrEqual(-KART.driftOpenMax * KART.driftTurnBase - 1e-6);
    }
  });

  it("el giro de derrape baja de forma continua con el contravolante (sin meseta) y pasa por 0", () => {
    let prev = Infinity;
    for (let c = 0; c <= 1.0001; c += 0.05) {
      const w = driftTurnRate(-c);
      expect(w).toBeLessThan(prev); // estrictamente decreciente: no hay tramo plano
      prev = w;
    }
    expect(driftTurnRate(0)).toBeCloseTo(KART.driftTurnBase, 9);
    expect(driftTurnRate(-KART.driftStraightAt)).toBeCloseTo(0, 9);
    expect(driftTurnRate(-1)).toBeCloseTo(-KART.driftOpenMax * KART.driftTurnBase, 9);
    expect(driftTurnRate(1)).toBeCloseTo(KART.driftTurnBase + KART.driftTurnClose, 9);
    // Continuo en el cero del control y en el punto de recto.
    expect(Math.abs(driftTurnRate(-1e-6) - driftTurnRate(1e-6))).toBeLessThan(1e-4);
    expect(Math.abs(driftTurnRate(-KART.driftStraightAt - 1e-6) - driftTurnRate(-KART.driftStraightAt + 1e-6))).toBeLessThan(1e-4);
  });

  it("con el contravolante justo en driftStraightAt el kart va recto estando cruzado (rumbo < 3° en 3 s, ambos lados)", () => {
    for (const side of [1, -1]) {
      const s = createKart();
      run(s, GAS, 4);
      // side 1 = derrape a la izquierda (steer -1 al entrar).
      run(s, { steer: -side, throttle: true, brake: false, drift: true }, KART.hopTime + 0.05);
      expect(s.driftDir).toBe(side);
      run(s, hold(side * KART.driftStraightAt), 1.5); // deja asentar el control
      const h = s.heading;
      const x0 = s.x;
      const z0 = s.z;
      run(s, hold(side * KART.driftStraightAt), 3);
      expect(Math.abs(s.heading - h) * (180 / Math.PI)).toBeLessThan(3);
      expect(s.driftDir).toBe(side);
      // Fue recto de verdad: casi toda la distancia en el rumbo.
      const d = Math.hypot(s.x - x0, s.z - z0);
      expect(d).toBeGreaterThan(70);
      expect(Math.abs((s.x - x0) * Math.cos(h) - (s.z - z0) * Math.sin(h))).toBeLessThan(2);
    }
  });

  it("contravolante a tope abre claramente: 28°–45° en 3 s (≈ 35°) y el derrape no cambia de lado", () => {
    const s = drifting();
    run(s, hold(1), 1.5);
    const h = s.heading;
    run(s, hold(1), 3);
    const grados = ((h - s.heading) * 180) / Math.PI;
    expect(grados).toBeGreaterThan(28);
    expect(grados).toBeLessThan(45);
    expect(s.driftDir).toBe(1);
  });

  it("hay una banda cómoda de recto cruzado: |giro| ≤ 0,05 rad/s en al menos 0,3 de recorrido del control", () => {
    let ancho = 0;
    for (let c = 0; c <= 1; c += 0.001) if (Math.abs(driftTurnRate(-c)) <= 0.05) ancho += 0.001;
    expect(ancho).toBeGreaterThan(0.3);
    expect(Math.abs(driftTurnRate(-KART.driftStraightAt))).toBeLessThan(1e-9);
  });

  it("ángulo de carrocería: ~29° yendo recto cruzado, ~22° con contravolante a tope, ~40° neutro y ~57° cerrando (rango ≈ 35°)", () => {
    for (const [c, min, max] of [[KART.driftStraightAt, 27, 31], [1, 20, 24], [0, 38, 42], [-1, 54, 60]] as const) {
      const s = drifting();
      run(s, hold(c), 2);
      const g = Math.abs(s.driftSlip) * (180 / Math.PI);
      expect(g).toBeGreaterThan(min);
      expect(g).toBeLessThan(max);
    }
  });

  it("driftTurnRate es continuo y monótono decreciente al abrir (incluida la unión en -driftStraightAt)", () => {
    let prev = driftTurnRate(1);
    for (let i = 1; i <= 2000; i++) {
      const w = driftTurnRate(1 - i / 1000);
      expect(w).toBeLessThanOrEqual(prev + 1e-12);
      expect(Math.abs(w - prev)).toBeLessThan(0.02);
      prev = w;
    }
  });

  it("funciona igual con el derrape a la derecha (simétrico)", () => {
    const l = createKart();
    run(l, GAS, 4);
    run(l, hold(-1), KART.hopTime + 0.05);
    const r = createKart();
    run(r, GAS, 4);
    run(r, hold(1), KART.hopTime + 0.05);
    expect(l.driftDir).toBe(1);
    expect(r.driftDir).toBe(-1);
    for (const c of [-1, -0.5, 0, 0.5, 0.77, 1]) {
      run(l, hold(c), 1);
      run(r, hold(-c), 1);
      const hl = l.heading;
      const hr = r.heading;
      run(l, hold(c), 0.5);
      run(r, hold(-c), 0.5);
      expect(r.heading - hr).toBeCloseTo(-(l.heading - hl), 6);
      expect(r.driftSlip).toBeCloseTo(-l.driftSlip, 6);
    }
  });

  it("el giro se suaviza: no salta de golpe de cerrar a abrir", () => {
    const s = drifting();
    run(s, hold(-1), 1);
    stepKart(s, hold(1), PHYSICS_DT);
    expect(s.driftSteer).toBeGreaterThan(-1 + KART.driftSteerRate * PHYSICS_DT - 1e-9);
    expect(s.driftSteer).toBeLessThan(-0.5);
  });

  it("el contravolante no pierde la carga del mini-turbo", () => {
    const s = drifting();
    run(s, hold(1), 3);
    // Abriendo todo el rato se carga a la tasa lenta, pero se carga.
    expect(s.driftCharge).toBeGreaterThan(KART.driftLevel1);
    expect(s.driftCharge).toBeLessThan(KART.driftChargeFast * 3);
    expect(s.driftDir).toBe(1);
  });

  it("alternar cerrar y abrir carga más rápido que mantener un lado", () => {
    const steady = drifting();
    run(steady, hold(-1), 2);
    const zig = drifting();
    for (let i = 0; i < 4; i++) {
      run(zig, hold(-1), 0.5);
      run(zig, hold(1), 0.5);
    }
    // Distinto tiempo (2 s vs 4 s): comparar por segundo.
    const steadyRate = steady.driftCharge / 2;
    const zigRate = zig.driftCharge / 4;
    // Sin bonus, la mitad del tiempo cerrando y la mitad abriendo cargaría a la media de ambas tasas.
    const noBonus = (KART.driftChargeFast + KART.driftChargeSlow) / 2;
    expect(zigRate).toBeGreaterThan(noBonus);
    expect(steadyRate).toBeCloseTo(KART.driftChargeFast, -2);
  });

  it("al terminar el derrape se reinicia el estado del contravolante", () => {
    const s = drifting();
    run(s, hold(1), 0.5);
    run(s, GAS, 0.1);
    expect(s.driftDir).toBe(0);
    expect(s.driftSteer).toBe(0);
    expect(s.driftZigzag).toBe(0);
  });
});

describe("derrape V2: entrada suave, saltito, ángulo de carrocería y carga", () => {
  const press = (steer: number): KartInput => ({ steer, throttle: true, brake: false, drift: true });
  const fast = () => {
    const s = createKart();
    run(s, GAS, 6);
    return s;
  };

  it("entrada suave: el giro sube sin saltos y llega al 90 % en 0,15–0,30 s", () => {
    const s = fast();
    let prev = s.heading;
    let prevRate = 0;
    let maxJump = 0;
    const rates: number[] = [];
    for (let i = 0; i < 90; i++) {
      stepKart(s, press(-1), PHYSICS_DT);
      const rate = (s.heading - prev) / PHYSICS_DT;
      prev = s.heading;
      maxJump = Math.max(maxJump, Math.abs(rate - prevRate));
      prevRate = rate;
      rates.push(rate);
    }
    expect(maxJump).toBeLessThanOrEqual(1.0);
    const steady = rates[rates.length - 1]!;
    const t90 = (rates.findIndex((r) => r >= 0.9 * steady) + 1) * PHYSICS_DT;
    expect(t90).toBeGreaterThanOrEqual(0.15);
    expect(t90).toBeLessThanOrEqual(0.3);
  });

  it("saltito: 0,30 ± 0,03 s y 0,40 ± 0,05 m, y sigue siendo solo visual (y = 0, sin aire)", () => {
    const s = fast();
    let steps = 0;
    let maxH = 0;
    do {
      stepKart(s, press(-1), PHYSICS_DT);
      steps++;
      maxH = Math.max(maxH, hopHeight(s));
      expect(s.y).toBe(0);
      expect(s.airborne).toBe(false);
    } while (s.hopTime > 0 && steps < 200);
    expect(steps * PHYSICS_DT).toBeGreaterThanOrEqual(0.27);
    expect(steps * PHYSICS_DT).toBeLessThanOrEqual(0.33);
    expect(maxH).toBeGreaterThanOrEqual(0.35);
    expect(maxH).toBeLessThanOrEqual(0.45);
  });

  it("ángulo de carrocería: 90 % en ≤ 0,25 s sin pasarse, no excede base+rango y vuelve a < 2° en ≤ 0,6 s al soltar", () => {
    const s = fast();
    const target = KART.driftSlipBase + KART.driftSlipRange; // cerrando a tope
    let t90 = -1;
    let max = 0;
    for (let i = 0; i < 120; i++) {
      stepKart(s, press(-1), PHYSICS_DT);
      max = Math.max(max, Math.abs(s.driftSlip));
      if (t90 < 0 && Math.abs(s.driftSlip) >= 0.9 * target) t90 = (i + 1) * PHYSICS_DT;
    }
    expect(t90).toBeGreaterThan(0);
    expect(t90).toBeLessThanOrEqual(0.25);
    expect(max).toBeLessThanOrEqual(target + 1e-9);
    expect(max).toBeLessThanOrEqual(KART.driftSlipBase + KART.driftSlipRange + 1e-9);
    expect(s.driftSlip).toBeGreaterThan(0); // el signo es el de driftDir
    run(s, GAS, 0.6);
    expect(s.driftDir).toBe(0);
    expect(Math.abs(s.driftSlip) * (180 / Math.PI)).toBeLessThan(2);
  });

  it("el ángulo de carrocería es independiente del rumbo: con el recto cruzado sigue cruzado", () => {
    const s = fast();
    run(s, press(-1), KART.hopTime + 0.05);
    run(s, press(KART.driftStraightAt), 2);
    const deg = Math.abs(s.driftSlip) * (180 / Math.PI);
    expect(deg).toBeGreaterThan(26);
    expect(deg).toBeLessThan(30);
  });

  it("carga: cerrando, los niveles 1/2/3 no tardan más de lo de antes + 0,1 s; el contravolante carga a driftChargeSlow", () => {
    const s = fast();
    const levels: Record<number, number> = {};
    let t = 0;
    for (let i = 0; i < 60 * 6; i++) {
      stepKart(s, press(-1), PHYSICS_DT);
      t += PHYSICS_DT;
      const l = driftLevel(s);
      if (l > 0 && levels[l] === undefined) levels[l] = t;
    }
    expect(levels[1]).toBeLessThanOrEqual(1.25 + 0.1);
    expect(levels[2]).toBeLessThanOrEqual(2.25 + 0.1);
    expect(levels[3]).toBeLessThanOrEqual(3.25 + 0.1);

    const c = fast();
    run(c, press(-1), KART.hopTime + 0.1);
    run(c, press(1), 1); // asienta el contravolante y deja pasar el zigzag
    const before = c.driftCharge;
    run(c, press(1), 1);
    expect(c.driftCharge - before).toBeCloseTo(KART.driftChargeSlow, -1);
    expect(KART.driftChargeSlow).toBeCloseTo(0.6 * 300, 5);
  });
});

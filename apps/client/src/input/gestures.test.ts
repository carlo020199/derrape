import { describe, expect, it } from "vitest";
import { TOUCH } from "@derrape/shared";
import { DriftRequest, FingerGesture } from "./gestures";

const FRAME = 1000 / 60;

/** Deja pasar `ms` con el dedo quieto, avanzando fotograma a fotograma desde `t0`. Devuelve el nuevo instante. */
function settle(g: FingerGesture, t0: number, ms: number): number {
  let t = t0;
  for (let i = 0; i < Math.round(ms / FRAME); i++) {
    t += FRAME;
    g.update(t);
  }
  return t;
}

/** Dedo en `dx` px del origen, asentado. */
function at(dx: number, x0 = 200): FingerGesture {
  const g = new FingerGesture(x0, 500, 0);
  g.move(x0 + dx, 500, FRAME);
  settle(g, FRAME, 600);
  return g;
}

/** Dedo armado en derrape hacia `side` (-1 izquierda, 1 derecha), en el punto de disparo y asentado. */
function armed(side: number): { g: FingerGesture; t: number } {
  const trig = TOUCH.driftTrigger * TOUCH.steerRange;
  const g = new FingerGesture(200, 500, 0);
  g.move(200 + side * trig, 500, FRAME);
  const t = settle(g, FRAME, TOUCH.driftDwellMs + 300);
  expect(g.driftSide).toBe(side);
  return { g, t };
}

describe("giro con un dedo", () => {
  it("arrastrar a la derecha gira a la derecha, con curva y con tope en ±1", () => {
    const g = at(TOUCH.steerRange * 0.5);
    const lineal = (0.5 - TOUCH.deadZone) / (1 - TOUCH.deadZone);
    expect(g.steer).toBeGreaterThan(0);
    expect(g.steer).toBeCloseTo(Math.pow(lineal, TOUCH.steerCurve), 2);
    expect(at(TOUCH.steerRange * 3).steer).toBeCloseTo(1, 3);
    expect(at(-TOUCH.steerRange * 3).steer).toBeCloseTo(-1, 3);
  });

  it("la curva afina las correcciones pequeñas: el 25 % del recorrido da ≤ 0,15", () => {
    expect(at(TOUCH.steerRange * 0.25).steer).toBeLessThanOrEqual(0.15);
  });

  it("la zona muerta ignora temblores del dedo y no deja escalón al salir de ella", () => {
    expect(at(2).steer).toBe(0);
    const borde = TOUCH.deadZone * TOUCH.steerRange;
    expect(at(borde - 0.2).steer).toBe(0);
    expect(Math.abs(at(borde + 0.4).steer)).toBeLessThanOrEqual(0.01);
  });

  it("el giro nunca salta de golpe entre fotogramas al girar suave (sin flick)", () => {
    const g = new FingerGesture(200, 500, 0);
    let t = 0;
    let prev = 0;
    let max = 0;
    for (let px = 0; px <= 60; px += 0.5) {
      t += FRAME;
      g.move(200 + px, 500, t);
      max = Math.max(max, Math.abs(g.steer - prev));
      prev = g.steer;
    }
    expect(max).toBeLessThanOrEqual(0.15);
  });

  it("tras pasarse del rango, volver un poco ya endereza", () => {
    const g = new FingerGesture(100, 500, 0);
    g.move(100 + TOUCH.steerRange * 2, 500, FRAME);
    g.move(100 + TOUCH.steerRange * 1.5, 500, 2 * FRAME);
    settle(g, 2 * FRAME, 600);
    const lineal = (0.5 - TOUCH.deadZone) / (1 - TOUCH.deadZone);
    expect(g.steer).toBeCloseTo(Math.pow(lineal, TOUCH.steerCurve), 2);
  });

  it("al volver al centro la salida es exactamente 0 (sin cola)", () => {
    const g = new FingerGesture(200, 500, 0);
    let t = 0;
    for (let px = 10; px <= 40; px += 10) g.move(200 + px, 500, (t += FRAME));
    t = settle(g, t, 800);
    expect(g.steer).toBeGreaterThan(0.3);
    g.move(200, 500, (t += FRAME));
    t = settle(g, t, 1000);
    expect(g.steer).toBe(0);
  });
});

describe("derrape por arrastre", () => {
  it("hay que llegar al disparo y quedarse ahí el tiempo de espera: una esquiva rápida no arma", () => {
    const g = new FingerGesture(200, 500, 0);
    const lejos = 200 + TOUCH.steerRange * (TOUCH.driftTrigger + 0.2);
    g.move(lejos, 500, FRAME);
    settle(g, FRAME, TOUCH.driftDwellMs * 0.6);
    g.move(200, 500, FRAME + TOUCH.driftDwellMs * 0.6 + FRAME);
    settle(g, FRAME * 8, 500);
    expect(g.driftSide).toBe(0);
  });

  it("sí arma si se queda, y el lado no cambia hasta soltar", () => {
    const { g, t } = armed(-1);
    expect(g.driftSide).toBe(-1);
    // Mover el dedo al otro lado no cambia el lado del derrape.
    g.move(200 + TOUCH.steerRange * 0.9, 500, t + FRAME);
    settle(g, t + FRAME, 300);
    expect(g.driftSide).toBe(-1);
  });

  it("no arma por debajo del disparo", () => {
    const g = new FingerGesture(200, 500, 0);
    g.move(200 - TOUCH.steerRange * (TOUCH.driftTrigger - 0.05), 500, FRAME);
    settle(g, FRAME, 600);
    expect(g.driftSide).toBe(0);
  });

  it("contravolante remapeado: el neutro está en el disparo, el origen cae en la zona de recto cruzado y a tope pasado el origen", () => {
    for (const side of [-1, 1]) {
      const trig = TOUCH.driftTrigger * TOUCH.steerRange;
      const { g, t } = armed(side);
      expect(g.inside).toBeCloseTo(0, 5);
      const mover = (px: number) => {
        g.move(200 + side * px, 500, t + 1);
        return g.inside;
      };
      const k = trig + TOUCH.driftCounterRange * TOUCH.steerRange;
      expect(mover(0)).toBeCloseTo(-TOUCH.driftTrigger / (TOUCH.driftTrigger + TOUCH.driftCounterRange), 5); // origen ≈ -0,55
      expect(mover(0)).toBeLessThan(-0.5);
      expect(mover(0)).toBeGreaterThan(-0.65); // cerca de -driftStraightAt: recto cruzado
      expect(mover(-TOUCH.driftCounterRange * TOUCH.steerRange)).toBeCloseTo(-1, 5);
      expect(mover(TOUCH.steerRange)).toBeCloseTo(1, 5);
      expect(mover(trig)).toBeCloseTo(0, 5);
      expect(mover(-k)).toBe(-1); // más allá: sigue en -1
    }
  });

  it("el `steer` que llega al kart en derrape es el contravolante: contrario al lado del derrape cuando abre", () => {
    const side = -1; // izquierda: steer < 0 cierra
    const { g, t } = armed(side);
    g.move(200 + side * -TOUCH.driftCounterRange * TOUCH.steerRange, 500, t + FRAME);
    settle(g, t + FRAME, 600);
    expect(g.steer).toBeGreaterThan(0.9); // de entrada hacia el lado contrario (derecha)
    g.move(200 + side * TOUCH.steerRange, 500, t + 2000);
    settle(g, t + 2000, 600);
    expect(g.steer).toBeCloseTo(-1, 2); // cerrando a tope = hacia el lado del derrape
  });
});

describe("buffer del derrape pedido", () => {
  const B = TOUCH.driftBufferMs;
  it("si el kart empieza a derrapar dentro del tiempo, se ejecuta", () => {
    const r = new DriftRequest();
    expect(r.update(0, true, false)).toBe(true);
    expect(r.update(B - 10, true, false)).toBe(true);
    expect(r.update(B - 5, true, true)).toBe(true);
    expect(r.update(B + 500, true, true)).toBe(true);
  });

  it("pasados 120 ms sin poder empezar (poca velocidad, salto) se descarta hasta soltar el dedo", () => {
    const r = new DriftRequest();
    expect(r.update(0, true, false)).toBe(true);
    expect(r.update(B + 10, true, false)).toBe(false);
    expect(r.update(B + 400, true, true)).toBe(false); // ya tarde, aunque el kart pudiera
    expect(r.update(B + 500, false, false)).toBe(false);
    expect(r.update(B + 600, true, false)).toBe(true); // un derrape nuevo vuelve a contar
  });

  it("si el derrape ya empezado se acaba con el dedo puesto, no se reanuda solo", () => {
    const r = new DriftRequest();
    r.update(0, true, false);
    r.update(30, true, true);
    expect(r.update(2000, true, false)).toBe(false);
    expect(r.update(2050, true, false)).toBe(false);
  });
});

describe("objetos", () => {
  it("toque rápido = usar objeto", () => {
    const g = new FingerGesture(100, 500, 0);
    g.move(104, 503);
    expect(g.release(120)).toBe("use");
  });

  it("deslizar arriba = adelante; abajo = atrás", () => {
    const up = new FingerGesture(100, 500, 0);
    up.move(110, 420);
    expect(up.release(200)).toBe("forward");
    const down = new FingerGesture(100, 500, 0);
    down.move(95, 580);
    expect(down.release(200)).toBe("back");
  });

  it("girar un rato no lanza nada", () => {
    const g = new FingerGesture(100, 500, 0);
    g.move(180, 520);
    expect(g.release(1500)).toBeNull();
    const slow = new FingerGesture(100, 500, 0);
    slow.move(100, 400);
    expect(slow.release(900)).toBeNull();
  });

  it("soltar tras un derrape no lanza un objeto (se distingue toque de deslizamiento)", () => {
    const { g, t } = armed(1);
    expect(g.release(t + 5)).toBeNull();
    // Y aunque soltar rápido tras armar parezca un toque por tiempo, el recorrido del dedo lo descarta.
    const quick = new FingerGesture(200, 500, 0);
    quick.move(200 + TOUCH.steerRange * 0.7, 500, FRAME);
    settle(quick, FRAME, 100);
    expect(quick.driftSide).toBe(1);
    expect(quick.release(150)).toBeNull();
  });
});

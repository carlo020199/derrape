import { describe, expect, it } from "vitest";
import { FluidezMetrics } from "./fluidez";

describe("métricas de fluidez", () => {
  it("p95 del tiempo de fotograma ignora los huecos de pausa", () => {
    const m = new FluidezMetrics();
    let t = 0;
    for (let i = 0; i < 100; i++) m.frame((t += i % 20 === 0 ? 30 : 16));
    m.frame((t += 5000)); // pausa
    m.frame((t += 16));
    const s = m.summary();
    expect(s.frameP95Ms).toBeGreaterThanOrEqual(16);
    expect(s.frameP95Ms).toBeLessThanOrEqual(30);
    expect(s.fps95).toBeGreaterThan(30);
    expect(m.summary().frameP95Ms).toBeLessThan(100);
  });

  it("registra el mayor salto de steer entre pasos fuera del derrape", () => {
    const m = new FluidezMetrics();
    for (const [i, v] of [0, 0.05, 0.12, 0.2, 0.2].entries()) m.steerSample(i * 16, v, v, false);
    expect(m.summary().maxDeltaSteer).toBeCloseTo(0.08, 5);
    // Dentro de un derrape no cuenta (el contravolante remapeado es otro control).
    m.steerSample(100, 0, 1, true);
    m.steerSample(116, 0, -1, true);
    expect(m.summary().maxDeltaSteer).toBeCloseTo(0.08, 5);
  });

  it("mide la latencia desde que el dedo sale del reposo hasta el 90 % de lo pedido", () => {
    const m = new FluidezMetrics();
    m.steerSample(0, 0, 0, false);
    // El dedo salta a 0,6 en el instante 16; la salida filtrada sube y llega a 0,54 a los 83 ms.
    let t = 16;
    const salida = [0.02, 0.1, 0.22, 0.34, 0.45, 0.55];
    for (const v of salida) {
      m.steerSample(t, 0.6, v, false);
      t += 16.7;
    }
    const lat = m.summary().latenciaMs!;
    expect(lat).toBeGreaterThan(60);
    expect(lat).toBeLessThan(100);
  });

  it("cuenta derrapes iniciados y cancelados", () => {
    const m = new FluidezMetrics();
    m.driftSample(false, false);
    m.driftSample(true, false);
    m.driftSample(true, false);
    m.driftSample(false, false);
    m.driftSample(true, false);
    m.driftSample(false, true);
    expect(m.summary().derrapesIniciados).toBe(2);
    expect(m.summary().derrapesCancelados).toBe(1);
    m.reset();
    expect(m.summary().derrapesIniciados).toBe(0);
    expect(m.text()).toContain("derrapes 0");
  });
});

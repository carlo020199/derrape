// Métricas de fluidez del control (solo local, sin red): tiempo de fotograma p95, latencia dedo→giro,
// salto máximo de `steer` entre fotogramas y derrapes iniciados/cancelados. Sin DOM: se puede testear.

const RING = 600;

export interface FluidezSummary {
  frameP95Ms: number;
  fps95: number;
  latenciaMs: number | null;
  maxDeltaSteer: number;
  derrapesIniciados: number;
  derrapesCancelados: number;
}

export class FluidezMetrics {
  private frames: number[] = [];
  private lastFrame = -1;
  private prevSteer = 0;
  private maxDelta = 0;
  private onsetAt = -1;
  private latencies: number[] = [];
  private kartDrifting = false;
  started = 0;
  cancelled = 0;

  reset() {
    this.frames = [];
    this.lastFrame = -1;
    this.prevSteer = 0;
    this.maxDelta = 0;
    this.onsetAt = -1;
    this.latencies = [];
    this.kartDrifting = false;
    this.started = 0;
    this.cancelled = 0;
  }

  /** Una vez por fotograma dibujado, con la hora (ms). Los huecos de más de 250 ms (pausa) no cuentan. */
  frame(now: number) {
    if (this.lastFrame >= 0 && now - this.lastFrame < 250) {
      this.frames.push(now - this.lastFrame);
      if (this.frames.length > RING) this.frames.shift();
    }
    this.lastFrame = now;
  }

  /**
   * Una vez por paso de control. `raw` = giro sin filtrar, `steer` = lo que llega al kart. Solo cuenta la dirección
   * normal: dentro de un derrape el giro es otra cosa (contravolante remapeado) y no se mide.
   */
  steerSample(now: number, raw: number, steer: number, inDrift: boolean) {
    if (inDrift) {
      this.prevSteer = steer;
      this.onsetAt = -1;
      return;
    }
    this.maxDelta = Math.max(this.maxDelta, Math.abs(steer - this.prevSteer));
    this.prevSteer = steer;
    // Latencia: desde que el giro sin filtrar sale del reposo hasta que lo filtrado llega al 90 % de lo pedido.
    if (this.onsetAt < 0) {
      if (Math.abs(raw) > 0.05 && Math.abs(steer) < 0.05) this.onsetAt = now;
    } else if (Math.abs(raw) < 0.02) {
      this.onsetAt = -1;
    } else if (Math.abs(raw) >= 0.3 && Math.abs(steer) >= 0.9 * Math.abs(raw) && Math.sign(steer) === Math.sign(raw)) {
      this.latencies.push(now - this.onsetAt);
      if (this.latencies.length > 50) this.latencies.shift();
      this.onsetAt = -1;
    }
  }

  /** Estado del derrape del kart (cada paso) y si se descartó un derrape pedido. */
  driftSample(kartDrifting: boolean, discarded: boolean) {
    if (kartDrifting && !this.kartDrifting) this.started++;
    this.kartDrifting = kartDrifting;
    if (discarded) this.cancelled++;
  }

  summary(): FluidezSummary {
    const sorted = [...this.frames].sort((a, b) => a - b);
    const p95 = sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))]! : 0;
    const lat = this.latencies.length ? this.latencies.reduce((a, b) => a + b, 0) / this.latencies.length : null;
    return {
      frameP95Ms: Math.round(p95 * 10) / 10,
      fps95: p95 > 0 ? Math.round(1000 / p95) : 0,
      latenciaMs: lat === null ? null : Math.round(lat),
      maxDeltaSteer: Math.round(this.maxDelta * 1000) / 1000,
      derrapesIniciados: this.started,
      derrapesCancelados: this.cancelled,
    };
  }

  /** Texto para el overlay. */
  text(): string {
    const s = this.summary();
    return `p95 ${s.frameP95Ms} ms (${s.fps95} fps) · lat ${s.latenciaMs ?? "—"} ms · Δ${s.maxDeltaSteer} · derrapes ${s.derrapesIniciados} (−${s.derrapesCancelados})`;
  }
}

export const fluidez = new FluidezMetrics();

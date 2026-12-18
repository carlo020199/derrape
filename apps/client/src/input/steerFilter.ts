// Tubería del giro del dedo, sin DOM (para poder testearla):
// desplazamiento relativo -> zona muerta con reescalado -> curva -> filtro 1€ (Casiez, Roussel y Vogel, CHI 2012).
// Quieto = muy suavizado (sin temblor); rápido = casi crudo (sin retardo).

import { TOUCH } from "@derrape/shared";

export interface SteerParams {
  /** px para el giro máximo. */
  range: number;
  /** Fracción de `range` que se ignora (el resto se reescala a 0..1). */
  deadZone: number;
  /** Exponente de la curva (1 = lineal). */
  curve: number;
  /** Corte mínimo del filtro (Hz); un valor enorme lo desactiva. */
  minCutoff: number;
  /** Cuánto sube el corte con la velocidad del dedo. */
  beta: number;
  /** Corte del filtro de la derivada (Hz). */
  dCutoff: number;
}

/** Parámetros actuales de `TOUCH` (se leen en cada llamada: el panel de depuración los puede cambiar en vivo). */
export function touchSteerParams(t: typeof TOUCH = TOUCH): SteerParams {
  return {
    range: t.steerRange,
    deadZone: t.deadZone,
    curve: t.steerCurve,
    minCutoff: t.filterMinCutoff,
    beta: t.filterBeta,
    dCutoff: t.filterDCutoff,
  };
}

/** Desplazamiento (px) -> giro -1..1 sin filtrar: zona muerta reescalada y curva. Continuo y alcanza ±1. */
export function shapeSteer(offsetPx: number, p: Pick<SteerParams, "range" | "deadZone" | "curve">): number {
  const n = Math.max(-1, Math.min(1, offsetPx / p.range));
  const a = Math.abs(n);
  if (a < p.deadZone) return 0;
  return Math.sign(n) * Math.pow((a - p.deadZone) / (1 - p.deadZone), p.curve);
}

const alpha = (cutoff: number, dt: number) => {
  const tau = 1 / (2 * Math.PI * cutoff);
  return 1 / (1 + tau / dt);
};

/** Filtro 1€ de un valor. `reset()` tras un hueco o un `pointercancel`. */
export class OneEuro {
  private x = 0;
  private dx = 0;
  private primed = false;

  reset() {
    this.primed = false;
    this.x = 0;
    this.dx = 0;
  }

  /** `dt` en segundos. Con `snap`, una entrada exactamente 0 sin cola deja la salida en 0 (volver al centro no arrastra). */
  step(n: number, dt: number, p: Pick<SteerParams, "minCutoff" | "beta" | "dCutoff">, snap = false): number {
    if (!this.primed) {
      this.primed = true;
      this.x = n;
      this.dx = 0;
      return n;
    }
    const d = (n - this.x) / dt;
    this.dx += alpha(p.dCutoff, dt) * (d - this.dx);
    const cutoff = p.minCutoff + p.beta * Math.abs(this.dx);
    this.x += alpha(cutoff, dt) * (n - this.x);
    if (snap && n === 0 && Math.abs(this.x) < 0.02) {
      this.x = 0;
      this.dx = 0;
    }
    return this.x;
  }
}

/** Zona muerta + curva + filtro: lo que lee `steer` cuando no hay derrape. */
export class SteerPipeline {
  private readonly filter = new OneEuro();
  constructor(private readonly p: SteerParams = touchSteerParams()) {}

  reset() {
    this.filter.reset();
  }

  /** `offsetPx`: posición del dedo menos el origen. `dt` en segundos. */
  step(offsetPx: number, dt: number): number {
    return this.filter.step(shapeSteer(offsetPx, this.p), dt, this.p, true);
  }
}

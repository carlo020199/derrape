// Lógica de los gestos táctiles, sin DOM (para poder testearla).
//
// Un dedo en cualquier parte de la pantalla:
// - arrastrar a los lados = girar (zona muerta reescalada + curva + filtro 1€, ver steerFilter.ts)
// - arrastrar lejos y quedarse ahí un instante = derrapar (al soltar, mini-turbo). Una vez armado el derrape, el punto
//   de disparo pasa a ser el neutro: acercar el dedo al origen es contravolante y volver a él, ir recto estando cruzado
// - toque = usar objeto; deslizar arriba = lanzarlo adelante; abajo = lanzarlo atrás

import { TOUCH, type ItemAction } from "@derrape/shared";
import { OneEuro, shapeSteer, touchSteerParams } from "./steerFilter";

export type { ItemAction };

/** Gesto de un dedo desde que toca hasta que se levanta. */
export class FingerGesture {
  private readonly startX: number;
  private readonly startY: number;
  private readonly startTime: number;
  private originX: number;
  private maxMove = 0;
  private lastX: number;
  private lastY: number;
  private lastUpdate: number;
  /** Instante (ms) en que el dedo llegó al disparo del derrape y sigue ahí; -1 si no está. */
  private overSince = -1;
  private readonly filter = new OneEuro();
  private out = 0;
  /** -1/1 mientras el dedo está derrapando; 0 si no. */
  driftSide = 0;
  /** Instante (ms) en que se armó el derrape; -1 si no. */
  driftArmedAt = -1;

  constructor(x: number, y: number, time: number, private readonly t = TOUCH) {
    this.startX = this.originX = this.lastX = x;
    this.startY = this.lastY = y;
    this.startTime = this.lastUpdate = time;
  }

  /** Mueve el dedo. Con `time` (ms) también avanza el filtro y el tiempo de espera del derrape. */
  move(x: number, y: number, time?: number) {
    this.lastX = x;
    this.lastY = y;
    this.maxMove = Math.max(this.maxMove, Math.hypot(x - this.startX, y - this.startY));
    // Si el dedo se pasa del rango, el centro le sigue: volver un poco ya endereza.
    const over = x - this.originX;
    if (Math.abs(over) > this.t.steerRange) this.originX = x - Math.sign(over) * this.t.steerRange;
    if (time !== undefined) this.update(time);
  }

  /** Avanza el filtro y el derrape hasta `now` (ms). Se llama una vez por fotograma y en cada movimiento con hora. */
  update(now: number) {
    const dtMs = now - this.lastUpdate;
    if (dtMs < 2) return; // varios pasos de física en el mismo fotograma: nada nuevo que filtrar
    this.lastUpdate = now;
    // Tras un hueco (pausa, pestaña en segundo plano) el filtro no debe arrastrar el valor viejo.
    if (dtMs > 250) this.filter.reset();
    const raw = this.rawSteer();

    // Derrape: hay que llegar al disparo y quedarse ahí `driftDwellMs`.
    if (this.driftSide === 0) {
      if (Math.abs(raw) >= this.t.driftTrigger) {
        if (this.overSince < 0 || Math.sign(raw) !== this.armSide) {
          this.overSince = now;
          this.armSide = Math.sign(raw);
        }
        if (now - this.overSince >= this.t.driftDwellMs) {
          this.driftSide = this.armSide;
          this.driftArmedAt = now;
        }
      } else this.overSince = -1;
    }

    const p = touchSteerParams(this.t);
    if (this.driftSide !== 0) {
      this.out = this.filter.step(this.driftSide * this.inside, dtMs / 1000, p);
    } else {
      this.out = this.filter.step(shapeSteer(this.lastX - this.originX, p), dtMs / 1000, p, true);
    }
  }
  private armSide = 0;

  private rawSteer() {
    return Math.max(-1, Math.min(1, (this.lastX - this.originX) / this.t.steerRange));
  }

  /**
   * Control dentro del derrape, -1 (contravolante a tope) .. 1 (cerrando a tope); 0 si no hay derrape.
   * El neutro está en el punto de disparo: más cerca del origen abre, más lejos cierra. El origen cae en la zona de
   * recto cruzado y contravolante a tope está `driftCounterRange` pasado el origen, al lado contrario.
   */
  get inside(): number {
    if (this.driftSide === 0) return 0;
    const u = (this.driftSide * (this.lastX - this.originX)) / this.t.steerRange;
    const trig = this.t.driftTrigger;
    const v = u < trig ? (u - trig) / (trig + this.t.driftCounterRange) : (u - trig) / (1 - trig);
    return Math.max(-1, Math.min(1, v));
  }

  /** Giro sin derrape ni filtro (zona muerta + curva): se usa si el kart no pudo empezar el derrape pedido. */
  get plainSteer(): number {
    return shapeSteer(this.lastX - this.originX, touchSteerParams(this.t));
  }

  /** Giro -1..1 que se manda al kart (filtrado). En derrape es el contravolante remapeado, con el signo de `driftSide`. */
  get steer(): number {
    return this.out;
  }

  /** Al levantar el dedo: ¿ha sido un gesto de objeto? */
  release(time: number): ItemAction | null {
    const ms = time - this.startTime;
    const dx = this.lastX - this.startX;
    const dy = this.lastY - this.startY;
    if (ms <= this.t.swipeMaxMs && Math.abs(dy) >= this.t.swipeMin && Math.abs(dy) > Math.abs(dx) * 1.2) {
      return dy < 0 ? "forward" : "back";
    }
    if (ms <= this.t.tapMaxMs && this.maxMove <= this.t.tapSlop) return "use";
    return null;
  }
}

/**
 * Buffer del derrape pedido: si el kart no puede empezarlo (poca velocidad) se guarda `driftBufferMs` y luego se
 * descarta hasta que el dedo se levante. Si ya empezó y acaba (choque, poca velocidad) tampoco se reanuda solo.
 */
export class DriftRequest {
  private since = -1;
  private started = false;
  private dead = false;
  private died = false;

  /** ¿Se descartó un derrape pedido desde la última vez que se preguntó? (para las métricas). */
  takeDied(): boolean {
    const d = this.died;
    this.died = false;
    return d;
  }

  /** `wanted`: el dedo tiene el derrape armado. `kartDrifting`: el kart ya derrapa. Devuelve el `drift` a enviar. */
  update(nowMs: number, wanted: boolean, kartDrifting: boolean, bufferMs: number = TOUCH.driftBufferMs): boolean {
    if (!wanted) {
      this.since = -1;
      this.started = false;
      this.dead = false;
      return false;
    }
    if (this.dead) return false;
    if (kartDrifting) {
      this.started = true;
      return true;
    }
    if (this.started) {
      this.dead = true;
      this.died = true;
      return false;
    }
    if (this.since < 0) this.since = nowMs;
    if (nowMs - this.since > bufferMs) {
      this.dead = true;
      this.died = true;
      return false;
    }
    return true;
  }
}

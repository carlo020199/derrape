// Ajustes del jugador, guardados en el navegador (si se puede).

import { TOUCH } from "@derrape/shared";

export interface Settings {
  gyro: boolean;
  showFps: boolean;
  /** Overlay con las métricas de fluidez del control (solo local). */
  showMetrics: boolean;
  /** Sensibilidad del giro con el dedo: píxeles para girar al máximo (70 = más sensible, 100 = menos). */
  steerRange: number;
}

/** Valores permitidos de `steerRange`. */
export const STEER_RANGES = [70, 80, 100];

const KEY = "derrape.settings";
const DEFAULTS: Settings = { gyro: false, showFps: false, showMetrics: false, steerRange: TOUCH.steerRange };

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Partial<Settings>;
      return {
        gyro: saved.gyro ?? DEFAULTS.gyro,
        showFps: saved.showFps ?? DEFAULTS.showFps,
        showMetrics: saved.showMetrics ?? DEFAULTS.showMetrics,
        steerRange: STEER_RANGES.includes(saved.steerRange ?? 0) ? saved.steerRange! : DEFAULTS.steerRange,
      };
    }
  } catch {
    // Modo privado o almacenamiento bloqueado: se usan los valores por defecto.
  }
  return { ...DEFAULTS };
}

export const settings: Settings = load();

export function saveSettings() {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Sin almacenamiento: los ajustes duran hasta cerrar la página.
  }
}

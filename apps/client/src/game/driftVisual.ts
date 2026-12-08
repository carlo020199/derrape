// Ángulo con el que se dibuja un kart cruzado en derrape (sin Three.js, para poder testearlo).

import { driftVisualSlip } from "@derrape/shared";

/**
 * Ángulo de la carrocería (rad). Con `slip` (el modelo local o un mensaje nuevo de la red) se usa tal cual; sin él
 * (cliente antiguo) se usa el ángulo fijo de siempre, que depende de `driftDir`.
 */
export function bodySlip(view: { driftDir: number; driftSteer?: number; slip?: number }): number {
  return view.slip ?? driftVisualSlip({ driftDir: view.driftDir, driftSteer: view.driftSteer ?? 0 });
}

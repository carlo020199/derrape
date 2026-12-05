/**
 * Reloj y azar de la escena. En juego son los del navegador; con `?foto=…&fijo=1` (capturas) pasan a ser
 * un reloj fijo y un azar con semilla, para que dos capturas de la misma toma salgan idénticas.
 */
let fijo = false;
let semilla = 1;

/** Congela el reloj de los shaders y siembra el azar. Solo lo llama el modo foto. */
export function activarRelojFoto(): void {
  fijo = true;
  semilla = 1;
}

/** Segundos para los shaders (agua, halos, luciérnagas, flechas). */
export function segundosEscena(): number {
  return fijo ? 12.345 : performance.now() / 1000;
}

/** Sustituye a `Math.random` en lo que dibuja (fuego, chispas). */
export function azarEscena(): number {
  if (!fijo) return Math.random();
  semilla = (semilla * 16807) % 2147483647;
  return semilla / 2147483647;
}

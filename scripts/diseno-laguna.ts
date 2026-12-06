// Herramienta de diseño del trazado de la Laguna: integra las piezas, cierra la vuelta y dibuja un PNG.
// Uso: npx tsx scripts/diseno-laguna.ts <piezas.json> <salida.json>
import { readFileSync, writeFileSync } from "node:fs";
import { integrarTrazado, errorCierre, curvaturaPieza, type Pieza } from "../packages/shared/src/tracks/clotoide";

const cfg = JSON.parse(readFileSync(process.argv[2]!, "utf8")) as { inicio: { x: number; z: number; rumbo: number }; piezas: (Pieza & { id?: string; libre?: boolean; cierra?: boolean })[] };
const piezas = cfg.piezas;
const libres = piezas.map((p, i) => ({ p, i })).filter((q) => q.p.libre);
const cierre = piezas.findIndex((p) => p.cierra);

function ajustaRumbo() {
  // La pieza `cierra` absorbe el giro que falta para sumar 360° desde el rumbo inicial.
  let suma = 0;
  piezas.forEach((p, i) => {
    if ("giro" in p && i !== cierre) suma += p.giro;
  });
  (piezas[cierre] as { giro: number }).giro = 360 - suma;
}
function err() {
  ajustaRumbo();
  const e = errorCierre(integrarTrazado(piezas, cfg.inicio, 0.5));
  return [e.dx, e.dz];
}
// Newton con dos rectas libres (derivadas numéricas).
for (let it = 0; it < (process.env.SIN_CIERRE ? 0 : 40); it++) {
  const e0 = err();
  if (Math.hypot(e0[0]!, e0[1]!) < 0.01) break;
  const J: number[][] = [[0, 0], [0, 0]];
  libres.slice(0, 2).forEach((q, c) => {
    const a = q.p as { recta: number };
    a.recta += 0.5;
    const e1 = err();
    a.recta -= 0.5;
    J[0]![c] = (e1[0]! - e0[0]!) / 0.5;
    J[1]![c] = (e1[1]! - e0[1]!) / 0.5;
  });
  const det = J[0]![0]! * J[1]![1]! - J[0]![1]! * J[1]![0]!;
  const d0 = (J[1]![1]! * e0[0]! - J[0]![1]! * e0[1]!) / det;
  const d1 = (-J[1]![0]! * e0[0]! + J[0]![0]! * e0[1]!) / det;
  (libres[0]!.p as { recta: number }).recta -= d0;
  (libres[1]!.p as { recta: number }).recta -= d1;
}
const e = err();
const m = integrarTrazado(piezas, cfg.inicio, 0.5);
const f = errorCierre(m);
console.log("cierre", f.dx.toFixed(3), f.dz.toFixed(3), f.drumbo.toFixed(3), "largo", m[m.length - 1]!.s.toFixed(1), "err", e);
console.log(JSON.stringify(piezas.map((p) => ("recta" in p ? { recta: +p.recta.toFixed(1) } : { giro: +p.giro.toFixed(1), radio: p.radio, espiral: p.espiral })), null, 0));
let s = 0;
const marks: { id: string; s: number }[] = [];
for (const p of piezas) {
  marks.push({ id: (p as { id?: string }).id ?? "", s });
  s += curvaturaPieza(p).largo;
}
console.log(marks.map((q) => `${q.id || "·"}@${q.s.toFixed(0)}`).join(" "));
writeFileSync(process.argv[3]!, JSON.stringify({ piezas, muestras: m.filter((_, i) => i % 2 === 0), marks }));

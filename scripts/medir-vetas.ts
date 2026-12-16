// Mide cuánto se desvían las isolíneas del lateral de las vetas respecto a la tangente de la pista (pulido-08).
// Para cada triángulo de la calzada de la Laguna: ángulo entre ∇u (lateral) y la normal a ∇s (distancia recorrida), en grados.
// Esquema antiguo: u = dot(P - A, N) con A y N interpolados (vAxis). Esquema nuevo: u = aRoad.x (vRoad.x).
import * as THREE from "three";
import { TRACKS, buildTrackFromDef } from "@derrape/shared";
import { createTrackMesh } from "../apps/client/src/render/trackMesh";
import { THEMES } from "../apps/client/src/render/themes";

(globalThis as { document?: unknown }).document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ fillStyle: "", fillRect() {} }) }) };
const def = await TRACKS.find((t) => t.id === "laguna-de-las-animas")!.load();
const track = buildTrackFromDef(def);
const group = createTrackMesh(track, THEMES[def.theme].track);

type V2 = [number, number];
const old: number[] = [];
const nuevo: number[] = [];
group.traverse((o) => {
  const m = o as THREE.Mesh;
  const g = m.geometry as THREE.BufferGeometry | undefined;
  if (!g || !g.getAttribute("aAxis")) return;
  const P = g.getAttribute("position"), R = g.getAttribute("aRoad"), A = g.getAttribute("aAxis"), idx = g.index!;
  for (let t = 0; t < idx.count; t += 3) {
    const i = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)];
    const p: V2[] = i.map((k) => [P.getX(k), P.getZ(k)]);
    if (R.getZ(i[0]!) < 0.3) continue;
    const det = (p[1]![0] - p[0]![0]) * (p[2]![1] - p[0]![1]) - (p[2]![0] - p[0]![0]) * (p[1]![1] - p[0]![1]);
    if (Math.abs(det) < 1e-9) continue;
    // baricéntricas lineales en el plano XZ
    const bary = (q: V2): [number, number, number] => {
      const l1 = ((q[0] - p[0]![0]) * (p[2]![1] - p[0]![1]) - (p[2]![0] - p[0]![0]) * (q[1] - p[0]![1])) / det;
      const l2 = ((p[1]![0] - p[0]![0]) * (q[1] - p[0]![1]) - (q[0] - p[0]![0]) * (p[1]![1] - p[0]![1])) / det;
      return [1 - l1 - l2, l1, l2];
    };
    const interp = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, c: number, b: number[]) => b[0]! * a.getComponent(i[0]!, c) + b[1]! * a.getComponent(i[1]!, c) + b[2]! * a.getComponent(i[2]!, c);
    const uNew = (q: V2) => interp(R, 0, bary(q));
    const sF = (q: V2) => interp(R, 1, bary(q));
    const uOld = (q: V2) => {
      const b = bary(q);
      const ax = interp(A, 0, b), az = interp(A, 1, b), nx = interp(A, 2, b), nz = interp(A, 3, b);
      const l = Math.hypot(nx, nz) || 1;
      return ((q[0] - ax) * nx + (q[1] - az) * nz) / l;
    };
    const c: V2 = [(p[0]![0] + p[1]![0] + p[2]![0]) / 3, (p[0]![1] + p[1]![1] + p[2]![1]) / 3];
    const h = 0.05;
    const grad = (f: (q: V2) => number): V2 => [(f([c[0] + h, c[1]]) - f([c[0] - h, c[1]])) / (2 * h), (f([c[0], c[1] + h]) - f([c[0], c[1] - h])) / (2 * h)];
    const gs = grad(sF);
    const dev = (gu: V2) => {
      const cos = Math.abs(gu[0] * gs[0] + gu[1] * gs[1]) / ((Math.hypot(...gu) * Math.hypot(...gs)) || 1); // 0 = perpendiculares (isolínea ∥ tangente)
      return (Math.asin(Math.min(1, cos)) * 180) / Math.PI;
    };
    old.push(dev(grad(uOld)));
    nuevo.push(dev(grad(uNew)));
  }
});
const stat = (a: number[]) => {
  const s = [...a].sort((x, y) => x - y);
  return { triangulos: s.length, media: +(s.reduce((x, y) => x + y, 0) / s.length).toFixed(3), p99: +s[Math.floor(s.length * 0.99)]!.toFixed(3), max: +s[s.length - 1]!.toFixed(3) };
};
console.log(JSON.stringify({ unidad: "grados de desviación respecto a la tangente", antiguo_vAxis: stat(old), nuevo_vRoadX: stat(nuevo) }, null, 1));

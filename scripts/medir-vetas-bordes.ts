// Fracción de borde de veta OBLICUA (20°–70° respecto a la tangente) en la curva más cerrada de la Laguna, esquema antiguo (ruido 2D) vs nuevo (columnas).
// Porta a CPU las fórmulas de VETAS de materials.ts y las rasteriza en planta (0,04 m/píxel) sobre la malla real de la calzada. Pulido-08.
import * as THREE from "three";
import { TRACKS, buildTrackFromDef } from "@derrape/shared";
import { createTrackMesh } from "../apps/client/src/render/trackMesh";
import { THEMES } from "../apps/client/src/render/themes";
import { VETAS } from "../apps/client/src/render/materials";

(globalThis as { document?: unknown }).document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ fillStyle: "", fillRect() {} }) }) };
const def = await TRACKS.find((t) => t.id === "laguna-de-las-animas")!.load();
const track = buildTrackFromDef(def);
const group = createTrackMesh(track, THEMES[def.theme].track);

const fract = (x: number) => x - Math.floor(x);
const mh = (x: number, y: number) => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
const sm = (t: number) => t * t * (3 - 2 * t);
const mn = (x: number, y: number) => {
  const ix = Math.floor(x), iy = Math.floor(y), fx = sm(x - ix), fy = sm(y - iy);
  const a = mh(ix, iy) * (1 - fx) + mh(ix + 1, iy) * fx, b = mh(ix, iy + 1) * (1 - fx) + mh(ix + 1, iy + 1) * fx;
  return a * (1 - fy) + b * fy;
};
const vetaOld = (u: number, s: number) => (mn(u / 0.25 + 3.7, s / 7 + 11.3) > 0.5 ? 1 : 0);
const vetaNew = (u: number, s: number) => {
  const paso = VETAS.paso, vu = u / paso, vi = Math.floor(vu);
  const w = VETAS.anchoMin + (VETAS.anchoMax - VETAS.anchoMin) * mh(vi, 17), c = w / 2 + mh(vi, 29) * (paso - w);
  const side = Math.abs((vu - vi) * paso - c) - w / 2 < 0 ? 1 : 0;
  return side && mn(s / VETAS.largo + mh(vi, 29) * 9, vi * 3.7 + 11.3) > VETAS.corte ? 1 : 0;
};

// Triángulos de calzada con sus atributos; ventana alrededor del punto de mayor curvatura.
type Tri = { p: [number, number][]; u: number[]; s: number[]; ax: number[]; az: number[]; nx: number[]; nz: number[] };
const tris: Tri[] = [];
group.traverse((o) => {
  const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
  if (!g || !g.getAttribute("aAxis")) return;
  const P = g.getAttribute("position"), R = g.getAttribute("aRoad"), A = g.getAttribute("aAxis"), idx = g.index!;
  for (let t = 0; t < idx.count; t += 3) {
    const i = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)];
    if (R.getZ(i[0]!) < 0.3) continue;
    tris.push({ p: i.map((k) => [P.getX(k), P.getZ(k)] as [number, number]), u: i.map((k) => R.getX(k)), s: i.map((k) => R.getY(k)), ax: i.map((k) => A.getX(k)), az: i.map((k) => A.getY(k)), nx: i.map((k) => A.getZ(k)), nz: i.map((k) => A.getW(k)) });
  }
});
// Curvatura aproximada: cambio de rumbo de la normal entre vértices del mismo triángulo por metro de s.
let best = tris[0]!, bestK = -1;
for (const t of tris) {
  const a0 = Math.atan2(t.nz[0]!, t.nx[0]!), a1 = Math.atan2(t.nz[2]!, t.nx[2]!);
  const k = Math.abs(Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0))) / (Math.abs(t.s[2]! - t.s[0]!) + 1e-6);
  if (k > bestK && Math.abs(t.s[2]! - t.s[0]!) > 0.3) { bestK = k; best = t; }
}
const cx = best.p[0]![0], cz = best.p[0]![1], R_ = 14, RES = 0.04, N = Math.round((2 * R_) / RES);
console.log(`curva más cerrada: ≈ ${(1 / bestK).toFixed(1)} m de radio, centro (${cx.toFixed(0)}, ${cz.toFixed(0)}), ventana ${2 * R_} m`);

for (const [nombre, esquema] of [["antiguo (ruido 2D, vAxis)", "old"], ["nuevo (columnas, vRoad.x)", "new"]] as const) {
  const val = new Float32Array(N * N).fill(-1), gsx = new Float32Array(N * N), gsz = new Float32Array(N * N);
  for (const t of tris) {
    const minx = Math.min(...t.p.map((q) => q[0])), maxx = Math.max(...t.p.map((q) => q[0])), minz = Math.min(...t.p.map((q) => q[1])), maxz = Math.max(...t.p.map((q) => q[1]));
    if (maxx < cx - R_ || minx > cx + R_ || maxz < cz - R_ || minz > cz + R_) continue;
    const [p0, p1, p2] = t.p as [[number, number], [number, number], [number, number]];
    const det = (p1[0] - p0[0]) * (p2[1] - p0[1]) - (p2[0] - p0[0]) * (p1[1] - p0[1]);
    if (Math.abs(det) < 1e-9) continue;
    const gb = (q: [number, number]): [number, number, number] => { const l1 = ((q[0] - p0[0]) * (p2[1] - p0[1]) - (p2[0] - p0[0]) * (q[1] - p0[1])) / det, l2 = ((p1[0] - p0[0]) * (q[1] - p0[1]) - (q[0] - p0[0]) * (p1[1] - p0[1])) / det; return [1 - l1 - l2, l1, l2]; };
    const sGrad = (() => { const h = 0.05, f = (q: [number, number]) => { const b = gb(q); return b[0] * t.s[0]! + b[1] * t.s[1]! + b[2] * t.s[2]!; }; const c: [number, number] = [(p0[0] + p1[0] + p2[0]) / 3, (p0[1] + p1[1] + p2[1]) / 3]; return [(f([c[0] + h, c[1]]) - f([c[0] - h, c[1]])) / (2 * h), (f([c[0], c[1] + h]) - f([c[0], c[1] - h])) / (2 * h)]; })();
    const gl = Math.hypot(sGrad[0]!, sGrad[1]!) || 1;
    for (let iz = Math.max(0, Math.floor((minz - (cz - R_)) / RES)); iz <= Math.min(N - 1, Math.ceil((maxz - (cz - R_)) / RES)); iz++)
      for (let ix = Math.max(0, Math.floor((minx - (cx - R_)) / RES)); ix <= Math.min(N - 1, Math.ceil((maxx - (cx - R_)) / RES)); ix++) {
        const q: [number, number] = [cx - R_ + (ix + 0.5) * RES, cz - R_ + (iz + 0.5) * RES], b = gb(q);
        if (b[0] < 0 || b[1] < 0 || b[2] < 0) continue;
        const I = (a: number[]) => b[0] * a[0]! + b[1] * a[1]! + b[2] * a[2]!;
        const s = I(t.s);
        let u: number;
        if (esquema === "new") u = I(t.u);
        else { const l = Math.hypot(I(t.nx), I(t.nz)) || 1; u = ((q[0] - I(t.ax)) * I(t.nx) + (q[1] - I(t.az)) * I(t.nz)) / l; }
        val[iz * N + ix] = esquema === "new" ? vetaNew(u, s) : vetaOld(u, s);
        gsx[iz * N + ix] = sGrad[0]! / gl; gsz[iz * N + ix] = sGrad[1]! / gl;
      }
  }
  // Máscara suavizada (caja 5×5, dos pasadas) para que el gradiente no dependa de la rejilla de píxeles.
  const blur = (src: Float32Array) => {
    const dst = new Float32Array(N * N).fill(-1);
    for (let z = 3; z < N - 3; z++) for (let x = 3; x < N - 3; x++) {
      let acc = 0, n = 0, ok = true;
      for (let dz = -2; dz <= 2 && ok; dz++) for (let dx = -2; dx <= 2; dx++) { const v = src[(z + dz) * N + x + dx]!; if (v < 0) { ok = false; break; } acc += v; n++; }
      if (ok) dst[z * N + x] = acc / n;
    }
    return dst;
  };
  // Manchas claras anchas: área clara que sobrevive a una erosión de ±0,26 m (13 px), es decir, regiones de más de ~0,5 m en todas direcciones.
  const eros = (() => {
    const r = 6, tmp = new Float32Array(N * N).fill(-1), out = new Float32Array(N * N).fill(-1);
    for (let z = 0; z < N; z++) for (let x = r; x < N - r; x++) { let m = 1; for (let d = -r; d <= r; d++) { const v = val[z * N + x + d]!; if (v < 0) { m = -1; break; } if (v < m) m = v; } tmp[z * N + x] = m; }
    for (let z = r; z < N - r; z++) for (let x = 0; x < N; x++) { let m = 1; for (let d = -r; d <= r; d++) { const v = tmp[(z + d) * N + x]!; if (v < 0) { m = -1; break; } if (v < m) m = v; } out[z * N + x] = m; }
    return out;
  })();
  let claro = 0, ancho = 0;
  for (let i = 0; i < N * N; i++) { if (val[i]! === 1) claro++; if (eros[i]! === 1) ancho++; }
  const anchoPct = (100 * ancho / Math.max(1, claro));
  const sv = blur(blur(val));
  let borde = 0, oblicuo = 0, cobertura = 0, total = 0;
  for (let z = 8; z < N - 8; z++) for (let x = 8; x < N - 8; x++) {
    const i = z * N + x;
    if (val[i]! < 0) continue;
    total++; cobertura += val[i]!;
    const nb = [i - 2, i + 2, i - 2 * N, i + 2 * N];
    if (sv[i]! < 0 || nb.some((j) => sv[j]! < 0)) continue;
    const gx = (sv[i + 2]! - sv[i - 2]!) / 4, gz = (sv[i + 2 * N]! - sv[i - 2 * N]!) / 4, gm = Math.hypot(gx, gz);
    if (gm < 0.04) continue;
    borde++;
    const cos = Math.abs(gx * gsx[i]! + gz * gsz[i]!) / gm;
    const ang = (Math.acos(Math.min(1, cos)) * 180) / Math.PI; // 0 = corte transversal, 90 = borde longitudinal (veta)
    if (ang > 20 && ang < 70) oblicuo++;
  }
  console.log(`${nombre}: píxeles ${total}, cobertura ${(100 * cobertura / total).toFixed(1)} %, borde ${borde}, oblicuo (20–70°) ${(100 * oblicuo / borde).toFixed(1)} %, área clara en manchas > 0,5 m ${anchoPct.toFixed(1)} %`);
}

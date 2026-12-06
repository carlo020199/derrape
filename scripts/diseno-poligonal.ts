// Diseño del trazado por poligonal con redondeos de clotoide: npx tsx scripts/diseno-poligonal.ts <vertices.json> <salida.json>
import { readFileSync, writeFileSync } from "node:fs";
import { integrarTrazado, errorCierre, curvaturaPieza, piezasDesdeVertices, tangenteVertice, type Vertice } from "../packages/shared/src/tracks/clotoide";

interface Arista { id?: string; h: number; L: number | null; radio: number; espiral?: number }
const raw = JSON.parse(readFileSync(process.argv[2]!, "utf8")) as { vertices?: (Vertice & { id?: string })[]; aristas?: Arista[] };
/** Con `aristas` (rumbo y largo de cada lado de la poligonal) se resuelven los dos largos `null` para cerrar la figura. */
function desdeAristas(a: Arista[]): (Vertice & { id?: string })[] {
  const D = Math.PI / 180;
  const libres = a.map((q, i) => ({ q, i })).filter((q) => q.q.L === null);
  let sx = 0;
  let sz = 0;
  a.forEach((q) => {
    if (q.L !== null) {
      sx += q.L * Math.sin(q.h * D);
      sz += q.L * Math.cos(q.h * D);
    }
  });
  const [p, q] = libres.map((l) => l.q);
  // p.L·u + q.L·w = −(sx, sz)
  const ux = Math.sin(p!.h * D), uz = Math.cos(p!.h * D), wx = Math.sin(q!.h * D), wz = Math.cos(q!.h * D);
  const det = ux * wz - uz * wx;
  p!.L = (-sx * wz + sz * wx) / det;
  q!.L = (-ux * sz + uz * sx) / det;
  let x = 0;
  let z = 0;
  return a.map((e) => {
    const v = { id: e.id, x: +x.toFixed(2), z: +z.toFixed(2), radio: e.radio, espiral: e.espiral };
    x += e.L! * Math.sin(e.h * D);
    z += e.L! * Math.cos(e.h * D);
    return v;
  });
}
const cfg = { vertices: raw.vertices ?? desdeAristas(raw.aristas!) };
console.log("largos libres:", raw.aristas?.filter((q) => q.id && q.L !== null && !Number.isNaN(q.L)).filter((q) => q.id === "meta" || q.id === "C").map((q) => `${q.id}=${q.L!.toFixed(0)}`).join(" "));
console.log(JSON.stringify(cfg.vertices.map((v) => [v.id, v.x, v.z])));
{
  const V = cfg.vertices;
  const n = V.length;
  const T = V.map((b, i) => {
    const a = V[(i - 1 + n) % n]!, c = V[(i + 1) % n]!;
    let d = (Math.atan2(c.x - b.x, c.z - b.z) - Math.atan2(b.x - a.x, b.z - a.z)) * 180 / Math.PI;
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    return tangenteVertice(d, b.radio, b.espiral ?? 0);
  });
  V.forEach((b, i) => {
    const c = V[(i + 1) % n]!;
    const L = Math.hypot(c.x - b.x, c.z - b.z);
    console.log(`${b.id ?? i}: arista ${L.toFixed(0)} m, tangentes ${T[i]!.toFixed(0)}+${T[(i + 1) % n]!.toFixed(0)} → recta ${(L - T[i]! - T[(i + 1) % n]!).toFixed(0)}`);
  });
}
const r = piezasDesdeVertices(cfg.vertices);
const m = integrarTrazado(r.piezas, r.inicio, 0.5);
const e = errorCierre(m);
console.log("cierre", e.dx.toFixed(3), e.dz.toFixed(3), e.drumbo.toFixed(2), "largo", m[m.length - 1]!.s.toFixed(0));
console.log(cfg.vertices.map((v, i) => `${i}${v.id ? ":" + v.id : ""} giro ${r.giros[i]!.toFixed(0)}° R${v.radio} T${r.tangentes[i]!.toFixed(0)}`).join("\n"));
let s = 0;
const marks: { id: string; s: number }[] = [];
r.piezas.forEach((p, i) => {
  if (i % 2 === 1) marks.push({ id: cfg.vertices[((i + 1) / 2) % cfg.vertices.length]?.id ?? String(i), s });
  s += curvaturaPieza(p).largo;
});
writeFileSync(process.argv[3]!, JSON.stringify({ piezas: r.piezas, muestras: m.filter((_, i) => i % 2 === 0), marks }));

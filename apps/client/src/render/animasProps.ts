import { segundosEscena } from "./relojFoto";
import * as THREE from "three";
import { closestPoint, pointAt, surfaceY, type Track } from "@derrape/shared";
import { PALETTE, sharedBoneToon, toonMaterial } from "./materials";
import { recortarPorCeldas } from "./recorteCeldas";

// Props de la Laguna de las Ánimas: árboles retorcidos (3 modelos), farolillos con halo y vallas de hueso.
// Todo instanciado o fusionado: cada familia es una llamada de dibujo. Sin luces reales ni sombras.

const { hueso: HUESO, huesoSombra: HUESO_SOMBRA, noche: NOCHE, sombra: SOMBRA, ciruela: CIRUELA, anima: ANIMA, animaProfunda: ANIMA_PROF } = PALETTE;
const LLAMA = PALETTE.llama;
const BRASA = PALETTE.brasa;

type Parts = THREE.BufferGeometry[];

function paint(geo: THREE.BufferGeometry, color: number) {
  const n = geo.getAttribute("position").count;
  const colors = new Float32Array(n * 3);
  const c = new THREE.Color(color);
  for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geo;
}

const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(sx, sy, sz),
  );

/** Pieza con color por vértice, normales suaves y ya colocada. */
function piece(geo: THREE.BufferGeometry, matrix: THREE.Matrix4, color: number) {
  if (!geo.getAttribute("normal")) geo.computeVertexNormals();
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  g.applyMatrix4(matrix);
  return paint(g, color);
}

function merge(parts: Parts): THREE.BufferGeometry {
  let count = 0;
  for (const g of parts) count += g.getAttribute("position").count;
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const nor = new Float32Array(count * 3);
  let o = 0;
  for (const g of parts) {
    pos.set(g.getAttribute("position").array as Float32Array, o * 3);
    col.set(g.getAttribute("color").array as Float32Array, o * 3);
    nor.set(g.getAttribute("normal").array as Float32Array, o * 3);
    o += g.getAttribute("position").count;
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  return geo;
}

/** Tronco curvo: cápsulas encadenadas siguiendo una poligonal. */
function trunk(points: [number, number, number][], radius: number, color: number, parts: Parts) {
  for (let i = 0; i < points.length - 1; i++) {
    const a = new THREE.Vector3(...points[i]!);
    const b = new THREE.Vector3(...points[i + 1]!);
    const dir = b.clone().sub(a);
    const len = dir.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    const r = radius * (1 - (i / points.length) * 0.45);
    const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1));
    parts.push(piece(new THREE.CapsuleGeometry(r, Math.max(0.01, len - r * 1.2), 1, 4), m, color));
  }
}

/** Copa de nube: grupo de esferas achatadas, dos tonos de Ánima. */
function crown(blobs: [number, number, number, number][], parts: Parts) {
  blobs.forEach(([x, y, z, r], i) => {
    parts.push(piece(new THREE.SphereGeometry(r, 6, 4), M(x, y, z, 0, 0, 0, 1, 0.82, 1), i % 2 === 0 ? ANIMA : ANIMA_PROF));
  });
}

/** Tres árboles retorcidos. Origen en la base del tronco. ~300-450 triángulos cada uno. */
export function treeGeometries(): THREE.BufferGeometry[] {
  const a: Parts = [];
  trunk(
    [
      [0, 0, 0],
      [0.5, 2.2, 0.1],
      [-0.4, 4.4, -0.2],
      [0.6, 6.4, 0.2],
    ],
    0.5,
    CIRUELA,
    a,
  );
  trunk(
    [
      [0.2, 3.6, 0],
      [2.2, 5.2, 0.6],
    ],
    0.26,
    CIRUELA,
    a,
  );
  crown(
    [
      [0.6, 8.2, 0.2, 2.6],
      [-1.9, 7.0, 0.4, 1.9],
      [2.9, 7.0, 0.3, 1.9],
      [0.8, 9.5, -1.1, 1.8],
      [3.1, 6.0, 0.8, 1.2],
    ],
    a,
  );

  const b: Parts = [];
  trunk(
    [
      [0, 0, 0],
      [-0.5, 1.8, 0],
      [0.3, 3.4, 0.3],
      [-0.2, 4.8, 0],
    ],
    0.34,
    CIRUELA,
    b,
  );
  crown(
    [
      [-0.2, 6.0, 0, 2.0],
      [1.6, 5.4, 0.3, 1.4],
      [-1.8, 5.4, -0.2, 1.4],
      [0, 7.2, -0.4, 1.3],
    ],
    b,
  );

  const c: Parts = [];
  trunk(
    [
      [0, 0, 0],
      [0.3, 1.2, 0],
      [-0.2, 2.2, 0],
    ],
    0.3,
    CIRUELA,
    c,
  );
  crown(
    [
      [-0.2, 3.5, 0, 1.9],
      [1.6, 3.1, 0.4, 1.3],
      [-1.9, 3.0, -0.2, 1.2],
    ],
    c,
  );
  return [merge(a), merge(b), merge(c)];
}

/** Poste de valla: fémur rematado en calavera. Origen en el pie. ~90 triángulos. */
export function skullPostGeometry(): THREE.BufferGeometry {
  const p: Parts = [];
  p.push(piece(new THREE.CapsuleGeometry(0.12, 0.6, 1, 4), M(0, 0.42, 0), HUESO));
  p.push(piece(new THREE.SphereGeometry(0.27, 6, 4), M(0, 1.0, 0, 0, 0, 0, 1, 0.95, 1.05), HUESO));
  p.push(piece(new THREE.SphereGeometry(0.15, 4, 2), M(0, 0.8, 0.05, 0, 0, 0, 1.15, 0.6, 1), HUESO_SOMBRA));
  for (const s of [-1, 1]) p.push(piece(new THREE.SphereGeometry(0.1, 5, 3), M(s * 0.1, 1.04, 0.2, 0, 0, 0, 1, 1.25, 0.55), NOCHE));
  // Dientes: tres bloques bajo la nariz.
  for (let i = -1; i <= 1; i++) p.push(piece(new THREE.BoxGeometry(0.06, 0.07, 0.05), M(i * 0.075, 0.86, 0.22), HUESO));
  return merge(p);
}

/** Dónde queda el borde exterior de una curva: lado de la calzada (1 = izquierda, -1 = derecha) o 0 si no hay curva. */
export function outerSide(bank: number, kappa: number): number {
  if (Math.abs(bank) >= 8) return bank > 0 ? -1 : 1;
  if (Math.abs(kappa) > 1 / 130) return kappa > 0 ? -1 : 1;
  return 0;
}

function headingKappa(track: Track, d: number) {
  let dh = pointAt(track, d + 4).heading - pointAt(track, d - 4).heading;
  while (dh > Math.PI) dh -= Math.PI * 2;
  while (dh < -Math.PI) dh += Math.PI * 2;
  return dh / 8;
}

/** Los postes se ven grandes (como en la referencia): cráneo ~0,5 m con cuencas y dientes legibles a 1×. */
const POST_SCALE = 1.7;

export interface FenceResult {
  /** Postes en grupos de ~25: cada grupo se descarta entero cuando queda fuera de cámara (un InstancedMesh no descarta instancias sueltas). */
  posts: THREE.Group;
  rope: THREE.Mesh;
  count: number;
  /** Tramos con valla (distancia inicial y final, m). */
  ranges: [number, number][];
}

/**
 * Vallas de hueso en el borde exterior de las curvas: un poste cada ~3,4 m unidos por cuerda.
 * El tramo se corta donde la pista deja de curvar.
 */
export function createFences(track: Track, spacing = 3.4, maxPosts = 150, both: [number, number][] = []): FenceResult {
  const edgeLat = (w: number) => w / 2 + track.verge + 0.1;
  type Post = { x: number; y: number; z: number; run: number; score: number; d: number; side: number };
  const all: Post[] = [];
  let run = 0;
  let prevSide = 0;
  for (let d = 0; d < track.length; d += spacing) {
    const p = pointAt(track, d);
    const kappa = headingKappa(track, d);
    const side = outerSide(p.bank, kappa);
    if (side === 0) {
      prevSide = 0;
      continue;
    }
    if (side !== prevSide) run++;
    prevSide = side;
    const e = pointAt(track, d, side * edgeLat(p.width));
    const score = Math.abs(p.bank) / 30 + Math.abs(kappa) * 40;
    all.push({ x: e.x, y: surfaceY({ y: e.y, lateral: side * edgeLat(p.width), bank: p.bank }) - 0.05, z: e.z, run, score, d, side });
  }
  // Presupuesto: nos quedamos con los tramos más curvados (puntuación media por tramo × longitud) hasta `maxPosts`.
  const byRun = new Map<number, Post[]>();
  for (const q of all) byRun.set(q.run, [...(byRun.get(q.run) ?? []), q]);
  const ranked = [...byRun.entries()].sort((a, b) => {
    const mean = (l: Post[]) => l.reduce((t, q) => t + q.score, 0) / l.length;
    return mean(b[1]) * Math.sqrt(b[1].length) - mean(a[1]) * Math.sqrt(a[1].length);
  });
  const keep = new Set<number>();
  let total = 0;
  for (const [id, list] of ranked) {
    if (total + list.length > maxPosts) continue;
    keep.add(id);
    total += list.length;
  }
  // Tramos con valla en los dos bordes (encuadres de captura que piden postes a izquierda y derecha, como d-laguna).
  // Se añaden aparte del presupuesto y no repiten un poste donde una valla de curva conservada ya lo pone en ese lado.
  const curved = all.filter((q) => keep.has(q.run));
  const forced: Post[] = [];
  both.forEach(([from, to], idx) => {
    [1, -1].forEach((side, k) => {
      for (let d = from; d <= to; d += spacing) {
        if (curved.some((q) => q.side === side && Math.abs(q.d - d) < spacing * 0.9)) continue;
        const p = pointAt(track, d);
        const e = pointAt(track, d, side * edgeLat(p.width));
        forced.push({ x: e.x, y: surfaceY({ y: e.y, lateral: side * edgeLat(p.width), bank: p.bank }) - 0.05, z: e.z, run: 1000 + idx * 2 + k, score: 0, d, side });
      }
    });
  });
  const placed = [...curved, ...forced.sort((a, b) => a.run - b.run || a.d - b.d)];
  const posts = new THREE.Group();
  posts.name = "vallas-hueso";
  const postGeo = skullPostGeometry();
  const postMat = sharedBoneToon();
  // Todos los postes en una sola InstancedMesh con descarte por instancia (`croppedInstances`): una llamada en vez de una por tramo de ≤ 25
  // postes, y solo se dibujan los postes que tocan el frustum. Mismo giro por poste que antes (índice global).
  const up = new THREE.Vector3(0, 1, 0);
  const matrices = placed.map((q, i) =>
    new THREE.Matrix4().compose(new THREE.Vector3(q.x, q.y, q.z), new THREE.Quaternion().setFromAxisAngle(up, i * 1.7), new THREE.Vector3(POST_SCALE, POST_SCALE, POST_SCALE)),
  );
  for (const mesh of croppedInstances(postGeo, postMat, matrices, "vallas-hueso")) posts.add(mesh);

  // Cuerda: prisma fino entre postes consecutivos del mismo tramo, un poco caída en el centro.
  const pos: number[] = [];
  const col: number[] = [];
  const nor: number[] = [];
  const c = new THREE.Color(HUESO_SOMBRA);
  const tri = (a: THREE.Vector3, b: THREE.Vector3, d: THREE.Vector3) => {
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
    for (const v of [a, b, d]) {
      pos.push(v.x, v.y, v.z);
      col.push(c.r, c.g, c.b);
      nor.push(n.x, n.y, n.z);
    }
  };
  for (let i = 0; i < placed.length - 1; i++) {
    const a = placed[i]!;
    const b = placed[i + 1]!;
    if (a.run !== b.run) continue;
    const mid = (a.y + b.y) / 2 + 0.52 * POST_SCALE;
    const pa = new THREE.Vector3(a.x, a.y + 0.62 * POST_SCALE, a.z);
    const pb = new THREE.Vector3(b.x, b.y + 0.62 * POST_SCALE, b.z);
    const pm = new THREE.Vector3((a.x + b.x) / 2, mid, (a.z + b.z) / 2);
    const r = 0.06;
    // Dos prismas (a→m, m→b), sección triangular.
    for (const [s, e] of [[pa, pm], [pm, pb]] as const) {
      const up = new THREE.Vector3(0, r, 0);
      const side = new THREE.Vector3().subVectors(e, s).cross(new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(r);
      const s0 = s.clone().add(up);
      const s1 = s.clone().add(side).sub(up);
      const s2 = s.clone().sub(side).sub(up);
      const e0 = e.clone().add(up);
      const e1 = e.clone().add(side).sub(up);
      const e2 = e.clone().sub(side).sub(up);
      tri(s0, s1, e1);
      tri(s0, e1, e0);
      tri(s0, e0, e2);
      tri(s0, e2, s2);
      tri(s1, s2, e2);
      tri(s1, e2, e1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  const rope = new THREE.Mesh(geo, sharedBoneToon());
  rope.name = "cuerda-vallas";
  recortarPorCeldas(rope, 48); // 4 vanos por celda: la cuerda de toda la vuelta no se paga entera en cada fotograma
  const ranges: [number, number][] = [];
  for (const id of keep) {
    const l = byRun.get(id)!;
    ranges.push([Math.round(l[0]!.d), Math.round(l[l.length - 1]!.d)]);
  }
  for (const [from, to] of both) ranges.push([from, to]);
  ranges.sort((a, b) => a[0] - b[0]);
  return { posts, rope, count: placed.length, ranges };
}

/**
 * Reparte las instancias en celdas cuadradas del mundo: cada celda es un InstancedMesh con su esfera de límites,
 * así que lo que queda fuera de cámara (o más allá del plano lejano) no se dibuja. Mismo aspecto, menos triángulos.
 */
function instancedByCell(geo: THREE.BufferGeometry, mat: THREE.Material, matrices: THREE.Matrix4[], name: string, cell = CELL): THREE.InstancedMesh[] {
  const cells = new Map<string, THREE.Matrix4[]>();
  const p = new THREE.Vector3();
  for (const mx of matrices) {
    p.setFromMatrixPosition(mx);
    const key = `${Math.floor(p.x / cell)},${Math.floor(p.z / cell)}`;
    const list = cells.get(key);
    if (list) list.push(mx);
    else cells.set(key, [mx]);
  }
  const out: THREE.InstancedMesh[] = [];
  for (const [key, list] of cells) {
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((mx, i) => mesh.setMatrixAt(i, mx));
    mesh.count = list.length;
    mesh.computeBoundingSphere();
    mesh.name = `${name}-${key}`;
    out.push(mesh);
  }
  return out;
}
const CELL = 150;
/** Las rocas son pocas y baratas (≈ 1 000 triángulos en total): una sola malla en vez de una por celda. */
const ROCK_CELL = 300;
/**
 * Celdas de árboles más grandes que `CELL`: los modelos 1 y 2 en 300 m y el 3 (el más caro) en 150 m. Con 300 m también para el 3
 * se ahorraba una llamada pero entraban árboles de más: +4 900 triángulos en c-curva-valla (99 752, por encima de 95 000) y +5 600 en d.
 */
const TREE_CELLS = [300, 300, 150];

/** Índice del montículo entre los modelos de árbol (0–2 son los árboles). */
const MOUND_MODEL = 3;
type TreeSlot = { x: number; y: number; z: number; model: number; s: number; rot: number };

let treeBatching: boolean | null = null;
/** Fuerza (true/false) o devuelve a la detección (null) el uso de BatchedMesh en los árboles. Para medir sin WebGL y para probar la alternativa. */
export function setTreeBatching(value: boolean | null) {
  treeBatching = value;
}
/** Qué se usa cuando no hay BatchedMesh: "recortados" (una InstancedMesh por modelo con descarte por instancia) o las celdas de antes. */
export type TreeFallback = "recortados" | "celdas";
let treeFallback: TreeFallback | null = null;
export function setTreeFallback(value: TreeFallback | null) {
  treeFallback = value;
}
function treeFallbackMode(): TreeFallback {
  if (treeFallback !== null) return treeFallback;
  return /[?&]arboles=celdas\b/.test(globalThis.location?.search ?? "") ? "celdas" : "recortados";
}
let multiDrawDetected: boolean | null = null;
/**
 * BatchedMesh descarta cada instancia por su esfera, pero solo cuesta una llamada si el navegador tiene WEBGL_multi_draw:
 * sin la extensión three.js dibuja instancia a instancia (una llamada de GL por árbol visible), peor que las celdas.
 * Depuración: `?multidraw=0` finge que el navegador no tiene la extensión (el camino de los móviles que no la traen);
 * `?arboles=celdas` lo fuerza además con las celdas de antes. Sin parámetros se detecta la extensión.
 */
function useTreeBatching(): boolean {
  if (treeBatching !== null) return treeBatching;
  if (/[?&](arboles=celdas|multidraw=0)\b/.test(globalThis.location?.search ?? "")) return false;
  if (multiDrawDetected === null) {
    multiDrawDetected = false;
    try {
      const gl = document.createElement("canvas").getContext("webgl2");
      multiDrawDetected = !!gl && typeof gl.getExtension === "function" && !!gl.getExtension("WEBGL_multi_draw");
      gl?.getExtension?.("WEBGL_lose_context")?.loseContext();
    } catch {
      multiDrawDetected = false;
    }
  }
  return multiDrawDetected;
}

const _frustum = new THREE.Frustum();
const _vp = new THREE.Matrix4();
const _sphere = new THREE.Sphere();
/**
 * Descarte por instancia de una InstancedMesh creada con `croppedInstances`: copia a la cabeza del buffer las matrices de las
 * instancias cuya esfera toca el frustum y ajusta `count`. Misma prueba que BatchedMesh (esfera de la geometría con la matriz
 * de la instancia), así que se dibujan los mismos árboles que con la extensión, en una llamada por modelo.
 * Devuelve cuántas quedan.
 */
export function cullInstances(mesh: THREE.InstancedMesh, camera: THREE.Camera): number {
  const data = mesh.userData.recortados as { all: Float32Array; centers: Float32Array; radii: Float32Array; vp: number[] } | undefined;
  if (!data) return mesh.count;
  _vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  if (_vp.elements.every((e, i) => e === data.vp[i])) return mesh.count; // la cámara no se ha movido: el buffer ya vale
  data.vp = _vp.elements.slice();
  _frustum.setFromProjectionMatrix(_vp);
  const out = mesh.instanceMatrix.array as Float32Array;
  let k = 0;
  const n = data.radii.length;
  for (let i = 0; i < n; i++) {
    _sphere.center.set(data.centers[i * 3]!, data.centers[i * 3 + 1]!, data.centers[i * 3 + 2]!);
    _sphere.radius = data.radii[i]!;
    if (!_frustum.intersectsSphere(_sphere)) continue;
    out.set(data.all.subarray(i * 16, i * 16 + 16), k * 16);
    k++;
  }
  mesh.count = k;
  mesh.instanceMatrix.clearUpdateRanges();
  if (k > 0) mesh.instanceMatrix.addUpdateRange(0, k * 16);
  mesh.instanceMatrix.needsUpdate = k > 0;
  return k;
}

/**
 * Una InstancedMesh por modelo sin celdas: cada fotograma solo se suben y dibujan las instancias que tocan el frustum.
 * Sin WEBGL_multi_draw cuesta 3 llamadas (una por modelo) y los mismos triángulos que la BatchedMesh; las celdas dibujaban
 * todos los árboles de una celda de 150–300 m en cuanto uno asomaba. No cambia ni un píxel: es el mismo descarte.
 */
function croppedInstances(geo: THREE.BufferGeometry, mat: THREE.Material, matrices: THREE.Matrix4[], name: string): THREE.InstancedMesh[] {
  if (!matrices.length) return [];
  if (!geo.boundingSphere) geo.computeBoundingSphere();
  const base = geo.boundingSphere!;
  const mesh = new THREE.InstancedMesh(geo, mat, matrices.length);
  const all = new Float32Array(matrices.length * 16);
  const centers = new Float32Array(matrices.length * 3);
  const radii = new Float32Array(matrices.length);
  const sphere = new THREE.Sphere();
  matrices.forEach((mx, i) => {
    mesh.setMatrixAt(i, mx);
    all.set(mx.elements, i * 16);
    sphere.copy(base).applyMatrix4(mx);
    centers.set([sphere.center.x, sphere.center.y, sphere.center.z], i * 3);
    radii[i] = sphere.radius;
  });
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.userData.recortados = { all, centers, radii, vp: [] as number[] };
  mesh.frustumCulled = false; // el descarte lo hace onBeforeRender, instancia a instancia
  mesh.onBeforeRender = (_r, _s, camera) => {
    cullInstances(mesh, camera);
  };
  mesh.name = name;
  return [mesh];
}

/** Los tres modelos en una sola BatchedMesh (una llamada) con descarte por instancia: sustituye a las celdas de 300/150 m. */
function batchedTrees(geos: THREE.BufferGeometry[], matrices: THREE.Matrix4[][], mat: THREE.Material): THREE.BatchedMesh {
  const total = matrices.reduce((n, l) => n + l.length, 0);
  const vertices = geos.reduce((n, g, i) => n + (matrices[i]!.length ? g.getAttribute("position").count : 0), 0);
  const mesh = new THREE.BatchedMesh(total, vertices, 0, mat);
  geos.forEach((geo, model) => {
    if (!matrices[model]!.length) return;
    const id = mesh.addGeometry(geo);
    for (const mx of matrices[model]!) mesh.setMatrixAt(mesh.addInstance(id), mx);
  });
  mesh.sortObjects = false; // opacos: el z-buffer basta y no se ordena nada por fotograma
  mesh.name = "arboles";
  return mesh;
}

/**
 * Árboles de orilla de la Laguna (C7, pulido-06): en las tomas a, b, d y f el 15 % derecho de la pantalla, a media altura, era agua lisa
 * (la calzada va elevada y el lago llena todo el lado derecho). Cada fila es [metro de pista, lateral desde el eje (− = derecha), modelo, escala]:
 * árboles Ánima en el agua, con el pie bajo la superficie, a 12–28 m del eje, lejos del centro del lago. Mismos modelos y misma BatchedMesh:
 * no suman llamadas de dibujo, y los que quedan fuera de cámara no se dibujan.
 */
export type OrillaArbol = readonly [d: number, lateral: number, model: number, s: number];
export const ORILLA_LAGUNA: readonly OrillaArbol[] = [
  // a-salida (cámara a −16 m) y f-derrape (a 14 m): lago a la derecha de la recta de salida.
  [5, -12.5, 1, 1.7],
  [26, -17, 0, 1.4],
  [44, -15, 1, 2],
  [62, -22, 0, 1.5],
  [78, -26, 2, 3],
  // b-recta-campanario (80 m, 7 m a la derecha, girada 18°): el lago a la derecha y, a la izquierda, la orilla lejana tras la calzada.
  // Pulido-07: el árbol de borde (escala 1,8) 1,5 m hacia dentro (−18,5 → −17) para que el tronco entre entero y no tape el farolillo del borde; y tres más en el 15 % derecho.
  [93, -17, 1, 1.8],
  [112, -24, 2, 2.2],
  [103, -21, 0, 1.6],
  [100, -25, 1, 2.2],
  [108, -31, 0, 1.9],
  [160, -27, 0, 2.4],
  [178, -31, 1, 3.2],
  // d-laguna (230 m, girada 25°).
  [244, -14, 1, 1.9],
  [255, -21, 1, 2.2],
  [268, -31, 0, 1.6],
  [250, -16, 2, 1.4],
  [259, -23, 2, 1.7],
  // c-curva-valla (330 m): árbol pequeño en el 15 % derecho (antes agua, un poste de valla y la colina).
  [370, -20, 0, 1.2],
];

/**
 * Montículo bajo un árbol del lago: elipse de 3 × 1,5 m de huella, 0,6 m sobre el agua, #3A3352 con la cima #4A3F6B y un anillo #1FA896 de 0,3 m en la
 * línea de agua. Origen en el pie del tronco (la superficie queda 0,5 m sobre él, como el nivel del agua del árbol). Lathe unitario escalado a 3 × 1,5 m de huella (semiejes 1,5 y 0,75).
 */
export function moundGeometry(): THREE.BufferGeometry {
  const RX = 1.5;
  const RZ = 0.75 / Math.cos(Math.PI / 6); // hexágono con un vértice en el eje x: el semieje z queda en 0,75 m
  const H = 0.6;
  const WATER = 0.5; // el agua queda 0,5 m sobre el origen del árbol
  const ring = 1 - 0.3 / RZ; // con RZ = 0,75: anillo de 0,3 m medido en el semieje corto
  const top = 0.35;
  const dome = (r: number) => WATER + H * Math.sqrt(Math.max(0, 1 - r * r));
  // Sin falda bajo el agua (el agua es opaca) y sin los cuadriláteros degenerados de los cambios de color: 6 lados × 5 triángulos = 30 (antes 144).
  const profile: [number, number][] = [[1, WATER - 0.05], [ring + 0.001, dome(ring)], [ring - 0.001, dome(ring)], [top + 0.001, dome(top)], [top - 0.001, dome(top)], [0, dome(0)]];
  const full = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 6, Math.PI / 2).toNonIndexed();
  const fp = full.getAttribute("position");
  const keep: number[] = [];
  const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
  for (let t = 0; t < fp.count; t += 3) {
    va.fromBufferAttribute(fp, t); vb.fromBufferAttribute(fp, t + 1); vc.fromBufferAttribute(fp, t + 2);
    if (vb.sub(va).cross(vc.sub(va)).lengthSq() > 1e-5) keep.push(t, t + 1, t + 2);
  }
  const lathe = new THREE.BufferGeometry();
  lathe.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(keep.flatMap((i) => [fp.getX(i), fp.getY(i), fp.getZ(i)])), 3));
  full.dispose();
  const pos = lathe.getAttribute("position");
  const col = new Float32Array(pos.count * 3);
  const colors = { ring: new THREE.Color(0x1fa896), body: new THREE.Color(0x3a3352), cap: new THREE.Color(0x4a3f6b) };
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getZ(i));
    const c = r >= ring - 0.0005 ? colors.ring : r > top ? colors.body : colors.cap;
    col.set([c.r, c.g, c.b], i * 3);
    pos.setXYZ(i, pos.getX(i) * RX, pos.getY(i), pos.getZ(i) * RZ);
  }
  lathe.setAttribute("color", new THREE.BufferAttribute(col, 3));
  lathe.computeVertexNormals();
  return lathe;
}

/** Grupo de árboles: una BatchedMesh con los tres modelos (o, sin multi-draw, una InstancedMesh recortada por modelo; antes, por modelo y celda). `height` da el suelo en cada punto. */
export function createTrees(track: Track, height: (x: number, z: number) => number, lagoonClear: (x: number, z: number) => boolean, target = 66, frameClear: (x: number, z: number) => boolean = lagoonClear, edgeStep = 0, waterLevel: ((x: number, z: number) => number | null) | null = null, avoid: ((x: number, z: number) => boolean) | null = null, orilla: readonly OrillaArbol[] = [], mounds = false): (THREE.InstancedMesh | THREE.BatchedMesh)[] {
  const geos = treeGeometries();
  // Montículos bajo los árboles que están en el agua (pulido-09): cuarto modelo de la misma BatchedMesh (0 llamadas nuevas) o InstancedMesh si no hay multi-draw.
  if (mounds) geos.push(moundGeometry());
  const inWater = new Set<TreeSlot>();
  const mat = toonMaterial({ vertexColors: true });
  const slots: TreeSlot[] = [];
  let seed = 4242;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const stride = track.length / (target * 0.62);
  let k = 0;
  for (let d = 6; d < track.length; d += stride) {
    // Un árbol cerca del borde (lados alternos) y, cada tres, otro al otro lado: así los dos laterales del encuadre tienen árboles.
    const sides = k % 3 === 2 ? [1, -1] : [k % 2 === 0 ? 1 : -1];
    // Con relleno de curvas (`edgeStep`), en las curvas ya ponen sus árboles grandes los de `edgeTreeSlots`.
    if (edgeStep > 0 && d > 200 && outerSide(pointAt(track, d).bank, headingKappa(track, d)) !== 0) {
      k++;
      continue;
    }
    for (const side of sides) {
      const jitter = (rnd() - 0.5) * stride * 0.5;
      const p = pointAt(track, (d + jitter + track.length) % track.length);
      const lat = side * (p.width / 2 + track.verge + 4 + rnd() * 16);
      const at = pointAt(track, (d + jitter + track.length) % track.length, lat);
      const c = closestPoint(track, at.x, at.z);
      if (Math.abs(c.lateral) < c.width / 2 + track.verge + 2.5) continue;
      if (!lagoonClear(at.x, at.z)) continue;
      slots.push({ x: at.x, y: height(at.x, at.z) - 0.15, z: at.z, model: Math.floor(rnd() * 3), s: 0.85 + rnd() * 0.55, rot: rnd() * Math.PI * 2 });
    }
    k++;
  }
  // Relleno de la salida: la parrilla está unos 9 m sobre el terreno, así que los árboles van pegados al arcén
  // (a 3–8 m del borde, grandes, con la copa por encima de la calzada) y a los dos lados, para que los laterales del primer encuadre no queden vacíos.
  for (let i = 0; i < 22; i++) {
    const d = 4 + i * 5.5;
    const side = i % 2 === 0 ? 1 : -1;
    const p = pointAt(track, d);
    const at = pointAt(track, d + (rnd() - 0.5) * 3, side * (p.width / 2 + track.verge + 3.2 + rnd() * 4.5));
    if (!lagoonClear(at.x, at.z)) continue;
    slots.push({ x: at.x, y: height(at.x, at.z) - 0.15, z: at.z, model: i % 3, s: 1.5 + rnd() * 0.5, rot: rnd() * Math.PI * 2 });
  }
  // Tres árboles grandes solo a la derecha de la recta de salida (lateral negativo): enmarcan el borde como en ejemplo1 sin tapar
  // el campanario ni los farolillos de la izquierda. Las copas asoman sobre la calzada elevada.
  for (const [d, extra, model] of [[22, 6, 0], [46, 9, 1], [74, 7, 2]] as const) {
    const p = pointAt(track, d);
    const at = pointAt(track, d, -(p.width / 2 + track.verge + extra));
    if (!lagoonClear(at.x, at.z)) continue;
    slots.push({ x: at.x, y: height(at.x, at.z) - 0.15, z: at.z, model, s: 3.2, rot: d });
  }
  // Y uno a la izquierda, bien abierto y más cerca de la cámara: su copa queda en la esquina superior izquierda, sobre los farolillos.
  {
    const p = pointAt(track, 30);
    const at = pointAt(track, 30, p.width / 2 + track.verge + 14);
    if (lagoonClear(at.x, at.z)) slots.push({ x: at.x, y: height(at.x, at.z) - 0.15, z: at.z, model: 1, s: 3.4, rot: 2 });
  }
  // Marco de la toma d (laguna de frente, ~110 m): árboles ánima grandes a los dos bordes del encuadre, a 118–170 m de meta.
  // Sin los de 124 m (derecha) y 146 m (derecha): con la cámara centrada caían delante del río, en mitad del encuadre.
  // Mismas mallas instanciadas: no suman llamadas de dibujo.
  for (const [d, side, extra, model, s] of [
    [118, 1, 6, 1, 1.7], [140, 1, 9, 2, 1.8], [162, 1, 8, 0, 2], [170, -1, 8, 2, 2],
  ] as const) {
    const p = pointAt(track, d);
    const at = pointAt(track, d, side * (p.width / 2 + track.verge + extra));
    if (!frameClear(at.x, at.z)) continue;
    slots.push({ x: at.x, y: height(at.x, at.z) - 0.15, z: at.z, model, s, rot: d * 0.7 });
  }
  // Los arbolillos de relleno son el modelo 3 en pequeño: comparten celda y llamada con los grandes.
  slots.push(...fillTreeSlots(track, height, lagoonClear, Math.round((80 * target) / 66)));
  slots.push(...lapTreeSlots(track, height, lagoonClear, edgeStep > 0));
  // `avoid`: puntos donde no se plantan los árboles nuevos (la línea de visión de la parrilla al campanario).
  if (edgeStep > 0) slots.push(...edgeTreeSlots(track, height, (x, z) => lagoonClear(x, z) && !avoid?.(x, z), edgeStep));
  if (edgeStep > 0 && waterLevel) {
    const wading = wadingTreeSlots(track, (x, z) => (avoid?.(x, z) ? null : waterLevel(x, z)));
    for (const w of wading) inWater.add(w);
    slots.push(...wading);
  }
  for (const [d, lateral, model, s] of orilla) {
    const at = pointAt(track, d, lateral);
    const water = waterLevel?.(at.x, at.z);
    const slot = { x: at.x, y: water != null ? water - 0.5 : height(at.x, at.z) - 0.15, z: at.z, model, s, rot: d * 0.7 };
    if (water != null) inWater.add(slot);
    slots.push(slot);
  }
  if (mounds) for (const t of inWater) slots.push({ x: t.x, y: t.y, z: t.z, model: MOUND_MODEL, s: 1, rot: t.rot });
  const m = new THREE.Matrix4();
  const up = new THREE.Vector3(0, 1, 0);
  // Copas (x, z, radio) para oscurecer el agua bajo los árboles: sin montículos y sin modelos de relleno sin copa conocida.
  const sombras: [number, number, number][] = slots.filter((s) => s.model < TREE_R.length).map((s) => [s.x, s.z, TREE_R[s.model]! * s.s]);
  const byModel = geos.map((_, model) =>
    slots.filter((s) => s.model === model).map((s) => m.clone().compose(new THREE.Vector3(s.x, s.y, s.z), new THREE.Quaternion().setFromAxisAngle(up, s.rot), new THREE.Vector3(s.s, s.s, s.s))),
  );
  const meshes = useTreeBatching()
    ? [batchedTrees(geos, byModel, mat)]
    : treeFallbackMode() === "recortados"
      ? geos.flatMap((geo, model) => croppedInstances(geo, mat, byModel[model]!, `arboles-${model + 1}`))
      : geos.flatMap((geo, model) => instancedByCell(geo, mat, byModel[model]!, `arboles-${model + 1}`, TREE_CELLS[model] ?? CELL));
  if (meshes[0]) meshes[0].userData.sombras = sombras;
  return meshes;
}

/**
 * Arbolillos de relleno a los dos lados de la pista, a 6–15 m del eje, sobre las lomas bajas del terreno: los laterales de las curvas y de la recta
 * de salida no quedan vacíos. El modelo retorcido pequeño, repartido en sectores de pista con su propia
 * esfera de límites: lo que queda fuera de cámara no se dibuja (el presupuesto de triángulos no sube más que con lo visible).
 */
function fillTreeSlots(track: Track, height: (x: number, z: number) => number, lagoonClear: (x: number, z: number) => boolean, count = 80): TreeSlot[] {
  const slots: TreeSlot[] = [];
  let seed = 7771;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  // Una parte va agrupada en la recta de salida (los dos laterales de a y b); el resto, repartida por la pista.
  const starts: number[] = [];
  for (let i = 0; i < 6; i++) starts.push(14 + i * 17 + rnd() * 4);
  const stride = track.length / (count - starts.length);
  for (let i = 0; i < count; i++) {
    const near = i < starts.length;
    const d = near ? (starts[i]! + track.length) % track.length : ((i - starts.length) * stride + rnd() * stride * 0.7) % track.length;
    const side = i % 2 === 0 ? 1 : -1;
    const p = pointAt(track, d);
    // 6–15 m del eje de la pista contando el arcén: en las lomas que se levantan junto a la calzada.
    const lat = side * (p.width / 2 + track.verge + (near ? 2.2 + rnd() * 3.5 : 4 + rnd() * 7));
    const at = pointAt(track, d, lat);
    const c = closestPoint(track, at.x, at.z);
    // Más cerca de otro tramo de pista que de este (cruces a distinto nivel): no se planta.
    if (Math.abs(c.lateral) < c.width / 2 + track.verge + 1.5) continue;
    if (!lagoonClear(at.x, at.z)) continue;
    slots.push({ x: at.x, y: height(at.x, at.z) - 0.15, z: at.z, model: 2, s: 0.85 + rnd() * 0.4, rot: rnd() * Math.PI * 2 });
  }
  return slots;
}

/** Distancia de (x, z) al segmento a–b en planta. */
export function distanceToSegment(x: number, z: number, a: { x: number; z: number }, b: { x: number; z: number }) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const t = THREE.MathUtils.clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return Math.hypot(x - (a.x + t * dx), z - (a.z + t * dz));
}

/** Alto y radio de copa de los tres modelos de `treeGeometries` a escala 1 (medidos con la caja de límites). */
const TREE_H = [11, 8.3, 5.1];
const TREE_R = [4.3, 3.1, 3];
/** Primer y último metro de la vuelta con árboles de relleno: la salida (tomas a, b, d) y la meta ya tienen los suyos. */
const LAP_TREES_FROM = 180;
const LAP_TREES_STEP = 21;

/**
 * Árboles de relleno de toda la vuelta, un par cada 21 m. En una partida real la cámara va centrada y la calzada, elevada, queda sobre un
 * terreno que cae 0,42 m por cada metro: los árboles de siempre (1–2 m de escala) asomaban por debajo del borde y los laterales eran
 * morado liso. Aquí la escala se ajusta a la caída entre el asfalto y el suelo para que la copa llegue al nivel de la calzada, y el árbol
 * se aparta del borde lo que mide su copa. Mismos modelos y misma BatchedMesh: no suman llamadas, y solo se dibuja lo que cae en cámara.
 */
function lapTreeSlots(track: Track, height: (x: number, z: number) => number, lagoonClear: (x: number, z: number) => boolean, skipCurves = false): TreeSlot[] {
  const slots: TreeSlot[] = [];
  let seed = 31337;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  let k = 0;
  for (let d = LAP_TREES_FROM; d < track.length - 70; d += LAP_TREES_STEP) {
    for (const side of [1, -1]) {
      const dd = d + (rnd() - 0.5) * LAP_TREES_STEP * 0.6;
      const p = pointAt(track, dd);
      // En las curvas ya ponen sus árboles grandes los de `edgeTreeSlots` (los de la altura del asfalto quedaban tapados por el peralte).
      if (skipCurves && outerSide(p.bank, headingKappa(track, dd)) !== 0) continue;
      const model = (k++ + Math.floor(rnd() * 2)) % 3;
      const extra = 2.5 + rnd() * 7;
      // Primera pasada con la escala base para saber el suelo; la copa se acerca al nivel de la calzada, sin pasar de 3,2.
      const probe = pointAt(track, dd, side * (p.width / 2 + track.verge + extra + TREE_R[model]! * 1.6));
      const drop = Math.max(0, p.y - height(probe.x, probe.z));
      const s = THREE.MathUtils.clamp((drop + 3.5 + rnd() * 4) / TREE_H[model]!, 0.9, 3.2);
      const at = pointAt(track, dd, side * (p.width / 2 + track.verge + extra + TREE_R[model]! * s * 0.65));
      const c = closestPoint(track, at.x, at.z);
      if (Math.abs(c.lateral) < c.width / 2 + track.verge + 2.5) continue;
      if (!lagoonClear(at.x, at.z)) continue;
      slots.push({ x: at.x, y: height(at.x, at.z) - 0.15, z: at.z, model, s, rot: rnd() * Math.PI * 2 });
    }
  }
  return slots;
}

/**
 * Árboles grandes en el borde de las curvas peraltadas (la horquilla, la curva de las vallas, las eses de la Cresta): ahí la calzada ocupa el
 * lateral entero y los árboles de relleno, de la altura del asfalto, quedaban tapados por el peralte. Aquí la copa sube 9–16 m sobre el asfalto
 * y el árbol se planta a 10–28 m del borde, a los dos lados, como los árboles retorcidos que enmarcan el borde en ejemplo1. Mismos modelos y
 * misma BatchedMesh: 0 llamadas nuevas; lo que queda fuera de cámara no se dibuja. El tronco de los grandes alterna con matorral (modelo 3 en pequeño).
 */

function edgeTreeSlots(track: Track, height: (x: number, z: number) => number, lagoonClear: (x: number, z: number) => boolean, step: number): TreeSlot[] {
  const slots: TreeSlot[] = [];
  let seed = 90210;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  let k = 0;
  // La salida y la llegada (la parrilla de 8 karts y la recta con todo a la vista) ya van justas de triángulos: ahí el paso es 2,2 veces mayor.
  for (let d = 0; d < track.length; d += d < 190 || d > track.length - 130 ? step * 2.2 : step) {
    const p = pointAt(track, d);
    if (outerSide(p.bank, headingKappa(track, d)) === 0) continue;
    for (const side of [1, -1]) {
      const dd = d + (rnd() - 0.5) * step * 0.8;
      const q = pointAt(track, dd);
      // Tres tipos en rotación: un árbol alto pegado a la valla (la copa sube sobre la calzada y enmarca el borde del encuadre, como los de ejemplo1),
      // otro grande más atrás (silueta contra las colinas) y matorral junto al borde.
      const kind = k++ % 3;
      const bush = kind === 2;
      const model = bush ? 2 : (k + Math.floor(rnd() * 2)) % 2;
      const extra = bush ? 3 + rnd() * 5 : kind === 0 ? 2.5 + rnd() * 4 : 14 + rnd() * 16;
      const probe = pointAt(track, dd, side * (q.width / 2 + track.verge + extra));
      const drop = Math.max(0, q.y - height(probe.x, probe.z));
      const rise = kind === 0 ? 13 + rnd() * 8 : 9 + rnd() * 9;
      const s = bush ? 1.1 + rnd() * 0.6 : THREE.MathUtils.clamp((drop + rise) / TREE_H[model]!, 1.5, 4);
      const crown = kind === 0 ? 0.3 : 0.5;
      const at = pointAt(track, dd, side * (q.width / 2 + track.verge + extra + TREE_R[model]! * s * crown));
      const c = closestPoint(track, at.x, at.z);
      // Más cerca de otro tramo (la otra pierna de la horquilla) que de este: no se planta.
      if (Math.abs(c.lateral) < c.width / 2 + track.verge + TREE_R[model]! * s * (kind === 0 ? 0.3 : 0.6) + 1) continue;
      if (!lagoonClear(at.x, at.z)) continue;
      slots.push({ x: at.x, y: height(at.x, at.z) - 0.15, z: at.z, model, s, rot: rnd() * Math.PI * 2 });
    }
  }
  return slots;
}

/**
 * Árboles en el agua: donde la calzada baja a la orilla y el lateral entero es lago (el de salida, el cauce interior), los árboles
 * de tierra no caben y el lateral quedaba en un turquesa liso. Aquí algunos crecen dentro del agua (el fondo de la cuenca cae en picado junto a la calzada), con el pie bajo el
 * nivel (la superficie del agua tapa la base). Nunca bajo el vuelo de una rampa. `waterLevel` da el nivel del agua en un punto o null si no hay agua. Mismos modelos y BatchedMesh.
 */
const WADING_STEP = 11;

function wadingTreeSlots(track: Track, waterLevel: (x: number, z: number) => number | null): TreeSlot[] {
  const slots: TreeSlot[] = [];
  let seed = 5150;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  let k = 0;
  const flights = track.zones.filter((z) => z.type === "ramp").map((z) => [z.from - 15, (z.to < z.from ? z.to + track.length : z.to) + 80] as const);
  const underFlight = (d: number) => flights.some(([a, b]) => (d >= a && d <= b) || (d + track.length >= a && d + track.length <= b));
  for (let d = 0; d < track.length; d += WADING_STEP) {
    if (underFlight(d)) continue;
    // Solo en las curvas (donde se pide relleno): en las rectas el lago de salida se queda limpio y el presupuesto de triángulos, intacto.
    if (outerSide(pointAt(track, d).bank, headingKappa(track, d)) === 0) continue;
    for (const side of [1, -1]) {
      const dd = d + (rnd() - 0.5) * WADING_STEP * 0.8;
      const q = pointAt(track, dd);
      const bush = k++ % 3 === 2;
      const model = bush ? 2 : k % 2;
      const extra = bush ? 4 + rnd() * 6 : 7 + rnd() * 25;
      const at = pointAt(track, dd, side * (q.width / 2 + track.verge + extra));
      const level = waterLevel(at.x, at.z);
      if (level == null) continue;
      const s = bush ? 1.1 + rnd() * 0.5 : 1.3 + rnd() * 0.9;
      const c = closestPoint(track, at.x, at.z);
      if (Math.abs(c.lateral) < c.width / 2 + track.verge + 4) continue;
      slots.push({ x: at.x, y: level - 0.5, z: at.z, model, s, rot: rnd() * Math.PI * 2 });
    }
  }
  return slots;
}

function rockGeometry(): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, 0);
  const pos = geo.getAttribute("position");
  const top = new THREE.Color(PALETTE.niebla);
  const side = new THREE.Color(SOMBRA);
  const col = new Float32Array(pos.count * 3);
  const jit = (x: number, y: number, z: number, k: number) => {
    const h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + k * 11.13) * 43758.5453;
    return h - Math.floor(h) - 0.5;
  };
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const k = 1 + jit(x, y, z, 1) * 0.55;
    pos.setXYZ(i, x * k, y * k * 0.62, z * k);
    const c = side.clone().lerp(top, THREE.MathUtils.clamp(0.5 + y * 0.9, 0, 1));
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Rocas pequeñas (0,3–1,3 m) en las laderas junto a la pista: una sola malla instanciada, en grupos de 1 a 3.
 * Rompen las zonas planas del terreno a los lados del encuadre sin acercarse al arcén.
 */
export function createRocks(track: Track, height: (x: number, z: number) => number, lagoonClear: (x: number, z: number) => boolean, groups = 110): THREE.InstancedMesh[] {
  const slots: { x: number; y: number; z: number; s: number; sy: number; rot: number }[] = [];
  let seed = 9173;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const stride = track.length / groups;
  for (let g = 0; g < groups; g++) {
    const d = (g * stride + rnd() * stride * 0.8) % track.length;
    const side = g % 2 === 0 ? 1 : -1;
    const p = pointAt(track, d);
    const lat = side * (p.width / 2 + track.verge + 1.8 + rnd() * 9);
    const n = 1 + Math.floor(rnd() * 3);
    for (let k = 0; k < n; k++) {
      const at = pointAt(track, d + (rnd() - 0.5) * 4, lat + (rnd() - 0.5) * 2.4);
      const c = closestPoint(track, at.x, at.z);
      if (Math.abs(c.lateral) < c.width / 2 + track.verge + 1.2) continue;
      if (!lagoonClear(at.x, at.z)) continue;
      const s = 0.3 + rnd() * rnd() * 1.1;
      slots.push({ x: at.x, y: height(at.x, at.z) - s * 0.1, z: at.z, s, sy: 0.7 + rnd() * 0.7, rot: rnd() * Math.PI * 2 });
    }
  }
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  return instancedByCell(
    rockGeometry(),
    toonMaterial({ vertexColors: true }),
    slots.map((r) => m.clone().compose(new THREE.Vector3(r.x, r.y, r.z), q.setFromAxisAngle(up, r.rot), new THREE.Vector3(r.s, r.s * r.sy, r.s))),
    "rocas",
    ROCK_CELL,
  );
}

const FLY_VERT = /* glsl */ `
attribute float aPhase;
uniform float uTime;
varying float vTw;
void main() {
  vec3 p = position;
  p.y += sin(uTime * 0.9 + aPhase * 6.283) * 0.8;
  p.x += sin(uTime * 0.5 + aPhase * 17.0) * 1.2;
  p.z += cos(uTime * 0.45 + aPhase * 11.0) * 1.2;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  vTw = 0.55 + 0.45 * sin(uTime * 2.2 + aPhase * 40.0);
  gl_PointSize = clamp(620.0 / max(-mv.z, 1.0), 3.0, 26.0);
  gl_Position = projectionMatrix * mv;
}
`;

const FLY_FRAG = /* glsl */ `
varying float vTw;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float k = clamp(1.0 - d, 0.0, 1.0);
  gl_FragColor = vec4(mix(vec3(0.247, 0.949, 0.784), vec3(0.95, 1.0, 0.9), k * k), (k * k * 0.9 + pow(k, 3.0)) * vTw);
}
`;

/**
 * Luciérnagas Espectro (#3FF2C8) sobre la laguna y el cauce: unos 200 puntos aditivos en una sola llamada, sin triángulos.
 * Suben y bajan ±0,8 m y parpadean; dan vida al agua lejana sin tocar el terreno.
 */
export function createFireflies(over: { x: number; z: number; y: number; rx: number; rz: number }, rivers: { x: number; z: number; half: number; lift: number }[][], count = 200): THREE.Points {
  let seed = 7771;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const pos = new Float32Array(count * 3);
  const phase = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    if (i % 2 === 0) {
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd()) * 0.8;
      pos.set([over.x + Math.cos(a) * over.rx * r, over.y + 1.5 + rnd() * 3.5, over.z + Math.sin(a) * over.rz * r], i * 3);
    } else {
      const river = rivers[i % rivers.length]!;
      const q = river[Math.floor(rnd() * river.length)]!;
      pos.set([q.x + (rnd() - 0.5) * q.half * 1.4, over.y + q.lift + 1.5 + rnd() * 4, q.z + (rnd() - 0.5) * q.half * 1.4], i * 3);
    }
    phase[i] = rnd();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: FLY_VERT,
    fragmentShader: FLY_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.renderOrder = 4;
  pts.name = "luciernagas";
  pts.onBeforeRender = () => {
    mat.uniforms.uTime!.value = segundosEscena();
  };
  return pts;
}

const HALO_VERT = /* glsl */ `
attribute vec3 aOffset;
attribute float aScale;
uniform float uTime;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec3 c = aOffset;
  c.y += sin(uTime * 1.7 + c.x * 0.37 + c.z * 0.21) * 0.15;
  vec4 mv = viewMatrix * vec4(c, 1.0);
  mv.xy += position.xy * (aScale * 2.4);
  gl_Position = projectionMatrix * mv;
}
`;

const HALO_FRAG = /* glsl */ `
varying vec2 vUv;
void main() {
  float d = length(vUv - 0.5) * 2.0;
  float k = clamp(1.0 - d, 0.0, 1.0);
  float a = (k * k * k * 0.5 + pow(k, 1.4) * 0.14);
  gl_FragColor = vec4(1.0, 0.416, 0.122, a);
}
`;

/** Farolillo de papel: cuerpo Llama con aro Brasa y tapas de Sombra (el Hueso duro arriba y abajo parecía un plato). */
function lanternGeometry() {
  const p: Parts = [];
  p.push(piece(new THREE.SphereGeometry(0.34, 6, 4), M(0, 0, 0, 0, 0, 0, 1, 1.2, 1), LLAMA));
  p.push(piece(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 5), M(0, 0.44, 0), SOMBRA));
  p.push(piece(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 5), M(0, -0.44, 0), SOMBRA));
  p.push(piece(new THREE.TorusGeometry(0.31, 0.04, 3, 6), M(0, 0.0, 0, Math.PI / 2), BRASA));
  // Borla colgando bajo el farolillo (ejemplo1): hilo de Sombra y flecos de Brasa.
  p.push(piece(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 4), M(0, -0.56, 0), SOMBRA));
  p.push(piece(new THREE.ConeGeometry(0.09, 0.3, 5), M(0, -0.78, 0, Math.PI), BRASA));
  return merge(p);
}

function lanternMaterial() {
  // Sin niebla: son luz propia (emisivo Llama/Brasa) y de lejos la niebla los viraba a gris apagado.
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    shader.vertexShader =
      "uniform float uTime;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
#ifdef USE_INSTANCING
         float sw = sin(uTime * 1.7 + instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.21);
         transformed.y += sw * 0.15;
         transformed.x += sw * position.y * 0.07;
#endif`,
      );
    mat.userData.shader = shader;
  };
  return mat;
}

/** Escala de un farolillo normal (m) y de su halo (7,4 m = 3,2 × escala; los grandes llevan 2,4 × escala para no teñir la laguna). */
const LANTERN_SCALE = 2.3;

/** Grandes y altos de la recta de salida (toma a): [distancia en la pista, lateral a la izquierda, altura sobre la calzada, escala]. */
export const SKY_START: [number, number, number, number][] = [
  [27, 17, 11, 4.5],
  [60, 12, 10, 7.2],
  [44, -12, 15, 6],
  [85, 25, 26, 9.6],
  [95, -22, 20, 9.6],
];

/** Grandes y altos sobre la laguna, vistos desde la Ese del Sepulturero (tomas b y d): [dx, dz, altura sobre el agua, escala] respecto al centro del óvalo. */
const SKY_LAKE: [number, number, number, number][] = [
  [-29.5, 108.2, 42, 7],
  [-22.6, 132.8, 57.2, 9.5],
  [-43.7, 128.4, 41.4, 7.5],
  [-46.3, 99.3, 31.4, 5.2],
  [-42.3, 161.7, 45, 10.5],
];

/**
 * Grandes y altos repartidos por toda la vuelta (siguen la línea central): uno cada `LAP.stride` m, alternando lados,
 * 15–36 m por encima del suelo y a 8–22 m del eje, y otra familia en la tangente (80–230 m por delante: en las curvas la línea central se sale del encuadre), para que haya varios en el tercio medio-superior con la cámara en cualquier punto.
 * Salen de la misma malla instanciada y del mismo halo que los demás: +0 llamadas.
 */
export const LAP = {
  stride: 30,
  /** Distancia lateral al eje (m) y altura sobre la calzada (m). */
  latMin: 8,
  latMax: 22,
  hMin: 15,
  hMax: 36,
  /** Los de la tangente: uno cada `tanStride` m, a `tanMin`–`tanMax` m por delante del punto y hasta `tanAcross` m a cada lado. */
  tanStride: 20,
  tanMin: 80,
  tanMax: 230,
  tanAcross: 25,
  /** Escala (m) de los de la línea central y de los de la tangente (crece con la distancia para que se lean). */
  nearScale: [3, 5] as [number, number],
  farScale: [3.6, 6.5] as [number, number],
  /** Tramos [desde, hasta) en metros donde no se ponen (ya los cubre SKY_START). */
  skip: [[1390, 1492], [0, 60]] as [number, number][],
};

/**
 * Ajustes a mano de farolillos de la vuelta de la Laguna (índice en `lapLanterns` → desplazamiento en mundo, m). Pulido-07: el 142 (tangente, a 46 m en la toma b, escala 4,6)
 * (Pulido-09: de 1,98 a 4,45 m, medidos: con +1,2 m (3,16) seguía rozando el botón de ajustes; con 4,45 queda en x ≈ 0,80, a la izquierda del botón y sin tocar la copa del árbol de borde.)
 * quedaba arriba a la derecha, cortado por la copa del árbol de borde y encima del botón de ajustes; 2 m hacia la izquierda de la pantalla de b (el encargo; a esa distancia son ~6 % del ancho: x 0,96 → ~0,90). Para llevarlo a x ≈ 0,80, como pedía Dalí, hacen falta ~4,5 m ([4.45, 0.7]).
 */
export const LAP_MOVER_LAGUNA: Readonly<Record<number, readonly [number, number, number?]>> = { 142: [3.16, 0.5, 1.9] };

/** Pulido-09: `pista/<i>` → metros más cerca del eje de la pista (lateral), para el farolillo del borde derecho de la toma b, que quedaba cortado por el tronco y el borde del cuadro. */
export const PISTA_MOVER_LAGUNA: Readonly<Record<number, number>> = { 5: 2.6 };

/** Cuántos farolillos se dibujan como máximo en un fotograma: los más cercanos dentro del frustum (el resto no se ve). */
const LANTERN_DRAW_MAX = 48;

/** Farolillos grandes de la vuelta: posición y escala. Se separan de `createLanterns` para poder barrer la cobertura sin WebGL. */
export function lapLanterns(track: Track, height: (x: number, z: number) => number, cfg = LAP, mover: Readonly<Record<number, readonly [number, number, number?]>> = {}): { x: number; y: number; z: number; scale: number }[] {
  const out: { x: number; y: number; z: number; scale: number }[] = [];
  const put = (x: number, z: number, groundY: number, k: number, scale: number) => {
    const h = cfg.hMin + (((k * 13) % 7) / 6) * (cfg.hMax - cfg.hMin);
    out.push({ x, y: Math.max(groundY, height(x, z)) + h, z, scale });
  };
  const skipped = (d: number) => cfg.skip.some(([a, b]) => d >= a && d < b);
  // Siguiendo la línea central, alternando lados.
  for (let k = 0; k * cfg.stride < track.length; k++) {
    const d = (k + 0.5) * cfg.stride;
    if (skipped(d)) continue;
    const at = pointAt(track, d, (k % 2 === 0 ? 1 : -1) * (cfg.latMin + ((k * 7) % 5) * ((cfg.latMax - cfg.latMin) / 4)));
    put(at.x, at.z, at.y, k, cfg.nearScale[0] + (((k * 13) % 7) / 6) * (cfg.nearScale[1] - cfg.nearScale[0]));
  }
  // En la tangente: en las curvas la línea central se sale del encuadre; estos quedan delante de la cámara recta, sobre lo que haya al otro lado.
  for (let k = 0; k * cfg.tanStride < track.length; k++) {
    const d = (k + 0.25) * cfg.tanStride;
    if (skipped(d)) continue;
    const at = pointAt(track, d);
    const ahead = cfg.tanMin + ((k * 5) % 4) * ((cfg.tanMax - cfg.tanMin) / 3);
    const across = (k % 2 === 0 ? 1 : -1) * (((k * 3) % 5) / 4) * cfg.tanAcross;
    const fx = Math.sin(at.heading), fz = Math.cos(at.heading);
    put(at.x + fx * ahead + fz * across, at.z + fz * ahead - fx * across, at.y, k + 3, cfg.farScale[0] + ((ahead - cfg.tanMin) / (cfg.tanMax - cfg.tanMin)) * (cfg.farScale[1] - cfg.farScale[0]));
  }
  for (const [i, [dx, dz, dy = 0]] of Object.entries(mover)) {
    out[Number(i)]!.x += dx;
    out[Number(i)]!.y += dy;
    out[Number(i)]!.z += dz;
  }
  return out;
}

export interface Lanterns {
  bodies: THREE.InstancedMesh;
  halos: THREE.Mesh;
  poles: THREE.Mesh | null;
  count: number;
}

/**
 * Farolillos: 15–30, flotando junto a la pista (oscilan ±0,15 m y ±4°), algunos colgados de postes de Sombra en las curvas.
 * Cada farolillo lleva un halo aditivo (sprite instanciado, un solo dibujo). Sin luces reales.
 */
export type FarolilloSpot = { x: number; y: number; z: number; pole: boolean; heading: number; scale: number; src: string };

/** Posiciones de todos los farolillos (cuerpos y colgados de poste), con la familia de la que salen (`src`) para poder localizar uno desde las sondas. */
export function lanternSpots(track: Track, height: (x: number, z: number) => number, over: { x: number; z: number; y: number; rx: number; rz: number } | null, count = 30, lapMover: Readonly<Record<number, readonly [number, number, number?]>> = {}, pistaMover: Readonly<Record<number, number>> = {}): FarolilloSpot[] {
  const spots: FarolilloSpot[] = [];
  // 8 farolillos en los primeros 120 m (se ven desde la salida) y el resto repartido por la vuelta.
  const near = 8;
  // Farolillos grandes y altos, en el tercio medio-superior del encuadre: 5 sobre la laguna, vistos desde la Ese del
  // Sepulturero (tomas b y d), y 5 entre los árboles de la recta de salida (toma a). Cuentan dentro del total.
  const lake = over ? SKY_LAKE.length : 0;
  const sky = SKY_START.length;
  const onTrack = count - lake - sky;
  const stride = (track.length - 160) / (onTrack - near);
  for (let i = 0; i < onTrack; i++) {
    const d = i < near ? 12 + i * 15 : 160 + (i - near) * stride + stride * 0.3;
    const p = pointAt(track, d);
    const curve = outerSide(p.bank, headingKappa(track, d));
    // En las curvas, colgados de un poste en el interior; en recta, flotando a uno u otro lado.
    const side = curve !== 0 ? -curve : i % 2 === 0 ? 1 : -1;
    const lat = side * (p.width / 2 + track.verge + (curve !== 0 ? 1.2 : i < near ? 2.4 + (i % 2) * 1.2 : 3.5 + (i % 3) * 2.5));
    const at = pointAt(track, d, lat - Math.sign(lat) * (pistaMover[i] ?? 0));
    const ground = Math.max(height(at.x, at.z), at.y - 1.5);
    const pole = curve !== 0;
    spots.push({ x: at.x, y: pole ? at.y + 3.6 : Math.max(ground + 2.6, at.y + 3.4) + (i % 3) * 0.6, z: at.z, pole, heading: p.heading, scale: LANTERN_SCALE, src: `pista/${i}` });
  }
  for (const [d, lat, h, scale] of SKY_START) {
    const at = pointAt(track, d, lat);
    spots.push({ x: at.x, y: at.y + h, z: at.z, pole: false, heading: at.heading, scale, src: `SKY_START/${d}/${lat}` });
  }
  if (over) {
    for (const [dx, dz, h, scale] of SKY_LAKE) spots.push({ x: over.x + dx, y: over.y + h, z: over.z + dz, pole: false, heading: 0, scale, src: `SKY_LAKE/${dx}/${dz}` });
  }
  lapLanterns(track, height, LAP, lapMover).forEach((l, k) => spots.push({ ...l, pole: false, heading: 0, src: `LAP/${k}` }));
  return spots;
}

export function createLanterns(track: Track, height: (x: number, z: number) => number, over: { x: number; z: number; y: number; rx: number; rz: number } | null, count = 30, lapMover: Readonly<Record<number, readonly [number, number, number?]>> = {}, pistaMover: Readonly<Record<number, number>> = {}): Lanterns {
  const spots = lanternSpots(track, height, over, count, lapMover, pistaMover);
  const total = spots.length;
  const shown = Math.min(total, LANTERN_DRAW_MAX);
  const allMat = new Float32Array(total * 16);
  const allOff = new Float32Array(total * 4); // x, y, z, escala
  const m = new THREE.Matrix4();
  spots.forEach((s, i) => {
    m.compose(new THREE.Vector3(s.x, s.y, s.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.sin(i * 1.3) * 0.06), new THREE.Vector3(s.scale, s.scale, s.scale));
    m.toArray(allMat, i * 16);
    allOff.set([s.x, s.y, s.z, s.scale], i * 4);
  });
  const bodies = new THREE.InstancedMesh(lanternGeometry(), lanternMaterial(), shown);
  const offsets = new Float32Array(shown * 3);
  const scales = new Float32Array(shown);
  bodies.count = shown;
  bodies.frustumCulled = false;
  bodies.name = "farolillos";
  bodies.userData.spots = spots; // para las sondas (scripts/sonda-lado-lago.ts)
  // Cada fotograma se copian al buffer solo los más cercanos dentro del frustum (el InstancedMesh no descarta instancias
  // sueltas: sin esto, cada farolillo de la vuelta sumaría ~140 triángulos a todas las tomas).
  const order = new Uint16Array(total);
  const dist = new Float32Array(total);
  const frustum = new THREE.Frustum();
  const viewProj = new THREE.Matrix4();
  const sphere = new THREE.Sphere();
  const selectNearest = (camera: THREE.Camera) => {
    frustum.setFromProjectionMatrix(viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const ex = camera.matrixWorld.elements[12]!, ey = camera.matrixWorld.elements[13]!, ez = camera.matrixWorld.elements[14]!;
    let n = 0;
    for (let i = 0; i < total; i++) {
      // El halo es el que más sobresale: radio 1,2 × escala × 2,4 / 2.
      sphere.center.set(allOff[i * 4]!, allOff[i * 4 + 1]!, allOff[i * 4 + 2]!);
      sphere.radius = allOff[i * 4 + 3]! * 1.3;
      if (!frustum.intersectsSphere(sphere)) continue;
      dist[i] = Math.hypot(sphere.center.x - ex, sphere.center.y - ey, sphere.center.z - ez);
      order[n++] = i;
    }
    const sel = order.subarray(0, n).sort((a, b) => dist[a]! - dist[b]!);
    const count = Math.min(n, shown);
    const mat = bodies.instanceMatrix.array as Float32Array;
    for (let j = 0; j < count; j++) {
      const i = sel[j]!;
      mat.set(allMat.subarray(i * 16, i * 16 + 16), j * 16);
      offsets[j * 3] = allOff[i * 4]!;
      offsets[j * 3 + 1] = allOff[i * 4 + 1]!;
      offsets[j * 3 + 2] = allOff[i * 4 + 2]!;
      scales[j] = allOff[i * 4 + 3]!;
    }
    bodies.count = count;
    halo.instanceCount = count;
    bodies.instanceMatrix.needsUpdate = true;
    haloOffset.needsUpdate = true;
    haloScale.needsUpdate = true;
  };
  bodies.onBeforeRender = (_r, _s, camera) => {
    const shader = bodies.material.userData.shader as { uniforms: { uTime: { value: number } } } | undefined;
    if (shader) shader.uniforms.uTime.value = segundosEscena();
    selectNearest(camera);
  };

  const quad = new THREE.PlaneGeometry(1, 1);
  const halo = new THREE.InstancedBufferGeometry();
  halo.index = quad.index;
  halo.setAttribute("position", quad.getAttribute("position"));
  halo.setAttribute("uv", quad.getAttribute("uv"));
  const haloOffset = new THREE.InstancedBufferAttribute(offsets, 3);
  const haloScale = new THREE.InstancedBufferAttribute(scales, 1);
  halo.setAttribute("aOffset", haloOffset);
  halo.setAttribute("aScale", haloScale);
  halo.instanceCount = shown;
  const haloMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: HALO_VERT,
    fragmentShader: HALO_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const halos = new THREE.Mesh(halo, haloMat);
  halos.frustumCulled = false;
  halos.renderOrder = 3;
  halos.name = "halos-farolillos";
  halos.onBeforeRender = () => {
    haloMat.uniforms.uTime!.value = segundosEscena();
  };

  // Postes de Sombra con brazo para los que cuelgan en las curvas.
  const polesParts: Parts = [];
  for (const s of spots) {
    if (!s.pole) continue;
    const groundY = s.y - 3.6;
    polesParts.push(piece(new THREE.CylinderGeometry(0.1, 0.14, 4.4, 5), M(s.x, groundY + 2.2 - 0.05, s.z), SOMBRA));
    polesParts.push(piece(new THREE.SphereGeometry(0.2, 5, 3), M(s.x, groundY + 4.4, s.z), SOMBRA));
  }
  const poles = polesParts.length ? new THREE.Mesh(merge(polesParts), toonMaterial({ vertexColors: true })) : null;
  if (poles) {
    poles.frustumCulled = false;
    poles.name = "postes-farolillo";
  }
  return { bodies, halos, poles, count: total };
}

import { segundosEscena } from "./relojFoto";
import * as THREE from "three";
import { closestPoint, pointAt, RAMP, surfaceNormal, surfaceY, type Track, type TrackDef } from "@derrape/shared";
import { createAnimasMoon, createClouds, createHaze, createHills } from "./sky";
import { PALETTE, animasTerrainMaterial, sharedBoneToon, toonMaterial } from "./materials";
import { createFences, createFireflies, distanceToSegment, createLanterns, createRocks, createTrees, LAP_MOVER_LAGUNA, ORILLA_LAGUNA, PISTA_MOVER_LAGUNA } from "./animasProps";
import { DESVAN_GROUND_Y, desvanScenery } from "./desvanProps";
import { desvanLuz } from "./desvanLuz";
import { groundBoostMesh } from "./groundBoost";
import { furnitureMesh } from "./furniture";
import { paintedAsphaltMesh } from "./paintedAsphalt";

// Kit de Laguna de las Ánimas. Paleta del proyecto, formas redondas y toon.
// Los faroles son una sola malla instanciada: el brillo es el color, sin luces reales.

const HUESO = PALETTE.hueso;
const BRASA = PALETTE.brasa;
const LLAMA = PALETTE.llama;
const ANIMA = PALETTE.anima;
const CIRUELA = PALETTE.ciruela;
/**
 * Suelo del plano y del terreno de Ánimas (también `themes.ts`, `track.groundY`).
 * El peralte de la curva baja deja el arcén a -10,2 m; si el suelo queda en -8,
 * el plano de 1600 m y la malla del terreno (que no baja de `groundY - 0,3`)
 * atraviesan la calzada y el kart se hunde.
 */
export const ANIMAS_GROUND_Y = -12;
const GROUND_Y = ANIMAS_GROUND_Y;

function paint(geo: THREE.BufferGeometry, color: number) {
  const pos = geo.getAttribute("position");
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color(color);
  for (let i = 0; i < pos.count; i++) {
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geo;
}

function bake(geo: THREE.BufferGeometry, matrix: THREE.Matrix4, color: number) {
  const src = geo.clone();
  // Normales suaves mientras la malla aún comparte vértices. Si se calculan
  // después de separar los triángulos, cada cara queda plana y el hueso se ve gris.
  if (!src.getAttribute("normal")) src.computeVertexNormals();
  const g = src.index ? src.toNonIndexed() : src;
  g.applyMatrix4(matrix);
  return paint(g, color);
}

function merge(parts: THREE.BufferGeometry[]) {
  const flat = parts.map((g) => (g.index ? g.toNonIndexed() : g));
  let count = 0;
  for (const g of flat) count += g.getAttribute("position").count;
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const nor = new Float32Array(count * 3);
  let o = 0;
  for (const g of flat) {
    const p = g.getAttribute("position");
    const c = g.getAttribute("color");
    const nrm = g.getAttribute("normal");
    for (let i = 0; i < p.count; i++) {
      pos[(o + i) * 3] = p.getX(i);
      pos[(o + i) * 3 + 1] = p.getY(i);
      pos[(o + i) * 3 + 2] = p.getZ(i);
      if (c) {
        col[(o + i) * 3] = c.getX(i);
        col[(o + i) * 3 + 1] = c.getY(i);
        col[(o + i) * 3 + 2] = c.getZ(i);
      }
      if (nrm) {
        nor[(o + i) * 3] = nrm.getX(i);
        nor[(o + i) * 3 + 1] = nrm.getY(i);
        nor[(o + i) * 3 + 2] = nrm.getZ(i);
      }
    }
    o += p.count;
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  return geo;
}

const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(sx, sy, sz),
  );

/** Campanario: una sola malla, cuerpo Sombra #2E2547 con tejado Ciruela #1E1830. La luz cálida va aparte (`campanarioLuz`). */
export function campanarioGeometry(): THREE.BufferGeometry {
  const body = new THREE.CapsuleGeometry(1.7, 11, 3, 18);
  const roof = new THREE.ConeGeometry(2.5, 4.2, 20);
  return merge([bake(body, M(0, 7.2), PALETTE.sombra), bake(roof, M(0, 14.6), CIRUELA)]);
}

/** Fracción de niebla que se aplica al campanario de la Laguna (a 227 m la niebla normal es ~93 % y lo funde con el fondo). */
export const TOWER_FOG = 0.45;

/** Copia del material de hueso con menos niebla (pulido-09, C1–C6: el campanario se separa de la bruma sin cambiar de estilo ni de tono). */
function towerMaterial(base: THREE.Material): THREE.Material {
  const mat = base.clone();
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <fog_fragment>",
      `#ifdef USE_FOG
  float fogFactor = smoothstep(fogNear, fogFar, vFogDepth) * ${TOWER_FOG.toFixed(2)};
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);
#endif`,
    );
  };
  mat.customProgramCacheKey = () => "torre-niebla";
  return mat;
}

/**
 * Ventanas arqueadas y campana del campanario: Llama #FFB423 emisiva, una sola malla con color por vértice.
 * Tres ventanas por piso (−60°, 0°, 60°) para que alguna mire a la cámara desde la parrilla y desde la recta.
 */
function campanarioLuz(): THREE.BufferGeometry {
  const win = new THREE.CapsuleGeometry(0.42, 1.2, 3, 10);
  // Campana con su perfil (corona, hombro y boca abierta), no una esfera: con el aro en el ecuador se leía como un planeta.
  const bell = new THREE.LatheGeometry(
    [[0, -0.62], [0.96, -0.62], [0.86, -0.52], [0.66, -0.25], [0.56, 0.2], [0.5, 0.58], [0.3, 0.76], [0, 0.78]].map(([r, y]) => new THREE.Vector2(r, y)),
    16,
  );
  const parts = [bake(bell, M(0, 9.2, 1.7), LLAMA)];
  for (const yaw of [-Math.PI / 3, 0, Math.PI / 3]) {
    const turn = new THREE.Matrix4().makeRotationY(yaw);
    for (const [y, r, sx, sy] of [[5.6, 1.62, 1, 1], [12.2, 1.45, 0.85, 0.8]] as const) {
      parts.push(bake(win, turn.clone().multiply(M(0, y, r, 0, 0, 0, sx, sy, 0.35)), LLAMA));
    }
  }
  return merge(parts);
}

export function triangleCount(geo: THREE.BufferGeometry) {
  const pos = geo.getAttribute("position");
  return pos ? pos.count / 3 : 0;
}

/**
 * Lomo apoyado en la calzada: bajo por detrás, alto en el labio (z = 0).
 * No es un disco flotante: la base está en y = 0 y el ancho cabe en la pista.
 */
function humpGeometry(len: number, lip: number, halfWidth: number, yScale = 1) {
  const radius = Math.max(0.34, lip * 0.62);
  const straight = Math.max(0.5, len * 0.62);
  const g = new THREE.CapsuleGeometry(radius, straight, 5, 14);
  g.rotateX(Math.PI / 2);
  g.translate(0, radius * 0.72, -len * 0.28);
  g.scale(halfWidth / radius, yScale, 1);
  if (!g.getAttribute("normal")) g.computeVertexNormals();
  const flat = g.index ? g.toNonIndexed() : g;
  const pos = flat.getAttribute("position");
  const bone = new THREE.Color(HUESO);
  const shade = new THREE.Color(PALETTE.huesoSombra);
  const brasa = new THREE.Color(BRASA);
  const colors = new Float32Array(pos.count * 3);
  let zMin = Infinity;
  let zMax = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    zMin = Math.min(zMin, pos.getZ(i));
    zMax = Math.max(zMax, pos.getZ(i));
  }
  for (let i = 0; i < pos.count; i++) {
    const u = (pos.getZ(i) - zMin) / (zMax - zMin || 1);
    // Tres franjas anchas en la cara de llegada, no solo en el labio.
    const stripe = Math.floor(u * 8);
    const band = stripe % 2 === 1 && stripe <= 5 && pos.getY(i) > radius * 0.25;
    const c = band ? brasa : pos.getY(i) > radius * 0.7 ? bone : shade;
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  flat.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return flat;
}

/**
 * Mandíbula del salto L y cráneo abierto.
 * El paladar queda al menos a 4,42 + 6 m sobre la calzada: el kart no lo roza.
 */
export function jawLocalGeometry(): THREE.BufferGeometry {
  const lip = RAMP.L.lip;
  const len = RAMP.L.len;
  const jaw = humpGeometry(len, lip, 6.0);
  const parts: THREE.BufferGeometry[] = [jaw];
  const tooth = new THREE.SphereGeometry(0.46, 12, 10);
  for (const x of [-2.8, -1.4, 0, 1.4, 2.8]) {
    parts.push(bake(tooth, M(x, lip * 0.72, -0.15, 0, 0, 0, 0.8, 1.25, 0.7), HUESO));
  }
  // Mofletes pegados a la mandíbula. El arco sale de ellos y cruza por encima de la pista.
  // Columnas de hueso: salen de la mandíbula y se funden con los pies del arco.
  const leg = new THREE.CapsuleGeometry(1.55, 6.2, 5, 14);
  parts.push(bake(leg, M(-6.4, 4.4, -0.15), HUESO));
  parts.push(bake(leg, M(6.4, 4.4, -0.15), HUESO));
  const archR = 7.9;
  const tube = 1.45;
  const footY = 5.05;
  const arch = new THREE.TorusGeometry(archR, tube, 12, 28, Math.PI);
  // Los pies del arco (y local 0) quedan en los mofletes. El intradós del centro supera 10,4 m.
  parts.push(bake(arch, M(0, footY, -0.15), HUESO));
  return merge(parts);
}

/** Vértices del cráneo que caen sobre la trayectoria (no los mofletes). */
export function flightCorridorMinY(geo: THREE.BufferGeometry) {
  const pos = geo.getAttribute("position");
  let min = Infinity;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (Math.abs(x) > 3.2 || z < -1 || z > 20 || y < 4) continue;
    min = Math.min(min, y);
  }
  return min;
}

function placeOnTrack(mesh: THREE.Object3D, x: number, y: number, z: number, heading: number) {
  mesh.position.set(x, y, z);
  mesh.rotation.y = heading;
}

function clear(track: Track, x: number, z: number, margin: number) {
  const c = closestPoint(track, x, z);
  return Math.abs(c.lateral) > c.width / 2 + track.verge + margin;
}

function stars() {
  const n = 48;
  const pos = new Float32Array(n * 3);
  let s = 1111;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < n; i++) {
    const theta = rnd() * Math.PI * 2;
    const phi = rnd() * 0.7;
    const r = 180;
    pos[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
    pos[i * 3 + 1] = 40 + Math.sin(phi) * r;
    pos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: HUESO, size: 1.4, sizeAttenuation: false }));
  pts.name = "estrellas";
  return pts;
}

/** Brasa de fondo y chevrones Llama. El plano entero va al 55 % de opacidad. */
function chevronTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = "#FF6A1F";
  g.fillRect(0, 0, 128, 64);
  g.fillStyle = "rgba(255, 180, 35, 0.7)";
  for (let i = 0; i < 3; i++) {
    const y = 6 + i * 20;
    g.beginPath();
    g.moveTo(0, y + 8);
    g.lineTo(64, y);
    g.lineTo(128, y + 8);
    g.lineTo(128, y + 14);
    g.lineTo(64, y + 6);
    g.lineTo(0, y + 14);
    g.closePath();
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Paneles de turbo pegados a la calzada. Antes eran cajas horizontales de casi
 * todo el ancho: en un peralte asomaban como losas amarillas.
 */
function boostMarks(track: Track) {
  // 2 m a lo ancho de la pista y 3 m a lo largo. Un solo panel por salida, en la trazada.
  const geo = new THREE.PlaneGeometry(2, 3);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: chevronTexture(),
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const spots: THREE.Matrix4[] = [];
  const nrm = new THREE.Vector3();
  const fwd = new THREE.Vector3();
  const right = new THREE.Vector3();
  const basis = new THREE.Matrix4();
  for (const z of track.zones) {
    if (z.type !== "boostPad") continue;
    const end = z.to < z.from ? z.to + track.length : z.to;
    const d = (z.from + (end - z.from) / 2) % track.length;
    const p = pointAt(track, d);
    const c = closestPoint(track, p.x, p.z);
    const n = surfaceNormal(track, c);
    nrm.set(n.x, n.y, n.z).normalize();
    fwd.set(Math.sin(p.heading), 0, Math.cos(p.heading));
    fwd.addScaledVector(nrm, -fwd.dot(nrm));
    if (fwd.lengthSq() < 1e-8) fwd.set(0, 0, 1);
    fwd.normalize();
    right.crossVectors(fwd, nrm).normalize();
    basis.makeBasis(right, nrm, fwd);
    basis.setPosition(p.x + nrm.x * 0.02, surfaceY(c) + nrm.y * 0.02, p.z + nrm.z * 0.02);
    spots.push(basis.clone());
  }
  if (spots.length === 0) return null;
  const mesh = new THREE.InstancedMesh(geo, mat, spots.length);
  spots.forEach((m, i) => mesh.setMatrixAt(i, m));
  mesh.name = "paneles-turbo";
  return mesh;
}

/**
 * Cauce de la laguna: tira de triángulos con ancho variable a lo largo de una curva Catmull-Rom,
 * más un óvalo bajo el salto. `aCentre` vale 1 en el eje y 0 en la orilla (color y espuma).
 * Las posiciones están en mundo (x, z); el mesh solo pone la altura.
 */
const FAR_LIFT = 22;

export interface LagoonShape {
  mid: { x: number; z: number };
  rx: number;
  rz: number;
  /** Ejes de cauce con su semiancho: del óvalo al campanario y el río lejano que cruza el valle de cara a la salida. */
  rivers: { x: number; z: number; half: number; lift: number }[][];
  /** Laguna rediseñada: junto al agua el terreno baja en picado desde el borde de la calzada (sin arcén ancho ni talud suave), para no taparla. */
  steepBank?: boolean;
}

export function lagoonShape(mid: { x: number; z: number }, end: { x: number; z: number }, farPoints?: [number, number][], farOpts?: { halfs: number[]; liftSpan: [number, number]; lift?: number }, nearPoints?: [number, number][]): LagoonShape {
  const rx = 62;
  const rz = 72;
  const dx = end.x - mid.x;
  const dz = end.z - mid.z;
  const len = Math.hypot(dx, dz) || 1;
  const nx = -dz / len;
  const nz = dx / len;
  // Con `nearPoints` el cauce sigue esa poligonal (p. ej. pegado al interior de una curva) en vez de ir recto del óvalo al campanario.
  const curve = new THREE.CatmullRomCurve3(
    nearPoints
      ? nearPoints.map(([x, z]) => new THREE.Vector3(x, 0, z))
      : [0, 0.14, 0.3, 0.46, 0.62, 0.78, 0.92].map((t, i) => {
          const off = [0, 8, -9, 8, -6, 4, 0][i]!;
          return new THREE.Vector3(mid.x + dx * t + nx * off, 0, mid.z + dz * t + nz * off);
        }),
  );
  const steps = 44;
  const river: LagoonShape["rivers"][number] = [];
  const p = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    curve.getPoint(t, p);
    const half = (13 + 4 * Math.sin(t * 9) + 3 * Math.sin(t * 17)) * (1 - 0.3 * t) * Math.min(1, 0.4 + t * 6) * (nearPoints ? 1.6 : 1);
    river.push({ x: p.x, z: p.z, half, lift: 0 });
  }
  // Río lejano: cruza el valle por detrás del gancho de la pista, justo en la línea de mirada desde la
  // salida, y entra en el óvalo por debajo de la calzada (el talud lo tapa).
  const far = new THREE.CatmullRomCurve3(
    (
      farPoints ?? [
        [-300, 440],
        [-170, 400],
        [-60, 382],
        [40, 376],
        [60, 300],
        [mid.x + 6, 250],
        [mid.x, mid.z + rz * 0.6],
      ]
    ).map(([x, z]) => new THREE.Vector3(x, 0, z)),
  );
  const halfs = farOpts?.halfs ?? [60, 76, 92, 88, 56, 30, 14];
  const liftSpan = farOpts?.liftSpan ?? [0.6, 1];
  const arm: LagoonShape["rivers"][number] = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    far.getPoint(t, p);
    const f = t * (halfs.length - 1);
    const k = Math.min(halfs.length - 2, Math.floor(f));
    // El río lejano queda más alto que la laguna para que asome por encima del final de la pista vista desde la salida.
    arm.push({ x: p.x, z: p.z, half: halfs[k]! + (halfs[k + 1]! - halfs[k]!) * (f - k), lift: (farOpts?.lift ?? FAR_LIFT) * (1 - THREE.MathUtils.smoothstep(t, liftSpan[0], liftSpan[1])) });
  }
  return { mid, rx, rz, rivers: [river, arm] };
}

/** Distancia aproximada a la orilla (negativa dentro del agua), para excavar el terreno. */
export function lagoonDistance(shape: LagoonShape, x: number, z: number): { d: number; lift: number } {
  const ex = (x - shape.mid.x) / shape.rx;
  const ez = (z - shape.mid.z) / shape.rz;
  let d = (Math.hypot(ex, ez) - 1) * Math.min(shape.rx, shape.rz);
  let lift = 0;
  for (const river of shape.rivers) {
    for (const r of river) {
      const e = Math.hypot(x - r.x, z - r.z) - r.half;
      if (e < d) {
        d = e;
        lift = r.lift;
      }
    }
  }
  return { d, lift };
}

/**
 * Agua de la laguna: una rejilla con los mismos vértices y la misma diagonal que el terreno. `aDepth` es la profundidad
 * (nivel del agua − altura de la malla de terreno dibujada) en cada vértice y el fragment descarta lo que queda por encima
 * de 0, así la orilla es exactamente la intersección del nivel con el terreno (irregular, sigue la cuenca) y no un óvalo.
 * Solo entran las celdas con agua a menos de 6 m del contorno de la laguna. Posiciones en mundo; el nivel va en `y`.
 */
export function lagoonWaterGeometry(shape: LagoonShape, grid: Float32Array, waterY: number, track?: Track): THREE.BufferGeometry {
  const { x0, z0, n, step, stepZ } = GRID;
  const W = n + 1;
  const depth = new Float32Array(W * W);
  const level = new Float32Array(W * W);
  const near = new Uint8Array(W * W);
  const wet = new Float32Array(W * W); // como `depth`, pero la calzada y el arcén cuentan como tierra (orilla de la pista)
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      const k = j * W + i;
      const { d, lift } = lagoonDistance(shape, x0 + i * step, z0 + j * stepZ);
      level[k] = waterY + lift;
      // Con la calzada (T2): el nivel de las filas del lago salta de 20 en 20 m y, donde la calzada baja bajo él (la rampa de la parrilla),
      // el plano del agua asomaba sobre el asfalto como una losa turquesa a la derecha del kart. Sobre la calzada y el arcén el agua no pasa de 0,3 m bajo el asfalto.
      if (track) {
        const c = closestPoint(track, x0 + i * step, z0 + j * stepZ);
        if (Math.abs(c.lateral) < c.width / 2 + track.verge) level[k] = Math.min(level[k]!, surfaceY({ y: c.y, lateral: Math.sign(c.lateral) * Math.min(Math.abs(c.lateral), c.width / 2), bank: c.bank }) - 0.3);
      }
      depth[k] = level[k]! - grid[k]!;
      wet[k] = depth[k]!;
      if (track && Math.abs(closestPoint(track, x0 + i * step, z0 + j * stepZ).lateral) < closestPoint(track, x0 + i * step, z0 + j * stepZ).width / 2 + track.verge) wet[k] = -0.5;
      near[k] = d < 6 ? 1 : 0;
    }
  }
  // Posición a lo ancho del agua (0 en la orilla, 1 a mitad del ancho local): distancia a la orilla en metros (con la fracción exacta del cruce en las
  // aristas con tierra, y propagada en dos pasadas) dividida por su máximo en una ventana de ±10 celdas (≈ la mitad del ancho del agua en esa zona).
  const dist = new Float32Array(W * W).fill(1e9);
  const dirs: [number, number, number][] = [[1, 0, step], [0, 1, stepZ], [1, 1, Math.hypot(step, stepZ)], [1, -1, Math.hypot(step, stepZ)]];
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      const k = j * W + i;
      if (wet[k]! <= 0) {
        dist[k] = 0;
        continue;
      }
      for (const [di, dj, len] of [[1, 0, step], [-1, 0, step], [0, 1, stepZ], [0, -1, stepZ]] as const) {
        const ii = i + di;
        const jj = j + dj;
        if (ii < 0 || jj < 0 || ii > n || jj > n) continue;
        const m = wet[jj * W + ii]!;
        if (m <= 0) dist[k] = Math.min(dist[k]!, (len * wet[k]!) / (wet[k]! - m));
      }
    }
  }
  for (let pass = 0; pass < 2; pass++) {
    for (let t = 0; t < W * W; t++) {
      const k = pass === 0 ? t : W * W - 1 - t;
      const i = k % W;
      const j = (k - i) / W;
      for (const [di, dj, len] of dirs) {
        const sg = pass === 0 ? -1 : 1;
        const ii = i + sg * di;
        const jj = j + sg * dj;
        if (ii < 0 || jj < 0 || ii > n || jj > n) continue;
        if (wet[k]! > 0 && dist[jj * W + ii]! + len < dist[k]!) dist[k] = dist[jj * W + ii]! + len;
      }
    }
  }
  // Distancia con signo a la orilla (m): positiva en el agua, negativa en la tierra (el cruce exacto da 0). Interpolada linealmente en el
  // fragment, es continua (sin los saltos de `fwidth` entre cuadrantes de 2×2 píxeles que dibujaban escalones en la orilla).
  const sd = new Float32Array(W * W);
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      const k = j * W + i;
      if (wet[k]! > 0) {
        sd[k] = dist[k]!;
        continue;
      }
      let m = -step;
      for (const [di, dj, len] of [[1, 0, step], [-1, 0, step], [0, 1, stepZ], [0, -1, stepZ]] as const) {
        const ii = i + di;
        const jj = j + dj;
        if (ii < 0 || jj < 0 || ii > n || jj > n) continue;
        const w = wet[jj * W + ii]!;
        if (w > 0) m = Math.max(m, (-len * -wet[k]!) / (w - wet[k]!));
      }
      sd[k] = m;
    }
  }
  const edge = new Float32Array(W * W);
  const R = 10;
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      const k = j * W + i;
      if (wet[k]! <= 0) continue;
      let m = 4;
      for (let b = Math.max(0, j - R); b <= Math.min(n, j + R); b++) {
        for (let a = Math.max(0, i - R); a <= Math.min(n, i + R); a++) if (wet[b * W + a]! > 0) m = Math.max(m, dist[b * W + a]!);
      }
      edge[k] = Math.min(1, dist[k]! / m);
    }
  }
  const remap = new Int32Array(W * W).fill(-1);
  const pos: number[] = [];
  const dep: number[] = [];
  const edg: number[] = [];
  const sds: number[] = [];
  const idx: number[] = [];
  const vertex = (i: number, j: number) => {
    const k = j * W + i;
    if (remap[k]! < 0) {
      remap[k] = pos.length / 3;
      pos.push(x0 + i * step, level[k]!, z0 + j * stepZ);
      dep.push(depth[k]!);
      edg.push(edge[k]!);
      sds.push(sd[k]!);
    }
    return remap[k]!;
  };
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const ks = [j * W + i, j * W + i + 1, (j + 1) * W + i, (j + 1) * W + i + 1];
      if (!ks.some((k) => depth[k]! > 0 && near[k])) continue;
      const a = vertex(i, j);
      const b = vertex(i + 1, j);
      const c = vertex(i, j + 1);
      const e = vertex(i + 1, j + 1);
      idx.push(a, c, b, b, c, e);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute("aDepth", new THREE.BufferAttribute(new Float32Array(dep), 1));
  geo.setAttribute("aEdge", new THREE.BufferAttribute(new Float32Array(edg), 1));
  geo.setAttribute("aShore", new THREE.BufferAttribute(new Float32Array(sds), 1));
  geo.setIndex(idx);
  return geo;
}

function vhash(x: number, z: number) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function vnoise(x: number, z: number) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const u = fx * fx * (3 - 2 * fx);
  const v = fz * fz * (3 - 2 * fz);
  const a = vhash(ix, iz);
  const b = vhash(ix + 1, iz);
  const c = vhash(ix, iz + 1);
  const d = vhash(ix + 1, iz + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/**
 * Perfil de la cuenca: el fondo baja hasta ~4 m bajo el agua hacia el centro (el agua se hace más oscura y profunda) y la orilla
 * es una línea irregular (±3,5 m de ruido sobre la distancia). Fuera, el borde de tierra queda entre 0,45 y 1,3 m POR ENCIMA del
 * nivel del agua, con margen distinto en cada tramo, y sube hasta una meseta como mucho 1,2 m más alta; `terrainHeightField` la
 * funde con el terreno de siempre a 12–34 m de la orilla (el terreno de alrededor estaba por debajo del agua). El agua no es un plano que corta
 * el suelo en un óvalo: se recorta donde el terreno queda por debajo de su nivel (ver `lagoonWaterMesh`).
 */
export function lagoonProfile(x: number, z: number, d: number, level: number) {
  const dn = d + 7 * (vnoise(x * 0.04 + 11, z * 0.04 + 5) - 0.5);
  if (dn < 0) return level - 4.2 * (1 - Math.exp(dn / 8));
  const bank = 0.45 + 0.85 * vnoise(x * 0.07 + 2, z * 0.07 + 8);
  return level + bank * (1 - Math.exp(-dn / 1.2)) + Math.min(Math.max(0, dn - 3) * 0.12, 1.2);
}

/**
 * Altura del terreno en (x, z). Abraza la calzada: junto al borde queda por debajo (1 m, suficiente
 * para que la malla de 7,6 m no atraviese el peralte al interpolar) y baja con pendiente suave
 * hacia el valle, así no hay un talud negro de 40 m a los lados. Lejos de todo camino se suman
 * colinas de ruido. Nunca sube por encima de otro tramo de pista cercano (pasos a distinto nivel)
 * y deja la cuenca de la laguna excavada.
 */
export function terrainHeightField(track: Track, shape: LagoonShape, waterY: number, groundY: number, hill?: { x: number; z: number; top: number; radius?: number }) {
  const samples: { x: number; z: number; y: number; r: number; d: number }[] = [];
  for (let i = 0; i < track.points.length; i += 3) {
    const p = track.points[i]!;
    samples.push({ x: p.x, z: p.z, y: p.y, r: p.w / 2 + track.verge, d: track.lengths[i]! });
  }
  return (x: number, z: number) => {
    const c = closestPoint(track, x, z);
    const edge = c.width / 2 + track.verge;
    const lat = THREE.MathUtils.clamp(c.lateral, -edge, edge);
    let out = Math.max(0, Math.abs(c.lateral) - edge);
    const roadY = surfaceY({ y: c.y, lateral: lat, bank: c.bank });
    // Arcén ancho en la recta de salida: el terreno sigue casi a la altura de la calzada 7 m más allá del borde antes de bajar, así los
    // laterales de la primera toma tienen suelo donde plantar y no una caída oscura bajo el borde.
    const shoulder = c.distance < track.length / 2 ? 1 - THREE.MathUtils.smoothstep(c.distance, 95, 135) : THREE.MathUtils.smoothstep(c.distance, track.length - 80, track.length - 40);
    // Con `steepBank` (Laguna rediseñada), junto a la calzada y a menos de ~50 m del agua el terreno cae casi a 45° desde el borde y no sube a meseta: el
    // talud suave de 23° iba justo por la línea de mirada de la cámara de carrera (4,7 m sobre la calzada) y tapaba el agua entera.
    const lg = lagoonDistance(shape, x, z);
    const steep = shape.steepBank ? (1 - THREE.MathUtils.smoothstep(out, 10, 22)) * (1 - THREE.MathUtils.smoothstep(lg.d, 14, 50)) : 0;
    let h = roadY - 1.0 - Math.max(0, out - 7 * shoulder * (1 - steep)) * (0.42 + 0.75 * steep);
    // Lomas bajas pegadas a la calzada (3–6 m de alto, a 8–25 m del borde, con huecos; el borde queda siempre por debajo de la calzada): rompen la franja de asfalto y oscuridad de los laterales
    // y dan donde plantar los arbolillos a la altura de la cámara. No se levantan junto a la laguna ni bajo los saltos.
    {
      const lump = vnoise(c.distance * 0.045 + (c.lateral < 0 ? 40 : 0), 3.7);
      const berm = THREE.MathUtils.smoothstep(out, 8, 12) * (1 - THREE.MathUtils.smoothstep(out, 18, 25)) * THREE.MathUtils.smoothstep(lump, 0.28, 0.5);
      let airborne = 0;
      for (const zn of track.zones) if (zn.type === "ramp" || zn.type === "fall") airborne = Math.max(airborne, 1 - THREE.MathUtils.smoothstep(Math.max(0, zn.from - 25 - c.distance, c.distance - zn.to - 25), 0, 20));
      const lagoonFar = THREE.MathUtils.smoothstep(lg.d, 8, 22);
      h += berm * (3 + 3 * vnoise(c.distance * 0.11, 9.1)) * (1 - airborne) * lagoonFar;
    }
    let cap = Infinity;
    // Otros tramos de pista (por debajo o por encima): el terreno no los tapa ni los deja flotando.
    for (const q of samples) {
      let sep = Math.abs(q.d - c.distance);
      sep = Math.min(sep, track.length - sep);
      if (sep < 70) continue;
      const dd = Math.max(0, Math.hypot(x - q.x, z - q.z) - q.r);
      if (dd > 60) continue;
      h = Math.min(h, q.y - 4.5 + dd * 0.45);
      cap = Math.min(cap, q.y - 4.5 + dd * 0.45);
      out = Math.min(out, dd);
    }
    const amp = 4 + 11 * vnoise(x * 0.012 + 3, z * 0.012);
    const bumps = vnoise(x * 0.045, z * 0.045) * 0.65 + vnoise(x * 0.11, z * 0.11) * 0.35;
    h += amp * bumps * THREE.MathUtils.smoothstep(out, 8, 42);
    const { d, lift } = lg;
    const rim = lagoonProfile(x, z, d, waterY + lift);
    const near = 1 - THREE.MathUtils.smoothstep(d, 12, 34);
    // La meseta de la orilla no sube por encima de la calzada propia (si está cerca) ni tapa otros tramos de pista; con `steepBank` no sube junto a la calzada.
    const raised = Math.min(h + (rim - h) * near, Math.max(h, Math.min(cap, out < 20 ? roadY - 1.0 : Infinity)));
    h = rim > h ? h + (raised - h) * (1 - steep) : h + (rim - h) * near;
    // Isla-colina del campanario, al final del río: el agua la rodea.
    if (hill) {
      const hd = Math.hypot(x - hill.x, z - hill.z);
      // La isla no se come la calzada (en la Ribera el campanario está a 16 m del eje y la colina cubría 63–90 m de asfalto): junto al borde
      // sube como mucho 0,6 m por metro de distancia desde el borde de la calzada.
      const rad = hill.radius ?? 30;
      // Con radio propio (Laguna rediseñada) la ladera baja en proporción para llegar al terreno en el borde de la isla; sin radio, la de siempre.
      const fall = hill.radius ? (hill.top - roadY + 6) / Math.max(1, rad - 7) : 0.5;
      if (hd < rad) h = Math.max(h, Math.min(hill.top - Math.max(0, hd - 7) * fall, roadY - 1.0 + out * 0.6));
    }
    // El piso nunca puede quedar por encima de la calzada cercana (el peralte la baja más que groundY).
    return Math.max(h, Math.min(groundY - 0.3, roadY - 1.0));
  };
}

/**
 * Terreno de hierba toon morada a los lados de la pista: rejilla con la altura de `terrainHeightField`,
 * partida en 3×3 trozos para que el frustum culling descarte lo que no se ve (cada trozo, una llamada).
 * Color por vértice #2E2547 → #5B4E7A (más claro en las lomas). Normales por diferencias centrales: sin costuras.
 */
const GRID = { x0: -380, z0: -300, n: 100, step: 7.6, stepZ: 7.98 };

/** Alturas del terreno en los vértices de la malla (se comparten con la malla del agua). */
export function terrainGrid(height: (x: number, z: number) => number) {
  const { x0, z0, n, step, stepZ } = GRID;
  const W = n + 1;
  const h = new Float32Array(W * W);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) h[j * W + i] = height(x0 + i * step, z0 + j * stepZ);
  return h;
}

/** Altura de la malla de terreno dibujada (interpolación por triángulos, con la misma diagonal que `terrainMeshes`). */
export function terrainMeshHeight(h: Float32Array, x: number, z: number) {
  const { x0, z0, n, step, stepZ } = GRID;
  const gx = THREE.MathUtils.clamp((x - x0) / step, 0, n - 1e-6);
  const gz = THREE.MathUtils.clamp((z - z0) / stepZ, 0, n - 1e-6);
  const i = Math.floor(gx);
  const j = Math.floor(gz);
  const fx = gx - i;
  const fz = gz - j;
  const W = n + 1;
  const h00 = h[j * W + i]!;
  const h10 = h[j * W + i + 1]!;
  const h01 = h[(j + 1) * W + i]!;
  const h11 = h[(j + 1) * W + i + 1]!;
  return fx + fz <= 1 ? h00 + fx * (h10 - h00) + fz * (h01 - h00) : h11 + (1 - fx) * (h01 - h11) + (1 - fz) * (h10 - h11);
}

export function terrainMeshes(height: (x: number, z: number) => number, groundY: number, material: THREE.Material, grid = terrainGrid(height)): THREE.Mesh[] {
  const { x0, z0, n, step, stepZ } = GRID;
  const chunks = 3;
  const W = n + 1;
  const h = grid;
  const px = (i: number) => x0 + i * step;
  const pz = (j: number) => z0 + j * stepZ;
  const at = (i: number, j: number) => h[Math.min(n, Math.max(0, j)) * W + Math.min(n, Math.max(0, i))]!;
  // Un tono por encima de la paleta: el sombreado toon y la niebla lo oscurecen hasta ~#2E2547 → #5B4E7A.
  const lo = new THREE.Color(0x5b3fb0);
  const hi = new THREE.Color(0x9b6bff);
  const tmp = new THREE.Color();
  const meshes: THREE.Mesh[] = [];
  // Fronteras de los trozos en celdas (el último puede ser un poco mayor si n no es múltiplo de `chunks`).
  const edge = (k: number) => Math.round((k * n) / chunks);
  for (let cj = 0; cj < chunks; cj++) {
    for (let ci = 0; ci < chunks; ci++) {
      const pos: number[] = [];
      const nor: number[] = [];
      const col: number[] = [];
      const idx: number[] = [];
      const i0 = edge(ci);
      const j0 = edge(cj);
      const cellsX = edge(ci + 1) - i0;
      const cellsZ = edge(cj + 1) - j0;
      for (let j = j0; j <= j0 + cellsZ; j++) {
        for (let i = i0; i <= i0 + cellsX; i++) {
          const y = at(i, j);
          pos.push(px(i), y, pz(j));
          const nx = (at(i - 1, j) - at(i + 1, j)) / (2 * step);
          const nz = (at(i, j - 1) - at(i, j + 1)) / (2 * stepZ);
          const len = Math.hypot(nx, 1, nz);
          nor.push(nx / len, 1 / len, nz / len);
          const t = THREE.MathUtils.clamp(0.18 + 0.5 * vnoise(px(i) * 0.02 + 9, pz(j) * 0.02) + 0.55 * (vnoise(px(i) * 0.085 + 5, pz(j) * 0.085) - 0.5) + (y - groundY) * 0.004 + (vhash(i, j) - 0.5) * 0.34, 0, 1);
          tmp.copy(lo).lerp(hi, t);
          col.push(tmp.r, tmp.g, tmp.b);
        }
      }
      const row = cellsX + 1;
      for (let j = 0; j < cellsZ; j++) {
        for (let i = 0; i < cellsX; i++) {
          const a = j * row + i;
          idx.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      geo.setIndex(idx);
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, material);
      mesh.name = "terreno";
      meshes.push(mesh);
    }
  }
  return meshes;
}

const WATER_VERT = /* glsl */ `
attribute float aDepth;
attribute float aEdge;
attribute float aShore;
uniform float uTime;
varying float vDepth;
varying float vEdge;
varying float vShore;
varying vec3 vWorld;
varying vec2 vXZ;
#include <fog_pars_vertex>
void main() {
  vDepth = aDepth;
  vEdge = aEdge;
  vShore = aShore;
  vXZ = position.xz;
  // Ondulación barata: dos senos cruzados, amplitud máxima 2,5 cm.
  vec3 p = position;
  p.y += 0.0125 * (sin(position.x * 0.31 + uTime * 1.1) + sin(position.z * 0.43 - uTime * 0.8 + position.x * 0.17));
  vWorld = (modelMatrix * vec4(p, 1.0)).xyz;
  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

// Pulido-09: orilla y degradado sin escalones. Todo se mide en metros (distancia con signo a la orilla `vShore`, profundidad `vDepth`) y solo el grosor de la
// espuma (2 px) se convierte a píxeles con una escala analítica (focal / distancia · inclinación), no con `fwidth` (que salta entre cuadrantes de 2×2 y dibujaba
// escalones). Los cortes usan smoothstep de ~1 px.
// Anillo de orilla #1FA896 de 0,3 m → degradado por profundidad #1FA896 → #3FF2C8 → #7FFFE0 (4 m) → bruma Espectro al 6 % hacia el horizonte.
export const WATER_FRAG = /* glsl */ `
uniform float uTime;
uniform float uFocalPx;
uniform vec3 uCopas[24]; // x, z y radio de copa de los árboles sobre el agua (radio 0 = sin usar)
varying float vDepth;
varying float vEdge;
varying float vShore;
varying vec3 vWorld;
varying vec2 vXZ;
#include <fog_pars_fragment>
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  if (vDepth < 0.0) discard;
  vec2 q = vXZ * 0.16;
  float n = vnoise(q + vec2(uTime * 0.12, uTime * 0.07)) * 0.6 + vnoise(q * 2.3 - vec2(uTime * 0.18, -uTime * 0.1)) * 0.4;
  vec3 shore = vec3(0.122, 0.659, 0.588); // #1FA896
  vec3 mid = vec3(0.247, 0.949, 0.784);   // #3FF2C8
  vec3 deep = vec3(0.498, 1.0, 0.878);    // #7FFFE0
  // Píxeles de pantalla por metro de suelo a esta distancia (la inclinación de la vista acorta la dirección de profundidad).
  vec3 toCam = cameraPosition - vWorld;
  float dCam = length(toCam);
  float pxPerM = uFocalPx / dCam * mix(1.0, abs(toCam.y) / dCam, 0.5);
  // Degradado por profundidad: la orilla (0,3 m) en #1FA896 y luego #1FA896 → #3FF2C8 → #7FFFE0 a 2,6 m, con un poco de ruido en la profundidad.
  // «Profundidad» = un tercio real (metros de fondo) y dos tercios aparente (distancia a la orilla en pantalla, 0 → 170 px): sin la segunda, junto a la calzada el fondo cae
  // de golpe y el agua de cerca se queda en un solo tono liso (C7), mientras que así sigue siendo un degradado continuo a cualquier distancia.
  float tReal = (vDepth + (n - 0.5) * 0.6) / 2.6;
  float tApp = vShore * pxPerM / 170.0;
  float t = clamp(0.35 * tReal + 0.65 * tApp, 0.0, 1.0);
  vec3 col = mix(shore, mid, smoothstep(0.05, 0.55, t));
  col = mix(col, deep, smoothstep(0.55, 1.0, t));
  // Una sola onda de #3FF2C8 dentro del centro, de borde suave (toon sin escalón de píxel), para que el lago ancho no sea una losa lisa.
  float w = sin((vXZ.x * 0.35 + vXZ.y * 0.28) + n * 6.0 - uTime * 1.3);
  col = mix(col, mid, smoothstep(0.7, 0.78, w * 0.5 + 0.5) * smoothstep(0.2, 0.4, t));
  // Pulido-09 (C3): el centro del agua baja un 33 % (la media de la imagen baja ~15 %; sale del degradado por profundidad, así que no hay escalones) y bajo las copas
  // baja hasta un 38 % más, con borde suave. El anillo de orilla y la espuma se pintan después y no se tocan.
  col *= mix(1.0, 0.67, smoothstep(0.3, 0.8, t));
  float sombra = 0.0;
  for (int i = 0; i < 24; i++) {
    vec3 c = uCopas[i];
    sombra = max(sombra, c.z > 0.0 ? 1.0 - smoothstep(0.4 * c.z, 1.15 * c.z, length(vXZ - c.xy)) : 0.0);
  }
  col *= 1.0 - 0.38 * sombra;
  // Anillo de orilla: #1FA896 de 0,3 m medidos desde la línea de contacto, con borde suave de 1 px.
  float soft = 1.0 / max(pxPerM, 1.0);
  col = mix(col, shore, 1.0 - smoothstep(0.3 - soft, 0.3 + soft, vShore));
  // Espuma: 2 px de pantalla justo en la línea de contacto.
  col = mix(col, deep, 1.0 - smoothstep(2.0 * soft - soft, 2.0 * soft + soft, vShore));
  // Bruma Espectro al 6 % hacia el horizonte (60 → 260 m).
  col = mix(col, mid, 0.06 * smoothstep(60.0, 260.0, dCam));
  gl_FragColor = vec4(col, 1.0);
  // La niebla solo apaga el agua a medias: el río lejano tiene que seguir brillando como un camino de luz.
  #ifdef USE_FOG
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth) * 0.3);
  #endif
}
`;

function lagoonMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, uFocalPx: { value: 844 }, uCopas: { value: Array.from({ length: 24 }, () => new THREE.Vector3()) } }]),
    vertexShader: WATER_VERT,
    fragmentShader: WATER_FRAG,
    fog: true,
    side: THREE.DoubleSide,
  });
}

/**
 * Resplandor del río lejano: una cortina de 26 m sobre el cauce lejano, Espectro aditivo que se apaga hacia arriba.
 * Hace que la franja de agua que asoma tras la calzada se lea como un río de luz y no como una raya. Una malla, ~80 triángulos.
 */
export function riverGlow(shape: LagoonShape, waterY: number, height = 26): THREE.Mesh {
  const arm = shape.rivers[1]!;
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const teal = new THREE.Color(PALETTE.espectro);
  arm.forEach((q, i) => {
    const y = waterY + q.lift;
    pos.push(q.x, y, q.z, q.x, y + height, q.z);
    // Más intenso abajo, junto al agua; las puntas del cauce se funden.
    const edge = Math.min(1, i / 12, (arm.length - 1 - i) / 12);
    col.push(teal.r, teal.g, teal.b, 0.36 * edge, teal.r, teal.g, teal.b, 0);
    if (i < arm.length - 1) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 4));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, fog: false }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  mesh.name = "resplandor-rio";
  return mesh;
}

/**
 * Dónde van la laguna, el río lejano y el salto grande de un circuito del tema Ánimas.
 * Con un salto L (Ribera) es lo de siempre: el óvalo en el hueco de la salida al salto. Con un salto XL (la Laguna rediseñada)
 * el óvalo va pegado a la calzada, a la izquierda del tramo de vuelo (el interior de la curva), y el río lejano cruza el valle
 * por detrás del circuito y baja bajo la calzada del salto hasta el óvalo.
 */
export function lagoonPlan(track: Track) {
  const big =
    track.zones.find((z) => z.type === "ramp" && z.size === "L") ?? track.zones.find((z) => z.type === "ramp" && z.size === "XL");
  if (!big) return null;
  let low = Infinity;
  for (let d = big.from - 6; d <= big.to + (big.size === "XL" ? 100 : 50); d += 2) {
    const p = pointAt(track, d);
    low = Math.min(low, p.y);
    low = Math.min(low, surfaceY({ y: p.y, lateral: p.width / 2, bank: p.bank }));
    low = Math.min(low, surfaceY({ y: p.y, lateral: -p.width / 2, bank: p.bank }));
  }
  const waterY = low - 1.8;
  const spot = pointAt(track, 92, 16);
  const towerFoot = { x: spot.x, z: spot.z };
  const lip = pointAt(track, big.to);
  if (big.size === "L") {
    const mid = { x: (towerFoot.x + lip.x) / 2 + 6, z: Math.max(towerFoot.z, lip.z) - 56 };
    return { big, lip, spot, towerFoot, waterY, shape: lagoonShape(mid, towerFoot) };
  }
  // XL: óvalo dentro de la curva del Sol Negro (se ve al entrar en ella desde las esses), lo más cerca de la calzada que deja 24 m libres hasta
  // el borde del arcén de cualquier tramo. El río lejano cruza el valle por detrás de la parte alta, pasa bajo la calzada del salto (por el lado
  // exterior) y baja por el interior hasta el óvalo; otro cauce, ancho, pega al interior de las esses y lleva del óvalo al campanario.
  const rx = 62;
  const rz = 72;
  const anchor = pointAt(track, 340);
  const ax = Math.cos(anchor.heading);
  const az = -Math.sin(anchor.heading);
  const roads = track.points.filter((_, i) => i % 3 === 0);
  let mid = { x: anchor.x + ax * 130, z: anchor.z + az * 130 };
  for (let k = 40; k <= 260; k += 4) {
    const c = { x: anchor.x + ax * k, z: anchor.z + az * k };
    let free = Infinity;
    for (const p of roads) {
      const d = (Math.hypot((p.x - c.x) / rx, (p.z - c.z) / rz) - 1) * Math.min(rx, rz);
      free = Math.min(free, d - (p.w / 2 + track.verge));
    }
    if (free >= 24) {
      mid = c;
      break;
    }
  }
  const flightMid = pointAt(track, big.to + 40);
  const nx = Math.cos(flightMid.heading);
  const nz = -Math.sin(flightMid.heading);
  let top = -Infinity;
  for (const p of roads) top = Math.max(top, p.z);
  const inner = { x: flightMid.x + nx * 70, z: flightMid.z + nz * 70 };
  const far: [number, number][] = [
    [-430, top + 200],
    [-270, top + 165],
    [-110, top + 150],
    [40, top + 140],
    [flightMid.x - nx * 120, flightMid.z - nz * 120],
    [flightMid.x - nx * 36, flightMid.z - nz * 36],
    [flightMid.x, flightMid.z],
    [inner.x, inner.z],
    [(inner.x + mid.x) / 2, (inner.z + mid.z) / 2],
    [mid.x + (inner.x - mid.x) * 0.2, mid.z + (inner.z - mid.z) * 0.2],
  ];
  // Pulido-05 (C3): la calzada elevada tapaba la laguna. El talud de 23° del terreno iba justo por la línea de mirada de la cámara de carrera
  // (4,7 m sobre el asfalto) y el agua quedaba a 4,5 m bajo la calzada y a 38 m del eje, detrás del arcén. Ahora el agua llega pegada al arcén y
  // casi a ras de calzada (terraplén en picado, ver `steepBank`), sin tocar el trazado.
  // Cauce interior (izquierda): sigue las esses pegado al arcén, 30 m de semiancho y el agua 0,5 m bajo el asfalto; acaba antes de la isla del campanario.
  const edgeOffset = track.verge + 8;
  const NEAR_GAP = 0;
  const NEAR_HALF = 30;
  const hug: [number, number][] = [[mid.x, mid.z]];
  for (const d of [330, 300, 270, 240, 210, 180, 150, 120, 100]) {
    const q = pointAt(track, d, edgeOffset + NEAR_GAP + NEAR_HALF);
    hug.push([q.x, q.z]);
  }
  const shape = lagoonShape(mid, towerFoot, far, { halfs: [60, 76, 92, 70, 40, 22, 12, 16, 22, 16], liftSpan: [0.2, 0.5], lift: 5 }, hug);
  // El óvalo está a 4,5 m bajo la calzada de la curva del Sol Negro (así asoma sobre el arcén desde las esses); bajo el salto el agua tiene que
  // ir más baja (1,8 m bajo el asfalto más bajo del vuelo): el cauce que los une baja ese desnivel y vuelve a subir.
  const lake = Math.max(waterY, Math.min(waterY + 12, anchor.y - 4.5));
  shape.rivers[0]!.forEach((q, i, all) => {
    const u = i / (all.length - 1);
    const roadY = closestPoint(track, q.x, q.z).y;
    q.half = NEAR_HALF * Math.min(1, 0.35 + u * 6) * (1 - 0.3 * THREE.MathUtils.smoothstep(u, 0.85, 1));
    q.lift = THREE.MathUtils.clamp(roadY - 0.5 - lake, 0, 12) * THREE.MathUtils.smoothstep(u, 0, 0.15);
  });
  const arm = shape.rivers[1]!;
  arm.forEach((q, i) => {
    const u = i / (arm.length - 1);
    const dip = THREE.MathUtils.smoothstep(u, 0.35, 0.55) * (1 - THREE.MathUtils.smoothstep(u, 0.7, 1));
    q.lift += (waterY - lake) * dip;
  });
  // Lago de salida (derecha, lado exterior de la recta de meta y de las esses): 46 m de semiancho, a 2 m del arcén y 0,5 m bajo el asfalto. Es lo
  // que la cámara tiene delante en la salida y en las esses, y donde se asienta el campanario (isla a 43 m del borde, como en ejemplo1: torre al
  // fondo de una laguna). Empieza detrás de la parrilla y acaba antes del salto XL.
  const LAGO = { from: -100, to: 420, half: 46 };
  const lago: LagoonShape["rivers"][number] = [];
  for (let d = LAGO.from; d <= LAGO.to; d += 20) {
    const q = pointAt(track, d, -(edgeOffset + NEAR_GAP + LAGO.half));
    const roadY = closestPoint(track, q.x, q.z).y;
    const u = (d - LAGO.from) / (LAGO.to - LAGO.from);
    lago.push({ x: q.x, z: q.z, half: LAGO.half * (0.55 + 0.45 * Math.min(1, u * 5, (1 - u) * 5)), lift: THREE.MathUtils.clamp(roadY - 0.5 - lake, 0, 12) });
  }
  shape.rivers.push(lago);
  shape.steepBank = true;
  const tp = pointAt(track, 300, -43);
  const isl = { x: tp.x, z: tp.z };
  const hill = { x: isl.x, z: isl.z, top: closestPoint(track, tp.x, tp.z).y + 1.5, radius: 15 };
  return { big, lip, spot: { ...spot, x: isl.x, z: isl.z, y: hill.top }, towerFoot: isl, waterY: lake, shape, hill };
}

/**
 * Laguna, barranco y salto grande de la Cresta del Páramo. El óvalo va en el hueco interior del circuito (junto al Vórtice) y un cauce ancho cruza
 * por debajo del vuelo del salto XL de la recta del oeste, sube de nivel hasta quedar 1,8 m bajo el asfalto del salto y sale por el exterior.
 */
/** Hueco interior del Tobogán de las Ánimas para la laguna: a ≥ 92 m de cualquier tramo, junto a la recta del salto XL. */
export const TOBOGAN_LAGUNA = { x: 48, z: 158 };

export function crestaPlan(track: Track, interior?: { x: number; z: number }) {
  const big = track.zones.find((z) => z.type === "ramp" && z.size === "XL");
  if (!big) return null;
  let low = Infinity;
  for (let d = big.from - 6; d <= big.to + 100; d += 2) {
    const p = pointAt(track, d);
    low = Math.min(low, p.y, surfaceY({ y: p.y, lateral: p.width / 2, bank: p.bank }), surfaceY({ y: p.y, lateral: -p.width / 2, bank: p.bank }));
  }
  const jumpWater = low - 1.8;
  const spot = pointAt(track, 92, 16);
  const towerFoot = { x: spot.x, z: spot.z };
  const lip = pointAt(track, big.to);
  // Interior del circuito: la mitad del camino entre el Vórtice y la recta de cresta (punto medio de dos tramos lejanos).
  // Con `interior` (el Tobogán) el óvalo va en ese hueco; la altura del agua sigue a la calzada más cercana.
  const a = interior ? closestPoint(track, interior.x, interior.z) : pointAt(track, 1035);
  const b = pointAt(track, 420);
  const mid = interior ?? { x: (a.x + b.x) / 2 + 40, z: (a.z + b.z) / 2 - 20 };
  const flightMid = pointAt(track, big.to + 40);
  // Normal del vuelo, apuntando al interior (el lado del óvalo): la Cresta es antihoraria y el Tobogán horario.
  const side = Math.sign((mid.x - flightMid.x) * Math.cos(flightMid.heading) - (mid.z - flightMid.z) * Math.sin(flightMid.heading)) || 1;
  const nx = side * Math.cos(flightMid.heading);
  const nz = -side * Math.sin(flightMid.heading);
  const waterY = Math.max(0, Math.min(jumpWater - 9, a.y + 1));
  // Cauce del óvalo a la recta del oeste (hacia el interior y luego bajo el vuelo) y salida por el exterior.
  const near: [number, number][] = [
    [mid.x, mid.z],
    [(mid.x + flightMid.x) / 2 + nx * 30, (mid.z + flightMid.z) / 2 + nz * 30],
    [flightMid.x + nx * 90, flightMid.z + nz * 90],
    [flightMid.x + nx * 40, flightMid.z + nz * 40],
    [flightMid.x, flightMid.z],
    [flightMid.x - nx * 45, flightMid.z - nz * 45],
    [flightMid.x - nx * 85, flightMid.z - nz * 85],
  ];
  const shape = lagoonShape(mid, towerFoot, [[900, 900], [910, 905], [920, 910]], { halfs: [10, 10, 10], liftSpan: [0, 0.01] }, near);
  const river = shape.rivers[0]!;
  river.forEach((q, i, all) => {
    const u = i / (all.length - 1);
    q.lift = THREE.MathUtils.clamp(jumpWater - waterY, 0, 12) * THREE.MathUtils.smoothstep(u, 0.2, 0.55);
  });
  return { big, lip, spot, towerFoot, waterY, shape };
}

export function decorateAnimas(scene: THREE.Object3D, track: Track, def: TrackDef) {
  // Cielo de Ánimas: luna grande sobre la recta de salida, nubes en capas y colinas lejanas.
  // Todo cuelga de la cúpula, así que sigue a la cámara y no cuenta como geometría de pista.
  const dome = scene.getObjectByName("cielo");
  const oldMoon = scene.getObjectByName("luna");
  oldMoon?.parent?.remove(oldMoon);
  if (dome) {
    dome.add(stars());
    dome.add(createClouds(PALETTE.niebla, PALETTE.sombra, 218, def.id === "laguna-de-las-animas" ? 10 : 12));
    dome.add(createHills(204, def.theme !== "desvan"));
    // Laguna: bruma entre Niebla y Ánima, luminosa y violeta (no gris) y algo más densa. Desván conserva la suya.
    const lagunaAire = def.theme !== "desvan";
    dome.add(createHaze(lagunaAire ? new THREE.Color(PALETTE.niebla).lerp(new THREE.Color(PALETTE.anima), 0.3).getHex() : PALETTE.niebla, 186, lagunaAire));
    const moon = createAnimasMoon(9);
    // Delante del kart en la salida (la recta mira a +z), alta y algo a la izquierda del eje.
    moon.position.set(40, 62, 200).setLength(214);
    moon.lookAt(0, 0, 0);
    dome.add(moon);
  }

  const bone = sharedBoneToon();

  // Campanario a un lado de la recta, a unos 50 m de la parrilla: silueta entera, no un muro en la cámara.
  // Se asienta sobre el terreno (ver más abajo), que abraza la pista y ya hace de cerro.
  const crestaLike = def.theme === "cresta" || def.theme === "tobogan";
  const plan = def.theme === "desvan" ? null : def.theme === "cresta" ? crestaPlan(track) : def.theme === "tobogan" ? crestaPlan(track, TOBOGAN_LAGUNA) : lagoonPlan(track);
  const spot = plan?.spot ?? pointAt(track, 92, 16);
  const towerFoot = plan?.towerFoot ?? { x: spot.x, z: spot.z };
  const placeTower = (groundY: number) => {
    // El aro de la campana va horneado en la malla del campanario (misma piel de hueso): una llamada menos.
    // Va en la boca de la campana, y detrás hay un hueco arqueado en Noche (el campanario de ejemplo1).
    const ring = new THREE.TorusGeometry(0.98, 0.1, 6, 16);
    const arch = new THREE.CapsuleGeometry(1.25, 1.1, 3, 12);
    const tower = new THREE.Mesh(
      merge([campanarioGeometry(), bake(ring, M(0, 8.6, 1.7, Math.PI / 2), HUESO), bake(arch, M(0, 9.2, 1.45, 0, 0, 0, 1, 1, 0.3), PALETTE.noche)]),
      def.id === "laguna-de-las-animas" ? towerMaterial(bone) : bone,
    );
    ring.dispose();
    arch.dispose();
    tower.position.set(spot.x, groundY - 0.4, spot.z);
    tower.scale.setScalar(2.1);
    // De cara a la parrilla (d = 18), no a la calzada de al lado: así la campana y las ventanas se ven desde la salida.
    const grid = pointAt(track, 18, 0);
    tower.rotation.y = Math.atan2(grid.x - spot.x, grid.z - spot.z);
    tower.add(new THREE.Mesh(campanarioLuz(), new THREE.MeshBasicMaterial({ vertexColors: true })));
    tower.name = "campanario";
    scene.add(tower);
  };
  let towerPlaced = false;

  // Salto grande (L en Ribera, XL en la Laguna): mandíbula. Los ojos van aparte (un lit sin luz, color ánima).
  const big = plan?.big;
  if (big) {
    const lip = pointAt(track, big.to);
    // La mandíbula es la del salto L (12 m de largo, labio de 3 m); la XL (16 m, labio de 4 m) tiene la misma pendiente: escala 4/3.
    const k = big.size === "XL" ? RAMP.XL.len / RAMP.L.len : 1;
    const jaw = new THREE.Mesh(jawLocalGeometry(), bone);
    placeOnTrack(jaw, lip.x, lip.y, lip.z, lip.heading);
    jaw.scale.setScalar(k);
    jaw.name = "mandibula";
    // Bandas Brasa y ojos Ánima: emisivos (sin luz), en una sola malla con color por vértice y en coordenadas de mundo.
    const base = new THREE.Matrix4().makeRotationY(lip.heading).scale(new THREE.Vector3(k, k, k));
    base.setPosition(lip.x, lip.y, lip.z);
    const bandBox = new THREE.BoxGeometry(7.4, 0.22, 0.42);
    const eyeGeo = new THREE.SphereGeometry(0.78, 12, 10);
    const glow: THREE.BufferGeometry[] = [0, 1, 2].map((i) => bake(bandBox, base.clone().multiply(M(0, 0.85 + i * 0.48, -0.35)), BRASA));
    // Cuencas en la cara del cráneo, mirando a quien se acerca.
    for (const x of [-1.35, 1.35]) glow.push(bake(eyeGeo, base.clone().multiply(M(x, 11.4, -1.15)), ANIMA));
    bandBox.dispose();
    eyeGeo.dispose();
    scene.add(jaw);
    const eyes = new THREE.Mesh(merge(glow), new THREE.MeshBasicMaterial({ vertexColors: true }));
    eyes.frustumCulled = false;
    eyes.name = "ojos-calavera";
    scene.add(eyes);
  }

  // Rampas S y M: lomos de hueso.
  const humps: THREE.BufferGeometry[] = [];
  const stripes: THREE.BufferGeometry[] = [];
  for (const z of track.zones) {
    // Los saltos grandes llevan la mandíbula; en el Desván las rampas con turbo de aterrizaje son muebles (furniture.ts).
    if (z.type !== "ramp" || !z.size || z === big || z.size === "L" || (z.landBoost && def.theme === "desvan")) continue;
    const spec = RAMP[z.size];
    const lip = pointAt(track, z.to);
    const g = humpGeometry(spec.len, spec.lip, Math.min(2.15, lip.width * 0.16), 1.45);
    g.applyMatrix4(M(lip.x, lip.y, lip.z, 0, lip.heading));
    humps.push(g);
    if (z.size === "M") {
      const box = new THREE.BoxGeometry(4.2, 0.38, 0.32);
      const world = new THREE.Matrix4().makeRotationY(lip.heading).setPosition(lip.x, lip.y, lip.z);
      for (let i = 0; i < 3; i++) {
        stripes.push(bake(box, world.clone().multiply(M(0, 1.05 + i * 0.48, -5.35 + i * 0.42)), BRASA));
      }
      box.dispose();
    }
  }
  if (humps.length) scene.add(new THREE.Mesh(merge(humps), bone));
  if (stripes.length) {
    const paint = new THREE.Mesh(merge(stripes), new THREE.MeshBasicMaterial({ color: BRASA }));
    paint.name = "franjas-rampa";
    scene.add(paint);
  }

  // Laguna bajo el salto, siempre por debajo del asfalto más bajo de la zona (1,8 m).
  // Es un río de luz: óvalo bajo el salto y un cauce que serpentea hasta el pie del campanario.
  // Una sola malla con ShaderMaterial barato (ruido en UV + tiempo), sin texturas.
  if (plan) {
    const { waterY, shape } = plan;
    const height = terrainHeightField(track, shape, waterY, GROUND_Y, (plan as { hill?: { x: number; z: number; top: number; radius?: number } }).hill ?? { x: spot.x, z: spot.z, top: waterY + 14 });
    const grid = terrainGrid(height);
    const waterGeo = lagoonWaterGeometry(shape, grid, waterY, track);
    const lagoon = new THREE.Mesh(waterGeo, lagoonMaterial());
    for (const chunk of terrainMeshes(height, GROUND_Y, animasTerrainMaterial(), grid)) scene.add(chunk);
    placeTower(height(towerFoot.x, towerFoot.z));
    towerPlaced = true;
    lagoon.renderOrder = 0; // después del cielo (-1): el río lejano queda a más de 230 m, fuera de la cúpula
    lagoon.frustumCulled = false;
    lagoon.name = "laguna";
    const waterMat = lagoon.material as THREE.ShaderMaterial;
    const buf = new THREE.Vector2();
    lagoon.onBeforeRender = (renderer, _scene, camera) => {
      waterMat.uniforms.uTime!.value = segundosEscena();
      // Focal en píxeles del búfer (alto / 2 · cot(fov/2)): convierte los 2 px de espuma a metros de suelo.
      waterMat.uniforms.uFocalPx!.value = (camera.projectionMatrix.elements[5]! * renderer.getDrawingBufferSize(buf).y) / 2;
    };
    scene.add(lagoon);
    scene.add(riverGlow(shape, waterY));

    // Árboles, farolillos y vallas de hueso. `height` es el mismo terreno que se dibuja.
    for (const mesh of createTrees(track, height, (x, z) => lagoonDistance(shape, x, z).d > 8, crestaLike ? 40 : 66, (x, z) => lagoonDistance(shape, x, z).d > 3, def.id === "ribera-de-las-animas" ? 0 : crestaLike ? 8 : 11, (x, z) => {
      const { d, lift } = lagoonDistance(shape, x, z);
      const level = waterY + lift;
      // Dentro del agua con 2 m de margen (el pie del árbol no asoma por la orilla) y con fondo.
      return d < -2 && level - height(x, z) > 0.4 ? level : null;
    }, (x, z) =>
      // El campanario se tiene que ver desde la parrilla y desde la recta de salida: ni árboles de borde ni de agua a < 14 m de esas visuales (ni a < 30 m del pie).
      Math.hypot(x - towerFoot.x, z - towerFoot.z) < 30 || [-16, 20, 60, 100].some((d) => distanceToSegment(x, z, pointAt(track, d), towerFoot) < 14),
      def.id === "laguna-de-las-animas" ? ORILLA_LAGUNA : [],
      def.id === "laguna-de-las-animas", // montículos bajo los árboles del agua (pulido-09)
    )) {
      scene.add(mesh);
      // Copas que dan sombra al agua: las que caen sobre ella o a menos de su radio de la orilla, las 24 más cercanas al centro de la laguna.
      const copas = (mesh.userData.sombras as [number, number, number][] | undefined) ?? [];
      const sobreAgua = copas.filter(([x, z, r]) => lagoonDistance(shape, x, z).d < r * 0.8 && Math.hypot(x - spot.x, z - spot.z) < 400);
      sobreAgua.slice(0, 24).forEach(([x, z, r], i) => (waterMat.uniforms.uCopas!.value as THREE.Vector3[])[i]!.set(x, z, r * 1.0));
    }
    for (const mesh of createRocks(track, height, (x, z) => lagoonDistance(shape, x, z).d > 8)) scene.add(mesh);
    const lanterns = createLanterns(track, height, { x: shape.mid.x, z: shape.mid.z, y: waterY, rx: shape.rx, rz: shape.rz }, 30, def.id === "laguna-de-las-animas" ? LAP_MOVER_LAGUNA : {}, def.id === "laguna-de-las-animas" ? PISTA_MOVER_LAGUNA : {});
    scene.add(lanterns.bodies, lanterns.halos);
    scene.add(createFireflies({ x: shape.mid.x, z: shape.mid.z, y: waterY, rx: shape.rx, rz: shape.rz }, shape.rivers));
    const fences = createFences(track, crestaLike ? 3.8 : 3.4, crestaLike ? 130 : def.id === "laguna-de-las-animas" ? 230 : 150, [[94, 150]]); // + postes a los dos bordes del encuadre de d-laguna; 230 en la Laguna para que entre la curva del Sol Negro (metros 269–449)
    // Los postes de farolillo (Sombra, 480 triángulos) van dentro de la malla de la cuerda de las vallas: una llamada menos.
    if (lanterns.poles) {
      const rope = fences.rope.geometry;
      fences.rope.geometry = merge([rope, lanterns.poles.geometry]);
      rope.dispose();
      lanterns.poles.geometry.dispose();
    }
    scene.add(fences.posts, fences.rope);
  }

  if (def.theme === "desvan") {
    // Sin campanario ni laguna: muebles gigantes de juguete a los lados (una malla por celda de 170 m).
    for (const mesh of desvanScenery(track, def)) scene.add(mesh);
    for (const mesh of desvanLuz(track, def)) scene.add(mesh);
    // Farolillos de papel con halo aditivo (los mismos de la Laguna, instanciados y sin luces): puntos cálidos Brasa/Llama junto a la pista.
    const lanterns = createLanterns(track, () => DESVAN_GROUND_Y, null, 26);
    scene.add(lanterns.bodies, lanterns.halos);
    if (lanterns.poles) scene.add(lanterns.poles);
  } else if (!towerPlaced) placeTower(spot.y);

  const pumpkinMark = def.landmarks?.find((m) => m.kind === "calabaza");
  if (pumpkinMark && clear(track, pumpkinMark.x, pumpkinMark.z, 0)) {
    const y = closestPoint(track, pumpkinMark.x, pumpkinMark.z).y;
    const pumpkin = new THREE.Mesh(new THREE.SphereGeometry(2.2, 14, 10), toonMaterial({ color: BRASA }));
    pumpkin.position.set(pumpkinMark.x, y + 1.6, pumpkinMark.z);
    scene.add(pumpkin);
  }

  const pads = boostMarks(track);
  if (pads) {
    pads.frustumCulled = false;
    scene.add(pads);
  }
  // Turbos de suelo azul/naranja (circuitos que los traen): una sola malla.
  const groundPads = groundBoostMesh(track);
  if (groundPads) scene.add(groundPads);
  // Rampas-mueble (Desván): cuñas de tablones o somier con muebles viejos al borde.
  const furniture = furnitureMesh(track, def.theme);
  if (furniture) scene.add(furniture);
  // Asfalto pintado decorativo (Desván): escapatorias rosa y morada fuera del muro, sin efecto de juego.
  const painted = paintedAsphaltMesh(track, def);
  if (painted) scene.add(painted);
}

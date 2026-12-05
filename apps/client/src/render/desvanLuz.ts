import * as THREE from "three";
import { closestPoint, pointAt, type Track, type TrackDef } from "@derrape/shared";
import { DESVAN_GROUND_Y, sceneryPlacements } from "./desvanProps";

// Suelo y luz grande del Desván. Todo con materiales sin luces (MeshBasic) y shaders pequeños:
// - suelo de tablones de madera con alguna alfombra (1 llamada, sustituye al plano liso casi negro);
// - charcos de agua de luna turquesa (la «laguna» del Desván: #1FA896 → #7FFFE0) con un haz de luz que cae sobre cada uno.

/** Tablones y alfombras en coordenadas de mundo. `hash` y `noise` son los mismos trucos baratos que el asfalto. */
function floorMaterial() {
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vXZ;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvXZ = (modelMatrix * vec4(transformed, 1.0)).xz;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec2 vXZ;
float fh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float fn(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(fh(i), fh(i + vec2(1.0, 0.0)), f.x), mix(fh(i + vec2(0.0, 1.0)), fh(i + vec2(1.0, 1.0)), f.x), f.y);
}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
{
  // Tablones de 3 m de ancho y 16 m de largo, a tresbolillo; juntas oscuras y veta larga.
  float row = floor(vXZ.x / 3.0);
  float along = vXZ.y / 16.0 + fh(vec2(row, 3.0)) * 7.0;
  float col = floor(along);
  float tone = fh(vec2(row, col));
  vec3 wood = mix(vec3(0.17, 0.115, 0.235), vec3(0.30, 0.20, 0.31), tone);
  wood *= 0.92 + 0.16 * fn(vec2(vXZ.x * 1.9, vXZ.y * 0.09 + row));
  float aa = max(fwidth(vXZ.x), fwidth(vXZ.y));
  float seamX = 1.0 - smoothstep(0.05, 0.12 + aa, min(fract(vXZ.x / 3.0), 1.0 - fract(vXZ.x / 3.0)) * 3.0);
  float seamY = 1.0 - smoothstep(0.05, 0.14 + aa * 0.6, min(fract(along), 1.0 - fract(along)) * 16.0);
  wood *= 1.0 - 0.55 * max(seamX, seamY);
  // Alfombras: cada celda de 220 m tiene, a veces, una de 120 × 80 con orla crema y banda rosa.
  vec2 cell = floor(vXZ / 220.0);
  vec2 loc = vXZ - (cell + 0.5) * 220.0;
  vec2 q = abs(loc + (vec2(fh(cell + 1.3), fh(cell + 8.1)) - 0.5) * 40.0);
  float inRug = step(0.5, fh(cell + 4.7)) * step(q.x, 60.0) * step(q.y, 40.0);
  float edgeD = min(60.0 - q.x, 40.0 - q.y);
  vec3 rug = vec3(0.30, 0.20, 0.52);
  rug = mix(rug, vec3(0.50, 0.24, 0.40), step(3.0, edgeD) * step(edgeD, 7.0));
  rug = mix(rug, vec3(0.52, 0.45, 0.40), step(8.0, edgeD) * step(edgeD, 9.2));
  rug *= 0.9 + 0.2 * fn(vXZ * 0.35);
  diffuseColor.rgb = mix(wood, rug, inRug);
}`,
      );
  };
  return mat;
}

/** Radio de los charcos (m) y puntos de la pista donde se busca sitio para ellos. El de 720 queda delante de la cámara de las eses (captura b). */
const POOL_R = 40;
const POOL_AT = [60, 260, 640, 720, 1000, 1450];

export interface Pool {
  x: number;
  z: number;
  radius: number;
}

/** Sitio para los charcos: fuera del muro (+ radio + 3 m), sin pisar muebles ni asfalto pintado. Determinista y sin Three.js. */
export function poolPlacements(track: Track, def: TrackDef): Pool[] {
  const furniture = sceneryPlacements(track, def);
  const out: Pool[] = [];
  for (const d of POOL_AT) {
    if (d >= track.length) continue;
    const on = pointAt(track, d, 0);
    let found: Pool | null = null;
    for (let off = 30; off <= 120 && !found; off += 6) {
      for (const side of [1, -1]) {
        const p = pointAt(track, d, side * (on.width / 2 + track.verge + off));
        const c = closestPoint(track, p.x, p.z);
        if (Math.abs(c.lateral) < c.width / 2 + track.verge + POOL_R + 3) continue;
        if (furniture.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < o.radius + POOL_R + 2)) continue;
        if (out.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < o.radius + POOL_R + 4)) continue;
        found = { x: p.x, z: p.z, radius: POOL_R };
        break;
      }
    }
    if (found) out.push(found);
  }
  return out;
}

/** Charco: disco con el centro claro y la orilla turquesa. Un haz de luna aditivo cae sobre él. */
function poolMeshes(pools: Pool[]): THREE.Mesh[] {
  const water: number[] = [];
  const waterCol: number[] = [];
  const shaft: number[] = [];
  const shaftCol: number[] = [];
  const deep = new THREE.Color(0x1fa896);
  const mid = new THREE.Color(0x3ff2c8);
  const light = new THREE.Color(0x7fffe0);
  const push = (arr: number[], ...v: number[]) => arr.push(...v);
  const SEG = 28;
  const y = DESVAN_GROUND_Y + 0.12;
  for (const p of pools) {
    // Tres anillos: orilla, medio, centro (los tres escalones del agua de la Laguna).
    const rings: [number, THREE.Color][] = [[1, deep], [0.72, mid], [0.4, light]];
    rings.forEach(([k, c], i) => {
      const r = p.radius * k;
      const yy = y + i * 0.02;
      for (let s = 0; s < SEG; s++) {
        const a0 = (s / SEG) * Math.PI * 2;
        const a1 = ((s + 1) / SEG) * Math.PI * 2;
        push(water, p.x, yy, p.z, p.x + Math.cos(a0) * r, yy, p.z + Math.sin(a0) * r, p.x + Math.cos(a1) * r, yy, p.z + Math.sin(a1) * r);
        for (let v = 0; v < 3; v++) push(waterCol, c.r, c.g, c.b);
      }
    });
    // Haz de luz: tronco de cono abierto de 95 m, fuerte abajo y apagado arriba.
    const H = 95;
    const r0 = p.radius * 0.6;
    const r1 = p.radius * 0.4;
    for (let s = 0; s < SEG; s++) {
      const a0 = (s / SEG) * Math.PI * 2;
      const a1 = ((s + 1) / SEG) * Math.PI * 2;
      const b = (a: number, r: number, h: number): [number, number, number] => [p.x + Math.cos(a) * r, y + h, p.z + Math.sin(a) * r];
      const q = [b(a0, r0, 0), b(a1, r0, 0), b(a1, r1, H), b(a0, r0, 0), b(a1, r1, H), b(a0, r1, H)];
      q.forEach((v, i) => {
        push(shaft, ...v);
        const top = i === 2 || i === 4 || i === 5;
        push(shaftCol, 0.12, 0.95, 0.78, top ? 0.04 : 0.42);
      });
    }
  }
  const mk = (pos: number[], col: number[], itemSize: number, mat: THREE.Material, name: string) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, itemSize));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.frustumCulled = false;
    return mesh;
  };
  const a = mk(water, waterCol, 3, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }), "desvan-charcos");
  const b = mk(
    shaft,
    shaftCol,
    4,
    new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, fog: false }),
    "desvan-haces",
  );
  b.renderOrder = 1;
  return [a, b];
}

/** Suelo de tablones + charcos de luna. 3 mallas en total. */
export function desvanLuz(track: Track, def: TrackDef): THREE.Mesh[] {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), floorMaterial());
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = DESVAN_GROUND_Y + 0.05;
  floor.name = "desvan-suelo";
  return [floor, ...poolMeshes(poolPlacements(track, def))];
}

// Auditoría de una escena de carrera sin WebGL: mallas/geometrías duplicadas, materiales equivalentes y superficies coplanares solapadas.
// Uso: npx tsx scripts/auditar-escena.ts laguna-de-las-animas ribera-de-las-animas
import * as THREE from "three";
import { TRACKS, buildTrackFromDef } from "@derrape/shared";
import { THEMES } from "../apps/client/src/render/themes";
import { createTrackMesh } from "../apps/client/src/render/trackMesh";
import { createGradientSky } from "../apps/client/src/render/sky";
import { setTreeBatching } from "../apps/client/src/render/animasProps";

setTreeBatching(true);
const g = globalThis as { document?: unknown };
if (!g.document) {
  g.document = {
    createElement() {
      return {
        width: 64,
        height: 64,
        getContext() {
          const grad = { addColorStop() {} };
          const state: Record<string, unknown> = { createRadialGradient: () => grad, createLinearGradient: () => grad, measureText: () => ({ width: 1 }) };
          return new Proxy(state, { get: (t, k: string) => (k in t ? t[k] : () => {}), set: (t, k: string, v) => ((t[k] = v), true) });
        },
      };
    },
  };
}

function hashGeo(geo: THREE.BufferGeometry) {
  const pos = geo.getAttribute("position");
  let h = 2166136261;
  const step = Math.max(1, Math.floor(pos.count / 400));
  for (let i = 0; i < pos.count; i += step) for (const v of [pos.getX(i), pos.getY(i), pos.getZ(i)]) h = Math.imul(h ^ Math.round(v * 100), 16777619);
  return `${pos.count}:${geo.index?.count ?? 0}:${h >>> 0}`;
}

for (const id of process.argv.slice(2)) {
  const def = await TRACKS.find((t) => t.id === id)!.load();
  const track = buildTrackFromDef(def);
  const theme = THEMES[def.theme];
  const scene = new THREE.Scene();
  scene.add(createGradientSky(theme.sky, theme.skyHorizon ?? theme.horizon, 230));
  scene.add(createTrackMesh(track, theme.track));
  theme.decorate(scene, track, def);
  scene.updateMatrixWorld(true);

  const meshes: THREE.Mesh[] = [];
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry && (m.isMesh || (m as unknown as THREE.Points).isPoints)) meshes.push(m);
  });
  console.log(`\n=== ${id} (${def.theme}) · ${meshes.length} mallas ===`);

  // 1. Mallas con la misma geometría (contenido) y la misma matriz de mundo.
  const seen = new Map<string, THREE.Mesh>();
  for (const m of meshes) {
    const inst = m as THREE.InstancedMesh;
    const im = inst.isInstancedMesh ? Array.from(inst.instanceMatrix.array.slice(0, 48)).map((e) => e.toFixed(2)).join(",") : "";
    const key = `${im}|${hashGeo(m.geometry)}|${m.matrixWorld.elements.map((e) => e.toFixed(3)).join(",")}|${(m as THREE.InstancedMesh).count ?? 1}`;
    const prev = seen.get(key);
    if (prev) console.log(`DUPLICADA: "${m.name}" y "${prev.name}" (${m.geometry.type}, ${m.geometry.getAttribute("position").count} vértices)`);
    else seen.set(key, m);
  }

  // 2. Materiales: mismo tipo, color, emisivo, mapa de degradado y shader, pero instancias distintas.
  const mats = new Map<string, Set<THREE.Material>>();
  const quien = new Map<THREE.Material, string[]>();
  for (const m of meshes) {
    for (const mat of [m.material].flat() as THREE.Material[]) {
      const a = mat as THREE.MeshToonMaterial & THREE.ShaderMaterial;
      const key = [a.type, a.color?.getHex?.(), a.emissive?.getHex?.(), a.emissiveIntensity, a.vertexColors, a.transparent, a.opacity, a.side, a.blending, a.depthWrite, a.gradientMap?.uuid, a.onBeforeCompile?.toString().length, a.fragmentShader?.length].join("|");
      quien.set(mat, [...(quien.get(mat) ?? []), m.name || m.geometry.type]);
      if (!mats.has(key)) mats.set(key, new Set());
      mats.get(key)!.add(mat);
    }
  }
  const total = new Set(meshes.flatMap((m) => [m.material].flat())).size;
  console.log(`materiales: ${total} instancias, ${mats.size} distintos por propiedades`);
  for (const [key, set] of mats) if (set.size > 1) console.log(`  MATERIAL REPETIDO x${set.size}: ${key.slice(0, 60)} · ${[...set].map((x) => quien.get(x)!.join("+")).join(" | ")}`);

  // 3. Superficies casi horizontales solapadas en la misma altura (z-fighting): cajas de cada malla, misma Y de techo a <2 cm.
  const boxes = meshes
    .filter((m) => m.name !== "cielo" && !(m as THREE.InstancedMesh).isInstancedMesh && m.geometry.getAttribute("position").count > 4)
    .map((m) => {
      m.geometry.computeBoundingBox();
      return { m, b: m.geometry.boundingBox!.clone().applyMatrix4(m.matrixWorld) };
    });
  let pares = 0;
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i]!, b = boxes[j]!;
      if (a.m.material === b.m.material) continue;
      const flat = (x: THREE.Box3) => x.max.y - x.min.y < 0.3;
      if (!flat(a.b) || !flat(b.b)) continue;
      const inter = a.b.clone().intersect(b.b);
      if (inter.isEmpty()) continue;
      const dy = Math.abs((a.b.max.y + a.b.min.y) / 2 - (b.b.max.y + b.b.min.y) / 2);
      if (dy < 0.02) { pares++; console.log(`COPLANAR: "${a.m.name}" y "${b.m.name}" (Δy ${dy.toFixed(3)} m)`); }
    }
  console.log(`pares planos coincidentes: ${pares}`);
  const nombres = meshes.map((m) => m.name || m.geometry.type);
  const cuenta: Record<string, number> = {};
  for (const n of nombres) cuenta[n] = (cuenta[n] ?? 0) + 1;
  console.log("por nombre/tipo:", JSON.stringify(cuenta));
}

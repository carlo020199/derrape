// Sonda del lado del lago (C7, pulido-06): con la cámara de carrera de cada toma, lanza rayos por la banda derecha (15 % de ancho,
// 40–60 % de alto) y por la izquierda y escribe dónde cortan el terreno/agua, en metros de pista (d, lateral) y en mundo.
// Uso: npx tsx scripts/sonda-lado-lago.ts
import * as THREE from "three";
import { TRACKS, buildTrackFromDef, pointAt, closestPoint } from "@derrape/shared";
import { THEMES } from "../apps/client/src/render/themes";
import { createTrackMesh } from "../apps/client/src/render/trackMesh";
import { createGradientSky } from "../apps/client/src/render/sky";
import { CAMERA, placeChase } from "../apps/client/src/render/chaseCamera";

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
const TOMAS: [string, [number, number, number]][] = [
  ["a-salida", [-16, 0, 0]],
  ["b-recta-campanario", [80, -7, -10]],
  ["d-laguna", [230, 0, -25]],
  ["f-derrape", [14, 0, 0]],
];
const def = await TRACKS.find((t) => t.id === "laguna-de-las-animas")!.load();
const track = buildTrackFromDef(def);
const scene = new THREE.Scene();
scene.add(createGradientSky(THEMES[def.theme].sky, THEMES[def.theme].skyHorizon ?? THEMES[def.theme].horizon, 230));
scene.add(createTrackMesh(track, THEMES[def.theme].track));
THEMES[def.theme].decorate(scene, track, def);
scene.updateMatrixWorld(true);
const names = new Set<string>();
scene.children.forEach((c) => names.add(c.name || c.type));
console.error([...names].join(" | "));
const suelo: THREE.Object3D[] = scene.children.filter((c) => /laguna|terreno|ground|chunk/i.test(c.name));
console.error("suelo:", suelo.length, suelo.map((s) => s.name).slice(0, 5));
const ray = new THREE.Raycaster();
const closestD = (c: { distance?: number; d?: number }) => (c.d ?? c.distance ?? NaN).toFixed(0);
for (const [name, t] of TOMAS) {
  const p = pointAt(track, t[0], t[1]);
  const cam = new THREE.PerspectiveCamera(CAMERA.baseFov + (track.relief ? CAMERA.reliefPortraitExtraFov : CAMERA.portraitExtraFov), 390 / 844, 0.1, 260);
  placeChase(cam, p.x, p.y, p.z, p.heading + (t[2] * Math.PI) / 180, track.relief);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
  console.log(`# ${name} cámara`, cam.position.toArray().map((v) => +v.toFixed(1)));
  const PIX: [number, number][] = process.env.PIX ? process.env.PIX.split(";").map((q) => q.split(",").map(Number) as [number, number]) : [[0.93, 0.4], [0.93, 0.5], [0.93, 0.6], [0.99, 0.5], [0.07, 0.5]];
  for (const [sx, sy] of PIX) {
    ray.setFromCamera(new THREE.Vector2(sx * 2 - 1, 1 - sy * 2), cam);
    const hit = ray.intersectObjects(suelo, true)[0];
    if (!hit) {
      console.log(`  (${sx},${sy}) sin corte`);
      continue;
    }
    const c = closestPoint(track, hit.point.x, hit.point.z);
    console.log(`  (${sx},${sy}) ${hit.object.name} dist ${hit.distance.toFixed(1)} mundo ${hit.point.toArray().map((v) => +v.toFixed(1))} pista d=${closestD(c)} lat=${c.lateral.toFixed(1)}`);
  }
}

// Comprobación: qué árboles de ORILLA_LAGUNA cruzan la banda lateral (15 %, 40–60 % de alto) en cada toma.
import { ORILLA_LAGUNA } from "../apps/client/src/render/animasProps";
const ALTO = [11, 8.3, 5.1];
const RADIO = [4.3, 3.1, 3];
const COPA_Y = [8.2, 6, 3.5]; // altura del centro de la copa a escala 1
for (const [name, t] of TOMAS) {
  const p = pointAt(track, t[0], t[1]);
  const cam = new THREE.PerspectiveCamera(CAMERA.baseFov + (track.relief ? CAMERA.reliefPortraitExtraFov : CAMERA.portraitExtraFov), 390 / 844, 0.1, 260);
  placeChase(cam, p.x, p.y, p.z, p.heading + (t[2] * Math.PI) / 180, track.relief);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
  const dentro: string[] = [];
  for (const [d, lat, model, s] of ORILLA_LAGUNA) {
    const at = pointAt(track, d, lat);
    ray.set(new THREE.Vector3(at.x, 200, at.z), new THREE.Vector3(0, -1, 0));
    const hit = ray.intersectObjects(suelo, true)[0];
    const y0 = hit ? hit.point.y - 0.5 : at.y - 6;
    const scr = (y: number, dx = 0) => {
      const v = new THREE.Vector3(at.x, y0 + y * s, at.z).project(cam);
      return { x: (v.x + 1) / 2 + dx, y: (1 - v.y) / 2, z: v.z };
    };
    let lado = "";
    // Eje del árbol (pie → copa) y bordes laterales de la copa.
    for (let h = 0; h <= ALTO[model]! + 1; h += 0.5) {
      const c = scr(h);
      if (c.z > 1 || c.z < -1) continue;
      const w = h > COPA_Y[model]! - 1 ? ((RADIO[model]! * s) / (2 * 0.361 * 1)) : 0; // sin usar: ancho aproximado abajo
      void w;
      if (c.y >= 0.2 && c.y <= 0.6) {
        if (c.x >= 0.85 && c.x <= 1.05) lado = "D";
        else if (c.x <= 0.15 && c.x >= -0.05 && (c.y <= 0.6)) lado = "I";
      }
    }
    const base = scr(0), top = scr(ALTO[model]!);
    if (process.env.TODOS && !lado) dentro.push(`·:d${d}/${lat} m${model} s${s} base(${base.x.toFixed(2)},${base.y.toFixed(2)}) copa(${top.x.toFixed(2)},${top.y.toFixed(2)})`);
    if (lado) dentro.push(`${lado}:d${d}/${lat} m${model} s${s} base(${base.x.toFixed(2)},${base.y.toFixed(2)}) copa(${top.x.toFixed(2)},${top.y.toFixed(2)})`);
  }
  console.log(`## ${name}: ${dentro.length} árboles cruzan la banda\n   ` + dentro.join("\n   "));
}

// Farolillos grandes (escala ≥ 4) en pantalla, con la familia de la que salen (`src`), para moverlos sin que la copa de un árbol de orilla los corte.
const farolillos = scene.getObjectByName("farolillos") as THREE.Object3D & { userData: { spots: { x: number; y: number; z: number; scale: number; src: string }[] } };
for (const [name, t] of TOMAS) {
  const p = pointAt(track, t[0], t[1]);
  const cam = new THREE.PerspectiveCamera(CAMERA.baseFov + (track.relief ? CAMERA.reliefPortraitExtraFov : CAMERA.portraitExtraFov), 390 / 844, 0.1, 260);
  placeChase(cam, p.x, p.y, p.z, p.heading + (t[2] * Math.PI) / 180, track.relief);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
  const f: string[] = [];
  for (const s of farolillos.userData.spots) {
    if (s.scale < (process.env.ESC ? Number(process.env.ESC) : 4)) continue;
    const v = new THREE.Vector3(s.x, s.y, s.z).project(cam);
    if (v.z < 1 && v.z > -1 && v.x > -1.2 && v.x < 1.2 && v.y > -1 && v.y < 1.2) f.push(`${s.src} s${s.scale.toFixed(1)} a ${cam.position.distanceTo(new THREE.Vector3(s.x, s.y, s.z)).toFixed(0)} m → x ${((v.x + 1) / 2).toFixed(2)} y ${((1 - v.y) / 2).toFixed(2)}`);
  }
  console.log(`## farolillos grandes en ${name}\n   ` + f.join("\n   "));
}

// Vector mundo (x, z) de «1 m hacia la izquierda de la pantalla» de cada toma (para desplazar un farolillo hacia el centro).
for (const [name, t] of TOMAS) {
  const p = pointAt(track, t[0], t[1]);
  const cam = new THREE.PerspectiveCamera(CAMERA.baseFov + (track.relief ? CAMERA.reliefPortraitExtraFov : CAMERA.portraitExtraFov), 390 / 844, 0.1, 260);
  placeChase(cam, p.x, p.y, p.z, p.heading + (t[2] * Math.PI) / 180, track.relief);
  cam.updateMatrixWorld(true);
  const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
  console.log(`izquierda ${name}: dx ${(-r.x).toFixed(3)} dz ${(-r.z).toFixed(3)}`);
}

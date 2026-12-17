// Cuenta llamadas de dibujo y triángulos de una carrera en la parrilla.
// Misma regla que el renderer: un objeto entra entero si su esfera toca el frustum
// (un InstancedMesh no descarta instancias sueltas; un BatchedMesh sí, instancia a instancia, y cuenta una llamada).
// Sin WebGL: el canvas se simula. SIN_MULTIDRAW=1 (o ARBOLES=celdas) mide el camino de un navegador sin WEBGL_multi_draw:
// los árboles como una InstancedMesh recortada por modelo, sin BatchedMesh (es lo que hace el cliente con ?multidraw=0).
// ARBOLES=celdas mide el camino anterior de ese caso: InstancedMesh por celdas de 150–300 m.
// TOMAS=1 mide además las tomas a-d y de vuelta (e-frontal usa otra cámara y no entra) de la Laguna con la cámara de carrera (como ?foto=metros,lateral,giro) y
// escribe la fila `peorToma`: es el peor encuadre real, la parrilla no lo es.
// PILOTO=calavera-chispas pone a ese piloto (con su coche) en cabeza de la parrilla; por defecto, Lía.
// KARTS=4 npm run medir mide con 4 karts en la parrilla (por defecto 8).

import * as THREE from "three";
import { TRACKS, buildTrackFromDef, gridPose, pointAt } from "@derrape/shared";
import { createKartModel } from "../apps/client/src/render/kartModel";
import { THEMES } from "../apps/client/src/render/themes";
import { createTrackMesh } from "../apps/client/src/render/trackMesh";
import { createGradientSky } from "../apps/client/src/render/sky";
import { BlobShadows } from "../apps/client/src/render/blobShadow";
import { Fire } from "../apps/client/src/render/flames";
import { ItemsView } from "../apps/client/src/render/itemsView";
import { createItemBoxes } from "@derrape/shared";
import { CAMERA, placeChase } from "../apps/client/src/render/chaseCamera";
import { cullInstances, setTreeBatching, setTreeFallback } from "../apps/client/src/render/animasProps";

// Sin WebGL no se puede detectar WEBGL_multi_draw: se fuerza el camino que usará un navegador que la tenga.
const sinMultiDraw = process.env.SIN_MULTIDRAW === "1" || process.env.ARBOLES === "celdas";
setTreeBatching(!sinMultiDraw);
setTreeFallback(process.env.ARBOLES === "celdas" ? "celdas" : "recortados");

const g = globalThis as { document?: unknown };
if (!g.document) {
  g.document = {
    createElement() {
      return {
        width: 64,
        height: 64,
        getContext() {
          const grad = { addColorStop() {} };
          // Cualquier método de dibujo es un no-op (arc, stroke, roundRect…): solo se mide la geometría.
          const state: Record<string, unknown> = { createRadialGradient: () => grad, createLinearGradient: () => grad, measureText: () => ({ width: 1 }) };
          return new Proxy(state, {
            get: (t, k: string) => (k in t ? t[k] : () => {}),
            set: (t, k: string, v) => ((t[k] = v), true),
          });
        },
      };
    },
  };
}

function trisOf(geo: THREE.BufferGeometry) {
  const pos = geo.getAttribute("position");
  if (!pos) return 0;
  return geo.index ? geo.index.count / 3 : pos.count / 3;
}

function count(scene: THREE.Scene, camera: THREE.Camera) {
  camera.updateMatrixWorld(true);
  scene.updateMatrixWorld(true);
  const frustum = new THREE.Frustum();
  frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  let calls = 0;
  let triangles = 0;
  const kinds: Record<string, number> = {};
  const callKinds: Record<string, number> = {};
  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.geometry) return;
    for (let p: THREE.Object3D | null = mesh; p; p = p.parent) if (!p.visible) return;
    const batched = mesh as THREE.BatchedMesh;
    if (batched.isBatchedMesh && batched.perObjectFrustumCulled) {
      // Misma prueba que BatchedMesh.onBeforeRender: esfera de cada instancia contra el frustum, en coordenadas de mundo.
      let tris = 0;
      const sphere = new THREE.Sphere();
      const m = new THREE.Matrix4();
      const range: { count?: number } = {};
      for (let i = 0; i < batched.instanceCount; i++) {
        if (!batched.getVisibleAt(i)) continue;
        const gid = batched.getGeometryIdAt(i);
        batched.getMatrixAt(i, m);
        batched.getBoundingSphereAt(gid, sphere)!.applyMatrix4(m).applyMatrix4(batched.matrixWorld);
        if (!frustum.intersectsSphere(sphere)) continue;
        batched.getGeometryRangeAt(gid, range);
        tris += range.count! / 3;
      }
      if (tris === 0) return; // multi-draw sin instancias visibles: no hay llamada
      calls++;
      callKinds[mesh.name || "batched"] = (callKinds[mesh.name || "batched"] ?? 0) + 1;
      triangles += tris;
      kinds[mesh.name || "batched"] = (kinds[mesh.name || "batched"] ?? 0) + tris;
      return;
    }
    if (!(mesh as THREE.InstancedMesh).isInstancedMesh && !mesh.isMesh && !(mesh as unknown as THREE.Points).isPoints) return;
    // Árboles recortados: el cliente descarta instancias en onBeforeRender; aquí se aplica la misma función con la cámara de la medida.
    if ((mesh as THREE.InstancedMesh).isInstancedMesh && mesh.userData.recortados && cullInstances(mesh as THREE.InstancedMesh, camera) === 0) return;
    // Mallas largas recortadas por celdas (cuerda de las vallas, línea Espectro): se aplica el mismo descarte con la cámara de la medida.
    const celdas = mesh.userData.celdas as { cull(camera: THREE.Camera): number } | undefined;
    if (celdas && celdas.cull(camera) === 0) return;
    if (mesh.frustumCulled !== false) {
      const inst = mesh as THREE.InstancedMesh;
      if (inst.isInstancedMesh) inst.computeBoundingSphere();
      else if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
      const sphere = (inst.isInstancedMesh ? inst.boundingSphere : mesh.geometry.boundingSphere)!.clone();
      sphere.applyMatrix4(mesh.matrixWorld);
      if (!frustum.intersectsSphere(sphere)) return;
    }
    calls++;
    callKinds[mesh.name || mesh.geometry.type || mesh.type] = (callKinds[mesh.name || mesh.geometry.type || mesh.type] ?? 0) + 1;
    const n = (mesh as THREE.InstancedMesh).isInstancedMesh ? (mesh as THREE.InstancedMesh).count : 1;
    const t = celdas ? celdas.cull(camera) : trisOf(mesh.geometry) * n;
    triangles += t;
    const key = mesh.name || mesh.geometry.type || mesh.type;
    kinds[key] = (kinds[key] ?? 0) + t;
  });
  return { calls, triangles: Math.round(triangles), kinds, callKinds };
}

const lead = process.env.PILOTO === "calavera-chispas";
const karts = [
  lead ? ["calavera-chispas", "medianoche", 0x2e86de] : ["lia", "hueso", 0xff6a1f],
  lead ? ["lia", "hueso", 0xff6a1f] : ["calavera-chispas", "medianoche", 0x2e86de],
  ["lia", "hueso", 0xffd23f],
  ["tocho", "tanque", 0x2ecc71],
  ["nonna-pina", "furgo", 0x9b5de5],
  ["calavera-chispas", "medianoche", 0xe63946],
  ["kiko", "mosquito", 0x00b4d8],
  ["toni", "grillo", 0xf472b6],
] as const;

// Mismas posiciones que SHOTS_BASE y SHOTS_VUELTA de capturas-release.ts (metros, lateral, giro en grados).
const TOMAS: [string, [number, number, number]][] = [
  ["a-salida", [-16, 0, 0]],
  ["b-recta-campanario", [80, -7, -18]],
  ["c-curva-valla", [330, 0, 0]],
  ["d-laguna", [230, 0, -25]],
  ["b-eje", [60, 0, 0]],
  ["d-eje", [230, 0, 0]],
  ["vuelta-25", [471, 0, 0]],
  ["vuelta-55", [1037, 0, 0]],
  ["vuelta-82", [1546, 0, 0]],
];

// Encuadres de f-derrape y g-derrape-cerca (SHOTS_BASE de capturas-release.ts), con los 7 karts restantes delante y detrás del líder; cuenta la peor de las dos colocaciones.
const TOMAS_DERRAPE: [string, [number, number, number], Encuadre][] = [
  ["f-derrape (otros delante)", [14, 0, 0], { derrape: 1, lado: 1 }],
  ["f-derrape (otros detrás)", [14, 0, 0], { derrape: 1, lado: -1 }],
  ["g-derrape-cerca (otros delante)", [14, 0, 0], { derrape: 1, vista: [5.2, 2.2, 180], lado: 1 }],
  ["g-derrape-cerca (otros detrás)", [14, 0, 0], { derrape: 1, vista: [5.2, 2.2, 180], lado: -1 }],
];

// Opciones de encuadre para las tomas f y g de capturas-release.ts (derrape=1 y vista=k,distancia,altura,giro):
// `derrape` gira la cámara de persecución `driftOrbit` hacia fuera (como ChaseCamera con driftCamDir); `vista` pone la cámara delante del kart mirando a su cabeza;
// `lado` = 1 pone los otros 7 karts delante del líder y -1 detrás (en g la cámara mira hacia atrás, así que son los de detrás los que se ven).
interface Encuadre {
  derrape?: number;
  vista?: [number, number, number];
  lado?: 1 | -1;
}

async function one(id: string, toma?: [number, number, number], enc: Encuadre = {}) {
  const entry = TRACKS.find((t) => t.id === id)!;
  const def = await entry.load();
  const track = buildTrackFromDef(def);
  const theme = THEMES[def.theme];
  const scene = new THREE.Scene();
  scene.add(createGradientSky(theme.sky, theme.skyHorizon ?? theme.horizon, 230));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshBasicMaterial());
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  scene.add(createTrackMesh(track, theme.track));
  theme.decorate(scene, track, def);
  new BlobShadows(scene);
  const pose = toma ? { ...pointAt(track, toma[0], toma[1]), heading: pointAt(track, toma[0], toma[1]).heading + (toma[2] * Math.PI) / 180 } : gridPose(track, 0);
  const cam = new THREE.PerspectiveCamera(CAMERA.baseFov + (track.relief ? CAMERA.reliefPortraitExtraFov : CAMERA.portraitExtraFov), 390 / 844, 0.1, 260);
  // Misma cámara que la carrera (ChaseCamera): centrada detrás del kart, en el plano de su rumbo.
  placeChase(cam, pose.x, pose.y, pose.z, pose.heading + Math.sign(enc.derrape ?? 0) * CAMERA.driftOrbit, track.relief);
  if (enc.vista) {
    const a = pose.heading + (enc.vista[2] * Math.PI) / 180;
    cam.position.set(pose.x + Math.sin(a) * enc.vista[0], pose.y + enc.vista[1], pose.z + Math.cos(a) * enc.vista[0]);
    cam.lookAt(pose.x, pose.y + 1.15, pose.z);
  }
  cam.updateProjectionMatrix();
  const models: ReturnType<typeof createKartModel>[] = [];
  for (let i = 0; i < Math.min(karts.length, Number(process.env.KARTS ?? karts.length)); i++) {
    const [c, k, color] = karts[i] ?? karts[0]!;
    const model = createKartModel(color, c, k);
    // Delante de la cámara, como en una carrera: si no, la parrilla queda a la espalda y no cuenta.
    const lateral = (i % 2 === 0 ? 1 : -1) * 1.6;
    const ahead = toma && i === 0 ? pose : enc.lado && toma ? pointAt(track, toma[0] + enc.lado * (5 + (i - 1) * 5), lateral) : pointAt(track, 8 + i * 6, lateral);
    model.root.position.set(ahead.x, ahead.y, ahead.z);
    model.root.rotation.y = ahead.heading;
    scene.add(model.root);
    models.push(model);
  }
  // Como en el juego (`isNearDetail` en raceSession.ts): el más cercano a < 15 m; los demás solo a < 8 m y hasta 3 en total.
  const byDist = [...models].sort((p, q) => cam.position.distanceTo(p.root.position) - cam.position.distanceTo(q.root.position));
  byDist.forEach((model, rank) => {
    const d = cam.position.distanceTo(model.root.position);
    model.setDetail(d < 15 && (rank === 0 || (d < 8 && rank < 3)));
  });
  const fire = new Fire(scene);
  fire.begin();
  fire.end(0.016);
  const world = { track, karts: [], boxes: createItemBoxes(track, def.itemRows, 4), oils: [], rockets: [], random: Math.random };
  scene.add(new ItemsView(world as never).group);
  const sky = scene.getObjectByName("cielo");
  if (sky) sky.position.copy(cam.position);
  return { id, theme: def.theme, ...count(scene, cam) };
}

const ids = TRACKS.map((t) => t.id);
const rows = [];
for (const id of ids) rows.push(await one(id));
console.log(JSON.stringify(rows, null, 2));

if (process.env.TOMAS === "1") {
  const tomas = [];
  // METROS=-16,200,700 (con CIRCUITO=<id>) mide esas posiciones en el eje en vez de las tomas fijas de la Laguna.
  const tomasAMedir: [string, [number, number, number]][] = process.env.METROS ? process.env.METROS.split(",").map((m) => [`m${m}`, [Number(m), 0, 0]]) : TOMAS;
  for (const [name, t] of tomasAMedir) {
    const { calls, triangles, callKinds, kinds } = await one(process.env.CIRCUITO ?? "laguna-de-las-animas", t);
    tomas.push({ toma: name, calls, triangles, callKinds, kinds });
  }
  if (!process.env.METROS) {
    for (const [name, t, enc] of TOMAS_DERRAPE) {
      const { calls, triangles, callKinds, kinds } = await one(process.env.CIRCUITO ?? "laguna-de-las-animas", t, enc);
      tomas.push({ toma: name, calls, triangles, callKinds, kinds });
    }
  }
  const peor = tomas.reduce((a, b) => (b.triangles > a.triangles ? b : a));
  const peorCalls = tomas.reduce((a, b) => (b.calls > a.calls ? b : a));
  // Presupuesto del release: ≤ 60 llamadas y ≤ 95 000 triángulos con margen ≥ 5 % (o sea ≤ 57 y ≤ 90 250).
  const margen = { llamadas: 1 - peorCalls.calls / 60, triangulos: 1 - peor.triangles / 95000 };
  console.log(JSON.stringify({ tomasLaguna: tomas, peorToma: peor, peorLlamadas: { toma: peorCalls.toma, calls: peorCalls.calls }, margen }, null, 2));
}

// BARRIDO=<id circuito>: mide cada 40 m de la vuelta (8 karts delante de la cámara) y escribe la peor toma en llamadas y en triángulos.
if (process.env.BARRIDO) {
  const id = process.env.BARRIDO;
  const largo = buildTrackFromDef(await TRACKS.find((t) => t.id === id)!.load()).length;
  const tomas: { d: number; calls: number; triangles: number; kinds?: Record<string, number> }[] = [];
  for (let d = Number(process.env.DESDE ?? -16); d < Math.min(largo, Number(process.env.HASTA ?? Infinity)); d += 40) {
    const { calls, triangles, kinds } = await one(id, [d, 0, 0]);
    tomas.push({ d, calls, triangles, kinds });
  }
  const peorTri = tomas.reduce((a, b) => (b.triangles > a.triangles ? b : a));
  const peorCalls = tomas.reduce((a, b) => (b.calls > a.calls ? b : a));
  console.log(JSON.stringify({ barrido: id, tomas: tomas.length, peorTri, peorCalls }, null, 2));
}

// Piloto + coche: triángulos de cerca (sin contorno) y lejos (modelo barato), peor pareja del catálogo.
{
  const { CHARACTERS, KARTS } = await import("@derrape/shared");
  const tris = (m: ReturnType<typeof createKartModel>) => {
    let n = 0;
    m.root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      let p: THREE.Object3D | null = o;
      let visible = true;
      while (p) {
        if (!p.visible) visible = false;
        p = p.parent;
      }
      if (mesh.isMesh && mesh.name !== "contorno" && mesh !== m.shield && visible) n += trisOf(mesh.geometry);
    });
    return n;
  };
  let near = { n: 0, par: "" };
  let far = { n: 0, par: "" };
  const pairs: Record<string, { cerca: number; lejos: number }> = {};
  for (const c of CHARACTERS) {
    for (const k of KARTS) {
      const m = createKartModel(0xff6a1f, c.id, k.id);
      m.setDetail(true);
      const cerca = tris(m);
      m.setDetail(false);
      const lejos = tris(m);
      if (cerca > near.n) near = { n: cerca, par: `${c.id}+${k.id}` };
      if (lejos > far.n) far = { n: lejos, par: `${c.id}+${k.id}` };
      if ((c.id === "lia" && k.id === "hueso") || (c.id === "calavera-chispas" && k.id === "medianoche")) pairs[`${c.id}+${k.id}`] = { cerca, lejos };
    }
  }
  console.log(JSON.stringify({ pilotoYkart: { parejaMaxCerca: near, parejaMaxLejos: far, release1: pairs } }, null, 2));
}

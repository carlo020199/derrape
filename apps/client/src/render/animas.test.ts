import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { TRACKS, buildTrackFromDef, closestPoint, pointAt, surfaceY } from "@derrape/shared";
import { ORILLA_LAGUNA, PISTA_MOVER_LAGUNA, createFences, moundGeometry } from "./animasProps";
import { ANIMAS_GROUND_Y, campanarioGeometry, flightCorridorMinY, jawLocalGeometry, lagoonDistance, lagoonPlan, lagoonWaterGeometry, WATER_FRAG, terrainGrid, terrainHeightField, terrainMeshHeight, terrainMeshes, triangleCount } from "./animas";
import { THEMES } from "./themes";
import { createKartModel } from "./kartModel";
import { BANDAS, JUNTAS, VETAS, animasAsphaltMaterial } from "./materials";

describe("Laguna de las Ánimas", () => {
  it("el campanario es una sola malla y no pasa de 1500 triángulos", () => {
    const geo = campanarioGeometry();
    expect(triangleCount(geo)).toBeLessThanOrEqual(1500);
    expect(triangleCount(geo)).toBeGreaterThan(100);
  });

  it("el cráneo del salto L deja 6 m libres sobre el ápice de 4,42 m", () => {
    const geo = jawLocalGeometry();
    expect(flightCorridorMinY(geo)).toBeGreaterThanOrEqual(4.42 + 6 - 0.05);
  });
});


async function lagunaTrack() {
  const def = await TRACKS.find((t) => t.id === "laguna-de-las-animas")!.load();
  return buildTrackFromDef(def);
}

function lowestVergeY(track: ReturnType<typeof buildTrackFromDef>) {
  let min = Infinity;
  for (const p of track.points) {
    const edge = p.w / 2 + track.verge;
    min = Math.min(min, surfaceY({ y: p.y, lateral: edge, bank: p.bank }), surfaceY({ y: p.y, lateral: -edge, bank: p.bank }));
  }
  return min;
}

function animasLagoon(track: ReturnType<typeof buildTrackFromDef>) {
  const { shape, waterY, towerFoot, big, hill } = lagoonPlan(track)!;
  return { shape, waterY, big, towerFoot, height: terrainHeightField(track, shape, waterY, ANIMAS_GROUND_Y, hill ?? { x: towerFoot.x, z: towerFoot.z, top: waterY + 14 }) };
}

function animasHeight(track: ReturnType<typeof buildTrackFromDef>) {
  return animasLagoon(track).height;
}

describe("suelo de Ánimas", () => {
  it("el plano del tema queda por debajo del arcén más bajo (el peralte lo hunde por debajo de -4 m)", async () => {
    const track = await lagunaTrack();
    const low = lowestVergeY(track);
    expect(low).toBeLessThan(-4);
    expect(ANIMAS_GROUND_Y).toBeLessThan(low - 1);
    expect(THEMES.animas.track.groundY).toBe(ANIMAS_GROUND_Y);
  });

  it("el terreno no atraviesa la calzada ni el arcén, ni en la curva peraltada", async () => {
    const track = await lagunaTrack();
    const height = animasHeight(track);
    const chunks = terrainMeshes(height, ANIMAS_GROUND_Y, new THREE.MeshBasicMaterial());
    const group = new THREE.Group();
    for (const m of chunks) group.add(m);
    group.updateMatrixWorld(true);
    const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0), 0, 120);
    // La isleta del campanario (lateral 16, radio 7) puede tocar el arcén; la calzada no.
    const hill = pointAt(track, 92, 16);

    let worst = -Infinity;
    let at = "";
    for (let d = 0; d < track.length; d += 3) {
      const p = pointAt(track, d);
      const edge = p.width / 2 + track.verge;
      for (const lat of [0, p.width / 2, -p.width / 2, edge, -edge, 7, -7]) {
        if (Math.abs(lat) > edge + 0.01) continue;
        const pt = pointAt(track, d, lat);
        const c = closestPoint(track, pt.x, pt.z);
        const road = surfaceY(c);
        const onAsphalt = Math.abs(c.lateral) <= c.width / 2 + 0.05;
        const nearHill = Math.hypot(pt.x - hill.x, pt.z - hill.z) < 14;
        if (onAsphalt || !nearHill) {
          expect(height(pt.x, pt.z), `fn d=${d} lat=${lat}`).toBeLessThanOrEqual(road - 0.2);
        }
        ray.set(new THREE.Vector3(pt.x, 80, pt.z), new THREE.Vector3(0, -1, 0));
        const hit = ray.intersectObject(group, true)[0];
        if (!hit) continue;
        if (!onAsphalt && nearHill) continue;
        const above = hit.point.y - road;
        if (above > worst) {
          worst = above;
          at = `d=${c.distance.toFixed(1)} lat=${c.lateral.toFixed(2)} road=${road.toFixed(3)} mesh=${hit.point.y.toFixed(3)}`;
        }
      }
    }
    expect(worst, at).toBeLessThanOrEqual(-0.05);
  });
});

describe("apoyo del kart", () => {
  it("las ruedas de Hueso y Medianoche apoyan en y=0, no bajo el suelo", () => {
    for (const [character, kart] of [
      ["lia", "hueso"],
      ["calavera-chispas", "medianoche"],
    ] as const) {
      const m = createKartModel(0xff8833, character, kart);
      m.setDetail(true);
      m.root.updateMatrixWorld(true);
      let min = Infinity;
      const v = new THREE.Vector3();
      m.root.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh || !mesh.visible) return;
        const pos = mesh.geometry.getAttribute("position");
        if (!pos) return;
        for (let i = 0; i < pos.count; i++) {
          min = Math.min(min, v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld).y);
        }
      });
      expect(min, kart).toBeGreaterThan(-0.02);
      expect(min, kart).toBeLessThan(0.05);
    }
  });

  it("la valla de calaveras con tramo a los dos bordes pone postes a izquierda y derecha de la calzada (toma d)", async () => {
    const track = await lagunaTrack();
    const sin = createFences(track);
    const con = createFences(track, 3.4, 150, [[94, 150]]);
    expect(con.count).toBeGreaterThan(sin.count);
    // Todos los postes van en una sola malla (una llamada) con descarte por instancia.
    expect(con.posts.children).toHaveLength(1);
    const unica = con.posts.children[0] as THREE.InstancedMesh;
    expect(unica.count).toBe(con.count);
    expect(unica.userData.recortados).toBeDefined();
    const sides = new Set<number>();
    for (const g of con.posts.children) {
      const mesh = g as THREE.InstancedMesh;
      const m = new THREE.Matrix4();
      const p = new THREE.Vector3();
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, m);
        p.setFromMatrixPosition(m);
        const c = closestPoint(track, p.x, p.z);
        if (c.distance >= 94 && c.distance <= 150) sides.add(Math.sign(c.lateral));
      }
    }
    expect(sides.has(1) && sides.has(-1)).toBe(true);
  });
});

describe("agua de la Laguna", () => {
  it("la cuenca está hundida, el borde de tierra queda sobre el agua con margen irregular y la calzada queda lejos del agua", async () => {
    const track = await lagunaTrack();
    const { shape, waterY, height, big } = animasLagoon(track);
    expect(height(shape.mid.x, shape.mid.z)).toBeLessThan(waterY - 2.5);
    // Anillo a 5–6 m fuera de la orilla del óvalo: siempre por encima del nivel del agua, con alturas distintas.
    const margins: number[] = [];
    for (let a = 0; a < Math.PI * 2; a += 0.1) {
      const k = 1 + 0.08 * Math.sin(a * 3);
      const x = shape.mid.x + Math.cos(a) * (shape.rx * k + 6);
      const z = shape.mid.z + Math.sin(a) * (shape.rz * k + 6);
      const { d, lift } = lagoonDistance(shape, x, z);
      if (d > 3 && d < 8 && lift === 0) margins.push(height(x, z) - waterY);
    }
    expect(margins.length).toBeGreaterThan(10);
    const sorted = [...margins].sort((p, q) => p - q);
    expect(sorted[Math.floor(sorted.length * 0.1)]!).toBeGreaterThan(0.2);
    expect(sorted[sorted.length - 1]! - sorted[0]!).toBeGreaterThan(0.4);
    // Los karts no tocan el agua: el nivel queda al menos 1,5 m por debajo del asfalto de la zona del salto.
    // El nivel del agua es el del óvalo más el desnivel (`lift`) del cauce más cercano: bajo el salto XL el cauce baja para dejar el vuelo libre.
    for (let d = big.from - 6; d <= big.to + (big.size === "XL" ? 100 : 50); d += 2) {
      const p = pointAt(track, d);
      const near = lagoonDistance(shape, p.x, p.z);
      if (near.d > 40) continue;
      expect(p.y - (waterY + near.lift), `d=${d}`).toBeGreaterThan(1.5);
    }
  });

  it("la malla del agua está recortada por la orilla: tiene vértices con profundidad positiva y negativa y pocos triángulos", async () => {
    const track = await lagunaTrack();
    const { shape, waterY, height } = animasLagoon(track);
    const geo = lagoonWaterGeometry(shape, terrainGrid(height), waterY);
    const depth = geo.getAttribute("aDepth");
    let max = -Infinity;
    let neg = 0;
    for (let i = 0; i < depth.count; i++) {
      max = Math.max(max, depth.getX(i));
      if (depth.getX(i) < 0) neg++;
    }
    expect(max).toBeGreaterThan(3);
    expect(neg).toBeGreaterThan(0);
    expect(triangleCount(geo)).toBeLessThan(6000);
    expect(triangleCount(geo)).toBeGreaterThan(500);
  });

  it("con la calzada, el agua no asoma sobre el asfalto ni el arcén (sin losa turquesa en la salida)", async () => {
    const track = await lagunaTrack();
    const { shape, waterY, height } = animasLagoon(track);
    const geo = lagoonWaterGeometry(shape, terrainGrid(height), waterY, track);
    const pos = geo.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {
      const c = closestPoint(track, pos.getX(i), pos.getZ(i));
      if (Math.abs(c.lateral) >= c.width / 2 + track.verge) continue;
      const asfalto = surfaceY({ y: c.y, lateral: Math.sign(c.lateral) * Math.min(Math.abs(c.lateral), c.width / 2), bank: c.bank });
      expect(pos.getY(i), `vértice ${i}`).toBeLessThanOrEqual(asfalto - 0.29);
    }
  });
});

/**
 * Fracción de la pantalla (390×844) que ocupa el agua vista desde la cámara de carrera: rayos por la rejilla de la imagen contra la calzada, el terreno
 * dibujado y el agua (mismo criterio de orilla que la malla del agua). Es un proxy sin WebGL de la métrica C3 de las capturas (que mide color).
 */
function aguaEnPantalla(track: ReturnType<typeof buildTrackFromDef>, dist: number, lateral: number, giroGrados: number) {
  const { shape, waterY, height } = animasLagoon(track);
  const grid = terrainGrid(height);
  const kart = pointAt(track, dist, lateral);
  const heading = kart.heading + (giroGrados * Math.PI) / 180;
  const road = closestPoint(track, kart.x, kart.z);
  const eyeY = surfaceY({ y: road.y, lateral: road.lateral, bank: road.bank }) + 4.7;
  // Cámara de carrera en vertical: 76° de campo vertical, 8,7 m detrás del kart y con el horizonte al 40 % de la altura de la imagen.
  const cam = new THREE.PerspectiveCamera(76, 390 / 844, 0.1, 1000);
  cam.position.set(kart.x - Math.sin(heading) * 8.7, eyeY, kart.z - Math.cos(heading) * 8.7);
  const pitch = Math.atan(0.1 * 2 * Math.tan((38 * Math.PI) / 180));
  cam.lookAt(cam.position.x + Math.sin(heading) * Math.cos(pitch), eyeY - Math.sin(pitch), cam.position.z + Math.cos(heading) * Math.cos(pitch));
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();
  let agua = 0;
  let total = 0;
  const dir = new THREE.Vector3();
  const p = new THREE.Vector3();
  for (let gy = 0; gy < 56; gy++) {
    for (let gx = 0; gx < 26; gx++) {
      total++;
      dir.set(((gx + 0.5) / 26) * 2 - 1, 1 - ((gy + 0.5) / 56) * 2, 0.5).unproject(cam).sub(cam.position).normalize();
      for (let t = 1; t < 360; t += t < 60 ? 1 : 3) {
        p.copy(cam.position).addScaledVector(dir, t);
        const c = closestPoint(track, p.x, p.z);
        const edge = c.width / 2 + track.verge;
        if (Math.abs(c.lateral) <= edge && p.y <= surfaceY({ y: c.y, lateral: c.lateral, bank: c.bank })) break;
        const ground = terrainMeshHeight(grid, p.x, p.z);
        const { d, lift } = lagoonDistance(shape, p.x, p.z);
        if (d < 6 && ground < waterY + lift && p.y <= waterY + lift) {
          agua++;
          break;
        }
        if (p.y <= ground) break;
      }
    }
  }
  return agua / total;
}

describe("la laguna se ve desde la cámara de carrera (C3)", () => {
  it("el terreno junto a la recta de meta no sube sobre el agua: el agua llega al arcén por la derecha (sin terraplén)", async () => {
    const track = await lagunaTrack();
    const { shape, waterY, height } = animasLagoon(track);
    for (let d = 0; d <= 140; d += 20) {
      for (const k of [15, 20, 28]) {
        const q = pointAt(track, d, -(track.verge + 8 + k));
        const { d: dist, lift } = lagoonDistance(shape, q.x, q.z);
        expect(dist, `d=${d} k=${k}`).toBeLessThan(0);
        expect(height(q.x, q.z), `d=${d} k=${k}`).toBeLessThan(waterY + lift);
      }
      // El agua queda bajo el asfalto (los karts no la tocan) pero a menos de 3 m de él.
      const q = pointAt(track, d, -(track.verge + 8 + 20));
      const { lift } = lagoonDistance(shape, q.x, q.z);
      const drop = pointAt(track, d).y - (waterY + lift);
      expect(drop, `d=${d}`).toBeGreaterThan(0.3);
      expect(drop, `d=${d}`).toBeLessThan(3);
    }
  });

  it("el campanario está en una isla del lago, a más de 25 m del borde de la calzada y por encima del agua", async () => {
    const track = await lagunaTrack();
    const { shape, waterY, height, towerFoot } = animasLagoon(track);
    const c = closestPoint(track, towerFoot.x, towerFoot.z);
    expect(Math.abs(c.lateral) - (c.width / 2 + track.verge)).toBeGreaterThan(25);
    const { d, lift } = lagoonDistance(shape, towerFoot.x, towerFoot.z);
    expect(d).toBeLessThan(-10); // isla dentro del lago
    expect(height(towerFoot.x, towerFoot.z)).toBeGreaterThan(waterY + lift + 1.5);
  });

  // Desde un kart al borde derecho y girado 25° hacia el lago (como al entrar en una curva) el agua llena ≥ 6 % del cuadro; en el eje de una recta,
  // por mucho que se haga, la calzada ocupa el centro y el agua solo asoma en cuñas: se pide que siga habiendo agua (la medida de color da ~1,5 %).
  it("la cámara de carrera ve el agua: ≥ 6 % del cuadro en las tomas b y d (kart girado hacia el lago) y algo en el eje", async () => {
    const track = await lagunaTrack();
    expect(aguaEnPantalla(track, 80, -7, -18)).toBeGreaterThan(0.06);
    expect(aguaEnPantalla(track, 230, 0, -25)).toBeGreaterThan(0.06);
    expect(aguaEnPantalla(track, 60, 0, 0)).toBeGreaterThan(0.01);
  });
});

describe("árboles de orilla de la Laguna (C7, pulido-06)", () => {
  it("están en el agua, fuera de la calzada y su arcén, y no cubren el centro del lago", async () => {
    const track = await lagunaTrack();
    const def = await TRACKS.find((t) => t.id === "laguna-de-las-animas")!.load();
    const plan = lagoonPlan(track)!;
    expect(ORILLA_LAGUNA.length).toBeGreaterThanOrEqual(10);
    for (const [d, lateral, model, s] of ORILLA_LAGUNA) {
      const at = pointAt(track, d, lateral);
      const c = closestPoint(track, at.x, at.z);
      // Lado derecho (lateral negativo) salvo los dos de la orilla lejana de b, y siempre fuera del arcén.
      expect(Math.abs(c.lateral)).toBeGreaterThan(c.width / 2 + track.verge + 1);
      expect(model).toBeGreaterThanOrEqual(0);
      expect(model).toBeLessThanOrEqual(2);
      expect(s).toBeLessThanOrEqual(3.3);
      // A más de 8 m del eje del óvalo de la laguna no hay obstáculo: el centro del agua queda libre.
      const centro = Math.hypot(at.x - plan.shape.mid.x, at.z - plan.shape.mid.z);
      expect(centro).toBeGreaterThan(12);
    }
    expect(def.theme).toBe("animas");
  });
});

describe("asfalto de la Laguna (C7, pulido-07)", () => {
  it("sin damero fino de cerca de cámara, juntas de 1–2 px en la retícula y patrón al 25 % que se desvanece desde ~40 m", () => {
    expect(BANDAS.luz).toBeLessThanOrEqual(0.04 * 0.25 + 1e-9); // la amplitud de pulido-06 era 0,04
    expect(BANDAS.desde).toBeLessThanOrEqual(40);
    expect(JUNTAS.pixeles).toBeGreaterThanOrEqual(1);
    expect(JUNTAS.pixeles).toBeLessThanOrEqual(2);
    const shader = { vertexShader: "#include <common>\n#include <begin_vertex>", fragmentShader: "#include <common>\n#include <color_fragment>\n#include <emissivemap_fragment>", uniforms: {} };
    (animasAsphaltMaterial(0.2, true).onBeforeCompile as (s: typeof shader) => void)(shader);
    const glsl = shader.fragmentShader;
    expect(glsl).not.toMatch(/\bfq\b|\bgq\b/); // las dos capas finas (1,25 m y 0,4 m) ya no están
    expect(glsl).toContain("jointM"); // las juntas salen de los bordes del damero (bf/bm/bl), no de otra rejilla
    expect(glsl).not.toContain("seamT");
  });
});

describe("vetas de pincel en curva (pulido-08)", () => {
  it("van por columnas (bordes = isolíneas del lateral vRoad.x o de la distancia), con ancho 0,15–0,45 m y sin ruido 2D que dibuje fronteras oblicuas", () => {
    expect(VETAS.anchoMin).toBeCloseTo(0.15);
    expect(VETAS.anchoMax).toBeCloseTo(0.45);
    expect(VETAS.paso).toBeGreaterThanOrEqual(VETAS.anchoMax);
    expect(VETAS.luz).toBeGreaterThanOrEqual(0.9); // la amplitud no baja
    const shader = { vertexShader: "#include <common>\n#include <begin_vertex>", fragmentShader: "#include <common>\n#include <color_fragment>\n#include <emissivemap_fragment>", uniforms: {} };
    (animasAsphaltMaterial(0.2, true).onBeforeCompile as (s: typeof shader) => void)(shader);
    const bloque = shader.fragmentShader.slice(shader.fragmentShader.indexOf("float vu ="), shader.fragmentShader.indexOf("float vAlong"));
    expect(bloque).toContain("vRoad.x");
    expect(bloque).not.toContain("vAxis");
  });
});

describe("remate de la Laguna (pulido-09)", () => {
  it("el montículo del lago: elipse de 3 × 1,5 m, 0,6 m sobre el agua, #3A3352 con cima #4A3F6B y anillo #1FA896", () => {
    const geo = moundGeometry();
    const pos = geo.getAttribute("position");
    const col = geo.getAttribute("color");
    let xMax = 0, zMax = 0, yMax = -Infinity;
    const vistos = new Set<string>();
    for (let i = 0; i < pos.count; i++) {
      xMax = Math.max(xMax, Math.abs(pos.getX(i)));
      zMax = Math.max(zMax, Math.abs(pos.getZ(i)));
      yMax = Math.max(yMax, pos.getY(i));
      vistos.add(new THREE.Color(col.getX(i), col.getY(i), col.getZ(i)).getHexString());
    }
    expect(xMax * 2).toBeGreaterThan(2.8);
    expect(xMax * 2).toBeLessThanOrEqual(3.001); // elipse de 3 × 1,5 m de huella
    expect(zMax * 2).toBeGreaterThan(1.4);
    expect(zMax * 2).toBeLessThanOrEqual(1.501);
    expect(yMax - 0.5).toBeCloseTo(0.6, 2); // el agua queda 0,5 m sobre el origen del árbol
    expect([...vistos].sort()).toEqual(["1fa896", "3a3352", "4a3f6b"]);
    expect(triangleCount(geo)).toBeLessThanOrEqual(30);
  });

  it("el agua: orilla sin escalones (nada de fwidth), anillo de 0,3 m, espuma de 2 px y bruma Espectro al 6 %", async () => {
    expect(WATER_FRAG).not.toContain("fwidth");
    expect(WATER_FRAG).toContain("0.3 - soft");
    expect(WATER_FRAG).toContain("2.0 * soft");
    expect(WATER_FRAG).toMatch(/0\.06 \* smoothstep/);
    const track = await lagunaTrack();
    const { shape, waterY, height } = animasLagoon(track);
    // Sin calzada: bajo el asfalto el agua se recorta a mano y la tierra «cuenta» aunque haya profundidad.
    const geo = lagoonWaterGeometry(shape, terrainGrid(height), waterY);
    const shore = geo.getAttribute("aShore");
    const depth = geo.getAttribute("aDepth");
    expect(shore.count).toBe(depth.count);
    // Distancia con signo: positiva en vértices con agua y ≤ 0 en los de tierra, para que el cero caiga en la línea de contacto.
    for (let i = 0; i < depth.count; i++) if (depth.getX(i) > 1) expect(shore.getX(i)).toBeGreaterThan(0);
    let neg = 0;
    for (let i = 0; i < shore.count; i++) if (shore.getX(i) < 0) neg++;
    expect(neg).toBeGreaterThan(0);
  });

  it("toma b: el farolillo del borde derecho se acerca al eje y los árboles de 160/178 m salen de la línea al campanario", () => {
    expect(PISTA_MOVER_LAGUNA[5]).toBeGreaterThan(0);
    for (const [d, lateral] of ORILLA_LAGUNA.filter(([d]) => d === 160 || d === 178)) expect(Math.abs(lateral), `d=${d}`).toBeGreaterThanOrEqual(25);
  });
});

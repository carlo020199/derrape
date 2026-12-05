import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { TRACKS, buildTrackFromDef, closestPoint, pointAt } from "@derrape/shared";
import { CAMERA, placeChase } from "./chaseCamera";
import { LAP, createTrees, lapLanterns, setTreeBatching } from "./animasProps";

/** Cuántos farolillos grandes caen en la banda 20–67 % de la altura (tercio medio-superior) con la cámara de carrera vertical en `d` m. */
function enBanda(spots: { x: number; y: number; z: number }[], track: ReturnType<typeof buildTrackFromDef>, d: number, cam: THREE.PerspectiveCamera) {
  const p = pointAt(track, d);
  placeChase(cam, p.x, p.y, p.z, p.heading, true);
  cam.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  let n = 0;
  for (const s of spots) {
    v.set(s.x, s.y, s.z).project(cam);
    if (v.z >= 1 || Math.abs(v.x) > 1) continue;
    const y = (1 - v.y) / 2;
    if (y >= 0.2 && y <= 0.67) n++;
  }
  return n;
}

describe("farolillos grandes de la vuelta", () => {
  it("acompañan a la cámara: ≥ 3 en el tercio medio-superior en el 90 % de la vuelta y siempre alguno", async () => {
    const track = buildTrackFromDef(await TRACKS.find((t) => t.id === "laguna-de-las-animas")!.load());
    const spots = lapLanterns(track, () => -999);
    const cam = new THREE.PerspectiveCamera(CAMERA.baseFov + CAMERA.reliefPortraitExtraFov, 390 / 844, 0.1, 260);
    let ok = 0;
    let min = Infinity;
    let total = 0;
    // Sin los 5 grandes de SKY_START (recta de salida): ahí la cobertura la dan ellos.
    for (let d = 110; d < track.length; d += 10, total++) {
      const n = enBanda(spots, track, d, cam);
      if (n >= 3) ok++;
      min = Math.min(min, n);
    }
    expect(ok / total).toBeGreaterThanOrEqual(0.9);
    expect(min).toBeGreaterThanOrEqual(1);
  });

  it("son entre 80 y 160 y miden entre 3 y 6,5 m", async () => {
    const track = buildTrackFromDef(await TRACKS.find((t) => t.id === "laguna-de-las-animas")!.load());
    const spots = lapLanterns(track, () => -999);
    expect(spots.length).toBeGreaterThan(80);
    expect(spots.length).toBeLessThan(160);
    for (const s of spots) {
      expect(s.scale).toBeGreaterThanOrEqual(Math.min(LAP.nearScale[0], LAP.farScale[0]) - 1e-9);
      expect(s.scale).toBeLessThanOrEqual(Math.max(LAP.nearScale[1], LAP.farScale[1]) + 1e-9);
    }
  });
});

describe("árboles de la Laguna: BatchedMesh frente a celdas instanciadas", () => {
  it("colocan los mismos árboles (posición, escala, giro y modelo) en una sola malla con descarte por instancia", async () => {
    const track = buildTrackFromDef(await TRACKS.find((t) => t.id === "laguna-de-las-animas")!.load());
    const build = (batch: boolean) => {
      setTreeBatching(batch);
      try {
        return createTrees(track, () => 0, () => true);
      } finally {
        setTreeBatching(null);
      }
    };
    const batched = build(true);
    expect(batched).toHaveLength(1);
    const mesh = batched[0] as THREE.BatchedMesh;
    expect(mesh.isBatchedMesh).toBe(true);
    expect(mesh.perObjectFrustumCulled).toBe(true);
    const claves = (ms: THREE.Matrix4[]) => ms.map((m) => m.elements.map((e) => e.toFixed(4)).join(",")).sort();
    const delLote: THREE.Matrix4[][] = [[], [], []];
    for (let i = 0; i < mesh.instanceCount; i++) delLote[mesh.getGeometryIdAt(i)]!.push(mesh.getMatrixAt(i, new THREE.Matrix4()));
    const delasCeldas: THREE.Matrix4[][] = [[], [], []];
    for (const cell of build(false) as THREE.InstancedMesh[]) {
      const modelo = Number(cell.name.split("-")[1]) - 1;
      for (let i = 0; i < cell.count; i++) {
        const m = new THREE.Matrix4();
        cell.getMatrixAt(i, m);
        delasCeldas[modelo]!.push(m);
      }
    }
    expect(delLote.reduce((n, l) => n + l.length, 0)).toBeGreaterThanOrEqual(40);
    for (let model = 0; model < 3; model++) expect(claves(delLote[model]!)).toEqual(claves(delasCeldas[model]!));
  });
});

describe("árboles de relleno de la vuelta", () => {
  it("hay árboles a los dos lados de la calzada en cada tramo de 100 m y crecen cuando el suelo cae bajo el asfalto", async () => {
    const track = buildTrackFromDef(await TRACKS.find((t) => t.id === "laguna-de-las-animas")!.load());
    setTreeBatching(true);
    let mesh: THREE.BatchedMesh;
    try {
      // Suelo 12 m por debajo de la pista: la escala tiene que crecer para que las copas asomen.
      mesh = createTrees(track, (x, z) => closestPoint(track, x, z).y - 12, () => true)[0] as THREE.BatchedMesh;
    } finally {
      setTreeBatching(null);
    }
    let maxEscala = 0;
    const lados: Record<number, { izq: number; der: number }> = {};
    const m = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const esc = new THREE.Vector3();
    for (let i = 0; i < mesh.instanceCount; i++) {
      mesh.getMatrixAt(i, m);
      m.decompose(pos, new THREE.Quaternion(), esc);
      const c = closestPoint(track, pos.x, pos.z);
      if (c.distance < 180 || c.distance > track.length - 70) continue;
      const k = Math.floor(c.distance / 100);
      lados[k] ??= { izq: 0, der: 0 };
      if (c.lateral > 0) lados[k]!.izq++;
      else lados[k]!.der++;
      maxEscala = Math.max(maxEscala, esc.y);
    }
    for (let k = 2; k < Math.floor((track.length - 70) / 100); k++) {
      expect(lados[k]?.izq ?? 0, `izquierda en ${k * 100} m`).toBeGreaterThanOrEqual(2);
      expect(lados[k]?.der ?? 0, `derecha en ${k * 100} m`).toBeGreaterThanOrEqual(2);
    }
    expect(maxEscala).toBeGreaterThan(2.5);
  });
});

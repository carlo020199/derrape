import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { TRACKS, buildTrackFromDef, closestPoint, pointAt } from "@derrape/shared";
import { CAMERA, placeChase } from "./chaseCamera";
import { LAP, createFences, createTrees, cullInstances, lapLanterns, setTreeBatching, setTreeFallback, type TreeFallback } from "./animasProps";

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

describe("árboles de la Laguna: BatchedMesh, instancias recortadas y celdas", () => {
  const claves = (ms: THREE.Matrix4[]) => ms.map((m) => m.elements.map((e) => e.toFixed(4)).join(",")).sort();
  const build = async (batch: boolean, fallback: TreeFallback = "recortados") => {
    const track = buildTrackFromDef(await TRACKS.find((t) => t.id === "laguna-de-las-animas")!.load());
    setTreeBatching(batch);
    setTreeFallback(fallback);
    try {
      return { track, meshes: createTrees(track, () => 0, () => true) };
    } finally {
      setTreeBatching(null);
      setTreeFallback(null);
    }
  };
  /** Matrices por modelo (0–2) de cualquiera de los tres montajes. */
  const porModelo = (meshes: (THREE.InstancedMesh | THREE.BatchedMesh)[]) => {
    const out: THREE.Matrix4[][] = [[], [], []];
    for (const mesh of meshes) {
      if ((mesh as THREE.BatchedMesh).isBatchedMesh) {
        const b = mesh as THREE.BatchedMesh;
        for (let i = 0; i < b.instanceCount; i++) out[b.getGeometryIdAt(i)]!.push(b.getMatrixAt(i, new THREE.Matrix4()));
      } else {
        const inst = mesh as THREE.InstancedMesh;
        const all = inst.userData.recortados?.all as Float32Array | undefined;
        const modelo = Number(inst.name.split("-")[1]) - 1;
        const n = all ? all.length / 16 : inst.count;
        for (let i = 0; i < n; i++) {
          const m = new THREE.Matrix4();
          if (all) m.fromArray(all, i * 16);
          else inst.getMatrixAt(i, m);
          out[modelo]!.push(m);
        }
      }
    }
    return out;
  };

  it("colocan los mismos árboles (posición, escala, giro y modelo) en una sola malla con descarte por instancia", async () => {
    const { meshes: lote } = await build(true);
    expect(lote).toHaveLength(1);
    const mesh = lote[0] as THREE.BatchedMesh;
    expect(mesh.isBatchedMesh).toBe(true);
    expect(mesh.perObjectFrustumCulled).toBe(true);
    const delLote = porModelo(lote);
    expect(delLote.reduce((n, l) => n + l.length, 0)).toBeGreaterThanOrEqual(40);
    const celdas = porModelo((await build(false, "celdas")).meshes);
    for (let model = 0; model < 3; model++) expect(claves(delLote[model]!)).toEqual(claves(celdas[model]!));
  });

  it("sin multi-draw: una malla por modelo (3 llamadas) con los mismos árboles que el lote", async () => {
    const { meshes: recortados } = await build(false);
    expect(recortados).toHaveLength(3);
    const delLote = porModelo((await build(true)).meshes);
    const dePorModelo = porModelo(recortados);
    for (let model = 0; model < 3; model++) expect(claves(dePorModelo[model]!)).toEqual(claves(delLote[model]!));
  });

  it("el descarte por instancia deja exactamente los árboles cuya esfera toca el frustum (los mismos que BatchedMesh)", async () => {
    const { track, meshes } = await build(false);
    const lote = (await build(true)).meshes[0] as THREE.BatchedMesh;
    const cam = new THREE.PerspectiveCamera(CAMERA.baseFov + CAMERA.reliefPortraitExtraFov, 390 / 844, 0.1, 260);
    for (const d of [-16, 104, 740, 820, 1220]) {
      const p = pointAt(track, d);
      placeChase(cam, p.x, p.y, p.z, p.heading, true);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld(true);
      const frustum = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      const sphere = new THREE.Sphere();
      const m = new THREE.Matrix4();
      let esperados = 0;
      for (let i = 0; i < lote.instanceCount; i++) {
        lote.getMatrixAt(i, m);
        lote.getBoundingSphereAt(lote.getGeometryIdAt(i), sphere)!.applyMatrix4(m);
        if (frustum.intersectsSphere(sphere)) esperados++;
      }
      const visibles = (meshes as THREE.InstancedMesh[]).reduce((n, mesh) => n + cullInstances(mesh, cam), 0);
      expect(visibles).toBe(esperados);
      // Las matrices que quedan en el buffer son las de los árboles visibles (no basta con el recuento).
      for (const mesh of meshes as THREE.InstancedMesh[]) {
        const data = mesh.userData.recortados as { all: Float32Array };
        const buffer = claves(Array.from({ length: mesh.count }, (_, i) => new THREE.Matrix4().fromArray(mesh.instanceMatrix.array, i * 16)));
        const todas = claves(Array.from({ length: data.all.length / 16 }, (_, i) => new THREE.Matrix4().fromArray(data.all, i * 16)));
        expect(buffer.every((k) => todas.includes(k))).toBe(true);
      }
    }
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

describe("curvas de la Laguna: vallas y relleno lateral", () => {
  const cargar = async (id: string) => buildTrackFromDef(await TRACKS.find((t) => t.id === id)!.load());
  const arboles = (track: ReturnType<typeof buildTrackFromDef>, borde: number, agua: ((x: number, z: number) => number | null) | null) => {
    setTreeBatching(true);
    try {
      const mesh = createTrees(track, (x, z) => closestPoint(track, x, z).y - 8, () => true, 66, () => true, borde, agua)[0] as THREE.BatchedMesh;
      const out: { d: number; lat: number; escala: number; y: number }[] = [];
      const m = new THREE.Matrix4();
      const pos = new THREE.Vector3();
      const esc = new THREE.Vector3();
      for (let i = 0; i < mesh.instanceCount; i++) {
        mesh.getMatrixAt(i, m);
        m.decompose(pos, new THREE.Quaternion(), esc);
        const c = closestPoint(track, pos.x, pos.z);
        out.push({ d: c.distance, lat: c.lateral, escala: esc.y, y: pos.y });
      }
      return out;
    } finally {
      setTreeBatching(null);
    }
  };

  it("la curva del Sol Negro (c-curva-valla, metros 269–449) lleva postes-calavera con cuerda", async () => {
    const track = await cargar("laguna-de-las-animas");
    const { ranges, count } = createFences(track, 3.4, 230, [[94, 150]]);
    expect(ranges.some(([a, b]) => a <= 330 && b >= 340), JSON.stringify(ranges)).toBe(true);
    expect(count).toBeLessThanOrEqual(300);
  });

  it("con relleno de curvas hay árboles grandes (escala > 2) pegados a la valla a los dos lados de la horquilla (990–1130 m)", async () => {
    const track = await cargar("laguna-de-las-animas");
    const con = arboles(track, 12, null).filter((t) => t.d > 990 && t.d < 1130);
    const sin = arboles(track, 0, null).filter((t) => t.d > 990 && t.d < 1130);
    expect(con.length).toBeGreaterThan(sin.length);
    for (const lado of [1, -1]) expect(con.filter((t) => Math.sign(t.lat) === lado && t.escala > 2).length, `lado ${lado}`).toBeGreaterThanOrEqual(2);
  });

  it("sin relleno de curvas (Ribera) no cambia nada y ningún árbol de agua cae bajo el vuelo de una rampa", async () => {
    const track = await cargar("laguna-de-las-animas");
    expect(arboles(track, 0, () => 5).length).toBe(arboles(track, 0, null).length);
    const rampas = track.zones.filter((z) => z.type === "ramp").map((z) => [z.from - 15, z.to + 80] as const);
    const base = arboles(track, 12, null).length;
    const agua = arboles(track, 12, () => 5).filter((t) => t.y > 4.9 && t.y < 5.1);
    expect(agua.length).toBeGreaterThan(0);
    expect(arboles(track, 12, () => 5).length).toBeGreaterThan(base);
    for (const t of agua) expect(rampas.some(([a, b]) => t.d >= a && t.d <= b), `árbol de agua en ${t.d.toFixed(0)} m`).toBe(false);
  });
});


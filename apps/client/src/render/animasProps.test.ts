import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { TRACKS, buildTrackFromDef, pointAt } from "@derrape/shared";
import { CAMERA, placeChase } from "./chaseCamera";
import { LAP, lapLanterns } from "./animasProps";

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

  it("son entre 80 y 160 y miden entre 3,6 y 7 m", async () => {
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

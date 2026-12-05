import { describe, expect, it } from "vitest";
import { buildTrackFromDef, closestPoint, findTrack, pointAt } from "@derrape/shared";
import { poolPlacements } from "./desvanLuz";

async function desvan() {
  const def = await findTrack("desvan-de-las-maravillas")!.load();
  return { def, track: buildTrackFromDef(def) };
}

describe("charcos de luna del Desván", () => {
  it("ninguno pisa la calzada ni el muro, y no se solapan entre sí", async () => {
    const { def, track } = await desvan();
    const pools = poolPlacements(track, def);
    expect(pools.length).toBeGreaterThanOrEqual(5);
    for (const p of pools) {
      expect(Math.abs(closestPoint(track, p.x, p.z).lateral)).toBeGreaterThanOrEqual(track.width / 2 + track.verge + p.radius);
    }
    for (let i = 0; i < pools.length; i++) {
      for (let j = i + 1; j < pools.length; j++) expect(Math.hypot(pools[i]!.x - pools[j]!.x, pools[i]!.z - pools[j]!.z)).toBeGreaterThan(pools[i]!.radius + pools[j]!.radius);
    }
  });

  it("desde las eses (captura b, 640 m) hay un charco a 60–200 m dentro de los ±25° de la vista", async () => {
    const { def, track } = await desvan();
    const cam = pointAt(track, 640, 0);
    const ahead = pointAt(track, 650, 0);
    const fx = ahead.x - cam.x;
    const fz = ahead.z - cam.z;
    const fl = Math.hypot(fx, fz);
    const visible = poolPlacements(track, def).filter((p) => {
      const dx = p.x - cam.x;
      const dz = p.z - cam.z;
      const fwd = (dx * fx + dz * fz) / fl;
      const lat = (-dx * fz + dz * fx) / fl;
      return fwd > 60 && fwd < 200 && Math.abs(Math.atan2(lat, fwd)) < (25 * Math.PI) / 180;
    });
    expect(visible.length).toBeGreaterThanOrEqual(1);
  });
});

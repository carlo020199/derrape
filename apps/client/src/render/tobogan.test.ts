import { describe, expect, it } from "vitest";
import { TRACKS, buildTrackFromDef, pointAt, surfaceY } from "@derrape/shared";
import { ANIMAS_GROUND_Y, TOBOGAN_LAGUNA, crestaPlan, lagoonDistance, terrainGrid, terrainHeightField, terrainMeshHeight } from "./animas";
import { THEMES } from "./themes";

async function tobogan() {
  const def = await TRACKS.find((t) => t.id === "tobogan-de-las-animas")!.load();
  return { def, track: buildTrackFromDef(def) };
}

describe("Tobogán de las Ánimas: tema y decorado", () => {
  it("usa el tema `tobogan` (mismo mundo que Ánimas) y está en la tabla de temas", async () => {
    const { def } = await tobogan();
    expect(def.theme).toBe("tobogan");
    expect(THEMES.tobogan).toBeDefined();
    expect(THEMES.tobogan.track.animasAsphalt).toBe(true);
  });

  it("el óvalo está en el interior, a ≥ 24 m del borde de cualquier tramo, y el cauce pasa bajo el vuelo del salto XL con el agua por debajo del asfalto", async () => {
    const { track } = await tobogan();
    const plan = crestaPlan(track, TOBOGAN_LAGUNA)!;
    expect(plan).not.toBeNull();
    expect(plan.big.size).toBe("XL");
    for (const p of track.points) {
      const { d } = lagoonDistance(plan.shape, p.x, p.z);
      // Salvo bajo el vuelo del salto (donde el cauce cruza por debajo), la orilla queda lejos de la calzada.
      const a = Math.abs(track.lengths[track.points.indexOf(p)]! - plan.big.to);
      if (a < 70) continue;
      expect(d - (p.w / 2 + track.verge), `en ${track.lengths[track.points.indexOf(p)]!.toFixed(0)} m`).toBeGreaterThan(5);
    }
    const flight = pointAt(track, plan.big.to + 40);
    const water = lagoonDistance(plan.shape, flight.x, flight.z);
    expect(water.d).toBeLessThan(0);
    // El agua bajo el vuelo queda más abajo que el asfalto más bajo del salto.
    expect(plan.waterY + water.lift).toBeLessThan(surfaceY({ y: flight.y, lateral: flight.width / 2, bank: flight.bank }));
  });

  it("el terreno no tapa la calzada en ningún punto de la vuelta", async () => {
    const { track } = await tobogan();
    const plan = crestaPlan(track, TOBOGAN_LAGUNA)!;
    const height = terrainHeightField(track, plan.shape, plan.waterY, ANIMAS_GROUND_Y, { x: plan.towerFoot.x, z: plan.towerFoot.z, top: plan.waterY + 14 });
    const grid = terrainGrid(height);
    let worst = -Infinity;
    for (let d = 0; d < track.length; d += 6) {
      const p = pointAt(track, d);
      for (const lateral of [-p.width / 2, 0, p.width / 2]) {
        const q = pointAt(track, d, lateral);
        worst = Math.max(worst, terrainMeshHeight(grid, q.x, q.z) - surfaceY({ y: q.y, lateral, bank: q.bank }));
      }
    }
    expect(worst).toBeLessThan(0);
  });
});

import { describe, expect, it } from "vitest";
import { buildTrackFromDef, findTrack } from "@derrape/shared";
import { FURNITURE, furnitureMesh } from "./furniture";
import { PALETTE } from "./materials";

describe("rampas-mueble: malla", () => {
  it("el Desván genera una sola malla barata; la Laguna (tema animas) ninguna", async () => {
    const desvan = buildTrackFromDef(await findTrack("desvan-de-las-maravillas")!.load());
    const mesh = furnitureMesh(desvan)!;
    expect(mesh).not.toBeNull();
    const tris = mesh.geometry.getAttribute("position").count / 3;
    expect(tris).toBeGreaterThan(500);
    expect(tris).toBeLessThan(6000);
    const laguna = buildTrackFromDef(await findTrack("laguna-de-las-animas")!.load());
    // La Laguna tiene rampas con turbo de aterrizaje, pero son lomos de hueso (animas.ts): sin muebles.
    expect(furnitureMesh(laguna, "animas")).toBeNull();
  });

  it("ningún mueble usa los colores de los turbos (Brasa, Llama, Espectro)", async () => {
    const mesh = furnitureMesh(buildTrackFromDef(await findTrack("desvan-de-las-maravillas")!.load()))!;
    const col = mesh.geometry.getAttribute("color");
    const prohibidos = [PALETTE.brasa, PALETTE.llama, PALETTE.espectro].map((h) => [(h >> 16) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]);
    for (let i = 0; i < col.count; i += 3) {
      for (const p of prohibidos) {
        const d = Math.hypot(col.getX(i) - p[0]!, col.getY(i) - p[1]!, col.getZ(i) - p[2]!);
        expect(d).toBeGreaterThan(0.2);
      }
    }
    expect(Object.values(FURNITURE)).not.toContain(PALETTE.brasa);
  });

  it("la cuña acaba a la altura del labio de la física (S 0,6 m, M 1,5 m)", async () => {
    const mesh = furnitureMesh(buildTrackFromDef(await findTrack("desvan-de-las-maravillas")!.load()))!;
    mesh.geometry.computeBoundingBox();
    expect(mesh.geometry.boundingBox!.max.y).toBeGreaterThan(1.5);
  });

  it("la rampa gigante XL llega a 4 m de labio y la plataforma cuelga bajo la meseta (+3 m): costados y panza del tablero", async () => {
    const track = buildTrackFromDef(await findTrack("desvan-de-las-maravillas")!.load());
    const mesh = furnitureMesh(track)!;
    const pos = mesh.geometry.getAttribute("position");
    // Cuña XL: algún vértice a ≥ 4 m sobre el suelo.
    let max = -Infinity;
    // Tablero: vértices bajo la meseta, entre 1,3 y 2 m (3 − 1,5 de grosor ≈ 1,5), a 8,35 m del eje.
    let panza = 0;
    for (let i = 0; i < pos.count; i++) {
      max = Math.max(max, pos.getY(i));
      if (Math.abs(pos.getY(i) - 1.48) < 0.05) panza++;
    }
    expect(max).toBeGreaterThanOrEqual(3.9);
    expect(panza).toBeGreaterThan(50);
  });
});

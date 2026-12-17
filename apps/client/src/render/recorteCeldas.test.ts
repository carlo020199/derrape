import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { recortarPorCeldas } from "./recorteCeldas";

/** Tira de 40 triángulos sueltos a lo largo de X (uno por metro). */
function tira() {
  const pos: number[] = [];
  for (let i = 0; i < 40; i++) pos.push(i, 0, 0, i + 0.5, 0, 0, i, 1, 0);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
}

function camaraMirando(x: number) {
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  cam.position.set(x, 0.5, 30);
  cam.lookAt(x, 0.5, 0);
  cam.updateMatrixWorld(true);
  return cam;
}

describe("recortarPorCeldas", () => {
  it("solo deja los triángulos de las celdas que tocan el frustum", () => {
    const mesh = tira();
    mesh.updateMatrixWorld(true);
    const recorte = recortarPorCeldas(mesh, 4);
    const dentro = recorte.cull(camaraMirando(5));
    expect(dentro).toBeGreaterThan(0);
    expect(dentro).toBeLessThan(40);
    expect(mesh.geometry.drawRange.count).toBe(dentro * 3);
  });

  it("los índices escritos son los de las celdas visibles y en su orden original", () => {
    const mesh = tira();
    mesh.updateMatrixWorld(true);
    const recorte = recortarPorCeldas(mesh, 4);
    const n = recorte.cull(camaraMirando(5));
    const idx = Array.from((mesh.geometry.index!.array as Uint32Array).subarray(0, n * 3));
    expect(idx.slice(0, 3)).toEqual([idx[0], idx[0]! + 1, idx[0]! + 2]);
    expect(idx.every((v, k) => k === 0 || v >= idx[k - 1]! - 2)).toBe(true);
    // Los triángulos del centro del encuadre (x ≈ 5) siempre están.
    expect(idx).toContain(5 * 3);
  });

  it("sin nada a la vista no queda ningún triángulo y al volver se recuperan", () => {
    const mesh = tira();
    mesh.updateMatrixWorld(true);
    const recorte = recortarPorCeldas(mesh, 4);
    const lejos = camaraMirando(500);
    expect(recorte.cull(lejos)).toBe(0);
    expect(recorte.cull(camaraMirando(20))).toBeGreaterThan(0);
  });

  it("respeta una malla que ya tenía índice", () => {
    const mesh = tira();
    mesh.geometry.setIndex(Array.from({ length: 40 * 3 }, (_, k) => 40 * 3 - 1 - k)); // al revés
    mesh.updateMatrixWorld(true);
    const recorte = recortarPorCeldas(mesh, 4);
    expect(recorte.cull(camaraMirando(500))).toBe(0);
    const n = recorte.cull(camaraMirando(20));
    expect(n).toBeGreaterThan(0);
    expect(new Set(Array.from((mesh.geometry.index!.array as Uint32Array).subarray(0, n * 3))).size).toBe(n * 3);
  });
});

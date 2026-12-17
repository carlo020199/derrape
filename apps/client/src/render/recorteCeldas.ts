import * as THREE from "three";

/** Lo que `recortarPorCeldas` deja en `mesh.userData.celdas`: el descarte que también aplica `scripts/medir-escena.ts` con su cámara. */
export interface RecorteCeldas {
  /** Reescribe el índice con las celdas que tocan el frustum de `camera`; devuelve los triángulos que quedan. */
  cull(camera: THREE.Camera): number;
}

const _vp = new THREE.Matrix4();
const _frustum = new THREE.Frustum();
const _sphere = new THREE.Sphere();

/**
 * Descarte por trozos de una malla larga que da toda la vuelta (cuerda de las vallas, línea Espectro del borde): su esfera de límites abarca
 * el circuito entero, así que el frustum nunca la descarta y cada fotograma pagaba todos sus triángulos. Aquí la malla se parte en celdas de
 * `trisPorCelda` triángulos consecutivos (cada una con su esfera) y, antes de dibujar, solo se escriben en el índice las que tocan el frustum.
 * Misma malla, mismo material, misma llamada: no cambia ni un píxel. Requiere una malla sin índice o con él (se respeta el orden de los triángulos).
 */
export function recortarPorCeldas(mesh: THREE.Mesh, trisPorCelda: number): RecorteCeldas {
  const geo = mesh.geometry;
  const pos = geo.getAttribute("position");
  const original = geo.index ? (geo.index.array as ArrayLike<number>) : null;
  const tris = original ? original.length / 3 : pos.count / 3;
  const celdas = Math.ceil(tris / trisPorCelda);
  const vertex = (k: number) => (original ? original[k]! : k);
  const centers = new Float32Array(celdas * 3);
  const radii = new Float32Array(celdas);
  const box = new THREE.Box3();
  const p = new THREE.Vector3();
  for (let c = 0; c < celdas; c++) {
    box.makeEmpty();
    const to = Math.min(tris * 3, (c + 1) * trisPorCelda * 3);
    for (let k = c * trisPorCelda * 3; k < to; k++) box.expandByPoint(p.fromBufferAttribute(pos, vertex(k)));
    box.getBoundingSphere(_sphere);
    centers.set([_sphere.center.x, _sphere.center.y, _sphere.center.z], c * 3);
    radii[c] = _sphere.radius;
  }
  const all = Uint32Array.from({ length: tris * 3 }, (_, k) => vertex(k));
  const index = new THREE.BufferAttribute(new Uint32Array(all.length), 1);
  index.setUsage(THREE.DynamicDrawUsage);
  geo.setIndex(index);
  geo.setDrawRange(0, all.length);
  let lastVp: number[] = [];
  let shown = tris;
  const recorte: RecorteCeldas = {
    cull(camera) {
      _vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      if (_vp.elements.every((e, i) => e === lastVp[i])) return shown; // la cámara no se ha movido: el índice ya vale
      lastVp = _vp.elements.slice();
      _frustum.setFromProjectionMatrix(_vp);
      const out = index.array as Uint32Array;
      let n = 0;
      for (let c = 0; c < celdas; c++) {
        _sphere.center.set(centers[c * 3]!, centers[c * 3 + 1]!, centers[c * 3 + 2]!);
        _sphere.radius = radii[c]!;
        _sphere.applyMatrix4(mesh.matrixWorld);
        if (!_frustum.intersectsSphere(_sphere)) continue;
        const from = c * trisPorCelda * 3;
        const to = Math.min(all.length, from + trisPorCelda * 3);
        out.set(all.subarray(from, to), n);
        n += to - from;
      }
      geo.setDrawRange(0, n);
      index.clearUpdateRanges();
      if (n > 0) index.addUpdateRange(0, n);
      index.needsUpdate = n > 0;
      shown = n / 3;
      return shown;
    },
  };
  mesh.userData.celdas = recorte;
  mesh.frustumCulled = false; // el descarte lo hace onBeforeRender, celda a celda
  mesh.onBeforeRender = (_r, _s, camera) => {
    recorte.cull(camera);
  };
  return recorte;
}

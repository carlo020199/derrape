import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { KARTS } from "@derrape/shared";
import { PALETTE } from "./materials";
import { Fire, TINT_COLORS, boostTint, paintExhaust } from "./flames";
import { createKartModel, disposeKartModelCache, exhaustAxis } from "./kartModel";

const g = globalThis as { document?: unknown };
if (!g.document) {
  g.document = {
    createElement() {
      return {
        width: 64,
        height: 64,
        getContext() {
          const grad = { addColorStop() {} };
          return {
            fillStyle: "",
            createRadialGradient: () => grad,
            fillRect() {},
          };
        },
      };
    },
  };
}

/** Boca de escape suelta como las del chasis: +Z local = salida, hacia atrás y un poco arriba. */
function exhaustPin() {
  const pin = new THREE.Object3D();
  pin.position.set(0, 0.4, -1);
  pin.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0.2, -1).normalize());
  pin.updateMatrixWorld();
  return pin;
}

describe("fuego aditivo", () => {
  it("llamas y chispas comparten una sola malla", () => {
    const scene = new THREE.Scene();
    const fire = new Fire(scene);
    const pin = exhaustPin();
    fire.begin();
    paintExhaust(fire, pin, 1.2, "idle", 0);
    fire.spark(pin.position, 0xffb423, 4);
    fire.end(0.016);
    expect(scene.children.filter((o) => (o as THREE.InstancedMesh).isInstancedMesh)).toHaveLength(1);
    expect(fire.mesh.count).toBe(15); // brillo de la boca + 9 de llama en reposo + chispa Espectro + 4 chispas
    const mat = fire.mesh.material as THREE.MeshBasicMaterial;
    expect(mat.blending).toBe(THREE.AdditiveBlending);
    expect(mat.depthWrite).toBe(false);

    fire.begin();
    paintExhaust(fire, pin, 2.4, "boost", 0.2);
    fire.end(0.5);
    // El turbo sigue siendo la misma malla; las chispas de antes ya se apagaron.
    expect(fire.mesh.count).toBe(14);
    expect(scene.children).toHaveLength(1);
  });

  it("el color de la llama sigue al turbo: el raíl manda sobre el naranja y este sobre el azul", () => {
    expect(boostTint({ triTime: 0.5, boostMult: 3 })).toBe("tri");
    expect(boostTint({ triTime: 0.5, boostMult: 1.75 })).toBe("tri");
    expect(boostTint({ triTime: 0, boostMult: 1.75 })).toBe("orange");
    expect(boostTint({ triTime: 0, boostMult: 1.5 })).toBe("blue"); // turbo azul y aterrizaje de rampa
    expect(boostTint({ triTime: 0, boostMult: 1.3 })).toBe("blue"); // nitro y salida
    expect(boostTint({ triTime: 0, boostMult: 1 })).toBe("blue");
  });

  it("las llamas de turbo tienen colores distintos y el triturbo es más largo", () => {
    expect(TINT_COLORS.orange.mid).toBe(PALETTE.brasa);
    expect(TINT_COLORS.blue.mid).toBe(PALETTE.espectro);
    expect(TINT_COLORS.tri.core).toBe(PALETTE.texto);
    const scene = new THREE.Scene();
    const fire = new Fire(scene);
    const pin = exhaustPin();
    const count = (tint: "blue" | "orange" | "tri") => {
      fire.begin();
      paintExhaust(fire, pin, 2.4, "boost", 0.2, tint);
      fire.end(0.5);
      return fire.mesh.count;
    };
    expect(count("blue")).toBe(14);
    expect(count("orange")).toBe(14);
    expect(count("tri")).toBe(17);
  });

  it("las llamas van fijas a la boca de cada escape en el espacio local del kart: al girarlo 90° y 180° (y derrapando) no giran ni se quedan atrás", () => {
    const sprite = new THREE.Vector3();
    const rot = new THREE.Matrix4();
    const inv = new THREE.Matrix4();
    const mat = new THREE.Matrix4();
    for (const k of KARTS) {
      const m = createKartModel(0xff6a1f, "lia", k.id);
      const scene = new THREE.Scene();
      scene.add(m.root);
      const fire = new Fire(scene);
      const length = 1.3;
      /** Sprites de cada escape en el espacio local de su boca, y su eje en el mundo. */
      const paint = (yawDeg: number, time: number, mode: "idle" | "drift" | "boost") => {
        m.root.position.set(12, 0.5, -7);
        m.root.rotation.set(0.05, THREE.MathUtils.degToRad(yawDeg), -0.08, "YXZ");
        fire.begin();
        for (const e of m.exhausts) paintExhaust(fire, e, length, mode, time);
        fire.end(1 / 60);
        const per = fire.mesh.count / m.exhausts.length;
        expect(Number.isInteger(per)).toBe(true);
        return m.exhausts.map((e, i) => {
          e.updateWorldMatrix(true, false);
          inv.copy(e.matrixWorld).invert();
          const local: THREE.Vector3[] = [];
          const world: THREE.Vector3[] = [];
          for (let j = 0; j < per; j++) {
            fire.mesh.getMatrixAt(i * per + j, mat);
            // Billboard sin rotación propia: la matriz de la instancia solo tiene posición y escala uniforme.
            rot.extractRotation(mat);
            const id = new THREE.Matrix4().elements;
            rot.elements.forEach((v, n) => expect(Math.abs(v - id[n]!)).toBeLessThan(1e-6));
            sprite.setFromMatrixPosition(mat);
            world.push(sprite.clone());
            local.push(sprite.clone().applyMatrix4(inv));
          }
          return { local, world, axis: exhaustAxis(e, new THREE.Vector3()) };
        });
      };
      for (const mode of ["idle", "drift", "boost"] as const) {
        const ref = paint(0, 0.3, mode);
        for (const yaw of [90, 180]) {
          // Otro instante y con el chasis derrapando: solo cambia el tamaño, no el sitio.
          m.body.rotation.y = yaw === 90 ? 0.35 : -0.35;
          m.body.rotation.z = -0.05;
          const now = paint(yaw, 0.3 + yaw / 97, mode);
          now.forEach((ex, i) => {
            const tag = `${k.id} escape ${i} ${mode} ${yaw}°`;
            ex.local.forEach((p, j) => {
              // En el eje del tubo (+Z local), entre la boca y la punta, y en el mismo sitio que sin girar.
              expect(Math.hypot(p.x, p.y), tag).toBeLessThan(1e-5);
              expect(p.z, tag).toBeGreaterThanOrEqual(-1e-5);
              expect(p.z, tag).toBeLessThanOrEqual(length + 1e-5);
              expect(p.distanceTo(ref[i]!.local[j]!), tag).toBeLessThan(1e-5);
            });
            // El primer sprite es la boca y la llama apunta por el eje de salida del escape (hacia atrás del kart).
            const mouth = m.exhausts[i]!.getWorldPosition(new THREE.Vector3());
            expect(ex.world[0]!.distanceTo(mouth), tag).toBeLessThan(1e-5);
            const tip = ex.world.reduce((a, b) => (b.distanceTo(mouth) > a.distanceTo(mouth) ? b : a));
            const flameDir = tip.clone().sub(mouth).normalize();
            expect(flameDir.angleTo(ex.axis), tag).toBeLessThan(1e-4);
            const kartBack = new THREE.Vector3(0, 0, -1).applyQuaternion(m.root.quaternion);
            expect(flameDir.dot(kartBack), tag).toBeGreaterThan(0.5);
          });
          m.body.rotation.set(0, 0, 0);
        }
      }
      scene.remove(m.root);
    }
    disposeKartModelCache();
  });
});

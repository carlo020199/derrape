import { describe, expect, it } from "vitest";
import type { Mesh } from "three";
import { CHARACTERS, KARTS } from "@derrape/shared";
import { Quaternion, Vector3 } from "three";
import { createKartModel, disposeKartModelCache, exhaustAxis, triangleCount, type KartModel } from "./kartModel";
import { buildChispas, buildLia } from "./pilots";

function modelTris(m: KartModel) {
  let kart = 0;
  let driver = 0;
  let outline = 0;
  m.root.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.visible || !mesh.isMesh || mesh.name === "lejos" || mesh === m.shield) return;
    const n = triangleCount(mesh.geometry);
    if (mesh.name === "contorno") outline += n;
    else if (o.parent === m.body) kart += n;
    else driver += n;
  });
  return { kart, driver, outline };
}

function onScreen(o: Mesh) {
  let p: Mesh["parent"] = o;
  while (p) {
    if (!p.visible) return false;
    p = p.parent;
  }
  return true;
}

function visibleTris(m: KartModel) {
  let n = 0;
  m.root.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh || mesh.name === "contorno" || mesh === m.shield || !onScreen(mesh)) return;
    n += triangleCount(mesh.geometry);
  });
  return n;
}

describe("pilotos y karts redondeados", () => {
  it("cada pareja cabe en el presupuesto y el piloto lleva contorno por escala", () => {
    for (const c of CHARACTERS) {
      for (const k of KARTS) {
        const m = createKartModel(0xff6a1f, c.id, k.id);
        const { kart, driver, outline } = modelTris(m);
        // Presupuesto del Release 1 (CLAUDE.md): piloto + coche de cerca ≤ 10 000; el contorno se mide aparte (≤ 2×).
        expect(kart + driver, `${c.id}+${k.id} de cerca`).toBeLessThanOrEqual(10000);
        expect(outline, `${c.id}+${k.id} contorno`).toBeLessThanOrEqual(2 * (kart + driver));
        m.setDetail(false);
        expect(visibleTris(m), `${c.id}+${k.id} lejos`).toBeLessThanOrEqual(1500);
        m.setDetail(true);
        const shells: Mesh[] = [];
        m.root.traverse((o) => {
          if (o.name === "contorno") shells.push(o as Mesh);
        });
        expect(shells.length).toBeGreaterThanOrEqual(2);
        // Los demás conservan el casco escalado 1,04. Los pilotos del release llevan el contorno inflado 0,025 m por las normales (grosor uniforme), sin escalar.
        const release = c.id === "lia" || c.id === "calavera-chispas";
        if (!release) for (const s of shells) expect(s.scale.x).toBeCloseTo(1.04);
        else for (const s of shells) {
          expect(s.scale.x).toBeCloseTo(1);
          const base = s.parent!.children.find((o) => o !== s && (o as Mesh).isMesh) as Mesh;
          const a = s.geometry.getAttribute("position");
          const b = base.geometry.getAttribute("position");
          expect(a.count).toBe(b.count);
          let moved = 0;
          for (let i = 0; i < a.count; i += 37) moved = Math.max(moved, Math.hypot(a.getX(i) - b.getX(i), a.getY(i) - b.getY(i), a.getZ(i) - b.getZ(i)));
          expect(moved).toBeCloseTo(0.025, 3);
        }
        expect(m.exhausts.length).toBeGreaterThan(0);
        for (const e of m.exhausts) expect(e.position.z).toBeLessThan(0.2);
      }
    }
    disposeKartModelCache();
  });

  it("Release 1: Lía + Hueso y Calavera Chispas + Medianoche (piloto 3-5k, coche 4-6k)", () => {
    for (const [c, k] of [["lia", "hueso"], ["calavera-chispas", "medianoche"]] as const) {
      const m = createKartModel(0xff6a1f, c, k);
      const { kart, driver } = modelTris(m);
      expect(driver, `${c} piloto`).toBeGreaterThanOrEqual(3000);
      expect(driver, `${c} piloto`).toBeLessThanOrEqual(5500);
      expect(kart, `${k} coche`).toBeGreaterThanOrEqual(3500);
      expect(kart, `${k} coche`).toBeLessThanOrEqual(6000);
      expect(m.exhausts).toHaveLength(2);
    }
    // Medianoche tiene dos faros con halo; Hueso, ninguno.
    expect(createKartModel(0xff6a1f, "calavera-chispas", "medianoche").lamps).toHaveLength(2);
    expect(createKartModel(0xff6a1f, "lia", "hueso").lamps).toHaveLength(0);
  });

  it("los escapes son hijos rígidos del chasis: al girar el kart, su posición y rotación locales no cambian", () => {
    for (const k of KARTS) {
      const m = createKartModel(0xff6a1f, "lia", k.id);
      const before = m.exhausts.map((e) => ({ p: e.position.clone(), q: e.quaternion.clone() }));
      const localAxis = m.exhausts.map((e) => exhaustAxis(e, new Vector3()).applyQuaternion(m.root.quaternion.clone().invert()));
      for (let i = 0; i < 90; i++) {
        m.root.rotation.y = i * 0.2;
        m.body.rotation.y = Math.sin(i) * 0.5;
        m.body.rotation.z = Math.cos(i) * 0.2;
        m.animate(i * 0.05, 1 / 60, i % 7 === 0, i / 60);
        m.setMood(i % 3 === 0 ? "glance" : "idle", i / 60);
      }
      m.exhausts.forEach((e, i) => {
        expect(e.parent, `${k.id} escape ${i}`).toBe(m.body);
        expect(e.children).toHaveLength(0);
        expect(e.position.distanceTo(before[i]!.p)).toBe(0);
        expect(e.quaternion.equals(before[i]!.q)).toBe(true);
        expect(e.quaternion).toBeInstanceOf(Quaternion);
        // El eje de salida en el mundo es el eje local fijo girado por el chasis: sale por detrás, no hacia la cámara.
        const world = exhaustAxis(e, new Vector3());
        const expected = before[i]!.q.clone();
        const axis = new Vector3(0, 0, 1).applyQuaternion(expected);
        m.body.updateWorldMatrix(true, false);
        expect(world.distanceTo(axis.transformDirection(m.body.matrixWorld))).toBeLessThan(1e-6);
        expect(axis.z).toBeLessThan(0);
        expect(localAxis[i]!.z).toBeLessThan(0);
      });
    }
    disposeKartModelCache();
  });

  it("la llama sale por el eje propio de cada escape, no por un vector común (el de antes se desviaba del tubo)", () => {
    const m = createKartModel(0xff6a1f, "lia", "derrapin");
    const old = new Vector3(0, 0.28, -1).normalize();
    const angles = m.exhausts.map((e) => (exhaustAxis(e, new Vector3()).angleTo(old) * 180) / Math.PI);
    // Con el vector común de antes la llama se salía del tubo más de 5° (9,4° medidos).
    expect(Math.max(...angles)).toBeGreaterThan(5);
    for (const e of m.exhausts) expect(exhaustAxis(e, new Vector3()).length()).toBeCloseTo(1, 6);
    disposeKartModelCache();
  });

  it("C8: la cabeza mide entre el 45 y el 50 % del piloto sentado", () => {
    for (const p of [buildLia(), buildChispas()]) {
      const ratio = p.proportions.skull / p.proportions.seated;
      expect(ratio).toBeGreaterThanOrEqual(0.45);
      expect(ratio).toBeLessThanOrEqual(0.5);
    }
  });

  it("la coleta de Lía se balancea y el cuerpo se inclina al girar (±12°)", () => {
    const m = createKartModel(0xff6a1f, "lia", "hueso");
    let h = 0;
    for (let i = 0; i < 60; i++) {
      h += 0.04; // giro sostenido a la izquierda
      m.animate(h, 1 / 60, false, i / 60);
      m.setMood("idle", i / 60);
    }
    const driver = m.head.parent!;
    expect(Math.abs(driver.rotation.z)).toBeGreaterThan(0.05);
    expect(Math.abs(driver.rotation.z)).toBeLessThanOrEqual((12 * Math.PI) / 180 + 1e-6);
    expect(Math.abs(m.head.rotation.y)).toBeGreaterThan(0.05);
    expect(m.ornaments.length).toBeGreaterThan(0);
    disposeKartModelCache();
  });

  it("los pesados llevan 4 escapes y Derrapín los lleva juntos", () => {
    const tanque = createKartModel(0xff6a1f, "toni", "tanque");
    const furgo = createKartModel(0xff6a1f, "toni", "furgo");
    const derrapin = createKartModel(0xff6a1f, "lia", "derrapin");
    expect(tanque.exhausts).toHaveLength(4);
    expect(furgo.exhausts).toHaveLength(4);
    expect(derrapin.exhausts).toHaveLength(2);
    expect(Math.abs(derrapin.exhausts[0]!.position.x)).toBeLessThan(0.2);
    expect(Math.abs(derrapin.exhausts[1]!.position.x)).toBeLessThan(0.2);
  });

  it("la cabeza es grande respecto al cuerpo y celebrar la estira", () => {
    const m = createKartModel(0xff6a1f, "lia", "chispa");
    const headY = m.head.position.y;
    expect(headY).toBeGreaterThan(0.9);
    m.setMood("celebrate", 0.2);
    m.setMood("celebrate", 0.45);
    expect(m.head.scale.y).toBeGreaterThan(1);
    expect(m.mood).toBe("celebrate");
    m.setMood("angry", 0.5);
    expect(m.mood).toBe("angry");
  });
  it("C9 (pulido-09): en derrape la cabeza de Lía y Chispas gira 80–90° hacia dentro (perfil entre gestos) con 8–10° de barbilla, tras un gesto de 0,3 s hacia la cámara sin saltos", () => {
    const deg = (r: number) => (r * 180) / Math.PI;
    for (const [id, kart] of [["lia", "hueso"], ["calavera-chispas", "medianoche"]] as const) {
      for (const dir of [1, -1]) {
        const m = createKartModel(0xff6a1f, id, kart);
        expect(m.hasRichPilot).toBe(true);
        let prev = m.head.rotation.y;
        let maxStep = 0;
        let outward = 0;
        for (let i = 0; i < 90; i++) {
          m.animate(0, 1 / 60, false, i / 60, dir);
          m.setMood("idle", i / 60);
          maxStep = Math.max(maxStep, Math.abs(m.head.rotation.y - prev));
          prev = m.head.rotation.y;
          if (i < 20) outward = Math.max(outward, -dir * m.head.rotation.y);
        }
        expect(deg(dir * m.head.rotation.y)).toBeGreaterThanOrEqual(80);
        expect(deg(dir * m.head.rotation.y)).toBeLessThanOrEqual(90);
        expect(deg(m.head.rotation.x)).toBeGreaterThanOrEqual(8);
        expect(deg(m.head.rotation.x)).toBeLessThanOrEqual(10);
        expect(deg(outward)).toBeGreaterThan(40); // el gesto mira hacia fuera, hacia la cámara
        expect(deg(maxStep)).toBeLessThan(45); // por fotograma (a 60 fps): continuo, sin saltos
        // Gesto espaciado: ni a 1,85 s (periodo anterior) ni entre gestos; sí a 3,5 s, y todo continuo durante 8 s.
        let atOldPeriod = -Infinity;
        let atNewPeriod = -Infinity;
        let stepLong = 0;
        for (let i = 90; i < 480; i++) {
          m.animate(0, 1 / 60, false, i / 60, dir);
          m.setMood("idle", i / 60);
          const t = i / 60;
          const out = -dir * m.head.rotation.y;
          if (t > 1.7 && t < 2.0) atOldPeriod = Math.max(atOldPeriod, out);
          if (t > 3.5 && t < 3.9) atNewPeriod = Math.max(atNewPeriod, out);
          stepLong = Math.max(stepLong, Math.abs(m.head.rotation.y - prev));
          prev = m.head.rotation.y;
        }
        expect(deg(atOldPeriod)).toBeLessThan(0);
        expect(deg(atNewPeriod)).toBeGreaterThan(40);
        expect(deg(stepLong)).toBeLessThan(45); // campana de ~210° en 0,3 s: unos 40°/fotograma en el pico
        // Al salir del derrape vuelve a la pose normal (≤ 25°) sin barbilla.
        for (let i = 480; i < 600; i++) {
          m.animate(0, 1 / 60, false, i / 60, 0);
          m.setMood("idle", i / 60);
        }
        expect(Math.abs(deg(m.head.rotation.y))).toBeLessThanOrEqual(25);
        expect(deg(m.head.rotation.x)).toBeLessThan(0.5);
      }
    }
    // Los demás personajes no cambian.
    const kiko = createKartModel(0xff6a1f, "kiko", "chispa");
    expect(kiko.hasRichPilot).toBe(false);
    for (let i = 0; i < 90; i++) {
      kiko.animate(0, 1 / 60, false, i / 60, 1);
      kiko.setMood("idle", i / 60);
    }
    expect(kiko.head.rotation.x).toBe(0);
    disposeKartModelCache();
  });
});

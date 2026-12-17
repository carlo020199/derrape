import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { TRACKS, buildTrackFromDef, closestPoint, pointAt, surfaceY } from "@derrape/shared";
import { CAMERA, CAM_Y_STEP_MAX, ChaseCamera, placeChase, softFloor, type CameraCue } from "./chaseCamera";

describe("cámara de persecución", () => {
  it("softFloor es continuo, nunca baja del suelo y no cambia nada lejos de él", () => {
    expect(softFloor(5, 1)).toBe(5);
    expect(softFloor(-3, 1)).toBe(1);
    let prev = softFloor(-1, 0);
    for (let y = -1; y <= 1; y += 0.01) {
      const v = softFloor(y, 0);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(Math.abs(v - prev)).toBeLessThan(0.02);
      prev = v;
    }
  });

  /** Posición horizontal del punto en pantalla: 0 = centro, ±0,5 = bordes (fracción del ancho). */
  function screenX(cam: THREE.PerspectiveCamera, x: number, y: number, z: number) {
    cam.updateMatrixWorld();
    return new THREE.Vector3(x, y, z).project(cam).x / 2;
  }
  function camYaw(cam: THREE.PerspectiveCamera) {
    const dir = cam.getWorldDirection(new THREE.Vector3());
    return Math.atan2(dir.x, dir.z);
  }
  function wrap(a: number) {
    return Math.atan2(Math.sin(a), Math.cos(a));
  }

  it("en vertical la cámara de Ánimas va centrada detrás del kart: sin desplazamiento lateral ni guiñada fija", async () => {
    const track = buildTrackFromDef(await TRACKS[11]!.load());
    const cam = new THREE.PerspectiveCamera(66, 390 / 844, 0.1, 260);
    const chase = new ChaseCamera(cam);
    const p = pointAt(track, 40);
    const cue: CameraCue = { relief: true, airborne: false, groundY: p.y, bigJump: false, floorAt: () => p.y };
    for (let i = 0; i < 240; i++) chase.update(p.x, p.y, p.z, p.heading, 0, 1 / 60, cue);
    // El kart, en el centro horizontal (±3 % del ancho; aquí sale exacto).
    expect(Math.abs(screenX(cam, p.x, p.y, p.z))).toBeLessThanOrEqual(0.03);
    expect(Math.abs(screenX(cam, p.x, p.y, p.z))).toBeLessThan(1e-6);
    // La cámara está justo detrás (en planta, la línea cámara → kart es el eje del kart) y mira en su rumbo.
    const toKart = new THREE.Vector2(p.x - cam.position.x, p.z - cam.position.z).normalize();
    const behindDeg = THREE.MathUtils.radToDeg(Math.acos(Math.min(1, toKart.dot(new THREE.Vector2(Math.sin(p.heading), Math.cos(p.heading))))));
    expect(behindDeg).toBeLessThan(0.01);
    expect(Math.abs(THREE.MathUtils.radToDeg(wrap(camYaw(cam) - p.heading)))).toBeLessThan(0.01);
    // Horizonte nivelado (sin alabeo): el «arriba» de la cámara no tiene componente lateral.
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
    expect(Math.abs(right.y)).toBeLessThan(1e-9);
    // Misma altura y picado que antes del cambio (4,7 m por encima, mirando hacia abajo).
    expect(cam.position.y - p.y).toBeCloseTo(CAMERA.reliefPortraitHeight, 6);
    expect(cam.getWorldDirection(new THREE.Vector3()).y).toBeLessThan(0);
  });

  it("en una vuelta a Ánimas a ~25 m/s el kart está siempre en el centro (±3 %), sin alabeo, y la cámara se realinea al salir de cada curva", async () => {
    const track = buildTrackFromDef(await TRACKS[11]!.load());
    const cam = new THREE.PerspectiveCamera(66, 390 / 844, 0.1, 260);
    const chase = new ChaseCamera(cam);
    const dt = 1 / 60;
    const speed = 25;
    const floorAt = (x: number, z: number) => surfaceY(closestPoint(track, x, z));
    let prevY: number | null = null;
    let prevCamYaw: number | null = null;
    let prevHeading: number | null = null;
    let worstY = 0;
    let worstX = 0;
    let worstRoll = 0;
    let worstCamTurn = 0;
    let worstKartTurn = 0;
    let worstExit = 0;
    let exits = 0;
    const recent: number[] = [];
    for (let d = 0, frame = 0; d < track.length; d += speed * dt, frame++) {
      const p = pointAt(track, d);
      const cue: CameraCue = { relief: true, airborne: false, groundY: p.y, bigJump: false, floorAt };
      chase.update(p.x, p.y, p.z, p.heading, 1, dt, cue);
      worstX = Math.max(worstX, Math.abs(screenX(cam, p.x, p.y, p.z)));
      worstRoll = Math.max(worstRoll, Math.abs(new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion).y));
      const yaw = camYaw(cam);
      if (frame > 5) {
        worstY = Math.max(worstY, Math.abs(cam.position.y - prevY!));
        worstCamTurn = Math.max(worstCamTurn, Math.abs(wrap(yaw - prevCamYaw!)));
        worstKartTurn = Math.max(worstKartTurn, Math.abs(wrap(p.heading - prevHeading!)));
      }
      // Salida de curva: el rumbo de la pista lleva 0,6 s casi quieto (a menos de 1,5° del actual).
      recent.push(p.heading);
      if (recent.length > 36) recent.shift();
      if (frame > 60 && recent.length === 36 && recent.every((h) => Math.abs(wrap(h - p.heading)) < THREE.MathUtils.degToRad(1.5))) {
        worstExit = Math.max(worstExit, Math.abs(THREE.MathUtils.radToDeg(wrap(yaw - p.heading))));
        exits++;
      }
      prevY = cam.position.y;
      prevCamYaw = yaw;
      prevHeading = p.heading;
    }
    expect(worstX).toBeLessThanOrEqual(0.03);
    expect(worstRoll).toBeLessThan(1e-9);
    expect(worstY).toBeLessThanOrEqual(CAM_Y_STEP_MAX + 1e-6);
    // Sin mareo: la cámara nunca gira más deprisa que el propio kart.
    expect(worstCamTurn).toBeLessThanOrEqual(worstKartTurn + 1e-9);
    // En las rectas tras una curva la cámara vuelve a mirar en la dirección de la marcha (< 2°).
    expect(exits).toBeGreaterThan(30);
    expect(worstExit).toBeLessThan(2);
  });

  it("en TODOS los circuitos (con y sin relieve, vertical y horizontal) el kart va en el centro (±3 %) durante una vuelta y la cámara se realinea al salir de las curvas", async () => {
    for (const entry of TRACKS) {
      const track = buildTrackFromDef(await entry.load());
      const floorAt = (x: number, z: number) => surfaceY(closestPoint(track, x, z));
      for (const aspect of [390 / 844, 844 / 390]) {
        const cam = new THREE.PerspectiveCamera(66, aspect, 0.1, 260);
        const chase = new ChaseCamera(cam);
        const dt = 1 / 60;
        let worstX = 0;
        let worstExit = 0;
        let worstRoll = 0;
        const recent: number[] = [];
        for (let d = 0, frame = 0; d < track.length; d += 25 * dt, frame++) {
          const p = pointAt(track, d);
          const cue: CameraCue | undefined = track.relief ? { relief: true, airborne: false, groundY: p.y, bigJump: false, floorAt } : undefined;
          chase.update(p.x, p.y, p.z, p.heading, 1, dt, cue);
          worstX = Math.max(worstX, Math.abs(screenX(cam, p.x, p.y, p.z)));
          worstRoll = Math.max(worstRoll, Math.abs(new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion).y));
          recent.push(p.heading);
          if (recent.length > 36) recent.shift();
          if (frame > 60 && recent.length === 36 && recent.every((h) => Math.abs(wrap(h - p.heading)) < THREE.MathUtils.degToRad(1.5))) {
            worstExit = Math.max(worstExit, Math.abs(THREE.MathUtils.radToDeg(wrap(camYaw(cam) - p.heading))));
          }
        }
        const tag = `${entry.id} ${aspect < 1 ? "vertical" : "horizontal"}`;
        expect(worstX, tag).toBeLessThanOrEqual(0.03);
        expect(worstRoll, tag).toBeLessThan(1e-9);
        expect(worstExit, tag).toBeLessThan(2);
      }
    }
  });

  it("al pasar el rumbo de π a −π la cámara no da la vuelta", () => {
    const cam = new THREE.PerspectiveCamera(66, 390 / 844, 0.1, 260);
    const chase = new ChaseCamera(cam);
    chase.update(0, 0, 0, Math.PI - 0.01, 0, 1 / 60);
    const before = camYaw(cam);
    chase.update(0, 0, 0, -Math.PI + 0.01, 0, 1 / 60);
    expect(Math.abs(wrap(camYaw(cam) - before))).toBeLessThan(0.02);
    expect(Math.abs(screenX(cam, 0, 0, 0))).toBeLessThan(1e-6);
  });

  it("la cámara de medir-escena (placeChase) es la misma que la de carrera ya asentada", async () => {
    const track = buildTrackFromDef(await TRACKS[11]!.load());
    const p = pointAt(track, 40);
    const a = new THREE.PerspectiveCamera(66, 390 / 844, 0.1, 260);
    const chase = new ChaseCamera(a);
    for (let i = 0; i < 300; i++) chase.update(p.x, p.y, p.z, p.heading, 0, 1 / 60, { relief: true, airborne: false, groundY: p.y, bigJump: false, floorAt: () => p.y - 10 });
    const b = new THREE.PerspectiveCamera(66, 390 / 844, 0.1, 260);
    placeChase(b, p.x, p.y, p.z, p.heading, true);
    expect(a.position.distanceTo(b.position)).toBeLessThan(1e-3);
    expect(a.quaternion.angleTo(b.quaternion)).toBeLessThan(1e-3);
  });

  it("C9 (T3): en derrape se abre 13° hacia fuera de la curva, mirando al kart (centrado), y vuelve al salir", () => {
    for (const dir of [1, -1]) {
      const cam = new THREE.PerspectiveCamera(60, 390 / 844, 0.1, 500);
      const chase = new ChaseCamera(cam);
      const cue: CameraCue = { relief: true, airborne: false, groundY: 0, bigJump: false, floorAt: () => 0 };
      for (let i = 0; i < 20; i++) chase.update(0, 0, 0, 0, 0.5, 1 / 60, cue, 0);
      const x0 = cam.position.x;
      expect(Math.abs(x0)).toBeLessThan(1e-6);
      for (let i = 0; i < 180; i++) chase.update(0, 0, 0, 0, 0.5, 1 / 60, cue, dir);
      // El exterior de la curva de driftDir=+1 es −x (el kart gira hacia +x).
      const horiz = Math.hypot(cam.position.x, cam.position.z);
      const off = (Math.atan2(-cam.position.x * dir, -cam.position.z) * 180) / Math.PI;
      expect(off).toBeGreaterThan(12);
      expect(off).toBeLessThan(15);
      expect(horiz).toBeGreaterThan(1);
      // El kart (origen) sigue en el eje de la cámara.
      const ndc = new THREE.Vector3(0, 0, 0).project(cam);
      expect(Math.abs(ndc.x)).toBeLessThan(0.02);
      for (let i = 0; i < 240; i++) chase.update(0, 0, 0, 0, 0.5, 1 / 60, cue, 0);
      expect(Math.abs(cam.position.x)).toBeLessThan(0.01);
    }
  });
});

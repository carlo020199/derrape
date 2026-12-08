// Piloto automático con derrapes (`BotDriver.drift`): completa los circuitos con curva y la física V2 permite
// ir recto estando cruzado. Los bots sin `drift` (el resto de tests) no cambian.
import { describe, expect, it } from "vitest";
import { botInput, type BotDriver } from "./bot";
import { createKart, driftTurnRate, stepKart } from "./kart";
import { createProgress, needsRespawn, respawnKart, updateProgress } from "./race";
import { closestPoint, gridPose, stepKartOnTrack } from "./track";
import { findTrack } from "./tracks/index";
import { buildTrackFromDef } from "./tracks/types";
import { KART, PHYSICS_DT } from "./tuning";

const CIRCUITOS = [
  "paseo-del-puerto",
  "laguna-de-las-animas",
  "ribera-de-las-animas",
  "desvan-de-las-maravillas",
  "cresta-del-paramo",
  "tobogan-de-las-animas",
];

interface Resultado {
  terminado: boolean;
  vueltas: number[];
  reapariciones: number;
  derrapes: number;
  turbos: number;
  frenazos: number;
}

async function correr(id: string, drift: boolean, laps = 2): Promise<Resultado> {
  const track = buildTrackFromDef(await findTrack(id)!.load());
  const pose = gridPose(track, 0);
  const s = createKart(pose.x, pose.z, pose.heading);
  const p = createProgress();
  const bot: BotDriver = { lane: 0, lookAhead: 12, drift };
  let time = 0;
  let reapariciones = 0;
  let derrapes = 0;
  let turbos = 0;
  let frenazos = 0;
  let antes = 0;
  while (p.finishTime === null && time < 300) {
    const sp = s.speed;
    stepKartOnTrack(s, botInput(bot, s, track), PHYSICS_DT, track);
    if (antes !== 0 && s.driftDir === 0 && s.boostTime > 0) turbos++;
    if (antes === 0 && s.driftDir !== 0) derrapes++;
    antes = s.driftDir;
    if (s.speed < sp * 0.8 && !s.airborne) frenazos++; // caída de velocidad > 20 % en un paso: choque con el muro
    time += PHYSICS_DT;
    const c = closestPoint(track, s.x, s.z);
    updateProgress(p, track, c.distance, time, laps);
    if (needsRespawn(s, p, PHYSICS_DT)) {
      respawnKart(s, p, track);
      reapariciones++;
    }
  }
  return { terminado: p.finishTime !== null, vueltas: p.lapTimes, reapariciones, derrapes, turbos, frenazos };
}

describe("piloto automático con derrapes", () => {
  for (const id of CIRCUITOS) {
    it(`${id}: termina 2 vueltas sin reapariciones ni frenazos, con turbos, y no es más lento que sin derrapar + 3 s`, async () => {
      const sin = await correr(id, false);
      const con = await correr(id, true);
      expect(sin.terminado).toBe(true);
      expect(con.terminado).toBe(true);
      expect(con.reapariciones).toBe(0);
      expect(con.derrapes).toBeGreaterThanOrEqual(1);
      expect(con.turbos).toBeGreaterThanOrEqual(1);
      expect(con.frenazos).toBe(0);
      expect(con.vueltas).toHaveLength(2);
      expect(con.vueltas[1]!).toBeLessThanOrEqual(sin.vueltas[1]! + 3);
    });
  }

  it("sin `drift` el piloto no derrapa nunca (los tests existentes no cambian)", async () => {
    const r = await correr("paseo-del-puerto", false, 1);
    expect(r.derrapes).toBe(0);
  });
});

describe("contravolante útil: ir recto estando cruzado", () => {
  /** Giro de trayectoria (rad/s) → control `inside` que lo produce (la curva es monótona en [-1, 1]). */
  function insideFor(rate: number): number {
    let best = 0;
    let bestErr = Infinity;
    for (let i = -1; i <= 1.0001; i += 0.01) {
      const err = Math.abs(driftTurnRate(i) - rate);
      if (err < bestErr) {
        bestErr = err;
        best = i;
      }
    }
    return best;
  }

  for (const lado of [1, -1]) {
    it(`entra en derrape y cruza una recta de 2 s con el contravolante, acabando a < 1 m del eje (lado ${lado})`, () => {
      const s = createKart(0, 0, 0);
      s.speed = KART.maxSpeed;
      let x0 = 0;
      // Entra en derrape (driftSide: -1 = izquierda) y sigue el eje x = 0 solo con el control del derrape.
      for (let i = 0; i < 60 * 3; i++) {
        const diff = Math.atan2(-s.x, 20) - s.heading; // apunta a un punto del eje 20 m por delante
        // Con el lado espejado se pilota igual: el espejo cambia el signo de x y del rumbo.
        const d = lado === 1 ? diff : -diff;
        const wDes = 3 * d;
        const dir = lado === 1 ? 1 : -1; // driftDir esperado (izquierda = +1)
        const inside = insideFor(wDes);
        const steer = -inside * dir;
        stepKart(s, { steer, throttle: true, brake: false, drift: true, driftSide: lado === 1 ? -1 : 1 }, PHYSICS_DT);
        if (i === 60) x0 = s.x; // tras asentar
        expect(s.driftDir).toBe(dir);
      }
      expect(x0).not.toBeNaN();
      // Al final, cruzado (ángulo de carrocería) pero recto y sobre el eje.
      expect(Math.abs(s.x)).toBeLessThan(1);
      expect(Math.abs(s.heading)).toBeLessThan(0.1);
      expect(Math.abs(s.driftSlip)).toBeGreaterThan(0.25);
    });
  }
});

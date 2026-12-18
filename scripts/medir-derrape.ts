// Mide el derrape (saltito, giro, recto cruzado, entrada suave, carga, ángulo de carrocería) y la entrada táctil
// importando el código del repo sin tocarlo. Uso: npm run derrape [-- ruta-salida.json]
import { createKart, stepKart, hopHeight, driftLevel, type KartInput, type KartState } from "../packages/shared/src/kart";
import { KART, PHYSICS_DT, TOUCH } from "../packages/shared/src/tuning";
import { FingerGesture } from "../apps/client/src/input/gestures";
import { SteerPipeline, touchSteerParams, type SteerParams } from "../apps/client/src/input/steerFilter";
import { writeFileSync } from "node:fs";

const DT = PHYSICS_DT;
const deg = (r: number) => (r * 180) / Math.PI;
const f = (n: number, d = 3) => Number(n.toFixed(d));
const base = (o: Partial<KartInput> = {}): KartInput => ({ steer: 0, throttle: true, brake: false, drift: false, ...o });

function fast(): KartState {
  const s = createKart();
  for (let i = 0; i < 60 * 8; i++) stepKart(s, base(), DT);
  return s;
}
/** Kart a tope derrapando a la izquierda (steer -1) con el saltito ya pasado. */
function drifting(extraSteps = 60): KartState {
  const s = fast();
  for (let i = 0; i < extraSteps; i++) stepKart(s, base({ drift: true, steer: -1 }), DT);
  return s;
}

const out: Record<string, unknown> = {};

// 1. Saltito
{
  const s = fast();
  let steps = 0, maxH = 0, yMax = 0, air = false;
  do {
    stepKart(s, base({ drift: true, steer: -1 }), DT);
    steps++;
    maxH = Math.max(maxH, hopHeight(s));
    yMax = Math.max(yMax, s.y);
    air ||= s.airborne;
  } while (s.hopTime > 0 && steps < 200);
  out.saltito = { duracionS: f(steps * DT, 3), pasos: steps, alturaMaxM: f(maxH), yFisicaMax: yMax, aire: air };
}

// 2. Giro estacionario (rad/s) con el control a cada valor (derrape a la izquierda; steer>0 = contravolante)
{
  const rate = (steer: number) => {
    const s = drifting(40);
    for (let i = 0; i < 40; i++) stepKart(s, base({ drift: true, steer }), DT);
    const h0 = s.heading;
    for (let i = 0; i < 60; i++) stepKart(s, base({ drift: true, steer }), DT);
    return f(s.heading - h0);
  };
  out.giroEstacionario_rad_s = { cierra: rate(-1), neutro: rate(0), contra_0_5: rate(0.5), contra_0_7: rate(0.7), contra_1: rate(1) };
}

// 3. Recto cruzado: con contravolante, rumbo cambiado en 3 s y desvío lateral
{
  const run = (steer: number) => {
    const s = drifting(40);
    for (let i = 0; i < 40; i++) stepKart(s, base({ drift: true, steer }), DT);
    const h0 = s.heading, x0 = s.x, z0 = s.z;
    for (let i = 0; i < 180; i++) stepKart(s, base({ drift: true, steer }), DT);
    const dx = s.x - x0, dz = s.z - z0;
    return {
      giroGrados3s: f(deg(s.heading - h0), 1),
      lateralM: f(dx * Math.cos(h0) - dz * Math.sin(h0), 1),
      adelanteM: f(dx * Math.sin(h0) + dz * Math.cos(h0), 1),
      sigueDerrapando: s.driftDir !== 0,
      anguloCarroceriaGrados: f(deg((s as { driftSlip?: number }).driftSlip ?? 0), 1),
    };
  };
  out.rectoCruzado = { contra_1: run(1), contra_0_77: run(0.77), contra_0_7: run(0.7) };
}

// 4. Entrada: salto máximo de velocidad angular por paso, tiempo al 90 % y rumbo girado durante el saltito
{
  const s = fast();
  const h00 = s.heading;
  let prev = s.heading, prevRate = 0, maxJump = 0, t90 = -1, hopHead = 0, hopEnd = -1;
  const steady = (out.giroEstacionario_rad_s as { cierra: number }).cierra;
  for (let i = 0; i < 90; i++) {
    stepKart(s, base({ drift: true, steer: -1 }), DT);
    const rate = (s.heading - prev) / DT; prev = s.heading;
    maxJump = Math.max(maxJump, Math.abs(rate - prevRate)); prevRate = rate;
    if (t90 < 0 && rate >= 0.9 * steady) t90 = (i + 1) * DT;
    if (hopEnd < 0 && s.hopTime === 0) { hopEnd = i + 1; hopHead = s.heading; }
  }
  out.entrada = { maxSaltoGiro_rad_s_por_paso: f(maxJump, 2), tiempoA90pcGiroS: f(t90, 2), rumboGiradoDuranteSaltitoGrados: f(deg(hopHead - h00), 1) };
}

// 5. Ángulo de carrocería (solo si existe driftSlip): al derrapar y tras soltar, cada 100 ms
{
  const s = fast();
  if ("driftSlip" in s) {
    const sl = (k: KartState) => f(deg(Math.abs((k as unknown as { driftSlip: number }).driftSlip)), 1);
    const on: number[] = [], off: number[] = [];
    for (let i = 0; i < 60; i++) { stepKart(s, base({ drift: true, steer: -1 }), DT); if ((i + 1) % 6 === 0) on.push(sl(s)); }
    for (let i = 0; i < 36; i++) { stepKart(s, base(), DT); if ((i + 1) % 6 === 0) off.push(sl(s)); }
    out.anguloCarroceria_grados_cada100ms = { alDerrapar: on, trasSoltar: off };
  } else out.anguloCarroceria_grados_cada100ms = "no existe (solo dibujo)";
}

// 6. Carga de turbo: segundos hasta cada nivel
{
  const lv = (steer: number) => {
    const s = fast(); const res: Record<number, number> = {}; let t = 0;
    for (let i = 0; i < 60 * 12; i++) {
      stepKart(s, base({ drift: true, steer: i < 40 ? -1 : steer }), DT);
      t += DT;
      const l = driftLevel(s);
      if (l && res[l] === undefined) res[l] = f(t, 2);
      if (s.driftDir === 0) break;
    }
    return res;
  };
  out.cargaNivelesS = { cierra: lv(-1), neutro: lv(0), contravolante: lv(1) };
}

// 7. Dedo: escalón al salir de la zona muerta, derrape por arrastre (px y espera) y tubería con trazas sintéticas a 60 Hz
{
  const FR = 1000 / 60;
  const g = new FingerGesture(200, 500, 0);
  let t = 0, driftPx = -1;
  for (let x = 200; x <= 320; x++) { g.move(x, 500, (t += FR)); if (driftPx < 0 && g.driftSide !== 0) driftPx = x - 200; }
  const dz = new FingerGesture(200, 500, 0);
  let dzJump = 0, tt = 0;
  for (let x = 200; x < 260; x++) { dz.move(x, 500, (tt += FR)); if (dz.steer !== 0) { dzJump = dz.steer; break; } }
  const P = touchSteerParams();
  const DT = 1 / 60;
  const run = (p: SteerParams, trace: number[]) => { const pl = new SteerPipeline(p); return trace.map((x) => pl.step(x, DT)); };
  const ramp = (a: number, b: number, ms: number) => { const n = Math.max(1, Math.round(ms / 1000 / DT)); return Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 1)) / n); };
  const hold = (v: number, ms: number) => Array.from({ length: Math.round(ms / 1000 / DT) }, () => v);
  let seed = 12345;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296 - 0.5) * 2;
  const still = hold(30, 3000).map((x, i) => x + rnd() * 1.2 + Math.sin(i / 60)).map(Number);
  const sa = run(P, still).slice(30);
  const mean = sa.reduce((a, b) => a + b, 0) / sa.length;
  const jitter = Math.sqrt(sa.reduce((a, b) => a + (b - mean) ** 2, 0) / sa.length);
  const flick = [...hold(0, 200), ...ramp(0, 60, 80), ...hold(60, 600)];
  const o = run(P, flick), ideal = run({ ...P, minCutoff: 1e9, beta: 0 }, flick);
  const goal = ideal[ideal.length - 1]!;
  const t90 = (arr: number[]) => (arr.findIndex((v, i) => i >= 12 && v >= 0.9 * goal) - 12) * DT * 1000;
  out.entradaTactil = {
    steerRangePx: TOUCH.steerRange, deadZone: TOUCH.deadZone, driftTrigger: TOUCH.driftTrigger, driftDwellMs: (TOUCH as { driftDwellMs?: number }).driftDwellMs ?? null,
    pxParaDerrape: driftPx, saltoAlSalirZonaMuerta: f(dzJump),
    temblorParado_sigma: f(jitter, 4), latenciaFlick90pcMs: f(t90(o), 0),
  };
}

// 8. Franja de recto cruzado: px del dedo (respecto al origen, derrape a la derecha) con |giro en 3 s| <= 10°
{
  const FR = 1000 / 60;
  const giro3s = (px: number) => {
    const s = fast();
    const g = new FingerGesture(200, 500, 0);
    let now = 0;
    const paso = (x: number, wantDrift: boolean) => {
      now += FR;
      g.move(200 + x, 500, now);
      stepKart(s, base({ drift: wantDrift && g.driftSide !== 0, steer: g.driftSide !== 0 ? g.steer : g.plainSteer, driftSide: g.driftSide }), DT);
    };
    const trig = TOUCH.driftTrigger * TOUCH.steerRange;
    for (let i = 0; i < 90; i++) paso(Math.min(trig + 8, (i / 60) * (trig + 8)), true);
    for (let i = 0; i < 90; i++) paso(px, true);
    const h0 = s.heading;
    for (let i = 0; i < 180; i++) paso(px, true);
    return s.driftDir === 0 ? NaN : Math.abs(deg(s.heading - h0));
  };
  let minPx = Infinity, maxPx = -Infinity;
  for (let px = -TOUCH.driftCounterRange * TOUCH.steerRange - 10; px <= trigPx(); px += 0.5) {
    if (giro3s(px) <= 10) { minPx = Math.min(minPx, px); maxPx = Math.max(maxPx, px); }
  }
  out.franjaRectoCruzadoPx = { minPx, maxPx, anchoPx: f(maxPx - minPx, 1) };
  out.contravolanteTope = { dedoPx: -TOUCH.driftCounterRange * TOUCH.steerRange, giroGrados3s: f(giro3s(-TOUCH.driftCounterRange * TOUCH.steerRange), 1) };
}
function trigPx() { return TOUCH.driftTrigger * TOUCH.steerRange; }

out.tuning = { hopTime: KART.hopTime, hopHeight: KART.hopHeight, driftTurnBase: KART.driftTurnBase, driftTurnClose: KART.driftTurnClose, driftStraightAt: KART.driftStraightAt, driftOpenMax: KART.driftOpenMax, driftSlipBase: KART.driftSlipBase, driftSlipRange: KART.driftSlipRange, driftCounterRange: TOUCH.driftCounterRange };

const json = JSON.stringify(out, null, 2);
const dest = process.argv[2];
if (dest) writeFileSync(dest, json + "\n");
console.log(json);

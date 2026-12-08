// Mide el derrape (saltito, giro, recto cruzado, entrada suave, carga, ángulo de carrocería) y la entrada táctil
// importando el código del repo sin tocarlo. Uso: npm run derrape [-- ruta-salida.json]
import { createKart, stepKart, hopHeight, driftLevel, type KartInput, type KartState } from "../packages/shared/src/kart";
import { KART, PHYSICS_DT, TOUCH } from "../packages/shared/src/tuning";
import { FingerGesture } from "../apps/client/src/input/gestures";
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

// 7. Dedo (FingerGesture): escalón al salir de la zona muerta y derrape por arrastre
{
  const g = new FingerGesture(200, 500, 0);
  let driftPx = -1;
  for (let x = 200; x <= 320; x++) { g.move(x, 500); if (driftPx < 0 && g.driftSide !== 0) driftPx = x - 200; }
  const dz = new FingerGesture(200, 500, 0);
  let dzJump = 0;
  for (let x = 200; x < 260; x++) { dz.move(x, 500); if (dz.steer !== 0) { dzJump = dz.steer; break; } }
  out.entradaTactil = { steerRangePx: TOUCH.steerRange, deadZone: TOUCH.deadZone, driftTrigger: TOUCH.driftTrigger, pxParaDerrape: driftPx, saltoAlSalirZonaMuerta: f(dzJump) };
}

out.tuning = { hopTime: KART.hopTime, hopHeight: KART.hopHeight, driftTurnBase: KART.driftTurnBase, driftTurnClose: KART.driftTurnClose };

const json = JSON.stringify(out, null, 2);
const dest = process.argv[2];
if (dest) writeFileSync(dest, json + "\n");
console.log(json);

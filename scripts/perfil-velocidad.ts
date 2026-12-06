// Perfil de velocidad de una vuelta del bot a fondo (sin turbos de suelo ni rampas opcionales según flags).
// Uso: npx tsx scripts/perfil-velocidad.ts <id-circuito> [--sin-freno] [--csv salida.csv]
// Para cada tramo de 10 m escribe velocidad, radio con signo (+ = izquierda), peralte, tope de agarre
// (`gripCap`), choques con el borde y si el peralte está orientado hacia el interior de la curva.
import { writeFileSync } from "node:fs";
import { TRACKS, buildTrackFromDef, createKart, createProgress, needsRespawn, respawnKart, updateProgress, stepKartOnTrack, botInput, pointAt, PHYSICS_DT, KART } from "@derrape/shared";

const id = process.argv[2] ?? "laguna-de-las-animas";
const noBrake = process.argv.includes("--sin-freno");
const csvIdx = process.argv.indexOf("--csv");
const def = await TRACKS.find((t) => t.id === id)!.load();
const track = buildTrackFromDef(def);

function signedRadius(d: number): number {
  const a = pointAt(track, d - 8);
  const b = pointAt(track, d);
  const c = pointAt(track, d + 8);
  const cross = (b.x - a.x) * (c.z - b.z) - (b.z - a.z) * (c.x - b.x);
  const ab = Math.hypot(b.x - a.x, b.z - a.z), bc = Math.hypot(c.x - b.x, c.z - b.z), ac = Math.hypot(c.x - a.x, c.z - a.z);
  const area2 = Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x));
  if (area2 < 1e-3) return Infinity;
  // cross > 0 = giro a la derecha (negativo = izquierda, como el peralte con signo opuesto: R<0 con bank>0 es peralte bien orientado)
  return Math.sign(cross) * (ab * bc * ac) / (2 * area2);
}

const pose = pointAt(track, 0);
const s = createKart(pose.x, pose.z, pose.heading);
s.speed = 12;
const p = createProgress();
let time = 0, respawns = 0;
const bins = new Map<number, { v: number[]; cap: number; wall: number; brake: number }>();
let lastSpeed = s.speed;
while (p.finishTime === null && time < 150) {
  const inp = botInput({ lane: 0, lookAhead: 12 }, s, track);
  if (noBrake) { inp.throttle = true; inp.brake = false; }
  const c = stepKartOnTrack(s, inp, PHYSICS_DT, track);
  const key = Math.floor(c.distance / 10) * 10;
  const b = bins.get(key) ?? { v: [], cap: Infinity, wall: 0, brake: 0 };
  b.v.push(s.speed);
  if (s.gripCap > 0) b.cap = Math.min(b.cap, s.gripCap);
  if (s.speed < lastSpeed - 0.6) b.wall++;
  if (inp.brake) b.brake++;
  bins.set(key, b);
  lastSpeed = s.speed;
  time += PHYSICS_DT;
  updateProgress(p, track, c.distance, time, 1);
  if (needsRespawn(s, p, PHYSICS_DT)) { respawnKart(s, p, track); respawns++; }
}
// Peralte mal orientado: curva cerrada (R < 100 m) con peralte > 5° hacia el lado de fuera.
let mal = 0, curvaMetros = 0, lentos = 0, porAgarre = 0, porBorde = 0, porFreno = 0, vminCurva = Infinity, dVmin = 0;
for (const [d, b] of bins) {
  const r = signedRadius(d + 5);
  const bank = pointAt(track, d + 5).bank;
  if (Number.isFinite(r) && Math.abs(r) < 100) {
    curvaMetros += 10;
    if (Math.sign(r) * Math.sign(bank) > 0 && Math.abs(bank) > 5) mal += 10;
    const vmin = Math.min(...b.v);
    if (vmin < vminCurva) { vminCurva = vmin; dVmin = d; }
    if (vmin < 0.9 * KART.maxSpeed) {
      lentos += 10;
      if (b.brake > 0) porFreno += 10;
      else if (b.wall > 0) porBorde += 10;
      else if (vmin <= b.cap + 0.3) porAgarre += 10;
    }
  }
}
console.log(`curvas R<100: ${curvaMetros} m; peralte mal orientado: ${mal} m; tramos < 90% de la punta: ${lentos} m (agarre ${porAgarre}, borde ${porBorde}, freno ${porFreno}); vmin en curva ${vminCurva.toFixed(1)} m/s en ${dVmin} m`);
console.log(`${id}: largo ${track.length.toFixed(0)} m, vuelta ${p.finishTime?.toFixed(1)} s, reapariciones ${respawns}, punta ${KART.maxSpeed}`);
const rows: string[] = ["d,vmin,vmed,radio,peralte,gripCap,saltosBajada,frenos"];
for (const [d, b] of [...bins.entries()].sort((x, y) => x[0] - y[0])) {
  const mid = d + 5;
  const r = signedRadius(mid);
  const bank = pointAt(track, mid).bank;
  rows.push([d, Math.min(...b.v).toFixed(1), (b.v.reduce((x, y) => x + y, 0) / b.v.length).toFixed(1), Number.isFinite(r) ? r.toFixed(0) : "inf", bank.toFixed(0), Number.isFinite(b.cap) ? b.cap.toFixed(1) : "-", b.wall, b.brake].join(","));
}
if (csvIdx > 0) writeFileSync(process.argv[csvIdx + 1]!, rows.join("\n") + "\n");
console.log(rows.join("\n"));

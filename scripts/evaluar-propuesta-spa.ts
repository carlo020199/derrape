// Evalúa con el motor real la propuesta de trazado de Gemini (/workspace/derrape-plan-circuito/gemini/spa.md): radio mínimo, pendiente y vuelta del bot.
// Uso: npx tsx scripts/evaluar-propuesta-spa.ts
import { buildTrackFromDef, createKart, createProgress, needsRespawn, respawnKart, updateProgress, stepKartOnTrack, botInput, pointAt, PHYSICS_DT, type TrackDef } from "@derrape/shared";

// Puntos de control de spa.md (x, z, y, peralte), ya en metros y espejados en x como en el Desván.
const G: [number, number, number, number][] = [[-40,-320,0,0],[-40,-220,-4,0],[-25,-140,-6,-16],[20,-70,6,18],[85,-10,18,12],[140,60,20,0],[200,150,20,0],[250,260,18,-4],[280,370,15,0],[250,450,10,-18],[170,490,4,-22],[80,470,0,-14],[10,420,-2,14],[-50,350,-4,10],[-110,300,-2,-12],[-170,210,0,16],[-220,100,0,12],[-240,-20,0,0],[-220,-130,0,-10],[-170,-220,0,14],[-110,-270,0,-14],[-60,-310,0,0]];
const def: TrackDef = { id: "gemini", name: "gemini", theme: "pruebas", laps: 1, width: 16, verge: 3, control: G.map(([x, z, y, bank]) => ({ x: -x, z, y, bank })), itemRows: [], seed: 1 };
const t = buildTrackFromDef(def);
const radio = (d: number) => {
  const a = pointAt(t, d - 8), b = pointAt(t, d), c = pointAt(t, d + 8);
  const ab = Math.hypot(b.x - a.x, b.z - a.z), bc = Math.hypot(c.x - b.x, c.z - b.z), ac = Math.hypot(c.x - a.x, c.z - a.z);
  const ar = Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x));
  return ar < 1e-3 ? Infinity : (ab * bc * ac) / (2 * ar);
};
let minR = Infinity, m25 = 0, m40 = 0;
for (let d = 10; d < t.length - 10; d += 2) { const r = radio(d); minR = Math.min(minR, r); if (r < 25) m25 += 2; if (r < 40) m40 += 2; }
let maxGrade = 0;
for (let d = 0; d < t.length - 2; d += 2) maxGrade = Math.max(maxGrade, Math.abs(pointAt(t, d + 2).y - pointAt(t, d).y) / 2);
const pose = pointAt(t, 0);
const s = createKart(pose.x, pose.z, pose.heading);
s.speed = 12;
const p = createProgress();
let time = 0, resp = 0, vmin = Infinity;
while (p.finishTime === null && time < 200) {
  const c = stepKartOnTrack(s, botInput({ lane: 0, lookAhead: 12 }, s, t), PHYSICS_DT, t);
  time += PHYSICS_DT;
  if (time > 3) vmin = Math.min(vmin, s.speed);
  updateProgress(p, t, c.distance, time, 1);
  if (needsRespawn(s, p, PHYSICS_DT)) { respawnKart(s, p, t); resp++; }
}
console.log(JSON.stringify({ largo: +t.length.toFixed(0), radioMinimo: +minR.toFixed(1), metrosRadioMenor25: m25, metrosRadioMenor40: m40, pendienteMax: +maxGrade.toFixed(2), bot: { tiempo: p.finishTime, reapariciones: resp, velocidadMinima: +vmin.toFixed(1) } }));

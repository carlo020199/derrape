// Barrido en simulación: en qué tramos de la Laguna cabe un contravolante a tope de 3 s sin salirse del asfalto.
import { createKart, stepKartOnTrack } from "../packages/shared/src/index";
import { pointAt, type Track } from "../packages/shared/src/track";
import { findTrack } from "../packages/shared/src/tracks/index";
import { buildTrackFromDef } from "../packages/shared/src/tracks/types";
import { PHYSICS_DT } from "../packages/shared/src/tuning";
const def = await findTrack("laguna-de-las-animas")!.load();
const track: Track = buildTrackFromDef(def);
const deg = (r: number) => (r * 180) / Math.PI;
/** side 1 = derrape a la izquierda (abre hacia la derecha). lat0 > 0: a la izquierda del eje. */
function run(d0: number, lat0: number, side: number, straightS: number, openS: number) {
  const p = pointAt(track, d0, lat0);
  const s = createKart(p.x, p.z, p.heading);
  s.speed = 25;
  let first = true;
  const step = (steer: number, drift: boolean) => {
    const r = stepKartOnTrack(s, { steer, throttle: true, brake: false, drift, driftSide: drift && first ? -side : 0 }, PHYSICS_DT, track);
    if (drift) first = false;
    return r;
  };
  for (let i = 0; i < 30; i++) step(0, false);
  let off = 0, maxL = -99, minL = 99;
  const chk = (c: { lateral: number; width: number }) => {
    if (c.lateral > maxL) maxL = c.lateral;
    if (c.lateral < minL) minL = c.lateral;
    if (s.surface !== "road" || Math.abs(c.lateral) > c.width / 2) off++;
  };
  for (let i = 0; i < Math.round(0.4 / PHYSICS_DT); i++) chk(step(0, true));
  for (let i = 0; i < Math.round(straightS / PHYSICS_DT); i++) chk(step(side * 0.6, true));
  const h0 = s.heading;
  for (let i = 0; i < Math.round(openS / PHYSICS_DT); i++) chk(step(side, true));
  return { dh: deg(s.heading - h0), off, maxL, minL, dd: s.driftDir };
}
const out: string[] = [];
for (const side of [1, -1]) for (const lat of [-6, -4, -2, 0, 2, 4, 6]) for (const ST of [0.2, 0.6]) {
  const ok: number[] = [];
  for (let d = 20; d < track.length - 150; d += 10) {
    const r = run(d, lat, side, ST, 3.0);
    if (r.off === 0 && Math.abs(r.dh) > 28 && r.dd === side) ok.push(d);
  }
  out.push("side " + side + " lat " + lat + " ST " + ST + ": " + ok.length + " ok: " + ok.slice(0, 40).join(","));
}
console.log(out.join("\n"));

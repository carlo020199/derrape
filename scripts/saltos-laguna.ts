// Simula cada rampa de un circuito con entrada a distintas velocidades, siguiendo el eje con un volante sencillo.
// Uso: npx tsx scripts/saltos-laguna.ts [id-circuito]
import { TRACKS, buildTrackFromDef, createKart, stepKartOnTrack, pointAt, surfaceAt, PHYSICS_DT } from "@derrape/shared";

const id = process.argv[2] ?? "laguna-de-las-animas";
const track = buildTrackFromDef(await TRACKS.find((t) => t.id === id)!.load());
// SIN_TURBOS=1 quita los turbos de suelo (entrada a la velocidad indicada, sin impulso previo).
if (process.env.SIN_TURBOS === "1") track.zones = track.zones.filter((z) => !z.type.startsWith("boost"));
const antes = Number(process.env.ANTES ?? 40);
for (const z of track.zones.filter((q) => q.type === "ramp" && q.size)) {
  for (const v of [26, 39, 45.5, 60]) {
    const start = pointAt(track, z.from - antes, 0);
    const s = createKart(start.x, start.z, start.heading);
    s.speed = v;
    let airFrom = -1;
    let msg = "no despega";
    for (let i = 0; i < 60 * 8; i++) {
      const c0 = pointAt(track, 0); void c0;
      // volante: apuntar 12 m por delante en el eje
      const here = stepKartOnTrack(s, { steer: 0, throttle: true, brake: false, drift: false }, 0, track);
      const target = pointAt(track, here.distance + 12, 0);
      let diff = Math.atan2(target.x - s.x, target.z - s.z) - s.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const was = s.airborne;
      const c = stepKartOnTrack(s, { steer: Math.max(-1, Math.min(1, -diff * 3.4)), throttle: true, brake: false, drift: false }, PHYSICS_DT, track);
      if (!was && s.airborne) airFrom = c.distance;
      if (was && !s.airborne) {
        msg = `vuelo ${((c.distance - airFrom + track.length) % track.length).toFixed(0)} m, aterriza en ${c.distance.toFixed(0)} m, lateral ${c.lateral.toFixed(1)} (calzada ±${(c.width / 2).toFixed(0)}), superficie ${surfaceAt(track, c)}, v ${s.speed.toFixed(1)}, turbo ${s.boostMult.toFixed(2)}x`;
        break;
      }
    }
    console.log(`${z.size} @${z.from.toFixed(0)} m, entrada ${v} m/s: ${msg}`);
  }
}

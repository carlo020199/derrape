// Humo de red del ángulo de carrocería: un cliente manda su estado con `slip` (y otro sin él, como un cliente antiguo)
// y el otro lo recibe por el servidor, acotado a [-1, 1].
//
//   npm run dev -w @derrape/server   (en otra terminal)
//   npx tsx scripts/smoke-slip.ts
import { Client } from "colyseus.js";
import { MSG, ROOM_RACE, SERVER_PORT, type CountdownMessage, type LobbyMessage, type StatesMessage } from "@derrape/shared";

const endpoint = process.env.SMOKE_SERVER ?? `ws://127.0.0.1:${SERVER_PORT}`;
const client = new Client(endpoint);
const host = await client.create(ROOM_RACE, { name: "Ana", color: 0, character: "lia", kart: "chispa" });
const lobby = await new Promise<LobbyMessage>((r) => host.onMessage(MSG.lobby, r));
host.send(MSG.setTrack, { trackId: "pruebas" });
await new Promise((r) => setTimeout(r, 100));
const guest = await client.joinById(lobby.code, { name: "Beto", color: 1, character: "kiko", kart: "pulga" });
await new Promise<LobbyMessage>((r) => guest.onMessage(MSG.lobby, r));
const cd = new Promise<CountdownMessage>((r) => host.onMessage(MSG.countdown, r));
host.send(MSG.start);
const start = await cd;
await new Promise((r) => setTimeout(r, start.seconds * 1000 + 300));

const base = { z: 0, heading: 0, speed: 20, driftDir: 1, driftLevel: 1, hop: 0, boosting: false, spinning: false, shield: false, respawns: 0 };
const seen: Record<string, number | undefined> = {};
guest.onMessage(MSG.states, (m: StatesMessage) => {
  for (const k of m.karts) seen[k.id] = k.s.slip;
});
const hostId = host.sessionId;
const guestId = guest.sessionId;
// Ana manda slip fuera de rango (se acota); Beto no manda (cliente antiguo).
for (let i = 0; i < 20; i++) {
  host.send(MSG.state, { ...base, x: i * 0.1, slip: 5 });
  guest.send(MSG.state, { ...base, x: 3 + i * 0.1 });
  await new Promise((r) => setTimeout(r, 60));
}
console.log(JSON.stringify({ slipDeAna: seen[hostId], slipDeBeto: seen[guestId] }));
const ok = seen[hostId] === 1 && seen[guestId] === undefined;
console.log(ok ? "smoke slip OK" : "smoke slip FALLO");
await guest.leave();
await host.leave();
process.exit(ok ? 0 : 1);

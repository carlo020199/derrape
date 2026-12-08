import { describe, expect, it } from "vitest";
import {
  CUP,
  KART,
  MAX_PLAUSIBLE_SPEED,
  RACE,
  buildTrackFromDef,
  findTrack,
  gridPose,
  pointAt,
  type NetItemEvent,
  type NetKartState,
  type Track,
} from "@derrape/shared";
import { FINISH_GRACE, RaceLogic } from "./raceLogic";

function net(x: number, z: number, respawns = 0): NetKartState {
  return { x, z, heading: 0, speed: 20, driftDir: 0, driftLevel: 0, hop: 0, boosting: false, spinning: false, shield: false, respawns };
}

const gridPoseX = (track: Track, slot: number) => gridPose(track, slot).x;
const gridPoseZ = (track: Track, slot: number) => gridPose(track, slot).z;

async function loadTrack(id: string): Promise<Track> {
  return buildTrackFromDef(await findTrack(id)!.load());
}

/** Sala con dos jugadores ya en carrera (pasada la cuenta atrás). Devuelve el reloj. */
async function racingRoom() {
  const room = new RaceLogic("ABCD");
  room.addPlayer("a", "Ana");
  room.addPlayer("b", "Beto");
  room.setTrack("a", "pruebas");
  const start = await room.startRace("a", 0);
  expect(typeof start).not.toBe("string");
  room.tick(RACE.countdown * 1000);
  expect(room.phase).toBe("racing");
  return { room, now: RACE.countdown * 1000 };
}

/**
 * Hace avanzar a un jugador por la pista a `speed` m/s mandando estados cada 50 ms,
 * desde su sitio en la parrilla, durante `seconds`. Devuelve el reloj final.
 */
function drive(room: RaceLogic, track: Track, id: string, slot: number, from: number, seconds: number, speed: number) {
  // Distancia inicial: la de la parrilla (negativa, detrás de la meta), igual que gridPose.
  let d = -6 - Math.floor(slot / 2) * 6 - (slot % 2 === 1 ? 3 : 0);
  let now = from;
  for (let t = 0; t < seconds; t += 0.05) {
    d += speed * 0.05;
    now = from + t * 1000;
    const p = pointAt(track, d);
    room.onState(id, net(p.x, p.z), now);
  }
  return now;
}

describe("sala", () => {
  it("el primero en entrar es el anfitrión y cada uno tiene un color distinto", () => {
    const room = new RaceLogic("ABCD");
    room.addPlayer("a", "Ana", 2);
    room.addPlayer("b", "Beto", 2); // quiere el mismo color
    const lobby = room.lobby();
    expect(lobby.players.find((p) => p.id === "a")!.host).toBe(true);
    expect(lobby.players[0]!.color).toBe(2);
    expect(lobby.players[1]!.color).not.toBe(2);
  });

  it("no deja coger un color ocupado", () => {
    const room = new RaceLogic("ABCD");
    room.addPlayer("a", "Ana", 0);
    room.addPlayer("b", "Beto", 1);
    expect(room.setProfile("b", undefined, 0)).toMatch(/color/);
    expect(room.setProfile("b", "Bea", 3)).toBeNull();
    expect(room.lobby().players[1]).toMatchObject({ name: "Bea", color: 3 });
  });

  it("cada jugador elige personaje y coche; los ids inválidos se rechazan o se sustituyen", () => {
    const room = new RaceLogic("ABCD");
    room.addPlayer("a", "Ana", 0, "nonna-pina", "tanque");
    room.addPlayer("b", "Beto", 1, "no-existe", 42);
    expect(room.lobby().players[0]).toMatchObject({ character: "nonna-pina", kart: "tanque" });
    expect(room.lobby().players[1]).toMatchObject({ character: "lia", kart: "hueso" });
    expect(room.setProfile("b", undefined, undefined, "kiko", "pulga")).toBeNull();
    expect(room.lobby().players[1]).toMatchObject({ character: "kiko", kart: "pulga" });
    expect(room.setProfile("b", undefined, undefined, "nadie")).toMatch(/personaje/);
    expect(room.setProfile("b", undefined, undefined, undefined, "nada")).toMatch(/coche/);
    expect(room.lobby().players[1]).toMatchObject({ character: "kiko", kart: "pulga" });
  });

  it("dos jugadores pueden repetir personaje y coche", () => {
    const room = new RaceLogic("ABCD");
    room.addPlayer("a", "Ana", 0, "tocho", "flecha");
    room.addPlayer("b", "Beto", 1, "tocho", "flecha");
    expect(room.lobby().players.map((p) => p.character)).toEqual(["tocho", "tocho"]);
  });

  it("los nombres se limpian y tienen un máximo", () => {
    const room = new RaceLogic("ABCD");
    room.addPlayer("a", "   ");
    room.addPlayer("b", "Un nombre larguísimo de verdad");
    const [a, b] = room.lobby().players;
    expect(a!.name).toBe("Piloto");
    expect(b!.name.length).toBeLessThanOrEqual(12);
  });

  it("máximo 8 jugadores", () => {
    const room = new RaceLogic("ABCD");
    for (let i = 0; i < 8; i++) room.addPlayer(`p${i}`, `P${i}`);
    expect(() => room.addPlayer("p8", "P8")).toThrow();
  });

  it("si el anfitrión se va, manda el siguiente", () => {
    const room = new RaceLogic("ABCD");
    room.addPlayer("a", "Ana");
    room.addPlayer("b", "Beto");
    room.removePlayer("a");
    expect(room.host).toBe("b");
    room.addPlayer("c", "Cris");
    room.setConnected("b", false);
    expect(room.host).toBe("c");
  });

  it("solo el anfitrión empieza, y con al menos 2 jugadores", async () => {
    const room = new RaceLogic("ABCD");
    room.addPlayer("a", "Ana");
    expect(await room.startRace("a", 0)).toMatch(/al menos/);
    room.addPlayer("b", "Beto");
    expect(await room.startRace("b", 0)).toMatch(/anfitrión/);
    const msg = await room.startRace("a", 0);
    expect(msg).toMatchObject({ trackId: room.trackId, seconds: RACE.countdown, grid: ["a", "b"] });
    expect(room.phase).toBe("countdown");
  });

  it("solo el anfitrión elige circuito y tiene que existir", () => {
    const room = new RaceLogic("ABCD");
    room.addPlayer("a", "Ana");
    room.addPlayer("b", "Beto");
    expect(room.setTrack("b", "pruebas")).not.toBeNull();
    expect(room.setTrack("a", "no-existe")).not.toBeNull();
    expect(room.setTrack("a", "pruebas")).toBeNull();
    expect(room.lobby().trackId).toBe("pruebas");
  });

  it("copa sol prepara 5 circuitos y suma puntos", async () => {
    const room = new RaceLogic("ABCD");
    room.addPlayer("a", "Ana");
    room.addPlayer("b", "Beto");
    expect(room.setTrack("a", "cup-sol")).toBeNull();
    expect(room.lobby().mode).toBe("cup-sol");
    expect(room.lobby().cup).toMatchObject({ name: "Copa Sol", race: 1, total: 5 });
    const start = await room.startRace("a", 0);
    expect(start).toMatchObject({ trackId: "paseo-del-puerto" });
    const now = RACE.countdown * 1000;
    room.tick(now);
    expect(room.phase).toBe("racing");
    // Con el otro desconectado basta con que termine el anfitrión.
    room.setConnected("b", false);
    const track = await loadTrack("paseo-del-puerto");
    const lapsTime = (track.length * 3 + 40) / KART.maxSpeed;
    const end = drive(room, track, "a", 0, now, lapsTime, KART.maxSpeed);
    const out = room.tick(end);
    expect(out.results).not.toBeNull();
    expect(out.results!.cup?.finished).toBe(false);
    expect(out.results!.cup?.scores.find((s) => s.id === "a")?.points).toBe(CUP.points[0]);
    expect(room.lobby().cup?.race).toBe(2);
    expect(room.lobby().mode).toBe("cup-sol");
  });
});

describe("carrera", () => {
  it("la cuenta atrás pasa a carrera a su hora", async () => {
    const room = new RaceLogic("ABCD");
    room.addPlayer("a", "Ana");
    room.addPlayer("b", "Beto");
    await room.startRace("a", 1000);
    room.tick(1000 + RACE.countdown * 1000 - 1);
    expect(room.phase).toBe("countdown");
    room.tick(1000 + RACE.countdown * 1000);
    expect(room.phase).toBe("racing");
  });

  it("cuenta vueltas con los estados de los clientes y ordena por posición", async () => {
    const { room, now } = await racingRoom();
    const track = await loadTrack("pruebas");
    drive(room, track, "a", 0, now, 10, 20);
    drive(room, track, "b", 1, now, 10, 15);
    const snap = room.snapshot(now + 10_000);
    expect(snap.karts.find((k) => k.id === "a")).toMatchObject({ position: 1, lap: 1 });
    expect(snap.karts.find((k) => k.id === "b")).toMatchObject({ position: 2 });
  });

  it("termina cuando todos llegan y da los resultados en orden", async () => {
    const { room, now } = await racingRoom();
    const track = await loadTrack("pruebas");
    const lapsTime = (track.length * 3 + 40) / KART.maxSpeed;
    drive(room, track, "a", 0, now, lapsTime, KART.maxSpeed);
    expect(room.tick(now + lapsTime * 1000).results).toBeNull(); // falta "b"
    const end = drive(room, track, "b", 1, now, lapsTime + 5, KART.maxSpeed * 0.95);
    const results = room.tick(end).results;
    expect(results?.results.map((r) => r.id)).toEqual(["a", "b"]);
    expect(results!.results[0]!.time).toBeGreaterThan(0);
    expect(room.phase).toBe("lobby");
  });

  it(`si alguien no llega, la carrera acaba ${FINISH_GRACE} s después del primero`, async () => {
    const { room, now } = await racingRoom();
    const track = await loadTrack("pruebas");
    const lapsTime = (track.length * 3 + 40) / KART.maxSpeed;
    const finish = drive(room, track, "a", 0, now, lapsTime, KART.maxSpeed);
    drive(room, track, "b", 1, now, 5, 10); // "b" se queda atrás
    expect(room.tick(finish + 1000).results).toBeNull();
    const results = room.tick(finish + FINISH_GRACE * 1000 + 100).results;
    expect(results?.results).toMatchObject([
      { id: "a", position: 1 },
      { id: "b", position: 2, time: null },
    ]);
  });

  it("quien no manda estados no aparece por delante de los que corren", async () => {
    const { room, now } = await racingRoom();
    const track = await loadTrack("pruebas");
    // Solo "b" (segundo en parrilla) corre; "a" se ha quedado sin conexión en la salida.
    drive(room, track, "b", 1, now, 3, 15);
    room.onState("a", net(gridPoseX(track, 0), gridPoseZ(track, 0)), now); // un único estado parado
    const snap = room.snapshot(now + 3000);
    expect(snap.karts.find((k) => k.id === "b")!.position).toBe(1);
  });

  it("un salto imposible (teletransporte) no cuenta para el progreso", async () => {
    const { room, now } = await racingRoom();
    const track = await loadTrack("pruebas");
    drive(room, track, "a", 0, now, 2, 20);
    const far = pointAt(track, track.length * 0.6);
    room.onState("a", net(far.x, far.z), now + 2100);
    const lapBefore = room.snapshot(now + 2100).karts.find((k) => k.id === "a")!;
    expect(lapBefore.lap).toBe(1);
    // Pero reaparecer (respawns cambia) sí se acepta como salto legítimo.
    const back = pointAt(track, 5);
    room.onState("a", net(back.x, back.z, 1), now + 2200);
    expect(room.snapshot(now + 2200).karts.find((k) => k.id === "a")!.s.respawns).toBe(1);
  });

  it("el raíl triturbo (78 m/s) no es un salto sospechoso: su progreso cuenta", async () => {
    expect(MAX_PLAUSIBLE_SPEED).toBeGreaterThan(78);
    expect(MAX_PLAUSIBLE_SPEED).toBeLessThan(150);
    const { room, now } = await racingRoom();
    const track = await loadTrack("pruebas");
    // «a» rueda a 78 m/s y «b» a 30: si el servidor descartara los estados de «a», «b» iría primero.
    const sim = new Sim(room, track);
    sim.now = now;
    sim.run(3, { a: 78, b: 30 });
    expect(room.snapshot(sim.now).karts.find((k) => k.id === "a")!.position).toBe(1);
  });

  it("a 150 m/s (más de lo que da ningún turbo) el servidor descarta los estados: no cuentan para el progreso", async () => {
    const { room, now } = await racingRoom();
    const sim = new Sim(room, await loadTrack("pruebas"));
    sim.now = now;
    sim.run(3, { a: 150, b: 30 });
    expect(room.snapshot(sim.now).karts.find((k) => k.id === "a")!.position).toBe(2);
  });

  it("el ángulo de carrocería `slip` es opcional y se acota a [-1, 1]; un valor no numérico descarta el estado", async () => {
    const { room, now } = await racingRoom();
    const kartA = () => room.snapshot(now).karts.find((k) => k.id === "a");
    room.onState("a", net(0, 0), now);
    expect(kartA()!.s.slip).toBeUndefined(); // cliente antiguo: sin slip
    room.onState("a", { ...net(0, 0), slip: 0.5 }, now);
    expect(kartA()!.s.slip).toBe(0.5);
    room.onState("a", { ...net(0, 0), slip: 9 }, now);
    expect(kartA()!.s.slip).toBe(1);
    room.onState("a", { ...net(0, 0), slip: -9 }, now);
    expect(kartA()!.s.slip).toBe(-1);
    room.onState("a", { ...net(0, 0), slip: 0.2 }, now);
    room.onState("a", { ...net(0, 0), slip: Number.NaN }, now);
    room.onState("a", { ...net(0, 0), slip: "mucho" as unknown as number }, now);
    expect(kartA()!.s.slip).toBe(0.2); // los dos últimos se ignoran
  });

  it("ignora estados con datos basura", async () => {
    const { room, now } = await racingRoom();
    room.onState("a", { ...net(0, 0), x: Number.NaN }, now);
    room.onState("a", "hola" as unknown as NetKartState, now);
    expect(room.snapshot(now).karts.find((k) => k.id === "a")).toBeUndefined();
  });
});

/**
 * Simulación de una carrera de dos jugadores al ritmo del servidor (un estado y un tick cada 50 ms).
 * Cada jugador avanza por el centro de la pista a la velocidad que se le diga.
 */
class Sim {
  now = RACE.countdown * 1000;
  events: NetItemEvent[] = [];
  private d = new Map<string, number>();
  constructor(
    readonly room: RaceLogic,
    readonly track: Track,
  ) {
    // Distancia inicial: la de la parrilla (negativa, detrás de la meta), igual que gridPose.
    this.d.set("a", -6);
    this.d.set("b", -9);
  }
  run(seconds: number, speeds: Record<string, number>) {
    for (let t = 0; t < seconds; t += 0.05) {
      this.now += 50;
      for (const [id, v] of Object.entries(speeds)) {
        const d = this.d.get(id)! + v * 0.05;
        this.d.set(id, d);
        const p = pointAt(this.track, d);
        this.room.onState(id, { ...net(p.x, p.z), heading: p.heading, speed: v }, this.now);
      }
      this.events.push(...this.room.tick(this.now).events);
    }
  }
  use(id: string, action: "use" | "forward" | "back") {
    this.events.push(...this.room.useItem(id, action));
  }
}

async function itemRace() {
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const room = new RaceLogic("ABCD", random);
  room.addPlayer("a", "Ana");
  room.addPlayer("b", "Beto");
  room.setTrack("a", "pruebas");
  await room.startRace("a", 0);
  room.tick(RACE.countdown * 1000);
  return new Sim(room, await loadTrack("pruebas"));
}

describe("objetos en red", () => {
  it("a 78 m/s (3,9 m entre estados) un kart que pasa por una fila de cajas igualmente recoge una", async () => {
    const sim = await itemRace();
    sim.run((sim.track.length * 0.12 + 20) / 78, { a: 78 });
    expect(sim.events).toContainEqual({ type: "pickup", kart: "a" });
  });

  it("pasar por una fila de cajas da un objeto (lo decide el servidor) tras la ruleta", async () => {
    const sim = await itemRace();
    // La primera fila de cajas está al 12 % de la vuelta.
    sim.run((sim.track.length * 0.12 + 20) / 20, { a: 20 });
    expect(sim.events).toContainEqual({ type: "pickup", kart: "a" });
    const a = sim.room.snapshot(sim.now).karts.find((k) => k.id === "a")!;
    expect(a.item).not.toBeNull();
    expect(sim.room.snapshot(sim.now).items!.hiddenBoxes.length).toBeGreaterThan(0);
  });

  it("sin objeto, o con una acción rara, no pasa nada", async () => {
    const sim = await itemRace();
    sim.run(0.5, { a: 10 });
    expect(sim.room.useItem("a", "forward")).toEqual([]);
    sim.room.kartOf("a")!.item = "nitro";
    expect(sim.room.useItem("a", "volar")).toEqual([]);
    expect(sim.room.useItem("a", "forward")).toEqual([{ type: "use", kart: "a", item: "nitro" }]);
  });

  it("el aceite soltado detrás hace trompear al que viene detrás, y se sabe quién lo soltó", async () => {
    const sim = await itemRace();
    sim.run(2, { a: 20, b: 10 }); // Ana se escapa
    sim.room.kartOf("a")!.item = "oil";
    sim.use("a", "back");
    expect(sim.room.snapshot(sim.now).items!.oils).toHaveLength(1);
    sim.run(4, { a: 0, b: 15 }); // Ana para; Beto pasa por encima del aceite
    expect(sim.events).toContainEqual({ type: "hit", kart: "b", by: "oil", owner: "a" });
    expect(sim.room.snapshot(sim.now).items!.oils).toHaveLength(0);
  });

  it("el cohete alcanza al de delante", async () => {
    const sim = await itemRace();
    sim.run(2, { a: 20, b: 10 });
    sim.room.kartOf("b")!.item = "rocket";
    sim.use("b", "forward");
    expect(sim.room.snapshot(sim.now).items!.rockets).toHaveLength(1);
    sim.run(3, { a: 20, b: 10 });
    expect(sim.events).toContainEqual({ type: "hit", kart: "a", by: "rocket", owner: "b" });
  });

  it("el escudo para el golpe y se gasta", async () => {
    const sim = await itemRace();
    sim.run(2, { a: 20, b: 10 });
    sim.room.kartOf("a")!.item = "shield";
    sim.use("a", "use");
    sim.room.kartOf("b")!.item = "rocket";
    sim.use("b", "forward");
    sim.run(3, { a: 20, b: 10 });
    expect(sim.events).toContainEqual({ type: "blocked", kart: "a" });
    expect(sim.events.some((e) => e.type === "hit" && e.kart === "a")).toBe(false);
    expect(sim.room.kartOf("a")!.state.shieldTime).toBe(0);
  });
});

// Smoke de la Laguna de las Ánimas en el navegador (WebGL por software, 390×844 @2x): el piloto automático conduce una vuelta con la física
// real del cliente (`?correr=bot`) mientras se vigilan los errores de consola, las reapariciones y los saltos.
//
// Uso (con el cliente en marcha: `npm run dev -w @derrape/client`):
//   npx tsx scripts/smoke-laguna-bot.ts [urlBase] [segundosMax]
// Sale con código 1 si hay errores de consola, si reaparece o si no completa la vuelta.

import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://localhost:5173";
const maxSeconds = Number(process.argv[3] ?? 240);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"],
});
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const errors: string[] = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => {
  // Sin el servidor de salas en marcha, el cliente intenta conectar y falla: ruido conocido, no es de la pista.
  if (m.type() === "error" && !m.text().includes("ERR_CONNECTION_REFUSED")) errors.push(`console.error: ${m.text()}`);
});
await page.goto(`${base}/?track=${process.env.TRACK ?? "laguna-de-las-animas"}&foto=-6,0,0&correr=bot`);
await page.waitForFunction(() => (window as unknown as { __escena?: unknown }).__escena, null, { timeout: 90000 });

type Escena = { kart: { speed: number; airborne: boolean; boostMult: number }; progress: { lap: number; lapTimes: number[]; next: number }; respawns: number };
const read = () =>
  page.evaluate(() => {
    const e = (window as unknown as { __escena: Escena }).__escena;
    return { speed: e.kart.speed, air: e.kart.airborne, boost: e.kart.boostMult, lap: e.progress.lap, laps: e.progress.lapTimes, respawns: e.respawns };
  });

let landings = 0;
let wasAir = false;
let top = 0;
let fastest = 0;
const t0 = Date.now();
let last = await read();
while ((Date.now() - t0) / 1000 < maxSeconds && last.lap < 2) {
  await page.waitForTimeout(100);
  last = await read();
  if (wasAir && !last.air) landings++;
  wasAir = last.air;
  top = Math.max(top, last.speed);
  fastest = Math.max(fastest, last.boost);
}
const done = last.lap >= 2 && last.laps.length >= 1;
console.log(JSON.stringify({ vueltaCompleta: done, tiempoVuelta: last.laps[0] ?? null, reapariciones: last.respawns, saltosAterrizados: landings, velocidadMax: +top.toFixed(1), turboMax: fastest, segundosReales: Math.round((Date.now() - t0) / 1000), errores: errors.slice(0, 5) }));
await browser.close();
process.exit(done && last.respawns === 0 && errors.length === 0 ? 0 : 1);

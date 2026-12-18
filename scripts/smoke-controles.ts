// Smoke de los controles V2 en móvil 390×844 con un dedo simulado (CDP): arrastrar para girar, quedarse lejos para derrapar,
// volver hacia el origen (contravolante / recto cruzado) y soltar. Vigila los errores de consola.
//
// Uso (con el cliente en marcha: `npm run dev -w @derrape/client`):
//   npx tsx scripts/smoke-controles.ts [urlBase] [pista]
// Usa el Chrome del sistema (CHROME_PATH para cambiarlo) con WebGL por software, que va más lento que el tiempo real.
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://localhost:5173";
const track = process.argv[3] ?? "pruebas";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"],
});
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const errors: string[] = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));

await page.goto(`${base}/?track=${track}&foto=40,0,0&correr=1`);
await page.waitForFunction(() => (window as unknown as { __escena?: unknown }).__escena, null, { timeout: 90000 });
const cdp = await ctx.newCDPSession(page);
const touch = (type: "touchStart" | "touchMove" | "touchEnd", x: number, y = 620) =>
  cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
const kart = () =>
  page.evaluate(() => {
    const k = (window as unknown as { __escena: { kart: Record<string, number> } }).__escena.kart;
    return { speed: k.speed, heading: k.heading, driftDir: k.driftDir, driftSlip: k.driftSlip, driftSteer: k.driftSteer, charge: k.driftCharge };
  });
const f = (n: number) => Number(n.toFixed(3));
const log: Record<string, unknown> = {};

await touch("touchStart", 195);
// Acelerar hasta pasar de 12 m/s con el dedo quieto.
for (let i = 0; i < 120 && (await kart()).speed < 14; i++) await page.waitForTimeout(100);
log.velocidadAntes = f((await kart()).speed);

// Giro suave sin derrape: 25 px a la derecha.
for (let px = 0; px <= 25; px += 5) { await touch("touchMove", 195 + px); await page.waitForTimeout(30); }
await page.waitForTimeout(600);
const girando = await kart();
log.giroSuave = { driftDir: girando.driftDir, driftSteer: f(girando.driftSteer) };

// Derrape: arrastrar a 60 px (> 44 px de disparo), quedarse un instante y volver hacia el origen (contravolante) a 13 px.
// Se muestrea el kart cada ~40 ms: con WebGL por software el derrape puede acabar (muro) antes de poder mirarlo después.
const muestras: { dir: number; slip: number; speed: number; h: number }[] = [];
const muestrea = async (ms: number) => {
  for (let t = 0; t < ms; t += 40) {
    const k = await kart();
    muestras.push({ dir: k.driftDir, slip: k.driftSlip, speed: k.speed, h: k.heading });
    await page.waitForTimeout(40);
  }
};
for (let px = 25; px <= 60; px += 7) { await touch("touchMove", 195 + px); await page.waitForTimeout(25); }
await muestrea(400);
for (let px = 60; px >= 13; px -= 6) { await touch("touchMove", 195 + px); await page.waitForTimeout(25); }
await touch("touchMove", 195 + 13);
await muestrea(1500);
const enDerrape = muestras.filter((m) => m.dir !== 0);
log.derrape = {
  iniciado: enDerrape.length > 0,
  muestrasEnDerrape: enDerrape.length,
  slipMaxGrados: f(Math.max(0, ...enDerrape.map((m) => Math.abs(m.slip))) * (180 / Math.PI)),
  velocidadMin: f(Math.min(...muestras.map((m) => m.speed))),
};

await touch("touchEnd", 195);
await page.waitForTimeout(1200);
const fin = await kart();
log.trasSoltar = { driftDir: fin.driftDir, slipGrados: f((fin.driftSlip * 180) / Math.PI) };
await page.screenshot({ path: process.env.CAPTURA ?? "/tmp/smoke-controles.png" });
await browser.close();
console.log(JSON.stringify({ errores: errors, ...log }, null, 1));
process.exit(errors.length ? 1 : 0);

// Sonda de la cámara centrada: el bot conduce al jugador por un circuito (Laguna por defecto, ~40 s) y se mide dónde cae el kart en pantalla.
// Uso (con `npm run dev -w @derrape/client` en marcha): npx tsx scripts/sonda-centrado.ts [urlBase] [circuito]. Salida: peor desvío en % del ancho.
import { chromium } from "playwright-core";
const base = process.argv[2] ?? "http://localhost:5173";
const track = process.argv[3] ?? "laguna-de-las-animas";
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome", headless: true, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
await page.goto(`${base}/?track=${track}&foto=-16,0,0&correr=bot`, { timeout: 120000 });
await page.waitForFunction(() => (window as unknown as { __escena: any }).__escena, null, { timeout: 60000 });
const muestras: { t: number; x: number; heading: number; speed: number }[] = [];
for (let i = 0; i < 400; i++) {
  await page.waitForTimeout(100);
  const m = await page.evaluate(() => {
    const e = (window as unknown as { __escena: any }).__escena;
    const k = e.kart;
    const cam = e.camera;
    // Raíz del kart del jugador: el objeto del escenario más cercano a su estado.
    let best: any = null, bd = Infinity;
    e.scene.traverse((o: any) => {
      if (o.parent !== e.scene || !o.children?.length) return;
      const d = Math.hypot(o.position.x - k.x, o.position.z - k.z);
      if (d < bd) { bd = d; best = o; }
    });
    const p = best.position.clone().project(cam);
    return { x: p.x / 2, heading: k.heading, speed: k.speed };
  });
  muestras.push({ t: i * 0.1, ...m });
}
const enMarcha = muestras.filter((m) => m.speed > 5);
const peor = Math.max(...enMarcha.map((m) => Math.abs(m.x)));
const giro = enMarcha.reduce((a, m, i, arr) => (i ? a + Math.abs(Math.atan2(Math.sin(m.heading - arr[i - 1]!.heading), Math.cos(m.heading - arr[i - 1]!.heading))) : 0), 0);
console.log(JSON.stringify({ track, muestras: muestras.length, enMarcha: enMarcha.length, peorDesvioPctAncho: Math.round(peor * 1000) / 10, giroTotalGrados: Math.round((giro * 180) / Math.PI), velocidadMax: Math.max(...enMarcha.map((m) => m.speed)) }));
await browser.close();

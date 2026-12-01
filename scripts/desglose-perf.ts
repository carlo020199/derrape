// Desglose por nombre de lo que se dibuja de verdad en cada foto de la Laguna (onBeforeRender). Uso: tsx scripts/desglose-perf.ts http://localhost:5173
import { chromium } from "playwright-core";
const base = process.argv[2] ?? "http://localhost:5173";
const shots = process.env.FOTOS ? process.env.FOTOS.split(";") : ["-16,0,0", "14,0,0", "740,0,0", "197,0,64"];
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome", headless: true, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await ctx.addInitScript("window.__name = (f) => f;");
const page = await ctx.newPage();
for (const f of shots) {
  await page.goto(`${base}/?track=laguna-de-las-animas&foto=${f}`, { timeout: 120000 });
  await page.waitForFunction(() => (window as any).__escena, null, { timeout: 60000 });
  await page.waitForTimeout(4000);
  const r = await page.evaluate(
    () =>
      new Promise<Record<string, [number, number]>>((resolve) => {
        const e = (window as any).__escena;
        const acc: Record<string, [number, number]> = {};
        const prev: any[] = [];
        e.scene.traverse((o: any) => {
          if (!o.geometry) return;
          const old = o.onBeforeRender;
          prev.push([o, old]);
          o.onBeforeRender = function (...a: any[]) {
            const g = o.geometry;
            const t = (g.index ? g.index.count : g.getAttribute("position").count) / 3 * (o.isInstancedMesh ? o.count : 1);
            const k = o.name || o.parent?.name || g.type;
            (acc[k] ??= [0, 0]);
            acc[k]![0] += 0.5;
            acc[k]![1] += t / 2; // dos fotogramas medidos
            return old.apply(this, a);
          };
        });
        requestAnimationFrame(() => requestAnimationFrame(() => { for (const [o, old] of prev) o.onBeforeRender = old; resolve(acc); }));
      }),
  );
  const tot = Object.values(r).reduce((s, v) => [s[0]! + v[0], s[1]! + v[1]], [0, 0]);
  console.log(`\n== ${f}: ${tot[0]} llamadas ${Math.round(tot[1]!)} tris`);
  for (const [k, v] of Object.entries(r).sort((a, b) => b[1][1] - a[1][1])) console.log(`${k.padEnd(28)} ${String(v[0]).padStart(3)} ${String(Math.round(v[1])).padStart(7)}`);
}
await browser.close();

// ms/fotograma de un circuito en Chrome headless (WebGL por software) con y sin CPU throttling.
//
// Uso (con el cliente en marcha: `npm run dev -w @derrape/client`):
//   npx tsx scripts/medir-fps.ts [urlBase] [circuito,circuito…] [throttling]
// Escribe un JSON por consola. Mide dos cosas con cámara de persecución vertical 390×844 @2x:
//  - msFotograma: intervalo medio entre rAF (incluye rasterizado por SwiftShader, que NO es una GPU móvil).
//  - msJs: tiempo medio de CPU en JS por fotograma (simulación + preparar y emitir las llamadas de dibujo),
//    que es lo que sí escala con el throttling y lo comparable con un móvil de gama media.
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://localhost:5173";
const pistas = (process.argv[3] ?? "laguna-de-las-animas,desvan-de-las-maravillas").split(",");
const rate = Number(process.argv[4] ?? 4);

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
  headless: true,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"],
});
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await ctx.addInitScript("window.__name = (f) => f;");
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);

type Medida = { msFotograma: number; msJs: number; calls: number; triangles: number };
const salida: Record<string, Record<string, Medida>> = {};
for (const pista of pistas) {
  salida[pista] = {};
  for (const r of [1, rate]) {
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: r });
    // Parrilla de salida con la cuenta atrás parada: escena completa con los karts en pantalla.
    await page.goto(`${base}/?track=${pista}&foto=-16,0,0`, { timeout: 120000 });
    await page.waitForFunction(() => (window as unknown as { __escena?: unknown }).__escena, null, { timeout: 120000 });
    await page.waitForTimeout(4000);
    const m = await page.evaluate(
      () =>
        new Promise<Medida>((resolve) => {
          const e = (window as any).__escena;
          const render = e.renderer.render.bind(e.renderer);
          let js = 0;
          e.renderer.render = (...a: unknown[]) => {
            const t = performance.now();
            render(...a);
            js += performance.now() - t;
          };
          const t0 = performance.now();
          let n = 0;
          const tick = () => {
            if (++n >= 60) {
              e.renderer.render = render;
              resolve({
                msFotograma: (performance.now() - t0) / n,
                msJs: js / n,
                calls: e.renderer.info.render.calls,
                triangles: e.renderer.info.render.triangles,
              });
            } else requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }),
    );
    salida[pista]![`x${r}`] = { ...m, msFotograma: +m.msFotograma.toFixed(1), msJs: +m.msJs.toFixed(2) };
  }
}
console.log(JSON.stringify(salida, null, 2));
await browser.close();

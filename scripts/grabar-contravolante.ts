// Graba una partida real con entrada táctil simulada (CDP) en Laguna de las Ánimas (d = 0..200 m),
// 100 % sobre asfalto (sin salir a hierba, sin choques ni caídas):
// 1) Acelerar y prepararse en la recta
// 2) Iniciar derrape a la izquierda (saltito) y cerrar curva (-58 px) hasta alinearse con la recta
// 3) Contravolante: recto cruzado (dedo en el origen, 0 px) durante ~2,8 s (chispas azul -> naranja -> morado)
// 4) Contravolante a tope (+36 px, lado contrario) durante ~1,5 s (abre solo un poco sin salirse del asfalto)
// 5) Soltar el dedo -> mini-turbo morado y seguir la curva a izquierdas dentro de la pista
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:5199";
const track = process.argv[3] ?? "laguna-de-las-animas";
const outDir = process.argv[4] ?? "/tmp/video-contravolante-v2";
const foto = process.argv[5] ?? "0,2,0";
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"],
});
const ctx = await browser.newContext({
  viewport: { width: 420, height: 746 },
  deviceScaleFactor: 1,
  isMobile: true,
  hasTouch: true,
  recordVideo: { dir: outDir, size: { width: 420, height: 746 } },
});
const page = await ctx.newPage();
const errors: string[] = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => {
  if (m.type() === "error" && !m.text().includes("ERR_CONNECTION_REFUSED")) errors.push(`console: ${m.text()}`);
});

await page.goto(`${base}/?track=${track}&foto=${foto}&correr=1`);
await page.waitForFunction(() => (window as unknown as { __escena?: unknown }).__escena, null, { timeout: 90000 });

await page.evaluate(() => {
  const hud = document.createElement("div");
  hud.id = "__demo_hud";
  hud.style.cssText = "position:fixed;top:12px;left:12px;right:12px;padding:8px 12px;background:rgba(0,0,0,0.68);color:#fff;font:600 12px/1.35 system-ui,sans-serif;border-radius:10px;z-index:99999;pointer-events:none;";
  document.body.appendChild(hud);
  const origin = document.createElement("div");
  origin.id = "__demo_origin";
  origin.style.cssText = "position:fixed;left:210px;top:560px;width:16px;height:16px;margin:-8px 0 0 -8px;border:2px solid rgba(255,255,255,0.75);border-radius:50%;z-index:99998;pointer-events:none;";
  document.body.appendChild(origin);
  const dot = document.createElement("div");
  dot.id = "__demo_dot";
  dot.style.cssText = "position:fixed;left:210px;top:560px;width:28px;height:28px;margin:-14px 0 0 -14px;background:rgba(255,220,60,0.88);border:2px solid #fff;border-radius:50%;z-index:99999;pointer-events:none;display:none;";
  document.body.appendChild(dot);
});

const cdp = await ctx.newCDPSession(page);
const OX = 210;
const OY = 560;
let curX = OX;

const setOverlay = async (phase: string, x: number | null, info: string) => {
  await page.evaluate(({ phase, x, oy, info }) => {
    const hud = document.getElementById("__demo_hud");
    if (hud) hud.textContent = `${phase} | ${info}`;
    const dot = document.getElementById("__demo_dot");
    if (dot) {
      if (x === null) dot.style.display = "none";
      else { dot.style.display = "block"; dot.style.left = `${x}px`; dot.style.top = `${oy}px`; }
    }
  }, { phase, x, oy: OY, info });
};

const touch = async (type: "touchStart" | "touchMove" | "touchEnd", x: number, y = OY) => {
  curX = x;
  await cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
};

type Sample = { t: number; phase: string; dx: number; speed: number; heading: number; driftDir: number; slipDeg: number; charge: number; boostTime: number; surface: string; along: number };
const kart = () =>
  page.evaluate(() => {
    const k = (window as unknown as { __escena: { kart: Record<string, unknown> } }).__escena.kart;
    return {
      speed: Number(k.speed),
      heading: Number(k.heading),
      driftDir: Number(k.driftDir),
      driftSlip: Number(k.driftSlip),
      driftSteer: Number(k.driftSteer),
      charge: Number(k.driftCharge),
      boostTime: Number(k.boostTime),
      surface: String(k.surface ?? "road"),
      along: Number(k.along ?? -1),
    };
  });

const angleDiffDeg = (a: number, b: number) => {
  let d = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return (d * 180) / Math.PI;
};

const samples: Sample[] = [];
const t0 = Date.now();
const recordOne = async (phase: string, activeTouch = true) => {
  const k = await kart();
  const slipDeg = (k.driftSlip * 180) / Math.PI;
  const dx = curX - OX;
  const info = `dedo ${activeTouch ? (dx >= 0 ? "+" : "") + Math.round(dx) + "px" : "suelto"} · cruzado ${slipDeg.toFixed(1)}° · v ${k.speed.toFixed(1)} m/s · carga ${Math.round(k.charge)}`;
  await setOverlay(phase, activeTouch ? curX : null, info);
  samples.push({ t: (Date.now() - t0) / 1000, phase, dx: activeTouch ? dx : 0, speed: k.speed, heading: k.heading, driftDir: k.driftDir, slipDeg, charge: k.charge, boostTime: k.boostTime, surface: k.surface, along: k.along });
  return k;
};

const sampleFor = async (phase: string, ms: number, activeTouch = true) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    await recordOne(phase, activeTouch);
    await page.waitForTimeout(55);
  }
};

// 1. Acelerar recto hasta ~20 m/s
const h0 = (await kart()).heading;
await touch("touchStart", OX);
for (let i = 0; i < 100; i++) {
  const k = await kart();
  await setOverlay("1. Acelerar", OX, `v ${k.speed.toFixed(1)} m/s`);
  if (k.speed >= 20) break;
  await page.waitForTimeout(60);
}

// Apertura suave a la derecha (+32 px, sin derrapar porque < 44 px) hasta -16° para tener margen al cerrar a izquierdas
await touch("touchMove", OX + 32);
for (let i = 0; i < 35; i++) {
  const k = await kart();
  await setOverlay("1. Preparar curva", curX, `rumbo ${angleDiffDeg(k.heading, h0).toFixed(1)}°`);
  if (angleDiffDeg(k.heading, h0) <= -14) break;
  await page.waitForTimeout(25);
}

// 2. Iniciar derrape a la izquierda (saltito) y cerrar curva (-58 px) hasta volver a rumbo ~-1° respecto a la recta
await touch("touchMove", OX - 58);
for (let i = 0; i < 50; i++) {
  const k = await recordOne("2. Derrape izq cerrando (-58 px)");
  if (k.driftDir !== 0 && angleDiffDeg(k.heading, h0) >= -9) break;
  await page.waitForTimeout(25);
}

// 3. Contravolante: recto cruzado (dedo al origen 0 px) durante ~2,6 s por la recta
await touch("touchMove", OX);
await sampleFor("3. Contravolante recto cruzado (0 px)", 2900);

// 4. Contravolante a tope (+36 px, lado contrario) durante ~1,5 s: abre solo un poco sin salirse del asfalto
await touch("touchMove", OX + 36);
await sampleFor("4. Contravolante a tope (+36 px)", 1850);

// 5. Soltar dedo para recibir el mini-turbo morado y tomar suavemente la curva a izquierdas dentro de la pista
await touch("touchEnd", curX);
await sampleFor("5. Soltar -> Mini-turbo", 350, false);
// Giro suave a la izquierda sin derrape (-30 px) para acompañar la curva d=125..175m dentro del asfalto
await touch("touchStart", OX);
await touch("touchMove", OX - 34);
await sampleFor("5. Soltar -> Mini-turbo", 1000, true);
await touch("touchEnd", curX);

const videoPath = await page.video()?.path();
await ctx.close();
await browser.close();

// Resumen por fase
const phases = [...new Set(samples.map((s) => s.phase))];
const summary: Record<string, unknown> = {};
for (const p of phases) {
  const arr = samples.filter((s) => s.phase === p);
  const first = arr[0]!;
  const last = arr[arr.length - 1]!;
  const dhDeg = angleDiffDeg(last.heading, first.heading);
  const slips = arr.map((a) => Math.abs(a.slipDeg));
  const dirs = [...new Set(arr.map((a) => a.driftDir))];
  const surfaces = [...new Set(arr.map((a) => a.surface))];
  summary[p] = {
    muestras: arr.length,
    duracionS: Number((last.t - first.t).toFixed(2)),
    dInicioFin: [Math.round(first.along), Math.round(last.along)],
    deltaRumboGrados: Number(dhDeg.toFixed(1)),
    slipMedioGrados: Number((slips.reduce((a, b) => a + b, 0) / slips.length).toFixed(1)),
    slipMaxGrados: Number(Math.max(...slips).toFixed(1)),
    driftDirs: dirs,
    surfaces,
    velMin: Number(Math.min(...arr.map((a) => a.speed)).toFixed(1)),
    velMax: Number(Math.max(...arr.map((a) => a.speed)).toFixed(1)),
    cargaMax: Math.round(Math.max(...arr.map((a) => a.charge))),
    boostMaxS: Number(Math.max(...arr.map((a) => a.boostTime)).toFixed(2)),
  };
}

console.log(JSON.stringify({ errors, videoPath, summary }, null, 2));
process.exit(errors.length ? 1 : 0);

// Graba una partida real con entrada táctil simulada (CDP) mostrando las 5 fases del contravolante
// en la recta principal de Laguna de las Ánimas:
// 1) Acelerar y abrirse suavemente a la izquierda (sin derrapar)
// 2) Iniciar derrape a la derecha y cerrar curva (+62 px) hasta quedar alineado con la recta
// 3) Contravolante: recto cruzado (dedo en el origen, 0 px) durante ~3 s (chispas azul -> naranja -> morado)
// 4) Contravolante a tope (dedo a -36 px, lado contrario) durante ~1.8 s (abre solo un poco sin cambiar de lado)
// 5) Soltar el dedo -> mini-turbo
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:5199";
const track = process.argv[3] ?? "laguna-de-las-animas";
const outDir = process.argv[4] ?? "/tmp/video-contravolante";
const foto = process.argv[5] ?? "10,-5,0";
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

type Sample = { t: number; phase: string; dx: number; speed: number; heading: number; driftDir: number; slipDeg: number; charge: number; boostTime: number };
const kart = () =>
  page.evaluate(() => {
    const k = (window as unknown as { __escena: { kart: Record<string, number> } }).__escena.kart;
    return {
      speed: k.speed,
      heading: k.heading,
      driftDir: k.driftDir,
      driftSlip: k.driftSlip,
      driftSteer: k.driftSteer,
      charge: k.driftCharge,
      boostTime: k.boostTime,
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
  samples.push({ t: (Date.now() - t0) / 1000, phase, dx: activeTouch ? dx : 0, speed: k.speed, heading: k.heading, driftDir: k.driftDir, slipDeg, charge: k.charge, boostTime: k.boostTime });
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
for (let i = 0; i < 120; i++) {
  const k = await kart();
  await setOverlay("1. Acelerar", OX, `v ${k.speed.toFixed(1)} m/s`);
  if (k.speed >= 20) break;
  await page.waitForTimeout(60);
}

// Giro suave a la izquierda (-36 px, sin derrape porque < 44 px) hasta +26°
await touch("touchMove", OX - 36);
for (let i = 0; i < 40; i++) {
  const k = await kart();
  await setOverlay("1. Preparar entrada", curX, `rumbo +${angleDiffDeg(k.heading, h0).toFixed(1)}°`);
  if (angleDiffDeg(k.heading, h0) >= 26) break;
  await page.waitForTimeout(25);
}

// 2. Iniciar derrape a la derecha y cerrar curva (+62 px) hasta quedar alineado (~+4° respecto a la recta)
await touch("touchMove", OX + 62);
for (let i = 0; i < 50; i++) {
  const k = await recordOne("2. Derrape cerrando (+62 px)");
  if (k.driftDir !== 0 && angleDiffDeg(k.heading, h0) <= 0) break;
  await page.waitForTimeout(25);
}

// 3. Contravolante: recto cruzado (volver de golpe al origen 0 px) durante ~3.2 s
await touch("touchMove", OX);
await sampleFor("3. Contravolante recto cruzado (0 px)", 3200);

// 4. Contravolante a tope (-36 px, lado contrario) durante ~1.8 s
await touch("touchMove", OX - 36);
await sampleFor("4. Contravolante a tope (-36 px)", 1800);

// 5. Soltar dedo para recibir el mini-turbo
await touch("touchEnd", curX);
await sampleFor("5. Soltar -> Mini-turbo", 2200, false);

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
  summary[p] = {
    muestras: arr.length,
    duracionS: Number((last.t - first.t).toFixed(2)),
    deltaRumboGrados: Number(dhDeg.toFixed(1)),
    slipMedioGrados: Number((slips.reduce((a, b) => a + b, 0) / slips.length).toFixed(1)),
    slipMaxGrados: Number(Math.max(...slips).toFixed(1)),
    driftDirs: dirs,
    velMin: Number(Math.min(...arr.map((a) => a.speed)).toFixed(1)),
    velMax: Number(Math.max(...arr.map((a) => a.speed)).toFixed(1)),
    cargaMax: Math.round(Math.max(...arr.map((a) => a.charge))),
    boostMaxS: Number(Math.max(...arr.map((a) => a.boostTime)).toFixed(2)),
  };
}

console.log(JSON.stringify({ errors, videoPath, summary }, null, 2));
process.exit(errors.length ? 1 : 0);

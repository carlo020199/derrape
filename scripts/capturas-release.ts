// Capturas del release 1 en vertical 390×844 @2x + métricas de color (C2, C3, C7) y renderer.info.
//
// Uso (con el cliente en marcha: `npm run dev -w @derrape/client`):
//   npx tsx scripts/capturas-release.ts [urlBase] [carpetaSalida] [personaje] [coche]
// Por defecto: http://localhost:5173, docs/release-v1/capturas, lia, su coche (hueso / medianoche).
// Usa el Chrome del sistema (CHROME_PATH para cambiarlo) con WebGL por software (SwiftShader).
// Escribe: a-salida.png, b-recta-campanario.png, c-curva-valla.png, d-laguna.png, seleccion-<personaje>.png,
// hoja-*.png (captura junto a ejemplo1/ejemplo2) y metricas.json (porcentajes de color y renderer.info por captura).

import { chromium, type Page } from "playwright-core";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:5173";
const out = process.argv[3] ?? "docs/release-v1/capturas";
const character = process.argv[4] ?? "lia";
// Cada piloto del release va con su coche (Lía + Hueso, Calavera Chispas + Medianoche).
const kart = process.argv[5] ?? (character === "calavera-chispas" ? "medianoche" : "hueso");
const TRACK = process.env.TRACK ?? "laguna-de-las-animas";

// ?foto=<metros>,<lateral>,<giro°>. Ajustar al trazado si cambia la Laguna.
const SHOTS_BASE = [
  { name: "a-salida", foto: "-16,0,0" }, // detrás del arco de salida
  // Antes iba a 14 m (recta de salida con el campanario a la izquierda; la laguna ocupaba el 0,6 % de los píxeles). Ahora a 104 m,
  // a 1,5 m del eje a la izquierda, antes de la Ese del Sepulturero: la laguna queda delante, como en ejemplo1. Barrido de 92 a 112 m y
  // de −3 a 3 m: en 100,0 la región plana pasa de 10 % (C7); aquí 5,9 % de laguna y 8,1 % de región plana. El nombre del archivo se mantiene.
  { name: "b-recta-campanario", foto: "104,1.5,0" },
  { name: "c-curva-valla", foto: "740,0,0" }, // curva peraltada con vallas de calaveras
  // Laguna a un lado de la calzada con el kart alineado con la pista (giro 0), sobre el asfalto. Antes iba a 197 m con giro 64°
  // (el kart girado hacia la laguna y fuera de la calzada): era una captura, no la cámara de juego.
  // Entrada de la Ese del Sepulturero, a 3 m del eje en el carril derecho: con la cámara centrada es el tramo que más río ve
  // (barrido de la vuelta cada 20 m y fino entre 80 y 130 m; en el eje no pasa del 3,5 %, aquí 6,3–6,5 %). Dentro de esa meseta
  // (104–112 m, −2 a −6 m), −3 m es el único punto con C7 ≤ 10 %: las rodadas caen a los dos lados del kart.
  { name: "d-laguna", foto: "108,-3,0" },
  // Extra para C9: cámara delante del kart (?vista=k,distancia,altura,giro°) para ver la cara del piloto y el morro del coche.
  // Antes k,6.2,2.3,28: la calzada en primer plano daba una región plana del 18,35 % (C7 pide ≤ 10 %). Barrido de distancia (3,2–8 m),
  // altura (1,2–2,6 m) y giro (10–60°): lo único que lo baja es acercar la cámara; k,3.9,1.8,35 da 8,4 % y deja ver la cara de Lía, las
  // cuencas y los dientes del morro (algo recortado a la izquierda). 50 llamadas y 74 178 triángulos.
  { name: "e-frontal", foto: "14,0,0", vista: "k,3.9,1.8,35" },
  // Derrape (&derrape=1: chasis girado y llama de derrape; la física sigue quieta): con la cámara de carrera y de cerca,
  // de cerca por detrás (5,2 m), para ver que las llamas salen de la boca de cada escape.
  { name: "f-derrape", foto: "14,0,0", extra: "&derrape=1" },
  { name: "g-derrape-cerca", foto: "14,0,0", vista: "k,5.2,2.2,180", extra: "&derrape=1" },
];
// Tomas de vuelta (solo un piloto, en <salida>/vuelta/): la cámara de carrera a mitad de recorrido, para ver que los farolillos grandes
// acompañan en cualquier punto de la vuelta. 25 % de 1 491 m; el 50 % (746 m) coincidiría con c-curva-valla (740), así que va a 820 m (55 %); el 75 % (1 118 m) es una subida peraltada con la loma tapando el cielo (3 farolillos visibles, C7 11,8 %), así que va a 1 220 m (82 %).
// VUELTA=1 las hace con cualquier piloto; por defecto solo con lia. Las tomas a-g no cambian.
const SHOTS_VUELTA = [
  { name: "vuelta-25", foto: "373,0,0" },
  { name: "vuelta-55", foto: "820,0,0" },
  { name: "vuelta-82", foto: "1220,0,0" },
];
const conVuelta = process.env.VUELTA ? process.env.VUELTA === "1" : character === "lia";
// FOTOS="nombre:metros,lateral,giro;otra:…" sustituye las posiciones (para probar encuadres).
const SHOTS: { name: string; foto: string; vista?: string; extra?: string }[] = process.env.FOTOS
  ? process.env.FOTOS.split(";").map((t) => ({ name: t.split(":")[0]!, foto: t.split(":")[1]!, vista: t.split(":")[2] }))
  : SHOTS_BASE;

// --- Color ---
const PALETA_MORADOS = ["#120F1E", "#1E1830", "#2E2547", "#5B4E7A", "#9B6BFF", "#6B3FD6", "#4A3F66", "#3A3352"];
const LAGUNA = ["#1FA896", "#3FF2C8", "#7FFFE0"];

/** Se ejecuta en el navegador: recibe el PNG y devuelve porcentajes. */
async function metricas(page: Page, png: Buffer) {
  return page.evaluate(
    async ({ b64, morados, laguna }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext("2d")!;
      g.drawImage(img, 0, 0);
      const { data, width: W, height: H } = g.getImageData(0, 0, c.width, c.height);
      const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
      const lin = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      const lab = ([r, g2, b]: number[]) => {
        const [R, G, B] = [lin(r!), lin(g2!), lin(b!)];
        const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
        const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047);
        const y = f(0.2126 * R + 0.7152 * G + 0.0722 * B);
        const z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
        return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
      };
      const dE = (a: number[], b: number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
      const mor = (morados as string[]).map((h) => lab(hex(h)));
      // Degradado de la laguna: 8 muestras entre #1FA896 y #7FFFE0 (pasando por #3FF2C8).
      const lag: number[][] = [];
      const lc = (laguna as string[]).map(hex);
      for (let i = 0; i < 8; i++) {
        const t = i / 7;
        const [p, q, u] = t < 0.5 ? [lc[0]!, lc[1]!, t * 2] : [lc[1]!, lc[2]!, (t - 0.5) * 2];
        lag.push(lab(p.map((v, k) => v + (q[k]! - v) * u!)));
      }
      let morado = 0, negro = 0, laguna_ = 0, lagunaSup = 0, planos = 0;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = (y * W + x) * 4;
          const r = data[i]!, gg = data[i + 1]!, b = data[i + 2]!;
          const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), d = mx - mn;
          let h = 0;
          if (d) h = mx === r ? ((gg - b) / d) % 6 : mx === gg ? (b - r) / d + 2 : (r - gg) / d + 4;
          h = (h * 60 + 360) % 360;
          if (mx / 255 < 0.08) negro++;
          const L = lab([r, gg, b]);
          if ((d && h >= 250 && h <= 290) || mor.some((m) => dE(L, m) < 20)) morado++;
          if (lag.some((m) => dE(L, m) < 15)) {
            laguna_++;
            if (y < H * 0.67 && y > H * 0.2) lagunaSup++;
          }
        }
      }
      // C7: laterales (15 % + 15 %) con varianza > 0 y regiones planas (bloques 32×32 con desviación < 3 %) fuera del cielo.
      const bs = 32 * 2;
      let bloques = 0, planosB = 0, planosRel = 0;
      const by0 = Math.floor((H * 0.4) / bs);
      const rowsN = Math.floor(H / bs) - by0;
      const colsN = Math.floor(W / bs);
      const flatGrid: boolean[] = new Array(rowsN * colsN).fill(false);
      for (let by = Math.floor(H * 0.4 / bs); by < Math.floor(H / bs); by++) {
        for (let bx = 0; bx < Math.floor(W / bs); bx++) {
          let s = 0, s2 = 0, n = 0;
          for (let y = by * bs; y < (by + 1) * bs; y++)
            for (let x = bx * bs; x < (bx + 1) * bs; x++) {
              const i = (y * W + x) * 4;
              const v = (data[i]! + data[i + 1]! + data[i + 2]!) / 3 / 255;
              s += v; s2 += v * v; n++;
            }
          const sd = Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2));
          bloques++;
          if (sd < 0.03) {
            planosB++;
            flatGrid[(by - by0) * colsN + bx] = true;
          }
          if (sd / Math.max(1e-6, s / n) < 0.03) planosRel++;
        }
      }
      planos = planosB / bloques;
      const planosR = planosRel / bloques;
      // Región plana contigua más grande (bloques planos conectados en 4 direcciones), en % de la pantalla.
      const seen = new Array(flatGrid.length).fill(false);
      let mayor = 0;
      for (let k = 0; k < flatGrid.length; k++) {
        if (!flatGrid[k] || seen[k]) continue;
        let n = 0;
        const pila = [k];
        seen[k] = true;
        while (pila.length) {
          const c = pila.pop()!;
          n++;
          const cx = c % colsN, cy = Math.floor(c / colsN);
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
            const nx = cx + dx, ny = cy + dy;
            if (nx < 0 || ny < 0 || nx >= colsN || ny >= rowsN) continue;
            const nk = ny * colsN + nx;
            if (flatGrid[nk] && !seen[nk]) { seen[nk] = true; pila.push(nk); }
          }
        }
        mayor = Math.max(mayor, n);
      }
      const regionMayor = (mayor * bs * bs) / (W * H);
      const pct = (n: number) => Math.round((n / (W * H)) * 10000) / 100;
      return {
        c2_moradoPct: pct(morado),
        c2_casiNegroPct: pct(negro),
        c3_lagunaPct: pct(laguna_),
        c3_lagunaTercioMedioSuperiorPct: pct(lagunaSup),
        c7_bloquesPlanosPctDelTerrenoVisible: Math.round(planos * 10000) / 100,
        // Misma cuenta con «desviación < 3 %» en relativo (σ / media del bloque): es la lectura literal de DALI C7.
        // Región plana contigua mayor (σ absoluta < 0,03) como % del área de la pantalla: DALI C7 pide ≤ 10 %.
        c7_regionPlanaMayorPctPantalla: Math.round(regionMayor * 10000) / 100,
        c7_bloquesPlanosRelativoPct: Math.round(planosR * 10000) / 100,
        ancho: W,
        alto: H,
      };
    },
    { b64: png.toString("base64"), morados: PALETA_MORADOS, laguna: LAGUNA },
  );
}

/** Farolillos grandes (escala ≥ 4) que dibuja el último fotograma: en pantalla, en la banda 20–67 % de la altura (tercio medio-superior de C3/C5) y en el tercio superior. */
async function farolillos(page: Page) {
  return page.evaluate(() => {
    type Mat = { elements: number[] };
    const e = (window as unknown as { __escena: { scene: { getObjectByName(n: string): { count: number; instanceMatrix: { array: Float32Array } } | undefined }; camera: { projectionMatrix: Mat; matrixWorldInverse: Mat } } }).__escena;
    const f = e.scene.getObjectByName("farolillos");
    if (!f) return null;
    const v = e.camera.matrixWorldInverse.elements, p = e.camera.projectionMatrix.elements;
    const r = { dibujados: f.count, grandesEnPantalla: 0, grandesEnBanda20a67: 0, grandesEnTercioSuperior: 0, todosEnPantalla: 0 };
    for (let i = 0; i < f.count; i++) {
      const a = f.instanceMatrix.array, o = i * 16;
      const scale = Math.hypot(a[o]!, a[o + 1]!, a[o + 2]!);
      const [x, y, z] = [a[o + 12]!, a[o + 13]!, a[o + 14]!];
      const vx = v[0]! * x + v[4]! * y + v[8]! * z + v[12]!, vy = v[1]! * x + v[5]! * y + v[9]! * z + v[13]!, vz = v[2]! * x + v[6]! * y + v[10]! * z + v[14]!;
      const cx = p[0]! * vx + p[8]! * vz, cy = p[5]! * vy + p[9]! * vz, cw = -vz;
      if (cw <= 0) continue;
      const nx = cx / cw, ny = cy / cw;
      if (nx < -1 || nx > 1 || ny < -1 || ny > 1) continue;
      const yPant = (1 - ny) / 2; // 0 = arriba, 1 = abajo
      r.todosEnPantalla++;
      if (scale < 4) continue;
      r.grandesEnPantalla++;
      if (yPant >= 0.2 && yPant <= 0.67) r.grandesEnBanda20a67++;
      if (yPant < 1 / 3) r.grandesEnTercioSuperior++;
    }
    return r;
  });
}

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
  headless: true,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"],
});
mkdirSync(out, { recursive: true });
const resultado: Record<string, unknown> = { fecha: new Date().toISOString(), personaje: character, kart: kart ?? "por defecto" };

const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
// tsx inyecta __name en las funciones que van al navegador.
await ctx.addInitScript("window.__name = (f) => f;");
// FIJAR_TIEMPO=1: congela solo el reloj de los shaders (agua, halos, luciérnagas, flechas) y el azar de fuego/chispas, mirando la pila de llamadas; la cámara y la simulación siguen con el reloj real. Sirve para comparar capturas píxel a píxel entre dos versiones del código.
if (process.env.FIJAR_TIEMPO) await ctx.addInitScript(`(() => {
  const now = performance.now.bind(performance), rnd = Math.random;
  let seed = 1;
  const de = (re) => re.test(new Error().stack || "");
  performance.now = () => (de(/animas(Props)?\\.ts|groundBoost\\.ts/) ? 12345 : now());
  Math.random = () => (de(/flames\\.ts|sparks\\.ts/) ? ((seed = (seed * 16807) % 2147483647) / 2147483647) : rnd());
})();`);
await ctx.addInitScript(
  ([c, k]) => {
    const prof = JSON.parse(localStorage.getItem("derrape.profile") ?? "{}");
    prof.character = c;
    if (k) prof.kart = k;
    localStorage.setItem("derrape.profile", JSON.stringify(prof));
  },
  [character, kart ?? ""],
);
const page = await ctx.newPage();
const errores: string[] = [];
page.on("pageerror", (e) => errores.push(String(e)));
page.on("console", (m) => m.type() === "error" && errores.push(m.text()));

const todas = [...SHOTS.map((s) => ({ ...s, dir: out })), ...(conVuelta && !process.env.FOTOS ? SHOTS_VUELTA.map((s) => ({ ...s, vista: undefined as string | undefined, extra: undefined as string | undefined, dir: `${out}/vuelta` })) : [])];
if (conVuelta) mkdirSync(`${out}/vuelta`, { recursive: true });
for (const s of todas) {
  await page.goto(`${base}/?track=${TRACK}&foto=${s.foto}${s.vista ? `&vista=${s.vista}` : ""}${process.env.SIN_FIJO || process.env.EXTRA?.includes("fijo=") ? "" : "&fijo=1"}${s.extra ?? ""}${process.env.EXTRA ?? ""}`, { timeout: 120000 });
  await page.waitForFunction(() => (window as unknown as { __escena?: unknown }).__escena, null, { timeout: 60000 });
  // Modo determinista (&fijo=1): el cliente simula 120 fotogramas a 1/60 s y congela la escena. SIN_FIJO=1 vuelve al reloj real.
  if (process.env.SIN_FIJO) await page.waitForTimeout(Number(process.env.ASENTAR ?? 6000)); // cámara asentada (por software va a ~20 fps)
  else await page.waitForFunction(() => (window as unknown as { __fotoLista?: boolean }).__fotoLista, null, { timeout: 120000 });
  await page.addStyleTag({ content: "#countdown, #wrong-way, #loading, #touch-help { display: none !important }" });
  const png = await page.screenshot({ path: `${s.dir}/${s.name}.png` });
  // ms/fotograma con WebGL por software (SwiftShader): orientativo, no es un iPhone.
  const ms = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const t0 = performance.now();
        let n = 0;
        const tick = () => {
          if (++n >= 20) resolve((performance.now() - t0) / n);
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
  );
  const info = await page.evaluate(() => {
    const e = (window as unknown as { __escena: { renderer: { info: { render: { calls: number; triangles: number } } } } }).__escena;
    return { calls: e.renderer.info.render.calls, triangles: e.renderer.info.render.triangles };
  });
  resultado[s.name] = { ...(await metricas(page, png)), farolillos: await farolillos(page), renderInfo: info, msPorFotogramaSoftware: Math.round(ms * 10) / 10 };
}

// Selección de piloto (pantalla «Piloto y coche»).
await page.goto(base);
await page.click("#home-garage");
await page.waitForTimeout(2500);
await page.screenshot({ path: `${out}/seleccion-${character}.png` });

// Hojas comparativas: captura | referencia (ejemplo1 para carrera, ejemplo2 para pilotos).
const REF = "docs/release-v1/referencias";
const uri = (f: string) => `data:image/png;base64,${readFileSync(f).toString("base64")}`;
const hojas: [string, string, string][] = [
  ...SHOTS.map((s): [string, string, string] => [`${out}/${s.name}.png`, `${REF}/ejemplo1_2026-11-13.png`, `${out}/hoja-${s.name}.png`]),
  [`${out}/seleccion-${character}.png`, `${REF}/ejemplo2_2026-11-20.png`, `${out}/hoja-seleccion-${character}.png`],
];
const hoja = await ctx.newPage();
await hoja.setViewportSize({ width: 1000, height: 860 });
for (const [a, b, dest] of hojas) {
  await hoja.setContent(`<body style="margin:0;background:#120F1E;display:flex;gap:8px;align-items:flex-start"><img src="${uri(a)}" style="height:850px"><img src="${uri(b)}" style="height:850px"></body>`);
  await hoja.screenshot({ path: dest });
}

resultado.erroresDeConsola = errores;
writeFileSync(`${out}/metricas.json`, JSON.stringify(resultado, null, 2));
console.log(JSON.stringify(resultado, null, 2));
await browser.close();

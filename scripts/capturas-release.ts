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
// La tanda principal (docs/screenshots/release1) es SIEMPRE Lía+Hueso; otros pilotos van a su subcarpeta.
if (character !== "lia" && /(^|\/)docs\/screenshots\/release1\/?$/.test(out)) {
  throw new Error(`La carpeta principal es de Lía+Hueso: usa ${out}/${character} para ${character}`);
}
const TRACK = process.env.TRACK ?? "laguna-de-las-animas";

// ?foto=<metros>,<lateral>,<giro°>. Ajustar al trazado si cambia la Laguna.
const SHOTS_BASE = [
  { name: "a-salida", foto: "-16,0,0" }, // detrás del arco de salida
  // Laguna rediseñada (T4, 1 885 m): en la recta de meta, a 60 m del arco, con el campanario recortado a la izquierda y el cauce de la laguna
  // tras la valla. (A 40 m, 1,5 m a la izquierda, con 8 karts eran 62 llamadas y 98 561 triángulos; a 60 m, 49 y 86 005.) El nombre del archivo se mantiene.
  // Pulido-05 (C3): con la cámara de carrera (76° vertical, 4,7 m sobre el asfalto) una recta no deja ver más de ~3-4 % de agua aunque el agua sea ilimitada
  // (medido ocultando todo salvo el agua: 3,65 %), porque la calzada ocupa el centro y el agua solo asoma en cuñas a los lados. Por eso b y d se toman con
  // el kart al borde derecho (7 m del eje) y girado hacia la laguna (b 18°, d 25°), como al entrar en una curva; las tomas «en el eje» de antes (b a 60 m, d a 230 m) quedan como b-eje y d-eje.
  // Pulido-09 (T3): giro −6,5° (antes −10°; probados −5…−8°): el más centrado que mantiene C7 de b en 5,6 % como en pulido-08 (−5° y −6° dan 6,22 y 5,91 %) y los árboles de orilla de 160/178 m siguen fuera de la línea de mirada.
  { name: "b-recta-campanario", foto: "80,-7,-6.5" },
  { name: "c-curva-valla", foto: "330,0,0" }, // gran curva peraltada del Sol Negro (R 70–75 m, ~28°) con vallas de calaveras
  // El cauce de la laguna pega al interior de las esses y de la curva del Sol Negro: a 230 m, entrando en ella, se ve a la izquierda tras la valla
  // (a 245 m con −4 m la métrica C3 da 12,6 %, pero es un falso positivo: es el turbo azul bajo el kart, del mismo teal que el agua).
  { name: "d-laguna", foto: "230,0,-25" },
  // Extra para C9: cámara delante del kart (?vista=k,distancia,altura,giro°) para ver la cara del piloto y el morro del coche.
  // Antes k,6.2,2.3,28: la calzada en primer plano daba una región plana del 18,35 % (C7 pide ≤ 10 %). Barrido de distancia (3,2–8 m),
  // altura (1,2–2,6 m) y giro (10–60°): lo único que lo baja es acercar la cámara; k,3.9,1.8,35 da 8,4 % y deja ver la cara de Lía, las
  // cuencas y los dientes del morro (algo recortado a la izquierda). 50 llamadas y 74 178 triángulos.
  { name: "e-frontal", foto: "14,0,0", vista: "k,3.9,1.8,35" },
  // Pulido-09 (C9): cabeza 85° hacia dentro con 9° de barbilla y gesto de 0,3 s cada 3,5 s. `fijo` = fotogramas simulados (60 por s) de derrape.
  // Con PILOT_GLANCE_PERIOD = 3,5 s el gesto de entrada tiene su pico a los 9 fotogramas (0,15 s) y el siguiente a los 219 (3,65 s);
  // e2, f y g «gesto» se toman en ese pico (3,65 s) y «entre-gestos» a 1,0 s (60 fotogramas), con la cabeza en la pose estable.
  { name: "e2-frontal-derrape", foto: "14,0,0", vista: "k,3.9,1.8,35", extra: "&derrape=1", fijo: 219 },
  { name: "e2-frontal-derrape-entre-gestos", foto: "14,0,0", vista: "k,3.9,1.8,35", extra: "&derrape=1", fijo: 60 },
  // Derrape (&derrape=1: chasis girado y llama de derrape; la física sigue quieta): con la cámara de carrera y de cerca,
  // de cerca por detrás (5,2 m), para ver que las llamas salen de la boca de cada escape.
  { name: "f-derrape", foto: "14,0,0", extra: "&derrape=1", fijo: 219 },
  { name: "f-derrape-entre-gestos", foto: "14,0,0", extra: "&derrape=1", fijo: 60 },
  { name: "g-derrape-cerca", foto: "14,0,0", vista: "k,5.2,2.2,180", extra: "&derrape=1", fijo: 219 },
  { name: "g-derrape-cerca-entre-gestos", foto: "14,0,0", vista: "k,5.2,2.2,180", extra: "&derrape=1", fijo: 60 },
  // Las tomas b y d de antes de pulido-05 (kart en el eje y sin girar): para comparar el agua con el mismo encuadre.
  { name: "b-eje", foto: "60,0,0" },
  { name: "d-eje", foto: "230,0,0" },
];
// Tomas de vuelta (solo un piloto, en <salida>/vuelta/): la cámara de carrera a mitad de recorrido, para ver que los farolillos grandes
// acompañan en cualquier punto de la vuelta. 25 % de 1 491 m; el 50 % (746 m) coincidiría con c-curva-valla (740), así que va a 820 m (55 %); el 75 % (1 118 m) es una subida peraltada con la loma tapando el cielo (3 farolillos visibles, C7 11,8 %), así que va a 1 220 m (82 %).
// VUELTA=1 las hace con cualquier piloto; por defecto solo con lia. Las tomas a-g no cambian.
// Laguna rediseñada (1 885 m): 25 % = 471 m (a 15 m de la rampa gigante y su mandíbula), 55 % = 1 037 m (bajada, tras las esses del Osario) y 82 % = 1 546 m.
const SHOTS_VUELTA = [
  { name: "vuelta-25", foto: "471,0,0" },
  { name: "vuelta-55", foto: "1037,0,0" },
  { name: "vuelta-82", foto: "1546,0,0" },
];
const conVuelta = process.env.VUELTA ? process.env.VUELTA === "1" : character === "lia";
// FOTOS="nombre:metros,lateral,giro;otra:…" sustituye las posiciones (para probar encuadres).
const SHOTS: { name: string; foto: string; vista?: string; extra?: string; fijo?: number }[] = process.env.FOTOS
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
      // C7 laterales (pulido-06): los bloques de 64 px cuyo centro cae en el 15 % izquierdo / derecho. `planosPct`: bloques planos (σ < 0,03) entre el 40 % y el
      // 100 % de alto; `planosBandaPct`: igual en la banda 40–60 %; `aguaBandaPct`: píxeles de la banda 40–60 % de ese lado que son agua (misma tolerancia que C3).
      const lateral = (lado: "izq" | "der") => {
        let n = 0, planosN = 0, nBanda = 0, planosBanda = 0, aguaBanda = 0, pixBanda = 0;
        for (let by = by0; by < Math.floor(H / bs); by++) {
          for (let bx = 0; bx < Math.floor(W / bs); bx++) {
            const cx = (bx + 0.5) * bs, cy = (by + 0.5) * bs;
            if (!(lado === "izq" ? cx <= W * 0.15 : cx >= W * 0.85)) continue;
            const plano = flatGrid[(by - by0) * colsN + bx]!;
            n++;
            if (plano) planosN++;
            if (cy >= H * 0.4 && cy <= H * 0.6) {
              nBanda++;
              if (plano) planosBanda++;
            }
          }
        }
        for (let y = Math.floor(H * 0.4); y < Math.floor(H * 0.6); y++) {
          for (let x = lado === "izq" ? 0 : Math.ceil(W * 0.85); x < (lado === "izq" ? Math.floor(W * 0.15) : W); x++) {
            const i = (y * W + x) * 4;
            const L = lab([data[i]!, data[i + 1]!, data[i + 2]!]);
            pixBanda++;
            if (lag.some((m) => dE(L, m) < 15)) aguaBanda++;
          }
        }
        const r = (a: number, b: number) => Math.round((a / Math.max(1, b)) * 10000) / 100;
        return { bloques: n, planosPct: r(planosN, n), bloquesBanda: nBanda, planosBandaPct: r(planosBanda, nBanda), aguaBandaPct: r(aguaBanda, pixBanda) };
      };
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
        c7_lateralIzq: lateral("izq"),
        c7_lateralDer: lateral("der"),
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

/**
 * Árboles Ánima que cruzan el 15 % lateral de la captura (C7 de pulido-06): proyecta el eje de cada árbol (pie → copa, cada 0,5 m) con la cámara del
 * último fotograma. `der`: x ≥ 85 %, y 40–60 %; `izq`: x ≤ 15 %, y 40–60 % y, aparte, y 20–60 % (la calzada ocupa abajo el lado izquierdo de b).
 * No descuenta oclusiones (la copa que tapa el kart o el HUD cuenta); las capturas se miran además a ojo.
 */
async function arbolesLaterales(page: Page) {
  return page.evaluate(() => {
    type Mat = { elements: number[] };
    type Tree = { isBatchedMesh?: boolean; isInstancedMesh?: boolean; instanceCount?: number; count: number; getMatrixAt(i: number, m: unknown): void; getGeometryIdAt?(i: number): number; getVisibleAt?(i: number): boolean; matrixWorld: Mat; userData: { recortados?: { all: Float32Array } } };
    const e = (window as unknown as { __escena: { scene: { getObjectByName(n: string): Tree | undefined; traverse(f: (o: Tree & { name: string }) => void): void }; camera: { projectionMatrix: Mat; matrixWorldInverse: Mat } } }).__escena;
    const ALTO = [11, 8.3, 5.1];
    const v = e.camera.matrixWorldInverse.elements, p = e.camera.projectionMatrix.elements;
    const matrices: { m: number[]; model: number }[] = [];
    e.scene.traverse((o) => {
      if (!/^arboles/.test(o.name)) return;
      if (o.isBatchedMesh) {
        // La BatchedMesh añade las geometrías en orden de modelo (id = modelo); getMatrixAt escribe en una Matrix4, que sale de matrixWorld.
        const Mat4 = o.matrixWorld.constructor as unknown as new () => Mat;
        for (let i = 0; i < (o.instanceCount ?? 0); i++) {
          const mx = new Mat4();
          o.getMatrixAt(i, mx);
          matrices.push({ m: [...mx.elements], model: o.getGeometryIdAt!(i) });
        }
      } else if (o.userData.recortados) {
        const all = o.userData.recortados.all;
        const model = Number(/arboles-(\d)/.exec(o.name)?.[1] ?? 1) - 1;
        for (let i = 0; i < all.length / 16; i++) matrices.push({ m: [...all.subarray(i * 16, i * 16 + 16)], model });
      }
    });
    const proyecta = (m: number[], y: number) => {
      const x = m[4]! * y + m[12]!, yy = m[5]! * y + m[13]!, z = m[6]! * y + m[14]!;
      const vx = v[0]! * x + v[4]! * yy + v[8]! * z + v[12]!, vy = v[1]! * x + v[5]! * yy + v[9]! * z + v[13]!, vz = v[2]! * x + v[6]! * yy + v[10]! * z + v[14]!;
      const cw = -vz;
      if (cw <= 0.1) return null;
      return { x: (p[0]! * vx + p[8]! * vz) / cw / 2 + 0.5, y: 0.5 - (p[5]! * vy + p[9]! * vz) / cw / 2 };
    };
    const r = { arbolesEnEscena: matrices.length, der: 0, izq40a60: 0, izq20a60: 0 };
    for (const { m, model } of matrices) {
      let der = false, izq4 = false, izq2 = false;
      for (let h = 0; h <= ALTO[model % 3]! + 1; h += 0.5) {
        const q = proyecta(m, h);
        if (!q) continue;
        if (q.x >= 0.85 && q.x <= 1.05 && q.y >= 0.4 && q.y <= 0.6) der = true;
        if (q.x <= 0.15 && q.x >= -0.05 && q.y >= 0.4 && q.y <= 0.6) izq4 = true;
        if (q.x <= 0.15 && q.x >= -0.05 && q.y >= 0.2 && q.y <= 0.6) izq2 = true;
      }
      if (der) r.der++;
      if (izq4) r.izq40a60++;
      if (izq2) r.izq20a60++;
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
  await page.goto(`${base}/?track=${TRACK}&foto=${s.foto}${s.vista ? `&vista=${s.vista}` : ""}${process.env.SIN_FIJO || process.env.EXTRA?.includes("fijo=") ? "" : `&fijo=${s.fijo ?? 1}`}${s.extra ?? ""}${process.env.EXTRA ?? ""}`, { timeout: 120000 });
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
  resultado[s.name] = { ...(await metricas(page, png)), farolillos: await farolillos(page), arbolesLaterales: await arbolesLaterales(page), renderInfo: info, msPorFotogramaSoftware: Math.round(ms * 10) / 10 };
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

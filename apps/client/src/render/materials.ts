import * as THREE from "three";

/** Noche: contornos, texto sobre botones claros y sombras. */
export const NOCHE = 0x120f1e;

/** Paleta de la propuesta (hex exactos). El fuego y los pilotos la comparten. */
export const PALETTE = {
  noche: NOCHE,
  ciruela: 0x1e1830,
  sombra: 0x2e2547,
  niebla: 0x5b4e7a,
  brasa: 0xff6a1f,
  llama: 0xffb423,
  ascua: 0xd9362b,
  espectro: 0x3ff2c8,
  anima: 0x9b6bff,
  animaProfunda: 0x6b3fd6,
  hueso: 0xf3e7d3,
  huesoSombra: 0xc8b597,
  marfil: 0x8c7b66,
  texto: 0xfff7ea,
  turbo1: 0x3ff2c8, // Espectro
  turbo2: 0xffb423, // Llama
  turbo3: 0x9b6bff, // Ánima
  nitro: 0xfff7ea, // Texto
} as const;

export function markShared<T extends { userData: { shared?: boolean } }>(resource: T): T {
  resource.userData.shared = true;
  return resource;
}

let gradient: THREE.DataTexture | null = null;

/**
 * Rampas de luz del toon: 0,45 · 0,75 · 1,0. El filtro nearest deja tres bandas duras.
 * Una sola textura para todo el juego (no suma llamadas de dibujo).
 */
export function toonGradientMap(): THREE.DataTexture {
  if (gradient) return gradient;
  const data = new Uint8Array([Math.round(0.45 * 255), Math.round(0.75 * 255), 255]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  gradient = markShared(tex);
  return tex;
}

export function toonMaterial(params: THREE.MeshToonMaterialParameters = {}): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({ ...params, gradientMap: toonGradientMap() });
}

let vertexToon: THREE.MeshToonMaterial | null = null;
/** Material compartido de coches y piezas con color por vértice. */
export function sharedVertexToon(): THREE.MeshToonMaterial {
  if (!vertexToon) vertexToon = markShared(toonMaterial({ vertexColors: true }));
  return vertexToon;
}

let boneGradient: THREE.DataTexture | null = null;
/**
 * Sombra del hueso cerca de #C8B597 sobre #F3E7D3.
 * La rampa general (0,45) apaga el cráneo y lo deja de color carne.
 */
function boneGradientMap(): THREE.DataTexture {
  if (boneGradient) return boneGradient;
  const data = new Uint8Array([Math.round(0.8 * 255), Math.round(0.91 * 255), 255]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  boneGradient = markShared(tex);
  return tex;
}

let boneToon: THREE.MeshToonMaterial | null = null;
/** Toon de los pilotos: el hueso se queda hueso en la banda oscura. */
export function sharedBoneToon(): THREE.MeshToonMaterial {
  if (!boneToon) boneToon = markShared(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: boneGradientMap() }));
  return boneToon;
}

let vertexToonDouble: THREE.MeshToonMaterial | null = null;
/** La pista se ve por las dos caras (talud y muros). */
export function sharedVertexToonDouble(): THREE.MeshToonMaterial {
  if (!vertexToonDouble) vertexToonDouble = markShared(toonMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  return vertexToonDouble;
}

let animasGradient: THREE.DataTexture | null = null;
/**
 * Sombra del asfalto de Ánimas: #3A3352 × 0,724 ≈ #2A2440.
 * La rampa general (0,45) lo hunde en el cielo #120F1E.
 */
function animasAsphaltGradient(): THREE.DataTexture {
  if (animasGradient) return animasGradient;
  const data = new Uint8Array([Math.round(0.724 * 255), Math.round(0.86 * 255), 255]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  animasGradient = markShared(tex);
  return tex;
}

/**
 * Rodadas oscuras del asfalto de Ánimas, dos por carril: centro de cada banda como fracción del semiancho de la calzada,
 * semiancho de la banda (m), borde suavizado (m), oscuro en el borde (fracción hacia Noche) y cuánto más oscuro es el centro.
 */
export const RUTS = { inner: 0.1, outer: 0.45, edge: 0.8, half: 0.25, soft: 0.03, dark: 0.5, core: 0.15 };

const BANDAS_PERIODO = 5;
/** Vetas de pincel (pulido-07): sustituyen al damero fino de cerca de cámara para que la calzada próxima no quede lisa en bloques de 32 px (C7). */
export const VETAS = { paso: 0.5, anchoMin: 0.15, anchoMax: 0.45, largo: 7, corte: 0.25, luz: 0.9, desde: 20, hasta: 40 };
/**
 * Juntas de la calzada de la Laguna (C7, pulido-07): una sola retícula. Las juntas son los bordes del damero de `BANDAS` (transversales en los cambios de tramo,
 * longitudinales cada 2,5 m a lo ancho), en #322C48 (a medio camino entre #2A2440 y el asfalto #3A3352; pulido-09, antes #2A2440), de ~1 px (antes 1,5) de ancho en pantalla (no en metros) y sin aditivo. Se desvanecen entre 25 y 65 m (pulido-09; antes desde 40) y en el borde.
 * Antes eran otras juntas (cada 2,4 m y ±⅓ del semiancho) que no coincidían con el damero, más dos damero finos cerca de cámara: «patchwork de depuración» (Dalí, 10/12).
 * `vRoad.y` es la distancia recorrida; el lateral va en mundo (el interpolado se quiebra en las eses).
 */
export const JUNTAS = { pixeles: 1, desde: 25, hasta: 65 };
/** #322C48 en el diffuse y el emisivo del material: los valores de #2A2440 (ajustados al tono toon de la sombra) escalados por canal hacia el punto medio con #3A3352. */
const JUNTA_DIFUSO = "vec3(0.0399, 0.0443, 0.0682)";
const JUNTA_EMISIVO = "vec3(0.0220, 0.0235, 0.0429)";
/** Cuerpo GLSL de las juntas: usa `bf`/`bm` (tramo longitudinal) y `bl` (lateral) de `BANDAS_GLSL`; deja el resultado en `jointM`. */
const JUNTAS_GLSL = `
  float jdY = min(min(bf, abs(bf - bm)), ${BANDAS_PERIODO.toFixed(1)} - bf) / max(fwidth(vRoad.y), 1e-4);
  float jdX = min(min(bl, abs(bl - 2.5)), 5.0 - bl) / max(fwidth(bx_) * 5.0, 1e-4);
  float jpx = min(jdY, jdX);
  jointM = clamp(${(JUNTAS.pixeles / 2 + 0.5).toFixed(2)} - jpx, 0.0, 1.0) * (1.0 - smoothstep(${JUNTAS.desde.toFixed(1)}, ${JUNTAS.hasta.toFixed(1)}, cam)) * smoothstep(0.5, 1.8, vRoad.z - abs(vRoad.x)) * step(0.3, vRoad.z);
`;

/**
 * Bandas alternas de la calzada de la Laguna (C7, pulido-06 T2; pulido-07): tramos de 2–3 m que alternan #3A3352 y #2A2440 con borde suave
 * (≈ 0,04 m). Periodo de 5 m con la frontera central movida ±0,5 m por celda (hash), así cada tramo mide entre 2 y 3 m. En damero (a lo ancho, celdas de 2,5 m).
 * Pulido-07: sin los dos damero finos de cerca de cámara (1,25 m y 0,4 m), amplitud al 25 % de la de pulido-06 (`luz` 0,04 → 0,01; pulido-09: 0,005, contraste del damero al 50 %) y desvanecido entre 40 y 70 m
 * (antes 45–80). Solo en la calzada (`step(0.3, vRoad.z)`), sin texturas.
 */
export const BANDAS = { periodo: BANDAS_PERIODO, luz: 0.005, suave: 0.04, desde: 40, hasta: 70 };
const BANDAS_GLSL = `{
  float by_ = vRoad.y / ${BANDAS.periodo.toFixed(1)};
  float bc = floor(by_);
  float bf = fract(by_) * ${BANDAS.periodo.toFixed(1)};
  float bm = 2.5 + (mh(vec2(bc, 4.0)) - 0.5);
  float bw = max(${BANDAS.suave.toFixed(2)}, fwidth(vRoad.y) * 1.2);
  // Oscuro de 0 a bm (2–3 m), claro de bm a 5 m; continuo entre periodos (0,5 a ambos lados de la frontera).
  float bTone = smoothstep(-bw, bw, bf) - smoothstep(bm - bw, bm + bw, bf) + smoothstep(5.0 - bw, 5.0 + bw, bf);
  float bx_ = (dot(vWP.xz - vAxis.xy, normalize(vAxis.zw)) + 60.0) / 5.0;
  float bl = fract(bx_) * 5.0;
  float blw = max(${BANDAS.suave.toFixed(2)}, fwidth(bx_) * 5.0 * 1.2);
  float bLat = smoothstep(-blw, blw, bl) - smoothstep(2.5 - blw, 2.5 + blw, bl) + smoothstep(5.0 - blw, 5.0 + blw, bl);
  bTone = abs(clamp(bTone, 0.0, 1.0) - clamp(bLat, 0.0, 1.0)); // damero: un tono y otro cada 2–3 m a lo largo y 2,5 m a lo ancho
  float bFade = (1.0 - smoothstep(${BANDAS.desde.toFixed(1)}, ${BANDAS.hasta.toFixed(1)}, cam)) * step(0.3, vRoad.z);
  bandAdd = (1.0 - clamp(bTone, 0.0, 1.0)) * bFade;
  // Vetas de pincel a lo largo de la pista (0,45 m de ancho, ~7 m de largo): un solo tono más, de borde nítido, que desaparece a 40 m.
  // pulido-08: el lateral es el de la propia tira (vRoad.x, lineal entre anillos) y no una proyección sobre una normal interpolada: las vetas siguen la tangente en curva.
  float vu = vRoad.x / ${VETAS.paso.toFixed(2)};
  float vi = floor(vu);
  float vh1 = mh(vec2(vi, 17.0));
  float vh2 = mh(vec2(vi, 29.0));
  float vw = mix(${VETAS.anchoMin.toFixed(2)}, ${VETAS.anchoMax.toFixed(2)}, vh1);
  float vc = vw * 0.5 + vh2 * (${VETAS.paso.toFixed(2)} - vw);
  float vd = abs((vu - vi) * ${VETAS.paso.toFixed(2)} - vc) - vw * 0.5;
  float vaa = max(fwidth(vRoad.x) * 0.8, 1e-3);
  float vSide = 1.0 - smoothstep(-vaa, vaa, vd);
  float vAlong = smoothstep(${VETAS.corte.toFixed(2)} - 0.04, ${VETAS.corte.toFixed(2)} + 0.04, mn(vec2(vRoad.y / ${VETAS.largo.toFixed(1)} + vh2 * 9.0, vi * 3.7 + 11.3)));
  // pulido-09: cada veta con su propio tono entre el 60 % y el 100 % de la amplitud (hash 1D por columna); el máximo no baja.
  float vTone = mix(0.6, 1.0, mh(vec2(vi, 41.0)));
  vetaAdd = vSide * vAlong * vTone * (1.0 - smoothstep(${VETAS.desde.toFixed(1)}, ${VETAS.hasta.toFixed(1)}, cam)) * step(0.3, vRoad.z);
${JUNTAS_GLSL}}
`;

/**
 * Asfalto de Ánimas, todo en el shader y sin triángulos extra:
 * - manchas grandes y suaves en Sombra #2E2547 (×1,5 de luminosidad), con ruido de valor en mundo (4–14 m);
 * - dos rodadas pulidas, algo más claras, a ±30 % del semiancho y rotas a lo largo (ruido sobre la distancia recorrida);
 * - rodadas oscuras (`RUTS`): dos bandas anchas por carril morado oscuro suave (#2A1F5C aprox.) con baja opacidad (≤ 0,52), borde suavizado y centro algo más marcado, sin ruido;
 * - manchas de aceite oscuras, más densas en el eje y en las rodadas;
 * - borde oscuro (hacia Noche #120F1E) en el último metro y medio de cada lado.
 * Sin ruido fino: el grano de alta frecuencia se leía como estática gris. `aRoad` = (metros desde el eje, distancia, semiancho).
 */
function mottle(mat: THREE.MeshToonMaterial, joints = false) {
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWP;\nattribute vec3 aRoad;\nvarying vec3 vRoad;\nattribute vec4 aAxis;\nvarying vec4 vAxis;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvRoad = aRoad;\nvAxis = aAxis;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
#define RUT_IN ${RUTS.inner.toFixed(3)}
#define RUT_OUT ${RUTS.outer.toFixed(3)}
#define RUT_EDGE ${RUTS.edge.toFixed(3)}
#define RUT_HALF ${RUTS.half.toFixed(3)}
#define RUT_SOFT ${RUTS.soft.toFixed(3)}
#define RUT_DARK ${RUTS.dark.toFixed(3)}
#define RUT_CORE ${RUTS.core.toFixed(3)}
varying vec3 vWP;
varying vec3 vRoad;
varying vec4 vAxis;
float mh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float mn(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mh(i), mh(i + vec2(1.0, 0.0)), f.x), mix(mh(i + vec2(0.0, 1.0)), mh(i + vec2(1.0, 1.0)), f.x), f.y);
}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
float blot = mn(vWP.xz * 0.07) * 0.65 + mn(vWP.xz * 0.19) * 0.35;
float bandAdd = 0.0;
float jointM = 0.0;
float vetaAdd = 0.0;
float mottle = 1.0 + 0.25 * smoothstep(0.52, 0.6, blot) + 0.25 * smoothstep(0.64, 0.72, blot);
float side = vRoad.x < 0.0 ? 0.0 : 1.0;
float rutD = abs(abs(vRoad.x) - vRoad.z * 0.3);
float rutBreak = smoothstep(0.3, 0.5, mn(vec2(vRoad.y * 0.045, side * 9.0 + 2.0)));
float rut = (1.0 - smoothstep(0.3, 0.7, rutD)) * rutBreak;
mottle *= 1.0 + 0.95 * rut;
float oil = mn(vec2(vRoad.y * 0.16, vRoad.x * 0.55 + 31.0));
float oilZone = max(1.0 - smoothstep(0.0, 1.6, abs(vRoad.x)), rut);
mottle *= 1.0 - 0.55 * smoothstep(0.58, 0.66, oil) * (0.45 + 0.55 * oilZone);
mottle *= mix(0.38, 1.0, smoothstep(0.0, 2.2, vRoad.z - abs(vRoad.x)));
// Lunares sueltos, grandes y espaciados, de contraste muy bajo: ±4 % de valor (unos claros y otros oscuros), en dos capas
// (celdas de 1,25 m hasta ~35 m y de 2,5 m de 7 a ~55 m). Se desvanecen con la distancia para no leerse como estática.
float cam = distance(vWP, cameraPosition);
float edgeW = smoothstep(0.5, 1.8, vRoad.z - abs(vRoad.x));
{
  vec2 cell = vWP.xz * 0.8;
  vec2 ci = floor(cell);
  vec2 off = vec2(mh(ci + 1.7), mh(ci + 5.1)) * 0.4 + 0.3;
  float rad = 0.2 + 0.12 * mh(ci + 9.9);
  float aa = max(fwidth(cell.x), fwidth(cell.y));
  float dot_ = (1.0 - smoothstep(rad - aa, rad + aa, length(fract(cell) - off))) * step(0.7, mh(ci + 7.3));
  mottle *= 1.0 + 0.04 * (mh(ci + 3.3) < 0.5 ? -1.0 : 1.0) * dot_ * (1.0 - smoothstep(24.0, 40.0, cam)) * edgeW;
}
{
  vec2 cell = vWP.xz * 0.4 + 40.0;
  vec2 ci = floor(cell);
  vec2 off = vec2(mh(ci + 2.9), mh(ci + 6.1)) * 0.4 + 0.3;
  float rad = 0.16 + 0.1 * mh(ci + 4.4);
  float aa = max(fwidth(cell.x), fwidth(cell.y));
  float dot_ = (1.0 - smoothstep(rad - aa, rad + aa, length(fract(cell) - off))) * step(0.66, mh(ci + 8.8));
  mottle *= 1.0 + 0.04 * (mh(ci + 5.5) < 0.5 ? -1.0 : 1.0) * dot_ * smoothstep(6.0, 12.0, cam) * (1.0 - smoothstep(34.0, 56.0, cam)) * edgeW;
}
// Desgaste alargado: parches de asfalto pulido (+18 %) y más gastado (−14 %) estirados a lo largo de la pista (≈ 20 m × 2 m), con el borde corto
// (toon, no degradado): rompen la calzada cercana en regiones de distinto tono (C7) sin grano fino. Se desvanecen a partir de 40 m.
float wear = mn(vec2(vRoad.y * 0.05, vRoad.x * 0.45 + 17.0));
mottle *= 1.0 + (0.18 * smoothstep(0.55, 0.58, wear) - 0.14 * (1.0 - smoothstep(0.34, 0.37, wear))) * (1.0 - smoothstep(40.0, 70.0, cam)) * edgeW;
${joints ? BANDAS_GLSL : ""}diffuseColor.rgb *= mottle;
diffuseColor.rgb = mix(diffuseColor.rgb, ${JUNTA_DIFUSO}, jointM);
// Rodadas: dos bandas por carril (cada mitad de la calzada), anchas, con el borde suavizado, en morado oscuro suave
// y baja opacidad (antes casi negras, hacia Noche #120F1E). Sin ruido: rompen el plano del asfalto cercano (C7) sin subir los lunares de ±4 %.
// Lateral en mundo desde el eje del anillo (no vRoad.x interpolado, que se quiebra en la Ese).
float laneX = abs(dot(vWP.xz - vAxis.xy, normalize(vAxis.zw)));
float rutSoft = max(RUT_SOFT, fwidth(laneX) * 0.8);
float ruts = 0.0;
for (int r = 0; r < 3; r++) {
  float bd = abs(laneX - (r == 0 ? RUT_IN : r == 1 ? RUT_OUT : RUT_EDGE) * vRoad.z);
  ruts = max(ruts, (1.0 - smoothstep(max(RUT_HALF - rutSoft, 0.0), RUT_HALF, bd)) * (RUT_DARK + RUT_CORE * (1.0 - bd / RUT_HALF)));
}
ruts *= step(0.3, vRoad.z);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.0070, 0.0045, 0.0260), ruts);
// Línea guía Espectro #3FF2C8 a ~0,5 m del borde (ejemplo1): fina, nítida, y más ancha de lo que mide un píxel para que no desaparezca lejos.
float edgeD = vRoad.z - abs(vRoad.x);
float lineW = max(0.1, fwidth(edgeD) * 1.1);
float guide = (1.0 - smoothstep(lineW, lineW * 1.5, abs(edgeD - 0.55))) * step(0.3, vRoad.z);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.88, 0.58) * 0.5, guide);`,
      )
      // El emisivo aporta casi toda la luz del asfalto: también lleva las manchas.
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance *= mottle * (1.0 - 0.8 * ruts);\ntotalEmissiveRadiance += vec3(" + (BANDAS.luz * 0.9).toFixed(4) + ", " + (BANDAS.luz * 0.7).toFixed(4) + ", " + (BANDAS.luz * 1.6).toFixed(4) + ") * max(bandAdd, 0.0);\ntotalEmissiveRadiance += vec3(" + (0.036 * VETAS.luz).toFixed(4) + ", " + (0.028 * VETAS.luz).toFixed(4) + ", " + (0.064 * VETAS.luz).toFixed(4) + ") * vetaAdd;\ntotalEmissiveRadiance = mix(totalEmissiveRadiance, " + JUNTA_EMISIVO + ", jointM);\ntotalEmissiveRadiance = mix(totalEmissiveRadiance, vec3(0.05, 0.88, 0.58) * 0.85, guide);");
  };
  return mat;
}

const animasRoads = new Map<string, THREE.MeshToonMaterial>();
/** Asfalto de Ánimas: Ciruela #1E1830 con un emisivo bajo para no fundirse con el cielo. Uno por intensidad de emisivo. */
export function animasAsphaltMaterial(glow = 0.2, joints = false): THREE.MeshToonMaterial {
  const key = `${glow}${joints ? "|juntas" : ""}`;
  let mat = animasRoads.get(key);
  if (!mat) {
    mat = markShared(
      mottle(
        new THREE.MeshToonMaterial({
          color: PALETTE.ciruela,
          // Índigo saturado (ejemplo1: #291F53 / #1F234C), no el gris lavanda de Ciruela: Ánima prof. a baja intensidad.
          emissive: PALETTE.animaProfunda,
          emissiveIntensity: glow,
          gradientMap: animasAsphaltGradient(),
          side: THREE.DoubleSide,
        }),
        joints,
      ),
    );
    animasRoads.set(key, mat);
  }
  return mat;
}

let desvanRoad: THREE.MeshToonMaterial | null = null;
/**
 * Calzada del Desván: el asfalto de Ánimas sin gravilla y con tablones de madera (2,7 m de ancho, de 9 m de largo a tresbolillo),
 * un tono distinto por tablón, juntas oscuras y veta. Sigue siendo un solo material y sin triángulos extra.
 */
export function desvanAsphaltMaterial(): THREE.MeshToonMaterial {
  if (!desvanRoad) {
    const mat = new THREE.MeshToonMaterial({
      color: PALETTE.ciruela,
      emissive: PALETTE.ciruela,
      emissiveIntensity: 1.4,
      gradientMap: animasAsphaltGradient(),
      side: THREE.DoubleSide,
    });
    mottle(mat);
    const base = mat.onBeforeCompile;
    mat.onBeforeCompile = (shader, renderer) => {
      base.call(mat, shader, renderer);
      shader.fragmentShader = shader.fragmentShader
        // Sin gravilla, sea cual sea la fuerza que tenga en el asfalto de Ánimas (cambió de 1,6/1,2 a 1,3/1,0 y esto dejó de coincidir).
        .replace(/mottle \+= [\d.]+ \* dot_/g, "mottle += 0.0 * dot_")
        .replace(
          "diffuseColor.rgb *= mottle;",
          `{
  float pw = 2.7;
  float pi_ = floor((vRoad.x + 60.0) / pw);
  float along = (vRoad.y + mh(vec2(pi_, 1.0)) * 9.0) / 9.0;
  float tone = mh(vec2(pi_, floor(along)));
  float grain = mn(vec2(vRoad.y * 0.35, vRoad.x * 5.0));
  float wood = 0.8 + 1.0 * tone + 0.3 * grain;
  float seamL = min(fract((vRoad.x + 60.0) / pw), 1.0 - fract((vRoad.x + 60.0) / pw)) * pw;
  float seamA = min(fract(along), 1.0 - fract(along)) * 9.0;
  float aa = fwidth(vRoad.x) + fwidth(vRoad.y);
  float seam = 1.0 - smoothstep(0.02, 0.06 + aa, min(seamL, seamA));
  mottle *= wood * (1.0 - 0.7 * seam);
}
diffuseColor.rgb *= mottle;`,
        );
    };
    desvanRoad = markShared(mat);
  }
  return desvanRoad;
}

let animasLine: THREE.MeshToonMaterial | null = null;
/** Misma luz que el asfalto, con el color en los vértices (línea y trazos). */
export function animasAsphaltLineMaterial(): THREE.MeshToonMaterial {
  if (!animasLine) {
    animasLine = markShared(
      new THREE.MeshToonMaterial({
        vertexColors: true,
        gradientMap: animasAsphaltGradient(),
        side: THREE.DoubleSide,
      }),
    );
  }
  return animasLine;
}

let animasTerrain: THREE.MeshToonMaterial | null = null;
/** Hierba de Ánimas: la banda oscura se queda lila (0,72), no negra. Color por vértice. */
export function animasTerrainMaterial(): THREE.MeshToonMaterial {
  if (!animasTerrain) {
    const data = new Uint8Array([Math.round(0.72 * 255), Math.round(0.87 * 255), 255]);
    const tex = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.NoColorSpace;
    tex.needsUpdate = true;
    const mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: markShared(tex) });
    // Parches de color: el color por vértice (cada 7,6 m) es demasiado grueso, así que dos capas de ruido de valor
    // en mundo (6 y 2 m) pintan manchas de borde duro: unas hundidas hacia Sombra y otras claras hacia Ánima #9B6BFF.
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vPatch;\nvarying float vWY;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvec4 wp = modelMatrix * vec4(transformed, 1.0);\nvPatch = wp.xz;\nvWY = wp.y;");
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
varying vec2 vPatch;
varying float vWY;
float ph(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float pn(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(ph(i), ph(i + vec2(1.0, 0.0)), f.x), mix(ph(i + vec2(0.0, 1.0)), ph(i + vec2(1.0, 1.0)), f.x), f.y);
}`,
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
float patchDark = smoothstep(0.56, 0.6, pn(vPatch * 0.16 + 3.0) * 0.7 + pn(vPatch * 0.41 + 17.0) * 0.3);
float patchLight = smoothstep(0.64, 0.68, pn(vPatch * 0.31 + 11.0) * 0.6 + pn(vPatch * 0.9 + 5.0) * 0.4);
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.6, 0.52, 0.78), patchDark * 0.95);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.61, 0.42, 1.0), patchLight * 0.3);
// Colinas escalonadas: una terraza cada 2,4 m de altura, con el borde de abajo oscuro. Desaparece donde las bandas son más finas que un píxel.
float terr = vWY / 2.4;
float tb = fract(terr);
float tFade = 1.0 - smoothstep(0.12, 0.4, fwidth(terr));
diffuseColor.rgb *= 1.0 - 0.34 * tFade * (1.0 - smoothstep(0.0, 0.16, tb));`,
        );
    };
    animasTerrain = markShared(mat);
  }
  return animasTerrain;
}

let outline: THREE.MeshBasicMaterial | null = null;
/** Contorno Noche, solo en los pilotos. */
export function driverOutlineMaterial(): THREE.MeshBasicMaterial {
  if (!outline) outline = markShared(new THREE.MeshBasicMaterial({ color: NOCHE, side: THREE.BackSide }));
  return outline;
}

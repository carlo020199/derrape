// Trazado por tramos: rectas y curvas con espirales de entrada y salida (clotoides).
// La curvatura crece y baja linealmente, así que el volante, el radio y el peralte cambian de forma progresiva
// y un kart a fondo no se encuentra con un cambio brusco de radio entre la recta y la curva.
//
// Convención del juego: rumbo 0 = +z, rumbo 90° = +x; girar a la izquierda SUBE el rumbo (curvatura +).

export type Pieza =
  /** Recta de `recta` metros. */
  | { recta: number }
  /** Curva de `giro` grados (+ izquierda, − derecha) con radio `radio` y espirales de `espiral` m en cada extremo. */
  | { giro: number; radio: number; espiral?: number };

export interface Muestra {
  /** Metros desde el inicio del trazado. */
  s: number;
  x: number;
  z: number;
  /** Rumbo en radianes. */
  rumbo: number;
  /** Curvatura con signo (1/m, + izquierda). */
  k: number;
}

const DEG = Math.PI / 180;

/** Curvatura (1/m) a lo largo de una pieza, en función de la distancia recorrida dentro de ella. */
export function curvaturaPieza(p: Pieza): { largo: number; k: (u: number) => number } {
  if ("recta" in p) return { largo: p.recta, k: () => 0 };
  const lado = Math.sign(p.giro) || 1;
  const ang = Math.abs(p.giro) * DEG;
  const sp = p.espiral ?? 0;
  // Con espiral `sp` en cada extremo el rumbo gira sp/R rad en las dos espirales juntas.
  const arco = p.radio * (ang - sp / p.radio);
  if (arco < 0) throw new Error(`Curva de ${p.giro}° con R=${p.radio} y espiral ${sp}: la espiral gasta más giro del que hay`);
  const largo = arco + 2 * sp;
  const k0 = 1 / p.radio;
  return {
    largo,
    k: (u) => {
      if (sp > 0 && u < sp) return (lado * k0 * u) / sp;
      if (sp > 0 && u > largo - sp) return (lado * k0 * (largo - u)) / sp;
      return lado * k0;
    },
  };
}

/** Integra el trazado paso a paso (`dx` m) desde `inicio`. */
export function integrarTrazado(piezas: readonly Pieza[], inicio: { x: number; z: number; rumbo: number }, dx = 0.25): Muestra[] {
  const out: Muestra[] = [];
  let x = inicio.x;
  let z = inicio.z;
  let h = inicio.rumbo * DEG;
  let s = 0;
  out.push({ s, x, z, rumbo: h, k: 0 });
  for (const pieza of piezas) {
    const { largo, k } = curvaturaPieza(pieza);
    const pasos = Math.max(1, Math.round(largo / dx));
    const ds = largo / pasos;
    for (let i = 0; i < pasos; i++) {
      // Punto medio: la curvatura varía linealmente dentro del paso.
      const km = k((i + 0.5) * ds);
      const hm = h + (km * ds) / 2;
      x += Math.sin(hm) * ds;
      z += Math.cos(hm) * ds;
      h += km * ds;
      s += ds;
      out.push({ s, x, z, rumbo: h, k: k((i + 1) * ds) });
    }
  }
  return out;
}

/** Cierre del trazado: error de posición (m) y de rumbo (grados, módulo 360) entre el final y el inicio. */
export function errorCierre(m: readonly Muestra[]): { dx: number; dz: number; drumbo: number } {
  const a = m[0]!;
  const b = m[m.length - 1]!;
  const dh = ((((b.rumbo - a.rumbo) / DEG) % 360) + 540) % 360 - 180;
  return { dx: b.x - a.x, dz: b.z - a.z, drumbo: dh };
}

/** Remuestrea a `n` puntos equiespaciados en distancia, empezando en `desde` m (circuito cerrado: sin repetir el final). */
export function remuestrear(m: readonly Muestra[], n: number, desde = 0): Muestra[] {
  const total = m[m.length - 1]!.s;
  const out: Muestra[] = [];
  for (let i = 0; i < n; i++) {
    const s = (((desde + (i / n) * total) % total) + total) % total;
    let lo = 0;
    let hi = m.length - 2;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (m[mid]!.s <= s) lo = mid;
      else hi = mid - 1;
    }
    const a = m[lo]!;
    const b = m[lo + 1]!;
    const u = b.s > a.s ? (s - a.s) / (b.s - a.s) : 0;
    out.push({ s: (i / n) * total, x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, rumbo: a.rumbo + (b.rumbo - a.rumbo) * u, k: a.k + (b.k - a.k) * u });
  }
  return out;
}

/** Vértice del trazado en planta: esquina de la poligonal que se redondea con una curva de radio `radio` y espirales de `espiral` m. */
export interface Vertice {
  x: number;
  z: number;
  radio: number;
  espiral?: number;
}

/** Giro de un vértice (grados, + izquierda) entre la arista que llega y la que sale. */
function giroEn(a: Vertice, b: Vertice, c: Vertice): number {
  const h1 = Math.atan2(b.x - a.x, b.z - a.z);
  const h2 = Math.atan2(c.x - b.x, c.z - b.z);
  let d = (h2 - h1) / DEG;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

/** Distancia (m) desde el vértice hasta donde empieza (y acaba) su redondeo: T = z_final / (1 + cos giro). */
export function tangenteVertice(giro: number, radio: number, espiral = 0): number {
  const m = integrarTrazado([{ giro, radio, espiral }], { x: 0, z: 0, rumbo: 0 }, 0.1);
  const fin = m[m.length - 1]!;
  return fin.z / (1 + Math.cos(giro * DEG));
}

/**
 * Piezas de un circuito cerrado a partir de su poligonal. La primera recta sale del final del redondeo del vértice 0.
 * Devuelve también el punto y el rumbo de inicio de esa recta, que cierra exactamente con el final.
 */
export function piezasDesdeVertices(v: readonly Vertice[]): { piezas: Pieza[]; inicio: { x: number; z: number; rumbo: number }; tangentes: number[]; giros: number[] } {
  const n = v.length;
  const giros = v.map((b, i) => giroEn(v[(i - 1 + n) % n]!, b, v[(i + 1) % n]!));
  const tangentes = v.map((b, i) => tangenteVertice(giros[i]!, b.radio, b.espiral ?? 0));
  const piezas: Pieza[] = [];
  for (let i = 0; i < n; i++) {
    const a = v[i]!;
    const b = v[(i + 1) % n]!;
    const largo = Math.hypot(b.x - a.x, b.z - a.z) - tangentes[i]! - tangentes[(i + 1) % n]!;
    if (largo < -1e-6) throw new Error(`Vértices ${i}→${(i + 1) % n}: los redondeos no caben (faltan ${(-largo).toFixed(1)} m)`);
    piezas.push({ recta: Math.max(0, largo) });
    const c = v[(i + 1) % n]!;
    piezas.push({ giro: giros[(i + 1) % n]!, radio: c.radio, espiral: c.espiral ?? 0 });
  }
  const v0 = v[0]!;
  const h0 = Math.atan2(v[1]!.x - v0.x, v[1]!.z - v0.z);
  const inicio = { x: v0.x + Math.sin(h0) * tangentes[0]!, z: v0.z + Math.cos(h0) * tangentes[0]!, rumbo: h0 / DEG };
  return { piezas, inicio, tangentes, giros };
}

/** Altura (m) en función de los metros recorridos: Hermite por claves con pendiente de diferencias finitas, periódica en `largo`. */
export function perfilAltura(claves: readonly (readonly [number, number])[], largo: number): (s: number) => number {
  const n = claves.length;
  const pos = claves.map(([s]) => s);
  const alt = claves.map(([, y]) => y);
  const sig = (i: number) => (i + 1 >= n ? [pos[(i + 1) % n]! + largo, alt[(i + 1) % n]!] : [pos[i + 1]!, alt[i + 1]!]) as [number, number];
  const ant = (i: number) => (i - 1 < 0 ? [pos[n - 1]! - largo, alt[n - 1]!] : [pos[i - 1]!, alt[i - 1]!]) as [number, number];
  const pendiente = claves.map((_, i) => {
    const a = ant(i);
    const b = sig(i);
    // Pendiente de Catmull-Rom limitada: nunca más que el doble de la pendiente de cada tramo (sin rebasamientos).
    const m = (b[1] - a[1]) / (b[0] - a[0]);
    const mAnt = (alt[i]! - a[1]) / (pos[i]! - a[0]);
    const mSig = (b[1] - alt[i]!) / (b[0] - pos[i]!);
    if (mAnt * mSig <= 0) return 0;
    return Math.sign(m) * Math.min(Math.abs(m), 2 * Math.abs(mAnt), 2 * Math.abs(mSig));
  });
  return (s0) => {
    const s = ((s0 % largo) + largo) % largo;
    let i = n - 1;
    for (let k = 0; k < n; k++) {
      if (pos[k]! <= s) i = k;
    }
    const a = [pos[i]!, alt[i]!] as const;
    const b = sig(i);
    const h = b[0] - a[0];
    const u = (s - a[0]) / h;
    const u2 = u * u;
    const u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * a[1] + (u3 - 2 * u2 + u) * h * pendiente[i]! + (-2 * u3 + 3 * u2) * b[1] + (u3 - u2) * h * pendiente[(i + 1) % n]!;
  };
}

/**
 * Peralte (grados, + = curva a la izquierda) para una curvatura `k` (1/m): el mayor de dos criterios.
 *  - Físico: el que hace que el agarre lateral (μ = `mu`, g) sostenga `velocidad` m/s en ese radio, (μ+t)/(1−μt) = v²k/g con t = tan(peralte).
 *  - De estilo: `estilo` grados por cada 1/100 m de curvatura por encima de 0,45/100 (R > 220 m, recta): las curvas rápidas y anchas llevan peralte visible.
 * Limitado a `tope` grados. Una curvatura que sube linealmente da un peralte que sube progresivamente.
 */
export function peralteParaCurvatura(k: number, o: { velocidad: number; mu: number; g: number; estilo: number; tope: number }): number {
  const a = (o.velocidad * o.velocidad * Math.abs(k)) / o.g;
  const fisico = a > o.mu ? (Math.atan((a - o.mu) / (1 + o.mu * a)) * 180) / Math.PI : 0;
  const deEstilo = Math.max(0, Math.abs(k) * 100 - 0.45) * o.estilo;
  return Math.sign(k) * Math.min(o.tope, Math.max(fisico, deEstilo));
}

/** Media móvil circular sobre `n` muestras a cada lado (suaviza el peralte sin moverlo de sitio). */
export function suavizarCircular(v: readonly number[], n: number, pasadas = 2): number[] {
  let cur = [...v];
  for (let p = 0; p < pasadas; p++) {
    cur = cur.map((_, i) => {
      let s = 0;
      for (let j = -n; j <= n; j++) s += cur[(i + j + cur.length * 4) % cur.length]!;
      return s / (2 * n + 1);
    });
  }
  return cur;
}

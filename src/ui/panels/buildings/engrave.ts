/**
 * Stichel für gezeichnete Szenen: Umrisse, Lavierungen und Schraffuren, die sich an beliebige Vielecke schmiegen.
 * Reine Funktionen auf SVG-Text, ohne DOM. Alle Zeichnungen sind deterministisch.
 */
import { INK, PAPER, swell } from '../../icons/engraving';

export type Pt = readonly [number, number];
const f1 = (v: number) => +v.toFixed(1);
/** Wiederholbarer Zufall 0..1 für handgezeichnete Unregelmäßigkeit */
export const noise = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------------------------------------------------------------- Formen als Punktlisten
export const box = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export function oval(cx: number, cy: number, rx: number, ry = rx, from = 0, to = 360, n = 28): Pt[] {
  return Array.from({ length: n + (to - from >= 360 ? 0 : 1) }, (_, i) => { const a = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as Pt; });
}
/** Weiche Kurve durch alle Stützpunkte (Catmull-Rom), als Punktliste. */
export function smooth(p: readonly Pt[], closed = false, sub = 6): Pt[] {
  const n = p.length, at = (i: number) => p[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))]!, out: Pt[] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < sub; k++) {
    const t = k / sub, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const q = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
    out.push([q(0), q(1)]);
  }
  if (!closed) out.push(p[n - 1]!); return out;
}
export const move = (p: readonly Pt[], dx: number, dy: number, k = 1): Pt[] => p.map(([x, y]) => [x * k + dx, y * k + dy]);
export const pathOf = (p: readonly Pt[], closed = true) => p.map(([x, y], i) => `${i ? 'L' : 'M'}${f1(x)} ${f1(y)}`).join('') + (closed ? 'Z' : '');

/** Schnittpunkte einer Waagerechten mit einem Vieleck, sortiert. */
export function crossings(poly: readonly Pt[], y: number): number[] {
  const xs: number[] = [];
  for (let i = 0; i < poly.length; i++) { const [x0, y0] = poly[i]!, [x1, y1] = poly[(i + 1) % poly.length]!; if ((y0 <= y) !== (y1 <= y)) xs.push(x0 + ((y - y0) / (y1 - y0)) * (x1 - x0)); }
  return xs.sort((a, b) => a - b);
}
export interface HatchOpts { /** Winkel in Grad, 0 = waagerecht */ a?: number; /** Linienabstand */ s?: number; /** Strichstärke am Anfang und Ende */ w0?: number; w1?: number; /** Anteil, um den Linien zufällig kürzer ausfallen */ loose?: number; seed?: number }
/** Linienschar innerhalb eines Vielecks; jede Linie schwillt von w0 auf w1 an. */
export function hatchLines(poly: readonly Pt[], o: HatchOpts = {}): string {
  const { a = 45, s = 4, w0 = 0.5, w1 = 1.2, loose = 0, seed = 1 } = o, r = (a * Math.PI) / 180, c = Math.cos(r), n = Math.sin(r);
  const turned = poly.map(([x, y]) => [x * c + y * n, -x * n + y * c] as Pt), ys = turned.map((p) => p[1]), top = Math.min(...ys), end = Math.max(...ys); let d = '';
  for (let y = Math.ceil(top / s) * s + s * 0.31, i = 0; y < end; y += s, i++) {
    const xs = crossings(turned, y);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      let x0 = xs[k]!, x1 = xs[k + 1]!; const len = x1 - x0; if (len < 0.8) continue;
      if (loose) { x0 += len * loose * noise(seed + i * 3 + k); x1 -= len * loose * 0.35 * noise(seed + i * 7 + k); }
      d += swell(x0 * c - y * n, x0 * n + y * c, x1 * c - y * n, x1 * n + y * c, w0, w1);
    }
  }
  return d;
}

/** Eine Druckplatte: sammelt Formen in Malreihenfolge. */
export class Plate {
  private out = '';
  constructor(readonly ink = INK, readonly paper = '#d2c49c') {}
  /** gefüllte Form mit Umriss */
  shape(p: readonly Pt[], fill: string = this.paper, w = 1.5): this { this.out += `<path d="${pathOf(p)}" fill="${fill}" stroke="${w ? this.ink : 'none'}" stroke-width="${w}" stroke-linejoin="round"/>`; return this; }
  hatch(p: readonly Pt[], o?: HatchOpts, color = this.ink): this { this.out += `<path d="${hatchLines(p, o)}" fill="${color}"/>`; return this; }
  /** offene Linie gleicher Stärke */
  line(p: readonly Pt[], w = 1.2, color = this.ink, extra = ''): this { this.out += `<path d="${pathOf(p, false)}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`; return this; }
  /** Bündel anschwellender Striche [x0,y0,x1,y1,w0,w1] */
  strokes(list: readonly (readonly [number, number, number, number, number, number])[], color = this.ink): this { this.out += `<path d="${list.map((l) => swell(...l)).join('')}" fill="${color}"/>`; return this; }
  raw(svg: string): this { this.out += svg; return this; }
  put(other: Plate, x: number, y: number, k = 1): this { this.out += `<g transform="translate(${f1(x)} ${f1(y)}) scale(${k})">${other.svg}</g>`; return this; }
  get svg() { return this.out; }
}

// ---------------------------------------------------------------- wiederkehrende Motive
/** Nadelbaum mit Fuß bei (x, y) */
export function pine(pl: Plate, x: number, y: number, h: number, tint: string, seed = 1): Plate {
  const w = h * 0.34, n = 5, left: Pt[] = [], right: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, y0 = y - h + t0 * h * 0.9, y1 = y - h + t1 * h * 0.9, j = 1 + (noise(seed + i) - 0.5) * 0.3, a = w * (0.12 + t0 * 0.75), b = w * (0.2 + t1 * 0.8) * j;
    if (!i) left.push([x, y0]); else { left.push([x - a * 0.62, y0]); right.push([x + a * 0.62, y0]); }
    left.push([x - b, y1]); right.push([x + b, y1 + h * 0.012]);
  }
  const body = [...left, ...right.reverse()];
  pl.shape(box(x - h * 0.025, y - h * 0.12, h * 0.05, h * 0.12), pl.ink, 0).shape(body, tint, 1.1);
  pl.hatch(body.map(([a, b]) => [a < x ? x + (a - x) * 0.12 : a, b] as Pt), { a: 62, s: h * 0.038, w0: 0.5, w1: h * 0.022, seed });
  return pl.hatch(body, { a: 28, s: h * 0.085, w0: 0.2, w1: h * 0.012, loose: 0.5, seed });
}
/** Kahler Baum: verzweigte, sich verjüngende Striche */
export function bareTree(pl: Plate, x: number, y: number, h: number, lean = 0, seed = 1): Plate {
  const list: [number, number, number, number, number, number][] = [];
  const grow = (x0: number, y0: number, a: number, len: number, w: number, depth: number, s: number) => {
    let px = x0, py = y0, dir = a; const parts = 3;
    for (let i = 0; i < parts; i++) { dir += (noise(s + i) - 0.5) * 0.55; const nx = px + Math.sin(dir) * (len / parts), ny = py - Math.cos(dir) * (len / parts), wa = w * (1 - (i / parts) * 0.45), wb = w * (1 - ((i + 1) / parts) * 0.45); list.push([px, py, nx, ny, wa, wb]); px = nx; py = ny; }
    if (depth <= 0) return; const kids = depth > 2 ? 3 : 2;
    for (let i = 0; i < kids; i++) grow(px, py, dir + (i - (kids - 1) / 2) * 0.85 + (noise(s + 9 + i) - 0.5) * 0.4, len * (0.62 + noise(s + 5 + i) * 0.18), w * 0.55, depth - 1, s * 1.7 + i * 11 + 3);
  };
  grow(x, y, lean, h * 0.4, h * 0.1, 4, seed); return pl.strokes(list);
}
/** Kleiner Berg der Kartensprache */
export function hill(pl: Plate, x: number, y: number, h: number, seed = 1): Plate {
  const w = h * 0.95, k = (noise(seed) - 0.5) * 0.3, peak: Pt = [x + w * k, y - h], ridge: Pt[] = [peak, [x + w * (k + 0.1), y - h * 0.62], [x + w * (k - 0.02), y - h * 0.36], [x + w * (k + 0.14), y]];
  const all: Pt[] = [[x - w * 0.9, y], [x - w * 0.42, y - h * 0.42], peak, [x + w * 0.45, y - h * 0.5], [x + w * 0.95, y]];
  pl.shape(all, pl.paper, 0).line(all, 1.2); return pl.hatch([...ridge, [x + w * 0.95, y], [x + w * 0.45, y - h * 0.5]], { a: 58, s: h * 0.09, w0: 0.5, w1: h * 0.035, loose: 0.25, seed }).line(ridge, 0.9);
}
/** Kurze Wellenstriche */
export function ripples(pl: Plate, x: number, y: number, w: number, rows: number, gap: number, seed = 1, color?: string): Plate {
  const list: [number, number, number, number, number, number][] = [];
  for (let r = 0; r < rows; r++) for (let i = 0; i < 4; i++) { const l = w * (0.1 + noise(seed + r * 5 + i) * 0.16), cx = x - w / 2 + ((i + 0.2 + noise(seed + r * 9 + i * 2) * 0.6) / 4) * w * (1 - r * 0.06), cy = y + r * gap; list.push([cx - l, cy, cx, cy, 0.2, 1.5], [cx, cy, cx + l, cy, 1.5, 0.2]); }
  return pl.strokes(list, color);
}
export { INK, PAPER };

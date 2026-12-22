/**
 * Bauteile für durchscheinende Figuren. Der Geisterschatten kehrt Tonwerte um: helle Farbe = durchsichtig, dunkle Farbe = kräftige leuchtende Linien,
 * `glow` = deckend in eigener Farbe. Augen sind deshalb echte Öffnungen in der Maske.
 */
import type { V3 } from '../core/rig';
import type { Paint, Sculpt } from '../core/sculpt';

const PI = Math.PI;
/** Stoff, kräftige Kante, dichte Platte. Mittlere Tonwerte: auch lichtzugewandte Flächen behalten Deckung und werden nicht zur Bodenfarbe. */
export const VEIL: Paint = { c: '#a3a19b', c2: '#8a8a8a', noise: 0.1, raw: true };
export const EDGE: Paint = { c: '#34323a', noise: 0.05, ao: false };
export const PLATE: Paint = { c: '#a8a69f', c2: '#949492', noise: 0.12, metal: 0.15, raw: true };
/** bleicher Knochen, leuchtet matt */
export const PALE: Paint = { c: '#e4d8ba', glow: 0.55, noise: 0.05, ao: false };

/** Öffnung in der Maske: Mitte, Halbachsen und Drehung in Maskenkoordinaten −1..1 */
export interface Hole { x: number; y: number; rx: number; ry: number; rot?: number }
export interface MaskOpt { /** halbe Breite, Höhe, Tiefe in Metern */ w: number; h: number; d: number; holes: Hole[]; /** Breite des Kiefers 0..1 */ jaw?: number; /** Wangenknochen */ cheek?: number; /** Schläfen einziehen */ gaunt?: number; nu?: number; nv?: number; skin?: string; /** eine Ecke der Stirn ist weggebrochen */ chipped?: boolean }
/** Gewölbte Gesichtsmaske mit ausgeschnittenen Augen; Mitte `c`, blickt nach +Z. Zuerst wird ein unsichtbarer Kern gezeichnet, der alles dahinter verdeckt. */
export function ghostMask(s: Sculpt, c: V3, p: Paint, o: MaskOpt) {
  const sk = o.skin ?? 'head', nu = s.seg(o.nu ?? 16, 12), nv = s.seg(o.nv ?? 16, 12), jaw = o.jaw ?? 0.5, ch = o.cheek ?? 0.08, ga = o.gaunt ?? 0;
  const wide = (v: number) => (v > 0 ? Math.sqrt(Math.max(0.02, 1 - (v * 0.97) ** 2)) * (1 - ga * Math.exp(-(((v - 0.25) / 0.2) ** 2))) : 1 - (1 - jaw) * (-v) ** 1.5) + ch * Math.exp(-(((v + 0.12) / 0.16) ** 2));
  const f = (x: number, y: number): V3 => { const a = x * 1.4, k = wide(y), brow = 0.12 * Math.exp(-(((y - 0.3) / 0.13) ** 2)) * Math.exp(-(((Math.abs(x) - 0.3) / 0.3) ** 2)); return [c[0] + Math.sin(a) * o.w * k, c[1] + y * o.h, c[2] + (Math.cos(a) * (0.55 + 0.45 * k) + brow + 0.1 * Math.exp(-((x / 0.2) ** 2) - ((y + 0.15) / 0.3) ** 2)) * o.d]; };
  s.ball([c[0], c[1], c[2] - o.d * 0.12], [o.w * 0.86, o.h * 0.9, o.d * 0.8], VEIL, { skin: sk, seg: 8, rows: 5, noOcc: true, line: false });
  const local = (h: Hole, x: number, y: number): [number, number] => { const r = h.rot ?? 0, dx = x - h.x, dy = y - h.y; return [(dx * Math.cos(r) + dy * Math.sin(r)) / h.rx, (-dx * Math.sin(r) + dy * Math.cos(r)) / h.ry]; };
  const at = (i: number, j: number): [number, number] => [(i / nu) * 2 - 1, (j / nv) * 2 - 1], hole = (i: number, j: number) => { const [x, y] = at(i + 0.5, j + 0.5); if (o.chipped && x > 0.45 && y > 0.5 + (0.95 - x) * 0.5) return -2; return o.holes.findIndex((h) => { const [a, b] = local(h, x, y); return a * a + b * b < 1; }); };
  // Punkte am Rand einer Öffnung rücken genau auf ihren Umriss
  const part = s.begin({ skin: sk, crease: 60, noOcc: true }), id: number[][] = [];
  for (let j = 0; j <= nv; j++) { const row: number[] = []; for (let i = 0; i <= nu; i++) {
    let [x, y] = at(i, j); const near = [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]].filter(([a, b]) => a! >= 0 && b! >= 0 && a! < nu && b! < nv).map(([a, b]) => hole(a!, b!)), k = near.find((q) => q >= 0);
    if (k !== undefined && near.some((q) => q < 0)) { const h = o.holes[k]!, [a, b] = local(h, x, y), l = Math.hypot(a, b) || 1, r = h.rot ?? 0, u = (a / l) * h.rx, v = (b / l) * h.ry; x = h.x + u * Math.cos(r) - v * Math.sin(r); y = h.y + u * Math.sin(r) + v * Math.cos(r); }
    row.push(s.vert(f(x, y), p, sk, i / nu, j / nv, 1.1)); } id.push(row); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) if (hole(i, j) === -1) s.quad(id[j]![i]!, id[j]![i + 1]!, id[j + 1]![i + 1]!, id[j + 1]![i]!);
  s.end(part); return f;
}
/** Schattenmaske: matt glimmende Fläche, darauf wenige leuchtende Stichlinien (Brauen mit Nasenrücken, Wangen, links ein Riss) und zwei schräge Augen. Mitte `c`, `w/h/d` = Halbmaße, blickt nach +Z. */
export function lineMask(s: Sculpt, c: V3, w: number, h: number, d: number, face: Paint, line: Paint, eye: Paint) {
  const bump = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => Math.exp(-(((x - cx) / rx) ** 2) - ((y - cy) / ry) ** 2);
  const f = (x: number, y: number): V3 => { const k = y > 0 ? Math.sqrt(1 - (y * 0.86) ** 2) : 1 - 0.68 * (-y) ** 1.7, a = x * 1.25, m = Math.abs(x); return [c[0] + Math.sin(a) * w * k * 1.05, c[1] + y * h, c[2] + (Math.cos(a) * (0.62 + 0.38 * k) + 0.2 * bump(x, y, 0, -0.18, 0.16, 0.3) + 0.12 * bump(m, y, 0.42, 0.34, 0.4, 0.12) - 0.14 * bump(m, y, 0.42, 0.08, 0.3, 0.14)) * d]; };
  const o = { skin: 'head', noOcc: true, line: false } as const, nu = s.seg(8, 6), nv = s.seg(8, 6), part = s.begin(o), id: number[][] = [];
  for (let j = 0; j <= nv; j++) id.push(Array.from({ length: nu + 1 }, (_, i) => s.vert(f((i / nu) * 2 - 1, (j / nv) * 2 - 1), face, 'head', i / nu, j / nv)));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) s.quad(id[j]![i]!, id[j]![i + 1]!, id[j + 1]![i + 1]!, id[j + 1]![i]!); s.end(part);
  const band = (p: Paint, pts: [number, number, number][], lift: number) => { const q = s.begin(o); let last: number[] | null = null; for (const [x, y, t] of pts) { const at = (g: number): V3 => { const v = f(x, y + g * t); return [v[0], v[1], v[2] + lift]; }, r = [s.vert(at(-1), p, 'head'), s.vert(at(1), p, 'head')]; if (last) { if (x > pts[0]![0]) s.quad(last[0]!, r[0]!, r[1]!, last[1]!); else s.quad(r[0]!, last[0]!, last[1]!, r[1]!); } last = r; } s.end(q); };
  for (const g of [1, -1]) {
    band(eye, [[0.13, -0.1, 0.02], [0.23, -0.05, 0.1], [0.42, 0.03, 0.15], [0.64, 0.16, 0.11], [0.9, 0.38, 0.01]].map(([x, y, t]) => [x! * g, y!, t!]), 0.011);
    s.crack(f, [[0.0, -0.36], [0.02 * g, -0.12], [0.05 * g, 0.14], [0.2 * g, 0.32], [0.52 * g, 0.5], [0.9 * g, 0.74]], 0.0085, line, { ...o, side: 1, lift: 0.009 });
    s.crack(f, [[0.86 * g, -0.06], [0.64 * g, -0.3], [0.44 * g, -0.5], [0.12 * g, -0.86]], 0.0065, line, { ...o, side: 1, lift: 0.005 });
  }
  s.crack(f, [[0.16, 1], [0.27, 0.84], [0.19, 0.68], [0.3, 0.44]], 0.0065, line, { ...o, side: 1, lift: 0.006 }); s.crack(f, [[0.44, -0.1], [0.4, -0.26], [0.47, -0.42]], 0.007, line, { ...o, side: 1, lift: 0.006 });
}
/** Flammenzunge, Nebelfetzen: flaches, geschwungenes Horn */
export function wisp(s: Sculpt, pts: V3[], r: number, p: Paint, sk: import('../core/sculpt').Skin, o: { flat?: number; seg?: number; steps?: number; taper?: number } = {}) { s.horn(pts, r, p, { skin: sk, seg: o.seg ?? 5, steps: o.steps ?? 6, flat: o.flat ?? 0.5, taper: o.taper ?? 1.4, noOcc: true }); }
export { PI };

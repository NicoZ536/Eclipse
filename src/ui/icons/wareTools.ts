/** Zeichenwerkzeug für kolorierte Motive: kleine Formen auf dem 96er-Raster, jede mit Licht- und Schattenton. Winkel in Grad, 0 = nach oben, im Uhrzeigersinn. */
import type { P2, Tone } from '../../data/items/looks/solids';
import { INK } from './engraving';

/** Fläche des Motivs in Bildkoordinaten, in Malreihenfolge */
export interface Patch { pts: P2[]; hole?: P2[]; /** weitere Durchbrüche */ more?: P2[][]; light: string; shade: string; dark: P2[]; tone: Tone }
export const PAPER = '#f6ecd4', CORONA = '#ffd58a';
export const mix = (a: string, b: string, t: number): string => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}`;
export const center = (l: readonly P2[]): P2 => [l.reduce((s, p) => s + p[0], 0) / l.length, l.reduce((s, p) => s + p[1], 0) / l.length];
/** Teil eines Umrisses auf der Schattenseite (rechts unten) der Geraden durch `at` */
export function shadeOf(l: readonly P2[], [cx, cy]: P2): P2[] {
  const side = ([x, y]: P2) => (x - cx) * 0.62 + (y - cy) * 0.78, out: P2[] = [];
  l.forEach((p, i) => { const q = l[(i + 1) % l.length]!, a = side(p), b = side(q); if (a >= 0) out.push(p); if (a * b < 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); return out;
}
const RAD = Math.PI / 180;
/** Fläche aus einem Umriss; `lit` = leuchtet, ohne Schraffur */
export function cut(pts: P2[], color: string, lit = false, hole?: P2[]): Patch { const [x, y] = center(pts); return { pts, ...(hole ? { hole } : {}), light: mix(color, lit ? '#ffffff' : PAPER, lit ? 0.25 : 0.18), shade: mix(color, INK, lit ? 0.16 : 0.4), dark: shadeOf(pts, [x + 0.5, y + 0.5]), tone: lit ? 'glow' : 'steel' }; }
/** Umriss in eigenem Maß (Spitze oben) an seinen Platz drehen */
const put = (x: number, y: number, k: number, turn: number, pts: readonly (readonly [number, number])[]): P2[] => { const s = Math.sin(turn * RAD), c = Math.cos(turn * RAD); return pts.map(([a, b]) => [x + (a * c - b * s) * k, y + (a * s + b * c) * k]); };
const round = (x: number, y: number, r: number, n = 20): P2[] => Array.from({ length: n }, (_, i): P2 => [x + Math.cos((i / n) * 2 * Math.PI) * r, y + Math.sin((i / n) * 2 * Math.PI) * r]);

export const orb = (x: number, y: number, r: number, c: string, lit = false): Patch[] => [cut(round(x, y, r), c, lit)];
export const hoop = (x: number, y: number, r: number, w: number, c: string): Patch[] => [cut(round(x, y, r + w / 2, 28), c, false, round(x, y, r - w / 2, 28))];
export const spike = (x: number, y: number, len: number, w: number, turn: number, c: string, lit = false): Patch[] => [cut(put(x, y, 1, turn, [[-w / 2, 0], [0, -len], [w / 2, 0], [0, len * 0.14]]), c, lit)];
export const shard = (x: number, y: number, len: number, turn: number, c: string): Patch[] => [cut(put(x, y, len, turn, [[0, -0.5], [0.2, -0.12], [0, 0.5], [-0.2, -0.12]]), c, true)];
export const leaf = (x: number, y: number, len: number, turn: number, c: string): Patch[] => [cut(put(x, y, len, turn, [[0, 0], [0.24, -0.3], [0.2, -0.62], [0, -1], [-0.2, -0.62], [-0.24, -0.3]]), c)];
export const feather = (x: number, y: number, len: number, turn: number, c: string): Patch[] => [cut(put(x, y, len, turn, [[0, 0.12], [0.13, -0.2], [0.09, -0.3], [0.16, -0.42], [0.12, -0.7], [0, -1], [-0.12, -0.72], [-0.15, -0.3]]), c)];
export const drop = (x: number, y: number, r: number, c: string): Patch[] => [cut(put(x, y, r, 0, [[0, -1.7], [0.6, -0.55], [0.95, 0.25], [0.6, 0.85], [0, 1.05], [-0.6, 0.85], [-0.95, 0.25], [-0.6, -0.55]]), c, true)];
export const flame = (x: number, y: number, h: number, c = '#ff9a3c', turn = 0): Patch[] => [cut(put(x, y, h, turn, [[0, 0], [0.3, -0.1], [0.4, -0.38], [0.26, -0.6], [0.24, -0.82], [0.06, -0.66], [0, -1], [-0.2, -0.66], [-0.24, -0.44], [-0.36, -0.52], [-0.38, -0.22], [-0.24, -0.04]]), c, true), cut(put(x, y - h * 0.06, h * 0.45, turn, [[0, 0], [0.3, -0.2], [0.18, -0.6], [0, -1], [-0.2, -0.5], [-0.28, -0.2]]), '#ffe9b0', true)];
export const star = (x: number, y: number, r: number, c = PAPER, n = 4): Patch[] => [cut(Array.from({ length: n * 2 }, (_, i): P2 => { const a = (i / (n * 2)) * Math.PI * 2, q = i % 2 ? r * (n > 4 ? 0.5 : 0.28) : r; return [x + Math.sin(a) * q, y - Math.cos(a) * q]; }), c, true)];
/** Strahlenkranz von r0 bis r1 */
export const rays = (x: number, y: number, r0: number, r1: number, n: number, c: string, from = 0, span = 360): Patch[] => Array.from({ length: n }, (_, i) => { const a = from + (span * i) / (span === 360 ? n : n - 1), l = i % 2 ? r1 * 0.86 : r1; return spike(x + Math.sin(a * RAD) * r0, y - Math.cos(a * RAD) * r0, l - r0, r0 * 0.36 + 1.6, a, c); }).flat();
export const moon = (x: number, y: number, r: number, turn: number, c: string, lit = true): Patch[] => { const o: [number, number][] = [], i: [number, number][] = []; for (let k = 0; k <= 10; k++) { const a = (-130 + k * 26) * RAD; o.push([Math.cos(a), Math.sin(a)]); const b = (-112 + k * 22.4) * RAD; i.push([Math.cos(b) * 0.78 - 0.34, Math.sin(b) * 0.82]); } return [cut(put(x, y, r, turn, [...o, ...i.reverse()]), c, lit)]; };
/** Weiches Band durch Punkte, zu den Enden auslaufend, wenn `taper` */
export function strand(at: readonly P2[], w: number, c: string, o: { lit?: boolean; taper?: boolean } = {}): Patch[] {
  const l: P2[] = [], m = at.length - 1, n = m * 5; for (let i = 0; i <= n; i++) { const f = Math.min(m - 1e-6, (i / n) * m), j = Math.floor(f), t = f - j, [a, b, d, e] = [at[Math.max(0, j - 1)]!, at[j]!, at[j + 1]!, at[Math.min(m, j + 2)]!]; l.push([0, 1].map((q) => 0.5 * (2 * b[q]! + (d[q]! - a[q]!) * t + (2 * a[q]! - 5 * b[q]! + 4 * d[q]! - e[q]!) * t * t + (3 * b[q]! - a[q]! - 3 * d[q]! + e[q]!) * t * t * t)) as P2); }
  const L: P2[] = [], R: P2[] = []; l.forEach(([x, y], i) => { const p = l[Math.max(0, i - 1)]!, q = l[Math.min(n, i + 1)]!, s = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, k = (w / 2) * (o.taper ? 1 - 0.85 * (i / n) ** 1.4 : 1), nx = (-(q[1] - p[1]) / s) * k, ny = ((q[0] - p[0]) / s) * k; L.push([x + nx, y + ny]); R.push([x - nx, y - ny]); });
  const p = cut([...L, ...R.reverse()], c, o.lit); p.dark = [...l, ...(L[2]![0] * 0.62 + L[2]![1] * 0.78 > l[2]![0] * 0.62 + l[2]![1] * 0.78 ? [...L].reverse() : [...R])]; return [p];
}
export const bar = (x0: number, y0: number, x1: number, y1: number, w: number, c: string, lit = false): Patch[] => { const s = Math.hypot(x1 - x0, y1 - y0) || 1, nx = (-(y1 - y0) / s) * (w / 2), ny = ((x1 - x0) / s) * (w / 2); return [cut([[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]], c, lit)]; };
/** Kette aus `n` Gliedern */
export const chain = (x0: number, y0: number, x1: number, y1: number, n: number, c: string, r = 4.6): Patch[] => Array.from({ length: n }, (_, i) => { const t = n > 1 ? i / (n - 1) : 0, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, a = Math.atan2(x1 - x0, -(y1 - y0)) / RAD; return i % 2 ? bar(x - Math.sin(a * RAD) * r, y + Math.cos(a * RAD) * r, x + Math.sin(a * RAD) * r, y - Math.cos(a * RAD) * r, r * 0.62, c) : hoop(x, y, r, r * 0.5, c); }).flat();
export const eye = (x: number, y: number, w: number, c: string, iris = '#1a1026'): Patch[] => [cut(put(x, y, w, 0, [[-1, 0], [-0.45, -0.46], [0.1, -0.52], [0.6, -0.3], [1, 0], [0.5, 0.4], [0, 0.5], [-0.5, 0.36]]), c, true), ...orb(x, y, w * 0.36, iris), ...orb(x - w * 0.1, y - w * 0.12, w * 0.11, '#ffffff', true)];
export const skull = (x: number, y: number, s: number, c = '#e6dcc0'): Patch[] => [cut(put(x, y, s, 0, [[0, -1], [0.62, -0.82], [0.86, -0.3], [0.72, 0.18], [0.42, 0.34], [0.4, 0.86], [-0.4, 0.86], [-0.42, 0.34], [-0.72, 0.18], [-0.86, -0.3], [-0.62, -0.82]]), c), ...orb(x - s * 0.34, y - s * 0.12, s * 0.22, INK), ...orb(x + s * 0.34, y - s * 0.12, s * 0.22, INK), ...bar(x, y + s * 0.45, x, y + s * 0.86, s * 0.12, INK)];
export const crown = (x: number, y: number, w: number, c = '#d8ac52', turn = 0): Patch[] => [cut(put(x, y, w, turn, [[-0.5, 0.3], [-0.62, -0.32], [-0.26, -0.02], [0, -0.5], [0.26, -0.02], [0.62, -0.32], [0.5, 0.3]]), c)];
/** Halbes Geweih, `dir` 1 nach rechts */
export const antler = (x: number, y: number, s: number, dir: 1 | -1, c = '#f4efe2'): Patch[] => { const q = (a: number, b: number): P2 => [x + a * s * dir, y - b * s]; return [...strand([q(0.36, 0.42), q(0.3, 0.74), q(0.4, 1)], s * 0.12, c, { taper: true }), ...strand([q(0.6, 0.6), q(0.84, 0.72), q(0.96, 0.96)], s * 0.12, c, { taper: true }), ...strand([q(0, 0), q(0.3, 0.32), q(0.62, 0.62), q(0.66, 1.08)], s * 0.17, c, { taper: true })]; };
/** Eingerollte Welle, `dir` 1 rollt nach rechts */
export const wave = (x: number, y: number, s: number, c = '#6fd8f0', dir: 1 | -1 = 1): Patch[] => { const q = (a: number, b: number): P2 => [x + a * s * dir, y - b * s]; return strand([q(-1, 0), q(-0.4, 0.2), q(0, 0.75), q(0.55, 0.85), q(0.8, 0.45), q(0.5, 0.2), q(0.3, 0.42)], s * 0.3, c, { lit: true, taper: true }); };
export const plank = (pts: P2[], c: string, lit = false): Patch[] => [cut(pts, c, lit)];
/** Schneestern aus sechs Armen */
export const flake = (x: number, y: number, r: number, c = '#c8f2ff'): Patch[] => [cut(Array.from({ length: 6 }, (_, i) => put(x, y, r, i * 60, [[-0.1, -0.16], [-0.1, -0.42], [-0.34, -0.66], [-0.26, -0.78], [-0.09, -0.62], [-0.08, -1], [0.08, -1], [0.09, -0.62], [0.26, -0.78], [0.34, -0.66], [0.1, -0.42], [0.1, -0.16]])).flat(), c, true)];
/** Zapfen, hängt von `y` nach unten */
export const icicle = (x: number, y: number, len: number, c = '#c8f2ff'): Patch[] => [cut(put(x, y, len, 180, [[-0.2, 0], [-0.1, -0.45], [0, -1], [0.12, -0.5], [0.22, 0]]), c, true)];
/** Note: Kopf und Hals mit Fähnchen, `h` Höhe */
export const note = (x: number, y: number, h: number, c: string, turn = 0): Patch[] => [cut(put(x, y, h, turn, [[-0.3, 0.02], [-0.18, 0.16], [0.02, 0.14], [0.12, 0], [0.12, -0.72], [0.36, -0.5], [0.42, -0.62], [0.14, -1], [0.02, -1], [0.02, -0.16], [-0.16, -0.16]]), c, true)];
/** Schelle mit Schlitz */
export const bell = (x: number, y: number, r: number, c = '#d9c48e'): Patch[] => [...orb(x, y, r, c), ...bar(x - r * 0.7, y + r * 0.3, x + r * 0.7, y + r * 0.3, r * 0.3, INK), ...orb(x, y + r * 0.3, r * 0.24, INK)];

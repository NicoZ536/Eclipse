import { swing } from '../core/move';
import { lathe, Part, tube, type V3 } from '../geo/Part';
import { noise3 } from '../core/noise';
import type { Paint } from '../geo/Geo';
import { calm, leafString, mixHex, pineTier, shadeFrom } from './foliage';
import { def, type Kit } from './kit';

/** Rinde heller als im Baukasten: die Dunkelheit liefern Rillen und Schatten */
export const barkPaint = (k: Kit, o: Partial<Paint> = {}) => k.bark({ c: mixHex(k.t.bark, k.t.bone, 0.32), y0: -4, y1: 3, edge: 0.75, ...o });
/** Laubton zwischen den beiden Blattfarben der Region */
const green = (k: Kit, i: number) => mixHex(k.t.leafA, k.t.leafB, [0.12, 0.34, 0, 0.24, 0.42][i % 5]!);
/** Schattenton des Laubs: kein Abfall ins Schwarze, die Tiefe liefert die Schattenlasur */
export const leafLow = (k: Kit) => mixHex(k.t.leafLo, k.t.leafA, 0.6);
/** Laubmasse mit gestauchten Tonwerten */
export function crown(k: Kit, x: number, y: number, z: number, rx: number, ry: number, m: number, size: number, c: string, sway: number, o: { core?: boolean; floor?: number; lift?: number } = {}) { const i0 = k.g.tone.length; k.clump(x, y, z, rx, ry, m, size, k.leaf({ c, lo: leafLow(k), sway, glow: o.lift ?? 0.08 }), o.core ?? true); calm(k.g, i0, o.floor ?? 0.36); }
/** Wurzelanläufe, die sich ins Erdreich ziehen: hoher Ansatz am Stamm, dann flach auslaufend, einzelne gegabelt */
export function rootFlare(k: Kit, r: number, n: number, reach: number, h: number, sides = 5) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + k.rnd(-0.25, 0.25), l = reach * k.rnd(0.7, 1.2), c = k.rnd(-0.55, 0.55), P = (d: number, y: number, o = 0): V3 => [Math.sin(a + (c + o) * d) * (r * 0.45 + d * l), y, Math.cos(a + (c + o) * d) * (r * 0.45 + d * l)];
    k.add(tube([P(0, h), P(0.13, h * 0.5), P(0.38, h * 0.2), P(0.72, 0.05), P(1.02, -0.12)], [r * 0.46, r * 0.42, r * 0.31, r * 0.2, r * 0.07], sides, 0.22, i), barkPaint(k));
    if (i % 3 === 0) k.add(tube([P(0.4, h * 0.14), P(0.62, 0.04, 0.6), P(0.9, -0.12, 1)], [r * 0.24, r * 0.16, r * 0.05], 4, 0.2, i + 9), barkPaint(k));
  }
}
/** Ast, der in weichem Bogen von a nach b führt und dabei abfällt/aufsteigt; endet unsichtbar in der Laubmasse */
function limb(k: Kit, a: V3, b: V3, r0: number, r1: number, sag: number, sides = 6) {
  const s = k.r.int(0, 999), n = 4, path: V3[] = [], rad: number[] = []; for (let i = 0; i <= n; i++) { const t = i / n, w = Math.sin(t * 3.1416), j = (q: number) => (noise3(t * 3.1, s, q) - 0.5) * 0.5 * w; path.push([a[0] + (b[0] - a[0]) * t + j(1), a[1] + (b[1] - a[1]) * t ** (1 + sag) + j(2) * 0.6, a[2] + (b[2] - a[2]) * t + j(3)]); rad.push(r0 + (r1 - r0) * t); }
  k.add(tube(path, rad, sides, 0.2, s), barkPaint(k, { topAmt: 0.25 }));
}
/** hängende Ranken unter einer Laubmasse */
const strands = (k: Kit, x: number, y: number, z: number, n: number, spread: number, len: number) => { for (let i = 0; i < n; i++) { const a = k.rnd(0, 6.28), X = x + Math.sin(a) * spread, Z = z + Math.cos(a) * spread, l = len * k.rnd(0.6, 1.2); k.add(leafString([[X, y, Z], [X + 0.04, y - l * 0.5, Z], [X, y - l, Z + 0.05]], 0.24, 0.2, () => k.r.next(), 0.75), k.leaf({ sway: 0, move: swing(y + 0.05, 0.09, X * 0.31 + Z * 0.23, 0.8) })); } };

def('tree_pine', 3, (k, v) => {
  const h = [7.4, 8.6, 6.4][v]!, r = 0.24 + v * 0.02, lean = [0.15, -0.2, 0.45][v]!, cx = (y: number) => lean * (y / h) ** 1.6;
  k.add(tube([[0, -0.1, 0], [cx(h * 0.3), h * 0.3, 0.03], [cx(h * 0.7), h * 0.7, 0], [cx(h), h * 0.95, 0]], [r * 1.35, r, r * 0.6, 0.03], 7, 0.2, v), barkPaint(k)); rootFlare(k, r * 1.5, 5, 0.75, 0.55);
  const L = v === 2 ? 6 : 7, y0 = 0.23, R = [2.0, 2.05, 1.95][v]!;
  for (let l = 0; l < L; l++) {
    const t = l / (L - 1), y = h * (y0 + (0.93 - y0) * t ** 0.92), len = R * (1 - t) ** 0.85 + 0.5, n = Math.round(9 - t * 4), droop = 0.7 - t * 0.1, x = cx(y);
    // dunkler Kegel schließt den Blick zum Stamm; darüber der helle Zweigkranz
    k.add(lathe([[len * 0.55, y - len * 0.5], [len * 0.2, y - len * 0.08], [0.03, y + len * 0.12]], 6, 0.2, false).move(x, 0, 0), k.leaf({ c: k.t.leafA, lo: k.t.leafLo, y0: y - len * 0.3, y1: y + len * 2, smooth: true, sway: 0 }));
    const i0 = k.g.tone.length; k.add(pineTier(len, n, droop, l * 7 + v).rotX(k.rnd(-0.06, 0.06)).rotY(l * 1.3).move(x, y, 0), k.leaf({ c: mixHex(k.t.leafA, k.t.leafB, 0.1), lo: leafLow(k), top: k.t.leafB, topAmt: 0.3, smooth: true, y0: y - len * 1.6, y1: y + 0.2, sway: 0.014, glow: 0.08 })); shadeFrom(k.g, i0, (a, _b, c) => 0.66 + 0.7 * Math.min(1, Math.hypot(a - x, c) / len) ** 1.4);
  }
}, true);

def('tree_twisted', 3, (k, v) => {
  const h = 3.1 + v * 0.25, side = v % 2 ? -1 : 1, path: V3[] = [], n = 7; for (let i = 0; i <= n; i++) { const t = i / n; path.push([side * (Math.sin(t * 4.6) * 0.42 * (0.4 + t) + t * t * 0.35), t * h - 0.1, Math.cos(t * 3.9 + v) * 0.3 * t]); }
  k.add(tube(path, [0.54, 0.42, 0.37, 0.35, 0.32, 0.3, 0.28, 0.25], 8, 0.26, v), barkPaint(k));
  for (const o of [0, 2.6]) k.add(tube(path.map(([x, y, z], i) => [x + Math.sin(i * 1.0 + o) * 0.27, y, z + Math.cos(i * 1.0 + o) * 0.27] as V3), [0.25, 0.2, 0.18, 0.16, 0.14, 0.12, 0.1, 0.05], 5, 0.2, v + 5 + o), barkPaint(k)); rootFlare(k, 0.62, 5, 1.6, 0.85);
  // Kronenteller in Stufen: Winkel, Abstand, Höhe über Stammende, Radius, Dicke, Schuppen
  const M: number[][][] = [[[0.4, 0.3, 1.75, 1.25, 0.8, 28], [2.3, 1.75, 0.95, 1.1, 0.62, 24], [4.4, 1.7, 1.15, 1.05, 0.62, 28], [5.7, 1.9, 0.3, 0.95, 0.5, 24], [1.2, 2.2, 0.0, 0.85, 0.45, 20]], [[3.4, 0.7, 1.9, 1.2, 0.8, 28], [0.2, 1.4, 1.1, 1.15, 0.65, 24], [5.0, 2.0, 0.75, 1.0, 0.55, 28], [1.7, 2.0, 0.2, 0.95, 0.5, 24], [3.6, 2.2, -0.1, 0.8, 0.45, 20]], [[1.2, 0.5, 2.1, 1.1, 0.75, 28], [4.1, 1.2, 1.35, 1.15, 0.68, 24], [2.4, 2.0, 0.85, 1.05, 0.55, 28], [5.6, 2.0, 0.35, 1.05, 0.55, 24], [0.4, 2.1, 0.05, 0.75, 0.42, 20]]];
  const top = path[n]!; M[v]!.forEach(([a, d, y, rx, ry, m], i) => { const c: V3 = [top[0] + Math.sin(a!) * d!, h + y!, top[2] + Math.cos(a!) * d!], from = path[n - (i % 3)]!; limb(k, from, [c[0], c[1] - ry! * 0.2, c[2]], 0.19, 0.06, d! > 1.5 ? 0.7 : 0.1); crown(k, c[0], c[1], c[2], rx! * 1.12, ry! * 0.74, m!, 0.36, green(k, i), 0.012); if (i > 2) strands(k, c[0], c[1] - 0.2, c[2], 1, rx! * 0.6, 1.1); });
}, true);

def('tree_giant', 2, (k, v) => {
  const s = v ? -1 : 1, path: V3[] = [[0, -0.2, 0], [0.1 * s, 1, 0], [-0.15 * s, 2.6, 0.15], [0.2 * s, 4.6, 0], [0.55 * s, 6.4, -0.2], [0.4 * s, 7.6, 0]]; k.add(tube(path, [1.5, 1.15, 0.98, 0.88, 0.76, 0.5], 12, 0.2, v), barkPaint(k)); rootFlare(k, 1.75, 8, 3.2, 2, 6);
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + v; k.add(tube(path.slice(0, 5).map(([x, y], j) => [x + Math.sin(a + j * 0.3) * (1.25 - j * 0.13), y, Math.cos(a + j * 0.3) * (1.25 - j * 0.13)] as V3), [0.4, 0.33, 0.28, 0.22, 0.08], 5, 0.28, i), barkPaint(k)); }
  const M = [[0.5, 0.6, 10.4, 2.3, 1.35, 52], [1.9, 2.8, 9.2, 2.0, 1.1, 44], [3.9, 2.9, 9.4, 2.0, 1.1, 44], [5.5, 3.0, 8.9, 1.95, 1.05, 40], [0.9, 4.4, 7.6, 1.7, 0.85, 36], [2.9, 4.3, 7.5, 1.75, 0.85, 36], [4.7, 4.5, 7.4, 1.7, 0.85, 36], [6.1, 4.6, 7.0, 1.55, 0.8, 32]];
  M.forEach(([a0, d, y, rx, ry, m], i) => { const a = a0! * s, c: V3 = [Math.sin(a) * d!, y!, Math.cos(a) * d!], from = path[i ? 3 + (i % 2) : 5]!; limb(k, [from[0], from[1] + (i > 3 ? 0.2 : 0.9), from[2]], [c[0], c[1] - 0.25, c[2]], 0.42, 0.13, 0.35, 7); crown(k, c[0], c[1], c[2], rx! * 1.14, ry! * 0.74, m!, 0.52, green(k, i), 0.006); if (i > 3) strands(k, c[0], c[1] - 0.4, c[2], 2, rx! * 0.6, 1.9); });
  // Baumpilze als leuchtende Stufen an der Vorderseite
  for (let i = 0; i < 8; i++) { const a = -0.75 + i * 0.16 + (i % 2) * 0.22, y = 0.75 + i * 0.24, q = i % 3 === 0 ? 1.7 : i % 2 ? 0.8 : 1.15; k.add(lathe([[0.02, -0.05], [0.26, 0.0], [0.2, 0.07], [0, 0.11]], 7).scale(q).move(Math.sin(a) * 1.36, y, Math.cos(a) * 1.36), k.glow(k.t.glow, 0.75, { move: { kind: 'shine', a: 0.5, d: 0.4, ph: i * 0.23 } })); }
}, true);

/** Niedriges, breites Gebüsch bis 0,45 m: verdeckt weder Bodenring noch Gefahrenflächen */
def('bush', 3, (k, v) => {
  const M = [[[0, 0, 0.13, 0.56, 0.23, 12], [2.2, 0.46, 0.08, 0.38, 0.18, 12], [4.6, 0.5, 0.07, 0.34, 0.16, 8]], [[0.6, 0.1, 0.14, 0.54, 0.24, 12], [3.6, 0.5, 0.09, 0.4, 0.18, 12], [1.6, 0.54, 0.06, 0.3, 0.15, 8]], [[1, 0.16, 0.11, 0.5, 0.21, 12], [4, 0.36, 0.14, 0.42, 0.22, 12], [2.6, 0.58, 0.07, 0.34, 0.16, 8]]][v]!;
  M.forEach(([a, d, y, rx, ry, m], i) => crown(k, Math.sin(a!) * d!, y!, Math.cos(a!) * d!, rx!, ry!, m!, 0.2, green(k, i), 0.06, { core: false }));
  if (v === 1) { const p = new Part(); for (let i = 0; i < 6; i++) { const a = k.rnd(0, 6.28), u = k.rnd(0.35, 0.8), s = Math.sqrt(1 - u * u) * 0.6; p.add(lathe([[0, -0.05], [0.055, 0], [0, 0.05]], 4, 0, false).move(Math.sin(a) * s, 0.16 + u * 0.28, Math.cos(a) * s)); } k.add(p, { c: k.t.id === 'woods' || k.t.id === 'hub' ? '#6d5c78' : k.t.bone, vary: 0.08 }); }
});

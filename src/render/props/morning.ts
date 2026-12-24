import { flutter, taut } from '../core/move';
import { noise3 } from '../core/noise';
import { SURF, type Paint } from '../geo/Geo';
import { box, ico, lathe, Part, plate, rock, tube, type V3 } from '../geo/Part';
import { soften } from './frost';
import { def, type Kit } from './kit';
import { barkPaint, crown, rootFlare } from './natureTrees';
import { beam, carved, creeper, disc, loft, mix, relight, rope, timber } from './stonework';

/** Requisiten im Land im Morgen: Leinen, Stroh, Obst, altes Holz und geschmiedetes Eisen. Äpfel und Blumen sind golden, weiß und lavendelblau, denn Rot gehört allein den Angriffen. */
const TAU = Math.PI * 2;
export const LINEN = '#eee4cf', LINEN_LO = '#a79fb0', STRAW = '#d9b566', STRAW_LO = '#80683f', APPLE = '#e2b04a';
/** schweres, helles Leinen mit taubenblauer Schattenseite */
export const linen = (o: Partial<Paint> = {}): Paint => ({ c: LINEN, lo: LINEN_LO, vary: 0.05, edge: 0.25, surf: SURF.cloth, smooth: true, noAo: true, glow: 0.2, ...o });
export const straw = (o: Partial<Paint> = {}): Paint => ({ c: STRAW, lo: STRAW_LO, vary: 0.22, edge: 0.4, surf: SURF.wood, vivid: true, ...o });
/** Schmiedeeisen, hell genug für die Stichlinien */
export const wrought = (k: Kit, o: Partial<Paint> = {}): Paint => k.metal({ c: '#6c6a76', lo: '#2e2b3a', edge: 0.8, ...o });
export const gilt = (k: Kit, o: Partial<Paint> = {}): Paint => k.metal({ c: '#d8ac54', lo: '#6a4c22', vivid: true, edge: 0.9, ...o });
/** Seitenflächen lesbar machen: Hier ist es Morgen, die Schraffur im Schatten bleibt dünn */
export const finish = (k: Kit, side: number, g = 0.1) => { relight(k, side); soften(k, g); };
const pol = (a: number, r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r];

/** Tuchfläche aus einem Raster; `at` liefert zu (u, v) in 0..1 den Punkt */
export function weave(nx: number, ny: number, at: (u: number, v: number) => V3): Part {
  const p = new Part(); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) p.vert(...at(i / nx, j / ny));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; p.quad(a, a + nx + 1, a + nx + 2, a + 1); } return p.autoUV();
}
/** Leintuch über einer Leine: hinten ein kurzer Umschlag, vorn die lange Bahn in Falten. `y(x)` = Höhe der Leine */
function sheet(k: Kit, x: number, w: number, h: number, y: (x: number) => number, seed: number, o: { lift?: number; c?: string; lo?: string } = {}) {
  const top = y(x), n = Math.max(5, Math.round(w * 6)), fold = (u: number) => Math.sin(u * w * 7.5 + seed) * 0.5 + Math.sin(u * w * 13 + seed * 2.3) * 0.22;
  k.add(weave(n, 7, (u, v) => { const X = x + (u - 0.5) * w * (1 - v * 0.04), d = v < 0.16 ? (0.16 - v) * 1.7 : 0, q = Math.max(0, (v - 0.16) / 0.84), hem = 1 + (Math.abs(u - 0.5) * 2) ** 2 * 0.05; return [X, y(X) + 0.02 - (d || q * h * hem), d ? -0.05 : 0.02 + fold(u) * 0.09 * (0.25 + q) + (o.lift ?? 0) * q * q]; }),
    linen({ ...(o.c ? { c: o.c, lo: o.lo ?? LINEN_LO } : {}), move: flutter(top, h, 0, x * 0.37 + seed * 0.13, 0.11) }));
  // eingewebter Saum, damit die helle Fläche einen Rand hat
  k.add(weave(n, 1, (u, v) => { const X = x + (u - 0.5) * w * 0.965, q = 0.88 + v * 0.045; return [X, y(X) + 0.02 - q * h * (1 + (Math.abs(u - 0.5) * 2) ** 2 * 0.05), 0.032 + fold(u) * 0.09 * (0.25 + q) + (o.lift ?? 0) * q * q]; }), linen({ c: '#8f9cba', lo: '#6d7898', vary: 0, move: flutter(top, h, 0, x * 0.37 + seed * 0.13, 0.11) }));
}
/** Weidenkorb; gibt den Rand zurück */
export function basket(k: Kit, x: number, z: number, r: number, h: number, y = 0) { const W = k.wood({ c: '#b08a58', lo: '#5e4630' }); k.add(lathe([[r * 0.74, 0], [r * 0.95, h * 0.55], [r, h], [r * 0.88, h], [r * 0.8, h * 0.6]], 11, 0.09, false).move(x, y, z), W); k.add(tube(Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * TAU; return [x + Math.sin(a) * r, y + h, z + Math.cos(a) * r] as V3; }), [0.032], 5), W); return y + h; }
/** Apfel mit heller Wange */
const apple = (k: Kit, x: number, y: number, z: number, s = 0.075, i = 0) => k.add(ico(s, 0).scale(1, 0.92, 1).rotY(i).move(x, y, z), { c: ['#e6b850', '#d8a43c', '#c8b458'][i % 3]!, lo: '#8a6428', vary: 0.12, edge: 0.4, vivid: true, noAo: true });
/** Strohhalme als schmale, spitze Zungen entlang eines Kegelrands */
function fringe(r0: number, y0: number, r1: number, y1: number, n: number, seed: number): Part { const p = new Part(); for (let i = 0; i < n; i++) { const a = ((i + noise3(i, seed, 1) * 0.7) / n) * TAU, w = (TAU / n) * 0.62, l = 0.8 + noise3(i * 1.7, seed, 2) * 0.5, R = r0 + (r1 - r0) * l, Y = y0 + (y1 - y0) * l, b = p.v.length / 3; p.vert(...pol(a - w, r0, y0)); p.vert(...pol(a + w, r0, y0)); p.vert(...pol(a + (noise3(i, seed, 3) - 0.5) * 0.1, R, Y)); p.tri(b, b + 2, b + 1); } return p.autoUV(); }

// ---- Wäscheleine der Bleiche: gegabelte Stangen im Abstand von drei Metern, schwere Leintücher
def('cloth_line', 3, (k, v) => {
  const W = timber(k), H = 2.2, sag = 0.16, y = (x: number) => H - Math.cos((Math.max(-1.5, Math.min(1.5, x)) / 3) * Math.PI) * sag;
  for (const s of [-1, 1]) { k.add(tube([[s * 1.56, -0.12, 0.02 * s], [s * 1.51, 1.1, 0], [s * 1.5, H - 0.1, 0]], [0.075, 0.06, 0.05], 6, 0.14, s + v), W); for (const q of [-1, 1]) k.add(tube([[s * 1.5, H - 0.16, 0], [s * 1.5 + q * 0.05, H + 0.08, q * 0.09], [s * 1.5 + q * 0.06, H + 0.2, q * 0.12]], [0.04, 0.034, 0.022], 5), W); k.add(rope([s * 1.5, H, 0], [s * 2.1, 0.02, s * 0.12], 0.06, 0.02), { c: '#a08c62', lo: '#5a4a34' }); k.add(box(0.07, 0.24, 0.07, 0.01).move(s * 2.1, -0.08, s * 0.12), W); k.add(rock(0.17, 0.12, 0.15, s + 4, 1).move(s * 1.44, 0, 0.16), k.rock()); }
  k.add(rope([-1.5, H, 0], [1.5, H, 0], sag, 0.024), { c: '#b8a478', lo: '#6a5a3e', move: taut([-1.5, H, 0], [1.5, H, 0], 0.03) });
  if (v === 0) { sheet(k, -0.72, 1.32, 1.72, y, 1); sheet(k, 0.72, 1.28, 1.66, y, 4); }
  if (v === 1) { sheet(k, -0.5, 1.72, 1.74, y, 2, { lift: 0.12 }); sheet(k, 0.72, 0.52, 0.72, y, 5, { c: '#c4cbdc', lo: '#7f88a4' }); sheet(k, 1.18, 0.36, 0.58, y, 7); }
  if (v === 2) { sheet(k, 0.42, 1.86, 1.7, y, 3, { lift: 0.34 }); sheet(k, -1.02, 0.6, 0.86, y, 8, { c: '#e0cf9c', lo: '#94845e' }); }
  for (const x of [[-1.3, -0.12, 0.14, 1.3], [-1.28, 0.3, 0.52, 0.94], [-1.26, -0.76, -0.44, 1.26]][v]!) k.add(box(0.035, 0.13, 0.07, 0).move(x, y(x) - 0.05, 0.02), k.wood({ c: '#c29a62' }));
  if (v !== 1) { const X = v ? -0.75 : 0.15; basket(k, X, 0.62, 0.3, 0.26); k.add(ico(0.25, 1).scale(1, 0.42, 1).rough(0.05, 5, v).move(X, 0.26, 0.62), linen()); }
  finish(k, 1.5);
}, true);

// ---- Weizen: hüfthohes Büschel mit schweren Ähren, 1,6 m breit
def('wheat', 4, (k, v) => {
  const S = straw({ sway: 0.11, noAo: true, vary: 0.12, edge: 0.1 }), /* Ähren ohne Tuschekontur (SURF.air): Bei dieser Größe deckte die Linie sie zu */ E = straw({ c: '#f0cc7c', lo: '#a8823e', sway: 0.11, noAo: true, vary: 0.2, edge: 0.5, surf: SURF.air }), n = 25, st = new Part(), ear = new Part(), leaf = new Part();
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + v, d = Math.sqrt((i + 0.4) / n) * 0.76, x = Math.sin(a) * d, z = Math.cos(a) * d, h = k.rnd(0.72, 1.02) * (1 - d * 0.12), lean = v === 3 ? 0.34 : 0.13, dx = Math.sin(a) * 0.06 + lean + k.rnd(-0.06, 0.06), dz = Math.cos(a) * 0.06 + k.rnd(-0.07, 0.07), w = 0.045, r = k.rnd(0, 3.14), ux = Math.sin(r) * w, uz = Math.cos(r) * w, X = x + dx, Z = z + dz;
    st.quad(st.vert(x - ux, -0.05, z - uz), st.vert(x + ux, -0.05, z + uz), st.vert(X + ux * 0.6, h, Z + uz * 0.6), st.vert(X - ux * 0.6, h, Z - uz * 0.6));
    // Ähre: schlanker Doppelkegel, nickt in Windrichtung
    const g = lathe([[0.001, 0], [0.07, 0.1], [0.052, 0.22], [0.001, 0.36]], 4, 0, false).rotZ(-0.38 - lean - k.rnd(0, 0.35)).rotY(k.rnd(-0.5, 0.5)).move(X, h - 0.03, Z); ear.add(g);
    if (i % 3 === 0) { const q = h * 0.45, l = 0.2, b = leaf.v.length / 3; leaf.vert(x + dx * 0.4, q, z + dz * 0.4); leaf.vert(x + dx * 0.4 + Math.sin(r) * l * 0.6, q + 0.14, z + Math.cos(r) * l * 0.6); leaf.vert(x + dx * 0.4 + Math.sin(r + 0.24) * l * 1.3, q + 0.02, z + Math.cos(r + 0.24) * l * 1.3); leaf.tri(b, b + 1, b + 2); }
  }
  // dichter Halmkern: zusammen lesen sich die Büschel als Feld
  for (const [q, h, m] of [[0.62, 0.62, 15], [0.36, 0.78, 11]] as const) k.add(fringe(q, -0.05, q * 1.25, h, m, v + m).map((x, y, z) => [x + (v === 3 ? 0.3 : 0.1) * Math.max(0, y), y, z]), straw({ c: '#cfa95c', lo: '#8c6c3c', sway: 0.11, noAo: true, vary: 0.24 }));
  k.add(st.autoUV(), S); k.add(leaf.autoUV(), { ...S, c: '#c8b070' }); k.add(ear, E);
  if (v === 2) for (const [x, z] of [[0.3, 0.42], [-0.34, 0.3]] as const) { k.add(tube([[x, 0, z], [x + 0.03, 0.74, z]], [0.014], 3), k.leaf({ sway: 0.11 })); const q = lathe([[0.001, 0.02], [0.1, 0.05]], 7, 0.2, false).rotX(0.3).move(x + 0.03, 0.72, z); k.add(q, { c: '#8fa2d6', lo: '#5d6ea8', vivid: true, noAo: true, sway: 0.11 }); } // Kornblumen
  soften(k, 0.16);
});

// ---- Heuhaufen: 0 Heudieme um eine Stange, 1 Garben gegeneinander gestellt, 2 angestochen mit Heugabel
def('haystack', 3, (k, v) => {
  const S = straw({ c: '#d4b36c', edge: 0.3 }), T = straw({ c: '#ecd08c', lo: '#a8854a', noAo: true, vary: 0.2 });
  if (v === 1) {
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, f = (p: Part) => p.rotX(-0.3).rotY(a).move(...pol(a, 0.66, 0)); k.add(f(lathe([[0.27, 0], [0.24, 0.3], [0.15, 0.72], [0.2, 0.98], [0.26, 1.16]], 7, 0.14, true).rough(0.03, 5, i)), S); k.add(f(lathe([[0.17, 0.67], [0.185, 0.72], [0.17, 0.77]], 8, 0, false)), k.wood({ c: '#96764a' })); k.add(f(fringe(0.21, 1.02, 0.36, 1.36, 8, i)), T); k.add(f(fringe(0.27, 0.08, 0.36, -0.04, 7, i + 9)), T); }
    k.add(lathe([[0.4, 1.05], [0.16, 1.5], [0.02, 1.74]], 9, 0.2, false).rough(0.05, 4, 2), S); k.add(fringe(0.34, 1.16, 0.6, 0.96, 13, 3), T); finish(k, 1.4); return;
  }
  const bite = (x: number, y: number, z: number): V3 => { if (v !== 2) return [x, y, z]; const q = Math.max(0, z * 0.8 + x * 0.6 - 0.36); return [x - q * 0.5, y, z - q * 0.68]; }, P: [number, number][] = [[1.02, -0.05], [1.12, 0.22], [1.08, 0.68], [0.84, 1.18], [0.5, 1.62], [0.16, 1.98], [0.02, 2.08]];
  k.add(lathe(P, 15, 0.05).rough(0.06, 3, v + 2).map(bite), S);
  // überlappende Halmkränze: Die Zacken geben den gestochenen Umriss
  for (const [r0, y0, r1, y1, n] of [[1.08, 0.42, 1.24, -0.02, 26], [1.02, 0.86, 1.26, 0.42, 24], [0.76, 1.28, 1.02, 0.86, 20], [0.42, 1.7, 0.68, 1.3, 15], [0.1, 2.08, 0.36, 1.74, 10]] as const) k.add(fringe(r0, y0, r1, y1, n, n + v).map(bite), T);
  if (v === 0) { k.add(tube([[0, 1.8, 0], [0.03, 2.5, 0.02]], [0.05, 0.035], 5), timber(k)); k.add(tube([[-0.16, 2.12, 0.1], [0.12, 2.06, 0.16], [0.2, 2.1, -0.1], [-0.1, 2.14, -0.16], [-0.16, 2.12, 0.1]], [0.05], 5), straw({ c: '#b8924e' })); }
  else { const W = timber(k), M = wrought(k); k.add(tube([[1.02, 0.05, 0.92], [0.86, 0.75, 0.74], [0.68, 1.5, 0.54]], [0.028, 0.026, 0.026], 5), W); for (const q of [-1, 0, 1]) k.add(tube([[0.64, 1.55, 0.5], [0.6 + q * 0.12, 1.66, 0.46 - q * 0.12], [0.55 + q * 0.12, 1.9, 0.38 - q * 0.12]], [0.022, 0.02, 0.006], 4), M); for (let i = 0; i < 7; i++) { const a = 0.5 + i * 0.34; k.add(fringe(0.02, 0.1, 0.3, 0, 6, i + 40).move(Math.sin(a) * k.rnd(0.9, 1.3), 0, Math.cos(a) * k.rnd(0.9, 1.3)), T); } }
  finish(k, 1.4);
}, true);

// ---- Apfelbaum: kurzer, gedrehter Stamm, breite niedrige Krone, darin goldene Äpfel. 2 = alter Baum mit Stütze und Leiter
def('apple_tree', 3, (k, v) => {
  const s = v % 2 ? -1 : 1, h = [1.75, 1.6, 1.85][v]!, B = barkPaint(k), top: V3 = [s * 0.22, h, 0.05];
  k.add(tube([[0, -0.12, 0], [s * 0.1, 0.5, 0.05], [-s * 0.03, 1.05, -0.03], top], [0.4, 0.32, 0.27, 0.26], 9, 0.22, v + 3), B); rootFlare(k, 0.36, 5, 0.85, 0.42);
  const L = [[[0.5, 1.15, 0.62], [2.5, 1.2, 0.8], [4.4, 1.12, 0.52], [5.6, 0.75, 1.15]], [[0.1, 1.2, 0.7], [2.1, 1.05, 0.95], [3.7, 1.22, 0.55], [5.1, 1.0, 1.05]], [[0.9, 1.3, 0.5], [2.9, 1.1, 0.92], [4.2, 1.35, 0.42], [5.9, 0.95, 1.05]]][v]!, C: [number, number, number, number, number][] = [];
  L.forEach(([a, d, y], i) => { const e: V3 = [top[0] + Math.sin(a!) * d!, h + y!, top[2] + Math.cos(a!) * d!]; k.add(tube([[top[0] * 0.8, h - 0.25, top[2]], [top[0] + Math.sin(a! + 0.3) * d! * 0.5, h + y! * 0.35, top[2] + Math.cos(a! + 0.3) * d! * 0.5], [e[0], e[1] - 0.1, e[2]]], [0.19, 0.13, 0.06], 6, 0.2, i + v), B); C.push([e[0], e[1] + 0.12, e[2], [1.02, 0.95, 0.98, 0.86][i]!, 0.56]); });
  C.push([top[0] + s * 0.05, h + 1.42, top[2], 1.0, 0.6]);
  C.forEach(([x, y, z, r, ry], i) => crown(k, x, y, z, r * 1.08, ry, i === 4 ? (v === 2 ? 16 : 24) : v === 2 && i > 1 ? 16 : 20, 0.27, mix(k.t.leafA, k.t.leafB, [0.35, 0.6, 0.45, 0.75, 0.9][i]!), 0.016, { core: i !== 3 }));
  // Äpfel hängen am Rand der Laubwolken, von schräg oben sichtbar
  C.forEach(([x, y, z, r, ry], i) => { for (let j = 0; j < 6; j++) { const a = j * 1.047 + i * 0.7, u = 0.05 + ((j * 0.618 + i * 0.3) % 1) * 0.72, q = Math.sqrt(1 - u * u) * 1.12; apple(k, x + Math.sin(a) * r * q, y + u * ry * 1.12, z + Math.cos(a) * r * q, 0.105, i + j); } });
  for (let i = 0; i < 5; i++) { const a = i * 1.9 + v, d = k.rnd(0.7, 1.7); apple(k, Math.sin(a) * d, 0.05, Math.cos(a) * d, 0.075, i); }
  if (v === 2) { const W = timber(k); k.add(tube([[2.0, -0.05, -0.75], [1.35, h - 0.05, -0.42]], [0.06, 0.05], 5), W); for (const q of [-1, 1]) k.add(tube([[-0.42 + q * 0.2, 0, 1.65], [-0.3 + q * 0.13, h + 0.75, 0.42]], [0.04, 0.034], 5), W); for (let i = 1; i < 6; i++) { const t = i / 6.4; k.add(beam([-0.62 + t * 0.19, t * (h + 0.75), 1.65 - t * 1.23], [-0.22 - t * 0.02, t * (h + 0.75), 1.65 - t * 1.23], 0.045, 0.045, i), W); } const y = basket(k, 0.62, 1.42, 0.27, 0.27); for (let i = 0; i < 6; i++) apple(k, 0.62 + Math.sin(i * 1.1) * 0.15 * (i ? 1 : 0), y - 0.02 + (i ? 0 : 0.07), 1.42 + Math.cos(i * 1.1) * 0.15 * (i ? 1 : 0), 0.085, i); }
  soften(k, 0.06);
}, true);

// ---- Blumenbeet, 2 × 1 m, mit Rundhölzern oder Feldsteinen eingefasst
/** Blüte als kleine, nach oben offene Schale */
const bloom = (r: number, n = 6): Part => { const p = new Part(), c = p.vert(0, 0, 0); for (let i = 0; i < n * 2; i++) p.vert(...pol((i / (n * 2)) * TAU, i % 2 ? r * 0.62 : r, r * 0.42)); for (let i = 0; i < n * 2; i++) p.tri(c, 1 + i, 1 + ((i + 1) % (n * 2))); return p.autoUV(); };
def('flower_bed', 3, (k, v) => {
  k.add(loft([[-0.16, 0.05], [0.02, 0.17], [0.16, 0.2]].map(([, y], i) => { const w = [0.98, 0.9, 0.5][i]!, d = [0.48, 0.4, 0.14][i]!; return Array.from({ length: 12 }, (_, j) => { const a = (j / 12) * TAU, c = Math.cos(a), s = Math.sin(a), m = (Math.abs(c) ** 4 + Math.abs(s) ** 4) ** -0.25; return [s * m * w, y!, c * m * d] as V3; }); }), true, true), { c: '#8a6a50', lo: '#4e3c38', vary: 0.25, edge: 0.2 });
  if (v === 1) for (let i = 0; i < 18; i++) { const t = (i / 18) * 6, q = t < 2 ? [-1 + t, 0.5] : t < 3 ? [1, 0.5 - (t - 2)] : t < 5 ? [1 - (t - 3), -0.5] : [-1, -0.5 + (t - 5)]; k.add(rock(0.16, 0.13, 0.13, i + 3, 1, 5).rotY(i).move(q[0]!, 0.02, q[1]!), k.rock({ topAmt: 0.3 })); }
  else { const W = timber(k); for (const s of [-1, 1]) { k.add(tube([[-1.04, 0.09, s * 0.5], [0, 0.1, s * 0.51], [1.04, 0.09, s * 0.5]], [0.075, 0.07, 0.075], 6, 0.12, s), W); k.add(tube([[s * 1.0, 0.09, -0.5], [s * 1.0, 0.09, 0.5]], [0.066], 6, 0.12, s + 5), W); for (const z of [-1, 1]) k.add(lathe([[0.06, -0.05], [0.055, 0.22], [0.03, 0.25]], 6).move(s * 1.03, 0, z * 0.53), W); } }
  const tall = k.leaf({ c: k.t.leafA, lo: k.t.leafLo, sway: 0.05 }), green = new Part(), heads: Part[] = [new Part(), new Part(), new Part(), new Part()], C: Paint[] = [{ c: '#a9a0dc', lo: '#6d62a4' }, { c: '#f4ecd8', lo: '#b9ae9c' }, { c: '#e8b63e', lo: '#a07422' }, { c: '#9fb4e2', lo: '#6478ae' }].map((c) => ({ ...c, vivid: true, noAo: true, vary: 0.14, edge: 0.3, sway: 0.05, surf: SURF.air }));
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 0.205 + k.rnd(-0.05, 0.05), z = (r - 1) * 0.27 + k.rnd(-0.05, 0.05), kind = v === 0 ? [0, 2, 1][r]! : v === 1 ? (i < 3 ? 1 : i < 6 ? 0 : 2) : [3, 1, 2][(i + r) % 3]!, h = (kind === 0 ? 0.5 : kind === 3 ? 0.42 : 0.34) * k.rnd(0.85, 1.15) + (1 - r) * 0.05 + 0.12, w = 0.06, a = k.rnd(0, 3);
    for (const q of [a, a + 2.1, a + 4.2]) { const c = green.v.length / 3; green.vert(x - Math.cos(q) * w * 0.5, 0.1, z + Math.sin(q) * w * 0.5); green.vert(x + Math.cos(q) * w * 0.5, 0.1, z - Math.sin(q) * w * 0.5); green.vert(x + Math.sin(q) * 0.13, h * 0.72, z + Math.cos(q) * 0.13); green.tri(c, c + 1, c + 2); }
    if (kind === 0) heads[0]!.add(lathe([[0.04, 0], [0.078, 0.06], [0.062, 0.19], [0.012, 0.32]], 5, 0.2, false).move(x, h - 0.1, z)); else heads[kind]!.add(bloom(kind === 2 ? 0.125 : 0.115).rotX(k.rnd(-0.2, 0.35)).move(x, h, z));
  }
  k.add(green.autoUV(), tall); heads.forEach((p, i) => { if (p.f.length) k.add(p, C[i]!); });
});

// ---- Bauernhaus, 6 × 5 m: Fachwerk über Feldsteinsockel, Schindeldach, alle Läden geschlossen. Tür +z
/** geschlossener Fensterladen aus zwei Flügeln mit Beschlägen; x/y = Mitte unten, Vorderseite +z */
function shutters(k: Kit, w: number, h: number, xf: (p: Part) => Part, c: string) {
  const L = k.wood({ c, lo: mix(c, '#241c30', 0.6), vary: 0.12, edge: 0.6 }), D = k.wood({ c: mix(c, '#ffffff', 0.2), lo: c }), F = timber(k, { c: '#7a5e46' }), slit: Paint = { c: '#e8b95c', glow: 0.56, vary: 0, edge: 0, noAo: true };
  k.add(xf(box(0.03, h * 0.94, 0.02, 0).move(0, 0.03, 0.05)), slit); // ein Strich Licht zwischen den Flügeln: Drinnen brennt eine Kerze
  for (const s of [-1, 1]) { k.add(xf(box(w / 2 - 0.035, h, 0.06, 0).move(s * (w / 4 + 0.012), 0, 0.05)), L); for (const y of [0.16, h - 0.24]) k.add(xf(box(w / 2 - 0.07, 0.09, 0.035, 0).move(s * w / 4, y, 0.09)), D); k.add(xf(box(0.09, 0.13, 0.03, 0).rotZ(0.785).move(s * w / 4, h * 0.5, 0.075)), { c: '#3a3048', lo: '#241c30', noAo: true }); k.add(xf(box(0.1, h + 0.2, 0.14, 0).move(s * (w / 2 + 0.05), -0.1, 0.04)), F); }
  for (const y of [-0.12, h]) k.add(xf(box(w + 0.32, 0.12, 0.17, 0).move(0, y, 0.04)), F);
}
def('farmhouse', 2, (k, v) => {
  const w = 5.6, d = 4.4, h = 2.35, rise = 2.35, plaster: Paint = { c: '#d9c8ac', lo: '#94828c', surf: SURF.stone, vary: 0.08, edge: 0.2 }, T = timber(k, { c: '#7c604a', lo: '#3c2f32', edge: 0.5 }), S = k.stone({ topAmt: 0.25 }), HW = w / 2, HD = d / 2, col = v ? '#7f8d72' : '#7c89a4';
  k.add(box(w + 0.18, 0.5, d + 0.18, 0.06, 4).rough(0.035, 1.6, v).move(0, -0.08, 0), S); k.add(box(w, h - 0.3, d, 0.02).move(0, 0.38, 0), plaster);
  // Giebel und Fachwerk
  for (const s of [-1, 1]) k.add(plate([[-HD, 0], [HD, 0], [0, rise * 0.98]], 0.16, 0.02).rotY(1.571).move(s * (HW - 0.08), h, 0), plaster);
  const bar = (a: V3, b: V3, t = 0.19) => k.add(beam(a, b, t, 0.12, a[0] + b[1]), T);
  for (const s of [-1, 1]) { for (const x of [-HW, -1.35, 1.35, HW]) k.add(box(0.2, h - 0.36, 0.1, 0).move(x, 0.42, s * (HD + 0.02)), T); for (const y of [0.42, h - 0.12]) k.add(box(w + 0.2, 0.17, 0.11, 0).move(0, y, s * (HD + 0.02)), T); for (const q of [-1, 1]) bar([q * (HW - 0.1), 0.55, s * (HD + 0.03)], [q * 1.45, h - 0.2, s * (HD + 0.03)], 0.13);
    for (const z of [-HD, 0, HD]) if (z || s < 0 || v) k.add(box(0.1, h - 0.36, 0.2, 0).move(s * (HW + 0.02), 0.42, z), T); for (const y of [0.42, h - 0.05]) k.add(box(0.12, 0.18, d + 0.2, 0).move(s * (HW + 0.03), y, 0), T); k.add(box(0.12, 0.15, d * 0.52, 0).move(s * (HW + 0.03), h + rise * 0.44, 0), T); k.add(box(0.1, rise * 0.92, 0.17, 0).move(s * (HW + 0.03), h, 0), T); }
  // Dach: versetzte Schindelreihen mit gezackter Unterkante, leicht durchhängender First
  const a = Math.atan2(rise, HD + 0.02), over = 0.42, len = Math.hypot(HD, rise) + over, W = w / 2 + 0.38, R = k.wood({ c: v ? '#c0a484' : '#b8968a', lo: '#80666c', vary: 0.26, edge: 0.7, surf: SURF.wood }), rows = 6, sagAt = (x: number) => -0.11 * Math.cos((x / W) * 1.571);
  for (const s of [-1, 1]) for (let r = 0; r < rows; r++) { const p = new Part(), n = 10, t0 = (r / rows) * len, t1 = ((r + 1.28) / rows) * len; for (let i = 0; i < n; i++) { const x0 = -W + ((i + (r % 2) * 0.5) / n) * W * 2, x1 = x0 + (W * 2) / n, l = Math.max(-W, x0) + 0.012, q = Math.min(W, x1) - 0.012; if (q - l < 0.08) continue; const e = t1 + k.rnd(-0.07, 0.05), up = 0.1 + k.rnd(0, 0.035), P = (x: number, t: number, o: number) => p.vert(x, h + rise + 0.05 - Math.sin(a) * t + Math.cos(a) * o + sagAt(x), s * (Math.cos(a) * t + Math.sin(a) * o)), A = P(l, t0, 0.02), B = P(q, t0, 0.02), C = P(q, e, up), D = P(l, e, up), E = P(q, e, up - 0.075), F = P(l, e, up - 0.075); if (s > 0) { p.quad(A, D, C, B); p.quad(D, F, E, C); } else { p.quad(A, B, C, D); p.quad(D, C, E, F); } } k.add(p.autoUV(), { ...R, y0: h - 0.6, y1: h + rise }); }
  k.add(tube([-1, -0.5, 0, 0.5, 1].map((t) => [t * (W + 0.05), h + rise + 0.09 + sagAt(t * W), 0] as V3), [0.13], 6, 0.12, v), R); for (const s of [-1, 1]) for (const q of [-1, 1]) k.add(beam([s * (W + 0.02), h + rise + 0.02, 0], [s * (W + 0.02), h + rise - Math.sin(a) * len, q * Math.cos(a) * len], 0.09, 0.2, s + q), T);
  // Schornstein, Tür mit Stufe, Läden
  k.block(0.72, 1.9, 0.72, v ? -1.4 : 1.5, h + 0.95, -0.55, S, { bevel: 0.06, rough: 0.03, segs: 2 }); k.block(0.88, 0.16, 0.88, v ? -1.4 : 1.5, h + 2.82, -0.55, S, { bevel: 0.05 });
  const X = v ? 0.6 : -0.35, Z = HD + 0.03; k.add(box(1.0, 1.72, 0.08, 0).move(X, 0.3, Z), k.wood({ c: mix(col, '#6a5648', 0.35), lo: '#3a3038' })); for (let i = 0; i < 4; i++) k.add(box(0.225, 1.68, 0.04, 0).move(X - 0.36 + i * 0.24, 0.32, Z + 0.05), k.wood({ c: mix(col, '#ffffff', i % 2 ? 0.06 : 0.16), lo: mix(col, '#241c30', 0.5) })); for (const s of [-1, 1]) k.add(box(0.15, 1.9, 0.18, 0).move(X + s * 0.56, 0.24, Z), T); k.add(box(1.36, 0.17, 0.22, 0).move(X, 2.03, Z), T); for (const y of [0.62, 1.55]) k.add(box(0.62, 0.06, 0.03, 0).move(X - 0.16, y, Z + 0.09), wrought(k)); k.add(ico(0.045, 0).move(X + 0.32, 1.1, Z + 0.11), gilt(k)); k.block(1.3, 0.2, 0.52, X, -0.04, HD + 0.36, S, { bevel: 0.05, rough: 0.02 });
  const win = (x: number, side: number, y = 0.98, ww = 0.86, hh = 0.86) => shutters(k, ww, hh, (p) => p.move(x, y, Math.abs(side) > 1.4 && Math.abs(side) < 1.7 ? HW + 0.02 : HD + 0.02).rotY(side), col);
  win(-2.05, 0); win(2.05, 0); win(-1.1, 1.571); win(1.1, 1.571); win(0, -1.571); win(0, 1.571, h + 0.3, 0.7, 0.66);
  if (v) { k.add(tube([[2.75, 0, 2.5], [2.68, 1.2, 2.38], [2.3, 2.1, 2.42], [1.2, 2.3, 2.44]], [0.06, 0.05, 0.04, 0.015], 4, 0.2, 3), k.bark()); creeper(k, 2.4, 1.3, 50, (p) => p.move(1.55, 2.42, HD + 0.06)); creeper(k, 0.8, 1.9, 34, (p) => p.move(2.5, 2.2, HD + 0.08)); } // Wilder Wein
  else { k.add(box(1.25, 0.09, 0.4, 0.02).move(1.35, 0.42, HD + 0.36), k.wood()); for (const s of [-1, 1]) k.add(box(0.1, 0.42, 0.34, 0.02).move(1.35 + s * 0.5, 0, HD + 0.36), k.wood()); } // Bank
  finish(k, 1.5);
}, true);

// ---- Gartentor: zwei Pfeiler, geschmiedeter Bogen mit goldener Sonne, Flügel stehen offen. Durchgang 2,2 m
/** geschmiedete Sonne in der x/y-Ebene: Scheibe mit Gesichtslinien und abwechselnd geraden und gewellten Strahlen */
export function ironSun(k: Kit, x: number, y: number, r: number, z = 0) {
  const G = gilt(k), p = new Part(); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, l = r * (i % 2 ? 1.55 : 1.95), w = r * 0.16; p.add(plate([[-w, r * 0.96], [w, r * 0.96], [i % 2 ? 0 : w * 0.7, l]], 0.045, 0).rotZ(-a)); } k.add(p.move(x, y, z), G);
  k.add(lathe([[r, -0.05], [r * 1.02, 0], [r * 0.86, 0.05], [r * 0.5, 0.085], [0.001, 0.1]], 16, 0, false).rotX(1.571).move(x, y, z), G); k.add(lathe([[r, -0.05], [r * 1.02, 0], [r * 0.86, 0.05], [0.001, 0.09]], 16, 0, false).rotX(-1.571).move(x, y, z), G);
  const ring: V3[] = []; for (let i = 0; i <= 16; i++) ring.push([x + Math.sin((i / 16) * TAU) * r * 0.78, y + Math.cos((i / 16) * TAU) * r * 0.78, z + 0.075]); k.add(tube(ring, [r * 0.05], 4), wrought(k, { c: '#7a5a34', lo: '#4a3420' }));
}
const curl = (x: number, y: number, r: number, s: number, turn: number, z = 0): V3[] => Array.from({ length: 9 }, (_, i) => { const t = i / 8, a = turn + s * t * 4.6, q = r * (1 - t * 0.78); return [x + Math.cos(a) * q, y + Math.sin(a) * q, z] as V3; });
def('sun_gate', 2, (k, v) => {
  const S = k.stone({ topAmt: 0.35 }), M = wrought(k), X = 1.42;
  for (const s of [-1, 1]) { k.block(0.84, 0.3, 0.84, s * X, -0.06, 0, S, { bevel: 0.06, rough: 0.02 }); for (let i = 0; i < 4; i++) k.block(0.66 + (i % 2) * 0.05, 0.5, 0.66 + (i % 2) * 0.05, s * X, 0.22 + i * 0.49, 0, S, { bevel: 0.045, rough: 0.02, ry: k.rnd(-0.03, 0.03) }); k.block(0.9, 0.16, 0.9, s * X, 2.17, 0, S, { bevel: 0.06 }); k.add(lathe([[0.16, 0], [0.2, 0.05], [0.12, 0.12], [0.24, 0.28], [0.26, 0.42], [0.17, 0.56], [0.001, 0.62]], 10).move(s * X, 2.32, 0), S); }
  // Bogen aus zwei Stäben, dazwischen Ranken; im Scheitel die Sonne
  const A = (r: number, z = 0): V3[] => Array.from({ length: 11 }, (_, i) => { const a = Math.PI - (i / 10) * Math.PI; return [Math.cos(a) * r, 2.3 + Math.sin(a) * r * 0.86, z] as V3; }); k.add(tube(A(1.3), [0.045], 5), M); k.add(tube(A(1.02), [0.034], 5), M);
  for (const s of [-1, 1]) { for (const t of [0.35, 0.8]) { const a = t; k.add(tube(curl(s * Math.cos(a) * 1.16, 2.3 + Math.sin(a) * 1.0, 0.13, s, a * s), [0.024], 4), M); } k.add(tube(curl(s * 0.62, 2.62, 0.2, -s, s > 0 ? 0 : Math.PI), [0.026], 4), M); }
  ironSun(k, 0, 3.12, 0.36);
  // Flügel mit Strahlen vom unteren inneren Eck aus; bei Variante 1 hängt einer schief
  for (const s of [-1, 1]) { const ry = v && s > 0 ? -1.15 : -s * 1.42, tip = v && s > 0 ? 0.1 : 0, G = (p: Part) => p.rotZ(-s * tip).rotY(s > 0 ? -ry : -ry).move(s * 1.07, 0.08, 0), q = -s, bar = (a: V3, b: V3, r = 0.028) => k.add(G(tube([a, b], [r], 4)), M); bar([q * 0.03, 0, 0], [q * 0.03, 1.85, 0], 0.04); bar([q * 1.0, 0, 0], [q * 1.0, 1.32, 0], 0.036); bar([q * 0.03, 0.1, 0], [q * 1.0, 0.1, 0], 0.034); k.add(G(tube([[q * 0.03, 1.8, 0], [q * 0.4, 1.72, 0], [q * 0.72, 1.46, 0], [q * 1.0, 1.3, 0]], [0.034], 4)), M);
    for (let i = 0; i < 6; i++) { const a = 0.12 + i * 0.262, c = Math.cos(a), n = Math.sin(a), l = Math.min(0.93 / Math.max(0.01, c), (1.62 - c * 0.38) / Math.max(0.01, n)); bar([q * (1.0 - c * 0.24), 0.12 + n * 0.24, 0], [q * (1.0 - c * l), 0.12 + n * l * 0.98, 0], 0.022); } k.add(G(tube(Array.from({ length: 5 }, (_, i) => { const a = (i / 4) * 1.571; return [q * (1 - Math.cos(a) * 0.24), 0.12 + Math.sin(a) * 0.24, 0] as V3; }), [0.03], 4)), gilt(k)); }
  if (v) { creeper(k, 0.8, 1.7, 100, (p) => p.move(-X, 2.3, 0.36)); creeper(k, 0.7, 1.2, 60, (p) => p.rotY(1.571).move(-X + 0.36, 2.25, 0)); }
  finish(k, 1.45);
}, true);

// ---- Gartenbank, 1,8 × 0,6 m: 0 Latten auf Gusseisen, 1 Stein, 2 Holz mit Kissen und liegengelassenem Hut. Blick +z
def('garden_bench', 3, (k, v) => {
  if (v === 1) { const S = carved(k), H = k.stone({ topAmt: 0.6 }); k.block(1.8, 0.14, 0.56, 0, 0.42, 0, S, { bevel: 0.05, rough: 0.012, segs: 3 }); for (const s of [-1, 1]) { k.add(lathe([[0.2, 0], [0.17, 0.07], [0.11, 0.18], [0.13, 0.3], [0.2, 0.42]], 8).scale(0.8, 1, 1.1).move(s * 0.62, 0, 0), S); k.block(0.44, 0.09, 0.54, s * 0.62, -0.03, 0, H, { bevel: 0.03 }); } k.add(plate([[-0.86, 0], [0.86, 0], [0.9, 0.34], [0.5, 0.42], [0.2, 0.58], [-0.2, 0.58], [-0.5, 0.42], [-0.9, 0.34]], 0.11, 0.03).rotX(-0.1).move(0, 0.54, -0.23), S); k.add(disc(0.17).rotX(-0.1).move(0, 0.83, -0.19), { c: '#c9a858', lo: '#7d6232', noAo: true }); finish(k, 1.6); return; }
  const slat = k.wood({ c: v ? '#a88a62' : '#9aa488', lo: '#5a4c42', edge: 0.6 }), M = v ? timber(k) : wrought(k);
  for (let i = 0; i < 4; i++) k.add(box(1.8, 0.05, 0.12, 0.012).rough(0.006, 3, i).move(0, 0.44, -0.17 + i * 0.145), slat); for (let i = 0; i < 3; i++) k.add(box(1.8, 0.115, 0.045, 0.012).rotX(-0.2).move(0, 0.58 + i * 0.155, -0.26 - i * 0.034), slat);
  for (const s of [-1, 1]) { const x = s * 0.76; if (v) { for (const z of [-0.24, 0.24]) k.add(beam([x, 0, z], [x, z > 0 ? 0.66 : 1.02, z > 0 ? 0.22 : -0.36], 0.085, 0.085, s + z), M); k.add(box(0.1, 0.055, 0.62, 0.015).move(x, 0.66, -0.02), M); k.add(box(0.075, 0.08, 0.5, 0).move(x, 0.36, 0), M); }
    else { k.add(tube([[x, 0.01, 0.34], [x, 0.09, 0.24], [x, 0.3, 0.22], [x, 0.42, 0.28], [x, 0.4, 0.0], [x, 0.44, -0.2], [x, 0.7, -0.28], [x, 1.04, -0.36], [x, 1.08, -0.44]], [0.036, 0.034, 0.03, 0.034, 0.034, 0.036, 0.032, 0.028, 0.02], 5), M); k.add(tube([[x, 0.01, -0.38], [x, 0.18, -0.24], [x, 0.4, -0.12]], [0.036, 0.03, 0.03], 5), M); k.add(tube([[x, 0.72, -0.27], [x, 0.74, 0.05], [x, 0.7, 0.27], [x, 0.58, 0.3], [x, 0.55, 0.22]], [0.028, 0.028, 0.03, 0.026, 0.014], 5), M); } }
  if (v) { k.add(box(0.5, 0.13, 0.44, 0.055).move(-0.52, 0.47, 0.02), k.cloth({ c: '#8f9cc0', lo: '#566088' })); const H = straw({ c: '#e2c684', lo: '#94763e', noAo: true }), at = (p: Part) => p.rotX(0.12).move(0.36, 0.49, 0.02); k.add(at(lathe([[0.27, 0.02], [0.26, 0.04], [0.14, 0.05], [0.13, 0.13], [0.09, 0.17], [0.001, 0.18]], 12, 0.03)), H); k.add(at(lathe([[0.146, 0.05], [0.14, 0.085]], 12, 0, false)), k.cloth({ c: '#7c89a4', lo: '#4c566e' })); }
  finish(k, 1.6);
});

// ---- Webstuhl, 1,8 × 1,2 m: Rahmen mit Kette, halbfertiges Leintuch, das über den Brustbaum auf den Boden fließt. Sitzseite +z
def('loom', 2, (k, v) => {
  const W = k.wood({ c: '#a3835e', lo: '#54403a', edge: 0.6 }), D = timber(k), X = 0.86;
  for (const s of [-1, 1]) { for (const [z, h] of [[-0.56, 1.62], [0.08, 1.95], [0.56, 0.95]] as const) k.add(box(0.12, h, 0.13, 0.02).move(s * X, 0, z), W); for (const [y, z, l] of [[0.24, 0, 1.2], [0.86, 0, 1.2], [1.52, -0.24, 0.7]] as const) k.add(box(0.09, 0.11, l, 0.015).move(s * X, y, z), W); k.add(beam([s * X, 0.95, 0.5], [s * X, 1.45, 0.12], 0.07, 0.07, s), W); }
  for (const [y, z, r] of [[0.9, -0.52, 0.12], [0.86, 0.56, 0.095], [0.38, 0.4, 0.13]] as const) k.add(lathe([[r * 0.5, -0.94], [r, -0.92], [r, 0.92], [r * 0.5, 0.94]], 8, 0.05).rotZ(1.571).move(0, y, z), y < 0.5 ? linen() : W);
  for (const [y, z] of [[1.95, 0.08], [1.6, -0.56]] as const) k.add(box(1.92, 0.13, 0.13, 0.02).move(0, y, z), W); for (const s of [-1, 1]) k.add(lathe([[0.02, 0], [0.09, 0.02], [0.09, 0.07], [0.02, 0.09]], 8).rotX(1.571).move(s * 0.4, 1.9, 0.14), D);
  // Kettfäden: breite Bänder, damit sie auch von weitem als gespanntes Garn wirken
  const warp = new Part(), n = 16; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.096, up = i % 2 ? 0.05 : -0.03, b = warp.v.length / 3; for (const [y, z] of [[1.0, -0.5], [0.97 + up, -0.02], [0.95, 0.2]] as const) { warp.vert(x - 0.016, y, z); warp.vert(x + 0.016, y, z); } warp.quad(b, b + 2, b + 3, b + 1).quad(b + 2, b + 4, b + 5, b + 3); } k.add(warp.autoUV(), linen({ c: '#e8dcb8', lo: '#a89878' }));
  for (const z of [-0.08, 0.04]) { for (const y of [0.76, 1.22]) k.add(box(1.6, 0.05, 0.035, 0).move(0, y, z), D); for (let i = 0; i < 9; i++) k.add(box(0.014, 0.44, 0.014, 0).move((i - 4) * 0.185, 0.79, z), linen()); for (const s of [-1, 1]) k.add(tube([[s * 0.4, 1.25, z], [s * 0.4, 1.86, 0.1]], [0.012], 3), { c: '#a08c62', lo: '#5a4a34' }); }
  k.add(box(1.7, 0.36, 0.07, 0.015).move(0, 0.82, 0.18), W); // Lade
  const drop = v ? 1.15 : 0.72; k.add(weave(10, 9, (u, t) => { const q = t * (0.36 + 0.55 + drop), x = (u - 0.5) * 1.5, f = Math.sin(u * 14) * 0.5 + Math.sin(u * 25) * 0.2; if (q < 0.36) return [x, 0.965, 0.22 + q]; if (q < 0.82) return [x * 0.99, 0.965 - (q - 0.36) * 1.9, 0.66 + f * 0.02 + (q - 0.36) * 0.12]; const g = q - 0.82; return [x * (0.99 + g * 0.1) + Math.sin(g * 5) * 0.03, 0.09 - Math.min(0.06, g * 0.2) + Math.abs(Math.sin(g * 9 + u * 2)) * 0.07, 0.72 + g * 0.72 + f * 0.05]; }), linen());
  k.add(weave(10, 1, (u, t) => [(u - 0.5) * 1.5, 0.972, 0.34 + t * 0.07]), linen({ c: '#8f9cba', lo: '#6d7898', vary: 0 })); k.add(lathe([[0.001, -0.17], [0.045, -0.07], [0.05, 0.05], [0.001, 0.17]], 6, 0, false).rotZ(1.571).move(0.3, 1.01, 0.32), k.wood({ c: '#c49a5c' })); // Schiffchen
  for (const x of [-0.18, 0.02, 0.22]) k.add(beam([x, 0.05, 0.62], [x, 0.16, -0.3], 0.1, 0.035, x), D);
  if (v) { basket(k, -1.12, 0.62, 0.22, 0.2); for (const [x, z, c] of [[-1.2, 0.58, '#ece2cb'], [-1.04, 0.62, '#9ba6c4'], [-1.12, 0.72, '#d8b466']] as const) k.add(ico(0.1, 1).move(x, 0.22, z), { c, lo: mix(c, '#4a4458', 0.4), vary: 0.1, vivid: true, noAo: true }); }
  finish(k, 1.6);
}, true);

// ---- Lange Tafel, 3,2 × 1,1 m, mit Frühstück: 0 ordentlich gedeckt, 1 hastig verlassen
def('long_table', 2, (k, v) => {
  const W = timber(k), P: Paint = { c: '#f2ecdc', lo: '#a8a4b4', vary: 0.03, edge: 0.5, noAo: true, smooth: true }, B: Paint = { c: '#cf9c56', lo: '#7c5228', vary: 0.14, edge: 0.4, vivid: true }, Y = 0.8;
  for (const s of [-1, 1]) { for (const z of [-1, 1]) k.add(beam([s * 1.24, 0, z * 0.46], [s * 1.14, 0.74, z * 0.2], 0.11, 0.09, s + z), W); k.add(box(0.12, 0.1, 0.94, 0.02).move(s * 1.2, 0.18, 0), W); } k.add(box(2.4, 0.09, 0.09, 0.01).move(0, 0.24, 0), W); k.add(box(3.1, 0.07, 1.02, 0.02).move(0, 0.72, 0), W);
  // Tischtuch: oben glatt, an den Kanten in Wellen herabhängend
  const c = weave(14, 7, (u, t) => { const x = (u - 0.5) * 3.44, z = (t - 0.5) * 1.72, ox = Math.max(0, Math.abs(x) - 1.58), oz = Math.max(0, Math.abs(z) - 0.54), o = Math.max(ox, oz), wv = Math.sin(x * 6 + z * 3) * 0.04 * Math.min(1, o * 6); return [Math.sign(x) * (Math.abs(x) - ox * 0.82) + (ox ? wv : 0), Y - o * 1.0, Math.sign(z) * (Math.abs(z) - oz * 0.86) + (oz ? wv : 0)]; }); k.add(c, linen()); k.add(weave(12, 1, (u, t) => [(u - 0.5) * 3.1, Y + 0.008, (t - 0.5) * 0.24]), linen({ c: '#a3aecb', lo: '#7681a2', vary: 0.02 }));
  const dish = (x: number, z: number, r = 0.15) => k.add(lathe([[r * 0.6, 0], [r, 0.03], [r * 0.6, 0.014], [0.001, 0.012]], 10, 0, false).move(x, Y, z), P), cup = (x: number, z: number, t = 0) => k.add(lathe([[0.035, 0], [0.06, 0.03], [0.068, 0.1], [0.056, 0.1], [0.04, 0.03]], 7, 0, true).rotZ(t).move(x, Y + (t ? 0.05 : 0), z), P);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const x = -1.16 + i * 0.78, off = v ? k.rnd(-0.07, 0.07) : 0; dish(x + off, s * 0.36 + off * 0.5); cup(x + 0.22, s * 0.31, v && (i * 2 + s) % 3 === 0 ? 1.45 : 0); if ((i + (s > 0 ? 1 : 0)) % 2) k.add(lathe([[0.001, -0.075], [0.04, -0.05], [0.05, 0], [0.04, 0.05], [0.001, 0.075]], 6, 0, false).rotZ(1.571).rotY(i).move(x + off, Y + 0.06, s * 0.36 + off * 0.5), B); else k.add(ico(0.042, 0).scale(1, 1.25, 1).move(x + off, Y + 0.06, s * 0.36 + off * 0.5), P); }
  // Mitte: Brotlaib auf dem Brett, Krug, Äpfel, Butter, Honig
  k.add(box(0.62, 0.035, 0.3, 0.012).move(-0.62, Y + 0.01, 0), k.wood({ c: '#a4794c' })); k.add(lathe([[0.001, -0.25], [0.1, -0.2], [0.135, -0.04], [0.13, 0.12], [0.08, 0.22], [0.001, 0.25]], 9).rotZ(1.571).scale(1, 0.85, 1).move(-0.66, Y + 0.13, 0), B); for (const x of [-0.78, -0.66, -0.54]) k.add(box(0.025, 0.02, 0.2, 0).rotY(0.4).move(x, Y + 0.235, 0), { ...B, c: '#f0d49a' });
  k.add(lathe([[0.09, 0], [0.13, 0.08], [0.13, 0.17], [0.07, 0.27], [0.09, 0.34], [0.07, 0.34]], 10, 0, false).move(0.02, Y, 0), { c: '#8c9cc4', lo: '#4f5c84', vary: 0.06, edge: 0.6, vivid: true }); k.add(tube([[0.12, Y + 0.28, 0], [0.22, Y + 0.24, 0], [0.2, Y + 0.12, 0], [0.12, Y + 0.09, 0]], [0.02], 5), { c: '#8c9cc4', lo: '#4f5c84', vivid: true });
  k.add(lathe([[0.1, 0], [0.2, 0.08], [0.22, 0.12], [0.18, 0.1], [0.001, 0.05]], 11, 0, false).move(0.56, Y, 0), k.wood({ c: '#b08a58' })); for (let i = 0; i < 5; i++) apple(k, 0.56 + (i ? Math.sin(i * 1.571) * 0.1 : 0), Y + (i ? 0.13 : 0.21), i ? Math.cos(i * 1.571) * 0.1 : 0, 0.075, i); k.add(lathe([[0.07, 0], [0.085, 0.04], [0.08, 0.12], [0.05, 0.15]], 8).move(1.02, Y, 0.02), { c: '#e6ac3a', lo: '#8f5f1c', vivid: true, gloss: 0.7, edge: 0.7 });
  if (v) { k.add(box(1.5, 0.06, 0.3, 0.015).rotX(1.35).move(-0.4, 0.17, 1.02), W); for (const s of [-1, 1]) k.add(box(0.08, 0.4, 0.26, 0.01).rotX(1.35).move(-0.4 + s * 0.6, 0.12, 0.92), W); k.add(ico(0.07, 1).scale(1, 0.5, 1).move(0.9, 0.03, 0.95), P); }
  finish(k, 1.6);
});

// ---- Wintergartenwand, 3-m-Segment: Sockel, Eisensprossen, Glas in drei Tönen, oben nach hinten geneigt. Außenseite +z
def('greenhouse_wall', 3, (k, v) => {
  const M = wrought(k, { c: '#8b8f94', lo: '#3c4050' }), S = k.stone({ topAmt: 0.2 }), H = 2.75, lean = (y: number) => (y > H ? -(y - H) * 1.05 : 0); for (let i = 0; i < 4; i++) k.block(0.75, 0.46, 0.42, -1.125 + i * 0.75, -0.06, 0, S, { bevel: 0.045, rough: 0.015 }); k.block(3.02, 0.12, 0.52, 0, 0.4, 0, S, { bevel: 0.04, segs: 3, rough: 0.01 });
  const G: Paint[] = [['#d6dfe4', '#8e9cb8', 0.16], ['#efe0bc', '#b0a08e', 0.24], ['#aebfcc', '#6f7f9e', 0.1]].map(([c, lo, glow]) => ({ c: c as string, lo: lo as string, glow: glow as number, gloss: 0.95, vary: 0.05, edge: 0.3, vivid: true, noAo: true, surf: SURF.plain })), rows = [0.52, 1.28, 2.04, H, 3.3], mark = new Part();
  for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) { const x0 = -1.5 + i * 0.75 + 0.03, x1 = x0 + 0.69, y0 = rows[r]!, y1 = rows[r + 1]!, gone = v === 1 && ((i === 1 && r === 1) || (i === 2 && r === 2) || (i === 1 && r === 3)); if (gone) { const p = new Part(); for (const [a, b, c] of [[[x0, y0], [x0 + 0.3, y0], [x0, y0 + 0.34]], [[x1, y1], [x1 - 0.2, y1], [x1, y1 - 0.42]]] as const) p.tri(p.vert(a[0], a[1], lean(a[1])), p.vert(b[0], b[1], lean(b[1])), p.vert(c[0], c[1], lean(c[1]))); k.add(p.autoUV(), G[0]!); continue; }
    const p = new Part(); p.quad(p.vert(x0, y0, lean(y0)), p.vert(x1, y0, lean(y0)), p.vert(x1, y1, lean(y1)), p.vert(x0, y1, lean(y1))); k.add(p.autoUV(), G[(i * 2 + r + v) % 3]!);
    // Spiegelstriche: schräg über die Scheibe, eine Handvoll genügt
    if ((i + r * 3 + v) % 3 !== 1) for (const q of [0.18, 0.3]) { const w = q < 0.2 ? 0.045 : 0.02, h = y1 - y0, P = (x: number, y: number) => mark.vert(x, y, lean(y) + 0.012); mark.quad(P(x0 + q, y0 + h * 0.18), P(x0 + q + w, y0 + h * 0.18), P(x0 + q + w + 0.22, y0 + h * 0.82), P(x0 + q + 0.22, y0 + h * 0.82)); } }
  k.add(mark.autoUV(), { c: '#fffaf0', lo: '#fffaf0', vary: 0, edge: 0, noAo: true, glow: 0.3 });
  for (let i = 0; i <= 4; i++) { const x = -1.5 + i * 0.75, t = i % 4 ? 0.05 : 0.11; k.add(box(t, H - 0.46, t * 1.3, 0.01).move(x, 0.5, 0), M); k.add(beam([x, H, 0], [x, 3.32, lean(3.32)], t * 0.9, t, i), M); }
  for (let r = 0; r < 5; r++) k.add(box(3.06, r === 3 ? 0.1 : 0.055, r === 3 ? 0.13 : 0.08, 0.01).move(0, rows[r]! - 0.03, lean(rows[r]!)), M);
  for (let i = 0; i < 4; i++) { const x = -1.125 + i * 0.75, p: V3[] = []; for (let j = 0; j <= 6; j++) { const a = (j / 6) * Math.PI; p.push([x - Math.cos(a) * 0.35, 2.04 + 0.36 + Math.sin(a) * 0.3, 0.03]); } k.add(tube(p, [0.02], 4), M); k.add(lathe([[0.001, 0.2], [0.055, 0.05], [0.04, 0]], 6, 0, false).move(x + 0.375, 3.3, lean(3.3)), i < 3 ? gilt(k) : M); }
  if (v === 2) { // Vorhang, der die Scheiben von innen verhängt; Albrecht will kein Licht im Haus
    for (const s of [-1, 1]) k.add(weave(8, 7, (u, t) => [s * (0.2 + u * 1.22 * (1 - t * 0.18 + t * t * 0.16)), 2.68 - t * 2.1, 0.1 + Math.sin(u * 22 + s) * 0.05 * (0.5 + t * 0.6)]), linen({ c: '#8d97b2', lo: '#565e7e' })); k.add(tube([[-1.52, 2.7, 0.12], [1.52, 2.7, 0.12]], [0.034], 5), gilt(k)); }
  else for (const [x, r] of v ? [[-0.95, 0.44], [0.55, 0.34], [1.1, 0.4]] as const : [[1.12, 0.36]] as const) crown(k, x, 0.62, 0.34, r, r * 0.7, 8, 0.2, mix(k.t.leafA, k.t.leafB, 0.6), 0.02, { core: false });
  finish(k, 1.5);
}, true);

// ---- Sonnenuhr: 0 Säule mit liegender Scheibe, 1 Ringkugel mit Pfeil
def('sundial', 2, (k, v) => {
  const S = carved(k), G = gilt(k), D: Paint = { c: '#4e4460', lo: '#4e4460', vary: 0, edge: 0, noAo: true };
  k.add(lathe([[0.62, -0.05], [0.62, 0.1], [0.56, 0.14]], 8).rotY(0.39), k.stone({ topAmt: 0.5 })); k.add(lathe([[0.46, 0.12], [0.46, 0.24], [0.4, 0.28]], 8).rotY(0.39), S);
  k.add(lathe([[0.26, 0.26], [0.3, 0.32], [0.2, 0.4], [0.16, 0.55], [0.22, 0.74], [0.2, 0.86], [0.13, 0.96], [0.24, 1.04], [0.34, 1.1]], 12, 0.05), S);
  if (!v) {
    k.add(lathe([[0.4, 1.08], [0.46, 1.12], [0.46, 1.2], [0.42, 1.22]], 20), S); k.add(lathe([[0.41, 1.222], [0.39, 1.236], [0.001, 1.236]], 20, 0, false), k.metal({ c: '#c7ae72', lo: '#7c6438', vivid: true }));
    const m = new Part(); for (let i = 0; i < 13; i++) { const a = -2.0 + (i / 12) * 4.0, w = i % 3 ? 0.012 : 0.022, l = i % 3 ? 0.08 : 0.13; m.add(box(w, 0.008, l, 0).move(0, 1.234, 0.36 - l / 2).rotY(a)); } k.add(m, D); k.add(lathe([[0.2, 1.236], [0.2, 1.244], [0.185, 1.244], [0.185, 1.236]], 16, 0, false), D);
    k.add(plate([[-0.3, 0], [0.12, 0], [0.12, 0.34], [0.08, 0.35], [-0.02, 0.16]], 0.035, 0.008).rotY(1.571).move(0, 1.236, 0), G); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; k.add(plate([[-0.04, 0], [0.04, 0], [0, 0.12]], 0.03, 0).rotX(1.571).move(0, 1.17, 0.45).rotY(a), G); }
  } else {
    const ring = (r: number, t: number): Part => { const p: V3[] = []; for (let i = 0; i <= 18; i++) p.push([Math.sin((i / 18) * TAU) * r, Math.cos((i / 18) * TAU) * r, 0]); return tube(p, [t], 5); }, Y = 1.62; k.add(lathe([[0.07, 1.1], [0.05, 1.18], [0.09, 1.22]], 8), G); k.add(ring(0.42, 0.036).move(0, Y, 0), G); k.add(ring(0.4, 0.03).rotY(1.571).move(0, Y, 0), G); k.add(ring(0.38, 0.045).scale(1, 1, 1).rotX(1.1).move(0, Y, 0), k.metal({ c: '#c7ae72', lo: '#7c6438', vivid: true })); k.add(tube([[-0.42, Y - 0.38, 0], [0.44, Y + 0.4, 0]], [0.02], 5), wrought(k)); k.add(lathe([[0.001, 0], [0.06, 0.02], [0.001, 0.16]], 5, 0, false).rotZ(-0.83).move(0.42, Y + 0.38, 0), G); k.add(ico(0.075, 0).move(0, Y, 0), G);
  }
  for (let i = 0; i < 4; i++) k.add(rock(0.12, 0.08, 0.1, i + v * 5, 1, 5).move(...pol(i * 1.7 + 0.5, 0.7, 0)), k.rock({ topAmt: 0.5 })); finish(k, 1.5);
});

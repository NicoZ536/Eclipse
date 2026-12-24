/** Stoffe und Formen der Wüste am Leuchtturm: Dünensand, Sandstein, Messing, Leinen, Türkis. Requisiten, Ränder und Turm bauen daraus. */
import { SURF, type Paint } from '../geo/Geo';
import { box, lathe, Part, tube, type V3 } from '../geo/Part';
import { noise3 } from '../core/noise';
import { glint } from '../core/move';
import { mound } from './frost';
import type { Kit } from './kit';
import { stroke } from './magicKit';
import { mix } from './stonework';

export const SAND = '#dab77a', SAND_LO = '#8a6250', TEAL = '#3b8580', BRASS = '#d9a23c', /** Aufhellung der Seitenflächen, siehe lift in ./frost */ LIFT = 1.6;
/** Dünensand: ruhig, punktiert, bringt seine Farbe mit */
export const sand = (o: Partial<Paint> = {}): Paint => ({ c: SAND, lo: SAND_LO, vary: 0.05, edge: 0.2, surf: SURF.leaf, smooth: true, noAo: true, gloss: 0, ...o });
/** was nach oben zeigt, ist angeweht */
export const sandy = (p: Paint, amt = 0.7): Paint => ({ ...p, top: SAND, topAmt: amt });
/** gesägter Sandstein der alten Bauten */
export const ashlar = (k: Kit, o: Partial<Paint> = {}): Paint => k.stone({ c: '#c4a676', lo: '#6a4a58', top: SAND, topAmt: 0.5, vary: 0.16, edge: 0.75, ...o });
/** Messing: warm, mit wanderndem Glanz */
export const brass = (k: Kit, o: Partial<Paint> = {}): Paint => k.metal({ c: BRASS, lo: '#6a4a26', edge: 0.95, vivid: true, gloss: 0.5, move: glint(0.4), ...o });
/** angelaufenes Messing: Türkis in den Mulden */
export const patina = (k: Kit, o: Partial<Paint> = {}): Paint => k.metal({ c: '#a8894e', lo: '#3f7a70', edge: 0.8, vivid: true, vary: 0.24, ...o });
export const linen = (k: Kit, o: Partial<Paint> = {}): Paint => k.cloth({ c: '#e6dcc2', lo: '#a4937a', vivid: false, smooth: true, noAo: true, ...o });
export const teal = (k: Kit, o: Partial<Paint> = {}): Paint => k.cloth({ c: TEAL, lo: '#1d5a5c', smooth: true, noAo: true, ...o });
/** glasierte Kacheln: kräftig, ohne eigenes Licht */
export const tileBlue: Paint = { c: '#3f9f98', lo: '#23666a', vivid: true, vary: 0.22, edge: 0.6, surf: SURF.plain };
export const cedar = (k: Kit, o: Partial<Paint> = {}): Paint => k.wood({ c: '#94714c', lo: '#4a3428', ...o });
/** eingelassene Zeichnung in dunklem Ton */
export const CUT: Paint = { c: '#6b5648', lo: '#6b5648', vary: 0, edge: 0, noAo: true };

export const heap = (k: Kit, x: number, z: number, rx: number, h: number, rz: number, seed: number, o: { sides?: number; lee?: number; bow?: number } = {}) => k.add(mound(rx, h, rz, seed, { sides: 12, lee: 0.14, ...o }).move(x, 0, z), sand());
/**
 * Sicheldüne: flache Luvseite nach hinten (-z), steile Leeseite nach vorn (+z), dazwischen ein scharfer Kamm. Die Enden laufen als Hörner nach vorn aus.
 * Rippeln liegen als feine Striche auf der Luvseite, Rieselspuren am Leehang.
 */
export function dune(k: Kit, W: number, H: number, D: number, seed: number, o: { bow?: number; lines?: number; x?: number; z?: number } = {}) {
  const nx = 13, X = o.x ?? 0, Z = o.z ?? 0, bow = o.bow ?? 0.9, crest = (t: number) => { const a = Math.abs(2 * t - 1), e = Math.max(0, 1 - a ** 2.2), q = noise3(t * 3.1, seed, 2, 41); return { x: (t - 0.5) * W, y: H * e * (0.82 + q * 0.34), z: bow * a * a + Math.sin(t * 5 + seed) * 0.16 * W * 0.12, e }; };
  const luv = (t: number, q: number): V3 => { const c = crest(t), d = D * (0.06 + 0.94 * Math.sqrt(c.e)) * (0.86 + noise3(t * 4, seed, 6, 43) * 0.28); return [c.x * (1 + (1 - q) * 0.03), c.y * Math.sin((q * Math.PI) / 2) ** 1.35 - (1 - q) * 0.12, c.z - d * (1 - q)]; }, lee = (t: number, q: number): V3 => { const c = crest(t), l = c.y * 1.15 + 0.12 * Math.sqrt(c.e); return [c.x + (noise3(t * 6, q * 3, seed, 42) - 0.5) * 0.12 * q, c.y * (1 - q) ** 1.12 - q * 0.12, c.z + l * q]; };
  for (const [f, rows, c] of [[luv, 4, SAND], [lee, 2, '#a4714c']] as const) { const p = new Part(); for (let j = 0; j <= rows; j++) for (let i = 0; i <= nx; i++) p.vert(...f(i / nx, j / rows)); for (let j = 0; j < rows; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; f === luv ? p.quad(a, a + nx + 1, a + nx + 2, a + 1) : p.quad(a, a + nx + 1, a + nx + 2, a + 1); } k.add(p.autoUV().move(X, 0, Z), sand({ c, y0: -H * 0.6, y1: H })); }
  const L = new Part(), n = Math.round((o.lines ?? 6) * 1.35), ink = (f: typeof luv, t0: number, t1: number, q: (u: number) => number, w: number) => { const S = 5, b = L.v.length / 3; for (let j = 0; j <= S; j++) { const u = j / S, t = t0 + (t1 - t0) * u, h = w * Math.sin(Math.PI * u) + 0.0015, a = f(t, Math.min(1, q(u) + h)), c = f(t, Math.max(0, q(u) - h)); L.vert(a[0] + X, a[1] + 0.012, a[2] + Z); L.vert(c[0] + X, c[1] + 0.012, c[2] + Z); } for (let j = 0; j < S; j++) L.quad(b + j * 2, b + j * 2 + 1, b + j * 2 + 3, b + j * 2 + 2); };
  for (let i = 0; i < n; i++) { const q = 0.3 + (i / n) * 0.62, t0 = k.rnd(0.12, 0.38), t1 = Math.min(0.9, t0 + k.rnd(0.24, 0.5)), s = k.rnd(0, 6); ink(luv, t0, t1, (u) => q + 0.025 * Math.sin(u * 7 + s), 0.019); } for (let i = 0; i < n; i++) { const t = k.rnd(0.22, 0.78), b = k.rnd(-0.03, 0.03), S = 3, r = L.v.length / 3; for (let j = 0; j <= S; j++) { const q = 0.08 + (j / S) * k.rnd(0.5, 0.75), w = 0.0105 * Math.sin(Math.PI * (j / S)) + 0.001; for (const d of [-1, 1]) { const a = lee(t + b * (j / S) + d * w, q); L.vert(a[0] + X, a[1] + 0.012, a[2] + Z + 0.012); } } for (let j = 0; j < S; j++) L.quad(r + j * 2, r + j * 2 + 2, r + j * 2 + 3, r + j * 2 + 1); }
  k.add(L.autoUV(), { c: '#946648', lo: '#946648', vary: 0, edge: 0, noAo: true, surf: SURF.leaf, y0: -9, y1: -8 });
}
/** Sonnenauge der Lichtwärter: Scheibe, Lidbogen und Strahlen, als Striche in der x/y-Ebene (Vorderseite +z) */
export function sunEye(p: Part, x: number, y: number, r: number, z: number, w = 0.05) {
  const ring = (q: number, a0: number, a1: number, n: number) => { for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n; stroke(p, x + Math.sin(a) * q, y + Math.cos(a) * q, x + Math.sin(b) * q, y + Math.cos(b) * q, w, z); } };
  ring(r * 0.36, 0, 6.283, 9); ring(r * 0.72, -1.9, 1.9, 9); for (let i = 0; i < 7; i++) { const a = -1.5 + i * 0.5, l = i % 2 ? 1 : 1.22; stroke(p, x + Math.sin(a) * r * 0.86, y + Math.cos(a) * r * 0.86, x + Math.sin(a) * r * l, y + Math.cos(a) * r * l, w, z); } stroke(p, x - r * 0.7, y - r * 0.36, x + r * 0.7, y - r * 0.36, w, z); return p;
}
/** Messinglaterne mit türkisen Scheiben; Ursprung = Boden der Laterne */
export function brassLantern(k: Kit, x: number, y: number, z: number, s: number, sides = 6) {
  const m = brass(k), at = (p: Part) => p.scale(s).move(x, y, z); k.add(at(lathe([[0.13, 0], [0.15, 0.03], [0.11, 0.07]], sides)), m); k.add(at(lathe([[0.105, 0.06], [0.14, 0.2], [0.11, 0.36]], sides, 0, false)), k.glow(k.t.warm, 1, { flicker: true }));
  for (let i = 0; i < sides; i++) { const a = ((i + 0.5) / sides) * 6.283, q = (r: number, h: number): V3 => [Math.sin(a) * r, h, Math.cos(a) * r]; k.add(at(tube([q(0.12, 0.06), q(0.158, 0.2), q(0.125, 0.37)], [0.014], 3)), m); if (i % 2) k.add(at(box(0.07, 0.1, 0.012, 0).rotY(a).move(...q(0.142, 0.15))), k.glow('#4fe0cc', 0.8)); }
  k.add(at(lathe([[0.17, 0.36], [0.15, 0.4], [0.07, 0.47], [0.035, 0.55], [0.045, 0.58], [0, 0.63]], sides)), m);
}
/** bunt gestreifte Bodenmatte */
export function rug(k: Kit, w: number, d: number, x: number, z: number, ry: number) {
  const n = 7; for (let i = 0; i < n; i++) k.add(box(w, 0.035, d / n, 0).move(0, 0, (i - (n - 1) / 2) * (d / n)).rotY(ry).move(x, 0.01, z), i % 3 === 1 ? teal(k, { surf: SURF.cloth }) : i % 3 === 2 ? k.cloth({ c: '#c69a5a', lo: '#7a5a38', vivid: false, noAo: true }) : linen(k)); const f = new Part(); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) stroke(f, (i / 8 - 0.5) * w, s * (d / 2), (i / 8 - 0.5) * w + 0.02, s * (d / 2 + 0.1), 0.02, 0); k.add(f.rotX(-1.571).move(0, 0.03, 0).rotY(ry).move(x, 0, z), linen(k));
}
/** bauchiger Tonkrug */
export const jar = (k: Kit, x: number, z: number, s: number, seed = 1) => k.add(lathe([[0.1, 0], [0.2, 0.12], [0.24, 0.28], [0.17, 0.44], [0.08, 0.52], [0.09, 0.58], [0.13, 0.62], [0.08, 0.61]], 9).scale(s).rotY(seed).move(x, -0.02, z), sandy({ c: mix('#b98858', '#8a6a5a', (seed % 3) / 3), lo: '#5c4038', surf: SURF.stone, vary: 0.1, edge: 0.4 }, 0.3));

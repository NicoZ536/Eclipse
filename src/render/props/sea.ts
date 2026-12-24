import { SURF, type Paint } from '../geo/Geo';
import { box, ico, lathe, Part, plate, tube, type V3 } from '../geo/Part';
import { noise3 } from '../core/noise';
import { swing } from '../core/move';
import { linen, make, oak, steel } from './doors';
import { boat } from './doors2';
import { mound } from './frost';
import type { Kit } from './kit';
import { flames, lanternBody, stroke } from './magicKit';
import { beam, heap, loft, mix, rope } from './stonework';

/** Requisiten des Nebelmeers: nasses Holz, Tau, Tang, Muscheln, Salz. Vorderseite +z. */
const TAU = Math.PI * 2, pol = (a: number, r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r];
/** nasses, dunkles Schiffsholz mit Algen auf allem, was nach oben zeigt */
const wet = (k: Kit, o: Partial<Paint> = {}): Paint => oak(k, { c: '#86745c', lo: '#33302f', top: '#8b9a63', topAmt: 0.3, ...o });
/** von Sonne und Salz gebleicht */
const pale = (k: Kit, o: Partial<Paint> = {}): Paint => oak(k, { c: '#c2b293', lo: '#6d6253', ...o });
export const HEMP: Paint = { c: '#cdb98a', lo: '#75643f', surf: SURF.cloth, vary: 0.14, edge: 0.3, noAo: true };
const KELP: Paint = { c: '#7f9450', lo: '#2f4430', surf: SURF.leaf, vary: 0.2, edge: 0.2, noAo: true, smooth: true };
const SHELL: Paint = { c: '#eadcc4', lo: '#97826c', vary: 0.12, edge: 0.6, surf: SURF.stone };
const brass = (k: Kit): Paint => k.metal({ c: '#c09a55', lo: '#5a4526', edge: 0.9 });
const dark: Paint = { c: '#241f29', lo: '#14101a', vary: 0.05, edge: 0, surf: SURF.wood };
const rock = (k: Kit): Paint => k.rock({ top: '#8f9f6a', topAmt: 0.35 });
/** Tangfetzen, der von einem Punkt herabhängt */
function weed(k: Kit, x: number, y: number, z: number, l: number, n = 3, r = 0.14) { const p = new Part(); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + x * 3, dx = Math.sin(a) * r, dz = Math.cos(a) * r, L = l * (0.7 + ((i * 0.618) % 1) * 0.5), w = 0.055, b = p.v.length / 3; for (let j = 0; j <= 4; j++) { const t = j / 4, s = Math.sin(t * 5 + i) * 0.05, q = w * (1 - t * 0.6); p.vert(x + dx * t + s - q, y - t * L, z + dz * t); p.vert(x + dx * t + s + q, y - t * L, z + dz * t + 0.02); } for (let j = 0; j < 4; j++) p.quad(b + j * 2, b + j * 2 + 1, b + j * 2 + 3, b + j * 2 + 2); } k.add(p.add(p.clone().flip()).autoUV(), KELP); }
const barnacles = (k: Kit, n: number, at: (i: number) => V3, s = 0.05) => { const p = new Part(); for (let i = 0; i < n; i++) p.add(lathe([[s, 0], [s * 0.8, s * 0.8], [s * 0.4, s]], 6).rotX(k.rnd(-0.5, 0.5)).rotZ(k.rnd(-0.5, 0.5)).move(...at(i))); k.add(p, SHELL); };
/** Planke zwischen zwei Punkten mit eigener Breite */
const plank = (k: Kit, a: V3, b: V3, w: number, h: number, p: Paint, seed = 0) => k.add(beam(a, b, w, h, seed), p);

// ------------------------------------------------------------ Wrackteile
/** Schiffsrippe: gebogene Spante aus dem Sand, mal gespalten, mal mit Resten der Beplankung */
make('ship_rib', 3, (k, v) => {
  const W = wet(k), h = [3.3, 2.7, 3.6][v]!, curve = (t: number, o = 0): V3 => [0.1 - Math.sin(t * 1.9) * 0.95 + t * t * 1.15, -0.15 + t * h, o]; const pts = Array.from({ length: 7 }, (_, i) => curve(i / 6)), ring = (q: V3, w: number): V3[] => [[q[0] - w, q[1], q[2] - w * 0.72], [q[0] + w, q[1], q[2] - w * 0.72], [q[0] + w, q[1], q[2] + w * 0.72], [q[0] - w, q[1], q[2] + w * 0.72]];
  k.add(loft(pts.map((q, i) => ring(q, 0.22 - i * 0.017)), true, true).rough(0.03, 2, v), W); for (const t of [0.22, 0.5, 0.74]) { const q = curve(t); k.add(lathe([[0.05, 0], [0.04, 0.04]], 6).rotX(Math.PI / 2).move(q[0], q[1], q[2] + 0.17), steel(k, { c: '#6d5a4a' })); }
  if (v) for (let i = 0; i < 3 + v; i++) { const t = 0.16 + i * 0.15, q = curve(t), l = k.rnd(0.7, 1.35); plank(k, [q[0] + 0.24, q[1], -l * (i % 2 ? 0.35 : 0.65)], [q[0] + 0.22, q[1] + 0.06, l * (i % 2 ? 0.65 : 0.4)], 0.09, 0.3, i % 2 ? W : pale(k), i); }
  k.add(mound(0.75, 0.24, 0.62, v + 2, { sides: 11 }), { c: k.t.rock, lo: k.t.rockLo, vary: 0.1, edge: 0, surf: SURF.stone, smooth: true }); weed(k, curve(0.62)[0] + 0.05, curve(0.62)[1], 0.16, 0.9, 4); barnacles(k, 7, (i) => { const q = curve(0.06 + i * 0.035); return [q[0] + 0.16, q[1], (i % 3 - 1) * 0.1]; });
}, true);
/** Mast: 0 aufrecht mit Rah und Segelfetzen · 1 abgebrochen, das Tauwerk hängt · 2 mit Ausguck */
make('mast', 3, (k, v) => {
  const W = pale(k), h = [6.2, 3.4, 5.6][v]!; k.add(tube([[0, -0.2, 0], [0.04, h * 0.5, 0.02], [v === 1 ? 0.24 : 0.1, h, 0]], [0.21, 0.17, 0.12], 8, 0.06, v), W); for (const y of [0.5, 0.62, 1.7, 1.8]) k.add(lathe([[0.235, 0], [0.235, 0.07]], 9, 0, false).move(0.01, y, 0), HEMP);
  k.add(box(0.95, 0.24, 0.95, 0.05).move(0, -0.04, 0), wet(k)); for (const s of [-1, 1]) plank(k, [s * 0.42, 0.18, 0], [s * 0.14, 0.85, 0], 0.14, 0.14, wet(k), s + 2);
  if (v === 1) { for (let i = 0; i < 7; i++) { const a = i * 0.9; k.add(plate([[-0.05, 0], [0.05, 0], [0.01, 0.35 + (i % 3) * 0.16]], 0.05, 0.01).rotY(a).move(0.23 + Math.sin(a) * 0.07, h - 0.06, Math.cos(a) * 0.07), pale(k, { c: '#d8c8a4' })); } k.add(rope([0.18, h * 0.8, 0.12], [1.3, 0.1, 0.8], 0.5, 0.035), HEMP); k.add(rope([0.1, h * 0.7, -0.1], [-1.1, 0.05, 0.6], 0.3, 0.035), HEMP); weed(k, 0.16, h * 0.62, 0.16, 0.8); return; }
  const y = h * 0.72; k.add(tube([[-1.5, y + 0.12, 0.2], [0, y, 0.2], [1.5, y - 0.1, 0.2]], [0.06, 0.09, 0.06], 6, 0.05, 4), W); for (const s of [-1, 1]) { k.add(rope([s * 1.4, y, 0.2], [0.08, h * 0.94, 0.05], 0.12, 0.026), HEMP); k.add(rope([s * 0.1, h * 0.86, 0], [s * 1.15, 0, -0.55], 0.15, 0.03), HEMP); }
  if (!v) { k.drape(2.5, 2.1, 0, y - 0.06, 0.28, 0, linen({ c: '#dccfad', lo: '#857a63' }), 0.75); return; }
  k.add(lathe([[0.42, h - 1.05], [0.56, h - 0.95], [0.6, h - 0.45], [0.55, h - 0.45], [0.5, h - 0.92], [0.001, h - 0.95]], 11, 0.03), wet(k)); for (const q of [h - 0.88, h - 0.52]) k.add(lathe([[0.6, q], [0.61, q + 0.06]], 11, 0, false), steel(k));
}, true);
/** Heck eines Großseglers: Balkon, Fenster und Laterne ragen schräg aus dem Sand */
make('ship_stern', 2, (k, v) => {
  const W = wet(k), P = pale(k), G = brass(k), lean = (p: Part) => p.rotZ(v ? -0.13 : 0.11).rotX(-0.08).move(0, -0.3, -0.5), put = (p: Part, q: Paint) => k.add(lean(p), q), sect = (z: number, w: number, up: number): V3[] => [[-w, up, z], [-w * 1.08, up * 0.62, z], [-w * 0.8, up * 0.3, z], [0, 0, z], [w * 0.8, up * 0.3, z], [w * 1.08, up * 0.62, z], [w, up, z]];
  const st = [sect(1.1, 2.1, 4.1), sect(0.2, 2.25, 3.7), sect(-1.1, 2.2, 3.1), sect(-2.2, 1.9, 2.4)]; const skin = new Part(), n = 7; for (const r of st) for (const q of r) skin.vert(...q); for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) { const a = i * n + j; skin.quad(a, a + 1, a + n + 1, a + n); } put(skin.add(skin.clone().flip()).autoUV(), W);
  put(plate([[-2.1, 4.1], [-2.27, 2.54], [-1.68, 1.23], [0, 0], [1.68, 1.23], [2.27, 2.54], [2.1, 4.1]], 0.18, 0.04).move(0, 0, 1.12), W);
  for (let i = 0; i < 6; i++) put(box(4.4 - Math.abs(i - 3.5) * 0.35, 0.05, 0.08, 0.01).move(0, 0.75 + i * 0.56, 1.24), P); // Plankenfugen
  for (const x of [-1.35, -0.45, 0.45, 1.35]) { put(box(0.72, 0.95, 0.16, 0.03).move(x, 2.2, 1.24), P); put(box(0.54, 0.76, 0.1, 0.01).move(x, 2.3, 1.3), v || x < 0 ? dark : { c: '#e9b765', lo: '#a86a28', glow: 0.55, vary: 0.05, edge: 0 }); put(box(0.05, 0.76, 0.06, 0).move(x, 2.3, 1.36), G); put(box(0.54, 0.05, 0.06, 0).move(x, 2.66, 1.36), G); }
  put(box(4.5, 0.16, 0.7, 0.04).move(0, 3.36, 1.4), P); for (let i = 0; i < 9; i++) put(lathe([[0.05, 0], [0.09, 0.14], [0.05, 0.3], [0.07, 0.5]], 7).move(-2 + i * 0.5, 3.5, 1.62), P); put(box(4.5, 0.13, 0.22, 0.04).move(0, 4, 1.62), G);
  put(box(2.3, 0.44, 0.1, 0.04).move(0, 1.42, 1.28), dark); const L = new Part(); for (let i = 0; i < 7; i++) stroke(L, -0.9 + i * 0.29, 1.52, -0.8 + i * 0.29, 1.76, 0.05, 1.345); put(L, G); put(tube([[1.7, 3.5, 1.5], [1.75, 4.5, 1.6]], [0.06], 6), G); { const q: [number, number, number] = [1.7 + (v ? 0.6 : -0.5), 4.1, 1.2]; lanternBody(k, q[0], q[1], q[2], 0.42); }
  for (const s of [-1, 1]) { put(tube([[s * 2.05, 3.3, 1.3], [s * 2.35, 1.9, 1.35], [s * 1.75, 0.8, 1.3]], [0.11, 0.14, 0.08], 6), G); } heap(k, 9, 2.4, 0.5, 0, 0.2, rock(k)); weed(k, -1.4, 1.5, 1.05, 1, 4); weed(k, 1.1, 1.3, 1.1, 0.8, 4); k.add(mound(2.7, 0.42, 1.7, v + 5, { sides: 16 }).move(0, 0, 0.1), { c: k.t.rock, lo: k.t.rockLo, vary: 0.1, edge: 0, surf: SURF.stone, smooth: true });
}, true);
/** Galionsfigur auf ihrem Bugbalken: 0 Löwe · 1 Schildkröte · 2 fliegender Fisch */
make('figurehead', 3, (k, v) => {
  const P = pale(k, { c: '#cfb583' }), G = brass(k), T = wet(k); plank(k, [0, -0.1, -0.5], [0, 1.25, 0.25], 0.42, 0.34, T, v); k.add(box(0.95, 0.2, 0.9, 0.05).move(0, -0.02, -0.25), T); k.add(lathe([[0.3, 0.6], [0.31, 0.72]], 10, 0, false).move(0, 0, -0.05), HEMP);
  const at = (p: Part) => p.rotX(0.3).move(0, 1.35, 0.35);
  if (v === 0) { k.add(at(ico(0.42, 1).scale(1, 1.05, 0.92)), P); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; k.add(at(lathe([[0.13, 0], [0.1, 0.22], [0.001, 0.4]], 5).rotX(0.5).rotZ(-a).move(Math.sin(a) * 0.36, Math.cos(a) * 0.36, -0.06)), G); } k.add(at(box(0.3, 0.24, 0.3, 0.08).move(0, -0.24, 0.32)), P); k.add(at(box(0.13, 0.08, 0.08, 0.03).move(0, -0.06, 0.49)), dark); for (const s of [-1, 1]) { k.add(at(ico(0.055, 1).move(s * 0.17, 0.1, 0.37)), dark); k.add(at(ico(0.12, 1).scale(1, 1, 0.5).move(s * 0.31, 0.36, 0.1)), P); } k.add(at(box(0.2, 0.05, 0.06, 0.02).move(0, -0.2, 0.46)), dark); }
  if (v === 1) { k.add(at(ico(0.52, 1).scale(1.05, 0.66, 1).move(0, 0.1, -0.1)), G); const c = new Part(); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; c.add(ico(0.16, 0).scale(1, 0.4, 1).move(Math.sin(a) * 0.3, 0.35, -0.1 + Math.cos(a) * 0.3)); } c.add(ico(0.19, 0).scale(1, 0.4, 1).move(0, 0.42, -0.1)); k.add(at(c), P); k.add(at(ico(0.24, 1).scale(0.9, 0.85, 1.2).move(0, 0.02, 0.56)), P); for (const s of [-1, 1]) { k.add(at(ico(0.045, 1).move(s * 0.15, 0.09, 0.72)), dark); k.add(at(plate([[0, -0.1], [0.5, -0.22], [0.62, 0.02], [0.1, 0.14]], 0.09, 0.03).scale(s, 1, 1).rotX(-0.5).move(s * 0.4, -0.05, 0.2)), P); } }
  if (v === 2) { k.add(at(lathe([[0.02, -0.55], [0.2, -0.2], [0.27, 0.15], [0.2, 0.5], [0.06, 0.72]], 9).rotX(1.15).move(0, 0.05, 0.05)), P); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) k.add(at(plate([[0, 0], [0.16, 0.02], [0.1 + i * 0.03, 0.85 - i * 0.13], [0.02, 0.78 - i * 0.13]], 0.04, 0.01).rotZ(-s * (0.62 + i * 0.3)).move(s * 0.2, 0.12, -0.04 - i * 0.03)), i % 2 ? G : P); k.add(at(ico(0.06, 1).move(s * 0.16, 0.26, 0.5)), dark); } k.add(at(plate([[-0.3, 0.3], [0, 0], [0.3, 0.3], [0, 0.16]], 0.06, 0.02).rotX(0.9).move(0, -0.22, -0.52)), G); }
}, true);
/** Stockanker, halb im Sand: 0 schräg gelehnt · 1 liegend mit Kette */
make('anchor', 2, (k, v) => {
  const M = steel(k, { c: '#767c80', lo: '#2b3036', top: '#a3684a', topAmt: 0.35 }), xf = (p: Part) => (v ? p.rotX(-1.32).rotY(0.5).move(0, 0.24, -0.6) : p.rotZ(0.34).rotX(-0.2).move(-0.25, -0.12, 0)), put = (p: Part, q: Paint) => k.add(xf(p), q), arc = (n: number): V3[] => Array.from({ length: n + 1 }, (_, i) => { const a = -1.15 + (i / n) * 2.3; return [Math.sin(a) * 0.95, 0.98 - Math.cos(a) * 0.95, 0] as V3; });
  put(tube([[0, 0.05, 0], [0, 2.15, 0]], [0.12, 0.09], 8), M); put(tube(arc(9), [0.07, 0.1, 0.12, 0.13, 0.13, 0.13, 0.12, 0.1, 0.07, 0.05], 7), M); for (const s of [-1, 1]) put(plate([[-0.2, -0.05], [0.2, -0.05], [0, 0.42]], 0.09, 0.03).rotZ(s * 0.5).move(s * 0.86, 0.52, 0), M);
  put(tube([[0, 1.8, -0.75], [0, 1.8, 0.75]], [0.09, 0.11, 0.09], 7), wet(k)); put(tube(Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * TAU; return [Math.sin(a) * 0.19, 2.32 + Math.cos(a) * 0.19, 0] as V3; }), [0.045], 6), M);
  if (v) { for (let i = 0; i < 9; i++) k.add(tube(Array.from({ length: 7 }, (_, j) => { const a = (j / 6) * TAU; return [Math.sin(a) * 0.1, Math.cos(a) * 0.15, 0] as V3; }), [0.032], 5).rotX(i % 2 ? 1.5 : 0.3).rotY(i * 0.8).move(-1.1 + Math.sin(i * 0.7) * 0.35, 0.09, -0.9 + i * 0.22), M); } else { k.add(rope([0.5, 2.0, 0], [1.4, 0.05, 0.4], 0.5, 0.045), HEMP); weed(k, -0.6, 1.1, 0.1, 0.7); }
  k.add(mound(0.9, 0.22, 0.7, v + 3, { sides: 11 }).move(v ? 0 : 0.05, 0, v ? 0.3 : 0), { c: k.t.rock, lo: k.t.rockLo, vary: 0.1, edge: 0, surf: SURF.stone, smooth: true }); barnacles(k, 6, (i) => [0.3 + (i % 3) * 0.12, 0.2 + i * 0.03, 0.42 - i * 0.05]);
}, true);

// ------------------------------------------------------------ Dorf auf Pfählen
/** Pfahlhütte: Steg davor, Schindeldach, ein helles Fenster */
make('stilt_hut', 3, (k, v) => {
  const W = wet(k), P = pale(k), R = oak(k, { c: ['#6f7f86', '#7c7263', '#667a6c'][v]!, lo: '#2c363c' }), w = [1.75, 1.55, 1.9][v]!, d = 1.5, y = 1.05, h = 1.75; for (const x of [-w, 0, w]) for (const z of [-d, d, d + 0.95]) { if (z > d && !x) continue; k.add(tube([[x * 1.03, -0.3, z], [x, y + 0.1, z * 0.98]], [0.14, 0.12], 7, 0.08, x + z), W); }
  k.add(box(w * 2 + 0.5, 0.16, d * 2 + 1.2, 0.03).move(0, y, 0.4), P); for (let i = 0; i < 8; i++) k.add(box(0.03, 0.02, d * 2 + 1.2, 0).move(-w + i * (w * 2 / 7), y + 0.155, 0.4), dark);
  for (let i = 0; i < 7; i++) { const o = i % 2 ? 0.02 : 0; k.add(box(w * 2 + o, h / 7 - 0.02, d * 2 + o, 0.02).move(0, y + 0.16 + i * (h / 7), -0.15), i % 3 === 1 ? P : W); }
  const ry = y + 0.16 + h, slope = (s: number) => { for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) k.add(box((w * 2 + 0.7) / 6 - 0.02, 0.07, 0.62, 0.015).rotX(s * 0.66).rotY(k.rnd(-0.03, 0.03)).move(-w - 0.35 + (c + 0.5) * ((w * 2 + 0.7) / 6), ry + 1.22 - r * 0.3 + k.rnd(-0.015, 0.015), -0.15 + s * (0.16 + r * 0.4)), R); };
  slope(1); slope(-1); k.add(tube([[-w - 0.45, ry + 1.32, -0.15], [w + 0.45, ry + 1.32, -0.15]], [0.09], 6), P); for (const s of [-1, 1]) k.add(plate([[-d - 0.05, 0], [d + 0.05, 0], [0, 1.18]], 0.12, 0.02).rotY(Math.PI / 2).move(s * w, ry - 0.02, -0.15), W);
  k.add(box(0.85, 1.4, 0.1, 0.02).move(-w * 0.42, y + 0.16, d - 0.14), P); k.add(box(0.68, 1.24, 0.1, 0.01).move(-w * 0.42, y + 0.18, d - 0.1), wet(k, { c: '#5c4d44' })); k.add(ico(0.045, 1).move(-w * 0.42 + 0.24, y + 0.78, d - 0.02), brass(k));
  k.add(box(0.86, 0.72, 0.1, 0.02).move(w * 0.45, y + 0.72, d - 0.14), P); k.add(box(0.68, 0.54, 0.08, 0).move(w * 0.45, y + 0.81, d - 0.09), v === 1 ? dark : { c: '#f0b45c', lo: '#a86222', glow: 0.7, vary: 0.05, edge: 0 }); k.add(box(0.05, 0.54, 0.06, 0).move(w * 0.45, y + 0.81, d - 0.04), P); k.add(box(0.68, 0.05, 0.06, 0).move(w * 0.45, y + 1.05, d - 0.04), P);
  for (let i = 0; i < 4; i++) k.add(box(0.8, 0.08, 0.2, 0.01).move(-w * 0.42, 0.18 + i * 0.25, d + 1.75 - i * 0.24), P); lanternBody(k, w * 0.98, y + 1.75, d + 0.3, 0.3); k.add(rope([w * 0.98, y + 1.9, d - 0.1], [w * 0.98, y + 1.95, d + 0.35], 0, 0.02), HEMP);
  if (v !== 1) k.smoke(-w * 0.6, ry + 1.5, -0.6, 2.2, 0.08); k.add(tube([[-w * 0.6, ry + 0.6, -0.6], [-w * 0.6, ry + 1.6, -0.6]], [0.13], 7), steel(k)); weed(k, w * 0.9, y - 0.1, d + 0.95, 0.7); k.add(tube([[w * 0.55, y + 0.24, d + 0.8], [w * 0.75, y + 0.2, d + 0.98]], [0.16, 0.16], 8), HEMP);
}, true);
/** Trockengestell mit Fischen: 0 voll · 1 halb leer mit Netz */
make('fish_rack', 2, (k, v) => {
  const W = pale(k), F: Paint = { c: '#b7c3c0', lo: '#566a70', vary: 0.14, edge: 0.6, surf: SURF.metal, gloss: 0.4 }; for (const s of [-1, 1]) for (const z of [-0.45, 0.45]) plank(k, [s * 1.05, -0.05, z], [s * 0.98, 1.85, z * 0.12], 0.09, 0.09, W, s + z); for (const y of [1.25, 1.8]) k.add(tube([[-1.25, y, 0], [1.25, y + 0.03, 0]], [0.05], 6, 0.04, y), W);
  for (const [y, n] of [[1.22, v ? 3 : 7], [1.77, v ? 4 : 8]] as const) for (let i = 0; i < n; i++) { const x = -0.95 + (i + 0.5) * (1.9 / n), p = lathe([[0.001, 0], [0.055, 0.07], [0.085, 0.2], [0.055, 0.36], [0.018, 0.42]], 7).scale(1, 1, 0.5); p.add(plate([[-0.08, 0.5], [0.08, 0.5], [0, 0.38]], 0.02, 0.004)); k.add(p.rotX(Math.PI).rotY(k.rnd(-0.5, 0.5)).move(x, y - 0.02, 0.05), { ...F, move: swing(y, 0.12, x * 2) }); }
  if (v) { const p = new Part(); for (let i = 0; i <= 8; i++) { const a = -0.1 + i * 0.13; stroke(p, a, 1.76, a - 0.35, 0.55, 0.022, 0.12); stroke(p, a - 0.4, 1.76, a, 0.55, 0.022, 0.13); } k.add(p, HEMP); for (let i = 0; i < 4; i++) k.add(ico(0.08, 1).move(-0.35 + i * 0.35, 0.52, 0.14), i % 2 ? { c: '#d0923f', lo: '#7a4f22', vary: 0.1 } : linen()); }
  k.add(lathe([[0.28, 0], [0.34, 0.34], [0.3, 0.34], [0.26, 0.24], [0.001, 0.24]], 10, 0.03).move(0.6, 0, 0.62), W); for (let i = 0; i < 4; i++) k.add(ico(0.1, 1).scale(1.4, 0.6, 0.8).rotY(i).move(0.6 + Math.sin(i * 1.6) * 0.12, 0.3, 0.62 + Math.cos(i * 1.6) * 0.12), F);
});
/** Räucherhütte: schmaler Turm aus Bohlen, Rauch aus allen Ritzen */
make('smoke_hut', 2, (k, v) => {
  const W = wet(k, { c: '#6f5f50' }), P = pale(k); k.add(box(2.1, 0.3, 2.1, 0.06), rock(k)); for (let i = 0; i < 8; i++) { const x = -0.84 + i * 0.24; k.add(box(0.225, 2.35 + (i % 3) * 0.05, 0.1, 0.02).move(x, 0.28, 0.92), i % 4 === 2 ? P : W); k.add(box(0.225, 2.35, 0.1, 0.02).move(x, 0.28, -0.92), W); k.add(box(0.1, 2.35, 0.225, 0.02).move(0.92, 0.28, x), W); k.add(box(0.1, 2.35, 0.225, 0.02).move(-0.92, 0.28, x), i % 3 ? W : P); }
  k.add(lathe([[1.58, 2.5], [0.62, 3.7], [0.58, 3.7]], 4, 0, false).rotY(Math.PI / 4), oak(k, { c: '#74808a', lo: '#2e3840' })); k.add(lathe([[0.55, 3.95], [0.8, 3.98], [0.001, 4.4]], 4, 0, false).rotY(Math.PI / 4), oak(k, { c: '#74808a', lo: '#2e3840' })); for (const [x, z] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]] as const) plank(k, [x, 3.55, z], [x, 4.05, z], 0.09, 0.09, P);
  k.add(box(0.86, 1.5, 0.12, 0.02).move(v ? 0.1 : -0.1, 0.3, 0.98), P); k.add(box(0.68, 1.32, 0.08, 0).move(v ? 0.1 : -0.1, 0.34, 1.03), { c: '#4a2f22', lo: '#c9702a', glow: 0.28, vary: 0.05, edge: 0, y0: 0.3, y1: 1.9 }); for (let i = 0; i < 4; i++) k.add(lathe([[0.001, 0], [0.05, 0.06], [0.075, 0.17], [0.02, 0.36]], 6).rotX(Math.PI).move(-0.3 + i * 0.2 + (v ? 0.1 : -0.1), 1.62, 1.1), { c: '#c08a3f', lo: '#5f4020', vary: 0.1 });
  k.smoke(0, 3.7, 0, 2.6, 0.1); k.smoke(0.7, 2.6, 0.7, 1.2, 0.05); k.add(box(0.5, 0.35, 0.4, 0.03).move(1.35, 0, 0.8), P); for (let i = 0; i < 5; i++) k.add(tube([[-1.35, 0.1 + (i % 2) * 0.16, 0.4 + (i >> 1) * 0.2], [-1.35 + 0.02, 0.1 + (i % 2) * 0.16, 1.1 + (i >> 1) * 0.05]], [0.08], 6), wet(k));
}, true);
/** Boje: 0 Holztonne mit Glocke · 1 geflochtene Kugelboje */
make('buoy', 2, (k, v) => {
  const C: Paint = { c: '#d9a441', lo: '#7d5320', surf: SURF.wood, vary: 0.16, edge: 0.6, vivid: true }, L = linen({ c: '#e6dcc0' });
  if (v) { k.add(ico(0.48, 1).move(0, 0.42, 0), C); for (let i = 0; i < 3; i++) k.add(tube(Array.from({ length: 13 }, (_, j) => { const a = (j / 12) * TAU; return [Math.sin(a) * 0.49, 0.42 + Math.cos(a) * 0.49, 0] as V3; }), [0.035], 5).rotY((i / 3) * Math.PI), HEMP); k.add(rope([0, 0.88, 0], [0.95, 0.03, 0.4], 0.3, 0.04), HEMP); return; }
  const xf = (p: Part) => p.rotZ(0.2).move(0, -0.05, 0); k.add(xf(lathe([[0.24, 0], [0.48, 0.24], [0.52, 0.62], [0.3, 0.86], [0.001, 0.88]], 12, 0.02)), C); k.add(xf(lathe([[0.515, 0.36], [0.53, 0.52]], 12, 0, false)), L); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; k.add(xf(tube([pol(a, 0.28, 0.84), pol(a, 0.12, 1.7)], [0.03], 5)), steel(k)); } k.add(xf(lathe([[0.13, 1.2], [0.1, 1.32], [0.05, 1.42], [0.001, 1.44]], 9)), brass(k)); k.add(xf(lathe([[0.15, 1.7], [0.001, 1.86]], 8)), C); weed(k, 0.3, 0.4, 0.4, 0.4); barnacles(k, 6, (i) => [Math.sin(i) * 0.42, 0.2 + (i % 2) * 0.08, Math.cos(i) * 0.42]);
});
/** Tang: aufrechte Bänder im seichten Wasser */
make('kelp', 3, (k, v) => { const p = new Part(), n = [9, 7, 12][v]!; for (let i = 0; i < n; i++) { const a = i * 2.4, d = 0.12 + Math.sqrt(i / n) * 0.5, x = Math.sin(a) * d, z = Math.cos(a) * d, h = k.rnd(0.45, 0.95) * (1.1 - d * 0.5), w = 0.07, lean = k.rnd(0.1, 0.35), b = p.v.length / 3, ca = Math.cos(a * 1.7), sa = Math.sin(a * 1.7); for (let j = 0; j <= 5; j++) { const t = j / 5, s = Math.sin(t * 5 + i) * 0.06, q = w * (j === 5 ? 0.2 : 1 - Math.abs(t - 0.4) * 0.7), cx = x + Math.sin(a) * lean * t * t, cz = z + Math.cos(a) * lean * t * t; p.vert(cx - ca * q + s, t * h, cz - sa * q); p.vert(cx + ca * q + s, t * h, cz + sa * q); } for (let j = 0; j < 5; j++) p.quad(b + j * 2, b + j * 2 + 1, b + j * 2 + 3, b + j * 2 + 2); } k.add(p.add(p.clone().flip()).autoUV(), { ...KELP, sway: 0.05 }); if (v === 2) barnacles(k, 5, (i) => pol(i * 1.3, 0.4, 0)); });
/** Muschelhaufen: 0 Herz- und Schneckenmuscheln · 1 große Fächermuschel · 2 Seesterne */
make('shells', 3, (k, v) => {
  const fan = (s: number, x: number, z: number, ry: number, rx: number) => { const p = new Part(), n = 9; for (let i = 0; i < n; i++) { const a = -1.25 + (i / (n - 1)) * 2.5; p.add(tube([[0, 0, 0], [Math.sin(a) * 0.5, 0.1, Math.cos(a) * 0.5], [Math.sin(a), 0.02, Math.cos(a)]], [0.03, 0.12, 0.1], 5)); } k.add(p.scale(s).rotX(rx).rotY(ry).move(x, 0.04, z), SHELL); };
  const snail = (s: number, x: number, z: number, ry: number) => k.add(tube(Array.from({ length: 12 }, (_, i) => { const t = i / 11, a = t * 11, r = 0.35 * (1 - t); return [Math.sin(a) * r, t * 0.75, Math.cos(a) * r] as V3; }), Array.from({ length: 12 }, (_, i) => 0.24 * (1 - i / 12) + 0.02), 6).scale(s).rotZ(1.2).rotY(ry).move(x, 0.12 * s, z), { ...SHELL, c: '#d9b48e', lo: '#7f5a44' });
  if (v === 1) { fan(0.55, 0, 0, 0.3, -0.75); fan(0.26, 0.55, 0.25, 1.5, -0.2); snail(0.5, -0.5, 0.25, 0.8); } else if (v === 0) { for (let i = 0; i < 5; i++) fan(k.rnd(0.16, 0.26), Math.sin(i * 2.4) * 0.4, Math.cos(i * 2.4) * 0.4, i * 1.7, k.rnd(-0.6, 0.2)); snail(0.6, 0.05, 0, 2); snail(0.4, -0.45, -0.3, 0.4); }
  else { for (const [x, z, s] of [[0, 0, 0.42], [0.55, -0.25, 0.26]] as const) { const p = new Part(); for (let i = 0; i < 5; i++) p.add(tube([[0, 0.09, 0], pol((i / 5) * TAU, 0.55, 0.07), pol((i / 5) * TAU + 0.1, 1, 0.02)], [0.2, 0.15, 0.03], 5)); k.add(p.scale(s).move(x, 0.02, z), { c: '#cf8a4e', lo: '#7a4527', vary: 0.18, edge: 0.4 }); } fan(0.22, -0.45, 0.3, 1, -0.3); }
});
/** Riesenmuschel, halb offen: gewellte Schalen, dazwischen Fleisch und eine Perle; 0 weit offen · 1 fast geschlossen */
make('giant_clam', 2, (k, v) => {
  const n = 9, valve = (up: number, s: number) => { // gerippte Schalenhälfte, Schloss hinten (-z)
    const p = new Part(), m = 5; for (let j = 0; j <= m; j++) for (let i = 0; i <= n * 2; i++) { const a = -1.45 + (i / (n * 2)) * 2.9, t = j / m, wave = i % 2 ? 1 : 0.9, r = (0.12 + t * 0.98) * (1 - 0.06 * Math.abs(a)) * (0.94 + 0.06 * wave), y = Math.sin(t * 2.7) * 0.34 * (i % 2 ? 1.12 : 0.86) + (t > 0.95 ? (i % 2 ? 0.06 : -0.03) : 0); p.vert(Math.sin(a) * r, y, -0.55 + Math.cos(a) * r); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n * 2; i++) { const a = j * (n * 2 + 1) + i, b = a + n * 2 + 1; p.quad(a, a + 1, b + 1, b); } const q = p.add(p.clone().flip()).autoUV(); return (up < 0 ? q.scale(1, -1, 1).flip() : q).scale(s); };
  const open = v ? 0.32 : 0.92, S: Paint = { ...SHELL, c: '#d9d2c0', lo: '#6f7f80', vary: 0.16 }; k.add(valve(-1, 1).move(0, 0.36, 0), S); k.add(valve(1, 1).move(0, 0, 0.55).rotX(-open).move(0, 0.4, -0.55), S);
  k.add(lathe([[0.001, 0.2], [0.5, 0.17], [0.78, 0.06], [0.7, -0.05]], 14, 0.08).scale(1, 1, 0.8).move(0, 0.34, 0.02), { c: '#3f8f9a', lo: '#1f4c5c', vary: 0.2, edge: 0.3, smooth: true }); if (!v) k.add(ico(0.21, 2).move(0.08, 0.64, 0.08), { c: '#f2ecdc', lo: '#b9c6cc', vary: 0, edge: 0.7, glow: 0.35, smooth: true });
  k.add(mound(1.05, 0.2, 0.85, v + 7, { sides: 12 }), { c: k.t.rock, lo: k.t.rockLo, vary: 0.1, edge: 0, surf: SURF.stone, smooth: true }); barnacles(k, 8, (i) => { const a = i * 0.7 - 2.4; return [Math.sin(a) * 0.8, 0.24, -0.45 + Math.cos(a) * 0.7]; }); weed(k, -0.7, 0.4, -0.2, 0.4); weed(k, 0.75, 0.42, -0.1, 0.35);
}, true);
/** Treibholz: 0 geschwungener Stamm · 1 Bretter und Kistenrest · 2 Wurzelstock */
make('driftwood', 3, (k, v) => {
  const P = pale(k); if (v === 0) { k.add(tube([[-1.25, 0.12, -0.1], [-0.5, 0.26, 0.08], [0.3, 0.2, -0.08], [1.2, 0.34, 0.12]], [0.16, 0.2, 0.17, 0.08], 8, 0.16, 3), P); k.add(tube([[0.3, 0.26, -0.05], [0.7, 0.6, 0.18], [0.85, 0.95, 0.12]], [0.1, 0.07, 0.03], 6, 0.12, 5), P); k.add(tube([[-0.6, 0.3, 0.1], [-0.85, 0.66, 0.32]], [0.08, 0.03], 5, 0.1, 6), P); weed(k, 0.1, 0.36, 0.2, 0.32); }
  if (v === 1) { for (let i = 0; i < 6; i++) k.add(box(0.24, 0.07, k.rnd(1.1, 1.9), 0.015).rotX(k.rnd(-0.12, 0.12)).rotY(i * 0.85).move(Math.sin(i * 2) * 0.25, 0.05 + i * 0.06, Math.cos(i * 2) * 0.2), i % 2 ? P : wet(k)); k.add(rope([-0.5, 0.35, 0.3], [0.7, 0.1, 0.5], 0.15, 0.035), HEMP); }
  if (v === 2) { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k.add(tube([[0, 0.35, 0], pol(a, 0.5, 0.42 + (i % 2) * 0.2), pol(a + 0.35, 0.95, i % 2 ? 0.75 : 0.08)], [0.17, 0.11, 0.03], 6, 0.14, i), P); } k.add(ico(0.3, 1).rough(0.08, 3, 2).move(0, 0.34, 0), P); k.add(tube([[0, 0.4, 0], [0.12, 0.9, -0.05], [0.05, 1.25, 0.05]], [0.2, 0.15, 0.1], 7, 0.12, 9), P); }
}, false);
/** Felsnadel im Meer: Schichten, Algenrand am Fuß, oben Vogelsalz */
make('sea_stack', 4, (k, v) => {
  const h = [3.4, 2.6, 4.2, 2.1][v]!, R = [1.15, 1.35, 1.05, 1.5][v]!, layers = 6, rings: V3[][] = []; for (let j = 0; j <= layers; j++) { const t = j / layers, r = R * (1 - t * [0.62, 0.45, 0.7, 0.35][v]!) * (j % 2 ? 1.07 : 0.93), ox = Math.sin(v * 2 + 1) * t * 0.35, oz = Math.cos(v * 2 + 1) * t * 0.3; rings.push(Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU + j * 0.13, q = r * (0.8 + noise3(Math.sin(a) * 1.4 + v * 3, j * 0.6, Math.cos(a) * 1.4, 7) * 0.42); return [Math.sin(a) * q + ox, -0.7 + t * (h + 0.7), Math.cos(a) * q + oz] as V3; })); }
  k.add(loft(rings, true, true), rock(k)); k.add(lathe([[R * 1.06, -0.4], [R * 1.12, 0.02], [R * 1.02, 0.3]], 11, 0.1, false), { ...KELP, surf: SURF.stone }); for (let i = 0; i < 3; i++) { const a = v + i * 2.1; k.add(ico(0.5, 1).scale(1, 0.75, 1).rough(0.12, 2, i + v).move(...pol(a, R * 1.02, -0.05)), rock(k)); } weed(k, R * 0.7, 0.55, R * 0.7, 0.6, 4); barnacles(k, 9, (i) => pol(i * 0.7, R * 1.04, 0.24 + (i % 3) * 0.08), 0.07);
  if (v !== 3) k.add(mound(0.34, 0.12, 0.3, v, { sides: 8 }).move(Math.sin(v * 2 + 1) * 0.35, h - 0.03, Math.cos(v * 2 + 1) * 0.3), { c: '#ece8dc', lo: '#a9aca8', vary: 0.05, edge: 0, surf: SURF.stone });
}, true);
/** Glockenturm: gemauerter Fuß, offener Stuhl, große Nebelglocke */
make('bell_tower', 1, (k) => {
  const S = k.stone({ c: mix(k.t.stone, '#ffffff', 0.1) }), W = wet(k), P = pale(k), G = brass(k); for (let r = 0; r < 6; r++) { const q = 1.75 - r * 0.07, n = 9; for (let i = 0; i < n; i++) { const a = ((i + (r % 2) * 0.5) / n) * TAU; k.add(box((q * TAU) / n - 0.05, 0.52, 0.55, 0.06).rough(0.03, 3, r * 9 + i).move(0, 0, q - 0.28).rotY(a).move(0, r * 0.54, 0), S); } }
  k.add(lathe([[1.62, 3.2], [1.78, 3.26], [1.78, 3.44], [0.001, 3.44]], 14), S); k.add(box(0.85, 1.55, 0.3, 0.04).move(0, 0, 1.68), P); k.add(box(0.66, 1.38, 0.2, 0.01).move(0, 0, 1.78), wet(k, { c: '#5a4b42' }));
  for (const [x, z] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]] as const) { plank(k, [x, 3.4, z], [x * 0.92, 6.0, z * 0.92], 0.2, 0.2, W, x + z * 2); plank(k, [x, 4.9, z], [x * 0.3, 5.9, z], 0.12, 0.12, P, x); }
  for (const z of [-1.05, 1.05]) k.add(box(2.5, 0.2, 0.2, 0.03).move(0, 5.85, z), P); k.add(box(0.22, 0.24, 2.5, 0.03).move(0, 5.9, 0), W);
  k.moving(swing(5.9, 0.07, 1), () => { k.add(lathe([[0.86, 4.35], [0.78, 4.55], [0.62, 4.95], [0.55, 5.35], [0.36, 5.62], [0.1, 5.72]], 16), G); k.add(lathe([[0.875, 4.36], [0.885, 4.46]], 16, 0, false), k.metal({ c: '#e0bd74', edge: 1 })); k.add(lathe([[0.63, 4.9], [0.645, 4.97]], 16, 0, false), k.metal({ c: '#e0bd74' })); k.add(ico(0.16, 1).move(0, 4.3, 0), steel(k)); });
  k.add(rope([0.05, 4.3, 0.1], [0.7, 0.3, 1.9], 0.1, 0.03), HEMP); const T = oak(k, { c: '#6d7d86', lo: '#2b363d' }); for (let r = 0; r < 4; r++) k.add(lathe([[2.05 - r * 0.5, 6.02 + r * 0.48], [1.6 - r * 0.5, 6.56 + r * 0.48]], 4, 0, false).rotY(Math.PI / 4), T); k.add(lathe([[0.1, 7.9], [0.06, 8.5], [0.001, 8.55]], 6), G); for (let i = 0; i < 4; i++) k.add(plate([[0, -0.03], [0.4, -0.03], [0.4, 0.03], [0, 0.03]], 0.04, 0).rotY((i / 4) * TAU).move(0, 8.25, 0), G);
  weed(k, 1.2, 0.8, 1.35, 0.7, 4); heap(k, 6, 2.2, 0.42, 0, 0, rock(k));
}, true);
/** Steg: Bohlen auf Pfählen, 3 m breit, Länge 4 */
make('jetty', 2, (k, v) => {
  const P = pale(k), W = wet(k); for (let i = 0; i < 12; i++) { if (v && i === 7) continue; k.add(box(2.9 + k.rnd(-0.1, 0.12), 0.09, 0.3, 0.015).rotY(k.rnd(-0.02, 0.02)).move(k.rnd(-0.04, 0.04), 0.05, -1.85 + i * 0.335), i % 4 === 1 ? W : P); } for (const s of [-1, 1]) { k.add(box(0.16, 0.16, 4, 0.02).move(s * 1.15, -0.1, 0), W); for (const z of [-1.7, 0, 1.7]) k.add(tube([[s * 1.42, -1.4, z], [s * 1.42, z ? 0.62 : 0.3, z]], [0.13, 0.11], 7, 0.06, z + s), W); k.add(rope([s * 1.42, 0.52, -1.7], [s * 1.42, 0.52, 1.7], 0.22, 0.035), HEMP); weed(k, s * 1.5, 0.05, 1.6, 0.5); }
});
/** Zelt aus einem alten Segel über einer Rah, vorn offen */
make('sail_tent', 2, (k, v) => {
  const P = pale(k), L = linen({ c: v ? '#cfc3a0' : '#ddd0ac', lo: '#7d735c' }), D = linen({ c: '#8a8067', lo: '#4d463a' }); for (const z of [-1.3, 1.3]) for (const s of [-1, 1]) plank(k, [s * 1.25, -0.05, z], [s * -0.14, 2.15, z], 0.09, 0.09, P, z + s); k.add(tube([[0, 1.95, -1.6], [0, 1.9, 0], [0, 1.95, 1.65]], [0.07], 6), P);
  const side = (s: number) => { const p = new Part(), nx = 7, ny = 5; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const t = j / ny, z = -1.45 + (i / nx) * 2.95, sag = Math.sin((i / nx) * Math.PI) * Math.sin(t * Math.PI) * 0.16; p.vert(s * (0.05 + t * 1.45 - sag), 1.98 - t * 1.92 - sag * 0.5, z); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; p.quad(a, a + 1, a + nx + 2, a + nx + 1); } if (s < 0) p.flip(); return p.autoUV(); };
  for (const s of [-1, 1]) { k.add(side(s), L); k.add(side(s).flip(), D); for (const z of [-1.3, 0, 1.35]) { k.add(rope([s * 1.45, 0.12, z], [s * 1.95, 0, z + 0.1], 0, 0.025), HEMP); k.add(tube([[s * 1.95, -0.05, z + 0.1], [s * 2, 0.24, z + 0.1]], [0.04], 5), P); } }
  const st = new Part(); for (let i = 0; i < 6; i++) stroke(st, -0.18 + i * 0.07, 0, -0.14 + i * 0.07, 0.14, 0.016, 0); k.add(st.rotX(-0.2).rotY(Math.PI / 2 - 0.5).move(0.85, 0.95, 0.6), { c: '#75643f', lo: '#4d4028' }); k.add(box(1.3, 0.1, 2, 0.03).move(0, 0.02, -0.2), D); k.add(ico(0.26, 1).scale(1.4, 0.6, 0.9).move(0, 0.2, -0.95), L);
}, true);

export { boat, flames, wet, pale, brass, weed, KELP, rock as seaRock };

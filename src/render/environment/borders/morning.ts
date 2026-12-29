import { SURF, type Paint } from '../../geo/Geo';
import { box, ico, lathe, rock, tube } from '../../geo/Part';
import type { Kit } from '../../props/kit';
import { ExtraDefs } from '../../props';
import { calm, mixHex } from '../../props/foliage';
import { APPLE, finish, linen, weave } from '../../props/morningKit';
import { barkPaint, crown } from '../../props/natureTrees';
import { creeper, timber } from '../../props/stonework';
import { hang, shade } from './shapes';

/** Rand im Land im Morgen: Obstbäume, geschnittene Hecken und Feldmauern statt Ruinen. Alles gepflegt und bewohnt, nichts verfallen. */
const green = (k: Kit, t: number) => mixHex(k.t.leafA, k.t.leafB, t);

/** Obstbaum der hinteren Reihen: eine breite Krone, wenige große Äpfel (rund ein Drittel der Dreiecke von `apple_tree`) */
ExtraDefs.bm_orchard = { n: 4, tall: true, build(k, v) {
  const s = v % 2 ? -1 : 1, h = [1.7, 1.95, 1.55, 1.8][v]!, X = s * 0.2; k.add(tube([[0, -0.15, 0], [s * 0.1, 0.7, 0.05], [X, h, 0]], [0.34, 0.24, 0.17], 6, 0.2, v), barkPaint(k)); for (let i = 0; i < 3; i++) { const a = i * 2.1 + v; k.add(tube([[X * 0.8, h - 0.3, 0], [X + Math.sin(a) * 0.55, h + 0.35, Math.cos(a) * 0.55], [X + Math.sin(a) * 1.05, h + 0.7, Math.cos(a) * 1.05]], [0.12, 0.09, 0.04], 4), barkPaint(k)); }
  const C = [[0, 0, 1.25, 1.3, 0.72], [1.1 + v, 1.1, 0.72, 0.95, 0.5], [3.4 + v, 1.05, 0.85, 0.98, 0.52]] as const; C.forEach(([a, d, y, r, ry], i) => crown(k, X + Math.sin(a) * d, h + y, Math.cos(a) * d, r, ry, i ? 12 : 20, 0.33, green(k, [0.55, 0.3, 0.7][(i + v) % 3]!), 0.013, { core: !i, floor: 0.42, lift: 0.1 }));
  for (const [i, [a, d, y, r, ry]] of C.entries()) for (let j = 0; j < 4; j++) { const b = j * 1.6 + i + v, u = 0.1 + j * 0.16, q = Math.sqrt(1 - u * u) * 1.06; k.add(ico(0.1, 0).move(X + Math.sin(a) * d + Math.sin(b) * r * q, h + y + u * ry - 0.04, Math.cos(a) * d + Math.cos(b) * r * q), { c: APPLE, lo: '#8a6428', vivid: true, noAo: true, vary: 0.1 }); }
} };
/** geschnittene Hecke, 2 m breit: 0/1 gerade Krone, 2 mit Kugel, 3 niedrig */
ExtraDefs.bm_hedge = { n: 4, build(k, v) {
  const h = [1.25, 1.4, 1.2, 0.72][v]!, c = green(k, 0.35 + (v % 2) * 0.2), leaf = k.leaf({ c, lo: mixHex(k.t.leafLo, k.t.leafA, 0.5), top: k.t.leafB, topAmt: 0.4, y0: -0.2, y1: h, vary: 0.2, sway: 0, smooth: true }), i0 = k.g.tone.length;
  k.add(box(2.02, h, 0.86, 0.13, 7).rough(0.05, 3.2, v + 2).move(0, -0.05, 0), leaf); if (v === 2) k.add(ico(0.42, 1).rough(0.04, 4, 3).move(0.4, h + 0.3, 0), leaf); calm(k.g, i0, 0.3);
  // Blätter am Schnitt: gezackter Rand statt eines glatten Quaders
  creeper(k, 1.9, h * 0.8, 46, (p) => p.move(0, h - 0.02, 0.42)); creeper(k, 1.9, 0.62, 40, (p) => p.rotX(-1.571).move(0, h - 0.04, -0.3)); if (v % 2 === 0) for (const x of [-0.7, 0.62]) k.add(tube([[x, -0.1, 0.3], [x + 0.04, 0.3, 0.44]], [0.05, 0.03], 4), k.bark());
} };
/** Spalierpappel für den fernen Rand */
ExtraDefs.bm_poplar = { n: 2, tall: true, build(k, v) {
  const h = v ? 7.6 : 6.6; k.add(tube([[0, -0.15, 0], [0.04, h * 0.3, 0]], [0.24, 0.15], 6, 0.15, v), barkPaint(k)); for (let i = 0; i < 4; i++) { const t = i / 3; crown(k, Math.sin(i * 2.2 + v) * 0.12, h * (0.3 + t * 0.55), Math.cos(i * 2.2) * 0.12, 0.88 - t * 0.38, 1.25 - t * 0.2, 12, 0.36, mixHex(green(k, 0.25 + t * 0.4), '#a7a6bc', 0.18), 0.014, { core: true, floor: 0.5, lift: 0.12 }); }
} };

/** Feldmauer mit Deckplatten; 2/3 Spalierobst davor, 4 ein Leintuch zum Trocknen darüber, 5 halb Mauer, halb Hecke, 6 Lattenzaun auf Sockel */
export function fieldWall(k: Kit, v: number) {
  const H = [1.45, 1.6, 1.7, 1.7, 1.5, 1.35, 0.55][v]!, S = k.stone({ topAmt: 0.35, c: shade(k.t.stone, 0.08) }), half = v === 5; k.masonry(half ? 1.2 : 2.06, H, 0.62, S, { x: half ? -0.42 : 0, bh: 0.32, bw: 0.62, jitter: 0.05 }); k.add(box(half ? 1.1 : 1.94, H * 0.92, 0.42, 0).move(half ? -0.42 : 0, -0.1, 0), k.stone({ c: k.t.stoneLo, topAmt: 0 }));
  if (v < 6) for (let i = 0; i < (half ? 2 : 3); i++) k.block(0.7, 0.13, 0.78, (i - 1) * 0.68, H - 0.02, 0, k.stone({ topAmt: 0.6, c: shade(k.t.stone, 0.16) }), { bevel: 0.04, rough: 0.03, ry: k.rnd(-0.06, 0.06), rz: k.rnd(-0.03, 0.03) });
  if (v === 2 || v === 3) { // Spalier: Äste waagrecht an die Wand gebunden
    const B = k.bark(), X = v === 2 ? 0.1 : -0.15; k.add(tube([[X, -0.1, 0.44], [X + 0.03, 0.7, 0.4], [X, 1.5, 0.38]], [0.075, 0.055, 0.03], 5, 0.15, v), B); for (const y of [0.55, 0.98, 1.4]) for (const s of [-1, 1]) { const e = s * k.rnd(0.68, 0.85); k.add(tube([[X, y - 0.12, 0.41], [X + e * 0.4, y, 0.4], [X + e, y + 0.05, 0.38]], [0.04, 0.032, 0.012], 4), B); creeper(k, 0.62, 0.3, 14, (p) => p.move(X + e * 0.6, y + 0.16, 0.4)); if ((y * 10 + s) % 3 > 0.6) k.add(ico(0.075, 0).move(X + e * 0.7, y - 0.08, 0.47), { c: APPLE, lo: '#8a6428', vivid: true, noAo: true }); } }
  if (v === 4) k.add(weave(8, 7, (u, t) => { const q = t * 2.2 - 0.55, x = (u - 0.5) * 1.25 + 0.1, f = Math.sin(u * 13) * 0.03; return q < 0 ? [x, H + 0.13 + q * 1.4, -0.44 - f] : q < 0.42 ? [x, H + 0.13 + Math.sin((q / 0.42) * Math.PI) * 0.015, -0.42 + (q / 0.42) * 0.84] : [x * (1 + (q - 0.42) * 0.03), H + 0.13 - (q - 0.42), 0.43 + f * (q - 0.3) + 0.02]; }), linen());
  if (half) { const c = green(k, 0.5), i0 = k.g.tone.length; k.add(box(0.95, 1.2, 0.72, 0.13, 4).rough(0.05, 3, 5).move(0.6, -0.05, 0), k.leaf({ c, lo: mixHex(k.t.leafLo, k.t.leafA, 0.5), top: k.t.leafB, topAmt: 0.4, sway: 0, smooth: true })); calm(k.g, i0, 0.3); creeper(k, 0.9, 0.9, 26, (p) => p.move(0.6, 1.12, 0.36)); }
  if (v === 6) { const W = timber(k); for (const y of [0.75, 1.15]) k.add(box(2.05, 0.09, 0.06, 0).move(0, y, 0.02), W); for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.29; k.add(box(0.13, 0.95, 0.04, 0).move(x, 0.48, 0.07), W); k.add(box(0.09, 0.09, 0.04, 0).rotZ(0.785).move(x, 1.38, 0.07), W); } }
  if (v === 0 || v === 1) { if (v) hang(k, 0.5, H + 0.1, 0.4, 0.8, k.t.leafB); creeper(k, 1.0, 0.8, 24, (p) => p.move(v ? 0.35 : -0.5, H + 0.1, 0.38)); } finish(k, 1.4);
}
/** niedrige Fassung für den kameranahen Rand */
export function fieldKerb(k: Kit, v: number) {
  if (v === 2) { const i0 = k.g.tone.length; k.add(box(2.02, 0.7, 0.74, 0.13, 6).rough(0.05, 3.2, 4).move(0, -0.05, 0), k.leaf({ c: green(k, 0.45), lo: mixHex(k.t.leafLo, k.t.leafA, 0.5), top: k.t.leafB, topAmt: 0.4, sway: 0, smooth: true })); calm(k.g, i0, 0.3); creeper(k, 1.9, 0.5, 34, (p) => p.move(0, 0.66, 0.36)); creeper(k, 1.9, 0.55, 34, (p) => p.rotX(-1.571).move(0, 0.63, -0.26)); return; }
  k.masonry(2.05, 0.62, 0.6, k.stone({ topAmt: 0.45, c: shade(k.t.stone, 0.08) }), { bh: 0.31, bw: 0.62, jitter: 0.05 }); k.add(box(1.95, 0.55, 0.42, 0).move(0, -0.08, 0), k.stone({ c: k.t.stoneLo, topAmt: 0 })); if (!v) for (let i = 0; i < 3; i++) k.block(0.7, 0.13, 0.76, (i - 1) * 0.68, 0.6, 0, k.stone({ topAmt: 0.6, c: shade(k.t.stone, 0.16) }), { bevel: 0.04, rough: 0.03, ry: k.rnd(-0.06, 0.06) }); else { k.add(rock(0.24, 0.16, 0.2, 7, 1).move(0.5, 0.58, 0), k.stone({ topAmt: 0.6 })); creeper(k, 0.9, 0.5, 18, (p) => p.move(-0.4, 0.62, 0.32)); }
}
/** Pfeiler: 0 mit Steinkugel, 1 mit Pflanzschale, 2 niedrig */
export function fieldPost(k: Kit, v: number) {
  const S = (d = 0): Paint => k.stone({ c: shade(k.t.stone, d), topAmt: 0.35 }), h = v === 2 ? 1.05 : 1.75; k.block(0.92, 0.28, 0.92, 0, -0.06, 0, S(0.04), { bevel: 0.06 }); for (let i = 0, y = 0.2; y < h - 0.1; i++, y += 0.44) k.block(0.72 + (i % 2) * 0.05, 0.45, 0.72 + (i % 2) * 0.05, 0, y, 0, S(i % 2 ? 0.1 : 0.02), { bevel: 0.05, rough: 0.02, ry: k.rnd(-0.03, 0.03) }); k.block(0.94, 0.14, 0.94, 0, h, 0, S(0.16), { bevel: 0.05 });
  if (v === 0) k.add(lathe([[0.14, 0], [0.18, 0.05], [0.12, 0.12], [0.26, 0.3], [0.27, 0.44], [0.17, 0.58], [0.001, 0.64]], 9).move(0, h + 0.13, 0), S(0.08)); if (v === 1) { k.add(lathe([[0.16, 0], [0.12, 0.1], [0.3, 0.3], [0.36, 0.38], [0.3, 0.38]], 10, 0.05).move(0, h + 0.13, 0), S(0.12)); crown(k, 0, h + 0.66, 0, 0.42, 0.3, 8, 0.2, green(k, 0.7), 0.01, { core: false }); }
}
/** Hinter der Mauer: 0/1 Bauernhaus mit Schindeldach, 2 Scheune mit Heu, 3 Taubenturm */
export const plastered = (k: Kit): Paint => ({ c: '#d2c2a8', lo: '#8c7c88', surf: SURF.stone, vary: 0.1, edge: 0.25 });
export function framing(k: Kit, w: number, h: number, d: number) { const T = timber(k, { c: '#7c604a', lo: '#3c2f32' }); for (const x of [-w / 2, -w / 6, w / 6, w / 2]) k.add(box(0.2, h, 0.1, 0).move(x, 0, d / 2 + 0.02), T); for (const y of [0.05, h * 0.5, h - 0.18]) k.add(box(w + 0.15, 0.17, 0.11, 0).move(0, y, d / 2 + 0.02), T); for (const s of [-1, 1]) for (const z of [-d / 2, 0, d / 2]) k.add(box(0.1, h, 0.2, 0).move(s * (w / 2 + 0.02), 0, z), T); for (const x of [-w / 3, w / 3]) { for (const s of [-1, 1]) k.add(box(0.36, 0.78, 0.07, 0).move(x + s * 0.19, h * 0.5 + 0.2 - 0.05, d / 2 + 0.07), k.wood({ c: '#7c89a4', lo: '#3f465c' })); k.add(box(0.94, 0.1, 0.12, 0).move(x, h * 0.5 + 0.93, d / 2 + 0.06), T); } }
export function dovecote(k: Kit) {
  const S = plastered(k), h = 3.4; k.add(lathe([[1.15, -0.4], [1.08, 0.2], [0.98, h]], 12, 0, false).rough(0.03, 2, 3), S); k.add(lathe([[1.12, h - 0.06], [1.2, h], [1.12, h + 0.12]], 12, 0, false), timber(k)); k.add(lathe([[1.45, h - 0.02], [1.32, h + 0.18], [0.74, h + 0.92], [0.2, h + 1.6], [0, h + 1.8]], 12, 0.05).rough(0.05, 2, 6), k.wood({ c: '#9a8078', lo: '#5c4a54' })); k.add(lathe([[0.05, 0], [0.12, 0.08], [0, 0.3]], 6).move(0, h + 1.75, 0), k.metal());
  for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const a = -1.25 + i * 0.5 + r * 0.25, y = 1.7 + r * 0.7; k.add(box(0.2, 0.3, 0.06, 0).move(0, y, 1.04).rotY(a), { c: '#4a4058', lo: '#2f2740', vary: 0, edge: 0, noAo: true }); k.add(box(0.34, 0.06, 0.2, 0).move(0, y - 0.08, 1.12).rotY(a), timber(k)); }
  for (const [a, y] of [[0.0, 1.76], [0.75, 2.46], [-0.75, 1.76]] as const) k.add(ico(0.1, 0).scale(0.8, 0.9, 1.35).move(0, y + 0.08, 1.2).rotY(a), { c: '#eee6da', lo: '#a09cb4', noAo: true, vary: 0.04 });
}
export const hayloft = (k: Kit, y: number, z: number) => { k.add(ico(0.62, 1).scale(1.1, 0.7, 0.5).rough(0.09, 4, 2).move(0, y, z), { c: '#d4b36c', lo: '#80683f', surf: SURF.wood, vivid: true, vary: 0.25 }); };

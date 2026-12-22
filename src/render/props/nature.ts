import { type Move } from '../core/move';
import { blade, box, ico, lathe, Part, tube, type V3 } from '../geo/Part';
import { SURF } from '../geo/Geo';
import { noise3 } from '../core/noise';
import { frond, leafCap, leafString, mixHex, shadeFrom } from './foliage';
import { def, type Kit } from './kit';
import { barkPaint, rootFlare } from './natureTrees';
import './natureStone';

function deadTree(k: Kit, h: number, r: number, lean: number, depth = 2) {
  const s = k.v * 17 + 3, path: V3[] = [], n = 7, rad: number[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n; path.push([Math.sin(t * 2.4 + s) * 0.35 * t * h * 0.22 + lean * t * t, t * h * 0.55, (noise3(t * 3, s, 1) - 0.5) * h * 0.2 * t]); rad.push(r * (1 - t * 0.45) * (t < 0.12 ? 1.35 : 1)); }
  k.add(tube(path, rad, 9, 0.22, s), k.bark()); rootFlare(k, r * 1.5, 6, r * 4.5, h * 0.09); const top = path[n]!;
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + s, from = i < 2 ? top : path[n - i + 1]!; k.branch(from, [Math.sin(a) * 0.75, 0.75, Math.cos(a) * 0.75], h * k.rnd(0.24, 0.34), r * 0.5, depth, k.bark({ topAmt: 0.2 }), { gnarl: 1.1, up: 0.35, split: 2, sides: 5 }); }
}
def('tree_dead', 3, (k, v) => deadTree(k, 5.6 + v * 0.9, 0.3 + v * 0.05, [0.6, -0.5, 1.1][v]!), true);
def('charred_tree', 3, (k, v) => { const t = k.t, o = { ...t, bark: '#2a2220', barkLo: '#090706', moss: '#5a5250' }; k.t = o; deadTree(k, 4.6 + v * 0.8, 0.34, [0.3, -0.8, 0.9][v]!, 1); for (let i = 0; i < 6; i++) { const y = k.rnd(0.2, 2.2), a = k.rnd(0, 6.28); k.add(ico(0.12, 0).scale(0.5, 1.8, 0.3).rotY(a).move(Math.sin(a) * 0.3, y, Math.cos(a) * 0.3), k.glow('#ff5a18', 0.9, { flicker: true, move: { kind: 'shine', a: 0.5, d: 0.45, ph: i * 0.29 } })); } }, true);

def('stump', 2, (k, v) => { const p = lathe([[0.62, -0.05], [0.5, 0.18], [0.46, 0.5 + v * 0.3]], 11, 0.08); p.map((x, y, z) => [x, y > 0.3 ? y + noise3(x * 4, 1, z * 4, v) * 0.3 : y, z]); k.add(p, k.bark({ top: '#a8865a', topAmt: 0.9 })); rootFlare(k, 0.6, 6, 0.9, 0.35); for (let i = 0; i < 4; i++) k.add(box(0.07, k.rnd(0.2, 0.5), 0.05, 0.01).taper(0, 0.5, 1, 0.3).move(k.rnd(-0.35, 0.35), 0.5 + v * 0.3, k.rnd(-0.35, 0.35)), k.wood()); });
def('log', 2, (k, v) => {
  const L = 2.7 + v * 0.8, r = 0.42; k.add(tube([[-L / 2, r * 0.86, 0], [-L / 4, r * 0.98, 0.06], [0, r * 0.93, 0.02], [L / 4, r * 0.95, -0.06], [L / 2 - 0.15, r * 0.84, 0.03]], [r, r * 0.94, r * 0.9, r * 0.86, r * 0.74], 11, 0.13, v), barkPaint(k, { topAmt: 0.25 }));
  // Schnittfläche mit Jahresringen, anderes Ende gesplittert
  for (const [q, c] of [[0.92, '#c2a273'], [0.6, '#a5835a'], [0.3, '#cdb083']] as [number, string][]) k.add(tube([[-L / 2 - 0.02 - (1 - q) * 0.03, r * 0.86, 0], [-L / 2 + 0.05, r * 0.86, 0]], [r * q, r * q], 10, 0.05, 2), { c, lo: '#6b4f33', surf: SURF.plain, vary: 0.05 });
  for (let i = 0; i < 7; i++) { const a = i * 0.9; k.add(box(0.13, k.rnd(0.3, 0.6), 0.07, 0.015).taper(0, 0.6, 1, 0.15).rotZ(-1.57 + k.rnd(-0.15, 0.15)).move(L / 2 - 0.2, r * 0.84 + Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5), k.wood()); }
  k.branch([L * 0.18, r * 1.6, 0], [0.45, 0.8, 0.35], 0.75, 0.13, 1, barkPaint(k), { gnarl: 0.8, up: 0.3, split: 2 });
  // Moospolster hängen über den Stamm, Trittpilze an der Vorderseite
  for (let i = 0; i < 2 + v; i++) k.add(leafCap(0.42, 0.13, 10, 0.12, i + v * 3).scale(1.25, 1, 0.95).move(-L * 0.32 + i * L * 0.27, r * 1.72, 0.02), k.leaf({ c: mixHex(k.t.moss, k.t.leafB, 0.45), smooth: true, sway: 0, y0: 0.2, y1: 0.8 }));
  for (let i = 0; i < 5; i++) k.add(lathe([[0.03, -0.02], [0.17, 0.02], [0.13, 0.06], [0, 0.08]], 8, 0, false).scale(k.rnd(0.7, 1.2)).move(-L * 0.42 + i * 0.24, r * (0.75 + (i % 2) * 0.4), r * (0.9 - (i % 2) * 0.12)), { c: '#e2c9a0', lo: '#6b4a34', vary: 0.08, edge: 0.7, surf: SURF.plain });
});
def('fern', 3, (k, v) => { const n = 8 + v; for (let i = 0; i < n; i++) { const inner = i % 3 === 0, i0 = k.g.tone.length; k.add(frond(k.rnd(0.72, 0.94) * (inner ? 0.68 : 1), 0.16, inner ? 1.35 : k.rnd(1.75, 2.1), 5).rotY((i / n) * 6.283 + k.rnd(-0.18, 0.18)), k.leaf({ c: mixHex(k.t.leafA, k.t.leafB, inner ? 0.55 : 0.25), y0: -0.35, y1: 0.42, sway: 0.05, smooth: true })); shadeFrom(k.g, i0, (x, _y, z) => 0.55 + 0.7 * Math.min(1, Math.hypot(x, z) / 0.5)); } });
def('mushroom_glow', 3, (k, v) => {
  const c = k.t.glow, dark = mixHex(c, '#101430', 0.2);
  for (let i = 0; i < 4 + v; i++) { const a = i * 2.2, d = i ? k.rnd(0.24, 0.6) : 0, h = i ? k.rnd(0.16, 0.42) : 0.6 + v * 0.1, r = h * k.rnd(0.5, 0.62), x = Math.sin(a) * d, z = Math.cos(a) * d, lx = k.rnd(-0.08, 0.08), big = i < 3, sd = big ? 10 : 7, tz = k.rnd(-0.2, 0.2);
    k.add(tube([[x, -0.03, z], [x + lx * 0.4, h * 0.5, z], [x + lx, h, z]], [r * 0.26, r * 0.17, r * 0.2], 6), { c: '#d6d8cc', lo: '#4a5a66', surf: SURF.plain });
    // Hut: farbige Kuppel mit Falten, darunter leuchtender Lamellenrand
    const at = (p: Part) => p.rotZ(tz).move(x + lx, h, z); k.add(at(lathe([[r, -r * 0.1], [r * 0.93, r * 0.16], [r * 0.62, r * 0.46], [r * 0.2, r * 0.72], [0, r * 0.76]], sd, 0.07, false)), { c: dark, lo: '#0c1836', vivid: true, glow: 0.3, vary: 0.05, edge: 0.5, smooth: big, surf: SURF.plain, y0: h - r * 0.7, y1: h + r * 0.5 });
    k.add(at(lathe([[r * 0.15, 0], [r * 0.9, -r * 0.16], [r * 1.06, -r * 0.12], [r * 0.99, r * 0.0]], sd, 0.07, false)), k.glow(c, 0.95, { move: { kind: 'shine', a: 0.55, d: 0.5, ph: i * 0.31 } })); if (big) for (let q = 0; q < 5; q++) { const b = q * 2.4 + i, e = r * (0.3 + (q % 3) * 0.17), y = r * (0.76 - (e / r) ** 2 * 0.62); k.add(at(lathe([[r * 0.085, 0], [r * 0.05, r * 0.05], [0, r * 0.055]], 5, 0, false).move(Math.sin(b) * e, y, Math.cos(b) * e)), { c: '#f2f6ee', vivid: true, vary: 0, edge: 0, noAo: true }); } }
  k.sparks(4, 0, 0.35, 0, { r: 0.55, h: 1, c, slow: true });
});
def('roots', 3, (k, v) => {
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + v * 0.7, big = i < 3, x = k.rnd(-0.35, 0.35), z = k.rnd(-0.35, 0.35), l = k.rnd(1, 1.5) * (big ? 1.25 : 0.9), h = k.rnd(0.22, 0.42) * (big ? 1.2 : 0.8), bend = k.rnd(-0.9, 0.9), path: V3[] = [], rad: number[] = [];
    for (let j = 0; j <= 7; j++) { const t = j / 7, b = a + bend * t, y = -0.12 + Math.sin(Math.min(1, t * 1.12) * 3.1416) ** 0.8 * h * (1 - t * 0.35) + Math.sin(t * 9 + i) * 0.035; path.push([x + Math.sin(b) * l * t, t === 1 ? -0.14 : y, z + Math.cos(b) * l * t]); rad.push((big ? 0.19 : 0.12) * (1 - t * 0.72)); }
    k.add(tube(path, rad, big ? 7 : 5, 0.22, i), barkPaint(k, { topAmt: 0.55 })); }
});
def('reeds', 3, (k, v) => { const p = new Part(); for (let i = 0; i < 18 + v * 3; i++) { const a = i * 2.4, d = 0.05 + Math.sqrt(i) * 0.11, b = blade(k.rnd(0.75, 1.35), 0.1, k.rnd(0.35, 0.95), 3, 0.15); p.add(b.rotY(a + k.rnd(-0.5, 0.5)).move(Math.sin(a) * d, -0.08, Math.cos(a) * d)); } k.add(p, k.leaf({ c: mixHex(k.t.leafA, k.t.leafB, 0.7), y0: -0.5, y1: 1, sway: 0.07, smooth: true })); for (let i = 0; i < 4 + v; i++) { const a = i * 1.9 + v, x = Math.sin(a) * 0.3, z = Math.cos(a) * 0.3, h = k.rnd(1.1, 1.55), q = k.rnd(-0.12, 0.12); k.add(tube([[x, 0, z], [x + q, h, z]], [0.022, 0.016], 3), k.leaf({ c: k.t.leafB, y0: -2, sway: 0.07 })); k.add(tube([[x + q, h, z], [x + q, h + 0.05, z], [x + q, h + 0.27, z], [x + q, h + 0.31, z]], [0.02, 0.062, 0.058, 0.02], 6), { c: '#96683c', lo: '#4a2f18', sway: 0.07, surf: SURF.plain }); } });
/** Dornenhecke: überkreuzte dunkle Ruten mit fahlen Stacheln, hüfthoch und dicht. Sie sperrt, also darf sie nicht im Gras verschwinden. */
def('thorns', 3, (k, v) => {
  const cane = k.bark({ c: '#86586e', lo: '#241430', topAmt: 0, edge: 0.95, vary: 0.12 }), sharp = new Part(), bend: Move = { kind: 'hang', a: (_, y) => 0.045 * Math.max(0, y) ** 1.5, d: 0.8 };
  k.add(leafCap(0.5, 0.3, 12, 0.12, v + 40).move(0, 0.04, 0), k.leaf({ c: '#453548', lo: '#140d1c', smooth: true, sway: 0, y0: 0, y1: 0.7 }));
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4 + v * 0.9, b = a + 3.14 + k.rnd(-0.7, 0.7), h = k.rnd(0.84, 1.08) * (i < 5 ? 1 : 0.66), r = 0.46, path: V3[] = [];
    for (let j = 0; j <= 6; j++) { const t = j / 6, q = Math.sin(t * 3.14) ** 0.7, w = 0.16 * Math.sin(t * 6.283) * (i % 2 ? 1 : -1); path.push([Math.sin(a) * r * (1 - t) + Math.sin(b) * r * t + Math.cos(a) * w, q * h - 0.08, Math.cos(a) * r * (1 - t) + Math.cos(b) * r * t - Math.sin(a) * w]); }
    k.add(tube(path, [0.095, 0.085, 0.075, 0.065, 0.055, 0.04, 0.02].map((q) => q * (i < 5 ? 1 : 0.8)), 6, 0.2, i), { ...cane, move: bend });
    for (let j = 1; j < 6; j++) { const [x, y, z] = path[j]!, s = k.rnd(0.22, 0.36); sharp.add(lathe([[0.055, 0], [0.032, s * 0.5], [0, s]], 4, 0, false).rotX(k.rnd(0.3, 1.1)).rotY(i * 1.7 + j * 2.4).move(x, y, z)); }
  }
  k.add(sharp, { c: k.t.bone, lo: '#6a4a4e', vary: 0.1, edge: 0.6, surf: SURF.plain, move: bend });
});
def('vines', 2, (k, v) => { for (let i = 0; i < 6; i++) { const a = i * 1.05 + v, l = k.rnd(0.9, 1.7), pts: V3[] = []; for (let j = 0; j <= 4; j++) { const t = j / 4; pts.push([Math.sin(a + t * 1.4) * l * t, 0.05 + Math.sin(t * 6 + i) * 0.06, Math.cos(a + t * 1.4) * l * t]); } const move: Move = { kind: 'hang', a: (x, _, z) => 0.075 * Math.min(1, Math.hypot(x, z) / 0.9), ph: (x, _, z) => i * 0.17 + Math.hypot(x, z) * 0.3, d: 1.3 }; /* flach am Boden: nur seitliches Ziehen ist von oben zu sehen */ k.add(tube(pts, [0.05, 0.045, 0.035, 0.025, 0.01], 4, 0.2, i), k.bark({ move })); k.add(leafString(pts, 0.2, 0.26, () => k.r.next(), 0.15), k.leaf({ sway: 0, y0: -0.1, y1: 0.2, move })); } });

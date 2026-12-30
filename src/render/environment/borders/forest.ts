import type { Steps } from '../../figures/core/tables';
import type { Kit } from '../../props/kit';
import { ExtraDefs } from '../../props';
import { Part, tube, type V3 } from '../../geo/Part';
import { SURF } from '../../geo/Geo';
import type { RegionId } from '../../../contracts/ids';
import { SOLID } from '../../../contracts/ids';
import { fbm2, noise3 } from '../../core/noise';
import { contours, Spacing, type BorderKit } from './common';
import { buildDesert } from './desert';
import { mixHex, pineSkirt, pineTier, shadeFrom } from '../../props/foliage';
import { barkPaint, crown, leafLow } from '../../props/natureTrees';
import { snowHeap, snowPaint, snowSkirt } from './shapes';

// Sparsame Bäume für die hinteren Reihen: je Baum eine geschlossene Großform mit hellem Saum, 200–400 Dreiecke.
// bf_* stehen am weitesten hinten: weniger Teile, heller und näher am Dunst, damit der Wald in die Tiefe staffelt statt zuzulaufen.
function trunk(k: Kit, h: number, r: number, bend: number) {
  const s = k.v * 11 + 2, P: V3[] = []; for (let i = 0; i <= 4; i++) { const t = i / 4; P.push([Math.sin(t * 2.2 + s) * bend * t, t * h - 0.15, Math.cos(t * 1.9 + s) * bend * t]); }
  k.add(tube(P, [r * 1.55, r, r * 0.8, r * 0.62, r * 0.4], 6, 0.2, s), barkPaint(k)); for (let i = 0; i < 4; i++) { const a = i * 1.57 + s; k.add(tube([[Math.sin(a) * r * 0.7, 0.45, Math.cos(a) * r * 0.7], [Math.sin(a) * r * 2, 0.1, Math.cos(a) * r * 2], [Math.sin(a) * r * 3.6, -0.12, Math.cos(a) * r * 3.6]], [r * 0.5, r * 0.36, r * 0.1], 4), barkPaint(k)); } return P;
}
/** Laubton der hinteren Reihen; far mischt Dunst ein, der zur Hälfte aus dem Laub des Gebiets kommt: Rein violettgrau läse sich der Wald als Fels */
const green = (k: Kit, i: number, far = false) => { const c = mixHex(k.t.leafA, k.t.leafB, [0, 0.22, 0.38][i % 3]!); return far ? mixHex(c, mixHex('#9a94ac', k.t.leafB, 0.55), 0.26) : c; };
function pine(k: Kit, v: number, far: boolean) {
  const snow = k.t.id === 'frostcrown', h = [7.4, 8.8, 6.4, 9.8][v]!, L = 5 + (v % 2), R = [2.05, 1.95, 2.15, 2.1][v]!; if (!far) trunk(k, h * 0.4, 0.22, 0.12);
  for (let l = 0; l < L; l++) { const t = l / (L - 1), y = h * (0.24 + 0.68 * t ** 0.92), len = (R * (1 - t) ** 0.85 + 0.5) * 1.06, i0 = k.g.tone.length, x = k.rnd(-0.08, 0.08), c = green(k, l % 2, far);
    k.add((far ? pineSkirt(len, Math.round(15 - t * 6), 0.74 - t * 0.1, l * 7 + v * 3 + 50) : pineTier(len, Math.round(7 - t * 3), 0.72 - t * 0.1, l * 7 + v * 3 + 50)).rotY(l * 1.3).move(x, y, 0), k.leaf({ c, lo: far ? c : leafLow(k), top: snow ? k.t.moss : far ? c : k.t.leafB, topAmt: snow ? (far ? 0.28 : 0.12) : 0.25, smooth: true, y0: y - len * 1.6, y1: y + 0.2, sway: 0.014, glow: far ? 0.11 : 0.09 })); shadeFrom(k.g, i0, (a, _b, c) => { const q = Math.min(1, Math.hypot(a - x, c) / len), w = Math.atan2(a - x, c); return (0.7 + 0.6 * q ** 1.6) * ((far ? 0.74 : 0.84) + (far ? 0.5 : 0.34) * noise3(Math.sin(w) * 2.6, Math.cos(w) * 2.6, l + v * 9, 61)); });
    if (snow && !far) { /* Schneelast: runde Lappen auf den Zweigen, der dunkle Saum bleibt darunter sichtbar */ const i1 = k.g.tone.length; k.add(snowSkirt(len * 0.86, Math.round(6 - t * 2), 0.66 - t * 0.08, l * 5 + v * 7 + 11).move(x, y + len * 0.13, 0), snowPaint(k, { y0: y - len * 1.2, y1: y + 0.1, sway: 0.014 })); shadeFrom(k.g, i1, (a, _b, c) => 0.86 + 0.3 * Math.min(1, Math.hypot(a - x, c) / len)); } }
}
/** Laubballen je Spielart: Winkel, Abstand und Höhe über dem Stammende, Halbmesser (alles in R). Klar abgesetzt, damit dazwischen Schatten steht. */
const BALLS: number[][][] = [
  [[0.4, 0.1, 0.78, 0.8], [1.9, 0.86, 0.2, 0.68], [4.1, 0.82, 0.32, 0.7], [5.7, 0.9, -0.12, 0.56]],
  [[2.6, 0.2, 0.84, 0.78], [0.5, 0.98, 0.3, 0.7], [3.4, 0.95, 0.06, 0.66], [4.9, 0.8, 0.4, 0.58]],
  [[5, 0.12, 0.74, 0.82], [2.9, 0.88, 0.24, 0.7], [0.9, 0.84, 0.02, 0.62], [4.2, 0.92, -0.06, 0.56]],
  [[1.2, 0.16, 0.86, 0.76], [3.9, 0.9, 0.36, 0.7], [5.8, 0.9, 0.1, 0.66], [2.4, 0.86, -0.04, 0.58]],
];
function broad(k: Kit, v: number, far: boolean) {
  const h = [5.4, 6.4, 5, 7][v]!, P = trunk(k, h * 0.62, 0.3, 0.45), [x, y, z] = P[4]!, R = [1.55, 1.8, 1.45, 1.7][v]!, balls = BALLS[v]!.slice(0, far ? 3 : 4);
  balls.forEach(([a, d, up, r], i) => {
    const X = x + Math.sin(a!) * d! * R, Z = z + Math.cos(a!) * d! * R, Y = y + (up! - (far ? 0.34 : 0)) * R /* hinten trägt kein Ast, die Krone sitzt tiefer */, rx = r! * R, ry = rx * 0.7, i0 = k.g.tone.length;
    if (i && !far) k.add(tube([[x * 0.7, y * 0.7, z * 0.7], [(x + X) / 2, (y * 0.8 + Y) / 2, (z + Z) / 2], [X, Y, Z]], [0.13, 0.1, 0.05], 4), barkPaint(k));
    crown(k, X, Y, Z, rx, ry, 12, far ? 0.46 : 0.27, green(k, v + i, far), 0.012, { core: !i && !far, floor: far ? 0.44 : 0.4, lift: 0.1 });
    // Licht oben, dunkel unten: Jeder Ballen steht für sich
    shadeFrom(k.g, i0, (_x, py) => 0.62 + 0.62 * Math.min(1, Math.max(0, (py - Y + ry * 0.7) / (ry * 1.5))));
  });
}
ExtraDefs.bt_pine = { n: 4, tall: true, build: (k, v) => pine(k, v, false) };
ExtraDefs.bt_broad = { n: 4, tall: true, build: (k, v) => broad(k, v, false) };
ExtraDefs.bf_pine = { n: 3, tall: true, build: (k, v) => pine(k, v, true) };
ExtraDefs.bf_broad = { n: 3, tall: true, build: (k, v) => broad(k, v, true) };
const FAR: Record<string, string> = { bt_pine: 'bf_pine', bt_broad: 'bf_broad' };
/** kahler Baum mit krallenden Ästen */
ExtraDefs.bt_bare = { n: 4, tall: true, build(k, v) {
  const h = [5.4, 6.6, 4.6, 7.4][v]!, P = trunk(k, h * 0.6, 0.27, 0.7); for (let i = 0; i < 5; i++) { const q = P[4 - (i % 3)]!, a = i * 1.31 + v; k.branch(q, [Math.sin(a) * 0.95, 0.5, Math.cos(a) * 0.95], h * k.rnd(0.24, 0.36), 0.14, 1, k.bark({ topAmt: 0.15 }), { gnarl: 1.2, up: 0.45, split: 2, sides: 4 }); }
} };
/** Gestrüppwall: schließt die Lücke zwischen erster Baumreihe und Weg */
ExtraDefs.bt_thicket = { n: 4, build(k, v) {
  if (k.t.id === 'frostcrown' || k.t.id === 'lightsands') { // kahles Gestrüpp, vom Schnee niedergedrückt
    for (let i = 0; i < 7; i++) { const a = i * 0.95 + v, l = k.rnd(0.7, 1.25), sx = Math.sin(a), cz = Math.cos(a) * 0.7; k.add(tube([[sx * 0.12, -0.1, cz * 0.12], [sx * l * 0.4, l * 0.62, cz * l * 0.4], [sx * l * 0.95, l * k.rnd(0.35, 0.8), cz * l * 0.95]], [0.05, 0.036, 0.01], 4, 0.2, i), k.bark({ topAmt: 1 })); }
    snowHeap(k, 0, 0, 0.72, 0.4, v + 5); snowHeap(k, v % 2 ? 0.55 : -0.5, 0.1, 0.42, 0.66, v + 9); return;
  }
  const bare = k.t.id === 'ashlands' || k.t.id === 'citadel' || k.t.id === 'valtheris'; for (let i = 0; i < (bare ? 1 : 3); i++) { const x = bare ? 0.3 : (i - 1) * 0.66 + k.rnd(-0.12, 0.12), r = k.rnd(0.44, 0.62); crown(k, x, r * 0.55, k.rnd(-0.28, 0.28), r, r * 0.72, 12, 0.24, green(k, i + v), 0.02, { core: false }); }
  for (let i = 0; i < (bare ? 4 : 2); i++) { const a = i * 1.7 + v, l = k.rnd(0.7, 1.3); k.add(tube([[k.rnd(-0.5, 0.5), -0.1, 0], [Math.sin(a) * l * 0.5, l * 0.6, Math.cos(a) * l * 0.4], [Math.sin(a) * l, l * k.rnd(0.35, 0.8), Math.cos(a) * l * 0.8]], [0.055, 0.04, 0.012], 4, 0.2, i), k.bark()); }
} };
/** Schneewehe */
ExtraDefs.bt_drift = { n: 3, build(k, v) { snowHeap(k, 0, 0, 1.15, [0.5, 0.62, 0.42][v]!, v + 51, 0, 0.7); snowHeap(k, v % 2 ? -0.8 : 0.85, 0.2, 0.7, 0.3, v + 57); if (v !== 1) k.add(tube([[0.2, 0.1, 0.1], [0.42, 0.72, 0.2], [0.8, 1.05, 0.1]], [0.05, 0.035, 0.01], 4, 0.2, v), k.bark({ topAmt: 1 })); } };
/** bemooster Erdwall mit Wurzelwerk an der Waldkante */
ExtraDefs.bt_bank = { n: 3, build(k, v) {
  const p = new Part(), nx = 7, W = 2.9; const prof: [number, number][] = [[0.75, -0.12], [0.55, 0.22], [0.2, 0.42], [-0.5, 0.45], [-1.1, 0.05]];
  for (const [z, y] of prof) for (let i = 0; i <= nx; i++) { const t = i / nx, e = 1 - Math.abs(2 * t - 1) ** 3 * 0.9, q = noise3(t * 4, z * 2, v, 5) - 0.5; p.vert((t - 0.5) * W, y * e + (y > 0 ? q * 0.18 : -0.05), z * (0.6 + 0.4 * e) + q * 0.35); }
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; p.quad(a, a + 1, a + nx + 2, a + nx + 1); } k.add(p, { c: k.t.bark, lo: k.t.barkLo, top: k.t.id === 'ashlands' ? k.t.rock : k.t.id === 'frostcrown' ? k.t.moss : k.t.leafB, topAmt: k.t.id === 'frostcrown' ? 1 : 0.75, y0: -0.3, y1: 0.4, edge: 0.4, surf: k.t.id === 'frostcrown' ? SURF.leaf : SURF.stone });
  for (let i = 0; i < 5; i++) { const x = k.rnd(-1.2, 1.2), l = k.rnd(0.5, 0.9), s = k.rnd(-0.4, 0.4); k.add(tube([[x, 0.42, -0.1], [x + s * 0.4, 0.36, 0.42], [x + s, 0.1, 0.6 + l * 0.25], [x + s * 1.6, -0.12, 0.7 + l * 0.6]], [0.075, 0.08, 0.06, 0.02], 5, 0.25, i), k.bark()); }
} };

type W = readonly { w: number; v: string }[];
const w = (o: Record<string, number>): W => Object.entries(o).map(([v, q]) => ({ v, w: q }));
interface Mix { front: W; back: W; low: W; /** Dichtefaktor Unterholz */ under: number; /** Baumabstand vorn */ gap: number }
const MIX: Record<RegionId, Mix> = {
  woods: { front: w({ tree_pine: 3, tree_twisted: 1.7, tree_dead: 1, tree_giant: 0.15, bt_broad: 2, bt_pine: 2 }), back: w({ bt_pine: 5, bt_broad: 3.4, bt_bare: 0.8 }), low: w({ bush: 3, fern: 4, roots: 1.2, rock: 1.4, bt_thicket: 4, stump: 0.4, mushroom_glow: 0.4 }), under: 1, gap: 1.75 },
  hub: { front: w({ tree_pine: 3, tree_twisted: 1.6, bt_broad: 2.4, bt_pine: 1 }), back: w({ bt_pine: 3, bt_broad: 4 }), low: w({ bush: 4, fern: 3, rock: 1, bt_thicket: 4, stump: 0.7, log: 0.4 }), under: 0.9, gap: 1.85 },
  valtheris: { front: w({ tree_dead: 4, tree_twisted: 0.5, bt_bare: 2 }), back: w({ bt_bare: 6, bt_broad: 1.6 }), low: w({ bush: 1, roots: 2, rock: 2.4, bt_thicket: 3, stump: 1, rubble: 0.7 }), under: 0.65, gap: 2 },
  sanctum: { front: w({ tree_twisted: 2, tree_dead: 1, bt_broad: 2.5 }), back: w({ bt_broad: 5, bt_bare: 1.4 }), low: w({ fern: 4, bush: 2, roots: 2, rock: 1.6, bt_thicket: 3, mushroom_glow: 0.7, vines: 0.8 }), under: 0.9, gap: 1.9 },
  mistsea: { front: w({ tree_twisted: 2, tree_dead: 1, bt_broad: 2.5 }), back: w({ bt_broad: 5, bt_bare: 1.4 }), low: w({ fern: 4, bush: 2, roots: 2, rock: 1.6, bt_thicket: 3, mushroom_glow: 0.7, vines: 0.8 }), under: 0.9, gap: 1.9 },
  ashlands: { front: w({ charred_tree: 5, tree_dead: 1.5 }), back: w({ bt_bare: 1 }), low: w({ rock: 3, roots: 1.6, bt_thicket: 2, stump: 1.2, obsidian: 0.6 }), under: 0.6, gap: 2.1 },
  citadel: { front: w({ tree_dead: 3, tree_twisted: 0.8, bt_bare: 2 }), back: w({ bt_bare: 5, bt_broad: 1.5 }), low: w({ rock: 2.5, roots: 2, bt_thicket: 3, crystal_violet: 0.35 }), under: 0.65, gap: 2 },
  skychain: { front: w({ tree_dead: 3, tree_twisted: 0.8, bt_bare: 2 }), back: w({ bt_bare: 5, bt_broad: 1.5 }), low: w({ rock: 2.5, roots: 2, bt_thicket: 3, crystal_violet: 0.35 }), under: 0.65, gap: 2 },
  morningland: { front: w({ apple_tree: 0.7, bm_orchard: 3.4, bt_broad: 1.4 }), back: w({ bm_orchard: 3, bt_broad: 3.4, bm_poplar: 1.2 }), low: w({ bush: 3, bm_hedge: 1.6, bt_thicket: 2.4, rock: 0.5, wheat: 0.6 }), under: 0.7, gap: 1.9 },
  // unter der Stadt wächst nichts: nur Wurzeln und Geröll
  undercity: { front: w({ rock: 3, stump: 1 }), back: w({ rock: 1 }), low: w({ rock: 3, roots: 2 }), under: 0.2, gap: 2.2 },
  frostcrown: { front: w({ tree_pine: 1.6, bt_pine: 4, tree_dead: 0.8, bt_bare: 0.6 }), back: w({ bt_pine: 7, bt_bare: 0.8 }), low: w({ bt_drift: 4, rock: 2, bt_thicket: 2.4, stump: 0.7, log: 0.3 }), under: 0.8, gap: 1.85 },
  /* baut desert.ts */ lightsands: { front: w({ tree_dead: 2 }), back: w({ bd_needle: 1 }), low: w({ rock: 3, bt_drift: 2 }), under: 0.4, gap: 2.4 },
};

/** Gestaffelter Wald: Erdwall und Unterholz am Rand, erste Baumreihe ab 1,4 m, dahinter dichter und höher. */
export function* buildForest(b: BorderKit): Steps {
  if (b.c.theme.id === 'lightsands') return buildDesert(b, contours(b.c, 0.08), SOLID.forest, true);
  const { c, r } = b, F = SOLID.forest, m = MIX[c.theme.id], q = c.q.detail, trees = new Spacing(3), low = new Spacing(2);
  // Waldsaum: Büschel in Gruppen, damit die Kante atmet
  yield* b.scattering(b.cells(F, 0.1, 1.6), low, () => 0.72, (0.25 + 0.6 * q) * m.under, (x, z) => { const g = fbm2(x * 0.16, z * 0.16, 2, 31); if (g > 0.05) b.place('bt_bank', x, z, { rot: b.facing(x, z) + r.range(-0.25, 0.25), scale: r.range(0.75, 1.1) }); else if (g > -0.28 || r.chance(0.3)) b.place(r.weighted(m.low), x, z, { scale: r.range(0.8, 1.2) }); else return false; return true; }, 0.4);
  yield* b.scattering(b.cells(F, 1.4, 3), trees, () => m.gap * 0.5 + 0.32, 0.8, (x, z, s) => { if (s < 1.4 || b.headroom(x, z) < 7) return false; b.place(r.weighted(m.front), x, z, { scale: r.range(0.78, 0.98), tx: r.range(-0.05, 0.05), tz: r.range(-0.05, 0.05) }); return true; }, 1);
  yield* b.scattering(b.cells(F, 3, 11.5), trees, (s) => 0.98 + s * 0.045, 0.35 + 0.5 * q, (x, z, s) => { const room = b.headroom(x, z); if (room < 5.5) { if (r.chance(0.5)) return false; b.place(r.weighted(m.low), x, z, { scale: r.range(1, 1.5) }); return true; } const kind = r.weighted(m.back); b.place(s > 5 ? FAR[kind] ?? kind : kind, x, z, { scale: Math.min(1, room / 8) * (r.range(0.82, 1.08) + s * 0.028), sy: Math.min(1, room / 8.5) * (r.range(0.85, 1.12) + s * 0.03), tx: r.range(-0.06, 0.06), tz: r.range(-0.06, 0.06) }); return true; }, 1);
  yield* b.scattering(b.cells(F, 1.6, 5), low, () => 0.95, 0.4 * q * m.under, (x, z) => { if (!trees.free(x, z, 0.1)) return false; b.place(r.weighted(m.low), x, z, { scale: r.range(0.9, 1.4) }); return true; });
}

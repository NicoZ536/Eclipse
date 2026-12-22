import type { Kit } from '../../props/kit';
import { ExtraDefs } from '../../props';
import { Part, tube, type V3 } from '../../geo/Part';
import { SURF } from '../../geo/Geo';
import type { RegionId } from '../../../contracts/ids';
import { SOLID } from '../../../contracts/ids';
import { fbm2, noise3 } from '../../core/noise';
import { Spacing, type BorderKit } from './common';
import { mixHex, pineTier, shadeFrom } from '../../props/foliage';

// Sparsame Bäume für die hinteren Reihen: Silhouette aus gestaffelten Zackenschirmen, 250–500 Dreiecke.
function trunk(k: Kit, h: number, r: number, bend: number) {
  const s = k.v * 11 + 2, P: V3[] = []; for (let i = 0; i <= 4; i++) { const t = i / 4; P.push([Math.sin(t * 2.2 + s) * bend * t, t * h - 0.15, Math.cos(t * 1.9 + s) * bend * t]); }
  k.add(tube(P, [r * 1.55, r, r * 0.8, r * 0.62, r * 0.4], 6, 0.2, s), k.bark()); for (let i = 0; i < 4; i++) { const a = i * 1.57 + s; k.add(tube([[Math.sin(a) * r * 0.7, 0.45, Math.cos(a) * r * 0.7], [Math.sin(a) * r * 2, 0.1, Math.cos(a) * r * 2], [Math.sin(a) * r * 3.6, -0.12, Math.cos(a) * r * 3.6]], [r * 0.5, r * 0.36, r * 0.1], 4), k.bark()); } return P;
}
/** Laubton der hinteren Reihen: dunkler als vorn, damit der Wald in die Tiefe sinkt */
const green = (k: Kit, i: number) => mixHex(k.t.leafA, k.t.leafB, [0, 0.22, 0.38][i % 3]!);
ExtraDefs.bt_pine = { n: 4, tall: true, build(k, v) {
  const h = [7.4, 8.8, 6.4, 9.8][v]!, L = 5 + (v % 2), R = [2.05, 1.95, 2.15, 2.1][v]!; trunk(k, h * 0.4, 0.22, 0.12);
  for (let l = 0; l < L; l++) { const t = l / (L - 1), y = h * (0.24 + 0.68 * t ** 0.92), len = R * (1 - t) ** 0.85 + 0.5, i0 = k.g.tone.length, x = k.rnd(-0.08, 0.08);
    k.add(pineTier(len, Math.round(7 - t * 3), 0.72 - t * 0.1, l * 7 + v * 3 + 50).rotY(l * 1.3).move(x, y, 0), k.leaf({ c: green(k, l % 2), top: k.t.leafB, topAmt: 0.25, smooth: true, y0: y - len * 1.6, y1: y + 0.2, sway: 0.014 })); shadeFrom(k.g, i0, (a, _b, c) => 0.36 + 0.95 * Math.min(1, Math.hypot(a - x, c) / len) ** 1.2); }
} };
ExtraDefs.bt_broad = { n: 4, tall: true, build(k, v) {
  const h = [5.4, 6.4, 5, 7][v]!, P = trunk(k, h * 0.62, 0.3, 0.45), [x, y, z] = P[4]!, R = [1.55, 1.8, 1.45, 1.7][v]!; const i0 = k.g.tone.length; k.clump(x, y + R * 0.5, z, R, R * 0.74, 28, 0.38, k.leaf({ c: green(k, v), sway: 0.012 }));
  for (let i = 0; i < 2; i++) { const a = i * 2.7 + v * 1.3, d = R * 0.95, X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d, Y = y + R * (i ? -0.12 : 0.12); k.add(tube([[x * 0.7, y * 0.7, z * 0.7], [(x + X) / 2, (y * 0.8 + Y) / 2, (z + Z) / 2], [X, Y, Z]], [0.13, 0.1, 0.05], 4), k.bark()); k.clump(X, Y, Z, R * 0.66, R * 0.44, 12, 0.4, k.leaf({ c: green(k, v + i + 1), sway: 0.012 }), false); }
  // Lichtflecken statt einer leeren Kuppe
  shadeFrom(k.g, i0, (px, py, pz) => 0.66 + 0.5 * noise3(px * 1.5, py * 1.5, pz * 1.5, v + 60));
} };
/** kahler Baum mit krallenden Ästen */
ExtraDefs.bt_bare = { n: 4, tall: true, build(k, v) {
  const h = [5.4, 6.6, 4.6, 7.4][v]!, P = trunk(k, h * 0.6, 0.27, 0.7); for (let i = 0; i < 5; i++) { const q = P[4 - (i % 3)]!, a = i * 1.31 + v; k.branch(q, [Math.sin(a) * 0.95, 0.5, Math.cos(a) * 0.95], h * k.rnd(0.24, 0.36), 0.14, 1, k.bark({ topAmt: 0.15 }), { gnarl: 1.2, up: 0.45, split: 2, sides: 4 }); }
} };
/** Gestrüppwall: schließt die Lücke zwischen erster Baumreihe und Weg */
ExtraDefs.bt_thicket = { n: 4, build(k, v) {
  const bare = k.t.id === 'ashlands' || k.t.id === 'citadel' || k.t.id === 'valtheris'; for (let i = 0; i < (bare ? 1 : 3); i++) { const x = bare ? 0.3 : (i - 1) * 0.66 + k.rnd(-0.12, 0.12), r = k.rnd(0.44, 0.62); k.clump(x, r * 0.55, k.rnd(-0.28, 0.28), r, r * 0.72, 12, 0.24, k.leaf({ c: green(k, i + v), sway: 0.02 }), false); }
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + v, l = k.rnd(0.7, 1.3); k.add(tube([[k.rnd(-0.5, 0.5), -0.1, 0], [Math.sin(a) * l * 0.5, l * 0.6, Math.cos(a) * l * 0.4], [Math.sin(a) * l, l * k.rnd(0.35, 0.8), Math.cos(a) * l * 0.8]], [0.055, 0.04, 0.012], 4, 0.2, i), k.bark()); }
} };
/** bemooster Erdwall mit Wurzelwerk an der Waldkante */
ExtraDefs.bt_bank = { n: 3, build(k, v) {
  const p = new Part(), nx = 7, W = 2.9; const prof: [number, number][] = [[0.75, -0.12], [0.55, 0.22], [0.2, 0.42], [-0.5, 0.45], [-1.1, 0.05]];
  for (const [z, y] of prof) for (let i = 0; i <= nx; i++) { const t = i / nx, e = 1 - Math.abs(2 * t - 1) ** 3 * 0.9, q = noise3(t * 4, z * 2, v, 5) - 0.5; p.vert((t - 0.5) * W, y * e + (y > 0 ? q * 0.18 : -0.05), z * (0.6 + 0.4 * e) + q * 0.35); }
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; p.quad(a, a + 1, a + nx + 2, a + nx + 1); } k.add(p, { c: k.t.bark, lo: k.t.barkLo, top: k.t.id === 'ashlands' ? k.t.rock : k.t.leafB, topAmt: 0.75, y0: -0.3, y1: 0.4, edge: 0.4, surf: SURF.stone });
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
  ashlands: { front: w({ charred_tree: 5, tree_dead: 1.5 }), back: w({ bt_bare: 1 }), low: w({ rock: 3, roots: 1.6, bt_thicket: 2, stump: 1.2, obsidian: 0.6 }), under: 0.6, gap: 2.1 },
  citadel: { front: w({ tree_dead: 3, tree_twisted: 0.8, bt_bare: 2 }), back: w({ bt_bare: 5, bt_broad: 1.5 }), low: w({ rock: 2.5, roots: 2, bt_thicket: 3, crystal_violet: 0.35 }), under: 0.65, gap: 2 },
};

/** Gestaffelter Wald: Erdwall und Unterholz am Rand, erste Baumreihe ab 1,4 m, dahinter dichter und höher. */
export function buildForest(b: BorderKit) {
  const { c, r } = b, F = SOLID.forest, m = MIX[c.theme.id], q = c.q.detail, trees = new Spacing(3), low = new Spacing(2);
  // Waldsaum: Büschel in Gruppen, damit die Kante atmet
  b.scatter(b.cells(F, 0.1, 1.6), low, () => 0.72, (0.25 + 0.6 * q) * m.under, (x, z) => { const g = fbm2(x * 0.16, z * 0.16, 2, 31); if (g > 0.05) b.place('bt_bank', x, z, { rot: b.facing(x, z) + r.range(-0.25, 0.25), scale: r.range(0.75, 1.1) }); else if (g > -0.28 || r.chance(0.3)) b.place(r.weighted(m.low), x, z, { scale: r.range(0.8, 1.2) }); else return false; return true; }, 0.4);
  b.scatter(b.cells(F, 1.4, 3), trees, () => m.gap * 0.5 + 0.32, 0.8, (x, z, s) => { if (s < 1.4 || b.headroom(x, z) < 7) return false; b.place(r.weighted(m.front), x, z, { scale: r.range(0.78, 0.98), tx: r.range(-0.05, 0.05), tz: r.range(-0.05, 0.05) }); return true; }, 1);
  b.scatter(b.cells(F, 3, 11.5), trees, (s) => 0.98 + s * 0.045, 0.35 + 0.5 * q, (x, z, s) => { const room = b.headroom(x, z); if (room < 5.5) { if (r.chance(0.5)) return false; b.place(r.weighted(m.low), x, z, { scale: r.range(1, 1.5) }); return true; } b.place(r.weighted(m.back), x, z, { scale: Math.min(1, room / 8) * (r.range(0.82, 1.08) + s * 0.028), sy: Math.min(1, room / 8.5) * (r.range(0.85, 1.12) + s * 0.03), tx: r.range(-0.06, 0.06), tz: r.range(-0.06, 0.06) }); return true; }, 1);
  b.scatter(b.cells(F, 1.6, 5), low, () => 0.95, 0.4 * q * m.under, (x, z) => { if (!trees.free(x, z, 0.1)) return false; b.place(r.weighted(m.low), x, z, { scale: r.range(0.9, 1.4) }); return true; });
}

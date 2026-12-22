import { SURF } from '../../geo/Geo';
import { ico, lathe, tube, type V3 } from '../../geo/Part';
import type { Kit } from '../kit';
import { barrel, beam, coals, dais, DYE, fire, group, ivy, palette, pole, post, shield, slab, stack, standard, tinted, weaponRack, weeds, threshold, type Pal } from './parts';
import { shingles, spun } from './surface';

const STRAW = { c: '#d8bc78', lo: '#8a6c38', surf: SURF.leaf, vary: 0.3, edge: 0.2 };
/** Trainingspuppe: Strohleib mit Schnürung, Querarm, Helm und Schild */
function dummy(k: Kit, x: number, z: number, ry: number, pal: Pal, v: number, kind: number) {
  group(k, { x, z, ry, rz: v ? 0 : 0.42 }, (q) => {
    post(q, 0, 0, -0.1, 1.95, 0.15, pal.wood); for (const s of [-1, 1]) { beam(q, [s * 0.42, 0.02, 0], [0, 0.42, 0], 0.1, 0.1, pal.woodD); beam(q, [0, 0.02, s * 0.42], [0, 0.42, 0], 0.1, 0.1, pal.woodD); } beam(q, [-0.75, 1.42, 0], [0.75, v ? 1.42 : 1.2, 0], 0.13, 0.13, pal.wood);
    q.add(lathe([[0.2, 0.5], [0.31, 0.62], [0.27, 0.95], [0.35, 1.3], [0.3, 1.52], [0.1, 1.6]], 9, 0.06).rough(0.03, 5, kind), STRAW); for (const y of [0.68, 1.02, 1.36]) q.add(lathe([[0.3 + (y > 1.2 ? 0.05 : 0), y], [0.32 + (y > 1.2 ? 0.05 : 0), y + 0.07]], 9, 0, false), pal.rope); for (const s of [-1, 1]) q.add(tube([[s * 0.3, 1.42, 0], [s * 0.68, v ? 1.42 : 1.42 - s * 0.08, 0]], [0.14, 0.11], 7), STRAW);
    if (v || kind) q.add(ico(0.21, 1).scale(1, 1.15, 1).move(0, 1.84, 0), { ...pal.canvas, smooth: true }); if (v > 1) { q.add(lathe([[0.25, 1.84], [0.25, 1.98], [0.16, 2.12], [0, 2.18]], 9), pal.iron); if (v > 2) q.add(lathe([[0.265, 1.82], [0.27, 1.9]], 9, 0, false), pal.gold); if (kind === 1 || v > 2) q.add(ico(0.1, 0).scale(0.5, 1.6, 2.2).move(0, 2.22, -0.04), tinted(DYE.slate, '#2c3142', SURF.cloth)); shield(q, 0.55, 1.36, 0.16, 0.34, v > 2 ? DYE.slate : DYE.umber, pal, 0, v > 2); }
  });
}
/** Zielscheibe auf Dreibein mit steckenden Pfeilen */
function target(k: Kit, x: number, z: number, ry: number, pal: Pal, v: number, y = 1.15) {
  group(k, { x, z, ry }, (q) => {
    for (const s of [-1, 1]) beam(q, [s * 0.45, 0, 0.15], [s * 0.1, y + 0.75, -0.1], 0.09, 0.09, pal.wood); beam(q, [0, 0, -0.7], [0, y + 0.6, -0.12], 0.09, 0.09, pal.wood);
    [[0.62, 0.16, '#cbb07a'], [0.5, 0.18, v ? '#6a5848' : '#80705e'], [0.35, 0.2, '#cfc4a6'], [0.18, 0.22, v ? '#6a5848' : '#80705e']].forEach(([r, d, c], i) => { q.add(lathe([[r as number, 0], [r as number, d as number], [0.001, (d as number) + 0.01]], 14, 0, false).rotX(Math.PI / 2 - 0.14).move(0, y, -0.06), i ? tinted(c as string, '#6a4a34', SURF.cloth) : STRAW); });
    for (let i = 0; i < (v > 0 ? 3 : 1); i++) { const a: V3 = [k.rnd(-0.26, 0.26), y + k.rnd(-0.24, 0.26), 0.14]; q.add(tube([a, [a[0] + 0.03, a[1] + 0.1, a[2] + 0.62]], [0.022, 0.022], 3), pal.wood); q.add(lathe([[0.07, 0], [0.02, 0.16]], 4).rotX(Math.PI / 2).move(a[0] + 0.03, a[1] + 0.1, a[2] + 0.5), tinted('#e6dcc4', '#8a7a5a', SURF.cloth)); }
  });
}
/** Eckturm mit Feuerschale oder Spitzhelm */
function bastion(k: Kit, x: number, z: number, pal: Pal, v: number) {
  const tile = tinted(DYE.shingle, '#362c28'); stack(k, pal.stone, { x, z, y0: 0, y1: 2.35, w: 0.98, d: 0.98, w1: 0.86, d1: 0.86, rows: 4, len: 0.7, depth: 0.07 }); slab(k, 1.16, 0.34, 1.16, x, 0, z, pal.stoneB, { bevel: 0.06 }); slab(k, 1.12, 0.2, 1.12, x, 2.35, z, pal.trim, { bevel: 0.05 });
  if (v > 2) { for (const s of [-1, 1]) for (const q of [-1, 1]) post(k, x + s * 0.38, z + q * 0.38, 2.55, 3.3, 0.12, pal.wood); const f = spun(1.0, (t) => [0.88 * (1 - t / 1.75), t * 0.86], x, 3.3, z); shingles(k, f, tile, { u: [0, 6.2832], v: [0, 1.7], rows: 4, len: 0.42, taper: (t) => Math.max(0.35, 1 - t / 1.9), round: true, lift: 0.08 }); k.add(lathe([[0.08, 0], [0.15, 0.1], [0.04, 0.22], [0, 0.55]], 6).move(x, 4.62, z), pal.gold); }
  k.add(lathe([[0.16, 0], [0.3, 0.14], [0.36, 0.26], [0.26, 0.22]], 8).move(x, 2.55, z), v > 2 ? pal.gold : pal.iron); coals(k, x, 2.82, z, 0.3, 0.3, 1, 4); fire(k, x, 2.8, z, v > 2 ? 0.32 : 0.4, '#ff8428');
}

export function buildTraining(k: Kit, v: number) {
  const pal = palette(k, v), R = 2.78, sq = 0.86, zc = -0.05, lapis = ['#6a6a72', '#5e6472', DYE.slate, '#4a5672'][v]!;
  threshold(k, 0, 3.5, 0, 'sword', pal, v);
  // ---- Sandplatz mit Steineinfassung und Kreislinien
  dais(k, 2.9, 0.16, -0.03, v > 1 ? pal.trim : pal.stoneB, 22, { sq, z: zc + 0.05, inner: 2.45, miss: [0.4, 0.15, 0, 0][v], tilt: v ? 0.015 : 0.04 }); k.add(lathe([[2.5, 0.02], [2.46, 0.09], [1.6, 0.1], [0.01, 0.1]], 22, 0, false).scale(1, 1, sq).rough(v ? 0.015 : 0.04, 1.6, 4).move(0, 0, zc + 0.05), { c: ['#8f8672', '#b09c78', '#c9b286', '#d8c090'][v]!, lo: '#8a7552', vary: 0.05 });
  if (v > 1) { for (const r of v > 2 ? [1.7, 1.52] : [1.6]) k.add(tube(Array.from({ length: 25 }, (_, i) => [Math.sin(i * 0.2618) * r, 0.12, Math.cos(i * 0.2618) * r * sq + zc + 0.1] as V3), [0.035], 3), v > 2 ? pal.gold : pal.trim); }
  // ---- Palisade im Rücken: zugespitzte Stämme, Querhölzer, Seilbindung
  const n = 19, a0 = v > 1 ? 2.05 : 1.6, a1 = 6.2832 - a0, P = (a: number, r = R): [number, number] => [Math.sin(a) * r, Math.cos(a) * r * sq + zc], hs: number[] = [];
  for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / (n - 1), [x, z] = P(a), tall = v > 2 ? 0.35 * Math.sin((i / (n - 1)) * Math.PI) : 0, h = [k.rnd(0.9, 2.0), k.rnd(1.75, 2.05), k.rnd(2.1, 2.3), k.rnd(2.3, 2.42) + tall][v]!, r = k.rnd(0.19, 0.225); hs.push(h); if (!v && k.r.chance(0.32)) continue; if (v === 1 && i === 5) continue; const lean = v ? k.rnd(-0.04, 0.04) : k.rnd(-0.28, 0.28); k.add(lathe([[r * 1.06, -0.1], [r, h * 0.5], [r * 0.94, h - 0.34], [r * 0.25, h], [0, h + 0.02]], 7).rotZ(lean).rotX(v ? 0 : k.rnd(-0.2, 0.2)).move(x, 0, z), i % 3 ? { ...pal.plank, lo: '#6a543e' } : pal.wood); if (v > 2) k.add(lathe([[r * 1.05, h - 0.5], [r * 1.06, h - 0.36]], 7, 0, false).move(x, 0, z), pal.gold); }
  if (v) for (const y of v > 1 ? [0.75, 1.62] : [1.1]) for (let i = 0; i < 6; i++) { const A = P(a0 + ((a1 - a0) * i) / 6, R - 0.24), B = P(a0 + ((a1 - a0) * (i + 1)) / 6, R - 0.24); beam(k, [A[0], y + k.rnd(-0.03, 0.03), A[1]], [B[0], y, B[1]], 0.1, 0.17, pal.plank); if (v > 1) for (const Q of [A]) k.add(lathe([[0.13, -0.13], [0.15, 0], [0.13, 0.13]], 6, 0, false).move(Q[0], y, Q[1]), v > 2 ? pal.iron : pal.rope); }
  // ---- Übungsgerät
  dummy(k, -0.75, -0.35, 0.3, pal, v, 0); if (v) dummy(k, 0.85, -0.6, -0.15, pal, v, 1); target(k, v ? 1.75 : 1.4, v > 1 ? -1.0 : -0.9, -0.5, pal, v, 1.15); if (v > 1) target(k, -1.75, -1.05, 0.55, pal, v, 1.3);
  if (v) weaponRack(k, v > 1 ? -1.55 : -1.9, 0.08, v > 1 ? 0.75 : 0.1, 0.75, 1.25, v > 1 ? 5 : 3, pal, { gold: v > 2, shield: v > 1 ? lapis : undefined });
  if (v > 1) { bastion(k, -2.45, -0.5, pal, v); if (v > 2) bastion(k, 2.45, -0.5, pal, v); else barrel(k, 2.35, 0.6, pal, { fill: { c: '#7f8fa0', lo: '#6a7a8c', vivid: true }, open: true }); }
  // ---- Banner und Wappen
  const top = P(Math.PI, R - 0.05); if (v === 1) { standard(k, 0, top[1] - 0.1, 3.4, 0, lapis, null, pal, { torn: true }); weeds(k, 6, 2.6, 3, 0.4); slab(k, 0.6, 0.45, 0.4, 1.9, 0.05, 0.8, pal.plank, { ry: 0.4 }); }
  if (v > 1) { shield(k, 0, v > 2 ? 2.55 : 2.1, top[1] + 0.3, v > 2 ? 0.72 : 0.52, lapis, pal, -0.12); const len = v > 2 ? 1.5 : 1.15; for (const s of [-1, 1]) { group(k, { x: 0, y: v > 2 ? 2.5 : 2.05, z: top[1] + 0.22, rz: s * 0.85 }, (q) => { slab(q, 0.12, len, 0.05, 0, 0, 0, v > 2 ? { ...pal.iron, c: '#c4ccd8' } : pal.iron); q.add(ico(0.1, 0).scale(0.6, 1.8, 0.3).move(0, len, 0), pal.iron); }); const a = Math.PI + s * 0.52, Q = P(a, R - 0.1); standard(k, Q[0], Q[1], v > 2 ? 4.5 : 3.6, 0, lapis, v > 2 ? 'swords' : null, pal, { w: v > 2 ? 0.85 : 0.68, len: v > 2 ? 1.75 : 1.4 }); } }
  if (v > 2) { pole(k, [0, 0.1, -1.05], [0, 0.32, -1.05], 0.5, pal.trim, 0.46, 10); }
  if (!v) { beam(k, [-1.6, 0.18, 1.4], [0.3, 0.2, 1.75], 0.3, 0.3, pal.wood); beam(k, [1.2, 0.15, 0.9], [2.4, 0.18, 0.1], 0.26, 0.26, pal.woodD); slab(k, 0.9, 0.1, 0.12, 0.5, 0.12, 0.7, pal.iron, { ry: 0.8 }); ivy(k, -1.6, 1.4, -1.9, 1.2); ivy(k, 1.9, 1.3, -1.6, 1.1); for (const [x, z] of [[-2.2, -1.1], [1.0, -2.2], [2.4, 0.9]] as const) k.clump(x, 0.35, z, 0.55, 0.42, 14, 0.32, k.leaf({ c: '#7d9060', lo: '#37452c' })); weeds(k, 20, 0.6, 2.8); }
}

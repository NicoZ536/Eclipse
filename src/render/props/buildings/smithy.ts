import { glint, rise, type Move } from '../../core/move';
import { SURF } from '../../geo/Geo';
import { ico, lathe, Part, plate, tube } from '../../geo/Part';
import type { Kit } from '../kit';
import { bannerRow, frameWall, yard } from './walls';
import { banner, barrel, beam, coals, DYE, emblem, fire, gable, group, ivy, lantern, palette, pole, post, shield, slab, stack, tinted, weaponRack, weeds, threshold, type Pal } from './parts';
import { awning } from './surface';

/** Amboss auf Klotz */
function anvil(k: Kit, x: number, z: number, pal: Pal, v: number) {
  const top = v > 2 ? { ...pal.iron, c: '#a4aebe' } : pal.iron;
  k.add(lathe([[0.4, 0], [0.36, 0.22], [0.38, 0.52]], 9, 0.06).move(x, 0, z), pal.wood); if (v > 1) k.add(lathe([[0.41, 0.34], [0.41, 0.44]], 9, 0, false).move(x, 0, z), v > 2 ? pal.gold : pal.iron);
  group(k, { x, y: v ? 0.5 : 0.42, z, ry: 0.5, rz: v ? 0 : 0.22 }, (q) => { q.add(plate([[-0.28, 0], [0.28, 0], [0.2, 0.12], [0.13, 0.2], [0.17, 0.3], [0.42, 0.36], [0.42, 0.54], [-0.36, 0.54], [-0.8, 0.5], [-0.84, 0.46], [-0.38, 0.34], [-0.15, 0.28], [-0.13, 0.2], [-0.2, 0.12]], 0.32, 0.04), top); });
}
/** Blasebalg, bläst nach -x */
function bellows(k: Kit, x: number, z: number, pal: Pal) {
  group(k, { x, y: 0.7, z, ry: 0.15 }, (q) => {
    /* pumpt langsam: obere Platte und Balg heben sich vom Gelenk aus */ const pump: Move = { kind: 'hover', a: (x, y) => 0.055 * Math.max(0, x + 0.75) * Math.min(1, Math.max(0, y / 0.35)), d: 1.5 }; const wing = (y: number, r: number) => q.add(plate([[-0.75, -0.1], [-0.1, -0.38], [0.5, -0.4], [0.72, 0], [0.5, 0.4], [-0.1, 0.38], [-0.75, 0.1]], 0.08, 0.02).rotX(-Math.PI / 2).rotZ(r).move(0, y, 0), y ? { ...pal.wood, move: pump } : pal.wood); wing(0, 0); wing(0.4, 0.3);
    const p = new Part(); for (let i = 0; i < 3; i++) { const t = (i + 0.5) / 3, g = lathe([[0.34, 0], [0.43, 0.05], [0.34, 0.1]], 8, 0, false).scale(1.35, 1, 0.95).rotZ(0.3 * t).move(0.1, 0.03 + t * 0.32, 0); p.add(g); } q.add(p, { c: '#7d6450', lo: '#3f3026', surf: SURF.cloth, move: pump }); pole(q, [-0.7, 0.05, 0], [-1.2, -0.02, 0], 0.08, pal.iron, 0.05); beam(q, [0.6, 0.62, 0], [1.05, 0.78, 0], 0.07, 0.07, { ...pal.wood, move: pump });
    for (const s of [-1, 1]) post(q, 0.35, s * 0.3, -0.7, 0, 0.09, pal.woodD); post(q, -0.55, 0, -0.7, 0, 0.09, pal.woodD);
  });
}
function trough(k: Kit, x: number, z: number, ry: number, pal: Pal, water: boolean) {
  group(k, { x, z, ry }, (q) => { for (const s of [-1, 1]) { slab(q, 1.3, 0.42, 0.1, 0, 0.12, s * 0.27, pal.plank, { rx: s * 0.12 }); slab(q, 0.1, 0.42, 0.56, s * 0.6, 0.12, 0, pal.plank); beam(q, [s * 0.42, 0, 0.34], [s * 0.42, 0.6, 0.36], 0.09, 0.07, pal.iron); } slab(q, 1.2, 0.1, 0.5, 0, 0.1, 0, pal.woodD); if (water) slab(q, 1.14, 0.03, 0.5, 0, 0.42, 0, { c: '#7a8c9c', lo: '#7a8c9c', vivid: true, gloss: 1, vary: 0.03, move: glint(0.3) }); });
}
/** dunkelbraune Schindeln, je Stufe satter */
const ROOF = ['#72695f', '#6a5e52', '#605246', DYE.shingle];

export function buildSmithy(k: Kit, v: number) {
  const pal = palette(k, v), tile = tinted(ROOF[v]!, '#372c26', SURF.wood), fx = -1.45, fz = -1.15, top = [2.7, 4.2, 4.9, 5.5][v]!;
  yard(k, pal, v, 2.95, 2.35); threshold(k, 1.2, 3.4, 0, 'anvil', pal, v);
  // ---- Esse: Herdblock, Rückwand, Haube, Schornstein
  stack(k, pal.stoneB, { x: fx, z: fz, y0: 0, y1: 1.02, w: 2.3, d: 1.9, rows: 2, len: 0.8, depth: 0.08, hole: (s, u, y) => s === 0 && Math.abs(u) < 0.45 && y < 0.5 });
  slab(k, 0.75, 0.62, 0.1, fx, 0, fz + 0.72, v > 0 ? k.glow('#b03a10', 0.9, { flicker: true, move: rise(0.4, 0.9, 0.9) }) : { c: '#4a4442', lo: '#1c1a1c' });
  slab(k, 2.42, 0.14, 0.34, fx, 1.0, fz + 0.86, pal.trim); for (const s of [-1, 1]) slab(k, 0.32, 0.14, 1.6, fx + s * 1.06, 1.0, fz - 0.05, pal.trim);
  slab(k, 1.9, 0.08, 1.5, fx, 0.96, fz, { c: '#6a5f5a', lo: '#3a3230' }); coals(k, fx, 1.08, fz + 0.18, 1.55, 1.05, [0, 0.45, 0.8, 0.95][v]!, 20); if (v > 1) fire(k, fx, 1.12, fz + 0.1, v > 2 ? 0.62 : 0.46, '#ff7a20');
  stack(k, pal.stone, { x: fx, z: fz - 0.62, y0: 1.02, y1: 2.2, w: 2.2, d: 0.62, rows: 2, len: 0.8, depth: 0.08 }); for (const s of [-1, 1]) stack(k, pal.trim, { x: fx + s * 0.95, z: fz + 0.42, y0: 1.12, y1: 2.12, w: 0.3, d: 0.3, rows: 3, len: 0.5, depth: 0.03 });
  slab(k, 2.36, 0.2, 1.6, fx, 2.1, fz - 0.12, pal.trim, { bevel: 0.05 });
  const broke = v ? undefined : (s: number, u: number) => 1.1 + Math.sin(u * 4 + s * 2) * 0.45;
  stack(k, pal.stone, { x: fx, z: fz - 0.12, y0: 2.3, y1: Math.min(top, 3.45), w: 2.15, d: 1.4, w1: v ? 1.05 : 1.7, d1: v ? 0.95 : 1.2, rows: 2, len: 0.7, depth: 0.09, top: broke });
  if (v) {
    stack(k, pal.stone, { x: fx, z: fz - 0.12, y0: 3.45, y1: top, w: 1.02, d: 0.92, w1: 0.9, d1: 0.84, rows: Math.round((top - 3.45) / 0.48), len: 0.72, depth: 0.07 }); slab(k, 1.2, 0.18, 1.12, fx, top, fz - 0.12, pal.trim, { bevel: 0.05 });
    if (v > 1) for (const s of [-1, 1]) slab(k, 0.2, 0.36, 0.86, fx + s * 0.44, top + 0.18, fz - 0.12, pal.stoneB); if (v > 1) slab(k, 1.25, 0.1, 1.12, fx, top + 0.54, fz - 0.12, pal.trim, { rz: 0.05 });
    slab(k, 0.62, 0.06, 0.56, fx, top + 0.17, fz - 0.12, v > 1 ? k.glow('#ff6a1e', 0.9, { flicker: true }) : { c: '#4a4442', lo: '#2a2626' });
    k.smoke(fx, top + (v > 1 ? 0.38 : 0.25), fz + (v > 1 ? 0.5 : -0.12), [0, 1.6, 2, 2.4][v]!, 0.1); /* ab Stufe 2 deckt eine Platte den Schornstein: Der Rauch quillt vorn aus dem Schlitz */
    if (v === 1) beam(k, [fx + 0.62, 2.35, fz + 0.55], [fx + 0.5, 3.9, fz + 0.4], 0.12, 0.1, pal.wood);
    if (v > 1) for (const y of [3.7, 4.55]) for (const s of [0, 1, 2, 3]) { const a = (s * Math.PI) / 2, w = s % 2 ? 0.98 : 1.1, d = s % 2 ? 0.56 : 0.52; slab(k, w + 0.06, 0.1, 0.06, fx + Math.sin(a) * d, y, fz - 0.12 + Math.cos(a) * d, v > 2 ? pal.gold : pal.iron, { ry: a }); }
  } else { k.debris(9, 0.9, pal.stoneB, 0.18, 0.42, fx + 0.2, fz + 1.9); }
  // ---- Werkstatt rechts: Fachwerk-Rückwand, Pfosten, Dach
  const rx = 1.2, ry = [2.9, 3.35, 3.55, 3.75][v]!, ps = pal.wood;
  frameWall(k, pal, v, -0.25, 2.65, -2.2, 2.25, 0.36); post(k, 2.62, 0.95, 0, v ? 2.35 : 1.5, 0.22, ps, v ? 0 : 0.16); post(k, 2.62, -0.7, 0, 2.45, 0.2, ps); post(k, -0.15, 0.95, 0, v ? 2.35 : 2.1, 0.22, ps, v ? 0 : -0.1);
  if (v) { beam(k, [-0.45, 2.4, 0.95], [2.95, 2.4, 0.95], 0.2, 0.24, ps); beam(k, [2.62, 1.55, 0.95], [2.0, 2.32, 0.95], 0.12, 0.12, pal.woodD); beam(k, [-0.15, 1.55, 0.95], [0.45, 2.32, 0.95], 0.12, 0.12, pal.woodD); } else { beam(k, [0.2, 0.15, 1.5], [2.5, 1.35, 0.6], 0.2, 0.22, ps); beam(k, [1.2, 0.1, 0.4], [1.9, 2.2, -1.6], 0.14, 0.16, ps); }
  gable(k, { x: rx, y: ry, z: -0.9, w: 3.5, front: [2.1, v ? 1.05 : 0.95], back: [1.6, 1.05], sag: [0.34, 0.2, 0.1, 0.06][v]!, rows: 5, len: 0.5, lift: 0.11, miss: [0.3, 0.05, 0, 0][v]!, jag: [0.35, 0.22, 0.12, 0.08][v]!, round: v > 2, hole: v ? undefined : (s, u, t) => (s === 0 ? u + t * 1.2 > -0.2 : u > 0.6 && t > 0.3) }, tile, v > 2 ? pal.woodD : pal.wood, { ridge: v > 2 ? pal.gold : undefined });
  if (v === 1) awning(k, [1.0, 3.15, -0.35], [2.2, 3.1, -0.35], [0.9, 2.68, 0.7], [2.25, 2.6, 0.7], 3, pal.canvas, { ...pal.canvas, c: '#b8a888' }, { sag: 0, hang: 0.2 });
  // ---- Werkbank und Gerät
  if (v) { slab(k, 1.5, 0.12, 0.62, 1.75, 0.82, 0.15, pal.plank); for (const s of [-1, 1]) post(k, 1.75 + s * 0.62, 0.15, 0, 0.82, 0.14, pal.woodD); slab(k, 0.5, 0.08, 0.1, 1.5, 0.94, 0.2, pal.iron, { ry: 0.6 }); beam(k, [1.9, 0.98, 0.35], [2.25, 0.98, -0.05], 0.06, 0.06, pal.wood); slab(k, 0.16, 0.16, 0.3, 2.2, 0.94, 0, pal.iron, { ry: -0.8 }); }
  anvil(k, 0.15, 1.75, pal, v); if (v > 1) { group(k, { x: 0.2, y: 1.06, z: 1.72, ry: 0.4 }, (q) => slab(q, 0.62, 0.05, 0.1, 0, 0, 0, q.glow('#ff8a2a', 1))); }
  if (v) { bellows(k, 0.42, 0.05, pal); trough(k, -1.7, 1.35, 0.12, pal, true); } else { trough(k, -1.6, 1.7, 0.5, pal, false); ivy(k, -0.5, 2.3, -0.1, 1.3); ivy(k, -2.62, 2.4, -0.4, 1.7); ivy(k, -2.4, 2.7, -0.35, 1.2); k.clump(-2.5, 0.35, 0.3, 0.5, 0.4, 14, 0.3, k.leaf({ c: '#7d9060', lo: '#37452c' })); k.clump(2.5, 2.35, -1.8, 0.55, 0.35, 14, 0.3, k.leaf({ c: '#7d9060', lo: '#37452c' })); weeds(k, 13, 1.6, 3); }
  if (v === 1) { barrel(k, 2.35, 1.75, pal); weeds(k, 5, 2.3, 3, 0.4); }
  if (v >= 2) { barrel(k, 2.5, 1.65, pal, { fill: { c: '#4a4646', lo: '#2a2626' }, open: true }); weaponRack(k, -2.45, 0, 0.35, 0.35, 0.95, v > 2 ? 4 : 3, pal, { glow: v > 2 ? '#ff9a3a' : undefined, gold: v > 2 }); lantern(k, 2.62, 2.2, 1.18, pal); }
  if (v === 2) { lantern(k, -0.15, 2.2, 1.18, pal); banner(k, 1.25, 2.3, 1.12, 0, 0.62, 0.95, DYE.soot, 'hammer', pal, { bar: false }); }
  if (v > 2) {
    // Zwerchgiebel mit goldenem Hammer, darunter der Durchgang
    group(k, { x: rx, z: 0.75, ry: -Math.PI / 2 }, (q) => gable(q, { x: 0.1, y: 3.75, z: 0, w: 1.9, front: [1.15, 1.0], back: [1.15, 1.0], sag: 0.04, rows: 3, len: 0.48, lift: 0.11, jag: 0.08, round: true }, tile, pal.woodD, { ridge: pal.gold, rafters: false, ends: [1] }));
    k.add(plate([[-0.98, 0], [0.98, 0], [0, 0.86]], 0.12, 0.02).move(rx, 2.68, 1.68), { ...pal.canvas, c: '#e6d9b8' }); k.add(emblem('hammer').scale(0.78).rotZ(-0.7).move(rx, 2.98, 1.78), pal.gold); beam(k, [rx - 1.2, 2.62, 1.68], [rx + 1.2, 2.62, 1.68], 0.18, 0.2, pal.wood); for (const s of [-1, 1]) { post(k, rx + s * 1.05, 1.55, 0, 2.6, 0.2, pal.wood); slab(k, 0.36, 0.3, 0.36, rx + s * 1.05, 0, 1.55, pal.trim, { bevel: 0.05 }); lantern(k, rx + s * 1.05, 2.5, 1.78, pal, true, 1.05); }
    k.add(lathe([[0.05, 0], [0.14, 0.12], [0.04, 0.26], [0, 0.62]], 6).move(rx, 3.78, 1.72), pal.gold); shield(k, fx, 2.72, fz + 0.72, 0.42, DYE.soot, pal, -0.28);
    bannerRow(k, [[-2.72, 1.55, 0.5], [2.78, -0.2, 1.3]], 3.6, DYE.soot, 'hammer', pal);
    // Glutrinne vom Herd zur Gussform
    k.add(tube([[fx + 0.3, 0.98, fz + 1.05], [fx + 0.42, 0.55, fz + 1.35], [fx + 0.45, 0.3, fz + 1.75]], [0.1, 0.09, 0.09], 5), k.glow('#ffa030', 1, { flicker: true, move: { kind: 'shine', a: 0.6, d: 0.9, ph: (_x, y) => -y } })); slab(k, 0.9, 0.22, 0.5, fx + 0.45, 0.02, fz + 2.0, pal.stoneB, { bevel: 0.05 }); slab(k, 0.66, 0.05, 0.24, fx + 0.45, 0.22, fz + 2.0, k.glow('#ff9a2a', 1, { flicker: true })); k.add(ico(0.16, 0).move(fx, 1.34, fz + 0.2), k.glow('#ffe9a8', 1));
  }
}

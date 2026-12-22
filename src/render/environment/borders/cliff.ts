import type { Kit } from '../../props/kit';
import { ExtraDefs } from '../../props';
import { rock } from '../../geo/Part';
import { SOLID } from '../../../contracts/ids';
import { fbm2, noise2 } from '../../core/noise';
import { along, runsOf, Spacing, type BorderKit, type Contour } from './common';
import { boulder, hexColumn, shade, strata, type Layer } from './shapes';

/** Gemeinsame Schichthöhen: Bänke laufen dadurch über Modulgrenzen hinweg weiter. */
const BEDS: [number, number, number][] = [[-0.5, 0.42, 0.3], [0.42, 0.62, 0.02], [0.62, 1.34, 0.2], [1.34, 1.5, -0.12], [1.5, 2.2, 0.12], [2.2, 2.36, 0.24], [2.36, 2.95, -0.1], [2.95, 3.4, -0.32]];
function cliffLayers(k: Kit, beds: number, lean: number): Layer[] {
  return BEDS.slice(0, beds).map(([y0, y1, off], i) => { const thin = y1 - y0 < 0.25, last = i === beds - 1; return { y0, y1, off: off - y0 * lean, w: 1 - i * 0.02, paint: k.rock({ c: shade(k.t.rock, thin ? -0.3 : i % 4 === 0 ? 0.12 : 0.02), topAmt: last ? k.t.mossAmt : k.t.mossAmt * 0.55, edge: 0.7, vary: 0.26 }) }; });
}
/** Basaltorgel für die Aschelande */
function basalt(k: Kit, w: number, h: number, seed: number) {
  const r = 0.34, dx = r * 1.74, dz = r * 1.5, nx = Math.round(w / dx);
  for (let j = 0; j < 4; j++) for (let i = 0; i < nx; i++) {
    const x = (i - (nx - 1) / 2 + (j % 2) * 0.5) * dx, z = 0.35 - j * dz - (Math.abs(x) / w) ** 2 * 2, n = noise2(x * 0.9 + seed, j * 0.8, 4), y = h * (0.28 + 0.24 * j) * (0.6 + n * 0.8); if (j === 0 && n < 0.35) continue;
    k.add(hexColumn(r * 1.02, Math.min(h * 1.12, y), seed * 9 + j * 31 + i).move(x, 0, z), k.rock({ c: shade(k.t.rock, (n - 0.5) * 0.4), topAmt: 0.35, vary: 0.1, edge: 0.6 }));
  }
}
ExtraDefs.bc_wall = { n: 6, tall: true, build(k, v) {
  const beds = [8, 7, 7, 8, 5, 5][v]!, w = v > 3 ? 2.9 : 3.3; if (k.t.id === 'ashlands') basalt(k, w, [3.5, 3, 2.8, 3.6, 2, 1.7][v]!, v * 7 + 1);
  else { const s = v * 13 + 4; strata(k, cliffLayers(k, beds, 0.13), { w, depth: 1.7, bow: 0.5, amp: 0.4, seed: s, block: [0.85, 1.9], top: (x, i) => (i >= beds - 2 ? Math.max(0, noise2(x * 1.1 + s, i, 7) - 0.45) * 1.1 : 0) }); }
  // Absturzschutt am Fuß
  for (let i = 0; i < 4; i++) boulder(k, k.rnd(-1.4, 1.4), 0, k.rnd(0.35, 0.85), k.rnd(0.16, 0.36), v * 10 + i, k.rock({ topAmt: 0.3 }));
  if (v % 3 === 0 && k.t.leafB && k.t.id !== 'ashlands' && k.t.id !== 'citadel') { k.vine(-0.7, BEDS[beds - 1]![1] - 0.05, 0.3, 1.5, k.leaf({ sway: 0, c: k.t.leafB })); k.vine(-0.45, BEDS[beds - 1]![1] - 0.1, 0.34, 1, k.leaf({ sway: 0, c: k.t.leafA })); k.vine(0.9, BEDS[beds - 1]![1] - 0.1, 0.16, 1.2, k.leaf({ sway: 0 })); }
} };
/** Felsnadeln und freistehende Schichttürme für den oberen Rand */
ExtraDefs.bc_crag = { n: 3, tall: true, build(k, v) {
  if (k.t.id === 'ashlands') { basalt(k, 2.4, 3.6 + v, v * 5 + 3); return; }
  const h = [2.4, 3.2, 1.8][v]!; let y = -0.4; const L: Layer[] = []; let i = 0; while (y < h) { const t = k.rnd(0.3, 0.75) * (i % 2 ? 0.5 : 1); L.push({ y0: y, y1: y + t, off: 0.55 - (y / h) * 0.35 + k.rnd(-0.12, 0.12), w: 1 - Math.max(0, y / h) * 0.55 + (i % 2 ? -0.08 : 0.04), paint: k.rock({ c: shade(k.t.rock, i % 2 ? -0.22 : 0.08), edge: 0.7 }) }); y += t; i++; }
  strata(k, L, { w: 2.1, depth: 0.7, bow: 0.5, amp: 0.25, seed: v * 7 + 90, block: [0.6, 1.2] }); boulder(k, 1.2, 0, 0.5, 0.5, v + 70, k.rock()); boulder(k, -1.15, 0, 0.35, 0.38, v + 74, k.rock());
} };
/** Geröllfächer */
ExtraDefs.bc_scree = { n: 3, build(k, v) { for (let i = 0; i < 7; i++) { const a = i * 2.4 + v, d = 0.18 + i * 0.13, s = 0.44 - i * 0.042; k.add(rock(s, s * 0.72, s * 0.9, i + v * 9 + 20, i < 3 ? 1 : 0, 6).rotY(a).move(Math.sin(a) * d * 1.3, 0.02, Math.cos(a) * d), k.rock({ topAmt: 0.45 * k.t.mossAmt })); } } };

/** Steilwand in Stufen: untere Reihe am Rand, zweite auf dem ersten Absatz, darüber einzelne Türme. */
export function buildCliffs(b: BorderKit, lines: Contour[]) {
  const { c, r } = b, F = SOLID.cliff, foot = new Spacing(3);
  for (const line of lines) for (const run of runsOf(c, line, F)) for (const p of along(run, () => 1.95)) {
    const [nx, nz] = b.grad(p.x, p.z, 1.4), rot = Math.atan2(-nx, -nz) + r.range(-0.12, 0.12), hi = fbm2(p.x * 0.09, p.z * 0.09, 2, 21) + r.range(-0.25, 0.25), x = p.x + nx * 0.5, z = p.z + nz * 0.5; if (!b.keep.free(x, z, 0.5)) continue; const room = b.headroom(x, z);
    b.place('bc_wall', x, z, { rot, variant: room > 4 && hi > -0.12 ? r.int(0, 3) : r.int(4, 5), y: -0.02, scale: r.range(0.97, 1.12), sy: room > 3 ? 1 : r.range(0.5, 0.72) });
    if (r.chance(0.32 * c.q.detail + 0.1)) { const sx = p.x - nx * r.range(0, 0.25) + nz * r.range(-1, 1), sz = p.z - nz * r.range(0, 0.25) - nx * r.range(-1, 1); if (b.sd(sx, sz) > -0.45 && b.keep.free(sx, sz, 0.5) && foot.free(sx, sz, 0.9)) { foot.add(sx, sz, 0.9); b.place('bc_scree', sx, sz, { scale: r.range(0.7, 1.05) }); } }
  }
  const up = new Spacing(3);
  b.scatter(b.cells(F, 2.9, 4.3), up, () => 1.25, 1, (x, z) => { if (b.headroom(x, z) < 6) return false; const y = c.field.heightAt(x, z); b.place('bc_wall', x, z, { rot: b.facing(x, z, 1.5) + r.range(-0.2, 0.2), y: y - 0.9, scale: r.range(1, 1.25), sy: r.range(0.95, 1.2) }); return true; });
  b.scatter(b.cells(F, 5.5, 11), up, (s) => 1.5 + s * 0.05, 0.5, (x, z, s) => { if (b.headroom(x, z) < 9) { b.place('bc_scree', x, z, { scale: r.range(1, 1.7) }); return true; } if (r.chance(0.55)) b.place('bc_crag', x, z, { rot: b.facing(x, z, 2) + r.range(-0.5, 0.5), scale: r.range(0.9, 1.4) + s * 0.04 }); else b.place('bc_wall', x, z, { rot: b.facing(x, z, 2) + r.range(-0.4, 0.4), y: c.field.heightAt(x, z) - 0.8, scale: 1.35 }); return true; });
}

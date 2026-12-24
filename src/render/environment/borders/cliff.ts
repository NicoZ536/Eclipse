import type { Kit } from '../../props/kit';
import { ExtraDefs } from '../../props';
import { rock } from '../../geo/Part';
import { SOLID } from '../../../contracts/ids';
import { fbm2, noise2 } from '../../core/noise';
import { along, runsOf, Spacing, type BorderKit, type Contour } from './common';
import { LIFT } from '../../props/desertKit';
import { lift } from '../../props/frost';
import { buildDesert } from './desert';
import type { Paint } from '../../geo/Geo';
import { hang, boulder, cluster, icicles, palisade, shade, snowCap, snowHeap, strata, type Layer } from './shapes';

/** Gemeinsame Schichthöhen: Bänke laufen dadurch über Modulgrenzen hinweg weiter. */
const BEDS: [number, number, number][] = [[-0.5, 0.42, 0.3], [0.42, 0.62, 0.02], [0.62, 1.34, 0.2], [1.34, 1.5, -0.12], [1.5, 2.2, 0.12], [2.2, 2.36, 0.24], [2.36, 2.95, -0.1], [2.95, 3.4, -0.32]];
function cliffLayers(k: Kit, beds: number, lean: number): Layer[] {
  return BEDS.slice(0, beds).map(([y0, y1, off], i) => { const thin = y1 - y0 < 0.25, last = i === beds - 1; return { y0, y1, off: off - y0 * lean, w: 1 - i * 0.02, paint: k.rock({ c: shade(k.t.rock, thin ? -0.3 : i % 4 === 0 ? 0.12 : 0.02), topAmt: last ? k.t.mossAmt : k.t.mossAmt * 0.55, edge: 0.7, vary: 0.26 }) }; });
}
/** Basaltwand der Aschelande: breite Vorstufe und Hauptwand aus verwachsenen Säulen. Höhen springen nur zwischen Gruppen, darum tragen Bank und Stufe die Form, die Rillen bleiben Innenzeichnung. */
function basalt(k: Kit, w: number, h: number, seed: number) {
  const P = (q: number): Paint => k.rock({ c: shade(k.t.rock, -0.14 + q), top: shade(k.t.moss, -0.42), topAmt: 0.75, vary: 0.07, edge: 0.4 });
  for (const [z, lo, hi, back, gap] of [[0.34, 0.24, 0.46, -0.9, 0.34], [-0.42, 0.78, 1, -2.1, 0]] as const) {
    let x = -w / 2, n = 0, gh = 0, gz = 0, skip = false, cols: [number, number, number, number][] = []; const flush = () => { if (cols.length) k.add(palisade(cols, back, seed + x), P(k.rnd(-0.07, 0.07))); cols = []; };
    while (x < w / 2 - 0.08) {
      if (n-- <= 0) { flush(); n = k.r.int(1, 3); gh = h * k.rnd(lo, hi); gz = z + k.rnd(-0.24, 0.2); skip = k.r.next() < gap; }
      const e = Math.min(w / 2, x + k.rnd(0.32, 0.86)), m = (x + e) / 2, bow = Math.abs((2 * m) / w) ** 2.4 * 0.55; if (!skip) cols.push([x, e, gz - bow + (noise2(m * 1.7 + seed, z, 4) - 0.5) * 0.3, gh + k.rnd(-0.05, 0.05)]); x = e;
    } flush();
  }
}
/** Frostkrone: Schneebretter auf den Absätzen, oben eine überhängende Wechte mit Eiszapfen, am Fuß angewehter Schnee */
function frosted(k: Kit, beds: number, w: number, v: number) {
  const at = (i: number) => BEDS[i]![2] - BEDS[i]![0] * 0.13, top = BEDS[beds - 1]![1], z = at(beds - 1), d = 1.6 + z, over = 0.2 + (v % 3) * 0.08; snowCap(k, w * 0.99, d, 0, top - 0.04, z - d / 2, { h: 0.5, over, bow: 0.42, back: 0.8 }); icicles(k, -w * 0.42, w * 0.42, top - 0.04, z + over * 0.5, 11, 0.95, 0.42);
  if (beds > 5) { const x = k.rnd(-0.5, 0.5); snowCap(k, w * 0.6, 0.6, x, BEDS[2]![1] - 0.02, at(2) - 0.22, { h: 0.22, over: 0.08, bow: 0.12 }); icicles(k, x - 0.8, x + 0.8, BEDS[2]![1] - 0.04, at(2) + 0.08, 6, 0.5, 0.12); }
  snowHeap(k, v % 2 ? 0.7 : -0.6, 0.5, 1.05, 0.42, v + 31, 0, 0.5);
}
ExtraDefs.bc_wall = { n: 6, tall: true, build(k, v) {
  const frost = k.t.id === 'frostcrown';
  const beds = [8, 7, 7, 8, 5, 5][v]!, w = v > 3 ? 2.9 : 3.3; if (k.t.id === 'ashlands') basalt(k, w, [3.5, 3, 2.8, 3.6, 2, 1.7][v]!, v * 7 + 1);
  else { const s = v * 13 + 4; strata(k, cliffLayers(k, beds, 0.13), { w, depth: 1.7, bow: 0.5, amp: 0.4, seed: s, block: [0.85, 1.9], top: (x, i) => (i >= beds - 2 && !frost ? Math.max(0, noise2(x * 1.1 + s, i, 7) - 0.45) * 1.1 : 0) }); }
  // Absturzschutt am Fuß
  for (let i = 0; i < 4; i++) boulder(k, k.rnd(-1.4, 1.4), 0, k.rnd(0.35, 0.85) + (k.t.id === 'ashlands' ? 0.2 : 0), k.rnd(0.16, 0.36), v * 10 + i, k.rock({ topAmt: 0.3 }));
  if (frost) frosted(k, beds, w, v); else if (k.t.id === 'lightsands') { /* Sand auf den Absätzen, am Fuß eine Schleppe */ const top = BEDS[beds - 1]!; snowCap(k, w * 0.8, 0.8, k.rnd(-0.3, 0.3), top[1] - 0.05, top[2] - 0.62, { h: 0.24, over: 0, bow: 0.3 }); if (beds > 5) snowCap(k, w * 0.5, 0.5, k.rnd(-0.6, 0.6), BEDS[2]![1] - 0.03, 0.02, { h: 0.18, over: 0.03, bow: 0.12 }); snowHeap(k, v % 2 ? 0.6 : -0.5, 0.45, 1.3, 0.5, v + 31, 0, 0.62); lift(k, LIFT); } else if (v % 3 === 0 && k.t.leafB && k.t.id !== 'ashlands' && k.t.id !== 'citadel' && k.t.id !== 'undercity') { hang(k, -0.7, BEDS[beds - 1]![1] - 0.05, 0.3, 1.5, k.t.leafB); hang(k, -0.45, BEDS[beds - 1]![1] - 0.1, 0.34, 1, k.t.leafA); hang(k, 0.9, BEDS[beds - 1]![1] - 0.1, 0.16, 1.2); }
} };
/** Felsnadeln und freistehende Schichttürme für den oberen Rand */
ExtraDefs.bc_crag = { n: 3, tall: true, build(k, v) {
  if (k.t.id === 'ashlands') { cluster(k, [5, 7, 4][v]!, [0.7, 0.62, 0.85][v]!, [3.8, 4.6, 3][v]!, v * 3 + 2, () => k.rock({ c: shade(k.t.rock, k.rnd(-0.2, 0)), top: shade(k.t.moss, -0.42), topAmt: 0.7, vary: 0.08, edge: 0.45 })); for (let i = 0; i < 5; i++) boulder(k, Math.sin(i * 1.4 + v) * 1.5, 0, Math.cos(i * 1.4 + v) * 1.4, k.rnd(0.22, 0.5), v * 10 + i + 80, k.rock({ topAmt: 0.3 })); return; }
  const h = [2.4, 3.2, 1.8][v]!; let y = -0.4; const L: Layer[] = []; let i = 0; while (y < h) { const t = k.rnd(0.3, 0.75) * (i % 2 ? 0.5 : 1); L.push({ y0: y, y1: y + t, off: 0.55 - (y / h) * 0.35 + k.rnd(-0.12, 0.12), w: 1 - Math.max(0, y / h) * 0.55 + (i % 2 ? -0.08 : 0.04), paint: k.rock({ c: shade(k.t.rock, i % 2 ? -0.22 : 0.08), edge: 0.7 }) }); y += t; i++; }
  strata(k, L, { w: 2.1, depth: 0.7, bow: 0.5, amp: 0.25, seed: v * 7 + 90, block: [0.6, 1.2] }); boulder(k, 1.2, 0, 0.5, 0.5, v + 70, k.rock()); boulder(k, -1.15, 0, 0.35, 0.38, v + 74, k.rock());
  if (k.t.id === 'lightsands') snowHeap(k, -0.3, 0.5, 1.4, 0.45, v + 41); if (k.t.id === 'frostcrown') { const q = L[L.length - 1]!; snowCap(k, 2.1 * q.w!, 0.75 + q.off, 0, q.y1 - 0.04, (q.off - 0.7) / 2, { h: 0.36, over: 0.12, bow: 0.3 }); icicles(k, -0.4, 0.4, q.y1, q.off + 0.02, 5, 0.6); snowHeap(k, 0.3, 0.6, 1.1, 0.4, v + 41); }
} };
/** Geröllfächer */
ExtraDefs.bc_scree = { n: 3, build(k, v) { for (let i = 0; i < 7; i++) { const a = i * 2.4 + v, d = 0.18 + i * 0.13, s = 0.44 - i * 0.042; k.add(rock(s, s * 0.72, s * 0.9, i + v * 9 + 20, i < 3 ? 1 : 0, 6).rotY(a).move(Math.sin(a) * d * 1.3, 0.02, Math.cos(a) * d), k.rock({ topAmt: 0.45 * k.t.mossAmt })); } } };

/** Steilwand in Stufen: untere Reihe am Rand, zweite auf dem ersten Absatz, darüber einzelne Türme. */
export function buildCliffs(b: BorderKit, lines: Contour[]) {
  if (b.c.theme.id === 'lightsands') return buildDesert(b, lines, SOLID.cliff);
  const { c, r } = b, F = SOLID.cliff, foot = new Spacing(3), ash = c.theme.id === 'ashlands';
  for (const line of lines) for (const run of runsOf(c, line, F)) for (const p of along(run, () => 1.95)) {
    const [nx, nz] = b.grad(p.x, p.z, 1.4), rot = Math.atan2(-nx, -nz) + r.range(-0.12, 0.12), hi = fbm2(p.x * 0.09, p.z * 0.09, 2, 21) + r.range(-0.25, 0.25), x = p.x + nx * 0.5, z = p.z + nz * 0.5; if (!b.keep.free(x, z, 0.5)) continue; const room = b.headroom(x, z);
    b.place('bc_wall', x, z, { rot, variant: room > 4 && hi > -0.12 ? r.int(0, 3) : r.int(4, 5), y: -0.02, scale: r.range(0.97, 1.12), sy: room > 3 ? 1 : r.range(0.5, 0.72) });
    if (r.chance(0.32 * c.q.detail + 0.1)) { const sx = p.x - nx * r.range(0, 0.25) + nz * r.range(-1, 1), sz = p.z - nz * r.range(0, 0.25) - nx * r.range(-1, 1); if (b.sd(sx, sz) > -0.45 && b.keep.free(sx, sz, 0.5) && foot.free(sx, sz, 0.9)) { foot.add(sx, sz, 0.9); b.place('bc_scree', sx, sz, { scale: r.range(0.7, 1.05) }); } }
  }
  const up = new Spacing(3);
  if (ash) { // ruhige Hochfläche: eine einzelne zweite Stufe hier und da, sonst Geröll; Säulenbündel nur als seltener Akzent
    b.scatter(b.cells(F, 2.9, 4.4), up, () => 1.5, 1, (x, z) => { if (b.headroom(x, z) < 6 || fbm2(x * 0.12, z * 0.12, 2, 33) < 0) return false; b.place('bc_wall', x, z, { rot: b.facing(x, z, 1.5) + r.range(-0.15, 0.15), y: c.field.heightAt(x, z) - 1.1, scale: r.range(1.15, 1.4), sy: r.range(0.9, 1.15) }); return true; });
    b.scatter(b.cells(F, 4.8, 11), up, () => 2.6, 0.4, (x, z, s) => { if (b.headroom(x, z) > 8 && r.chance(0.3)) b.place('bc_crag', x, z, { rot: r.range(0, 6.28), y: c.field.heightAt(x, z) - 0.3, scale: r.range(0.9, 1.3) + s * 0.03 }); else b.place('bc_scree', x, z, { scale: r.range(1, 1.8) }); return true; }); return;
  }
  b.scatter(b.cells(F, 2.9, 4.3), up, () => 1.25, 1, (x, z) => { if (b.headroom(x, z) < 6) return false; const y = c.field.heightAt(x, z); b.place('bc_wall', x, z, { rot: b.facing(x, z, 1.5) + r.range(-0.2, 0.2), y: y - 0.9, scale: r.range(1, 1.25), sy: r.range(0.95, 1.2) }); return true; });
  b.scatter(b.cells(F, 5.5, 11), up, (s) => 1.5 + s * 0.05, 0.5, (x, z, s) => { if (b.headroom(x, z) < 9) { b.place('bc_scree', x, z, { scale: r.range(1, 1.7) }); return true; } if (r.chance(0.55)) b.place('bc_crag', x, z, { rot: b.facing(x, z, 2) + r.range(-0.5, 0.5), scale: r.range(0.9, 1.4) + s * 0.04 }); else b.place('bc_wall', x, z, { rot: b.facing(x, z, 2) + r.range(-0.4, 0.4), y: c.field.heightAt(x, z) - 0.8, scale: 1.35 }); return true; });
}

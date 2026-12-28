import type { Paint } from '../../geo/Geo';
import type { Kit } from '../../props/kit';
import { ExtraDefs } from '../../props';
import { box, lathe, tube } from '../../geo/Part';
import { SOLID } from '../../../contracts/ids';
import { fbm2, noise2 } from '../../core/noise';
import { along, runsOf, Spacing, type BorderKit, type Contour } from './common';
import { chainBelow, chainEdge, valley } from './heights';
import { floe, icicles, shade, snowCap, spike, strata, type Layer } from './shapes';

const cut = (k: Kit) => k.t.id === 'citadel' || k.t.id === 'valtheris' || k.t.id === 'sanctum';
/** Abbruchkante: Front +Z zeigt in den Abgrund. Oben Randplatten, darunter zurückweichende Bänke mit zerrissenem Ende. */
ExtraDefs.be_edge = { n: 5, build(k, v) {
  const c = cut(k), P = (d: number, top = 0.1) => (c ? k.stone({ c: shade(k.t.stone, d), topAmt: top }) : k.rock({ c: shade(k.t.rock, d), topAmt: top })), deep = [3.4, 4.6, 2.8, 5.2, 3.8][v]!, L: Layer[] = []; let y = 0.05, i = 0;
  while (y > -deep) { const h = i ? k.rnd(0.5, 1.05) * (i % 2 ? 1.2 : 0.6) : 0.24; L.push({ y0: y - h, y1: y, off: i === 0 ? 0.32 : 0.1 + (i % 2 ? -0.16 : 0.08) + y * 0.12, w: 1 + y * 0.05, paint: P(i % 2 ? -0.08 : 0.14, i ? 0.1 : c ? 0.15 : k.t.mossAmt) }); y -= h; i++; }
  strata(k, L.reverse(), { w: 2.7, depth: 0.85, bow: 0.4, amp: 0.26, seed: v * 17 + 5, block: [0.7, 1.7] });
  for (let q = 0; q < 3; q++) k.add(spike(0.3, k.rnd(1, 1.9), 5, k.rnd(-0.12, 0.12), v * 5 + q).scale(1, -1, 1).move((q - 1) * 0.75, y + 0.35, -0.35), P(-0.12, 0));
  if (c && v % 2 === 0) { const s = v ? -1 : 1; k.block(0.34, 0.75, 0.34, 0.75 * s, 0, -0.1, P(0.12), { bevel: 0.05 }); k.block(0.44, 0.12, 0.44, 0.75 * s, 0.74, -0.1, P(0.2), { bevel: 0.04 }); if (v === 2) k.block(1.1, 0.18, 0.26, 0.1 * s, 0.5, -0.1, P(0.12), { bevel: 0.04, rz: 0.14 * s }); }
  if (k.t.id === 'frostcrown') { snowCap(k, 2.5, 0.95, 0, 0.02, -0.1, { h: 0.12, over: 0.12, bow: 0.3 }); icicles(k, -1.1, 1.1, 0.02, 0.32, 9, 1.2, 0.36); icicles(k, -0.9, 0.9, -1.1, 0.12, 6, 1); return; }
  if (k.t.id === 'lightsands') { snowCap(k, 1.6, 0.8, k.rnd(-0.4, 0.4), 0, -0.15, { h: 0.1, over: 0.16, bow: 0.3 }); return; } // Sand rieselt über die Kante
  if (!c) for (let q = 0; q < 3; q++) { const x = k.rnd(-1, 1); k.add(tube([[x, 0, 0.3], [x + 0.1, -0.5, 0.42], [x - 0.1, -1.2, 0.36], [x + 0.1, -1.9, 0.4]], [0.06, 0.05, 0.035, 0.01], 4, 0.2, q), k.bark()); }
} };
/** schwebende Brocken: Deckel bewusst dunkler als begehbare Platten. 0 bis 2 groß und zerklüftet, 3 und 4 kleine Begleiter */
ExtraDefs.be_chunk = { n: 5, tall: true, build(k, v) {
  k.g.motion = { kind: 'hover', a: v < 3 ? 0.09 : 0.06, d: v < 3 ? 0.45 : 0.7 }; /* schwebt sehr langsam */
  const c = cut(k), r = [1.5, 1.9, 1.25, 0.6, 0.42][v]!, far = (d: number): Paint => (c ? k.stone({ topAmt: 0.1, c: shade(k.t.stone, -0.42 + d), lo: k.t.fogDeep, vary: 0.08, edge: 0.3 }) : k.rock({ c: shade(k.t.rock, -0.1 + d) })), P = far(0);
  k.add(floe(r, r * [0.7, 0.55, 0.9, 0.8, 0.7][v]!, 0, 0.3, r * [1.7, 1.1, 2.4, 1.5, 2.2][v]!, v * 7 + 1, v < 3 ? 11 : 7).map((x, y, z) => [x + y * 0.12, y, z]), { ...P, y0: -r * 2, y1: 0 });
  if (v < 3) { if (c) k.block(r * 0.8, 0.14, r * 0.5, r * 0.18, -0.03, -r * 0.1, far(0.06), { bevel: 0.03, ry: 0.4 + v, rz: 0.05 }); for (let i = 0; i < 2; i++) { const a = i * 2.6 + v, s = k.rnd(0.14, 0.26); k.add(floe(s, s, -r * k.rnd(0.5, 1.4), s, s * 2, i + v * 3, 6).move(Math.sin(a) * r * 1.3, 0, Math.cos(a) * r * 1.1), P); } }
} };
/** schwebende Bauwerksreste: Torbogen, Turmstumpf, Treppenlauf, Säulengang */
ExtraDefs.be_ruin = { n: 4, tall: true, build(k, v) {
  k.g.motion = { kind: 'hover', a: 0.09, d: 0.35 };
  const S = (d = 0) => k.stone({ c: shade(k.t.stone, (cut(k) ? -0.32 : 0) + d * 0.6), topAmt: 0.1 }), base = (rx: number, rz: number, d: number) => k.add(floe(rx, rz, 0, 0.5, d, v * 5 + 70, 13), { ...S(-0.05), y0: -d, y1: 0 });
  if (v === 0) { base(2.6, 1.7, 3.6); for (const x of [-1.3, 1.3]) { k.block(0.8, 2.6, 0.8, x, -0.05, 0, S(), { bevel: 0.08, segs: 3 }); k.block(1, 0.2, 1, x, 2.5, 0, S(0.16), { bevel: 0.05 }); k.add(spike(0.3, 1.2, 4, 0, 1).move(x, 3.6, 0), S(0.05)); } for (let i = 0; i < 9; i++) { const a = Math.PI - ((i + 0.5) / 9) * Math.PI; if (i !== 5) k.block(0.42, 0.5, 0.66, Math.cos(a) * 1.35, 2.5 + Math.sin(a) * 1.3, 0, S(0.1), { rz: a - Math.PI / 2, bevel: 0.05 }); } }
  else if (v === 1) { base(2.1, 2, 4.4); const p = lathe([[1.65, -0.1], [1.7, 0.4], [1.45, 0.5], [1.38, 3], [1.62, 3.3], [1.62, 3.9], [1.3, 3.9], [1.25, 3.2]], 12).breakTop(3.2, 1.3, 0.8, 4); k.add(p, S()); for (let i = 0; i < 3; i++) k.block(0.34, 0.95, 0.12, Math.sin(i * 1.1 - 1) * 1.42, 1.3, Math.cos(i * 1.1 - 1) * 1.42, k.glow(k.t.glow, 0.7, { c: '#7a34c8' }), { ry: i * 1.1 - 1, bevel: 0.03 }); }
  else if (v === 2) { for (let i = 0; i < 9; i++) k.add(box(2, 0.3, 0.52, 0.05).rotZ(noise2(i, 3, 1) * 0.12 - 0.06).move(k.rnd(-0.06, 0.06), i * 0.3 - 1.2, -i * 0.46 + 2 + (i > 6 ? -0.3 : 0)), S(i % 2 ? 0 : 0.14)); k.add(floe(1.1, 1.9, 0, 0.6, 2.4, 8, 10).rotX(0.55).move(0, -0.55, 0.1), S(-0.1)); for (let i = 0; i < 3; i++) k.block(0.22, 0.8, 0.22, 0.95, i * 0.9 - 0.95, 1.6 - i * 1.38, S(0.1), { bevel: 0.03 }); }
  else { base(3, 1.4, 3); for (let i = 0; i < 4; i++) { const h = i === 2 ? 1.2 : 2.4; k.add(lathe([[0.4, 0], [0.28, 0.2], [0.25, h - 0.2], [0.38, h]], 9, 0.08).move((i - 1.5) * 1.35, 0, 0), S(0.08)); } k.block(2.2, 0.36, 0.8, -1.3, 2.38, 0, S(0.14), { bevel: 0.05, segs: 3 }); k.block(1.2, 0.36, 0.8, 2, 2.42, 0.05, S(0.14), { bevel: 0.05, rz: -0.1 }); }
  for (let i = 0; i < 4; i++) k.add(floe(0.2, 0.2, 0, 0.2, 0.4, i, 6).move(Math.sin(i * 2 + v) * 2.6, -k.rnd(0.5, 3), Math.cos(i * 2 + v) * 2), S(-0.1));
} };

export function buildAbyss(b: BorderKit, lines: Contour[]) {
  const { c, r } = b, F = SOLID.void, id = c.theme.id, sp = new Spacing(4), grand = id === 'citadel' ? 0.05 : id === 'valtheris' ? 0.03 : id === 'frostcrown' || id === 'lightsands' ? 0 : 0.008;
  if (id === 'skychain') { for (const line of lines) for (const run of runsOf(c, line, F)) chainEdge(b, run); chainBelow(b, sp); valley(b, sp, true); }
  else for (const line of lines) for (const run of runsOf(c, line, F)) for (const p of along(run, () => 2)) { const [nx, nz] = b.grad(p.x, p.z), x = p.x - nx * 0.25, z = p.z - nz * 0.25; /* Stirn auf der Zellkante, die Platte liegt auf begehbarem Grund */ b.place('be_edge', x, z, { rot: Math.atan2(nx, nz) + r.range(-0.08, 0.08), y: r.range(-0.03, 0), scale: r.range(0.96, 1.08) }); }
  b.scatter(b.cells(F, 5, 11.5), sp, () => 3, grand, (x, z, s) => { b.place('be_ruin', x, z, { y: -2.4 - s * 0.35 - r.next() * 1.6, scale: r.range(0.75, 1.15), tx: r.range(-0.14, 0.14), tz: r.range(-0.16, 0.16) }); return true; });
  if (id === 'frostcrown') valley(b, sp, false);
  if (id === 'frostcrown' || id === 'lightsands') return; // Schlucht: nichts schwebt
  // Brocken in Gruppen: ein großer, ein bis zwei kleine daneben, dazwischen weite leere Zonen
  b.scatter(b.cells(F, 2.4, 10.5), sp, () => 3.1, 0.2, (x, z, s) => {
    if (fbm2(x * 0.085, z * 0.085, 2, 57) < -0.05) return false; const y = -1.9 - s * 0.42 - r.next() * 1.6; b.place('be_chunk', x, z, { variant: r.int(0, 2), y, scale: r.range(0.6, 1.25), tx: r.range(-0.2, 0.2), tz: r.range(-0.2, 0.2) }); const a = r.range(0, 6.28);
    for (let i = r.int(1, 2); i > 0; i--) { const q = a + i * 1.9, d = r.range(2, 2.7), X = x + Math.sin(q) * d, Z = z + Math.cos(q) * d; if (b.sd(X, Z) > 1.6) b.place('be_chunk', X, Z, { variant: r.int(3, 4), y: y - r.range(-0.7, 1.4), scale: r.range(0.7, 1.3), tx: r.range(-0.4, 0.4), tz: r.range(-0.4, 0.4) }); } return true;
  });
}

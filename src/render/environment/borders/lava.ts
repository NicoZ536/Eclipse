import type { Kit } from '../../props/kit';
import { ExtraDefs } from '../../props';
import { SOLID } from '../../../contracts/ids';
import { fbm2 } from '../../core/noise';
import { along, runsOf, Spacing, type BorderKit, type Contour } from './common';
import { floe, hexColumn, shade, spike } from './shapes';

const crust = (k: Kit, d = 0) => ({ c: shade(k.t.id === 'ashlands' ? '#4a4044' : k.t.rock, d), lo: '#120d10', top: '#8a7a74', topAmt: 0.3, edge: 0.9, vary: 0.24, surf: 1, gloss: 0.35 });
/** Obsidianschollen am Ufer, von unten angeglüht */
ExtraDefs.bl_crust = { n: 5, build(k, v) {
  const n = 3 + (v % 3); k.add(floe(0.95, 0.62, -0.1, 0.05, 0, v + 40, 10), k.glow('#ff6a14', 0.55)); for (let i = 0; i < n; i++) { const a = i * 2.3 + v, d = i ? 0.62 : 0, r = i ? k.rnd(0.42, 0.66) : 0.85; k.add(floe(r, r * 0.8, 0.02, 0.26, 0, v * 9 + i, 7).rotX(k.rnd(-0.22, 0.22)).rotZ(k.rnd(-0.26, 0.26)).move(Math.sin(a) * d * 1.3, k.rnd(0.06, 0.26), Math.cos(a) * d), crust(k, k.rnd(-0.1, 0.16))); }
  if (v > 2) for (let i = 0; i < 3; i++) k.add(spike(0.2, k.rnd(0.6, 1.1), 5, k.rnd(-0.25, 0.25), v * 3 + i).move((i - 1) * 0.5, 0.05, -0.2), crust(k, 0.05));
} };
/** Basaltklippe im Lavasee */
ExtraDefs.bl_stack = { n: 3, tall: true, build(k, v) { k.add(floe(1.7, 1.5, -0.12, 0.05, 0, v + 60, 13), k.glow('#ff6a14', 0.55)); for (let i = 0; i < 13; i++) { const a = i * 2.4, d = Math.sqrt(i) * 0.36, h = (2.6 + v * 0.5) * (1 - d / 1.9) * k.rnd(0.6, 1.1) + 0.2; k.add(hexColumn(0.36, h, v * 20 + i, -0.5).move(Math.sin(a) * d, 0, Math.cos(a) * d), crust(k, k.rnd(-0.12, 0.2))); } } };

/** Schollenrand entlang der Lava, Klippen im See, Glutlicht in grobem Abstand. */
export function buildLavaEdge(b: BorderKit, lines: Contour[]) {
  const { c, r } = b, F = SOLID.lava, sp = new Spacing(3), lit = new Spacing(6);
  for (const line of lines) for (const run of runsOf(c, line, F)) for (const p of along(run, () => 1.75)) {
    const [nx, nz] = b.grad(p.x, p.z), x = p.x + nx * 0.5, z = p.z + nz * 0.5;
    if (lit.free(p.x, p.z, 3)) { lit.add(p.x, p.z, 3); c.light({ x: p.x + nx * 1.6, z: p.z + nz * 1.6, y: 0.7, color: '#ff5a1c', intensity: 8, range: 8, flicker: 0.18 }); }
    if (fbm2(p.x * 0.2, p.z * 0.2, 2, 63) < -0.3 || !b.keep.free(x, z, 0.4)) continue; b.place('bl_crust', x, z, { rot: Math.atan2(nx, nz) + r.range(-0.4, 0.4), y: 0, scale: r.range(0.75, 1.1) }); sp.add(x, z, 0.6);
  }
  b.scatter(b.cells(F, 2.2, 11), sp, () => 2, 0.12, (x, z, s) => { b.place('bl_stack', x, z, { y: -0.2, scale: r.range(0.6, 1) + s * 0.03 }); return true; }, 1);
  b.scatter(b.cells(F, 1.2, 10), sp, () => 1.25, 0.2, (x, z) => { b.place(r.chance(0.2) ? 'obsidian' : 'bl_crust', x, z, { y: -0.12, scale: r.range(0.6, 1.1) }); return true; });
}

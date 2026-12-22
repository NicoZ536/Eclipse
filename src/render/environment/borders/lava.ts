import type { Paint } from '../../geo/Geo';
import type { Kit } from '../../props/kit';
import { ExtraDefs } from '../../props';
import { Part } from '../../geo/Part';
import { SOLID } from '../../../contracts/ids';
import { noise2 } from '../../core/noise';
import { along, runsOf, Spacing, type BorderKit, type Contour } from './common';
import { cluster, floe, shade, spike } from './shapes';

/** verbrannte Kruste: dunkler als jeder begehbare Boden, damit die Kante als Gefahr gelesen wird */
const crust = (k: Kit, d = 0): Paint => ({ c: shade(k.t.id === 'ashlands' ? '#241c1e' : shade(k.t.rock, -0.6), d), lo: '#0c080a', top: '#2e2526', topAmt: 0.5, vivid: true, edge: 0.7, vary: 0.12, surf: 1 });
/** Uferplatte über die Länge L: hinten im Boden versenkt, vorn durchgehend gebrochene Kante über der Glut (+Z) */
function shelf(L: number, D: number, seed: number, bend: number): Part {
  const p = new Part(), n = Math.max(4, Math.round(L / 0.42)), S: [number, number][][] = [];
  for (let i = 0; i <= n; i++) { const u = (i / n) * 2 - 1, x = (u * L) / 2, w = 1 - Math.abs(u) ** 3 * 0.72, j = noise2(i * 0.83, seed, 7), f = D * 0.5 * w * (0.55 + j * 0.9) - bend * u * u, b = -D * 0.5 * w - bend * u * u + (noise2(i * 0.5, seed + 5, 7) - 0.5) * 0.3, t = 0.1 + noise2(i * 0.31, seed + 9, 7) * 0.2; S.push([[x, b], [x, f - 0.12], [x, f], [x, f - 0.06]]); p.vert(x, -0.04, b); p.vert(x, t * 0.7, b + (f - b) * 0.45); p.vert(x, t, f - 0.12); p.vert(x, t - 0.09, f); p.vert(x, -0.6, f - 0.1); }
  for (let i = 0; i < n; i++) for (let r = 0; r < 4; r++) { const a = i * 5 + r; p.quad(a, a + 1, a + 6, a + 5); } return p.autoUV();
}
/** Obsidianufer: 0 und 1 lange Platten mit durchgehender Bruchkante, 2 verkantete Schollen, 3 Bruchstücke, 4 Splitterzacken (seltener Akzent) */
ExtraDefs.bl_crust = { n: 5, build(k, v) {
  if (v < 2) { const L = [4.4, 3][v]!; k.add(shelf(L, 1.5, v * 7 + 3, v ? 0.22 : 0.1), crust(k)); k.add(shelf(L * 0.5, 0.9, v * 5 + 11, 0).rotX(0.12).rotY(v ? -0.16 : 0.12).move(L * (v ? -0.16 : 0.2), 0.14, 0.12), crust(k, 0.08)); for (let i = 0; i < 3; i++) k.add(floe(k.rnd(0.14, 0.3), k.rnd(0.12, 0.24), 0.02, 0.2, 0, v * 9 + i, 6).move(k.rnd(-L / 2, L / 2), 0, k.rnd(0.75, 1.05)), crust(k, 0.05)); return; }
  if (v === 3) { for (let i = 0; i < 6; i++) { const r = 0.4 - i * 0.05; k.add(floe(r, r * 0.75, 0.02, 0.24, 0, i + 31, 6).rotX(k.rnd(-0.3, 0.3)).rotZ(k.rnd(-0.3, 0.3)).move(Math.sin(i * 2.2) * i * 0.17, k.rnd(0.02, 0.14), Math.cos(i * 2.2) * i * 0.12), crust(k, k.rnd(-0.1, 0.1))); } return; }
  for (let i = 0; i < 3; i++) { const r = [0.95, 0.6, 0.42][i]!; k.add(floe(r, r * 0.7, 0.02, 0.3, 0, v * 9 + i, 9).rotX(-0.12 - i * 0.14).rotZ(k.rnd(-0.2, 0.2)).move([0, 0.95, -0.8][i]!, 0.1 + i * 0.06, [0, 0.2, 0.3][i]!), crust(k, k.rnd(-0.1, 0.1))); }
  if (v > 3) for (let i = 0; i < 4; i++) k.add(spike([0.26, 0.17, 0.2, 0.12][i]!, [1.3, 0.7, 0.95, 0.45][i]!, 5, [0.12, -0.3, 0.34, -0.2][i]!, v * 3 + i).move([0, -0.42, 0.5, 0.2][i]!, 0.05, [0, -0.1, 0.05, 0.35][i]!), crust(k, 0.05));
} };
/** Basaltklippe im Lavasee */
ExtraDefs.bl_stack = { n: 3, tall: true, build(k, v) { k.add(floe(1.7, 1.5, -0.12, 0.05, 0, v + 60, 13), k.glow('#ff6a14', 0.55)); cluster(k, [6, 4, 7][v]!, [0.66, 0.85, 0.58][v]!, [3.2, 2.5, 3.8][v]!, v * 2 + 1, () => crust(k, k.rnd(-0.1, 0.12))); } };

/** Schollenrand entlang der Lava: lange Platten, Bruchstücke und freie Glutkanten im Wechsel; Klippen im See, Glutlicht in grobem Abstand. */
export function buildLavaEdge(b: BorderKit, lines: Contour[]) {
  const { c, r } = b, F = SOLID.lava, sp = new Spacing(3), lit = new Spacing(6), HALF = [2.1, 1.45, 1, 0.5, 1];
  const plan = () => { const v = r.weighted([{ w: 3, v: 0 }, { w: 3, v: 1 }, { w: 2.2, v: 2 }, { w: 2.4, v: 3 }, { w: 0.45, v: 4 }]), s = v < 2 ? r.range(0.75, 1.15) : r.range(0.55, 1.5); return { v, s, h: HALF[v]! * s }; };
  for (const line of lines) for (const run of runsOf(c, line, F)) {
    let q = plan(), step = 1; for (const p of along(run, () => step)) {
      const [nx, nz] = b.grad(p.x, p.z), x = p.x + nx * 0.1, z = p.z + nz * 0.1, now = q; q = plan(); step = now.h + q.h + (r.chance(0.36) ? r.range(0.9, 2.6) : r.range(-0.25, 0.2));
      if (lit.free(p.x, p.z, 3)) { lit.add(p.x, p.z, 3); c.light({ x: p.x + nx * 1.6, z: p.z + nz * 1.6, y: 0.7, color: '#ff5a1c', intensity: 8, range: 8, flicker: 0.18 }); }
      if (!b.keep.free(x, z, 0.4)) continue; let { v, s } = now; if (v < 2) { const e = now.h * 0.8, bent = Math.max(Math.abs(b.sd(p.x + nz * e, p.z - nx * e)), Math.abs(b.sd(p.x - nz * e, p.z + nx * e))); if (bent > 0.5) { v = v || bent > 0.9 ? 2 : 1; s = v === 2 ? 1.1 : s; } } // an engen Biegungen kürzere Stücke
      b.place('bl_crust', x, z, { rot: Math.atan2(nx, nz) + r.range(-0.12, 0.12), y: 0, variant: v, scale: s }); sp.add(x, z, 0.8);
    }
  }
  b.scatter(b.cells(F, 2.2, 11), sp, () => 2.2, 0.1, (x, z, s) => { b.place('bl_stack', x, z, { y: -0.2, scale: r.range(0.5, 1) + s * 0.03 }); return true; }, 1);
  b.scatter(b.cells(F, 1.8, 10), sp, () => 1.7, 0.12, (x, z) => { if (r.chance(0.15)) b.place('obsidian', x, z, { y: -0.12, scale: r.range(0.6, 1.1) }); else b.place('bl_crust', x, z, { variant: r.int(2, 3), y: -0.12, scale: r.range(0.6, 1.5) }); return true; });
}

import type { Kit } from '../../props/kit';
import { ExtraDefs } from '../../props';
import { box, lathe, rock, tube } from '../../geo/Part';
import { SURF } from '../../geo/Geo';
import { SOLID } from '../../../contracts/ids';
import { fbm2, noise2 } from '../../core/noise';
import { along, runsOf, Spacing, type BorderKit, type Contour } from './common';
import { hang, icicles, shade, snowCap, snowHeap } from './shapes';

const drum = (k: Kit, r: number, h: number, s: number) => lathe([[r * 1.02, 0], [r, 0.05], [r * 0.95, h - 0.05], [r * 0.9, h]], 12, 0.1).rough(0.02, 3, s);
/** Säulenreste: Stumpf, Paar mit Gebälk, umgestürzter Schaft, Kapitell im Schutt */
ExtraDefs.bh_column = { n: 5, tall: true, build(k, v) {
  const st = (d = 0.08) => k.stone({ c: shade(k.t.stone, d), topAmt: 0.5 }), base = (x: number, z = 0) => { k.block(1, 0.26, 1, x, -0.06, z, st(), { bevel: 0.05 }); k.add(lathe([[0.46, 0], [0.5, 0.08], [0.42, 0.16], [0.44, 0.24], [0.38, 0.3]], 12).move(x, 0.18, z), st()); };
  if (v === 0 || v === 1) { const h = v ? 2.5 : 1.3; base(0); let y = 0.44; for (let i = 0; y < h; i++) { const q = k.rnd(0.55, 0.8); k.add(drum(k, 0.37 - i * 0.012, q, i).rotY(i).move(k.rnd(-0.03, 0.03), y, k.rnd(-0.03, 0.03)), st()); y += q; } k.add(rock(0.34, 0.2, 0.32, v + 3, 1).move(0.03, y, 0), st()); k.debris(5, 1, st(), 0.16, 0.36); }
  else if (v === 2) { for (const x of [-1.15, 1.15]) { base(x); for (let i = 0; i < 3; i++) k.add(drum(k, 0.34, 0.78, i + 4).move(x, 0.44 + i * 0.77, 0), st()); k.add(lathe([[0.32, 0], [0.5, 0.2], [0.52, 0.3]], 10).move(x, 2.74, 0), st(0.15)); } k.block(3.1, 0.42, 0.78, 0.1, 3.02, 0, st(0.12), { bevel: 0.06, segs: 4, rough: 0.04, rz: 0.03 }); k.block(1.7, 0.26, 0.9, -0.55, 3.46, 0, st(0.05), { bevel: 0.05, rough: 0.04 }); }
  else if (v === 3) { for (let i = 0; i < 4; i++) k.add(drum(k, 0.36, 0.74, i + 9).rotX(Math.PI / 2).rotY(1.57 + k.rnd(-0.12, 0.12)).move(-1.3 + i * 0.86, 0.26 - (i === 3 ? 0.05 : 0), k.rnd(-0.12, 0.12) + (i === 3 ? 0.35 : 0)), st()); k.debris(4, 1.2, st(), 0.14, 0.3); }
  else { k.add(lathe([[0.36, 0], [0.4, 0.1], [0.56, 0.34], [0.6, 0.48], [0.56, 0.52]], 10, 0.12).rotZ(0.42).move(0, 0.05, 0), st(0.15)); k.debris(6, 0.9, st(), 0.16, 0.42); }
  if (k.t.id === 'frostcrown') { if (v < 2) snowCap(k, 0.74, 0.74, 0.03, v ? 2.9 : 1.75, 0, { h: 0.26, over: 0.03 }); else if (v === 2) { snowCap(k, 1.5, 0.84, 0.85, 3.42, 0, { h: 0.26 }); snowCap(k, 1.7, 0.9, -0.55, 3.7, 0, { h: 0.26 }); icicles(k, -1.3, 1.5, 3.04, 0.38, 10, 0.8); } else if (v === 3) snowCap(k, 2.6, 0.5, -0.1, 0.6, 0, { h: 0.18 }); snowHeap(k, -0.4, 0.4, 0.8, 0.34, v + 81); } else if (k.t.id === 'lightsands') { snowHeap(k, -0.5, 0.3, 1.5, 0.62, v + 81); snowHeap(k, 0.8, -0.3, 1, 0.4, v + 84); }
} };
/** Schutthügel mit herausragenden Quadern und Balken */
ExtraDefs.bh_heap = { n: 4, build(k, v) {
  k.add(rock(1.25, 0.5, 1, v * 5 + 2, 1, 5).move(0, 0.02, 0), { c: shade(k.t.stone, -0.2), lo: k.t.stoneLo, top: k.t.moss, topAmt: k.t.mossAmt, edge: 0.4, surf: SURF.stone });
  for (let i = 0; i < 8; i++) { const a = i * 2.4 + v, d = 0.15 + i * 0.13, s = k.rnd(0.26, 0.5); k.add(box(s * k.rnd(1, 1.9), s * 0.8, s, 0.05).rough(0.03, 3, i).rotX(k.rnd(-0.5, 0.5)).rotZ(k.rnd(-0.5, 0.5)).rotY(a * 2).move(Math.sin(a) * d * 1.1, 0.38 - d * 0.32, Math.cos(a) * d * 0.95), k.stone({ topAmt: 0.45 })); }
  if (v % 2) for (let i = 0; i < 2; i++) k.add(box(0.17, 2, 0.17, 0.02).rotZ(0.75 + i * 0.35).rotY(i * 1.9 + v).move(0.2, 0.15, 0.1), k.wood()); else if (k.t.id !== 'frostcrown' && k.t.id !== 'lightsands') hang(k, 0.4, 0.62, 0.55, 0.7); if (k.t.id === 'frostcrown' || k.t.id === 'lightsands') snowHeap(k, v % 2 ? -0.35 : 0.2, 0.1, 0.85, 0.74, v + 61);
} };
/** halb verschütteter Bogenrest */
ExtraDefs.bh_arch = { n: 2, tall: true, build(k, v) {
  const n = 9, R = 1.3; k.masonry(0.86, 2, 0.8, k.stone(), { x: -R - 0.3, bh: 0.5, bw: 0.86 }); k.masonry(0.86, v ? 1.2 : 1.9, 0.8, k.stone(), { x: R + 0.3, bh: 0.5, bw: 0.86 });
  for (let i = 0; i < n; i++) { if (v ? i > 4 : i === 7) continue; const a = Math.PI - ((i + 0.5) / n) * Math.PI; k.add(box(0.44, 0.56, 0.74, 0.05).move(0, -0.28, 0).rotZ(a - Math.PI / 2).move(Math.cos(a) * (R + 0.18), 1.9 + Math.sin(a) * (R + 0.18), k.rnd(-0.02, 0.02)), k.stone({ c: shade(k.t.stone, 0.1) })); }
  k.debris(8, 1.3, k.stone(), 0.18, 0.44, v ? 0.8 : 0.2, 0.2); k.add(tube([[-R, 2.4, 0.4], [-R + 0.2, 1.6, 0.46], [-R + 0.1, 0.7, 0.48]], [0.05, 0.04, 0.02], 4), k.bark()); if (k.t.id === 'lightsands') { snowHeap(k, v ? 0.8 : -0.4, 0.2, 1.7, 0.8, v + 71); snowHeap(k, -1.4, 0.4, 1.1, 0.6, v + 75); }
  else if (k.t.id !== 'frostcrown') hang(k, -R + 0.15, 2.2, 0.48, 1.5);
  else { icicles(k, -R + 0.1, v ? 0.2 : R - 0.1, 2.75, 0.2, 9, 0.9); snowCap(k, 0.9, 0.84, -R - 0.3, 1.98, 0, { h: 0.24 }); if (v) snowCap(k, 0.9, 0.84, R + 0.3, 1.24, 0, { h: 0.24 }); snowHeap(k, v ? 0.8 : -0.2, 0.3, 1.1, 0.5, v + 71); }
} };

/** Ruinensaum: niedrige Mauerreste entlang des Rands, dahinter Säulen, Bögen und Schutthügel, überwachsen. */
export function buildRuins(b: BorderKit, lines: Contour[]) {
  const { c, r } = b, F = SOLID.ruin, q = c.q.detail, sp = new Spacing(3), green = c.theme.fern > 0.2;
  for (const line of lines) for (const run of runsOf(c, line, F)) for (const p of along(run, () => 2.05)) {
    const n = noise2(p.x * 0.17 + 3, p.z * 0.17, 55), [nx, nz] = b.grad(p.x, p.z), x = p.x + nx * 0.75, z = p.z + nz * 0.75; if (n < 0.42 || !b.keep.free(x, z, 0.4)) continue;
    b.place('bw_seg', x, z, { rot: Math.atan2(-nx, -nz) + r.range(-0.08, 0.08), variant: b.headroom(x, z) < 4 ? (n > 0.6 ? r.int(7, 9) : 6) : n > 0.68 ? r.int(0, 3) : 5, sy: r.range(0.7, 1), y: n > 0.55 ? -0.06 : r.range(-0.3, -0.1), tz: r.range(-0.03, 0.03) }); sp.add(x, z, 0.9);
  }
  if (c.theme.id === 'morningland') { // aufgelassene Gärten: Hecken und Mauern vorn, dahinter Obst und einzelne Heudiemen
    b.scatter(b.cells(F, 0.4, 2.4), sp, () => 0.95, 0.35 + 0.3 * q, (x, z) => { const v = r.weighted([{ w: 3, v: 'bm_hedge' }, { w: 2, v: 'bush' }, { w: 2, v: 'bt_thicket' }, { w: 1.4, v: 'wheat' }]); b.place(v, x, z, { ...(v === 'bm_hedge' ? { rot: b.facing(x, z) + r.range(-0.12, 0.12) } : {}), scale: r.range(0.8, 1.05) }); return true; });
    b.scatter(b.cells(F, 2.4, 10.5), sp, (s) => 1.25 + s * 0.06, 0.4 + 0.35 * q, (x, z, s) => { const low = b.headroom(x, z) < 5, k = low ? r.pick(['bm_hedge', 'bush', 'haystack']) : r.weighted([{ w: 5, v: 'bm_orchard' }, { w: 1.4, v: 'bt_broad' }, { w: 1, v: 'haystack' }, { w: 1.2, v: 'bm_hedge' }, { w: 0.7, v: 'bm_poplar' }]); b.place(k, x, z, { rot: k === 'bm_hedge' ? b.facing(x, z, 2) : r.range(0, 6.28), scale: r.range(0.88, 1.1) + s * 0.012 }); return true; }, 0.9); return; }
  b.scatter(b.cells(F, 0.4, 2.4), sp, () => 0.95, 0.35 + 0.3 * q, (x, z) => { b.place(r.weighted([{ w: 3, v: 'bh_heap' }, { w: 2, v: 'bh_column' }, { w: 1.4, v: 'rubble' }, { w: green ? 3 : c.theme.id === 'lightsands' ? 0 : 0.8, v: 'bt_thicket' }, { w: c.theme.id === 'lightsands' ? 2 : 0, v: 'bt_drift' }, { w: green ? 2 : c.theme.id === 'frostcrown' || c.theme.id === 'lightsands' ? 0 : 0.4, v: 'fern' }]), x, z, { variant: r.pick([0, 3, 4, 1]), scale: r.range(0.8, 1.05) }); return true; });
  b.scatter(b.cells(F, 2.4, 10.5), sp, (s) => 1.2 + s * 0.06, 0.4 + 0.35 * q, (x, z, s) => { const g = fbm2(x * 0.12, z * 0.12, 2, 91), k = b.headroom(x, z) < 5 ? 'bh_heap' : g > 0.25 ? r.pick(['bw_back', 'bh_arch', 'bw_seg', 'bh_column', 'bh_heap']) : r.weighted([{ w: 3, v: 'bh_column' }, { w: 1.6, v: 'bh_arch' }, { w: 2.4, v: 'bh_heap' }, { w: 1.5, v: 'bw_seg' }, { w: 1.6, v: green ? 'bt_broad' : c.theme.id === 'frostcrown' ? 'bt_pine' : c.theme.id === 'lightsands' ? 'bd_dune' : 'bt_bare' }, { w: c.theme.id === 'lightsands' ? 2.2 : 0, v: 'bd_sunken' }, { w: 1, v: 'pillar_broken' }, { w: 0.6, v: 'statue_broken' }]);
    b.place(k, x, z, { rot: b.facing(x, z, 2) + r.range(-0.6, 0.6), scale: r.range(0.9, 1.15) + (k === 'bw_back' ? -0.1 : s * 0.02), y: k === 'bw_back' ? c.field.heightAt(x, z) - 0.6 : undefined }); return true; }, 0.9);
}

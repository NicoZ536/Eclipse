import { type Move } from '../../core/move';
import { ExtraDefs } from '../../props';
import { SURF } from '../../geo/Geo';
import { blade, lathe, Part, tube } from '../../geo/Part';
import { SOLID } from '../../../contracts/ids';
import { fbm2, noise3 } from '../../core/noise';
import { inSunSpot, shoreOf } from '../liquids';
import { along, contours, runsOf, Spacing, type BorderKit, type Contour } from './common';
import { buildOasis } from './desert';
import { hang, boulder, shade, strata } from './shapes';

/** Uferstein: flach gelagerte, vom Wasser gerundete Bänke */
ExtraDefs.bs_shore = { n: 5, build(k, v) {
  const s = v * 11 + 3; strata(k, [[-1, -0.12, 0.42], [-0.12, 0.12, 0.2], [0.12, 0.34 + (v % 3) * 0.12, 0.02]].slice(0, v === 4 ? 2 : 3).map(([y0, y1, off], i) => ({ y0: y0!, y1: y1!, off: off!, w: 1 - i * 0.16, paint: k.rock({ c: shade(k.t.rock, i ? 0.06 : -0.25), topAmt: i === 2 ? k.t.mossAmt : 0.2, edge: 0.7 }) })), { w: 2.5, depth: 0.8, bow: 0.55, amp: 0.28, seed: s, block: [0.55, 1.2] });
  boulder(k, 0.9, -0.12, 0.75, 0.34, s + 1, k.rock({ topAmt: 0.3 }), 0.8); boulder(k, -0.8, -0.18, 0.85, 0.26, s + 2, k.rock({ topAmt: 0.2 }));
} };
/** Seerosen: gekerbte Blätter auf dem Spiegel, einzelne Blüten */
ExtraDefs.bs_lily = { n: 4, build(k, v) {
  for (let i = 0; i < 5 + v; i++) { const p = new Part(); const a = i * 2.4 + v, d = Math.sqrt(i) * 0.42, r = k.rnd(0.24, 0.42), x = Math.sin(a) * d, z = Math.cos(a) * d, n = 9, c = p.vert(x, 0.015, z); for (let j = 0; j <= n; j++) { const q = 0.3 + (j / n) * 5.7 + a; p.vert(x + Math.sin(q) * r, 0.03 + noise3(j, i, v) * 0.045, z + Math.cos(q) * r); } for (let j = 0; j < n; j++) p.tri(c, c + 1 + j, c + 2 + j);
  /* Welle läuft schräg unter dem Blatt durch, es wippt */ k.add(p, { move: { kind: 'hover', a: 0.028, ph: (px, _, pz) => px * 0.35 + pz * 0.22, d: 1.1 }, c: k.t.leafB, lo: k.t.leafA, y0: 0, y1: 0.05, vary: 0.35, edge: 0, surf: SURF.leaf, noAo: true, vivid: k.t.id === 'sanctum' }); }
  if (v % 2) for (let i = 0; i < 2; i++) { const x = i ? 0.45 : -0.1, z = i ? -0.3 : 0.2, ride: Move = { kind: 'hover', a: 0.028, ph: x * 0.35 + z * 0.22, d: 1.1 }, q = new Part(); for (let j = 0; j < 8; j++) q.add(blade(0.2, 0.11, 0.7, 2, 0.4).rotX(j % 2 ? 0.45 : 0.85).rotY((j / 8) * 6.283)); k.add(q.move(x, 0.05, z), { c: k.t.id === 'sanctum' ? '#c8fff0' : '#e8d4ea', lo: k.t.glow, vivid: true, noAo: true, edge: 0, move: ride }); k.add(lathe([[0.05, 0], [0.03, 0.07]], 5).move(x, 0.06, z), k.glow(k.t.warm, 0.8, { move: ride })); }
} };
/** Versunkenes: schräge Säulen, Bogen, Treppe, Haupt einer Statue */
ExtraDefs.bs_sunken = { n: 4, tall: true, build(k, v) {
  const st = (d = 0.08) => k.stone({ c: shade(k.t.stone, d), topAmt: 0.55, y0: -0.6 }), col = (h: number, s: number) => lathe([[0.36, -1.6], [0.34, h * 0.5], [0.3, h - 0.3], [0.32, h - 0.26], [0.32, h]], 12, 0.1).breakTop(h - 0.2, 0.35, 2, s);
  if (v === 0) { k.add(col(1.9, 1).rotZ(0.16).move(-0.9, 0, 0), st()); k.add(col(1, 2).rotZ(-0.1).rotX(0.1).move(0.9, 0, 0.3), st()); k.add(lathe([[0.34, 0], [0.33, 1.8]], 12, 0.1).rotX(1.35).rotY(0.7).move(0.2, -0.05, 0.7), st()); }
  else if (v === 1) { for (const x of [-1.25, 1.25]) { k.block(0.72, 3, 0.72, x, -1.3, 0, st(), { bevel: 0.07, segs: 3, rough: 0.03 }); k.block(0.95, 0.2, 0.95, x, 1.65, 0, st(0.16), { bevel: 0.05 }); } for (let i = 0; i < 9; i++) { if (i === 6) continue; const a = Math.PI - ((i + 0.5) / 9) * Math.PI; k.block(0.44, 0.52, 0.66, Math.cos(a) * 1.3, 1.62 + Math.sin(a) * 1.3, 0, st(0.1), { rz: a - Math.PI / 2, bevel: 0.05 }); } for (let i = 0; i < 4; i++) hang(k, -0.5 + i * 0.34, 2.75 - Math.abs(i - 1.5) * 0.16, 0.36, k.rnd(0.6, 1.4)); }
  else if (v === 2) { for (let i = 0; i < 5; i++) k.block(2.6 - i * 0.1, 0.3, 0.55, 0, -0.55 + i * 0.24, 0.9 - i * 0.48, st(i % 2 ? 0.02 : 0.12), { bevel: 0.05, segs: 3, rough: 0.03 }); k.add(col(1.5, 4).move(-1.5, 0, -0.8), st()); k.add(col(0.7, 5).move(1.5, 0, -0.8), st()); }
  else { k.block(1.7, 1.5, 1.7, 0, -1.2, 0, st(), { bevel: 0.1, rough: 0.03 }); k.add(lathe([[0.5, 0], [0.42, 0.4], [0.56, 1], [0.7, 1.3], [0.36, 1.5], [0.24, 1.62], [0.3, 1.8], [0.27, 2.05], [0.05, 2.2]], 9, 0.06).rough(0.03, 3, 2).rotZ(0.09).move(0, 0.26, 0), st(0.14)); k.add(tube([[0.45, 1.5, 0], [0.85, 1.2, 0.25], [0.8, 0.75, 0.6]], [0.17, 0.14, 0.1], 6), st(0.14)); hang(k, -0.5, 1.5, 0.35, 1.2); }
} };

export function buildWaterEdge(b: BorderKit, lines: Contour[], /** Hier steht schon eine gebaute Kante */ quay: (x: number, z: number) => boolean = () => false) {
  const { c, r } = b, F = SOLID.water, q = c.q.detail, id = c.theme.id, sp = new Spacing(3), reeds = id === 'ashlands' || id === 'citadel' || id === 'frostcrown' ? 0.1 : 0.55;
  for (const line of lines) for (const run of runsOf(c, line, F)) for (const p of along(run, () => 1.9)) {
    const g = fbm2(p.x * 0.14, p.z * 0.14, 2, 61), [nx, nz] = b.grad(p.x, p.z), x = p.x + nx * 0.5, z = p.z + nz * 0.5; if (quay(p.x, p.z) || !b.keep.free(x, z, 0.4)) continue;
    if (g > -0.1) { b.place('bs_shore', x, z, { rot: Math.atan2(nx, nz) + r.range(-0.3, 0.3), y: r.range(-0.12, -0.02), scale: r.range(0.75, 1.05) }); sp.add(x, z, 0.6); } else if (r.chance(reeds)) for (let i = 0; i < 2; i++) b.place('reeds', x + nx * r.range(0, 0.7) + nz * r.range(-0.7, 0.7), z + nz * r.range(0, 0.7) - nx * r.range(-0.7, 0.7), { y: -0.3, scale: r.range(0.75, 1.15) });
  }
  // Uferlinie an Mauern, Felsen und Trümmern: Bänke, Geröll und Schilf auf der tatsächlichen Schnittkante
  const S = shoreOf(c); if (S) for (const line of contours({ ...c, field: { ...c.field, sd: S.sd } }, 0.1)) for (const p of along(line, () => 1.7)) {
    if (c.field.sdAt(p.x, p.z) < 1.3 || c.field.sdAt(p.x, p.z) > 13) continue; const g = fbm2(p.x * 0.17, p.z * 0.17, 2, 73), nx = -p.dz, nz = p.dx, x = p.x + nx * 0.25, z = p.z + nz * 0.25; if (!b.keep.free(x, z, 0.4) || !sp.free(x, z, 0.5)) continue;
    if (g > 0.02) { b.place('bs_shore', x, z, { rot: Math.atan2(nx, nz) + r.range(-0.35, 0.35), y: r.range(-0.2, -0.06), scale: r.range(0.65, 1.05) }); sp.add(x, z, 0.7); }
    else if (r.chance(reeds * 0.6)) b.place('reeds', x + nx * r.range(0, 0.6), z + nz * r.range(0, 0.6), { y: -0.3, scale: r.range(0.75, 1.1) });
  }
  if (id === 'lightsands') buildOasis(b, F); // Spiegelfenster der Räume bleiben frei
  const open = (x: number, z: number, pad = 0) => !inSunSpot(c, x, z, pad);
  const pads = id === 'ashlands' || id === 'citadel' || id === 'valtheris' || id === 'frostcrown' || id === 'mistsea' ? 0 : 1, sunk = id === 'sanctum' ? 0.13 : id === 'valtheris' || id === 'citadel' ? 0.12 : id === 'frostcrown' || id === 'mistsea' ? 0 : 0.035;
  b.scatter(b.cells(F, 2.4, 11), sp, () => 2.1, sunk, (x, z) => { if (!open(x, z, 1.4)) return false; b.place('bs_sunken', x, z, { rot: b.facing(x, z, 2) + r.range(-0.7, 0.7), y: -0.25, scale: r.range(0.85, 1.15), tz: r.range(-0.08, 0.08) }); return true; }, 1.2);
  b.scatter(b.cells(F, 1, 9), sp, () => 1, 0.5 * q * pads, (x, z) => { if (fbm2(x * 0.13, z * 0.13, 2, 67) < 0.05 || !open(x, z)) return false; b.place('bs_lily', x, z, { y: -0.17, scale: r.range(0.8, 1.3) }); return true; });
  b.scatter(b.cells(F, 1.2, 10), sp, () => 1.5, id === 'mistsea' ? 0 : 0.12, (x, z) => { if (!open(x, z)) return false; b.place('bs_shore', x, z, { y: r.range(-0.4, -0.2), scale: r.range(0.5, 0.9) }); return true; });
}

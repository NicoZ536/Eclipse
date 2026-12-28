/**
 * Höhe und Abgrund: was man an den Kanten von Kette und Pass sieht. Die Platten bekommen einen klaren, leicht erhöhten Rand (dort hört das Begehbare auf), darunter läuft auf der Kette
 * die große Kette selbst, und ganz unten liegt winzig klein das Land. Klein heißt hier weit weg: Die Miniaturen stehen nur wenige Meter tief und wirken doch wie ein Tal.
 */
import type { Kit } from '../../props/kit';
import type { Paint } from '../../geo/Geo';
import { ExtraDefs } from '../../props';
import { box, lathe, tube, type Part, type V3 } from '../../geo/Part';
import { GROUND, SOLID } from '../../../contracts/ids';
import { fbm2 } from '../../core/noise';
import { along, runsOf, Spacing, type BorderKit, type Contour } from './common';
import { floe, shade, snowPaint } from './shapes';

const iron = (k: Kit, d = 0, o: Partial<Paint> = {}): Paint => k.metal({ c: shade('#7f879e', d), lo: '#262b40', edge: 0.9, vary: 0.12, ...o });
/** Kettenglied aus Rundeisen: lang in x, breit in z, Mitte auf Höhe 0 */
function loop(long: number, wide: number, r: number, sides = 7): Part {
  const R = wide / 2, s = long / 2 - R, path: V3[] = []; for (const k of [1, -1]) for (let i = 0; i <= 9; i++) { const a = -Math.PI / 2 + (i / 9) * Math.PI; path.push([k * (s + Math.cos(a) * R), 0, k * Math.sin(a) * R]); }
  path.push(path[0]!, path[1]!); return tube(path, [r], sides);
}
/** Eiserner Plattenrand, Front +Z zeigt in die Tiefe: Wulst mit Nieten, darunter Flansch und Träger. 1 mit Halterung und Kette, 2 mit Laterne unter der Kante */
ExtraDefs.be_iron = { n: 4, build(k, v) {
  k.block(1.16, 0.2, 0.42, 0, -0.06, -0.06, iron(k, 0, { c: '#6d80ad', edge: 0.45 }), { bevel: 0.06 }); k.block(1.1, 0.5, 0.2, 0, -0.56, 0.1, iron(k, -0.06), { bevel: 0.04 }); k.block(1.12, 0.16, 0.5, 0, -0.74, 0, iron(k, 0.08), { bevel: 0.04 });
  k.add(lathe([[0.1, 0], [0.09, 0.06], [0.03, 0.1]], 7).move(0, 0.13, -0.06), iron(k, 0.34, { c: '#c09a58' })); if (v % 2) k.add(lathe([[0.09, 0], [0.07, 0.06]], 6).rotX(1.571).move(0.1, -0.3, 0.2), iron(k, 0.2));
  if (v < 3) k.block(0.26, 1.2 + v * 0.7, 0.3, 0, -1.9 - v * 0.7, -0.22, iron(k, -0.18), { bevel: 0.04 });
  if (v === 1) { k.block(0.3, 0.24, 0.5, 0.3, -0.98, 0.16, iron(k, 0.1), { bevel: 0.04 }); for (let i = 0; i < 6; i++) k.add(loop(0.52, 0.3, 0.055, 5).rotZ(1.571).rotY(i % 2 ? 1.571 : 0).move(0.3, -1.25 - i * 0.38, 0.3), iron(k, 0.05)); }
  if (v === 2) { k.add(tube([[0.2, -0.7, 0.2], [0.2, -0.86, 0.5], [0.2, -1.1, 0.52]], [0.04], 5), iron(k, 0.1)); k.block(0.24, 0.32, 0.24, 0.2, -1.46, 0.52, k.glow(k.t.warm, 0.9), { bevel: 0.03 }); k.block(0.32, 0.07, 0.32, 0.2, -1.13, 0.52, iron(k), { bevel: 0.02 }); k.block(0.3, 0.06, 0.3, 0.2, -1.52, 0.52, iron(k), { bevel: 0.02 }); }
} };
/** Rand hölzerner Platten: Randbohle, Balkenköpfe, Stützen nach unten */
ExtraDefs.be_beam = { n: 3, build(k, v) {
  const W = (d: number) => k.wood({ c: shade(k.t.wood, d) }); k.block(1.16, 0.24, 0.42, 0, -0.08, -0.06, k.wood({ c: '#8a5a34', edge: 0.3 }), { bevel: 0.05, rough: 0.02 }); k.block(1.12, 0.3, 0.16, 0, -0.4, 0.02, W(-0.08), { bevel: 0.03 });
  for (const x of [0]) k.block(0.24, 0.24, 0.7, x, -0.64, 0.02, W(0.1), { bevel: 0.03 }); for (const x of [0.3]) k.block(0.06, 0.05, 0.06, x, 0.15, -0.02, iron(k, 0.2), { bevel: 0.01 });
  if (v !== 1) { k.block(0.26, 2.6, 0.26, v ? 0.2 : -0.2, -3.1, -0.2, W(-0.12), { bevel: 0.03 }); k.add(box(0.18, 1.9, 0.18, 0.03).rotZ(v ? 0.75 : -0.75).move(v ? -0.3 : 0.2, -2, -0.2), W(-0.06)); } else k.block(1.1, 0.2, 0.2, 0, -1.5, -0.3, W(-0.14), { bevel: 0.03 });
} };
/** Die große Kette unter den Stegen: 0 liegendes Glied, 1 hochkant, 2 gerissen */
ExtraDefs.be_strand = { n: 3, tall: true, build(k, v) {
  const P = iron(k, -0.2, { c: '#5b6380' }); if (v === 1) { k.add(loop(6.6, 3.1, 0.52, 8).rotX(1.571), P); return; }
  if (v === 2) { k.add(tube([[-3, 0, -0.6], [-2.6, 0, -2.2], [-1, 0, -2.9], [1.6, 0, -2.8], [2.9, 0.2, -1.7]], [0.62, 0.62, 0.6, 0.58, 0.34], 8), P); k.add(tube([[-3, 0, -0.6], [-2.8, 0, 1.4], [-1.4, 0, 2.7], [0.6, -0.1, 2.9]], [0.62, 0.62, 0.6, 0.3], 8), P); return; }
  k.add(loop(8.4, 6.2, 0.62, 8), P); for (const s of [-1, 1]) k.add(lathe([[0.76, -0.24], [0.8, 0], [0.76, 0.24]], 9, 0, false).rotZ(1.571).move(s * 0.4, 0, s * 3.1), iron(k, -0.02));
} };
/** Wolkenbank tief unter den Platten: gezeichnete Ballen mit heller Oberseite */
ExtraDefs.be_cloud = { n: 3, tall: true, build(k, v) {
  k.g.motion = { kind: 'hover', a: 0.22, d: 0.16 }; const P: Paint = { c: '#a9b2da', lo: '#5d69a0', vary: 0.05, edge: 0.1, noAo: true, smooth: true };
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * (1.15 + v * 0.12), r = [0.8, 1.35, 1.75, 1.5, 1.15, 0.7][(i + v) % 6]!; k.add(floe(r, r * 0.72, r * 0.34, r * 0.16, r * 0.22, i + v * 9, 9).move(x, 0, Math.sin(i * 2 + v) * 0.5), P); }
} };
/** Land im Tal, winzig: 0 bis 2 Wipfel eines Tannenwalds, 3 Weiler mit Licht in den Fenstern */
ExtraDefs.be_vale = { n: 4, tall: true, build(k, v) {
  const fir = (x: number, z: number, h: number, light: number) => {
    k.add(lathe([[h * 0.34, 0], [h * 0.17, h * 0.3], [h * 0.27, h * 0.28], [h * 0.12, h * 0.58], [h * 0.19, h * 0.56], [0.01, h * 0.96]], 6, 0.1).move(x, 0, z), { c: light > 0.5 ? '#7fae9c' : '#5f8f88', lo: '#2c4a5e', vary: 0.1, edge: 0.25, noAo: true, glow: 0.22 });
    k.add(lathe([[h * 0.13, h * 0.62], [0.01, h * 1.02]], 5).move(x, 0, z), { ...snowPaint(k), glow: 0.4 });
  };
  for (let i = 0; i < (v < 3 ? 11 : 6); i++) { const a = i * 2.4 + v, d = v === 3 ? 1.8 + (i % 3) * 0.2 : 0.3 + Math.sqrt(i / 11) * 2; fir(Math.sin(a) * d, Math.cos(a) * d, k.rnd(1.1, 1.75), k.rnd(0, 1)); }
  if (v === 3) for (const [x, z, r] of [[-0.75, 0.1, 0.4], [0.45, -0.6, -0.3], [0.6, 0.7, 1.1]] as const) { k.add(box(0.7, 0.36, 0.5, 0.02).rotY(r).move(x, 0, z), k.wood({ c: '#6a6884', glow: 0.2 })); k.add(box(0.55, 0.55, 0.55, 0.02).rotX(0.785).scale(1.4, 0.72, 0.92).rotY(r).move(x, 0.28, z), { ...snowPaint(k), c: '#ccd8ee', glow: 0.35 }); k.add(box(0.14, 0.16, 0.58, 0.01).rotY(r).move(x, 0.1, z), k.glow('#ffb648', 1)); }
} };

/** Kante der Kette: Eisen unter Stein und Platten, Balken unter Holz. Öffnungen im Boden wechseln ab: geschlossener Eisenrand, aufgebrochener Rand mit fehlenden Stücken, Bohlen; im Holzboden entsprechend Bohlen, aufgebrochen, Eisen */
export function chainEdge(b: BorderKit, line: Contour) {
  const { c, r } = b, { w } = c.map, hole = line.closed && line.pts.length < 70, [x0, z0] = line.pts.reduce(([x, z], q) => [x + q[0] / line.pts.length, z + q[1] / line.pts.length], [0, 0]);
  const look = hole ? (Math.floor(x0 * 0.7) + Math.floor(z0 * 1.3) * 2) % 3 : 0, from = fbm2(x0, z0, 2, 93) * 9;
  for (const p of along(line, () => 1)) {
    const [nx, nz] = b.grad(p.x, p.z, 1.3), inner = c.map.ground[Math.floor(p.z - nz * 1.2) * w + Math.floor(p.x - nx * 1.2)], wood = (inner === GROUND.wood) !== (look === 2);
    const torn = look === 1 ? Math.sin(Math.atan2(p.x - x0, p.z - z0) * 3 + from) : 0; if (torn > 0.25) continue;
    const kind = wood ? 'be_beam' : 'be_iron', variant = wood ? r.weighted([{ w: 1, v: 0 }, { w: 4, v: 1 }, { w: 1, v: 2 }]) : r.weighted([{ w: 3, v: 0 }, { w: 1, v: 1 }, { w: 1, v: 2 }, { w: 12, v: 3 }]);
    for (const off of [-0.16, 0.12, 0.4]) if (b.place(kind, p.x + nx * off, p.z + nz * off, { variant, rot: Math.atan2(nx, nz) + (torn ? r.range(-0.22, 0.22) : 0), y: torn ? -r.next() * 0.14 : 0, scale: 1 })) break; // Steht etwas dicht an der Kante, weicht der Rand ein Stück hinaus
  }
}
/** Die große Kette läuft unter jedem Steg von Platz zu Platz; seitlich stehen die liegenden Glieder über */
export function chainBelow(b: BorderKit, sp: Spacing) {
  const { rooms } = b.c.map;
  for (const p of rooms) for (const j of p.links) {
    const q = rooms[j]; if (!q || q.id <= p.id) continue; const dx = q.x - p.x, dz = q.z - p.z, len = Math.hypot(dx, dz), rot = -Math.atan2(dz, dx), n = Math.floor(len / 5.6);
    for (let i = 0; i <= n; i++) { const t = (i + 0.5) / (n + 1), x = p.x + dx * t, z = p.z + dz * t; b.c.place({ kind: 'be_strand', variant: i % 2, x, z, rot, y: i % 2 ? -2.3 : -2.1, scale: 1 }); if (b.sd(x, z) > -4) sp.add(x, z, 3); }
  }
}
/** Was tief unter allem liegt */
export function valley(b: BorderKit, sp: Spacing, clouds: boolean) {
  const { r } = b;
  if (clouds) b.scatter(b.cells(SOLID.void, 4.5, 15), sp, () => 3.1, 0.3, (x, z) => { if (fbm2(x * 0.05, z * 0.05, 2, 91) < -0.12) return false; b.place('be_cloud', x, z, { y: -4.3 - r.next() * 1.1, rot: r.range(-0.35, 0.35) + Math.PI / 4, scale: r.range(0.85, 1.35) }); return true; });
  else b.scatter(b.cells(SOLID.void, 2.4, 13), new Spacing(4), () => 1.7, 0.7, (x, z) => { if (fbm2(x * 0.07, z * 0.07, 2, 92) < -0.18) return false; b.place('be_vale', x, z, { variant: r.weighted([{ w: 4, v: 0 }, { w: 4, v: 1 }, { w: 4, v: 2 }, { w: 1, v: 3 }]), y: -5.2 - r.next() * 0.5, scale: r.range(0.85, 1.2) }); return true; });
}

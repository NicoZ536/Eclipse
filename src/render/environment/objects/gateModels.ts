import { hashString, Rng } from '../../../core/rng';
import { Geo, SURF } from '../../geo/Geo';
import { box, ico, lathe, Part, plate, rock, tube, type V3 } from '../../geo/Part';
import { Kit } from '../../props/kit';
import { applyCarving, arc, carving, coals, horn, rune } from '../../props/magicKit';
import type { Theme } from '../theme';

/** Torgeometrie, auf die Länge des Durchgangs zugeschnitten (entlang x, Mitte im Ursprung). Teil „frame“ steht, „move“ fährt. */
export const GATE_H = 2.5;
/** Fußpunkte der beiden Pfosten (±x), Halbbreite, Höhe für den Rückzug vor dem Helden */
export const gateFoot = (look: string, len: number): readonly [number, number, number] => (look === 'portcullis' ? [len / 2 + 0.4, 0.6, 3.6] : [len / 2 + 0.12, 0.3, 2.2]);
type Out = { frame: Geo | null; move: Geo | null };
const kit = (t: Theme, seed: number) => { const g = new Geo(seed % 997), k = new Kit(g, t, seed, 0); return { g, k }; };

function thorns(t: Theme, len: number, seed: number): Out {
  const { g, k } = kit(t, seed), r = new Rng(seed), bark = k.bark({ c: t.id === 'ashlands' ? '#4a3a34' : '#5b4a58', lo: '#171019', topAmt: 0 }), spike = k.bone({ c: '#cdbfa4', lo: '#5a3a44' }), n = Math.max(5, Math.round(len * 2.1));
  // dicke, umeinander geschlungene Bögen; jede Ranke wurzelt beidseits im Boden
  for (let i = 0; i < n; i++) { const x0 = -len / 2 + ((i + 0.5) / n) * len + r.range(-0.2, 0.2), dir = i % 2 ? 1 : -1, span = r.range(0.9, 1.7) * dir, h = r.range(1.5, 2.3) * [1.1, 0.5, 0.78][i % 3]!, z = r.range(-0.34, 0.34), p: V3[] = [], rad: number[] = [], big = i % 3 === 0; for (let j = 0; j <= 9; j++) { const u = j / 9, w = u * 7 + i; p.push([x0 + span * (u - 0.5) * 1.1 + Math.sin(w) * 0.2, -0.25 + Math.sin(u * Math.PI * (big ? 0.72 : 0.94)) * (h + 0.25), z + Math.cos(w * 1.2) * 0.26]); rad.push((big ? 0.25 : 0.17) * (1 - u * (big ? 0.9 : 0.45))); } k.add(tube(p, rad, 6, 0.22, i), bark);
    for (let j = 1; j < 9; j += i % 3 === 0 ? 1 : 2) { const q = p[j]!, a = j * 2.4 + i, R = rad[j]!, l = 0.24 + R * 1.5; k.add(horn([q[0], q[1], q[2]], [q[0] + Math.cos(a) * (R + l * 0.5), q[1] + 0.03, q[2] + Math.sin(a) * (R + l * 0.5)], [q[0] + Math.cos(a) * (R + l), q[1] + l * 0.75, q[2] + Math.sin(a) * (R + l)], R * 0.5 + 0.03, 3), spike); } }
  for (let i = 0; i < n; i += 2) { const x = -len / 2 + ((i + 0.3) / n) * len; k.add(ico(0.1, 0).scale(1, 1.3, 1).move(x, r.range(0.6, 1.5), r.range(0.1, 0.35)), k.glow('#ffb648', 0.62)); }
  const f = kit(t, seed + 5); for (let i = 0; i < n * 2; i++) f.k.add(rock(r.range(0.16, 0.34), r.range(0.1, 0.2), r.range(0.16, 0.3), i, 1).move(-len / 2 + ((i + 0.5) / (n * 2)) * len, 0, r.range(-0.55, 0.55)), f.k.rock()); return { frame: f.g, move: g };
}
/** Sperrgitter: zwei ungleiche Pfosten mit abgebrochenen Sturzstummeln, dazwischen eine Schwelle mit Schlitz. „move“ ist das Speergitter. */
function portcullis(t: Theme, len: number, seed: number): Out {
  const { g, k } = kit(t, seed), st = k.stone(), W = gateFoot('portcullis', len)[0], dark = { c: '#14101c', lo: '#14101c', vivid: true, vary: 0, edge: 0, noAo: true };
  for (const s of [-1, 1]) {
    const x = s * W, whole = s < 0, H = whole ? 2.9 : 2.7; k.block(1.1, 0.34, 1.3, x, 0, 0, st, { rough: 0.02, segs: 2 }); k.masonry(0.86, H, 0.95, st, { x, y: 0.34, bh: 0.5, bw: 0.86, top: whole ? undefined : (q) => 2.35 - q * 1.1 });
    if (whole) { k.block(1.15, 0.24, 1.25, x, H + 0.34, 0, st, { rough: 0.02 }); k.add(lathe([[0.36, 0], [0.4, 0.1], [0.12, 0.62], [0, 0.95]], 4).rotY(0.785).move(x, H + 0.56, 0), st); }
    else k.block(0.8, 0.26, 0.9, x + 0.05, 2.5, 0.02, st, { rough: 0.03, rz: -0.24, ry: 0.12 });
    // Rest des Sturzes: Kragstein und schräg gebrochener Bogenansatz
    k.block(0.42, 0.34, 0.8, x - s * 0.58, whole ? 2.5 : 1.95, 0, st, { rough: 0.03, rz: s * 0.08 }); if (whole) k.add(plate([[0, 0], [0.5, 0.06], [0.72, 0.3], [0.5, 0.42], [0, 0.46]], 0.72, 0.05).scale(-s, 1, 1).move(x - s * 0.36, 2.82, 0), st);
    k.block(0.12, 2.0, 0.42, s * (len / 2 + 0.02), 0.1, 0, k.metal({ c: '#565c6a' }), { bevel: 0.02 }); const c = carving(); rune(c, s > 0 ? 5 : 2, x, 1.35, 0.62, 0.515, 0.07); applyCarving(k, c, t.glow, (p) => p, false);
  }
  const n = Math.max(2, Math.round(len / 1.05)); for (let i = 0; i < n; i++) for (const z of [-0.36, 0.36]) k.block(len / n - 0.05, 0.13, 0.5, -len / 2 + ((i + 0.5) / n) * len, -0.03, z, st, { rough: 0.02, ry: k.rnd(-0.03, 0.03) }); k.add(box(len, 0.03, 0.24, 0).move(0, 0, 0), dark); for (let i = 0; i < 4; i++) k.add(rock(k.rnd(0.14, 0.26), 0.14, 0.2, i, 1).move(W - 0.9 - i * 0.24, 0.05, i % 2 ? 0.72 : -0.7), st);
  const m = kit(t, seed + 9), ir = m.k.metal({ c: '#6d7382', edge: 0.9 }), br = m.k.metal({ c: '#b08a4e', edge: 0.9 }), bars = Math.max(3, Math.round(len / 0.5)) | 1, at = (i: number) => -len / 2 + ((i + 0.5) / bars) * len;
  for (let i = 0; i < bars; i++) { const h = GATE_H - 0.42 - (i % 2) * 0.24 - m.k.rnd(0, 0.12), p = box(0.11, h, 0.11, 0.02); p.add(lathe([[0.05, 0], [0.13, 0.06], [0.1, 0.16], [0, 0.46]], 4).move(0, h - 0.04, 0)); m.k.add(p.rotZ(m.k.rnd(-0.025, 0.025)).move(at(i), 0, 0), ir); }
  for (const y of [0.5, 1.5]) { m.k.add(box(len - 0.04, 0.15, 0.17, 0.03).move(0, y, 0), ir); for (let i = 0; i < bars; i += 2) m.k.add(ico(0.075, 0).scale(1, 1, 0.7).move(at(i), y + 0.075, 0.1), br); }
  // Schloss: schwarze Sonne mit Strahlenkranz
  const sun = new Part(); for (let i = 0; i < 12; i++) sun.add(plate([[-0.07, 0.36], [0.07, 0.36], [0, i % 2 ? 0.52 : 0.64]], 0.07, 0.01).rotZ((i / 12) * 6.283)); m.k.add(sun.move(0, 1.2, 0), br); m.k.add(lathe([[0.4, 0], [0.42, 0.1], [0.36, 0.16], [0, 0.17]], 16).rotX(1.571).move(0, 1.2, 0.02), m.k.metal({ c: '#3a3646', lo: '#0c0a14' })); return { frame: g, move: m.g };
}
/** Fuß von Schleier und Flammenwand: Ankersteine an den Enden, Runen- bzw. Glutschwelle dazwischen */
function sill(t: Theme, len: number, seed: number, fire: boolean): Out {
  const { g, k } = kit(t, seed), st = fire ? k.rock({ c: '#4d423f', lo: '#100b0a', topAmt: 0.1 }) : k.stone({ topAmt: 0 }), col = fire ? '#ff7a24' : '#b04bff';
  for (const s of [-1, 1]) { const x = s * (len / 2 + 0.12); k.block(0.72, 0.26, 0.8, x, 0, 0, st, { rough: 0.03 }); if (fire) { k.add(horn([x, 0.2, 0], [x + s * 0.3, 1.1, 0], [x - s * 0.12, 1.95, 0], 0.25, 6), st); coals(k, x - s * 0.42, 0.05, 0.1, 0.22, 4); } else { k.add(plate([[-0.24, 0], [0.24, 0], [0.2, 1.7], [0.02, 2.25], [-0.19, 1.85]], 0.44, 0.07).map((a, b, c) => [a, b, c * (1 - b * 0.18)]).move(x, 0.24, 0), st); const c = carving(); for (let i = 0; i < 3; i++) rune(c, i * 2 + (s > 0 ? 1 : 0), x, 0.5 + i * 0.46, 0.3, 0.235, 0.05); applyCarving(k, c, col, (p) => p.map((a, b, d) => [a, b, d * (1 - (b - 0.24) * 0.18)]), false); applyCarving(k, c, col, (p) => p.map((a, b, d) => [a, b, -d * (1 - (b - 0.24) * 0.18)]), false); } }
  const n = Math.max(2, Math.round(len / 0.72)); for (let i = 0; i < n; i++) { const x = -len / 2 + ((i + 0.5) / n) * len; if (fire) { k.add(rock(0.3, 0.16, 0.24, i, 1).move(x, 0.02, i % 2 ? 0.36 : -0.34), st); k.add(box(len / n - 0.1, 0.05, 0.16, 0).rotY((i % 2 ? 1 : -1) * 0.25).move(x, 0.02, 0), k.glow('#ff6a1e', 0.62, { flicker: true })); } else { k.block(len / n - 0.05, 0.12, 0.7, x, -0.02, 0, st, { rough: 0.015 }); const c = carving(); if (i % 2) arc(c, 0, 0, 0.13, 0, 6.283, 0, 0.045, 8); else rune(c, i, 0, -0.15, 0.3, 0, 0.05); k.add(c.lit.rotX(-1.571).move(x, 0.112, 0), k.glow(col, 0.9)); } }
  if (fire && t.id !== 'ashlands') for (let i = 0; i < 4; i++) k.add(tube([[-len / 2 + (i + 0.3) * (len / 4), 0.05, -0.2], [-len / 2 + (i + 0.9) * (len / 4), 0.12, 0.2]], [0.08, 0.06], 5, 0.2, i), { c: '#3a2c26', lo: '#0c0807', surf: SURF.wood }); return { frame: g, move: null };
}
export function buildGate(look: string, t: Theme, len: number): Out { const seed = hashString(look + len.toFixed(1)); return look === 'thorns' ? thorns(t, len, seed) : look === 'portcullis' ? portcullis(t, len, seed) : sill(t, len, seed, look === 'fire'); }

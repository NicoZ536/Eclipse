import { hashString, Rng } from '../../../core/rng';
import { Geo, SURF } from '../../geo/Geo';
import { box, ico, lathe, Part, plate, rock, tube, type V3 } from '../../geo/Part';
import { Kit } from '../../props/kit';
import { applyCarving, arc, carving, coals, horn, rune } from '../../props/magicKit';
import { icePaint, icicles, snowCap, snowHeap } from '../borders/shapes';
import { brass, patina, tileBlue } from '../../props/desertKit';
import type { Theme } from '../theme';

/** Torgeometrie, auf die Länge des Durchgangs zugeschnitten (entlang x, Mitte im Ursprung). Teil „frame“ steht, „move“ fährt. */
export const GATE_H = 2.5;
type Out = { frame: Geo | null; move: Geo | null };
const kit = (t: Theme, seed: number) => { const g = new Geo(seed % 997), k = new Kit(g, t, seed, 0); return { g, k }; };

function thorns(t: Theme, len: number, seed: number): Out {
  const { g, k } = kit(t, seed), r = new Rng(seed), bark = k.bark({ c: t.id === 'ashlands' ? '#4a3a34' : '#5b4a58', lo: '#171019', topAmt: 0 }), spike = k.bone({ c: '#cdbfa4', lo: '#5a3a44' }), n = Math.max(5, Math.round(len * 2.1));
  // dicke, umeinander geschlungene Bögen; jede Ranke wurzelt beidseits im Boden
  for (let i = 0; i < n; i++) { const x0 = -len / 2 + ((i + 0.5) / n) * len + r.range(-0.2, 0.2), dir = i % 2 ? 1 : -1, span = r.range(0.9, 1.7) * dir, h = r.range(1.5, 2.3) * [1.1, 0.5, 0.78][i % 3]!, z = r.range(-0.34, 0.34), p: V3[] = [], rad: number[] = [], big = i % 3 === 0; for (let j = 0; j <= 9; j++) { const u = j / 9, w = u * 7 + i; p.push([x0 + span * (u - 0.5) * 1.1 + Math.sin(w) * 0.2, -0.25 + Math.sin(u * Math.PI * (big ? 0.72 : 0.94)) * (h + 0.25), z + Math.cos(w * 1.2) * 0.26]); rad.push((big ? 0.25 : 0.17) * (1 - u * (big ? 0.9 : 0.45))); } k.add(tube(p, rad, 6, 0.22, i), bark);
    for (let j = 1; j < 9; j += i % 3 === 0 ? 1 : 2) { const q = p[j]!, a = j * 2.4 + i, R = rad[j]!, l = 0.24 + R * 1.5; k.add(horn([q[0], q[1], q[2]], [q[0] + Math.cos(a) * (R + l * 0.5), q[1] + 0.03, q[2] + Math.sin(a) * (R + l * 0.5)], [q[0] + Math.cos(a) * (R + l), q[1] + l * 0.75, q[2] + Math.sin(a) * (R + l)], R * 0.5 + 0.03, 3), spike); } }
  for (let i = 0; i < n; i += 2) { const x = -len / 2 + ((i + 0.3) / n) * len; k.add(ico(0.1, 0).scale(1, 1.3, 1).move(x, r.range(0.6, 1.5), r.range(0.1, 0.35)), k.glow('#ffb648', 0.62)); }
  // offen bleibt nur Wurzelgeröll an den Enden, die Mitte ist frei
  const f = kit(t, seed + 5); for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, u = (i >> 1) / 5; f.k.add(rock(r.range(0.2, 0.38) * (1.1 - u * 0.5), r.range(0.12, 0.24) * (1.1 - u * 0.6), r.range(0.18, 0.32) * (1.1 - u * 0.5), i, 1).move(s * (len / 2 + 0.15 - u * Math.min(1.5, len * 0.22)), 0, r.range(-0.55, 0.55)), f.k.rock()); } return { frame: f.g, move: g };
}
/** Sperrgitter: zwei ungleiche Pfosten mit abgebrochenen Sturzstummeln, dazwischen Trittplatten in Laufrichtung mit einzelnen Stablöchern (kein durchgehender Schlitz: der las sich offen als Sperrlinie). „move“ ist das Speergitter. */
function portcullis(t: Theme, len: number, seed: number): Out {
  const { g, k } = kit(t, seed), frost = t.id === 'frostcrown', dry = t.id === 'lightsands', st = k.stone(frost ? { topAmt: 0.9 } : {}), W = len / 2 + 0.4, tread = frost ? { ...st, topAmt: 0.35 } : st, dark = { c: frost ? '#24262c' : '#1d1a17', lo: '#1d1a17', vivid: true, vary: 0, edge: 0, noAo: true };
  for (const s of [-1, 1]) {
    const x = s * W, whole = s < 0, H = whole ? 2.9 : 2.7, wide = len > 4; k.block(1.1, 0.34, 1.3, x, 0, 0, st, { rough: 0.02, segs: 2 }); k.masonry(0.86, H, 0.95, st, { x, y: 0.34, bh: 0.5, bw: 0.86, top: whole ? undefined : (q) => 2.35 - q * 1.1 });
    if (whole) { k.block(1.15, 0.24, 1.25, x, H + 0.34, 0, st, { rough: 0.02 }); k.add(lathe([[0.36, 0], [0.4, 0.1], [0.12, 0.62], [0, 0.95]], 4).rotY(0.785).move(x, H + 0.56, 0), st); }
    else k.block(0.8, 0.26, 0.9, x + 0.05, 2.5, 0.02, st, { rough: 0.03, rz: -0.24, ry: 0.12 });
    // Rest des Sturzes: Kragstein und schräg gebrochener Bogenansatz
    k.block(0.34, 0.34, 0.8, x - s * 0.5, whole ? 2.5 : 1.95, 0, st, { rough: 0.03, rz: s * 0.08 }); if (whole && wide) k.add(plate([[0, 0], [0.5, 0.06], [0.72, 0.3], [0.5, 0.42], [0, 0.46]], 0.72, 0.05).scale(-s, 1, 1).move(x - s * 0.36, 2.82, 0), st);
    k.block(0.12, 2.0, 0.42, s * (len / 2 + 0.02), 0.1, 0, k.metal({ c: '#565c6a' }), { bevel: 0.02 }); const c = carving(); rune(c, s > 0 ? 5 : 2, x, 1.35, 0.62, 0.515, 0.07); applyCarving(k, c, t.glow, (p) => p, false);
    if (dry) { snowHeap(k, x + s * 0.25, 0.62, 0.95, 0.55, whole ? 3 : 8); snowHeap(k, x + s * 0.3, -0.7, 0.8, 0.4, whole ? 5 : 9); k.add(box(0.92, 0.24, 1.0, 0.015).move(x, 1.86, 0), tileBlue); }
    if (frost) { // Schnee auf Pfosten und Stummeln, Eis an allem, was übersteht
      snowHeap(k, x + s * 0.2, 0.72, 0.75, 0.42, whole ? 3 : 8); if (whole) { snowCap(k, 1.14, 1.2, x, H + 0.55, 0, { h: 0.16, over: 0.06 }); k.add(lathe([[0.27, 0], [0.13, 0.4], [0, 0.56]], 6).rough(0.03, 3, 2).move(x, H + 0.98, 0), { c: t.moss, lo: '#7f91b8', smooth: true, surf: SURF.leaf, noAo: true, vary: 0.04, edge: 0.1 }); icicles(k, x - 0.55, x + 0.55, H + 0.36, 0.6, 6, 0.7); } else snowCap(k, 0.84, 0.9, x + 0.05, 2.72, 0.02, { h: 0.24, over: 0.05, rz: -0.24 });
      icicles(k, x - s * 0.5 - 0.17, x - s * 0.5 + 0.17, whole ? 2.52 : 1.97, 0.3, 4, 0.6);
    }
  }
  const bars = Math.max(3, Math.round(len / 0.5)) | 1, mid = bars >> 1, at = (i: number) => -len / 2 + ((i + 0.5) / bars) * len, post = (i: number) => i !== mid && (i - mid) % 4 === 0;
  // Platten zur Mitte hin länger: der Weg läuft sichtbar hindurch
  const n = Math.max(2, Math.round(len / 0.95)), cut = Array.from({ length: n + 1 }, (_, i) => -len / 2 + ((i + (i % n ? k.rnd(-0.22, 0.22) : 0)) / n) * len); for (let i = 0; i < n; i++) { const x0 = cut[i]!, x1 = cut[i + 1]!, u = 1 - Math.abs((i + 0.5) / n - 0.5) * 2, d = 0.95 + Math.min(0.75, u * len * 0.12) + k.rnd(-0.16, 0.16); k.block(x1 - x0 - 0.06, 0.12, d, (x0 + x1) / 2, -0.04, k.rnd(-0.12, 0.12), tread, { rough: 0.02, ry: k.rnd(-0.04, 0.04) }); }
  for (let i = 0; i < bars; i++) { const p = post(i), w = p ? 0.3 : 0.13; k.add(box(w, 0.02, w, 0).move(at(i), 0.075, 0), p ? dark : { ...dark, c: '#4a4354', lo: '#2c2638' }); }
  for (let i = 0; i < 4; i++) k.add(rock(k.rnd(0.14, 0.26), 0.14, 0.2, i, 1).move(W - 0.9 - i * 0.24, 0.05, i % 2 ? 0.72 : -0.7), st);
  const m = kit(t, seed + 9), ir = dry ? patina(m.k, { c: '#8f7a52', lo: '#3f6a62' }) : m.k.metal(frost ? { c: '#8c9db2', edge: 1, top: t.moss, topAmt: 1 } : { c: '#6d7382', edge: 0.9 }), br = dry ? brass(m.k) : m.k.metal({ c: frost ? '#b4c2d0' : '#b08a4e', edge: 0.9 });
  for (let i = 0; i < bars; i++) { if (post(i)) { m.k.add(box(0.24, 2.1, 0.24, 0.04).move(at(i), 0, 0), ir); m.k.add(lathe([[0.1, 0], [0.22, 0.07], [0.15, 0.18], [0, 0.46]], 4).rotY(0.785).move(at(i), 2.06, 0), br); continue; } const h = GATE_H - 0.42 - (i % 2) * 0.24 - m.k.rnd(0, 0.12), p = box(0.11, h, 0.11, 0.02); p.add(lathe([[0.05, 0], [0.13, 0.06], [0.1, 0.16], [0, 0.46]], 4).move(0, h - 0.04, 0)); m.k.add(p.rotZ(m.k.rnd(-0.025, 0.025)).move(at(i), 0, 0), ir); }
  for (const y of [0.5, 1.5]) { m.k.add(box(len - 0.04, 0.15, 0.17, 0.03).move(0, y, 0), ir); for (let i = 0; i < bars; i += 2) m.k.add(ico(0.075, 0).scale(1, 1, 0.7).move(at(i), y + 0.075, 0.1), br); }
  if (frost) { icicles(m.k, -len / 2 + 0.1, len / 2 - 0.1, 1.51, 0.07, Math.round(len * 3), 0.62); icicles(m.k, -len / 2 + 0.1, len / 2 - 0.1, 0.51, 0.07, Math.round(len * 2.4), 0.36); for (let i = 1; i < bars; i += 3) m.k.add(rock(0.17, 0.3, 0.15, i, 0).move(at(i), 1.36, 0.02), icePaint(m.k)); }
  // Kreuzstreben je Feld zwischen den schweren Stäben: gesperrt liest sich auch bei 11 m als eine Fläche
  const X = [0, ...Array.from({ length: bars }, (_, i) => i).filter((i) => post(i) || i === mid), bars - 1].filter((v, i, l) => !i || v - l[i - 1]! > 1); for (let i = 1; i < X.length; i++) for (const s of [-1, 1]) { const a = at(X[i - 1]!), b = at(X[i]!), L = Math.hypot(b - a, 1); m.k.add(box(L, 0.1, 0.05, 0).move(0, -0.05, 0).rotZ(s * Math.atan2(1, b - a)).move((a + b) / 2, 1.07, s * 0.075), ir); }
  // Schloss: schwarze Sonne mit Strahlenkranz und glimmendem Ring auf beiden Seiten
  const sun = new Part(); for (let i = 0; i < 12; i++) sun.add(plate([[-0.07, 0.36], [0.07, 0.36], [0, i % 2 ? 0.6 : 0.78]], 0.07, 0.01).rotZ((i / 12) * 6.283)); m.k.add(sun.move(0, 1.2, 0), br); m.k.add(lathe([[0.4, 0], [0.42, 0.1], [0.36, 0.16], [0, 0.17]], 16).rotX(1.571).move(0, 1.2, 0.02), m.k.metal({ c: '#3a3646', lo: '#0c0a14' })); const c = carving(); arc(c, 0, 1.2, 0.27, 0, 6.283, 0.2, 0.07, 16); m.k.add(c.lit.clone(), m.k.glow(t.glow, 1)); m.k.add(c.lit.scale(1, 1, -1), m.k.glow(t.glow, 1)); return { frame: g, move: m.g };
}
/** Fuß von Schleier und Flammenwand: Ankersteine an den Enden, dazwischen Runenschwelle bzw. Glut nur an den Ankern (eine durchgehende Glutlinie wirkte offen wie eine Sperre) */
function sill(t: Theme, len: number, seed: number, fire: boolean): Out {
  const { g, k } = kit(t, seed), st = fire ? k.rock({ c: '#4d423f', lo: '#100b0a', topAmt: 0.1 }) : k.stone({ topAmt: 0 }), col = fire ? '#ff7a24' : '#b04bff';
  for (const s of [-1, 1]) { const x = s * (len / 2 + 0.12); k.block(0.72, 0.26, 0.8, x, 0, 0, st, { rough: 0.03 }); if (fire) { k.add(horn([x, 0.2, 0], [x + s * 0.3, 1.1, 0], [x - s * 0.12, 1.95, 0], 0.25, 6), st); coals(k, x - s * 0.42, 0.05, 0.1, 0.22, 4); } else { k.add(plate([[-0.24, 0], [0.24, 0], [0.2, 1.7], [0.02, 2.25], [-0.19, 1.85]], 0.44, 0.07).map((a, b, c) => [a, b, c * (1 - b * 0.18)]).move(x, 0.24, 0), st); const c = carving(); for (let i = 0; i < 3; i++) rune(c, i * 2 + (s > 0 ? 1 : 0), x, 0.5 + i * 0.46, 0.3, 0.235, 0.05); applyCarving(k, c, col, (p) => p.map((a, b, d) => [a, b, d * (1 - (b - 0.24) * 0.18)]), false); applyCarving(k, c, col, (p) => p.map((a, b, d) => [a, b, -d * (1 - (b - 0.24) * 0.18)]), false); } }
  const n = Math.max(2, Math.round(len / 0.72)); for (let i = 0; i < n; i++) { const x = -len / 2 + ((i + 0.5) / n) * len; if (fire) { const e = len / 2 - Math.abs(x); if (e > Math.min(1.7, len * 0.3)) continue; k.add(rock(0.34 - e * 0.08, 0.2 - e * 0.05, 0.26, i, 1).move(x, 0.02, i % 2 ? 0.36 : -0.34), st); k.add(box(len / n - 0.16 - e * 0.1, 0.05, 0.16 - e * 0.05, 0).rotY((i % 2 ? 1 : -1) * 0.25).move(x, 0.02, 0), k.glow('#ff6a1e', 0.62, { flicker: true })); } else { k.block(len / n - 0.05, 0.12, 0.7, x, -0.02, 0, st, { rough: 0.015 }); const c = carving(); if (i % 2) arc(c, 0, 0, 0.13, 0, 6.283, 0, 0.045, 8); else rune(c, i, 0, -0.15, 0.3, 0, 0.05); k.add(c.lit.rotX(-1.571).move(x, 0.112, 0), k.glow(col, 0.9)); } }
  if (fire && t.id !== 'ashlands') for (let i = 0; i < 4; i++) k.add(tube([[-len / 2 + (i + 0.3) * (len / 4), 0.05, -0.2], [-len / 2 + (i + 0.9) * (len / 4), 0.12, 0.2]], [0.08, 0.06], 5, 0.2, i), { c: '#3a2c26', lo: '#0c0807', surf: SURF.wood }); return { frame: g, move: null };
}
/** Was beim Schließen umstürzt: liegt entlang +x, der Fuß im Ursprung. „frame“ ist, was am Boden stehen bleibt. */
function trunk(t: Theme, len: number, seed: number): Out {
  const { g, k } = kit(t, seed), r = new Rng(seed), bark = k.bark({ topAmt: 0.35 }), at = (u: number): V3 => [u * len, 0.3 + Math.sin(u * 2.4) * 0.1, Math.sin(u * 5) * 0.12], p: V3[] = []; for (let i = 0; i <= 8; i++) p.push(at(i / 8)); k.add(tube(p, p.map((_, i) => 0.44 - i * 0.022), 9, 0.2, 3), bark);
  for (let i = 0; i < 7; i++) { const u = 0.35 + i * 0.1, q = at(u), s = i % 2 ? 1 : -1, l = r.range(0.7, 1.5) * (1.2 - u * 0.4), a = r.range(0.2, 1.1); k.add(tube([q, [q[0] + l * 0.4, q[1] + Math.sin(a) * l * 0.6, q[2] + s * l * 0.5], [q[0] + l * 0.8, q[1] + Math.sin(a) * l, q[2] + s * l * 0.8]], [0.15, 0.09, 0.02], 5, 0.2, i), bark); }
  const f = kit(t, seed + 5), fb = f.k.bark(); f.k.add(tube([[-0.35, -0.2, 0], [-0.32, 0.3, 0], [-0.36, 0.62, 0.05]], [0.62, 0.5, 0.42], 9, 0.3, 5), fb); for (let i = 0; i < 6; i++) { const a = i * 1.05; f.k.add(tube([[-0.35, 0.18, 0], [-0.35 + Math.cos(a) * 0.7, 0.1, Math.sin(a) * 0.7], [-0.35 + Math.cos(a) * 1.25, -0.1, Math.sin(a) * 1.25]], [0.2, 0.12, 0.04], 5, 0.2, i), fb); } return { frame: f.g, move: g };
}
function wayCross(t: Theme, len: number, seed: number): Out {
  const { g, k } = kit(t, seed), st = k.stone(); k.block(len, 0.42, 0.46, len / 2, 0.02, 0, st, { rough: 0.03, segs: 4 }); k.block(0.42, 0.42, 2, len * 0.72, 0.02, 0, st, { rough: 0.03, segs: 3 }); const c = carving(); arc(c, len * 0.72, 0, 0.42, 0, 6.283, 0.24, 0.08, 14); k.add(c.lit.rotX(-1.571).move(0, 0.2, 0), k.glow('#ffb648', 0.5));
  const f = kit(t, seed + 5); f.k.block(1.2, 0.34, 1.2, -0.4, 0, 0, f.k.stone(), { rough: 0.03, segs: 2 }); for (let i = 0; i < 5; i++) f.k.add(rock(0.2, 0.14, 0.18, i, 1).move(-0.4 + Math.cos(i * 1.3) * 0.95, 0, Math.sin(i * 1.3) * 0.95), f.k.rock()); return { frame: f.g, move: g };
}
/** Hochgezogene Bohlenbrücke: Fuß im Ursprung, die Bohlen stehen aufrecht (y) und fallen beim Öffnen in Laufrichtung um. „frame“: zwei Pfosten und der dunkle Graben davor. */
function bridge(t: Theme, len: number, seed: number): Out {
  const { g, k } = kit(t, seed), st = k.stone(), pit = { c: '#0a0813', lo: '#0a0813', glow: 0.6, vary: 0, edge: 0, noAo: true }; k.add(box(len - 0.5, 0.03, 2.9, 0).move(0, 0.02, 1.55), pit); for (let i = 0; i < 9; i++) for (const z of [0.1, 3]) k.add(rock(0.3, 0.2, 0.24, i + z, 1).move(-len / 2 + 0.3 + (i / 8) * (len - 0.6), 0, z + ((i * 7) % 3) * 0.06), k.rock());
  for (const s of [-1, 1]) { k.block(0.62, 3.1, 0.7, s * (len / 2 - 0.1), 0, -0.2, st, { rough: 0.03, segs: 3 }); k.block(0.8, 0.22, 0.9, s * (len / 2 - 0.1), 3.1, -0.2, st, { rough: 0.03 }); }
  const m = kit(t, seed + 9), wood = m.k.wood(), iron = m.k.metal({ c: '#6d7382' }), W = len - 1.1, H = 3.3, n = 8; for (let i = 0; i < n; i++) m.k.add(box(W + (i % 3) * 0.08 - 0.08, H / n - 0.05, 0.16, 0.02).move(0, (i / n) * H, 0), wood); for (const s of [-1, 1]) { m.k.add(box(0.2, H, 0.14, 0.02).move(s * W * 0.36, 0, -0.14), wood); m.k.add(box(0.1, H - 0.1, 0.05, 0).move(s * W * 0.36, 0.04, 0.12), iron); } return { frame: g, move: m.g };
}
/** Lose Mauer: geschichtete Steine, die beim Öffnen in sich zusammensacken. „frame“: das Geröll, das liegen bleibt. */
function wall(t: Theme, len: number, seed: number): Out {
  const { g, k } = kit(t, seed), st = k.stone(); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.add(rock(0.42 - i * 0.05, 0.3, 0.36, i, 1).move(s * (len / 2 - i * 0.32), 0, ((i * 5) % 3) * 0.3 - 0.3), k.rock());
  const m = kit(t, seed + 9), ms = m.k.stone(); let y = 0; for (let row = 0; row < 6; row++) { const h = 0.44 - row * 0.02, w = 0.95, n = Math.ceil(len / w), off = row % 2 ? w / 2 : 0; for (let i = 0; i <= n; i++) { const x = -len / 2 + i * w - off + m.k.rnd(-0.04, 0.04); if (Math.abs(x) > len / 2 || (row > 4 && i % 3 === 1)) continue; m.k.block(w - 0.07, h - 0.04, 0.75 + m.k.rnd(-0.1, 0.1), x, y, m.k.rnd(-0.06, 0.06), ms, { rough: 0.03, ry: m.k.rnd(-0.05, 0.05) }); } y += h; }
  for (let i = 0; i < 4; i++) m.k.add(box(0.09, 1.1 + i * 0.2, 0.03, 0).rotZ(i % 2 ? 0.5 : -0.4).move(-len * 0.28 + i * len * 0.19, 0.5, 0.42), { c: '#15121c', lo: '#15121c', vivid: true, vary: 0, edge: 0, noAo: true }); return { frame: g, move: m.g };
}
/** In den Aschelanden steht dort kein Baum, sondern ein Schlot: gemauert, mit Eisenringen und rußiger Mündung */
function shaft(t: Theme, seed: number) {
  const m = kit(t, seed + 9), H = 16, brick = m.k.stone({ c: '#8e6250', lo: '#38221e' }), iron = m.k.metal({ c: '#6d7382', edge: 0.9 }), r = (u: number) => 1.15 - u * 0.42, rows: [number, number][] = [];
  for (let i = 0; i <= 26; i++) { const u = i / 26, step = i % 2 ? 0.05 : 0; rows.push([r(u) + step, u * H], [r(u) + step, u * H + 0.34]); } m.k.add(lathe(rows, 14).rough(0.03, 3, seed), brick);
  for (const u of [0.22, 0.5, 0.78]) m.k.add(lathe([[r(u) + 0.09, u * H - 0.16], [r(u) + 0.09, u * H + 0.16]], 14, 0, false), iron); m.k.add(lathe([[r(1) + 0.16, H - 0.1], [r(1) + 0.2, H + 0.5], [r(1) - 0.1, H + 0.52]], 14, 0, false), brick); m.k.add(lathe([[r(1) - 0.1, H + 0.5], [0.001, H + 0.36]], 14, 0, false), { c: '#15121c', lo: '#15121c', vivid: true, vary: 0, edge: 0, noAo: true }); return m.g;
}
/** Riesenbaum am Rand einer Kluft: Fuß im Ursprung, der Stamm steht aufrecht (y) und fällt beim Öffnen in Laufrichtung um. „frame“: der Abgrund, den er überbrückt. */
function giant(t: Theme, len: number, seed: number): Out {
  // Gezackter Abgrund in Rohfarbe (glow), sonst hellt die Lavierung das Schwarz zu Violett auf; Felszähne fassen beide Bruchkanten
  const { g, k } = kit(t, seed), pit = { c: '#170f33', lo: '#170f33', glow: 0.6, vary: 0, edge: 0, noAo: true }, W = Math.min(3.4, len / 2 + 0.2), jag = new Rng(seed + 3), rim: [number, number][] = [], n = 7;
  for (let i = 0; i <= n; i++) rim.push([-W + (i / n) * W * 2, -(14 + jag.range(-0.7, 0.5))]); for (let i = 1; i < 9; i++) rim.push([W + jag.range(-0.45, 0.2), -14 + i * 1.36]); for (let i = n; i >= 0; i--) rim.push([-W + (i / n) * W * 2, -(1.9 + jag.range(-0.5, 0.6))]); for (let i = 8; i > 0; i--) rim.push([-W + jag.range(-0.2, 0.45), -14 + i * 1.36]);
  k.add(plate(rim, 0.03, 0).rotX(-Math.PI / 2).move(0, 0.3, 0), pit); for (const z of [1.55, 14.3]) for (let i = 0; i < 8; i++) k.add(rock(jag.range(0.45, 0.75), jag.range(0.2, 0.42), jag.range(0.35, 0.6), i + z * 3, 1).rotY(jag.range(0, 6)).move(-W + ((i + 0.5) / 8) * W * 2, 0.1, z + jag.range(-0.25, 0.25)), k.rock());
  if (t.id === 'ashlands') return { frame: g, move: shaft(t, seed) };
  const m = kit(t, seed + 9), r = new Rng(seed), bark = m.k.bark({ topAmt: 0.5 }), H = 16, at = (u: number): V3 => [Math.sin(u * 3.1) * 0.35, u * H, Math.sin(u * 2.2) * 0.2], p: V3[] = []; for (let i = 0; i <= 10; i++) p.push(at(i / 10)); m.k.add(tube(p, p.map((_, i) => 1.15 - i * 0.052), 11, 0.24, 3), bark);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; m.k.add(tube([[0, 0.7, 0], [Math.cos(a) * 1.3, 0.25, Math.sin(a) * 1.3], [Math.cos(a) * 2.2, -0.15, Math.sin(a) * 2.2]], [0.5, 0.3, 0.08], 6, 0.24, i), bark); }
  for (let i = 0; i < 9; i++) { const u = 0.62 + i * 0.042, q = at(u), a = i * 2.4, l = r.range(1.6, 3) * (1.5 - u), lift = r.range(0.4, 1); m.k.add(tube([q, [q[0] + Math.cos(a) * l * 0.5, q[1] + lift * l * 0.4, q[2] + Math.sin(a) * l * 0.5], [q[0] + Math.cos(a) * l, q[1] + lift * l, q[2] + Math.sin(a) * l]], [0.3, 0.17, 0.03], 5, 0.2, i), bark); }
  return { frame: g, move: m.g };
}
export function buildGate(look: string, t: Theme, len: number): Out { const seed = hashString(look + len.toFixed(1)); return look === 'giant' ? giant(t, len, seed) : look === 'bridge' ? bridge(t, len, seed) : look === 'wall' ? wall(t, len, seed) : look === 'trunk' ? trunk(t, len, seed) : look === 'cross' ? wayCross(t, len, seed) : look === 'thorns' ? thorns(t, len, seed) : look === 'portcullis' ? portcullis(t, len, seed) : sill(t, len, seed, look === 'fire'); }

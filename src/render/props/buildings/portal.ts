import { type Move } from '../../core/move';
import { type Paint } from '../../geo/Geo';
import { box, ico, lathe, Part, plate, tube, type V3 } from '../../geo/Part';
import type { Kit } from '../kit';
import { beam, crystal, dais, group, ivy, palette, slab, weeds, threshold } from './parts';

/** Ringstein im Polarraster der x/y-Ebene, Fasen aus dem Quader */
function voussoir(r0: number, r1: number, a0: number, a1: number, d: number, bevel: number): Part { const am = (a0 + a1) / 2, rm = (r0 + r1) / 2, w = (a1 - a0) * rm; return box(w, r1 - r0, d, bevel, 1).move(0, r0, 0).map((x, y, z) => { const a = am + x / rm; return [Math.sin(a) * y, Math.cos(a) * y, z]; }); }
/** flaches Spiralband in der x/y-Ebene, zur Mitte schmaler */
function spiral(R: number, r1: number, a: number, turn: number, w: number, z: number, seg = 14): Part {
  const p = new Part(); for (let i = 0; i <= seg; i++) { const t = i / seg, r = R + (r1 - R) * t ** 0.8, q = a + turn * t, h = (w * Math.sin(Math.min(1, t * 3 + 0.12) * 1.57) * (1 - t * 0.75)) / 2, e = i === seg ? 0 : h; for (const s of [-1, 1]) p.vert(Math.sin(q) * (r + s * e), Math.cos(q) * (r + s * e), z); }
  for (let i = 0; i < seg; i++) { const b = i * 2; p.quad(b, b + 2, b + 3, b + 1); } return p;
}
/** Rune aus zwei bis vier Strichen */
function rune(i: number, s: number): Part { const p = new Part(), L = (x: number, y: number, w: number, h: number, r: number) => p.add(box(w * s, h * s, 0.05, 0).move(0, (-h * s) / 2, 0).rotZ(r).move(x * s, y * s, 0)); L(0, 0, 0.13, 0.95, 0); const k = i % 5; if (k === 0) { L(0.16, 0.24, 0.12, 0.44, 0.9); L(0.16, -0.08, 0.12, 0.44, 0.9); } else if (k === 1) { L(-0.18, 0.2, 0.12, 0.5, -0.8); L(0.18, 0.2, 0.12, 0.5, 0.8); } else if (k === 2) { L(0, 0.05, 0.12, 0.62, 1.2); } else if (k === 3) { L(0.18, 0, 0.12, 0.46, 0.75); L(0.18, 0, 0.12, 0.46, -0.75); } else { L(0.2, 0.18, 0.12, 0.42, -0.9); L(-0.2, -0.18, 0.12, 0.42, -0.9); } return p; }

export function buildPortal(k: Kit, v: number) {
  const pal = palette(k, v), R0 = 1.55, R1 = 2.12, cy = [2.55, 2.6, 2.72, 2.85][v]!, cz = -0.55, dark = { ...pal.stoneB, c: ['#6d6a72', '#7a7788', '#7f7c96', '#7a76a0'][v]! }, V = '#8a3cf0', runeC = ['#4a4458', '#7a4ac8', '#a050ff', '#b468ff'][v]!;
  threshold(k, 0, 3.5, 0, 'moon', pal, v);
  /** Licht läuft einmal um den Ring */ const round: Move = { kind: 'shine', a: 0.6, d: 0.7 };
  // ---- Achteckiges Stufenpodest
  dais(k, 2.95, 0.24, 0, pal.stoneB, 16, { sq: 0.86, tilt: v ? 0.012 : 0.05, miss: v ? 0 : 0.14, inner: 1.6 }); dais(k, 2.4, 0.24, 0.22, pal.stone, 14, { sq: 0.84, z: -0.1, tilt: v ? 0.01 : 0.04, miss: v ? 0 : 0.07, inner: 1.0 }); dais(k, 1.85, 0.24, 0.44, pal.trim, 12, { sq: 0.8, z: -0.25, tilt: v ? 0.008 : 0.03, inner: 0.5 }); dais(k, 0.6, 0.23, 0.44, dark, 8, { sq: 0.8, z: -0.25 });
  if (v > 1) for (let i = 0; i < 10; i++) { const a = i * 0.6283 + 0.31; k.add(rune(i, 0.34).rotX(-Math.PI / 2).rotY(a).move(Math.sin(a) * 2.12, 0.475, Math.cos(a) * 2.12 * 0.84 - 0.1), k.glow(runeC, v > 2 ? 1 : 0.8, { move: { ...round, ph: i / 10 } })); }
  // ---- Ring: Keilsteine, bei Verfall gesprungen und herabgefallen
  const n = 14, lost = new Set(v ? [] : [1, 2, 3, 12]); for (let i = 0; i < n; i++) {
    if (lost.has(i)) continue; const a = (i / n) * 6.2832, w = 3.1416 / n, big = i % 7 === 0 && v > 1 ? 0.14 : 0, off = v ? 0 : (i > 9 || i < 1 ? 0.07 : 0.02), p = voussoir(R0 - big * 0.6, R1 + big + k.rnd(-0.02, 0.03), a - w + 0.012, a + w - 0.012, 0.66 + big + k.rnd(-0.03, 0.03), 0.06); if (!v) p.rough(0.03, 3, i);
    k.add(p.move(k.rnd(-off, off), cy + k.rnd(-off, off), cz + k.rnd(-off, off)), i % 2 ? pal.stone : dark);
    const rr = (R0 + R1) / 2; for (const s of [1, -1]) if (v || i % 3 === 0) k.add(rune(i * 3 + 1, 0.4).rotZ(-a).move(Math.sin(a) * rr, cy + Math.cos(a) * rr, cz + s * (0.35 + big / 2)), v > 1 ? k.glow(runeC, 1, { move: { ...round, ph: i / n } }) : v ? k.glow(runeC, 0.7, { move: { ...round, ph: i / n } }) : { c: '#55505e', lo: '#3a3644' });
  }
  if (v > 1) { for (const [r, w] of [[R1 + 0.02, 0.07], [R0 - 0.02, 0.06]] as const) for (const s of [1, -1]) k.add(tube(Array.from({ length: 29 }, (_, i) => [Math.sin(i * 0.2244) * r, cy + Math.cos(i * 0.2244) * r, cz + s * 0.3] as V3), [w], 4), v > 2 ? pal.gold : pal.iron); }
  // Widerlager beiderseits des Rings
  for (const s of [-1, 1]) { slab(k, 0.95, 0.5, 1.15, s * 1.5, 0.62, cz, pal.stoneB, { bevel: 0.07, ry: v ? 0 : s * 0.05 }); slab(k, 0.62, 0.62, 0.95, s * 1.82, 1.1, cz, pal.stone, { bevel: 0.07, rz: s * 0.22 }); if (v > 1) slab(k, 0.4, 0.5, 0.8, s * 2.12, 1.62, cz, pal.trim, { bevel: 0.06, rz: s * 0.4 }); }
  if (v === 1) { beam(k, [-2.5, 0.3, 0.5], [-1.7, 3.2, cz + 0.45], 0.17, 0.17, pal.wood); beam(k, [2.5, 0.3, 0.5], [1.75, 3.15, cz + 0.45], 0.17, 0.17, pal.wood); beam(k, [-2.1, 2.3, 0.05], [2.1, 2.36, 0.0], 0.1, 0.1, pal.woodD); for (const a of [0.7, -0.5, 2.2]) for (const q of [-0.05, 0.08]) k.add(voussoir(R0 - 0.06, R1 + 0.07, a + q, a + q + 0.06, 0.8, 0).move(0, cy, cz), pal.rope); }
  // ---- Wirbel: Tiefenscheibe, Spiralbänder, Strömungsbögen, heller Kern
  if (v) {
    const both = (p: Part, c: Paint, w = 0) => { const turn = (d: number): Partial<Paint> => (w ? { move: { kind: 'whirl', at: [0, cy], d } } : {}); k.add(p.clone().move(0, cy, cz), { ...c, ...turn(w) }); k.add(p.map((x, y, z) => [-x, y, -z]).move(0, cy, cz), { ...c, ...turn(-w) }); }, W = [0, 0.45, 0.6, 0.7][v]!, R = v === 1 ? 1.15 : R0 - 0.02; const flat = (q: number, z: number) => lathe([[q, 0], [0.001, 0.001]], 24, 0, false).rotX(Math.PI / 2).move(0, 0, z);
    both(flat(R, 0.02), k.glow(['', '#1c1436', '#221250', '#2a1266'][v]!, v === 1 ? 0.7 : 0.8)); const arms = [0, 3, 5, 6][v]!; for (let i = 0; i < arms; i++) { const a = (i / arms) * 6.2832; both(spiral(R, 0.12, a, 3.6, 0.34, 0.05), k.glow(V, 0.85), W); both(spiral(R * 0.97, 0.16, a + 0.3, 3.5, v > 1 ? 0.13 : 0.08, 0.07), k.glow(i % 2 ? '#5a8cff' : '#c07cff', 1), W); if (v > 1) both(spiral(R * 0.8, 0.3, a + 0.62, 2.4, 0.05, 0.075, 10), k.glow('#e6d2ff', 1), W * 1.5); }
    both(flat(v > 1 ? 0.24 : 0.14, 0.09), k.glow('#cda8ff', 1, { move: { kind: 'shine', a: 0.6, d: 0.9 } })); if (v > 1) both(flat(0.13, 0.1), k.glow('#ffffff', 1));
    if (v > 2) for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.3, r = k.rnd(1.0, 1.6), z = cz + k.rnd(0.35, 1.1); k.moving({ kind: 'hover', a: 0.09, ph: i * 0.382, d: 0.9 }, () => crystal(k, Math.sin(a) * r, cy + Math.cos(a) * r, z, k.rnd(0.16, 0.34), 0.06, i % 2 ? '#c08cff' : '#7fa8ff', k.rnd(-1, 1), a, 1)); }
  }
  // ---- Kristalle und Pylone mit Ketten
  const cl = (x: number, z: number, s: number, y: number) => { for (let i = 0; i < (v ? 4 : 2); i++) { const a = i * 1.9 + x; crystal(k, x + Math.sin(a) * 0.16 * s * (i ? 1 : 0), y, z + Math.cos(a) * 0.16 * s * (i ? 1 : 0), s * (i ? k.rnd(0.4, 0.7) : 1), s * 0.17, v > 1 ? (i % 2 ? '#6f8cf0' : '#9a50f0') : '#8a7ab8', i ? 0.4 : 0.08, a, v > 1 ? (i % 2 ? 0.75 : 0.9) : 0.2); } };
  cl(-2.15, 0.95, v > 2 ? 1.05 : 0.7, 0.42); if (v) cl(2.2, 0.85, v > 2 ? 0.95 : 0.62, 0.42); if (v > 1) { cl(-1.5, -1.95, 0.8, 0.2); cl(1.7, -1.85, 0.7, 0.2); }
  if (v > 1) for (const s of [-1, 1]) {
    const px = s * 2.55, pz = 1.35, h = v > 2 ? 2.1 : 1.45; k.add(lathe([[0.36, 0], [0.34, 0.2], [0.24, 0.28], [0.2, h - 0.2], [0.32, h - 0.1], [0.32, h]], 6).move(px * 0.93, 0.12, pz), v > 2 ? pal.trim : pal.stone); if (v > 2) { k.add(lathe([[0.34, h - 0.14], [0.36, h + 0.02]], 6).move(px * 0.93, 0.12, pz), pal.gold); k.moving({ kind: 'hover', a: 0.05, ph: s * 0.2, d: 0.9 }, () => crystal(k, px * 0.93, h + 0.2, pz, 0.72, 0.17, '#a05cf8', 0, 0, 1)); for (let i = 0; i < 2; i++) k.add(rune(i + 2, 0.36).rotY(0).move(px * 0.93, 0.8 + i * 0.5, pz + 0.24), k.glow(runeC, 1, { move: { ...round, ph: i * 0.2 } })); } else k.add(ico(0.22, 0).move(px * 0.93, h + 0.3, pz), pal.iron);
    k.chain([px * 0.93, h + 0.02, pz], [s * 1.72, cy + 1.05, cz + 0.36], 0.42, v > 2 ? pal.gold : pal.iron); }
  if (v > 2) { // Strahlenkranz und Eclipse-Krone
    const p = new Part(); for (let i = 0; i < 11; i++) { const a = (i - 5) * 0.34, L = i % 2 ? 0.34 : 0.62; p.add(plate([[-0.14, R1 + 0.02], [0.14, R1 + 0.02], [0.03, R1 + L], [-0.03, R1 + L]], 0.2, 0.04).rotZ(-a)); } k.add(p.move(0, cy, cz), pal.gold); k.add(lathe([[0.3, -0.12], [0.36, 0], [0.3, 0.12]], 14).rotX(Math.PI / 2).move(0, cy + R1 - 0.2, cz + 0.42), pal.gold); k.add(lathe([[0.24, 0], [0.001, 0.05]], 14, 0, false).rotX(Math.PI / 2).move(0, cy + R1 - 0.2, cz + 0.56), k.glow('#5a1fb0', 0.9)); }
  if (!v) { for (const [x, y, z, r] of [[1.35, 0.28, 1.15, 0.5], [0.25, 0.32, 1.7, -0.9], [2.3, 0.02, 0.6, 1.2], [-0.9, 0.32, 1.35, 0.2]] as const) group(k, { x, y, z, ry: r, rx: 0.12 }, (q) => q.add(voussoir(R0, R1, -0.21, 0.21, 0.62, 0.06).move(0, -(R0 + R1) / 2, 0).rotX(-Math.PI / 2).move(0, 0.24, 0), pal.stone)); k.debris(12, 2, pal.stoneB, 0.12, 0.3, 0.3, 0.8); ivy(k, -1.75, 3.0, -0.18, 2.0); ivy(k, -1.95, 2.3, -0.2, 1.4); ivy(k, 1.85, 2.2, -0.2, 1.5); ivy(k, -0.8, 4.2, -0.2, 1.3); k.clump(-2.2, 0.55, -1.1, 0.6, 0.45, 14, 0.32, k.leaf({ c: '#7d9060', lo: '#37452c' })); k.clump(1.9, 1.75, -0.6, 0.45, 0.3, 12, 0.28, k.leaf({ c: '#7d9060', lo: '#37452c' })); weeds(k, 14, 1.9, 3); } else if (v === 1) weeds(k, 6, 2.6, 3.05, 0.4);
}

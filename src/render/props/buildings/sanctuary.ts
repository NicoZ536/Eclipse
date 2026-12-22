import { lick, spread } from '../../core/move';
import { SURF, type Paint } from '../../geo/Geo';
import { ico, lathe, Part, plate, tube, type V3 } from '../../geo/Part';
import type { Kit } from '../kit';
import { banner, column, crystal, dais, DYE, group, ivy, palette, slab, weeds, threshold, type Pal } from './parts';
import { clad, drum, sheet, spun, type Surf } from './surface';

const SOUL = '#6fb8ff';
/** Statue der Priesterin: Faltengewand, Schleier, erhobene Schale. Gebrochen ohne Kopf und Arme. */
function priestess(k: Kit, x: number, y: number, z: number, s: number, paint: Paint, veil: Paint, pal: Pal, v: number) {
  group(k, { x, y, z, s }, (q) => {
    const robe = lathe([[0.46, 0], [0.42, 0.08], [0.33, 0.5], [0.25, 0.92], [0.2, 1.08], [0.25, 1.28], [0.27, 1.42], [0.12, 1.54]], 16, 0.16).map((X, Y, Z) => [X * (1 + (Y > 1.2 ? 0.25 : 0)) + Math.sin(Y * 2.2) * 0.05, Y, Z * (Y > 1.1 ? 0.8 : 1) + (Y < 0.5 ? 0.05 : 0)]); q.add(robe, paint);
    const f: Surf = (u, t, o) => { const a = Math.PI + u, r = 0.3 + 0.24 * (1 - t / 1.75) + Math.sin(u * 5) * 0.035 + o; return [Math.sin(a) * r * 1.12, t, Math.cos(a) * r]; }; sheet(q, f, veil, [-1.7, 1.7], [0, v ? 1.62 : 1.45], 10, 4);
    if (!v) { q.add(lathe([[0.1, 1.5], [0.11, 1.62], [0.02, 1.6]], 7).rotZ(0.06), paint); return; }
    q.add(ico(0.17, 1).scale(0.85, 1.15, 0.92).move(0.02, 1.76, 0.03), paint); const hood = lathe([[0.32, 1.42], [0.25, 1.62], [0.245, 1.82], [0.19, 1.98], [0, 2.06]], 10, 0.05).map((X, Y, Z) => [X, Y, Z > 0.1 ? 0.1 - (Z - 0.1) * 0.4 : Z - 0.04]); q.add(hood, veil);
    for (const e of [-1, 1]) q.add(tube([[e * 0.28, 1.38, 0], [e * 0.4, 1.12, 0.2], [e * 0.3, 1.18, 0.45], [e * 0.13, 1.3, 0.55]], [0.1, 0.12, 0.09, 0.05], 6), paint);
    q.add(lathe([[0.05, 0], [0.2, 0.08], [0.24, 0.16], [0.18, 0.13]], 8).move(0, 1.28, 0.58), v > 1 ? pal.gold : paint);
  });
}
/** Flammenzungen der Seelen: gestaffelte, gedrehte Blätter mit hellem Kern */
function soulFlame(k: Kit, x: number, y: number, z: number, s: number, n = 5) {
  /* Seelenfeuer brennt ruhig: halbes Tempo, weiter Schwung */ const calm = (h: number, ph: number) => lick(y, h, h * 0.13, ph + x * 0.2, 0.42);
  const tongue = (h: number, w: number, bend: number) => plate([[-w * 0.4, 0], [w * 0.4, 0], [w * 0.62, h * 0.24], [w * 0.46 + bend * 0.3, h * 0.5], [w * 0.1 + bend, h], [-w * 0.2 + bend * 0.4, h * 0.6], [-w * 0.62, h * 0.3]], w * 0.35, w * 0.1);
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, h = s * k.rnd(0.75, 1.05); k.add(tongue(h, s * 0.36, s * 0.12).rotY(a + 1).move(x + Math.sin(a) * s * 0.24, y, z + Math.cos(a) * s * 0.24), k.glow(i % 2 ? '#1f58c0' : '#2f7ae0', 1, { flicker: true, move: calm(h, i * 0.31) })); }
  const p = tongue(s * 1.7, s * 0.52, s * 0.14); p.add(p.clone().rotY(1.57)); k.add(p.rotY(0.4).move(x, y, z), k.glow('#3f8cec', 1, { flicker: true, move: calm(s * 1.7, 0.5) })); k.add(ico(s * 0.17, 0).scale(1, 1.9, 1).move(x, y + s * 0.4, z), k.glow('#bfe0ff', 1, { move: calm(s * 1.7, 0.5) })); if (s > 0.4) k.sparks(4, x, y + s * 0.8, z, { r: s * 0.35, h: s * 2.2, s: 0.03, c: '#9fd0ff', slow: true });
}
function brazier(k: Kit, x: number, y: number, z: number, r: number, pal: Pal, v: number, tip = 0) {
  group(k, { x, y, z, rz: tip }, (q) => { q.add(lathe([[r * 0.7, 0], [r * 0.62, 0.12], [r * 0.3, 0.22], [r * 0.26, 0.5], [r * 0.42, 0.6], [r * 0.95, 0.78], [r * 1.08, 0.96], [r * 0.94, 0.96], [r * 0.7, 0.86]], 12, 0.05), v > 2 ? pal.gold : v ? pal.trim : pal.stoneB); if (v > 1) for (let i = 0; i < 6; i++) { const a = i * 1.0472; q.add(ico(0.06, 0).move(Math.sin(a) * r * 1.06, 0.88, Math.cos(a) * r * 1.06), v > 2 ? q.glow(SOUL, 1) : pal.iron); } });
}
/** halbrundes Wasserbecken mit Überlauf */
function basin(k: Kit, x: number, z: number, r: number, y: number, pal: Pal, v: number) {
  k.add(lathe([[r * 0.8, 0], [r * 0.9, 0.12], [r, 0.4], [r * 1.06, 0.5], [r * 0.9, 0.52], [r * 0.84, 0.4]], 12).move(x, y, z), pal.trim); if (!v) return;
  k.add(lathe([[r * 0.86, 0.42], [0.01, 0.43]], 12).move(x, y, z), { c: '#93a6bc', lo: '#8498b0', vivid: true, gloss: 1, vary: 0.05, glow: v > 2 ? 0.2 : 0.08, move: spread(0.35, 0.7, x, z, 1.1) }); for (const q of [0.62, 0.34]) k.add(tube(Array.from({ length: 11 }, (_, i) => [x + Math.sin(i * 0.6283) * r * q, y + 0.44, z + Math.cos(i * 0.6283) * r * q] as V3), [0.014], 3), { c: '#eaf6ff', lo: '#eaf6ff', glow: 0.3, move: { kind: 'shine', a: 0.9, d: 0.7, ph: q * r * 1.1 } });
  if (v > 1) { k.add(lathe([[0.1, 0.2], [0.09, 0.66], [0.26, 0.78], [0.3, 0.86], [0.2, 0.84]], 8).move(x, y, z), pal.trim); crystal(k, x, y + 0.82, z, 0.34, 0.1, '#9fd4ff', 0, 0, v > 2 ? 1 : 0.6); }
}
const candles = (k: Kit, x: number, y: number, z: number, n: number, lit: boolean) => { for (let i = 0; i < n; i++) { const a = i * 2.4, d = 0.1 + 0.07 * i; k.candle(x + Math.sin(a) * d, y, z + Math.cos(a) * d, k.rnd(0.14, 0.42), lit); } };

export function buildSanctuary(k: Kit, v: number) {
  const pal = palette(k, v), R = 1.8, cz = -0.5, a0 = 1.72, a1 = 6.2832 - 1.72, H = 2.25, y0 = 0.42;
  threshold(k, 0, 3.5, 0, 'candle', pal, v);
  dais(k, 2.95, 0.22, 0, pal.stoneB, 20, { sq: 0.86, miss: [0.12, 0, 0, 0][v], tilt: v ? 0.012 : 0.04, inner: 1.8 }); dais(k, 2.45, 0.24, 0.2, pal.trim, 16, { sq: 0.86, z: -0.05, tilt: v ? 0.01 : 0.035, inner: 0.7 }); dais(k, 0.72, 0.24, 0.2, v > 2 ? pal.trim : pal.stoneB, 8, { z: -0.05 });
  // ---- Apsis mit Halbkuppel
  const wall = drum(R, 0, y0, cz), broke = (u: number) => 0.85 + 1.25 * Math.abs(Math.sin(u * 0.62 + 0.5)) + Math.sin(u * 4) * 0.15;
  clad(k, wall, pal.stone, { u: [a0 * R, a1 * R], v: [0, H], rows: 4, len: 0.95, thick: 0.34, depth: 0.07, top: v ? undefined : broke }); clad(k, drum(R + 0.12, 0, y0, cz), pal.stoneB, { u: [a0 * (R + 0.12), a1 * (R + 0.12)], v: [0, 0.4], rows: 1, len: 0.8, thick: 0.2, depth: 0.08 });
  const arch = (r: number, w: number, d: number, paint: Paint, n: number, miss = 0) => { for (let i = 0; i < n; i++) { if (miss && k.r.chance(miss)) continue; const m = ((i + 0.5) / n - 0.5) * Math.PI, L = (Math.PI * r) / n; group(k, { x: Math.sin(m) * r, y: y0 + H + 0.2 + Math.cos(m) * r, z: cz + 0.1, rz: -m }, (q) => slab(q, L * 0.98, w, d, 0, -w / 2, 0, paint, { bevel: 0.04 })); } };
  if (v) {
    k.add((() => { const p = new Part(); for (let i = 0; i < 9; i++) { const a = a0 + ((a1 - a0) * i) / 8; p.vert(Math.sin(a) * (R + 0.2), y0 + H, cz + Math.cos(a) * (R + 0.2)); p.vert(Math.sin(a) * (R + 0.24), y0 + H + 0.2, cz + Math.cos(a) * (R + 0.24)); p.vert(Math.sin(a) * (R - 0.42), y0 + H + 0.2, cz + Math.cos(a) * (R - 0.42)); } for (let i = 0; i < 8; i++) { const b = i * 3; p.quad(b, b + 3, b + 4, b + 1); p.quad(b + 1, b + 4, b + 5, b + 2); } return p; })(), pal.trim);
    const L = 2.7, dr = R + 0.02, f = spun(dr, (s) => { const a = Math.min(1.5708, (s / L) * 1.5708); return [dr * Math.cos(a), dr * Math.sin(a)]; }, 0, y0 + H + 0.18, cz), tone = v > 2 ? { c: '#667086', lo: '#3a4258', vivid: true, vary: 0.4, edge: 0.6, glow: 0.05, noAo: true } : { ...pal.trim, noAo: true };
    clad(k, f, tone, { u: [1.5708 * dr, 4.7124 * dr], v: [0, L * 0.93], rows: v === 1 ? 5 : 4, len: 0.95, depth: v > 2 ? 0.1 : 0.06, thick: v > 2 ? undefined : 0.16, hole: v === 1 ? (u, s) => u > 3.7 * dr && s > L * 0.35 : undefined });
    if (v > 1) for (let i = 0; i <= 4; i++) { const a = 1.5708 + (i / 4) * 3.1416, path: V3[] = []; for (let j = 0; j <= 5; j++) path.push(f(a * dr, (L * 0.97 * j) / 5, 0.13)); if (i && i < 4) k.add(tube(path, [0.07], 4), pal.trim); }
    arch(R + 0.05, 0.34, 0.42, pal.trim, 11); if (v > 2) arch(R + 0.28, 0.1, 0.3, pal.gold, 11);
    for (const s of [-1, 1]) { slab(k, 0.46, H + 0.02, 0.46, s * (R + 0.02), y0, cz + 0.1, pal.stone, { bevel: 0.05 }); slab(k, 0.6, 0.22, 0.6, s * (R + 0.02), y0 + H, cz + 0.1, pal.trim, { bevel: 0.05 }); }
  } else { k.debris(14, 1.5, pal.stone, 0.2, 0.5, -0.5, 1.2); arch(R + 0.05, 0.34, 0.42, pal.trim, 0); }
  // ---- Priesterin auf Sockel
  slab(k, 1.05, 0.2, 0.9, 0, y0, -0.85, pal.trim, { bevel: 0.05 }); slab(k, 0.84, 0.52, 0.72, 0, y0 + 0.2, -0.85, pal.stoneB, { bevel: 0.05 }); slab(k, 0.98, 0.13, 0.86, 0, y0 + 0.72, -0.85, v > 2 ? pal.gold : pal.trim, { bevel: 0.03 });
  const marble = { ...pal.trim, c: ['#a09c94', '#bdb6a8', '#dcd6c6', '#f0ebdd'][v]!, lo: '#77736e', topAmt: v ? 0 : 0.6, surf: SURF.plain, noAo: true, edge: 0.6, vary: 0.06, glow: [0, 0.1, 0.17, 0.2][v]! }; priestess(k, 0, y0 + 0.85, -0.85, v ? 1.2 : 1.05, marble, v > 2 ? { ...marble, c: '#b8bfcc', lo: '#666e80', vivid: true } : marble, pal, v);
  if (v > 1) { crystal(k, 0, y0 + 0.85 + 1.68, -0.16, 0.34, 0.1, '#5a9cf0', 0, 0, 1); const ray = new Part(), n = v > 2 ? 10 : 0; for (let i = 0; i < n; i++) { const L = i % 2 ? 0.3 : 0.52; ray.add(plate([[-0.06, 0.56], [0.06, 0.56], [0, 0.56 + L]], 0.05, 0.01).rotZ((i / n) * 6.2832)); } if (n) k.add(ray.move(0, y0 + 0.85 + 2.12, -1.14), pal.gold); k.add(tube(Array.from({ length: 17 }, (_, i) => [Math.sin(i * 0.3927) * 0.5, y0 + 0.85 + 2.12 + Math.cos(i * 0.3927) * 0.5, -1.12] as V3), [0.05], 4), pal.gold); }
  // ---- Säulenkranz vorn
  const col = (a: number, broken?: number) => column(k, Math.sin(a) * 2.32, Math.cos(a) * 1.95 - 0.05, y0, 2.35, 0.2, pal.stone, pal.trim, { broken, sides: 12 });
  if (!v) { col(-1.05, 1.35); col(1.1, 0.65); col(-0.62, 0.4); group(k, { x: 1.15, y: 0.62, z: 1.55, ry: 0.5, rz: Math.PI / 2 - 0.08 }, (q) => q.add(lathe([[0.2, 0], [0.19, 0.6], [0.18, 1.15]], 12, 0.13), pal.stone)); }
  else { for (const s of [-1, 1]) { col(s * 1.12); if (v > 1) col(s * 0.66); }
    const ent = (r: number, h: number, w: number, paint: Paint, b0: number, b1: number, n: number, Y: number) => { const p = new Part(); for (let i = 0; i <= n; i++) { const a = b0 + ((b1 - b0) * i) / n, S = Math.sin(a), C = Math.cos(a), X = (q: number): [number, number] => [S * (2.32 + q), C * (1.95 + q) - 0.05]; for (const [q, y] of [[r - w, Y], [r, Y], [r, Y + h], [r - w, Y + h]] as const) { const [x, z] = X(q); p.vert(x, y, z); } } for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) { const e = (c + 1) % 4, b = i * 4; p.quad(b + c, b + 4 + c, b + 4 + e, b + e); } p.quad(3, 2, 1, 0); p.quad(n * 4, n * 4 + 1, n * 4 + 2, n * 4 + 3); k.add(p, paint); };
    const Y = y0 + 2.35 + 0.32; if (v > 1) for (const s of [-1, 1]) { ent(0.18, 0.26, 0.36, pal.trim, s > 0 ? 0.52 : -1.26, s > 0 ? 1.26 : -0.52, 5, Y); ent(0.26, 0.12, 0.52, pal.stoneB, s > 0 ? 0.5 : -1.28, s > 0 ? 1.28 : -0.5, 5, Y + 0.26); }
    if (v > 2) for (const s of [-1, 1]) for (const a of [0.62, 1.12]) { const x = Math.sin(s * a) * 2.32, z = Math.cos(a) * 1.95 - 0.05; k.add(lathe([[0.1, 0], [0.16, 0.1], [0.3, 0.26], [0.32, 0.34], [0.2, 0.3]], 8).move(x, Y + 0.38, z), pal.gold); soulFlame(k, x, Y + 0.64, z, 0.38, 2); } }
  // ---- Seelenflamme, Becken, Kerzen
  if (v) { brazier(k, 0, y0, 1.0, v > 2 ? 0.52 : 0.46, pal, v); soulFlame(k, 0, y0 + 0.86, 1.0, [0, 0.42, 0.68, 0.95][v]!); } else { brazier(k, 0.25, y0 + 0.12, 1.0, 0.46, pal, v, 0.95); crystal(k, -0.35, y0, 1.15, 0.26, 0.09, SOUL, 0.2, 1, 0.8); }
  basin(k, -1.35, 0.55, v > 2 ? 0.56 : 0.5, y0, pal, v); if (v !== 1) basin(k, 1.35, 0.55, v > 2 ? 0.56 : 0.5, y0, pal, v);
  if (v) { candles(k, -1.25, 0.22, 1.98, 4, true); candles(k, 0.72, y0, -0.25, 2, true); if (v > 1) { candles(k, 1.25, 0.22, 1.98, 4, true); candles(k, -0.72, y0, -0.25, 2, true); } }
  if (v > 1) for (const s of [-1, 1]) { const a = s * 1.12, x = Math.sin(a) * 2.55, z = Math.cos(a) * 2.16 - 0.05; banner(k, x, y0 + 2.55, z, a, v > 2 ? 0.66 : 0.52, v > 2 ? 1.75 : 1.25, v > 2 ? DYE.night : DYE.slate, 'flame', pal); }
  if (v > 2) { // Eclipse-Scheibe über dem Scheitel
    const y = y0 + H + 0.2 + R + 0.62, z = cz + 0.1, p = new Part(); for (let i = 0; i < 10; i++) p.add(plate([[-0.08, 0.42], [0.08, 0.42], [0, i % 2 ? 0.66 : 0.88]], 0.08, 0.02).rotZ((i / 10) * 6.2832)); k.add(p.move(0, y, z), pal.gold); k.add(tube(Array.from({ length: 15 }, (_, i) => [Math.sin(i * 0.4488) * 0.38, y + Math.cos(i * 0.4488) * 0.38, z] as V3), [0.08], 5), pal.gold); k.add(lathe([[0.36, -0.04], [0.36, 0.04]], 14).rotX(Math.PI / 2).move(0, y, z), k.glow('#0d0b18', 0.6)); }
  if (!v) { ivy(k, -1.75, 1.9, 0.0, 1.5); ivy(k, 1.5, 2.2, -0.9, 1.6); ivy(k, -0.9, 2.3, -1.6, 1.3); ivy(k, 0.3, 2.35, -0.75, 1.1); k.clump(-1.9, 0.8, -1.4, 0.6, 0.45, 14, 0.32, k.leaf({ c: '#7d9060', lo: '#37452c' })); k.clump(1.95, 0.55, 0.9, 0.45, 0.35, 12, 0.28, k.leaf({ c: '#7d9060', lo: '#37452c' })); weeds(k, 14, 1.8, 3); } else if (v === 1) weeds(k, 6, 2.6, 3, 0.4);
}

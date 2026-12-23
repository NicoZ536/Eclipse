/** Helme: geschlossener Plattenhelm mit Sehschlitz, wahlweise Kamm, Hörner, Federbusch oder Krone. */
import type { V3 } from '../core/rig';
import type { Paint, Sculpt } from '../core/sculpt';
import { lock } from './body';

const PI = Math.PI, lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export interface HelmOpt { trim?: Paint; eyes?: Paint; k?: number; crest?: 'none' | 'fin' | 'horns' | 'plume' | 'crown' | 'wings'; crestPaint?: Paint; horn?: Paint; hornLen?: number; /** offene Front (Nasenhelm) */ open?: boolean; /** eine Seite weggebrochen */ broken?: boolean; gorget?: boolean; /** Mittelsteg des Visiers in der Farbe der Zier */ keel?: boolean }
export function helm(s: Sculpt, p: Paint, o: HelmOpt = {}) {
  const H = s.rig.body.head * (o.k ?? 1), c = s.rig.at('head'), cy = c[1] + s.rig.body.head * 0.44, cz = c[2] + 0.004, tr = o.trim ?? p, sk = 'head', dark: Paint = { c: '#08080d', rough: 1, noise: 0, ao: false };
  const rad = (y: number, a: number): V3 => { const f = Math.max(0, Math.cos(a)), t = y / H, up = t > 0.1 ? Math.sqrt(Math.max(0.0, 1 - ((t - 0.1) / 0.62) ** 2)) : 1 - 0.1 * Math.max(0, -t) * (f + 0.3), rx = 0.43 * H * up, rz = (0.5 + 0.06 * f ** 6) * H * up; return [Math.sin(a) * rx, cy + y, cz + Math.cos(a) * rz]; };
  s.ball([0, cy, cz], [0.36 * H, 0.5 * H, 0.42 * H], dark, { skin: sk, seg: 10, rows: 6 });
  // Kalotte: zwei Halbschalen mit Mittelgrat
  for (const sg of [1, -1]) s.plate((u, v) => rad(lerp(0.13, 0.717, v ** 0.8) * H, sg * u * PI), p, { skin: sk, trimPaint: tr, nu: 8, nv: 4, trim: 0.07, from: [0, cy, cz], thick: 0.01 });
  s.ball([0, cy + 0.725 * H, cz], [0.13 * H, 0.075 * H, 0.13 * H], tr, { skin: sk, seg: 7, rows: 4, noOcc: true }); // Knauf schließt den Scheitel
  // Nackenplatte
  s.plate((u, v) => { const a = lerp(1.45, 2 * PI - 1.45, u), q = rad(lerp(0.12, -0.5 - 0.06 * Math.cos(a), v) * H, a), k = 1 + 0.16 * v * v; return [q[0] * k, q[1], cz + (q[2] - cz) * k]; }, p, { skin: sk, trimPaint: tr, nu: 8, nv: 3, trim: 0.08, from: [0, cy, cz], thick: 0.01 });
  if (!o.open) { // Visier mit Schlitz und Atemlöchern
    const parts: [number, number][] = o.broken ? [[-1.4, 0.35]] : [[-1.4, 1.4]]; for (const [a0, a1] of parts) s.plate((u, v) => { const a = lerp(a0, a1, u), pt = Math.exp(-((a / 0.35) ** 2)), q = rad(lerp(-0.03, -0.46 - 0.12 * pt, v) * H, a), k = 1.03 + 0.1 * pt * (1 - Math.abs(v - 0.4)); return [q[0] * 1.03, q[1], cz + (q[2] - cz) * k]; }, p, { skin: sk, trimPaint: tr, nu: 9, nv: 3, trim: 0.075, from: [0, cy, cz], thick: 0.012, ridge: (u) => 0.012 * Math.exp(-(((lerp(a0, a1, u)) / 0.12) ** 2)) });
    if (o.keel) s.plate((u, v) => { const a = lerp(-0.13, 0.13, u) * (1 - v * 0.45), q = rad(lerp(-0.035, -0.6, v) * H, a), k = 1.075 + 0.1 * (1 - Math.abs(v - 0.4)); return [q[0], q[1], cz + (q[2] - cz) * k]; }, tr, { skin: sk, nu: 2, nv: 3, trim: 0.2, from: [0, cy, cz], thick: 0.012, noOcc: true });
    s.both(() => { for (let i = 0; i < 3; i++) { const a = 0.32 + i * 0.17, q = rad((-0.2 - i * 0.02) * H, a), n = 1.075; s.tube([[q[0] * n, q[1] + 0.02, cz + (q[2] - cz) * n], [q[0] * n, q[1] - 0.022, cz + (q[2] - cz) * n]], 0.0045, dark, { skin: sk, seg: 4, steps: 1, noOcc: true }); } });
  } else s.plate((u, v) => { const a = lerp(-0.14, 0.14, u) * (1 - v * 0.4), q = rad(lerp(0.2, -0.22, v) * H, a); return [q[0], q[1], cz + (q[2] - cz) * 1.06]; }, p, { skin: sk, trimPaint: tr, nu: 2, nv: 3, trim: 0.2, from: [0, cy, cz], thick: 0.012 });
  if (o.eyes) s.both(() => { const q: V3[] = [0.1, 0.32, 0.62].map((a) => { const r = rad(0.045 * H, a); return [r[0] * 0.96, r[1] + a * 0.012, cz + (r[2] - cz) * 0.96]; }); s.tube(q, (t) => H * 0.05 * (1 - t * 0.55), o.eyes!, { skin: sk, seg: 5, steps: 4, noOcc: true, flat: 0.7 }); });
  // Stirnband
  s.plate((u, v) => { const a = lerp(-1.5, 1.5, u), q = rad(lerp(0.215 + 0.05 * Math.exp(-((a / 0.3) ** 2)), 0.1, v) * H, a), k = 1.05; return [q[0] * k, q[1], cz + (q[2] - cz) * k]; }, tr, { skin: sk, nu: 8, nv: 1, trim: 0.2, from: [0, cy, cz], thick: 0.01 });
  const cp = o.crestPaint ?? tr, top = cy + 0.72 * H;
  if (o.crest === 'fin') s.plate((u, v) => { const a = lerp(-1.05, 2.2, u), r = 0.56 * H, h = v * 0.17 * H * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.12)) ** 0.7; return [0.0, cy + 0.12 * H + Math.cos(a) * (r + h), cz - Math.sin(a) * (r * 0.86 + h)]; }, cp, { skin: sk, nu: 8, nv: 1, trim: 0.14, side: 1, thick: 0.012, inner: false }), s.plate((u, v) => { const a = lerp(-1.05, 2.2, u), r = 0.56 * H, h = v * 0.17 * H * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.12)) ** 0.7; return [0.0, cy + 0.12 * H + Math.cos(a) * (r + h), cz - Math.sin(a) * (r * 0.86 + h)]; }, cp, { skin: sk, nu: 8, nv: 1, trim: 0.14, side: -1, thick: 0.012 });
  if (o.crest === 'plume') for (let i = 0; i < 9; i++) { const t = i / 8, z = cz + (0.22 - t * 0.5) * H, y = top - 0.05 * H - t * t * 0.18 * H, l = H * (0.5 + 0.25 * Math.sin(t * PI)); s.horn([[0, y, z], [0, y + l * 0.45, z - l * 0.25], [0, y + l * 0.35, z - l * 0.75], [0, y - l * 0.1, z - l * 1.05]], 0.024, cp, { skin: sk, seg: 5, flat: 1.5 }); }
  if (o.crest === 'crown') for (let i = 0; i < 9; i++) { const a = ((i - 4) / 4) * 1.9, q = rad(0.2 * H, a), l = H * (i % 2 ? 0.2 : 0.36) * (1 - Math.abs(i - 4) * 0.05); s.horn([[q[0] * 1.02, q[1], cz + (q[2] - cz) * 1.02], [q[0] * 1.12, q[1] + l * 0.6, cz + (q[2] - cz) * 1.12], [q[0] * 1.14, q[1] + l, cz + (q[2] - cz) * 1.14]], 0.02, cp, { skin: sk, seg: 4, flat: 0.6 }); }
  const L = o.hornLen ?? 1; if (o.crest === 'horns') s.both((sd) => { if (o.broken && sd < 0) { s.horn([[0.36 * H, cy + 0.3 * H, cz], [0.62 * H, cy + 0.42 * H, cz], [0.74 * H, cy + 0.6 * H, cz + 0.02]], 0.04, o.horn ?? cp, { skin: sk, seg: 7, ribs: 0.05, tip: 0.5 }); return; } s.horn([[0.34 * H, cy + 0.3 * H, cz], [0.68 * H * L, cy + 0.4 * H, cz - 0.02], [0.86 * H * L, cy + 0.74 * H * L, cz + 0.01], [0.7 * H * L, cy + 1.12 * H * L, cz + 0.07]], 0.042, o.horn ?? cp, { skin: sk, seg: 7, steps: 10, ribs: 0.05 }); });
  if (o.crest === 'wings') s.both(() => wing(s, [0.43 * H, cy + 0.16 * H, cz - 0.02], H * 0.98 * L, cp, tr));
  if (o.gorget !== false) gorget(s, p, { trim: tr });
}
/** Helmflügel: gestaffelte Federklingen fächern von der Schläfe nach oben und hinten auf, vorn die längste, am Ansatz eine Rosette. */
export function wing(s: Sculpt, c: V3, len: number, p: Paint, trim: Paint, o: { n?: number; skin?: string; /** Drehung nach außen: 0 = in der Seitenebene */ turn?: number } = {}) {
  const n = o.n ?? 5, sk = o.skin ?? 'head';
  s.at(c, [0, -(o.turn ?? 0.62), 0], 1, () => { for (let i = n - 1; i >= 0; i--) { const t = i / (n - 1), a = lerp(0.12, 1.5, t), l = len * (1 - 0.48 * t ** 0.8), y = Math.cos(a), z = -Math.sin(a), out = (n - i) * 0.004; lock(s, p, [[0, 0, 0], [out + l * 0.05, y * l * 0.35, z * l * 0.4 - l * 0.03], [out + l * 0.07, y * l * 0.74 + l * 0.03, z * l * 0.76 - l * 0.12], [out + l * 0.02, y * l + l * 0.1, z * l * 0.95 - l * 0.27]], len * 0.034, { skin: sk, steps: 6, flat: 3.4, root: 0.7 }); } });
  s.ball(c, [len * 0.06, len * 0.13, len * 0.13], trim, { skin: sk, seg: 8, rows: 4, noOcc: true });
}
/** Halsberge */
export function gorget(s: Sculpt, p: Paint, o: { trim?: Paint; k?: number } = {}) { const n = s.rig.at('neck'), k = o.k ?? 1; s.plate((u, v) => { const a = u * 2 * PI, r = lerp(0.078, 0.145, v ** 0.7) * k; return [Math.sin(a) * r * 1.08, n[1] + 0.055 - v * 0.1 - 0.02 * v * Math.cos(a), n[2] + Math.cos(a) * r * 0.92]; }, p, { skin: ['chest', 'neck'], trimPaint: o.trim ?? p, nu: 14, nv: 2, trim: 0.16, closedU: true, from: [0, n[1], n[2]], thick: 0.01 }); }

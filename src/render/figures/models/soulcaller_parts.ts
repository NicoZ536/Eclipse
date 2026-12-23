/** Tuch- und Kleinteile, die Seelenrufer und Begleiter teilen: Federn, Stoffbahnen, Robe, Glockenärmel. */
import type { ChainDef, Rig, V3 } from '../core/rig';
import type { Paint, Sculpt, Skin } from '../core/sculpt';
import { foreFrame, leather, metal } from '../parts/body';
import { chainSkin } from '../parts/gear';

export const PI = Math.PI;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const SOUL = '#44e6cf';
/** Verfärbung für Höhlungen; reiner Tuscheton */
export const HOLLOW: Paint = { c: '#160f24', rough: 1, noise: 0, ao: false, raw: true };
export const WOOD = leather('#5c4a38', '#7a6750', { noise: 0.35 });

/** Fester Wert 0..1 je Nummer (statt Zufall) */
export const pick = (i: number, k = 0) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };

/** Einzelne Feder: Ansatz p, zeigt nach yaw (ab +Z Richtung +X), pitch > 0 neigt sie abwärts. Fahnen links und rechts verschieden schraffiert. */
export function feather(s: Sculpt, p: V3, yaw: number, pitch: number, len: number, w: number, paint: Paint, skin: Skin, o: { curl?: number; roll?: number; notch?: boolean; noOcc?: boolean } = {}) {
  s.at(p, [pitch, yaw, o.roll ?? 0], 1, () => {
    const st: [number, number][] = [[0, 0.32], [0.2, 0.8], [0.52, 1], [0.8, 0.74], [1, 0.05]], curl = o.curl ?? 0.12;
    const y = (v: number) => -curl * len * v * v, top = s.begin({ skin, crease: 50, noOcc: o.noOcc ?? true }), rows: number[][] = [], back: number[][] = [];
    for (const [v, q] of st) { const z = v * len, zs = z - w * 0.35 * q, wr = w * q * (o.notch && v === 0.8 ? 0.45 : 1); rows.push([s.vert([-w * q, y(v), zs], paint, skin, 0, v, 1.12, [-w * q, z, 0.85]), s.vert([0, y(v) + 0.16 * w * (1 - v * 0.6), z], paint, skin, 0.5, v, 0.8, [0, z, 0.85]), s.vert([wr, y(v), zs], paint, skin, 1, v, 0.9, [w * q, z, -0.85])]); }
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < 2; i++) s.quad(rows[j]![i]!, rows[j + 1]![i]!, rows[j + 1]![i + 1]!, rows[j]![i + 1]!); s.end(top);
    const low = s.begin({ skin, crease: 50, noOcc: true, line: false }); for (const [v, q] of st) back.push([-1, 1].map((x) => s.vert([x * w * q * 0.97, y(v) - 0.003, v * len - w * 0.35 * q], paint, skin, 0, v, 0.45, [x * w * q, v * len, 0.85])));
    for (let j = 0; j + 1 < back.length; j++) s.quad(back[j]![0]!, back[j]![1]!, back[j + 1]![1]!, back[j + 1]![0]!); s.end(low);
  });
}
/** Lange Stoffbahn auf eigener Kette mit Falten; `rune` setzt Zeichen in Leuchtfarbe oder Garn darauf. */
export function bannerChain(rig: Rig, name: string, parent: string, pts: V3[], radial: V3, o: Partial<Pick<ChainDef, 'stiff' | 'gravity' | 'drag' | 'pad' | 'collide'>> & { side?: string } = {}) { rig.chain(name, parent, pts, { stiff: 0.035, gravity: 7, drag: 2.6, pad: 0.05, radial, ...o }); }
export function banner(s: Sculpt, name: string, p: Paint, pts: V3[], o: { w0: number; w1: number; hem?: Paint; edge?: Paint; wear?: number; point?: number; folds?: number; nu?: number; nv?: number; rune?: Paint; side?: 1 | -1; phase?: number; from?: V3 }) {
  const n = pts.length - 1, sk = chainSkin(s.rig, [name]), f = o.folds ?? 1, ph = o.phase ?? 0, wave = (u: number, v: number) => f * (0.6 * Math.sin(u * PI * 3.4 + ph + v) + 0.4 * Math.sin(u * PI * 6.8 + ph * 2 - v * 1.6)) * (0.35 + v), sg = pts[0]![2] < 0 ? -1 : 1;
  const fn = (u: number, v: number): V3 => { const x = u * 2 - 1, vv = v * (1 - (o.point ?? 0) * Math.abs(x)), t = Math.min(n - 1e-6, vv * n), i = Math.floor(t), k = t - i, a = pts[i]!, b = pts[i + 1]!, w = lerp(o.w0, o.w1, vv); return [lerp(a[0], b[0], k) + x * w, lerp(a[1], b[1], k), lerp(a[2], b[2], k) + sg * (0.014 * wave(u, v) - 0.02 * x * x)]; };
  s.cloth(fn, p, { skin: sk, nu: o.nu ?? 7, nv: o.nv ?? 7, from: o.from ?? [0, (pts[0]![1] + pts[n]![1]) / 2, 0], ...(o.hem ? { hem: o.hem, hemW: 0.07 } : {}), ...(o.edge ? { edge: o.edge, edgeW: 0.12 } : {}), wear: o.wear ?? 0, thick: 0.012, crease: 75, shade: (u, v) => 1 + 0.3 * wave(u, v) - 0.1 * v });
  const yTop = pts[0]![1], yEnd = pts[n]![1], follow: Skin = (x, y, z) => (sk as (x: number, y: number, z: number, u: number, v: number) => (string | number)[])(x, y, z, 0.5, (yTop - y) / (yTop - yEnd)); // crack reicht u,v nicht an die Gewichtung weiter
  if (o.rune) for (const [cv, h] of [[0.42, 0.055], [0.6, 0.075], [0.78, 0.055]] as const) { const g = (l: [number, number][]) => s.crack(sg > 0 ? (u, v) => fn(1 - u, v) : fn, l, 0.011, o.rune!, { skin: follow, from: [0, (pts[0]![1] + pts[n]![1]) / 2, 0], lift: 0.016 }); g([[0.5, cv - h], [0.72, cv], [0.5, cv + h]]); g([[0.5, cv - h], [0.28, cv], [0.5, cv + h]]); }
  return fn;
}

/** Robe auf den Ketten aus skirtChains: tiefe Faltentäler, nach unten dunkler. */
export function robe(s: Sculpt, names: string[], p: Paint, o: { y1: number; r0: [number, number]; r1: [number, number]; hem?: Paint; wear?: number; folds?: number; n?: number; nu?: number; dark?: number }) {
  const y0 = s.rig.body.hipH + 0.03, n = o.n ?? 9, f = (u: number, v: number) => (o.folds ?? 1) * (0.62 * Math.sin(u * 2 * PI * n) + 0.38 * Math.sin(u * 2 * PI * (n - 4) + 1.3)) * Math.min(1, v * 1.4), dk = o.dark ?? 0.72;
  s.cloth((u, v) => { const a = u * 2 * PI, k = 1 + 0.085 * f(u, v) + 0.05 * Math.sin(v * PI); return [Math.sin(a) * lerp(o.r0[0], o.r1[0], v) * k, lerp(y0, o.y1, v), Math.cos(a) * lerp(o.r0[1], o.r1[1], v) * k]; }, p, { skin: chainSkin(s.rig, names, true), nu: o.nu ?? 28, nv: 6, from: [0, (y0 + o.y1) / 2, 0], ...(o.hem ? { hem: o.hem, hemW: 0.07 } : {}), wear: o.wear ?? 0, thick: 0.012, crease: 70, shade: (u, v) => lerp(1, dk, v) * (1 + 0.42 * f(u, v)) });
}

/** Kürzere Fetzenlage über der Robe, auf denselben Ketten: hängt ab der Hüfte über den Anteil `len` der Robenlänge, vorn offen (gap in rad). */
export function tatters(s: Sculpt, names: string[], p: Paint, o: { y1: number; r0: [number, number]; r1: [number, number]; len: number; gap?: number; hem?: Paint; wear?: number; n?: number; nu?: number }) {
  const y0 = s.rig.body.hipH + 0.035, g = o.gap ?? 0.5, n = o.n ?? 9, base = chainSkin(s.rig, names, true) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[], U = (u: number) => lerp(g, 2 * PI - g, u) / (2 * PI);
  const f = (u: number) => 0.7 * Math.sin(U(u) * 2 * PI * n + 0.8) + 0.3 * Math.sin(U(u) * 2 * PI * (n + 5)), L = (u: number, v: number) => v * o.len * (1 - 0.16 * (0.5 + 0.5 * Math.sin(U(u) * 23)));
  s.cloth((u, v) => { const a = U(u) * 2 * PI, q = L(u, v), k = 1.05 + 0.07 * f(u) * (0.35 + v) + 0.05 * Math.sin(q * PI) + 0.05 * v; return [Math.sin(a) * lerp(o.r0[0], o.r1[0], q) * k, lerp(y0, o.y1, q), Math.cos(a) * lerp(o.r0[1], o.r1[1], q) * k]; }, p, { skin: (x, y, z, u, v) => base(x, y, z, U(u), L(u, v)), nu: o.nu ?? 20, nv: 4, from: [0, (y0 + o.y1) / 2, 0], ...(o.hem ? { hem: o.hem, hemW: 0.1 } : {}), wear: o.wear ?? 0, thick: 0.012, crease: 70, shade: (u, v) => 1 + 0.36 * f(u) * (0.4 + v) - 0.12 * v });
}

/** Glockenärmel (links) mit offenem Rand, hinten länger. */
export function bellSleeve(s: Sculpt, p: Paint, o: { hem?: Paint; r?: number; drop?: number; wear?: number; from?: number } = {}) {
  const L = s.rig.body.armL, r1 = o.r ?? 0.13, y0 = -L * (o.from ?? -0.1);
  foreFrame(s, () => s.cloth((u, v) => { const a = u * 2 * PI, back = 0.5 - 0.5 * Math.cos(a), r = lerp(0.058, r1, v ** 1.4) * (1 + 0.09 * v * Math.sin(a * 5 + 1)); return [Math.cos(a + PI) * -r * 0.8, y0 - v * (L * 0.86 + (o.drop ?? 0.1) * back), Math.sin(a + PI) * r - 0.0 - back * v * 0.02]; }, p, { skin: ['foreL', 'armL'], nu: 14, nv: 5, from: [0, -L * 0.5, 0], thick: 0.012, ...(o.hem ? { hem: o.hem, hemW: 0.14 } : {}), wear: o.wear ?? 0, crease: 70, shade: (u, v) => 1 + 0.32 * v * Math.sin(u * 2 * PI * 5 + 1) }));
}

export const trimMetal = (t: number) => metal(['#5c5348', '#6f675a', '#8a8d94', '#8fa3a0', '#b3b19a', '#d2cba6'][t]!, undefined, { rough: 0.35 });

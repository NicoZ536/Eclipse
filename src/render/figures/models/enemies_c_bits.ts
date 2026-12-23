/** Gemeinsame Bauteile der Frostkrone: Eis, Raureif, Schnee, Zapfenreihen, Fellzotteln, Knochenmaske. */
import type { V3 } from '../core/rig';
import { curve, type Paint, type PartOpt, type Sculpt, type Skin } from '../core/sculpt';
import { bone, cloth, glow, metal, stone } from '../parts/body';

export { DARK, PI, bump, lerp } from './enemies_b_bits';
const RAW = { raw: true, noise: 0.25 };
/** Farben des Gebiets: Eis kantig mit Glanzband, Reif und Schnee punktiert, Leuchten nur Eisblau */
export const FROST = {
  ice: metal('#8fb7d0', '#d5e8f1', { ...RAW, metal: 0.3 }), deep: metal('#567f9f', '#9fc3d8', { ...RAW, metal: 0.3 }), rime: stone('#c3d3df', '#93abc0', RAW), snow: stone('#e4eaf0', '#b7c6d8', { ...RAW, noise: 0.12 }),
  mask: bone('#e9dfc6', '#c2b799', { raw: true, noise: 0.15 }), tooth: bone('#f0e8d2', '#b9ab8c', RAW), steel: metal('#6f7f95', '#4f5d74', { ...RAW, metal: 0.55 }), silver: metal('#c4ced9', '#8d9bad', { ...RAW, metal: 0.55 }), blue: cloth('#4d658c', '#3a5078', RAW), glow: glow('#7fd6ff', 0.9), core: glow('#58b4ea', 0.6),
} satisfies Record<string, Paint>;

/** Weltangabe (seitlich, hoch, vor) im System eines um `p` nach vorn gebeugten Oberkörpers: für Handziele, Waffenrichtungen und Lasten auf dem Rücken */
export const lean = (p: number, x: number, up: number, fwd: number): V3 => [x, up * Math.cos(p) + fwd * Math.sin(p), fwd * Math.cos(p) - up * Math.sin(p)];

/** Kantiger Eissplitter von a nach b; größte Dicke bei `at` */
export function shard(s: Sculpt, p: Paint, a: V3, b: V3, r: number, skin: Skin, o: Partial<PartOpt> & { seg?: number; flat?: number; at?: number; root?: number } = {}) {
  const f = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], k = o.at ?? 0.3, fl = o.flat ?? 0.75, ring = (t: number, q: number) => ({ p: f(t), r: [r * q, r * q * fl] as [number, number], v: t });
  s.loft([ring(0, o.root ?? 0.7), ring(k, 1), ring(k + (1 - k) * 0.62, 0.62), ring(1, 0.03)], p, { skin, seg: o.seg ?? 5, crease: 10, hatch: 0.1, ...(o.noOcc ? { noOcc: true } : {}) });
}
/** Reihe hängender Eiszapfen ungleicher Länge; `at(t)` liefert Ansatz und Gewichtung, `dir` die Fallrichtung im Modellraum */
export function icicles(s: Sculpt, p: Paint, at: (t: number) => V3, n: number, len: number, r: number, skin: Skin | ((t: number) => Skin), dir: V3 = [0, -1, 0], seed = 0) {
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, a = at(t), l = len * (0.45 + 0.55 * Math.abs(Math.sin(i * 2.4 + seed))), q = r * (0.7 + 0.3 * Math.sin(i * 1.7 + seed)), sk = typeof skin === 'function' && skin.length === 1 ? (skin as (t: number) => Skin)(t) : (skin as Skin);
    s.loft([{ p: [a[0] - dir[0] * r, a[1] - dir[1] * r, a[2] - dir[2] * r], r: q }, { p: [a[0] + dir[0] * l * 0.45, a[1] + dir[1] * l * 0.45, a[2] + dir[2] * l * 0.45], r: q * 0.6 }, { p: [a[0] + dir[0] * l, a[1] + dir[1] * l, a[2] + dir[2] * l], r: q * 0.06 }], p, { skin: sk, seg: 4, crease: 12, hatch: 0, noOcc: true });
  }
}
/** Flache Fellzottel: entspringt breit, läuft spitz aus */
export function tuft(s: Sculpt, p: Paint, pts: V3[], w: number, skin: Skin, o: { flat?: number; seg?: number } = {}) {
  const at = [[0, 0.75], [0.42, 1], [1, 0.05]] as const; s.loft(at.map(([t, k]) => ({ p: curve(pts, t), r: [w * k, w * k * (o.flat ?? 0.45)] as [number, number], v: t })), p, { skin, seg: o.seg ?? 5, crease: 80, hatch: 0.05, noOcc: true });
}

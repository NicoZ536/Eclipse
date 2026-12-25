/** Die gewebte Decke, auf der Kuschel und Gizmo am Feuer liegen. Flach, damit Pfoten darauf nicht einsinken; Boden bei y = 0. */
import { SURF, type Paint } from '../../geo/Geo';
import { Part, type V3 } from '../../geo/Part';
import { ExtraDefs } from '../../props';
import { relight } from '../../props/stonework';

/** halbe Breite und Tiefe, m */ const W = 0.98, D = 0.58, HIGH = 0.022;
/** So hoch liegt sie über dem Boden, m */ export const BED_Y = 0.02;
/** Wie hoch man an einer Stelle auf der Decke steht (m), `x`/`z` in ihrem eigenen Maß; am Rand geht es sanft hinunter */
export function bedTop(x: number, z: number): number { const t = Math.min(1, Math.max(0, (Math.min(W - Math.abs(x), D - Math.abs(z)) + 0.2) / 0.3)); return (BED_Y + HIGH + 0.003) * t * t * (3 - 2 * t); }
const weave = (c: string, lo: string): Paint => ({ c, lo, vary: 0.07, edge: 0.15, surf: SURF.cloth, vivid: true, smooth: true });
/** Webstreifen quer über die Decke: bis zu dieser Stelle (0..1) diese Farbe */
const CREAM = weave('#d9c9a2', '#8f7d5c'), WINE = weave('#8c3a3e', '#43192a'), TEAL = weave('#4f7f7a', '#223c44'), GOLD = weave('#cf9f4c', '#77532a');
const STRIPES: readonly [number, Paint][] = [[0.07, WINE], [0.1, GOLD], [0.19, CREAM], [0.225, TEAL], [0.26, CREAM], [0.295, TEAL], [0.705, CREAM], [0.74, TEAL], [0.775, CREAM], [0.81, TEAL], [0.9, CREAM], [0.93, GOLD], [1, WINE]];
/** Falten und leicht verzogener Rand */
const at = (u: number, v: number, up = 0): V3 => { const x = u * 2 - 1, z = v * 2 - 1, rim = Math.max(Math.abs(x), Math.abs(z)) ** 6; return [x * W * (1 + 0.025 * Math.sin(v * 7 + 1)), up + HIGH * (1 - rim * 0.75) + 0.004 * Math.sin(u * 9 + v * 4) * (0.4 + 0.6 * rim), z * D * (1 + 0.03 * Math.sin(u * 6))]; };
ExtraDefs.cat_bed = { n: 1, build(k, v) {
  let from = 0; for (const [to, paint] of STRIPES) { const nu = Math.max(1, Math.round((to - from) * 16)), nv = 8, p = new Part(); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.vert(...at(from + ((to - from) * i) / nu, j / nv)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; p.quad(a, a + nu + 1, a + nu + 2, a + 1); } k.add(p.autoUV(), paint); from = to; }
  // Fransen an beiden Schmalseiten
  for (const s of [0, 1]) for (let i = 0; i < 15; i++) { const t = (i + 0.5) / 15, [x, y, z] = at(s, t), o = s ? 1 : -1, l = 0.07 + 0.02 * Math.sin(i * 2.3), b = 0.011, sway = 0.02 * Math.sin(i * 1.7), p = new Part(); p.vert(x, y + 0.002, z - b); p.vert(x, y + 0.002, z + b); p.vert(x + o * l, 0.004, z + sway + b * 0.6); p.vert(x + o * l, 0.004, z + sway - b * 0.6); if (s) p.quad(0, 1, 2, 3); else p.quad(0, 3, 2, 1); k.add(p.autoUV(), CREAM); }
  relight(k, 1.6); void v;
} };

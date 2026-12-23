/** Langes glattes Haar mit Mittelscheitel: Bahnen, die am Scheitel entspringen, am Schädel anliegen und ab dem Kiefer an Ketten hängen; dazu lose Strähnen, die das Gesicht rahmen. */
import type { Rig, V3 } from '../core/rig';
import { curve, type Paint, type Sculpt, type Skin } from '../core/sculpt';
import { lock } from './body';
import { skull } from './fineface';
import { chainSkin } from './gear';

const PI = Math.PI, lerp = (a: number, b: number, t: number) => a + (b - a) * t, D = PI / 180;
export interface HairShape { /** Spitzen vorn und hinten unter dem Halsansatz (m) */ front: number; back: number; child?: number; /** Haar links hinter das Ohr gestrichen */ tuck?: boolean }
/** Beginn der Ketten auf der Bahn */ const FREE = 5 / 7;
/** Laufbahnen: `lead` führt am Gesicht entlang, `trail` schließt an; Rücken von der Mitte (0) bis zum Ohr (±1) */
function paths(rig: Rig, o: HairShape) {
  const c = rig.at('head'), n = rig.at('neck'), H = rig.body.head, sw = rig.body.shW / 0.18, { around } = skull(o.child ?? 0), S = (az: number, y: number, g: number): V3 => { const p = around(az * D, Math.max(y, 0.4), g); return [c[0] + p[0] * H, c[1] + (y < 0.4 ? y : p[1] + 0.02 * Math.max(0, y - 0.7)) * H, c[2] + p[2] * H]; }, M = (x: number, y: number, z: number): V3 => [x * sw, n[1] + y, z];
  const mix = (a: V3[], b: V3[], k: number) => a.map((p, i): V3 => [lerp(p[0], b[i]![0], k), lerp(p[1], b[i]![1], k), lerp(p[2], b[i]![2], k)]);
  const row = (a: [number, number, number][], b: [number, number, number][], k: number) => a.map((p, i) => S(lerp(p[0], b[i]![0], k), lerp(p[1], b[i]![1], k), lerp(p[2], b[i]![2], k)));
  const lead = (t: number): [number, number, number][] => t ? [[4, 0.89, 0.02], [36, 0.82, 0.04], [64, 0.69, 0.05], [86, 0.5, 0.045], [96, 0.3, 0.05], [90, 0.1, 0.055]] : [[4, 0.89, 0.02], [33, 0.81, 0.042], [53, 0.67, 0.055], [65, 0.48, 0.062], [70, 0.28, 0.06], [69, 0.08, 0.05]], trail: [number, number, number][] = [[4, 1.0, 0.03], [80, 0.94, 0.055], [106, 0.74, 0.068], [112, 0.5, 0.075], [112, 0.28, 0.085], [106, 0.08, 0.1]];
  const side = (s: number, sg: number): V3[] => { const up = row(lead(o.tuck && sg > 0 ? 1 : 0), trail, s), low = mix([M(0.084, 0.0, 0.094), M(0.086, -o.front, 0.136)], [M(0.124, 0.016, 0.012), M(0.15, -o.front * 0.86, 0.104)], s); return [...up, ...low].map(([x, y, z]): V3 => [x * sg, y, z]); };
  const mid: [number, number, number][] = [[176, 1.0, 0.03], [178, 0.94, 0.05], [180, 0.74, 0.055], [180, 0.5, 0.06], [180, 0.27, 0.06], [180, 0.06, 0.07]], ear: [number, number, number][] = [[176, 1.0, 0.03], [72, 0.93, 0.045], [88, 0.73, 0.05], [94, 0.5, 0.05], [98, 0.28, 0.065], [102, 0.07, 0.085]];
  const rear = (u: number): V3[] => { const k = Math.abs(u), sg = u < 0 ? -1 : 1, up = row(mid, ear, k), low = mix([M(0, -0.03, -0.17), M(0, -o.back, -0.195)], [M(0.122, 0.012, -0.05), M(0.152, -o.back * 0.86, -0.14)], k ** 0.9); return [...up, ...low].map(([x, y, z]): V3 => [x * sg, y, z]); };
  return { side, rear, S };
}
const COLS = 4;
export function hairChains(rig: Rig, o: HairShape) {
  const { side, rear } = paths(rig, o), fall = (p: V3[]) => [0, 1, 2, 3].map((k) => curve(p, lerp(FREE, 1, k / 3))), out = { L: ['haarvL'], R: ['haarvR'], B: [] as string[] };
  for (const [n, g] of [['L', 1], ['R', -1]] as const) rig.chain('haarv' + n, 'head', fall(side(0.45, g)), { stiff: 0.05, gravity: 7, drag: 2.6, pad: 0.03, radial: [0.25 * g, 0, 1] });
  for (let i = 0; i < COLS; i++) { const u = (i / (COLS - 1)) * 2 - 1, a = PI + u * -1.0, nm = 'haarh' + String.fromCharCode(97 + i); rig.chain(nm, 'head', fall(rear(u)), { stiff: 0.045, gravity: 7, drag: 2.6, pad: 0.055, radial: [Math.sin(a), 0, Math.cos(a)], ...(i ? { side: out.B[i - 1]! } : {}) }); out.B.push(nm); }
  return out;
}
/** `p.c2` färbt die Spitzen */
export function longHair(s: Sculpt, names: ReturnType<typeof hairChains>, p: Paint, o: HairShape) {
  const { side, rear, S } = paths(s.rig, o), c = s.rig.at('head'), H = s.rig.body.head, from: V3 = [c[0], c[1] + H * 0.4, c[2] - 0.02], falling = (n: string[]): Skin => { const f = chainSkin(s.rig, n) as Exclude<Skin, string | string[]>; return (x, y, z, u, v) => (v <= FREE ? ['head', 1] : f(x, y, z, u, (v - FREE) / (1 - FREE))); };
  /** Wellen quer zum Haar: Strähnen im Umriss und als dunkle Züge */
  const wave = (u: number, n: number, v: number) => 0.6 * Math.sin(u * n + 0.7 * v) + 0.4 * Math.sin(u * n * 2.3 + 1.7 - v), swell = (q: V3, u: number, v: number, n: number): V3 => { const k = 0.0045 * wave(u, n, v) * Math.min(1, v * 3), dx = q[0] - from[0], dz = q[2] - from[2], l = Math.hypot(dx, dz) || 1; return [q[0] + (dx / l) * k, q[1], q[2] + (dz / l) * k]; };
  const end = (u: number, n: number) => 0.012 * Math.sin(u * n * 1.3 + 2) + 0.008 * Math.sin(u * n * 3.1), sheet = (fn: (u: number, v: number) => V3, n: number, nu: number, sk: Skin) => s.cloth((u, v) => { const q = swell(fn(u, v), u, v, n); return [q[0], q[1] + (v > FREE ? ((v - FREE) / (1 - FREE)) * end(u, n) : 0), q[2]]; }, p, { skin: sk, nu, nv: 21, from, thick: 0.011, crease: 75, hatch: 0.04, wear: 0.018, shade: (u, v) => 0.98 + 0.27 * wave(u, n, v) * Math.min(1, v * 2.5) + 0.12 * Math.exp(-(((v - 0.24) / 0.09) ** 2)) });
  sheet((u, v) => curve(rear(u * 2 - 1), v), 27, 22, falling(names.B)); for (const [n, g] of [[names.L, 1], [names.R, -1]] as const) sheet((u, v) => curve(side(u, g), v), 11, 8, falling(n));
  // lose Ponysträhnen: vom Scheitel über die Schläfe, innen kurz bis zum Wangenknochen, außen bis unter das Kinn
  const strand = (g: number, pts: [number, number, number][], r: number, tone: number) => lock(s, { ...p, ...(tone < 1 ? { c: p.c2 ?? p.c } : {}) }, pts.map(([a, y, k]): V3 => { const q = S(a, y, k); return [q[0] * g, q[1], q[2]]; }), r * H, { skin: 'head', flat: 0.34, steps: 10, root: 0.3 });
  for (const g of [1, -1]) {
    const tuck = o.tuck && g > 0;
    strand(g, [[2, 0.905, 0.02], [21, 0.83, 0.05], [38, 0.71, 0.072], [50, 0.55, 0.07], [58, 0.38, 0.05], [59, 0.22, 0.025]], 0.066, 1);
    strand(g, tuck ? [[3, 0.93, 0.03], [34, 0.85, 0.06], [58, 0.7, 0.075], [76, 0.52, 0.07], [88, 0.36, 0.07], [96, 0.22, 0.07]] : [[3, 0.93, 0.03], [32, 0.845, 0.065], [53, 0.69, 0.085], [66, 0.49, 0.085], [70, 0.27, 0.075], [67, 0.06, 0.055], [62, -0.12, 0.03]], 0.085, 1);
    if (!tuck) s.fine(() => strand(g, [[2, 0.91, 0.03], [17, 0.835, 0.055], [31, 0.72, 0.08], [42, 0.58, 0.085], [49, 0.45, 0.07]], 0.024, 0));
  }
}

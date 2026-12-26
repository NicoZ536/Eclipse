/** Langes, leicht welliges Haar mit Mittelscheitel: Bahnen, die am Scheitel entspringen, am Schädel anliegen und ab dem Kiefer an Ketten hängen; dazu lose Strähnen, die das Gesicht rahmen. */
import type { Rig, V3 } from '../core/rig';
import { curve, type Paint, type Sculpt, type Skin } from '../core/sculpt';
import { lock } from './body';
import { skull } from './fineface';
import { chainSkin } from './gear';

const PI = Math.PI, lerp = (a: number, b: number, t: number) => a + (b - a) * t, D = PI / 180;
export interface HairShape { /** Spitzen vorn und hinten unter dem Halsansatz (m) */ front: number; back: number; child?: number; /** Fällt über einen dicken Kragen statt über die bloße Schulter */ over?: boolean; /** Schwung der Wellen (m); 0 = glatt */ wavy?: number; /** Haar links hinter das Ohr gestrichen */ tuck?: boolean }
/** Beginn der Ketten auf der Bahn */ const FREE = 5 / 7;
/** Zeilen einer Bahn, davon liegen so viele am Kopf an: dort oben dichter für den runden Umriss, im freien Haar gleichmäßig und eng genug für die Wellen */ const ROWS = 28, LAID = 15;
/** Zeile → Stelle auf der Bahn, 0..1 */ const along = (row: number) => (row <= LAID ? FREE * (row / LAID) ** 1.3 : lerp(FREE, 1, (row - LAID) / (ROWS - LAID)));
/** Laufbahnen: `lead` führt am Gesicht entlang, `trail` schließt an; Rücken von der Mitte (0) bis zum Ohr (±1) */
function paths(rig: Rig, o: HairShape) {
  const ruff = !!o.over, c = rig.at('head'), n = rig.at('neck'), H = rig.body.head, sw = rig.body.shW / 0.18, { around } = skull(o.child ?? 0), S = (az: number, y: number, g: number): V3 => { const p = around(az * D, Math.max(y, 0.42), g); return [c[0] + p[0] * H, c[1] + (y < 0.42 ? y : p[1] + 0.02 * Math.max(0, y - 0.7)) * H, c[2] + p[2] * H]; }, M = (x: number, y: number, z: number): V3 => [x * sw, n[1] + y, z];
  const mix = (a: V3[], b: V3[], k: number) => a.map((p, i): V3 => [lerp(p[0], b[i]![0], k), lerp(p[1], b[i]![1], k), lerp(p[2], b[i]![2], k)]);
  const row = (a: [number, number, number][], b: [number, number, number][], k: number) => a.map((p, i) => S(lerp(p[0], b[i]![0], k), lerp(p[1], b[i]![1], k), lerp(p[2], b[i]![2], k)));
  const lead = (t: number): [number, number, number][] => t ? [[-3, 0.8, 0.03], [34, 0.77, 0.055], [62, 0.66, 0.065], [86, 0.5, 0.055], [94, 0.3, 0.06], [84, 0.1, 0.055]] : [[-3, 0.8, 0.03], [30, 0.765, 0.046], [50, 0.655, 0.065], [63, 0.48, 0.075], [ruff ? 64 : 67, 0.28, ruff ? 0.075 : 0.065], [ruff ? 56 : 66, ruff ? 0.08 : 0.07, ruff ? 0.1 : 0.065]], trail: [number, number, number][] = [[-3, 1.0, 0.06], [80, 0.955, 0.055], [106, 0.77, 0.08], [112, 0.5, 0.09], [ruff ? 104 : 110, 0.28, 0.125], [ruff ? 94 : 102, ruff ? 0.09 : 0.08, 0.215]];
  const side = (s: number, sg: number): V3[] => { const up = row(lead(o.tuck && sg > 0 ? 1 : 0), trail, s), low = mix([ruff ? M(0.07, -0.005, 0.125) : M(0.064, -0.012, 0.09), M(0.072, -o.front, ruff ? 0.15 : 0.142)], [ruff ? M(0.12, 0.022, 0.07) : M(0.122, 0.012, -0.012), ruff ? M(0.136, -o.front * 0.9, 0.132) : M(0.142, -o.front * 0.9, 0.084)], s); return [...up, ...low].map(([x, y, z]): V3 => [x * sg, y, z]); };
  const mid: [number, number, number][] = [[-3, 1.0, 0.052], [178, 0.95, 0.065], [180, 0.75, 0.08], [180, 0.5, 0.08], [180, 0.27, ruff ? 0.11 : 0.085], [180, ruff ? 0.09 : 0.06, ruff ? 0.13 : 0.11]], ear: [number, number, number][] = [[-3, 1.0, 0.052], [72, 0.945, 0.045], [88, 0.76, 0.065], [94, 0.5, 0.075], [98, 0.28, 0.115], [ruff ? 106 : 102, ruff ? 0.09 : 0.07, 0.2]];
  const rear = (u: number): V3[] => { const k = Math.abs(u), sg = u < 0 ? -1 : 1, up = row(mid, ear, k), low = mix([M(0, -0.03, ruff ? -0.13 : -0.158), M(0, -o.back, ruff ? -0.165 : -0.18)], [ruff ? M(0.112, 0.022, -0.1) : M(0.118, 0.012, -0.026), M(0.13, -o.back * 0.86, ruff ? -0.13 : -0.125)], k ** 0.9); return [...up, ...low].map(([x, y, z]): V3 => [x * sg, y, z]); };
  return { side, rear, S };
}
const COLS = 4;
export function hairChains(rig: Rig, o: HairShape) {
  const { side, rear } = paths(rig, o), fall = (p: V3[]) => Array.from({ length: o.over ? 5 : 4 }, (_, k, n = o.over ? 4 : 3) => curve(p, lerp(FREE, 1, k / n))), out = { L: ['haarvL'], R: ['haarvR'], B: [] as string[] };
  for (const [n, g] of [['L', 1], ['R', -1]] as const) rig.chain('haarv' + n, 'head', fall(side(0.45, g)), { hair: true, stiff: o.over ? 0.015 : 0.05, onto: 'chest', ...(o.over ? { sag: 0.7 } : {}), gravity: 7, drag: 2.6, pad: o.over ? 0.014 : 0.022, radial: [0.25 * g, 0, 1] });
  for (let i = 0; i < COLS; i++) { const u = (i / (COLS - 1)) * 2 - 1, a = PI + u * -1.0, nm = 'haarh' + String.fromCharCode(97 + i); rig.chain(nm, 'head', fall(rear(u)), { hair: true, stiff: 0.045, onto: 'chest', gravity: 7, drag: 2.6, pad: o.over ? 0.014 : 0.02, radial: [Math.sin(a), 0, Math.cos(a)], ...(i ? { side: out.B[i - 1]! } : {}) }); out.B.push(nm); }
  return out;
}
/** `p.c2` färbt die Spitzen */
export function longHair(s: Sculpt, names: ReturnType<typeof hairChains>, p: Paint, o: HairShape) {
  const { side, rear, S } = paths(s.rig, o), c = s.rig.at('head'), H = s.rig.body.head, from: V3 = [c[0], c[1] + H * 0.4, c[2] - 0.02], falling = (n: string[]): Skin => { const f = chainSkin(s.rig, n) as Exclude<Skin, string | string[]>; return (x, y, z, u, v) => { // weicher Übergang vom Kopf zur Kette, sonst knickt die Bahn am Kiefer
    const t = Math.min(1, Math.max(0, (v - FREE + 0.13) / 0.27)), k = t * t * (3 - 2 * t); if (k <= 0.01) return ['head', 1]; const w = f(x, y, z, u, Math.max(0, (v - FREE) / (1 - FREE))) as (string | number)[]; return k >= 0.99 ? w : ['head', 1 - k, ...w.map((q) => (typeof q === 'number' ? q * k : q))]; }; };
  /** Weiche Wellen die Länge hinab, oben glatt, zu den Spitzen stärker: seitlicher Schwung und Abstand vom Kopf. Nachbarn schwingen fast im Takt, sonst würden Locken daraus. */
  const bend = (u: number, n: number, v: number): [number, number] => { const m = Math.min(1, Math.max(0, (v - 0.34) / 0.34)), k = (o.wavy ?? 0) * m * m * (3 - 2 * m), a = 2 * PI * (v < FREE ? 3.4 * v : 3.4 * FREE + 7.2 * (v - FREE)) + 0.55 * Math.sin(u * n * 0.42) + u * 1.1; return [k * Math.sin(a), 0.62 * k * Math.sin(a + 1.3)]; };
  /** Wellen quer zum Haar: Strähnen im Umriss und als dunkle Züge */
  const wave = (u: number, n: number, v: number) => 0.6 * Math.sin(u * n + 0.7 * v) + 0.4 * Math.sin(u * n * 2.3 + 1.7 - v), swell = (q: V3, u: number, v: number, n: number): V3 => { const k = 0.006 * wave(u, n, v) * Math.min(1, v * 3), dx = q[0] - from[0], dz = q[2] - from[2], l = Math.hypot(dx, dz) || 1; const [b, r] = bend(u, n, v); return [q[0] + (dx / l) * (k + r) + (dz / l) * b, q[1], q[2] + (dz / l) * (k + r) - (dx / l) * b]; };
  const end = (u: number, n: number) => 0.012 * Math.sin(u * n * 1.3 + 2) + 0.008 * Math.sin(u * n * 3.1), sheet = (fn: (u: number, v: number) => V3, n: number, nu: number, sk: Skin, face = 0) => s.cloth((u, v0) => { const v = along(v0 * ROWS), q = swell(fn(u, v), u, v, n); return [q[0], q[1] + (v > FREE ? ((v - FREE) / (1 - FREE)) * end(u, n) : 0), q[2]]; }, p, { skin: (x, y, z, u, v) => (sk as Exclude<Skin, string | string[]>)(x, y, z, u, along(v * ROWS)), nu, nv: ROWS, from, thick: 0.004, inner: 0.72, crease: 75, hatch: 0.04, wear: 0.018, shade: (u, v) => 0.98 + face * (1 - u) ** 2 + 0.3 * wave(u, n, along(v * ROWS)) * Math.min(1, v * 2.5) + 0.2 * Math.exp(-(((along(v * ROWS) - 0.24) / 0.08) ** 2)) });
  sheet((u, v) => curve(rear(u * 2 - 1), v), 27, 18, falling(names.B)); for (const [n, g] of [[names.L, 1], [names.R, -1]] as const) sheet((u, v) => curve(side(u, g), v), 11, 11, falling(n), 0.5);
  // lose Ponysträhnen: vom Scheitel über die Schläfe, innen kurz bis zum Wangenknochen, außen bis unter das Kinn
  const strand = (g: number, pts: [number, number, number][], r: number, tone: number) => lock(s, { ...p, ...(tone < 1 ? { c: p.c2 ?? p.c } : {}) }, pts.map(([a, y, k]): V3 => { const q = S(a, y, k); return [q[0] * g, q[1], q[2]]; }), r * H, { skin: 'head', flat: 0.34, steps: 8, root: 0.3 });
  for (const g of [1, -1]) {
    strand(g, [[0, 0.825, 0.035], [24, 0.785, 0.056], [42, 0.68, 0.082], [56, 0.53, 0.098], [66, 0.38, 0.095], [75, 0.27, 0.1], [82, 0.19, 0.09]], 0.075, 1);
    strand(g, [[0, 0.85, 0.045], [30, 0.805, 0.06], [50, 0.68, 0.09], [64, 0.5, 0.105], [71, 0.3, 0.115], [72, 0.1, 0.1], [70, -0.1, 0.1]], 0.085, 1);
    s.fine(() => strand(g, [[0, 0.83, 0.04], [19, 0.785, 0.062], [34, 0.69, 0.09], [47, 0.56, 0.11], [55, 0.44, 0.105]], 0.024, 0));
  }
  // helle Züge auf dem Haar, nur aus der Nähe
  s.fine(() => {
    const grid = (v: number) => along(lerp(8, ROWS, v)); // auf den Rasterpunkten der Bahn, sonst stünden die Züge ab
    const ribbon = (fn: (v: number) => V3, w: number, n: string[], u: number, tone: number) => s.later(() => {
      const f = falling(n) as Exclude<Skin, string | string[]>, sk: Skin = (x, y, z, _u, v) => f(x, y, z, u, v), q: Paint = { ...p, c: tone > 0 ? '#4d3427' : '#1f1510', c2: tone > 0 ? '#8f6242' : '#3f281d' }, part = s.begin({ skin: sk, noOcc: true, line: false }), id: number[][] = [], N = ROWS - 8;
      for (let k = 0; k <= N; k++) { const v = grid(k / N), a = fn(v), dx = a[0] - from[0], dz = a[2] - from[2], l = Math.hypot(dx, dz) || 1, lift = 0.0036 * Math.min(1, k / 3), h = 0.5 * w * Math.sin(PI * Math.min(1, (k / N) * 0.9 + 0.08)); id.push([1, -1].map((g) => s.vert([a[0] + (dx / l) * lift + (dz / l) * h * g, a[1], a[2] + (dz / l) * lift - (dx / l) * h * g], q, sk, 0.5, v, 1, [h * g, v * 0.6, 0.04]))); }
      for (let k = 0; k < N; k++) s.quad(id[k + 1]![1]!, id[k + 1]![0]!, id[k]![0]!, id[k]![1]!); s.end(part); });
    for (const [u, w, k] of [[2 / 18, 0.012, 1], [4 / 18, 0.007, 0], [7 / 18, 0.013, 1], [10 / 18, 0.008, 0], [13 / 18, 0.014, 1], [16 / 18, 0.008, 1]] as const) ribbon((v) => swell(curve(rear(u * 2 - 1), v), u, v, 27), w, names.B, u, k);
    for (const [n, g] of [[names.L, 1], [names.R, -1]] as const) for (const [u, w, k] of [[2 / 11, 0.011, 1], [4 / 11, 0.006, 0], [8 / 11, 0.012, 1]] as const) ribbon((v) => swell(curve(side(u, g), v), u, v, 11), w, n, u, k);
  });
}

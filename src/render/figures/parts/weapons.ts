/** Waffen und Nebenhände. `tier` 0..5 steigert Verzierung und Leuchten. */
import type { V3 } from '../core/rig';
import type { Paint, Sculpt } from '../core/sculpt';
import { glow, leather, metal } from './body';

export interface WeaponLook { tier: number; /** Leuchtfarbe */ glow: string }
export const TIER_GLOW = ['#6f86a8', '#7fb6c9', '#4f9dff', '#a35cff', '#ffb04a', '#ffe2a0'];
const steelFor = (t: number): Paint => metal(['#77808f', '#8791a5', '#8c9cbc', '#7d7fa6', '#8c8076', '#54506a'][t]!, ['#aab3c4', '#b5c0d6', '#c3d3f0', '#b7b4e6', '#dccba8', '#8f86b8'][t]!);
const edgeFor = (t: number): Paint => (t >= 3 ? { ...glow(TIER_GLOW[t]!, 0.35 + (t - 3) * 0.16), c: TIER_GLOW[t]!, metal: 0.5 } : metal('#dfe6f2', '#f6f9ff', { rough: 0.25 }));
const trimFor = (t: number): Paint => metal(['#5c5348', '#7a6547', '#8f98ab', '#a9874a', '#d9a94e', '#f0dca8'][t]!, undefined, { rough: 0.35 });
const grip = leather('#33241d', '#4a352a');

function hilt(s: Sculpt, sk: string, t: number, o: { guard: number; len: number; pommel?: number; down?: number }) {
  const tr = trimFor(t), g = o.guard, q = o.down ?? 0;
  s.tube([[0, -o.len * 0.5, 0], [0, 0.075, 0]], (v) => 0.016 + 0.003 * Math.sin(v * 22), grip, { skin: sk, seg: 7, steps: 8, noOcc: true });
  for (const x of [1, -1]) s.loft([{ p: [0, 0.085, 0], r: [0.024, 0.026] }, { p: [x * g * 0.5, 0.09 + q * 0.3, 0], r: [0.016, 0.017] }, { p: [x * g * 0.9, 0.098 + q, 0], r: [0.02, 0.014] }, { p: [x * g * 1.05, 0.105 + q * 1.3, 0], r: [0.004, 0.004] }], tr, { skin: sk, seg: 6, caps: true, crease: 30, noOcc: true });
  s.gem([0, 0.088, 0], 0.03, 0.036, t >= 2 ? glow(TIER_GLOW[t]!, 0.75) : tr, { skin: sk, noOcc: true });
  s.gem([0, -o.len * 0.5 - 0.012, 0], (o.pommel ?? 0.026), 0.034, tr, { skin: sk, noOcc: true, waist: 0.3 });
}
/** Einhandschwert, Klingenlänge ca. 0,85 m. Liefert die Länge bis zur Spitze. */
export function sword(s: Sculpt, sk: string, t: number, o: { len?: number; w?: number; style?: 'broad' | 'saber' } = {}): number {
  const L = o.len ?? 0.86, w = (o.w ?? 0.036) * (1 + t * 0.03), cur = o.style === 'saber' ? 0.09 : 0; hilt(s, sk, t, { guard: 0.12 + t * 0.006, len: 0.17, down: t >= 3 ? 0.035 : 0.01 });
  const st = [0, 0.05, 0.3, 0.62, 0.84, 0.94, 1].map((v) => ({ y: 0.1 + v * L, w: Math.max(0.001, w * (v < 0.06 ? 1.15 : v > 0.98 ? 0.001 : v > 0.9 ? 0.55 : 1 - v * 0.18)), x: -cur * v * v, t: 0.015 * (1 - v * 0.5) }));
  s.blade(st, steelFor(t), edgeFor(t), { skin: sk, noOcc: true, fuller: t >= 2 ? glow(TIER_GLOW[t]!, 0.25 + t * 0.12) : metal('#4a5262') });
  if (t >= 4) for (const x of [1, -1]) s.horn([[x * w * 0.8, 0.12, 0], [x * w * 2.1, 0.19, 0], [x * w * 1.7, 0.3, 0]], 0.014, trimFor(t), { skin: sk, seg: 4, noOcc: true }); return 0.1 + L;
}
export function greatsword(s: Sculpt, sk: string, t: number, o: { len?: number; w?: number } = {}): number {
  const L = o.len ?? 1.28, w = o.w ?? 0.062; s.at([0, 0, 0], [0, 0, 0], 1, () => hilt(s, sk, t, { guard: 0.2, len: 0.44, pommel: 0.036, down: 0.045 }));
  const st = [0, 0.06, 0.13, 0.17, 0.5, 0.8, 0.93, 1].map((v) => ({ y: 0.1 + v * L, w: Math.max(0.001, w * (v === 0.13 ? 1.5 : v < 0.1 ? 0.72 : v > 0.99 ? 0.001 : v > 0.9 ? 0.62 : 1.02 - (v - 0.17) * 0.1)), t: 0.021 * (1 - v * 0.5) }));
  s.blade(st, steelFor(t), edgeFor(t), { skin: sk, noOcc: true, fuller: t >= 2 ? glow(TIER_GLOW[t]!, 0.25 + t * 0.12) : metal('#4a5262') }); return 0.1 + L;
}
export function hammer(s: Sculpt, sk: string, t: number): number {
  const st = steelFor(t), tr = trimFor(t), L = 0.98; s.tube([[0, -0.3, 0], [0, L, 0]], (v) => 0.018 + 0.002 * Math.sin(v * 40), leather('#3a2a20', '#57402f'), { skin: sk, seg: 7, steps: 12, noOcc: true });
  for (const y of [-0.3, 0.42, 0.74]) s.loft([{ p: [0, y - 0.02, 0], r: 0.018 }, { p: [0, y - 0.014, 0], r: 0.027 }, { p: [0, y + 0.014, 0], r: 0.027 }, { p: [0, y + 0.02, 0], r: 0.018 }], tr, { skin: sk, seg: 7, noOcc: true, caps: true });
  s.at([0, L, 0], [0, 0, 0], 1, () => {
    for (const x of [1, -1]) s.at([0, 0, 0], [0, 0, x > 0 ? -Math.PI / 2 : Math.PI / 2], 1, () => s.loft([{ p: [0, 0, 0], r: [0.078, 0.07], n: 5 }, { p: [0, 0.06, 0], r: [0.066, 0.06], n: 5 }, { p: [0, 0.1, 0], r: [0.096, 0.09], n: 5 }, { p: [0, 0.18, 0], r: [0.102, 0.096], n: 5 }, { p: [0, 0.2, 0], r: [0.086, 0.08], n: 5 }, { p: [0, 0.203, 0], r: [0.02, 0.02], n: 5 }], st, { skin: sk, seg: 12, caps: 'end', crease: 22, noOcc: true }));
    for (const x of [1, -1]) s.at([x * 0.135, 0, 0], [0, 0, Math.PI / 2], 1, () => s.loft([{ p: [0, -0.014, 0], r: [0.104, 0.098], n: 5 }, { p: [0, -0.012, 0], r: [0.112, 0.106], n: 5 }, { p: [0, 0.012, 0], r: [0.112, 0.106], n: 5 }, { p: [0, 0.014, 0], r: [0.104, 0.098], n: 5 }], tr, { skin: sk, seg: 12, crease: 22, noOcc: true }));
    s.horn([[0, 0.05, 0], [0, 0.13, 0], [0, 0.2, 0]], 0.036, tr, { skin: sk, seg: 4, noOcc: true }); if (t >= 2) for (const z of [1, -1]) s.gem([0, 0, z * 0.07], 0.034, 0.05, glow(TIER_GLOW[t]!, 0.8), { skin: sk, noOcc: true });
  }); return L + 0.12;
}
export function shield(s: Sculpt, sk: string, t: number, face: Paint, o: { k?: number } = {}) {
  const k = (o.k ?? 1) * 0.98, st = steelFor(t), tr = trimFor(t), W = 0.27 * k, HT = 0.36 * k, HB = 0.5 * k;
  const fn = (u: number, v: number): V3 => { const x = u * 2 - 1, y = 1 - v * 2, w = y > 0 ? W * (1 - 0.1 * y * y) : W * Math.max(0, 1 - Math.abs(y) ** 1.9) ** 0.8 + 0.002, yy = y > 0 ? y * HT - 0.035 * Math.abs(x) * (y > 0.9 ? 1 : y) + (y > 0.95 && Math.abs(x) < 0.2 ? 0.03 : 0) : y * HB * 1; return [x * w, yy, 0.075 - 0.085 * x * x - 0.03 * y * y]; };
  s.plate(fn, face, { skin: sk, trimPaint: tr, nu: 8, nv: 8, trim: 0.09, side: -1, thick: 0.014, raise: 0.014, noOcc: true, ridge: (u) => 0.02 * Math.exp(-(((u - 0.5) / 0.05) ** 2)) });
  const b = s.begin({ skin: sk, noOcc: true }), n = 8, id: number[][] = []; for (let j = 0; j <= n; j++) { const r: number[] = []; for (let i = 0; i <= 6; i++) { const q = fn(i / 6, j / n); r.push(s.vert([q[0], q[1], q[2] - 0.006], leather('#2e221c'), sk)); } id.push(r); } for (let j = 0; j < n; j++) for (let i = 0; i < 6; i++) s.quad(id[j]![i]!, id[j]![i + 1]!, id[j + 1]![i + 1]!, id[j + 1]![i]!); s.end(b);
  s.at([0, 0.04, 0.112], [0, 0, 0], 1, () => sunRelief(s, sk, 1.25 * k, tr, t >= 2 ? glow(TIER_GLOW[t]!, 0.8) : st)); // Emblem: Sonne
}
/** Erhabenes Sonnenzeichen in der xy-Ebene, Blick +Z: gefasster Stein mit abwechselnd langen und kurzen Strahlen */
export function sunRelief(s: Sculpt, sk: string, k: number, p: Paint, stone: Paint, n = 12) {
  s.gem([0, 0, 0.004], 0.044 * k, 0.02, stone, { skin: sk, rot: [Math.PI / 2, 0, 0], seg: 8, noOcc: true, waist: 0.4 });
  s.loft(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return { p: [Math.sin(a) * 0.056 * k, Math.cos(a) * 0.056 * k, 0] as V3, r: 0.0095 * k }; }), p, { skin: sk, seg: 5, crease: 60, noOcc: true });
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, l = i % 2 ? 0.055 : 0.115; s.horn([[Math.sin(a) * 0.06 * k, Math.cos(a) * 0.06 * k, -0.004], [Math.sin(a) * (0.06 + l * 0.5) * k, Math.cos(a) * (0.06 + l * 0.5) * k, -0.008], [Math.sin(a) * (0.06 + l) * k, Math.cos(a) * (0.06 + l) * k, -0.022]], (i % 2 ? 0.012 : 0.017) * k, p, { skin: sk, seg: 4, steps: 2, flat: 0.5, noOcc: true }); }
}
export { steelFor, edgeFor, trimFor, grip };

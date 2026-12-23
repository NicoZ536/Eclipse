/** Waffen und Nebenhände. `tier` 0..5 steigert Verzierung und Leuchten. */
import type { V3 } from '../core/rig';
import type { BladeOpt, Paint, Sculpt } from '../core/sculpt';
import { glow, leather, metal } from './body';

export interface WeaponLook { tier: number; /** Leuchtfarbe */ glow: string }
export const TIER_GLOW = ['#6f86a8', '#7fb6c9', '#4f9dff', '#a35cff', '#ffb04a', '#ffe2a0'];
const steelFor = (t: number): Paint => metal(['#8d8a86', '#a3aebf', '#a2b6da', '#8f8ac4', '#c9ae84', '#6a5f96'][t]!, ['#b4aea4', '#cfd8e6', '#d8e6fb', '#cfc8f6', '#f2e2bc', '#b4a6e4'][t]!, { raw: true, noise: 0.1, metal: 0.3 });
const edgeFor = (t: number): Paint => (t >= 3 ? { ...glow(TIER_GLOW[t]!, 0.45 + (t - 3) * 0.12), c: ['#dcc8ff', '#ffe6b0', '#fff6d6'][t - 3]!, raw: true } : metal(t ? '#eef3fb' : '#c9c4ba', t ? '#ffffff' : '#ddd8cc', { rough: 0.25, raw: true, metal: 0.25 }));
const trimFor = (t: number): Paint => metal(['#6f5d4a', '#a07e4e', '#a9b4ca', '#cfa254', '#eebb54', '#ffe6a8'][t]!, undefined, { rough: 0.35, raw: true });
const grip = leather('#6e4c3c', '#8d644c', { raw: true });
/** Klingenumriss je Stufe: schlicht, breit, mit Fehlschärfe, mit Fanghaken, mit Doppelhaken, als Flamme. Paare aus Länge 0..1 und Breitenfaktor. */
const OUTLINE: [number, number][][] = [
  [[0, 0.9], [0.05, 0.86], [0.6, 0.8], [0.92, 0.62], [1, 0.02]],
  [[0, 1.1], [0.05, 1.02], [0.45, 0.98], [0.86, 0.96], [0.94, 0.62], [1, 0.02]],
  [[0, 0.7], [0.1, 0.72], [0.15, 1.3], [0.22, 1.05], [0.6, 1.05], [0.86, 1.12], [1, 0.02]],
  [[0, 0.8], [0.1, 0.84], [0.16, 1.45], [0.24, 1.0], [0.62, 1.0], [0.72, 1.36], [0.76, 1.12], [1, 0.02]],
  [[0, 0.9], [0.08, 0.9], [0.16, 1.6], [0.22, 1.05], [0.38, 1.0], [0.46, 1.42], [0.5, 1.08], [0.7, 1.12], [0.8, 1.5], [0.84, 1.1], [1, 0.02]],
  [[0, 0.8], [0.1, 1.45], [0.22, 0.95], [0.36, 1.5], [0.5, 1.0], [0.64, 1.5], [0.76, 0.98], [0.86, 1.2], [1, 0.02]]];
const outline = (t: number, L: number, w: number, thick: number, cur = 0) => OUTLINE[t]!.map(([v, k]) => ({ y: 0.1 + v * L, w: Math.max(0.001, w * k), x: -cur * v * v, t: thick * (1 - v * 0.5) }));

/** Klinge mit geschlossenem Kern: Nur der Kern trägt den Tuscherand. Sonst deckt die Hülle der dünnen Flächen das helle Blatt in Spielgröße schwarz zu. */
function forged(s: Sculpt, st: ReturnType<typeof outline>, t: number, o: BladeOpt) {
  s.blade(st, steelFor(t), edgeFor(t), { ...o, line: false });
  s.loft(st.map((q) => ({ p: [q.x, q.y, 0] as V3, r: [Math.max(0.001, q.w * 0.96), q.t * 0.55] as [number, number] })), steelFor(t), { skin: o.skin, seg: 4, flat: true, noOcc: true, crease: 20 });
}
function hilt(s: Sculpt, sk: string, t: number, o: { guard: number; len: number; pommel?: number; down?: number }) {
  const tr = trimFor(t), g = o.guard, q = o.down ?? 0;
  s.tube([[0, -o.len * 0.5, 0], [0, 0.075, 0]], (v) => 0.021 + 0.003 * Math.sin(v * 22), grip, { skin: sk, seg: 7, steps: 8, noOcc: true });
  for (const x of [1, -1]) s.loft([{ p: [0, 0.085, 0], r: [0.034, 0.036] }, { p: [x * g * 0.5, 0.09 + q * 0.3, 0], r: [0.026, 0.027] }, { p: [x * g * 0.9, 0.098 + q, 0], r: [0.032, 0.024] }, { p: [x * g * 1.05, 0.105 + q * 1.3, 0], r: [0.004, 0.004] }], tr, { skin: sk, seg: 6, caps: true, crease: 30, noOcc: true });
  s.gem([0, 0.088, 0], 0.042, 0.048, t >= 2 ? glow(TIER_GLOW[t]!, 0.75) : tr, { skin: sk, noOcc: true });
  s.gem([0, -o.len * 0.5 - 0.012, 0], (o.pommel ?? 0.034), 0.044, tr, { skin: sk, noOcc: true, waist: 0.3 });
}
/** Einhandschwert, Klingenlänge ca. 0,85 m. Liefert die Länge bis zur Spitze. */
export function sword(s: Sculpt, sk: string, t: number, o: { len?: number; w?: number; style?: 'broad' | 'saber' } = {}): number {
  const L = o.len ?? 0.86, w = (o.w ?? 0.036) * (1 + t * 0.03), cur = o.style === 'saber' ? 0.09 : 0; hilt(s, sk, t, { guard: 0.11 + t * 0.016, len: 0.17, down: [0.0, 0.01, 0.03, 0.06, -0.05, 0.09][t]! });
  forged(s, outline(t, L, w, 0.02, cur), t, { skin: sk, noOcc: true, fuller: t >= 2 ? glow(TIER_GLOW[t]!, 0.25 + t * 0.12) : metal('#6a7488', undefined, { raw: true }) });
  if (t >= 4) for (const x of [1, -1]) s.horn([[x * w * 0.8, 0.12, 0], [x * w * 2.2, 0.19, 0], [x * w * 1.8, 0.32, 0]], 0.022, trimFor(t), { skin: sk, seg: 4, noOcc: true }); return 0.1 + L;
}
export function greatsword(s: Sculpt, sk: string, t: number, o: { len?: number; w?: number } = {}): number {
  const L = o.len ?? 1.28, w = o.w ?? 0.062; s.at([0, 0, 0], [0, 0, 0], 1, () => hilt(s, sk, t, { guard: 0.18 + t * 0.016, len: 0.44, pommel: 0.046, down: [0.02, 0.03, 0.045, 0.08, -0.06, 0.12][t]! }));
  forged(s, outline(t, L, w * (1 + t * 0.03), 0.028), t, { skin: sk, noOcc: true, fuller: t >= 2 ? glow(TIER_GLOW[t]!, 0.25 + t * 0.12) : metal('#6a7488', undefined, { raw: true }) }); return 0.1 + L;
}
export function hammer(s: Sculpt, sk: string, t: number): number {
  const st = steelFor(t), tr = trimFor(t), L = 0.98; s.tube([[0, -0.3, 0], [0, L, 0]], (v) => 0.027 + 0.003 * Math.sin(v * 40), leather('#7a5440', '#9c7252', { raw: true }), { skin: sk, seg: 7, steps: 12, noOcc: true });
  for (const y of [-0.3, 0.42, 0.74]) s.loft([{ p: [0, y - 0.02, 0], r: 0.028 }, { p: [0, y - 0.014, 0], r: 0.042 }, { p: [0, y + 0.014, 0], r: 0.042 }, { p: [0, y + 0.02, 0], r: 0.028 }], tr, { skin: sk, seg: 7, noOcc: true, caps: true });
  const k = 0.98 + t * 0.075, beak = t >= 2; // Kopf wächst je Stufe; ab Stufe 2 läuft die Rückseite in einen Schnabel aus
  s.at([0, L, 0], [0, 0, 0], k, () => {
    for (const x of beak ? [1] : [1, -1]) s.at([0, 0, 0], [0, 0, x > 0 ? -Math.PI / 2 : Math.PI / 2], 1, () => s.loft([{ p: [0, 0, 0], r: [0.078, 0.07], n: 5 }, { p: [0, 0.06, 0], r: [0.066, 0.06], n: 5 }, { p: [0, 0.1, 0], r: [0.096, 0.09], n: 5 }, { p: [0, 0.18, 0], r: [0.102, 0.096], n: 5 }, { p: [0, 0.2, 0], r: [0.086, 0.08], n: 5 }, { p: [0, 0.203, 0], r: [0.02, 0.02], n: 5 }], st, { skin: sk, seg: 12, caps: 'end', crease: 22, noOcc: true }));
    if (beak) { s.loft([[0.02, 0.078], [-0.06, 0.066], [-0.1, 0.088], [-0.13, 0.07]].map(([x, r]) => ({ p: [x!, 0, 0] as V3, r: [r!, r! * 0.92] as [number, number], n: 5 })), st, { skin: sk, seg: 10, caps: 'end', crease: 22, noOcc: true }); s.horn([[-0.09, 0, 0], [-0.2, 0.01, 0], [-0.28 - t * 0.012, -0.05, 0], [-0.31 - t * 0.014, -0.13 - t * 0.012, 0]], 0.066, t >= 3 ? edgeFor(t) : st, { skin: sk, seg: 5, steps: 5, crease: 20, noOcc: true }); }
    if (t >= 3) for (const z of [1, -1]) s.at([0.03, 0, z * 0.075], [z > 0 ? 0 : Math.PI, 0, 0], 1, () => sunRelief(s, sk, 1.15, tr, glow(TIER_GLOW[t]!, 0.85), 8)); // Sonne auf den Flanken
    if (t >= 4) for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.785, y = Math.cos(a), z = Math.sin(a); s.horn([[0.1, y * 0.09, z * 0.09], [0.15, y * 0.15, z * 0.15], [0.23 + (t - 4) * 0.04, y * 0.17, z * 0.17]], 0.03, tr, { skin: sk, seg: 4, steps: 2, noOcc: true }); } // Zackenkranz um die Bahn
    for (const x of beak ? [1] : [1, -1]) s.at([x * 0.135, 0, 0], [0, 0, Math.PI / 2], 1, () => s.loft([{ p: [0, -0.014, 0], r: [0.104, 0.098], n: 5 }, { p: [0, -0.012, 0], r: [0.112, 0.106], n: 5 }, { p: [0, 0.012, 0], r: [0.112, 0.106], n: 5 }, { p: [0, 0.014, 0], r: [0.104, 0.098], n: 5 }], tr, { skin: sk, seg: 12, crease: 22, noOcc: true }));
    s.horn([[0, 0.05, 0], [0, 0.13, 0], [0, 0.18 + t * 0.018, 0]], 0.044, tr, { skin: sk, seg: 4, noOcc: true }); if (t === 2) for (const z of [1, -1]) s.gem([0, 0, z * 0.07], 0.034, 0.05, glow(TIER_GLOW[t]!, 0.8), { skin: sk, noOcc: true });
  }); return L + 0.12;
}
export function shield(s: Sculpt, sk: string, t: number, face: Paint, o: { k?: number } = {}) {
  const k = (o.k ?? 1) * (0.94 + t * 0.035), st = steelFor(t), tr = trimFor(t), W = 0.27 * k, HT = 0.36 * k, HB = 0.5 * k;
  const fn = (u: number, v: number): V3 => { const x = u * 2 - 1, y = 1 - v * 2, w = y > 0 ? W * (1 - 0.1 * y * y) : W * Math.max(0, 1 - Math.abs(y) ** 1.9) ** 0.8 + 0.002, yy = y > 0 ? y * HT - 0.035 * Math.abs(x) * (y > 0.9 ? 1 : y) + (y > 0.95 && Math.abs(x) < 0.2 ? 0.03 : 0) : y * HB * 1; return [x * w, yy, 0.075 - 0.085 * x * x - 0.03 * y * y]; };
  s.plate(fn, face, { skin: sk, trimPaint: tr, nu: 8, nv: 8, trim: 0.13, side: -1, thick: 0.014, raise: 0.014, noOcc: true, ridge: (u) => 0.02 * Math.exp(-(((u - 0.5) / 0.05) ** 2)) });
  const b = s.begin({ skin: sk, noOcc: true }), n = 8, id: number[][] = []; for (let j = 0; j <= n; j++) { const r: number[] = []; for (let i = 0; i <= 6; i++) { const q = fn(i / 6, j / n); r.push(s.vert([q[0], q[1], q[2] - 0.006], leather('#2e221c'), sk)); } id.push(r); } for (let j = 0; j < n; j++) for (let i = 0; i < 6; i++) s.quad(id[j]![i]!, id[j]![i + 1]!, id[j + 1]![i + 1]!, id[j + 1]![i]!); s.end(b);
  s.at([0, 0.04, 0.112], [0, 0, 0], 1, () => sunRelief(s, sk, (t ? 1.42 : 1.1) * k, tr, t >= 2 ? glow(TIER_GLOW[t]!, 0.8) : st)); // Emblem: Sonne
}
/** Erhabenes Sonnenzeichen in der xy-Ebene, Blick +Z: gefasster Stein mit abwechselnd langen und kurzen Strahlen */
export function sunRelief(s: Sculpt, sk: string, k: number, p: Paint, stone: Paint, n = 12) {
  s.gem([0, 0, 0.004], 0.044 * k, 0.02, stone, { skin: sk, rot: [Math.PI / 2, 0, 0], seg: 8, noOcc: true, waist: 0.4 });
  s.loft(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return { p: [Math.sin(a) * 0.056 * k, Math.cos(a) * 0.056 * k, 0] as V3, r: 0.014 * k }; }), p, { skin: sk, seg: 5, crease: 60, noOcc: true });
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, l = i % 2 ? 0.055 : 0.115; s.horn([[Math.sin(a) * 0.06 * k, Math.cos(a) * 0.06 * k, -0.004], [Math.sin(a) * (0.06 + l * 0.5) * k, Math.cos(a) * (0.06 + l * 0.5) * k, -0.008], [Math.sin(a) * (0.06 + l) * k, Math.cos(a) * (0.06 + l) * k, -0.022]], (i % 2 ? 0.017 : 0.026) * k, p, { skin: sk, seg: 4, steps: 2, flat: 0.5, noOcc: true }); }
}
export { steelFor, edgeFor, trimFor, grip };

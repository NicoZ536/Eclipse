/** Klingen des Schattenläufers: Dolch, Kurzschwert mit Parierdolch, Schattenklinge. Dunkler Stahl, helle Schneide, violette Blutrinne. */
import type { Paint, Sculpt } from '../core/sculpt';
import { glow, metal } from '../parts/body';
import { VIOLET, dark, goldTrim } from './shade_gear';

const grip = dark('#3a3246', '#51475f');
const steel = (t: number): Paint => metal(['#6f6a78', '#77718a', '#746c94', '#6b6194', '#62568e', '#5b4d8c'][t]!, ['#a49fae', '#aaa3c0', '#aca2cc', '#a598d0', '#9f8ed4', '#a190e0'][t]!);
const edge = (t: number): Paint => (t >= 3 ? { ...glow('#dcc8ff', 0.3 + (t - 3) * 0.12), metal: 0.3 } : metal('#e2ddec', '#f4f0fa'));
const fuller = (t: number): Paint => (t >= 1 ? glow(VIOLET[t]!, 0.5 + t * 0.09) : metal('#4c4658'));

type Station = { y: number; w: number; x: number; t: number };
/** Klinge mit geschlossenem Kern: Der Kern trägt den Tuscherand, damit er auf Spielgröße satt an der schmalen Schneide anliegt. */
function bladeOf(s: Sculpt, sk: string, st: Station[], body: Paint, rim: Paint, groove?: Paint) {
  s.blade(st, body, rim, { skin: sk, noOcc: true, line: false, ...(groove ? { fuller: groove } : {}) });
  s.loft(st.map((q) => ({ p: [q.x, q.y, 0], r: [Math.max(0.001, q.w * 0.96), q.t * 0.55] })), body, { skin: sk, seg: 4, flat: true, noOcc: true, crease: 20 });
}
/** Griff mit Wickel, Knauf und Stein. */
function hilt(s: Sculpt, sk: string, t: number, len: number) {
  const o = { skin: sk, noOcc: true }, tr = goldTrim(t);
  s.tube([[0, -len, 0], [0, 0.06, 0]], (v) => 0.0165 + 0.003 * Math.sin(v * 24), grip, { ...o, seg: 6, steps: 6 });
  s.gem([0, 0.07, 0], 0.028, 0.03, t >= 2 ? glow(VIOLET[t]!, 0.85) : tr, o); s.gem([0, -len - 0.016, 0], 0.024, 0.03, tr, { ...o, waist: 0.3 });
}
/** Dolch mit schwerer, leicht gebogener Blattklinge; liefert die Länge bis zur Spitze. `parry`: lange Fangstangen. */
export function dagger(s: Sculpt, sk: string, t: number, o: { len?: number; w?: number; parry?: boolean } = {}): number {
  const L = o.len ?? 0.5, w = (o.w ?? 0.044) * (1 + t * 0.03), tr = goldTrim(t), q = { skin: sk, noOcc: true }, g = o.parry ? 0.12 : 0.08; hilt(s, sk, t, 0.08);
  s.horn([[0, 0.066, 0], [g * 0.7, 0.07, 0], [g * 1.1, o.parry ? 0.19 : 0.13, 0]], 0.02, tr, { ...q, seg: 5, steps: 4 }); s.horn([[0, 0.066, 0], [-g * 0.6, 0.06, 0], [-g * 1.05, o.parry ? 0.17 : 0.03, 0]], 0.02, tr, { ...q, seg: 5, steps: 4 });
  const pr: [number, number][] = [[0, 0.72], [0.1, 0.56], [0.34, 1.0], [0.6, 1.04], [0.82, 0.66], [1, 0.02]], bow = (v: number) => 0.02 * Math.sin(v * Math.PI) - 0.055 * v * v;
  bladeOf(s, sk, pr.map(([v, k]) => ({ y: 0.08 + v * L, w: w * k, t: 0.015 * (1 - v * 0.6), x: bow(v) })), steel(t), edge(t), fuller(t));
  if (t >= 4) s.horn([[-w * 0.5, 0.08 + L * 0.42, 0], [-w * 1.7, 0.08 + L * 0.52, 0], [-w * 1.8, 0.08 + L * 0.7, 0]], 0.014, tr, { ...q, seg: 4, flat: 0.5 });
  return 0.08 + L;
}
/** Kurzschwert: vorn schwere Hiebklinge mit Rückenhaken und Handbügel. */
export function shortsword(s: Sculpt, sk: string, t: number): number {
  const L = 0.74, w = 0.052 * (1 + t * 0.03), tr = goldTrim(t), q = { skin: sk, noOcc: true }; hilt(s, sk, t, 0.095);
  s.tube([[-0.06, 0.09, 0], [0.03, 0.08, 0], [0.092, 0.045, 0], [0.095, -0.03, 0], [0.035, -0.105, 0]], (v) => 0.0145 * (1 - v * 0.4), tr, { ...q, seg: 5, steps: 8 });
  const pr: [number, number, number][] = [[0, 0.74, 0], [0.12, 0.62, 0.002], [0.4, 0.82, 0.008], [0.68, 1.14, 0.014], [0.86, 0.88, 0.0], [1, 0.02, -0.045]];
  bladeOf(s, sk, pr.map(([v, k, x]) => ({ y: 0.09 + v * L, w: w * k, t: 0.017 * (1 - v * 0.55), x })), steel(t), edge(t), fuller(t));
  s.horn([[-w * 0.6, 0.09 + L * 0.58, 0], [-w * 1.6, 0.09 + L * 0.68, 0], [-w * 1.9, 0.09 + L * 0.84, 0]], 0.016, tr, { ...q, seg: 4, flat: 0.5 });
  if (t >= 4) s.horn([[w * 0.7, 0.15, 0], [w * 1.8, 0.2, 0], [w * 1.6, 0.32, 0]], 0.014, tr, { ...q, seg: 4 });
  return 0.09 + L;
}
/** Sichelförmige Schattenklinge: dunkler Kern, leuchtende Schneide, vom Rücken lösen sich Fetzen. */
export function shadowblade(s: Sculpt, sk: string, t: number): number {
  const L = 0.76, w = 0.046 * (1 + t * 0.04), tr = goldTrim(t), q = { skin: sk, noOcc: true }, wisp = glow('#5b34a8', 0.42, VIOLET[t]!), X = (v: number) => 0.06 * v - 0.17 * v * v; hilt(s, sk, t, 0.085);
  s.horn([[0, 0.066, 0], [0.06, 0.075, 0], [0.1, 0.035, 0]], 0.02, tr, { ...q, seg: 5, steps: 4 }); s.horn([[0, 0.066, 0], [-0.055, 0.075, 0], [-0.08, 0.14, 0]], 0.018, tr, { ...q, seg: 5, steps: 4 });
  const pr: [number, number][] = [[0, 0.6], [0.12, 0.78], [0.35, 1.04], [0.6, 1.02], [0.8, 0.76], [0.93, 0.38], [1, 0.02]];
  bladeOf(s, sk, pr.map(([v, k]) => ({ y: 0.08 + v * L, w: w * k, t: 0.014 * (1 - v * 0.6), x: X(v) })), dark('#3d2f5c', '#2a1e44'), glow(VIOLET[Math.max(1, t)]!, 0.62 + t * 0.05, '#d9c2ff'));
  for (const [v, l] of [[0.24, 0.12], [0.46, 0.17], [0.68, 0.15]] as const) { const x = X(v) - w * 0.7, y = 0.08 + v * L; s.horn([[x, y, 0], [x - 0.024 - l * 0.12, y + l * 0.35, 0.004], [x - 0.02 - l * 0.4, y + l * (1 + t * 0.05), -0.004]], 0.019, wisp, { ...q, seg: 4, steps: 4, flat: 0.45, line: false }); }
  return 0.08 + L;
}

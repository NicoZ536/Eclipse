/** Klingen des Schattenläufers: Dolch, Kurzschwert mit Parierdolch, Schattenklinge. Dunkler Stahl, helle Schneide, violette Blutrinne. */
import type { Paint, Sculpt } from '../core/sculpt';
import { glow, metal } from '../parts/body';
import { VIOLET, dark, goldTrim } from './shade_gear';

const grip = dark('#3a3246', '#51475f');
const steel = (t: number): Paint => metal(['#8f8a98', '#9a94b0', '#9a90c0', '#9084c4', '#8474c0', '#7a66c0'][t]!, ['#c4bfce', '#ccc4e0', '#cec2ec', '#c8b8f2', '#c2aef6', '#c4b0ff'][t]!, { raw: true });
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
/** Dolch: kurze, breite Blattklinge, in der Mitte am dicksten; liefert die Länge bis zur Spitze. `parry`: lange Fangstangen. */
export function dagger(s: Sculpt, sk: string, t: number, o: { len?: number; w?: number; parry?: boolean } = {}): number {
  const L = o.len ?? 0.44, w = (o.w ?? 0.074) * (1 + t * 0.03), tr = goldTrim(t), q = { skin: sk, noOcc: true }, g = o.parry ? 0.13 : 0.1; hilt(s, sk, t, 0.08);
  s.horn([[0, 0.066, 0], [g * 0.7, 0.07, 0], [g * 1.1, o.parry ? 0.2 : 0.12, 0]], 0.022, tr, { ...q, seg: 5, steps: 4 }); s.horn([[0, 0.066, 0], [-g * 0.7, 0.06, 0], [-g * 1.1, o.parry ? 0.18 : 0.02, 0]], 0.022, tr, { ...q, seg: 5, steps: 4 });
  const pr: [number, number][] = [[0, 0.5], [0.12, 0.42], [0.3, 0.84], [0.5, 1.06], [0.74, 0.74], [1, 0.02]];
  bladeOf(s, sk, pr.map(([v, k]) => ({ y: 0.08 + v * L, w: w * k, t: 0.016 * (1 - v * 0.6), x: 0.012 * Math.sin(v * Math.PI) })), steel(t), edge(t), fuller(t));
  if (t >= 4) s.horn([[-w * 0.5, 0.08 + L * 0.2, 0], [-w * 1.3, 0.08 + L * 0.24, 0], [-w * 1.6, 0.08 + L * 0.46, 0]], 0.016, tr, { ...q, seg: 4, flat: 0.5 });
  return 0.08 + L;
}
/** Kurzschwert: gerader Rücken, zur Spitze breiter werdende Hiebklinge mit schräg gekappter Spitze, Rückenhaken und Handbügel. */
export function shortsword(s: Sculpt, sk: string, t: number): number {
  const L = 0.76, w = 0.074 * (1 + t * 0.03), tr = goldTrim(t), q = { skin: sk, noOcc: true }; hilt(s, sk, t, 0.095);
  s.tube([[-0.08, 0.1, 0], [0.03, 0.08, 0], [0.11, 0.045, 0], [0.112, -0.03, 0], [0.035, -0.105, 0]], (v) => 0.017 * (1 - v * 0.4), tr, { ...q, seg: 5, steps: 8 });
  // x gleicht die Breite aus, damit der Rücken (−X) gerade bleibt
  const pr: [number, number][] = [[0, 0.6], [0.1, 0.52], [0.4, 0.72], [0.74, 1.16], [0.84, 1.08], [1, 0.03]];
  bladeOf(s, sk, pr.map(([v, k]) => ({ y: 0.09 + v * L, w: w * k, t: 0.017 * (1 - v * 0.55), x: w * (k - 0.6) - (v > 0.95 ? 0.01 : 0) })), steel(t), edge(t), fuller(t));
  if (t >= 2) s.horn([[-w * 0.5, 0.09 + L * 0.5, 0], [-w * 1.3, 0.09 + L * 0.56, 0], [-w * 1.7, 0.09 + L * 0.74, 0]], 0.019, tr, { ...q, seg: 4, flat: 0.5 });
  if (t >= 4) s.horn([[w * 0.5, 0.15, 0], [w * 1.6, 0.2, 0], [w * 1.5, 0.34, 0]], 0.016, tr, { ...q, seg: 4 });
  return 0.09 + L;
}
/** Sichelförmige Schattenklinge: dunkler Kern, leuchtende Schneide, am Rücken zwei große Haken aus Schatten. */
export function shadowblade(s: Sculpt, sk: string, t: number): number {
  const L = 0.7, w = 0.076 * (1 + t * 0.03), tr = goldTrim(t), q = { skin: sk, noOcc: true }, wisp = glow('#6a3cc4', 0.5, VIOLET[Math.max(1, t)]!), X = (v: number) => -0.2 * Math.sin(v * Math.PI * 0.82) + 0.24 * v * v; hilt(s, sk, t, 0.085);
  s.horn([[0, 0.066, 0], [0.06, 0.075, 0], [0.1, 0.035, 0]], 0.02, tr, { ...q, seg: 5, steps: 4 });
  const pr: [number, number][] = [[0, 0.6], [0.12, 0.8], [0.32, 1.06], [0.52, 1.08], [0.7, 0.9], [0.86, 0.56], [1, 0.02]];
  bladeOf(s, sk, pr.map(([v, k]) => ({ y: 0.08 + v * L, w: w * k, t: 0.015 * (1 - v * 0.6), x: X(v) })), dark('#3d2f5c', '#2a1e44'), glow(VIOLET[Math.max(1, t)]!, 0.66 + t * 0.05, '#d9c2ff'));
  for (const [v, l] of [[0.2, 0.12], [0.54, 0.15]] as const) { const x = X(v) - w * 0.7, y = 0.08 + v * L; s.horn([[x + 0.02, y, 0], [x - l * 0.42, y + l * 0.3, 0], [x - l * 0.5, y + l * (1.2 + t * 0.05), 0]], 0.036, wisp, { ...q, seg: 4, steps: 5, flat: 0.45 }); }
  return 0.08 + L;
}

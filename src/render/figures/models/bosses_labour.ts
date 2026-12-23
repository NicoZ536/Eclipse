/** Leben in gehaltenen Haltungen der Bosse: ringen, sich hochstemmen, wieder einbrechen, sich gegen Fesseln werfen. Alles nach Zeit, darum bei jeder Bildrate gleich. */
import type { ClipOpt } from '../anim/pose';
import { clamp01 } from './midbosses_kit';

export type Add = NonNullable<ClipOpt['add']>;
const soft = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
/** nacheinander auf dieselbe Haltung */ export const also = (...l: Add[]): Add => (p, t, u) => { for (const f of l) f(p, t, u); };
/** Versuch aufzustehen: stemmt sich in Rucken hoch, zittert oben, bricht schneller ein, als er kam. 0..1 */
export const heave = (q: number) => (q <= 0 || q >= 1 ? 0 : q < 0.62 ? 0.62 * soft(q / 0.3) + 0.38 * soft((q - 0.34) / 0.26) : 1 - ((q - 0.62) / 0.38) ** 2 * (3 - 2 * ((q - 0.62) / 0.38)));
/** Nachfedern beim Einbrechen, `s` Sekunden danach */
export const dropped = (s: number) => (s <= 0 || s > 0.8 ? 0 : Math.exp(-6 * s) * Math.sin(s * 21));
/** Summe über mehrere Versuche: Höhe und Aufprall zur Zeit t; [Beginn, Dauer] in s */
export function tries(t: number, at: readonly (readonly [number, number])[]): [number, number] { let up = 0, hit = 0; for (const [s, d] of at) { up += heave((t - s) / d); hit += dropped(t - s - d * 0.94); } return [up, hit]; }
/** Stöße gegen eine Fessel zu den Zeiten `at`: schneller Ausschlag, langsames Zurückweichen; liefert Stärke und Nummer des Stoßes */
export function shove(t: number, at: readonly number[], fade = 0.55): [number, number] { let k = 0, n = 0; at.forEach((s, i) => { const q = t - s; if (q > 0 && q < fade * 2.4) { const e = soft(q / 0.11) * Math.exp(-Math.max(0, q - 0.11) / (fade * 0.45)); if (e > k) { k = e; n = i; } } }); return [k, n]; }
/** blendet in `a` Sekunden ein und zu `end` hin wieder aus */ export const within = (t: number, from: number, end: number, a = 0.35) => soft((t - from) / a) * (1 - soft((t - end + a) / a));

/**
 * Was die beiden Kater tun, in der Zeit: Pfote lecken und übers Ohr wischen, putzen, gähnen, nach Funken tatzen. Jede Handlung liefert nur Zahlen für diesen Augenblick;
 * Kopf, Pfoten und Zunge richten sich in cats_pose.ts danach.
 */
import * as THREE from 'three';
import { clamp01, ease, hump, lerp, span, TAU, wave } from './cats_ease';

const V = THREE.Vector3;
/** Eine Runde Katzenwäsche, s: so lange lecken, dann dreimal wischen, dann die Pfote absetzen */ const ROUND = 6.6, LICK = 2.5, STROKE = 1.15, STROKES = 3;
/** Leckzüge, rad/s */ const TONGUE = 11.5;
/** Weg der Pfote beim Wischen, im Raum des Kopfes auf seiner linken Seite, m: hinter dem Ohr, darüber, über das Auge, zur Schnauze; dazu wohin Zehen und Ballen zeigen */
const WIPE = [
  { at: new V(0.049, 0.058, 0.004), toe: new V(-0.2, 0.35, -0.9), sole: new V(-0.5, -0.85, -0.1) }, { at: new V(0.047, 0.057, 0.036), toe: new V(-0.25, 0.75, -0.6), sole: new V(-0.5, -0.45, -0.75) },
  { at: new V(0.038, 0.036, 0.066), toe: new V(-0.35, 0.9, -0.2), sole: new V(-0.35, -0.1, -0.95) }, { at: new V(0.022, 0.008, 0.084), toe: new V(-0.55, 0.8, 0.1), sole: new V(-0.6, 0, -0.8) },
];
/** Zurück hinters Ohr außen herum */ const BACK = new V(0.07, 0.03, 0.06);
/** Pfote vor dem Maul */ const MOUTH = { at: new V(0.013, -0.014, 0.093), toe: new V(-0.75, 0.6, 0.1), sole: new V(-0.1, -0.2, -1) };

export interface Wash { /** welche Pfote: +1 dieselbe Seite wie `side`, −1 die andere */ paw: 1 | -1; /** Pfote ist oben 0..1 */ up: number; lick: number; wipe: number; /** Leckzug −1..1 */ stroke: number; /** Wischen: 0 hinter dem Ohr … 1 an der Schnauze */ pull: number; at: THREE.Vector3; toe: THREE.Vector3; sole: THREE.Vector3 }
const wash: Wash = { paw: 1, up: 0, lick: 0, wipe: 0, stroke: 0, pull: 0, at: new V(), toe: new V(), sole: new V() }, a = new V();
export function washAt(t: number): Wash {
  const n = Math.floor(t / ROUND), u = t - n * ROUND, w = wash, end = LICK + STROKE * STROKES; w.paw = n % 2 ? -1 : 1; w.up = ease(u / 0.55) * (1 - ease((u - end - 0.1) / 0.6)); w.stroke = wave(u, TONGUE);
  w.wipe = ease((u - LICK) / 0.3) * (1 - ease((u - end + 0.1) / 0.3)); w.lick = 1 - w.wipe; const k = u - LICK, s = clamp01((k - Math.floor(clamp01(k / (STROKE * STROKES) * 0.9999) * STROKES) * STROKE) / STROKE);
  // Ausholen dauert ein Drittel, der Zug nach vorn den Rest, jedes Mal etwas weiter hinten beginnend
  const lift = clamp01(s / 0.36), pull = ease((s - 0.34) / 0.6); w.pull = s < 0.36 ? 1 - ease(lift) : pull;
  if (s < 0.36) { const e = ease(lift); w.at.copy(WIPE[3]!.at).multiplyScalar((1 - e) * (1 - e)).addScaledVector(BACK, 2 * e * (1 - e)).addScaledVector(WIPE[0]!.at, e * e); w.toe.copy(WIPE[3]!.toe).lerp(WIPE[0]!.toe, e); w.sole.copy(WIPE[3]!.sole).lerp(WIPE[0]!.sole, e); }
  else { const q = pull * 3, i = Math.min(2, Math.floor(q)), f = q - i, A = WIPE[i]!, B = WIPE[i + 1]!, e = f * f * (3 - 2 * f); w.at.copy(A.at).lerp(B.at, lerp(f, e, 0.4)); w.toe.copy(A.toe).lerp(B.toe, f); w.sole.copy(A.sole).lerp(B.sole, f); }
  a.copy(MOUTH.at); a.y -= 0.005 * w.stroke; w.at.lerp(a, w.lick); w.toe.lerp(MOUTH.toe, w.lick); w.sole.lerp(MOUTH.sole, w.lick); return w;
}

/** Putzen mit der Zunge: lange Züge, nach jedem dritten bis fünften ein kurzer Halt. `pause` 0..1 */
export function lickAt(t: number): { stroke: number; pause: number } { const round = 3.3, u = t % round, pause = span(u, 2.35, round, 0.28); return { stroke: wave(t, 9.6) * (1 - pause), pause }; }

/** Gähnen: langsam auf, halten, rasch zu, dann einmal über die Nase lecken */
export function yawnAt(t: number): { open: number; back: number; lip: number } { return { open: ease((t - 0.2) / 1.05) * (1 - ease((t - 1.75) / 0.42)), back: ease((t - 0.1) / 1.2) * (1 - ease((t - 1.6) / 0.8)), lip: hump((t - 2.3) / 0.55) }; }

/** Tatzen nach einem Funken: lange lauern, Pfote heben, zwei, drei schnelle Hiebe */
const BAT = 4.2;
export function batAt(t: number, sd: number): { up: number; hit: number; /** wohin er schaut */ yaw: number; pitch: number; still: number } {
  const u = t % BAT, up = ease((u - 1.7) / 0.45) * (1 - ease((u - 3.05) / 0.5)), hit = hump((u - 2.2) / 0.2) + hump((u - 2.46) / 0.2) * 0.8 + hump((u - 2.76) / 0.22);
  return { up, hit, yaw: sd * (0.18 + 0.32 * Math.sin((u / BAT) * TAU) * (1 - up)) + 0.05 * wave(t, 5.1), pitch: 0.16 + 0.2 * wave(u, 1.9) * (1 - up) + 0.05 * wave(t, 6.7), still: clamp01(1 - Math.abs(u - 1.2) / 0.7) };
}
/** Kratzen: Folgen schneller Hiebe mit kurzen Pausen */
export function scratchAt(t: number): { kick: number; on: number } { const on = 1 - span(t % 2.3, 1.75, 2.3, 0.16); return { kick: Math.sin(t * 44) * lerp(0.06, 1, on), on }; }

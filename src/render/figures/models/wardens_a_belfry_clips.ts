/** Bewegungen Torges: Tritt fassen, ausholen, durchziehen. Er dreht aus der Hüfte und lässt das Gewicht des Klöppels die Arbeit tun; weil er nichts hört, schlägt er immer zu fest. Berührung bei u = 1,06. */
import { C, type Key } from '../anim/pose';
import type { ClipSet, MoveSet } from '../anim/clips';
import { heavyClips } from './bosses_b_clips';
import { TWO, hit, jar, pant, ramp, seen, shiver, whole } from './wardens_a_kit';

/** Ende des Klöppels entlang des Stiels */ export const CLAPPER_TIP = 1.38;

// Schwung: über der rechten Schulter gespannt, waagerecht durch und hinter die linke Schulter
const SWING: Key[] = [
  { u: 0.4, ...TWO, hip: [-0.03, -0.12, -0.04], hipR: [0.02, -0.4, 0], spine: [0.04, -0.24, 0], chest: [0.04, -0.3, 0], head: [-0.05, 0.7, 0], R: [-0.5, -0.1, 0.34], dR: [-0.5, 0.8, -0.2], fR: [-0.1, 0, -0.2, 0, -0.3], fL: [0.1, 0, 0.18] },
  { u: 0.86, hip: [-0.06, -0.18, -0.12], hipR: [0, -0.7, 0], spine: [0, -0.42, 0], chest: [0, -0.52, 0.04], head: [0, 1.15, 0], R: [-0.56, 0.12, 0.06], dR: [-0.35, 0.5, -0.8], fR: [-0.12, 0, -0.28, 0, -0.45], fL: [0.12, 0.05, 0.14, -0.2] },
  { u: 0.97, hip: [0, -0.22, 0.02], hipR: [0.06, -0.2, 0], spine: [0.08, -0.2, 0], chest: [0.06, -0.3, 0], R: [-0.6, -0.16, 0.44], dR: [-0.96, 0.1, 0.1] },
  { u: 1.06, ...TWO, hip: [0.02, -0.24, 0.12], hipR: [0.1, 0.16, 0], spine: [0.12, 0.04, 0], chest: [0.1, 0.02, 0], head: [-0.2, -0.1, 0], R: [-0.14, -0.28, 0.84], dR: [-0.12, -0.12, 0.98], fR: [-0.12, 0, -0.26, 0.4, -0.2], fL: [0.13, 0, 0.32] },
  { u: 1.36, hip: [0.08, -0.22, 0.1], hipR: [0.08, 0.5, -0.03], spine: [0.1, 0.26, 0], chest: [0.06, 0.34, -0.05], head: [-0.14, -0.7, 0], R: [0.4, -0.12, 0.62], dR: [0.78, 0.18, 0.6], fR: [-0.1, 0, -0.24, 0.65, 0], fL: [0.15, 0, 0.32, 0, 0.2] },
  { u: 1.7, hip: [0.08, -0.18, 0.08], hipR: [0.06, 0.6, -0.03], spine: [0.08, 0.34, 0], chest: [0.02, 0.46, -0.05], head: [-0.1, -0.95, 0], R: [0.5, 0.1, 0.4], dR: [0.75, 0.6, -0.3], fR: [-0.1, 0, -0.24, 0.65, 0], fL: [0.15, 0, 0.32, 0, 0.2] },
  { u: 2.4, ...TWO, hip: [0.02, -0.12, 0.03], hipR: [0.04, 0.2, 0], spine: [0.06, 0.12, 0], chest: [0.06, 0.14, 0], head: [-0.05, -0.3, 0], R: [-0.1, -0.5, 0.62], dR: [0.1, -0.5, 0.85], fR: [-0.08, 0, -0.14, 0.25], fL: [0.12, 0, 0.22] },
];
// Zurück mit euch: Klöppel quer vor der Brust in beiden Fäusten, dann schiebt der ganze Kerl
const SHOVE: Key[] = [
  { u: 0.4, ...TWO, hip: [0, -0.16, -0.06], hipR: [0.06, -0.1, 0], spine: [0.1, 0, 0], chest: [0.06, 0, 0], head: [-0.14, 0.1, 0], R: [-0.4, -0.34, 0.5], dR: [0.9, 0.3, 0.3], fR: [-0.1, 0, -0.2], fL: [0.1, 0, 0.16] },
  { u: 0.86, hip: [0, -0.26, -0.26], hipR: [0.08, -0.16, 0], spine: [0.12, 0, 0], chest: [0.02, 0, 0], head: [-0.24, 0.16, 0], R: [-0.46, -0.24, 0.3], dR: [0.98, 0.18, 0.1], fR: [-0.12, 0, -0.34, 0.1], fL: [0.12, 0.05, 0.1, -0.2] },
  { u: 1.06, ...TWO, hip: [0, -0.26, 0.34], hipR: [0.34, 0, 0], spine: [0.14, 0, 0], chest: [0.06, 0, 0], head: [-0.5, 0, 0], R: [-0.36, -0.06, 0.88], dR: [1, 0.06, 0.02], fR: [-0.12, 0, -0.5, 0.8], fL: [0.14, 0, 0.5] },
  { u: 1.36, hip: [0, -0.24, 0.4], hipR: [0.36, 0, 0], spine: [0.14, 0, 0], chest: [0.06, 0, 0], head: [-0.5, 0, 0], R: [-0.36, 0.02, 0.92], dR: [1, 0.04, 0.02], fR: [-0.12, 0, -0.5, 0.95], fL: [0.14, 0, 0.5] },
  { u: 1.8, ...TWO, hip: [0, -0.22, 0.26], hipR: [0.24, 0, 0], spine: [0.12, 0, 0], chest: [0.06, 0, 0], head: [-0.36, 0, 0], R: [-0.38, -0.14, 0.76], dR: [1, 0.04, 0.1], fR: [-0.12, 0, -0.44, 0.7], fL: [0.14, 0, 0.44] },
  { u: 2.4, ...TWO, hip: [0, -0.12, 0.05], hipR: [0.06, 0, 0], spine: [0.06, 0, 0], chest: [0.05, 0, 0], head: [-0.1, 0, 0], R: [-0.3, -0.5, 0.56], dR: [0.3, -0.3, 0.8], fR: [-0.1, 0, -0.24, 0.3], fL: [0.12, 0, 0.26] },
];
// Klöppelschlag: weit über den Kopf, mit einem Schritt senkrecht hinunter, der Stiel vibriert nach
const DOWN: Key[] = [
  { u: 0.4, ...TWO, hip: [0, -0.14, 0], hipR: [0.08, 0, 0], spine: [0.12, 0, 0], chest: [0.1, 0, 0], head: [-0.06, 0, 0], R: [-0.14, -0.5, 0.6], dR: [0, -0.4, 0.92], fR: [-0.12, 0, -0.1], fL: [0.12, 0, 0.12] },
  { u: 0.66, R: [-0.12, 0.3, 0.74], dR: [0, 0.85, 0.5], hip: [0, -0.02, -0.04] },
  { u: 0.86, hip: [0, 0.05, -0.12], hipR: [-0.16, 0, 0], spine: [-0.2, 0, 0], chest: [-0.24, 0, 0], head: [0.24, 0, 0], R: [-0.08, 0.74, 0.24], dR: [0, 0.35, -0.94], fR: [-0.12, 0, -0.16, 0.5], fL: [0.12, 0.08, 0.14, -0.1] },
  { u: 0.97, R: [-0.08, 0.56, 0.64], dR: [0, 0.8, 0.6], hip: [0, -0.08, 0.04] },
  { u: 1.06, ...TWO, hip: [0, -0.34, 0.12], hipR: [0.3, 0, 0], spine: [0.26, 0, 0], chest: [0.22, 0, 0], head: [-0.44, 0, 0], R: [-0.08, -0.36, 0.8], dR: [0, -0.42, 0.9], fR: [-0.15, 0, -0.3, 0.5], fL: [0.15, 0, 0.34] },
  { u: 1.22, hip: [0, -0.42, 0.12], hipR: [0.34, 0, 0], spine: [0.3, 0, 0], chest: [0.26, 0, 0], head: [-0.54, 0, 0], R: [-0.08, -0.42, 0.78], dR: [0, -0.36, 0.93] },
  { u: 1.8, ...TWO, hip: [0, -0.36, 0.08], hipR: [0.28, 0, 0], spine: [0.26, 0, 0], chest: [0.22, 0, 0], head: [-0.42, 0, 0], R: [-0.08, -0.44, 0.76], dR: [0, -0.38, 0.92], fR: [-0.15, 0, -0.3, 0.5], fL: [0.15, 0, 0.34] },
  { u: 2.45, ...TWO, hip: [0, -0.14, 0], hipR: [0.06, 0, 0], spine: [0.1, 0, 0], chest: [0.1, 0, 0], head: [-0.1, 0, 0], R: [-0.2, -0.56, 0.58], dR: [-0.1, -0.6, 0.78], fR: [-0.08, 0, -0.14, 0.2], fL: [0.08, 0, 0.18] },
];
// Turmwache voran: linke Schulterkachel vor, der Klöppel schleift hinterher
const CHARGE: Key[] = [
  { u: 0.4, two: 0, hip: [0, -0.18, -0.08], hipR: [0.12, -0.4, 0], spine: [0.14, -0.1, 0], chest: [0.06, -0.12, 0], head: [-0.2, 0.5, 0], R: [-0.56, -0.6, 0], dR: [-0.3, -0.5, -0.8], L: [0.2, -0.24, 0.56], dL: [-1, 0.2, 0.2], fR: [-0.1, 0, -0.26, 0.2], fL: [0.1, 0, 0.14] },
  { u: 0.6, fR: [-0.1, 0.1, -0.14, 0.2] }, { u: 0.8, two: 0, hip: [0, -0.3, -0.18], hipR: [0.24, -0.6, 0], spine: [0.2, -0.14, 0], chest: [0.08, -0.16, 0], head: [-0.36, 0.8, 0], R: [-0.6, -0.56, -0.2], dR: [-0.3, -0.35, -0.9], L: [0.14, -0.2, 0.56], fR: [-0.1, 0, -0.42, 0.7], fL: [0.1, 0, 0.14] },
  { u: 1.08, two: 0, hip: [0, -0.22, 0.14], hipR: [0.4, -0.5, 0], spine: [0.22, -0.1, 0], chest: [0.06, -0.12, 0], head: [-0.56, 0.6, 0], R: [-0.56, -0.5, -0.4], dR: [-0.2, -0.3, -0.94], L: [0.14, -0.16, 0.58], dL: [-1, 0.2, 0.2] },
  { u: 1.95, two: 0, hip: [0, -0.22, 0.14], hipR: [0.4, -0.5, 0], spine: [0.22, -0.1, 0], chest: [0.06, -0.12, 0], head: [-0.56, 0.6, 0], R: [-0.56, -0.5, -0.4], dR: [-0.2, -0.3, -0.94], L: [0.14, -0.16, 0.58], dL: [-1, 0.2, 0.2] },
  { u: 2.15, two: 0, hip: [0, -0.28, -0.14], hipR: [-0.08, -0.3, 0], spine: [0, 0, 0], chest: [-0.06, 0, 0], head: [-0.1, 0.3, 0], R: [-0.7, -0.3, 0.2], dR: [-0.5, -0.4, 0.7], L: [0.7, -0.2, 0.3], fR: [-0.1, 0, -0.1], fL: [0.12, 0, 0.4, -0.3] }, { u: 2.6, two: 0, hip: [0, -0.1, 0], hipR: [0.02, -0.1, 0], head: [-0.05, 0.1, 0] },
];
// Gegengewichte lösen: greift hoch ins Glockenseil, hängt sich mit dem ganzen Gewicht daran
const PULL: Key[] = [
  { u: 0.42, two: 0, hip: [0, -0.1, 0], hipR: [0, 0.1, 0], spine: [-0.02, 0, 0], chest: [-0.06, 0, 0], head: [-0.4, 0, 0], L: [0.2, 0.5, 0.4], dL: [0, 0.9, 0.2], R: [-0.5, -0.6, 0.4], dR: [-0.3, -0.76, 0.56] },
  { u: 0.86, two: 0, hip: [0.02, 0.08, 0.02], hipR: [-0.08, 0.1, 0], spine: [-0.12, 0, -0.06], chest: [-0.16, 0, -0.08], head: [-0.6, 0, 0], L: [0.1, 0.98, 0.24], dL: [0, 0.9, 0.2], R: [-0.6, -0.5, 0.36], dR: [-0.4, -0.76, 0.5], fR: [-0.08, 0, -0.08, 0.5], fL: [0.08, 0, 0.1, 0.45] },
  { u: 1.06, two: 0, hip: [0, -0.4, -0.08], hipR: [0.1, 0.1, 0], spine: [0.16, 0, 0], chest: [0.14, 0, 0], head: [-0.36, 0, 0], L: [0.14, -0.1, 0.5], dL: [0, 0.9, 0.2], R: [-0.6, -0.4, 0.4], dR: [-0.4, -0.7, 0.6], fR: [-0.14, 0, -0.14], fL: [0.14, 0, 0.18] },
  { u: 1.36, two: 0, hip: [0, -0.5, -0.1], hipR: [0.14, 0.1, 0], spine: [0.22, 0, 0], chest: [0.18, 0, 0], head: [-0.5, 0, 0], L: [0.16, -0.44, 0.44], dL: [0, 0.8, 0.4], R: [-0.58, -0.36, 0.44], dR: [-0.4, -0.66, 0.64], fR: [-0.14, 0, -0.14], fL: [0.14, 0, 0.18] },
  { u: 2, two: 0, hip: [0, -0.34, -0.04], hipR: [0.08, 0.05, 0], spine: [0.14, 0, 0], chest: [0.1, 0, 0], head: [-0.6, 0.1, 0], L: [0.24, -0.5, 0.46], R: [-0.54, -0.5, 0.4], dR: [-0.36, -0.72, 0.58], fR: [-0.14, 0, -0.14], fL: [0.14, 0, 0.18] },
];
// Glocke anschlagen: schwingt den Klöppel zwischen den Beinen durch, wirft ihn senkrecht in den Glockenstuhl und fängt ihn wieder
const TOLL: Key[] = [
  { u: 0.4, ...TWO, hip: [0, -0.2, -0.02], hipR: [0.2, 0, 0], spine: [0.2, 0, 0], chest: [0.16, 0, 0], head: [-0.4, 0, 0], R: [-0.1, -0.7, 0.5], dR: [0, -0.7, 0.7], fR: [-0.2, 0, -0.04], fL: [0.2, 0, 0.06] },
  { u: 0.86, hip: [0, -0.42, -0.12], hipR: [0.36, 0, 0], spine: [0.34, 0, 0], chest: [0.26, 0, 0], head: [-0.8, 0, 0], R: [-0.06, -0.86, 0.2], dR: [0, -0.7, -0.6], fR: [-0.24, 0, -0.04], fL: [0.24, 0, 0.06] },
  { u: 1.06, two: 0, hip: [0, 0.06, 0.06], hipR: [-0.12, 0, 0], spine: [-0.18, 0, 0], chest: [-0.22, 0, 0], head: [-0.6, 0, 0], R: [-0.24, 0.72, 0.56], dR: [0, 0.98, 0.2], L: [0.34, 0.6, 0.6], dL: [0, 0.9, 0.3], jaw: 0.6, fR: [-0.2, 0, -0.06, 0.45], fL: [0.2, 0, 0.08, 0.4] },
  { u: 1.6, two: 0, hip: [0, -0.02, 0.04], hipR: [-0.1, 0, 0], spine: [-0.16, 0, 0], chest: [-0.2, 0, 0], head: [-0.7, 0, 0], R: [-0.4, 0.6, 0.5], dR: [0, 0.98, 0.2], L: [0.5, 0.3, 0.5], fR: [-0.18, 0, -0.06], fL: [0.18, 0, 0.08] },
  { u: 2.3, two: 0, hip: [0, -0.02, 0.04], spine: [-0.14, 0, 0], chest: [-0.18, 0, 0], head: [-0.64, 0, 0], R: [-0.4, 0.62, 0.5], dR: [0, 0.98, 0.2], L: [0.5, 0.0, 0.4] },
  { u: 2.6, two: 0, hip: [0, -0.26, 0], hipR: [0.06, 0, 0], spine: [0.12, 0, 0], chest: [0.12, 0, 0], head: [-0.1, 0, 0], R: [-0.44, -0.3, 0.6], dR: [-0.1, 0.3, 0.9] },
];
// Brüllt gegen die eigene Taubheit an, die Hand hinter dem Ohr
const SHOUT: Key[] = [
  { u: 0.55, two: 0, hip: [0, -0.12, -0.04], hipR: [0.04, 0.1, 0], spine: [0.1, 0.05, 0], chest: [0.1, 0.05, 0], head: [0, -0.5, 0.2], R: [-0.46, -0.56, 0.42], dR: [-0.3, -0.76, 0.58], L: [0.34, 0.22, 0.3], dL: [-0.2, 0.9, 0.3] },
  { u: 1.06, two: 0, hip: [0, 0, 0.08], hipR: [-0.1, 0, 0], spine: [-0.14, 0, 0], chest: [-0.2, 0, 0], head: [-0.3, 0, 0], R: [-0.7, 0.36, 0.3], dR: [-0.3, 0.92, 0.1], L: [0.76, 0.1, 0.2], dL: [0.4, 0.6, 0.6], jaw: 1, fR: [-0.16, 0, -0.14], fL: [0.16, 0, 0.22] },
  { u: 2.05, two: 0, hip: [0, 0, 0.08], hipR: [-0.1, 0, 0], spine: [-0.14, 0, 0], chest: [-0.2, 0, 0], head: [-0.3, 0, 0], R: [-0.7, 0.38, 0.28], dR: [-0.3, 0.92, 0.1], L: [0.78, 0.12, 0.16], dL: [0.4, 0.6, 0.6], jaw: 1, fR: [-0.16, 0, -0.14], fL: [0.16, 0, 0.22] },
];
/** auf einem Knie, beide Fäuste an den Ohren */
const DEAF: Omit<Key, 'u'> = { two: 0, hip: [0, -0.52, -0.02], hipR: [0.16, 0, 0], spine: [0.34, 0, 0], chest: [0.32, 0, 0], head: [0.36, 0, 0], R: [0.04, 0.3, 0.3], dR: [-0.7, -0.55, -0.4], L: [-0.04, 0.3, 0.3], dL: [0.2, 0.7, -0.6], fR: [-0.14, 0.02, -0.5, 1.35], fL: [0.18, 0, 0.28] };
/** sitzt auf den Fersen und horcht */
const HARK: Omit<Key, 'u'> = { two: 0, hip: [0, -0.6, -0.04], hipR: [0.04, 0, 0], spine: [0.12, 0, 0.02], chest: [0.12, 0, 0.04], head: [0, 0, 0.1], R: [-0.46, -0.7, 0.4], dR: [-0.4, -0.3, 0.86], fR: [-0.12, 0.02, -0.46, 1.38], fL: [0.12, 0.02, -0.46, 1.38] };
const SW = { k: seen(SWING), o: { ...hit, heft: 0.9, swing: 0.11, follow: 0.16 } }, SH = { k: seen(SHOVE), o: { ...hit, heft: 0.7 } }, DN = { k: seen(DOWN), o: { ...hit, heft: 1, add: jar(0.08) } }, PU = { k: seen(PULL), o: { ...hit, heft: 0.6 } }, RO = { k: seen(SHOUT), o: { ...whole, add: shiver(0.014, 1.04, 2.05) } };

export const BELFRY_CLIPS: ClipSet = {
  ...heavyClips({ roarR: [-0.7, 0.36, 0.3], roarD: [-0.3, 0.92, 0.1], roarL: [0.76, 0.1, 0.2] }),
  sweep: SW, attack1: SW, thrust: SH, attack2: SH, slam: DN, heavy: DN, attack3: DN, castGround: DN, castUp: PU, summon: PU, roar: RO, shout: RO,
  dash: { k: seen(CHARGE), o: { run: true, blend: 0.16, add: (p, t, u) => { if (u > 1.05 && u < 2) p[C.R + 1]! += Math.sin(t * 41) * 0.018; } } },
  // Taumeln: Der Glockenschlag fährt ihm durch das Wachs, er presst beide Fäuste an die Ohren und geht in die Knie
  stagger: { o: { phased: false, dur: 1.1, fix: true, hold: true, fullBody: true, blend: 0.05, add: (p, t) => { const k = Math.max(0.25, Math.exp(-t * 0.7)); p[C.chest]! += Math.sin(t * 52) * 0.03 * k; p[C.head]! += Math.sin(t * 58) * 0.05 * k; p[C.head + 2]! += 0.12 * Math.sin(t * 3.4) * Math.min(1, t); pant(p, t, Math.min(0.8, t * 0.6)); } }, k: seen([
    { u: 0.12, two: 0, hip: [0, -0.04, -0.2], hipR: [-0.22, 0, 0], spine: [-0.2, 0, 0], chest: [-0.26, 0, 0], head: [-0.5, 0, 0.1], R: [-0.6, 0.4, 0.4], dR: [-0.6, 0.6, 0.4], L: [0.6, 0.4, 0.4], jaw: 1, fR: [-0.12, 0, -0.36, 0.2], fL: [0.12, 0.05, 0.1, -0.2] },
    { u: 0.4, two: 0, hip: [0, -0.24, 0], hipR: [0.1, 0, 0], spine: [0.24, 0, 0], chest: [0.24, 0, 0], head: [0.2, 0, 0], R: [0.02, 0.3, 0.32], dR: [-0.7, -0.4, -0.5], L: [-0.02, 0.3, 0.32], dL: [0.2, 0.7, -0.6], fR: [-0.14, 0.02, -0.42, 0.9], fL: [0.16, 0, 0.26] }, { u: 0.72, ...DEAF }, { u: 1, ...DEAF } ]) },
  // Tod: setzt sich schwer hin, zieht den Pfropfen aus dem Ohr, legt den Kopf schief und lauscht nach oben
  death: { o: { phased: false, dur: 3.6, fix: true, hold: true, fullBody: true, blend: 0.08, add: (p, t) => pant(p, t * 0.7, Math.max(0, 1 - t / 2)) }, k: seen([
    { u: 0.07, two: 0, hip: [0.04, -0.08, -0.2], hipR: [-0.22, 0.1, 0.04], spine: [-0.16, 0.08, 0.04], chest: [-0.22, 0.1, 0.06], head: [-0.2, 0, 0.1], R: [-0.66, 0, 0.4], dR: [-0.5, -0.5, 0.6], L: [0.8, 0.0, 0.2], fR: [-0.1, 0, -0.36, 0.2], fL: [0.12, 0.05, 0.14, -0.2] },
    { u: 0.26, ...HARK, hip: [0, -0.52, 0], spine: [0.24, 0, 0], chest: [0.26, 0, 0], head: [0.3, 0, 0], L: [0.4, -0.7, 0.4] }, { u: 0.4, ...HARK, spine: [0.2, 0, 0], chest: [0.2, 0, 0], L: [0.0, 0.3, 0.28], dL: [-0.2, 0.9, 0], head: [0.1, 0, 0.2] }, { u: 0.48, ...HARK, L: [0.0, 0.32, 0.28], dL: [-0.2, 0.9, 0], head: [0.06, 0, 0.24] },
    { u: 0.6, ...HARK, L: [0.4, -0.2, 0.6], dL: [0, 0.8, 0.5], head: [-0.2, 0.3, 0.1] }, { u: 0.76, ...HARK, L: [0.36, -0.5, 0.56], head: [-0.4, 0.2, -0.26] }, { u: 1, ...HARK, L: [0.34, -0.66, 0.5], head: [-0.36, 0.16, -0.3], spine: [0.14, 0, 0], chest: [0.12, 0, 0] } ]) },
};
export const BELFRY_MOVES: MoveSet = {
  to_toll: { k: seen(TOLL), o: { ...hit, heft: 0.4 } },
  // Auftritt (2,6 s): dreht sich das Wachs fester ins Ohr, bemerkt die Helden erst spät, klatscht den Klöppel zweimal in die Hand und stellt ihn vor sich auf
  intro: { o: { phased: false, dur: 2.6, fullBody: true, blend: 0.01, add: (p, t) => { if (t < 0.75) p[C.L + 1]! += 0.025 * Math.sin(t * 26); for (const at of [1.33, 1.68]) if (t > at && t < at + 0.4) { const k = Math.exp(-(t - at) * 12) * 0.05; p[C.chest]! += k; p[C.head]! += k * 1.6; } if (t > 2.16) jar(0.05, 0)(p, t, (t - 2.16) * 1.2); } }, k: seen([
    { u: 0, two: 0, hip: [0.03, -0.07, 0], hipR: [0.02, -0.6, 0], spine: [0.05, -0.06, 0], chest: [0.05, -0.06, 0], head: [0.1, -0.1, 0.24], R: [-0.44, -0.62, 0.46], dR: [-0.3, -0.78, 0.6], L: [0.02, 0.28, 0.3], dL: [-0.2, 0.9, 0], fR: [-0.08, 0, 0.02], fL: [0.08, 0, 0] },
    { u: 0.28, two: 0, hip: [0.03, -0.07, 0], hipR: [0.02, -0.6, 0], head: [0.1, -0.1, 0.26], L: [0.02, 0.28, 0.3], dL: [-0.2, 0.9, 0] }, { u: 0.36, head: [-0.1, 0.7, 0], hipR: [0.02, -0.56, 0], L: [0.2, 0.1, 0.4] },
    { u: 0.45, two: 0, hip: [0, -0.1, 0], hipR: [0, 0, 0], spine: [0.02, 0, 0], chest: [0, 0, 0], head: [-0.06, 0, 0], L: [0.16, -0.36, 0.6], dL: [-0.6, 0.6, 0.4], R: [-0.4, -0.3, 0.6], dR: [0.3, 0.86, 0.4], fR: [-0.12, 0, -0.12], fL: [0.12, 0, 0.14] },
    { u: 0.51, two: 0, R: [-0.36, -0.44, 0.6], dR: [0.62, 0.05, 0.4], L: [0.18, -0.42, 0.62], dL: [-0.6, 0.6, 0.4] }, { u: 0.58, two: 0, R: [-0.4, -0.3, 0.6], dR: [0.3, 0.86, 0.4] }, { u: 0.645, two: 0, R: [-0.36, -0.44, 0.6], dR: [0.62, 0.05, 0.4], L: [0.18, -0.42, 0.62], dL: [-0.6, 0.6, 0.4], hip: [0, -0.1, 0] },
    { u: 0.75, two: 0, hip: [0, 0.03, -0.02], hipR: [-0.06, 0, 0], spine: [-0.08, 0, 0], chest: [-0.12, 0, 0], head: [0, 0, 0], R: [-0.3, 0.5, 0.6], dR: [0, 0.4, 0.9], L: [0.5, -0.4, 0.4] }, { u: 0.83, two: 0, hip: [0, -0.22, 0.04], hipR: [0.1, 0, 0], spine: [0.14, 0, 0], chest: [0.12, 0, 0], head: [-0.24, 0, 0], R: [-0.3, -0.34, 0.7], dR: [-0.05, -0.8, 0.6], L: [0.6, -0.5, 0.2] },
    { u: 0.96, two: 0, hip: [0, -0.06, 0], hipR: [0, 0, 0], spine: [0, 0, 0], chest: [-0.06, 0, 0], head: [-0.04, 0, 0], R: [-0.36, -0.36, 0.64], dR: [-0.1, -0.84, 0.54], L: [0.5, -0.66, 0.16], jaw: 0.8, fR: [-0.12, 0, -0.1], fL: [0.12, 0, 0.14] } ]) },
  // Phasenwechsel (3,2 s): greift mit beiden Händen über die Schultern, reißt der Glocke die Tücher ab, schlägt mit dem Klöppel rückwärts dagegen und brüllt
  phase: { o: { phased: false, dur: 3.2, fullBody: true, blend: 0.18, add: (p, t) => { if (t > 0.5 && t < 1.34) { p[C.chest]! += Math.sin(t * 44) * 0.02; p[C.R + 1]! += Math.sin(t * 40) * 0.02; p[C.L + 1]! += Math.sin(t * 40 + 1) * 0.02; } if (t > 2.12) { const k = Math.exp(-(t - 2.12) * 3) * 0.06; p[C.chest]! += Math.sin(t * 60) * k; p[C.head]! += Math.sin(t * 66) * k * 1.4; } } }, k: seen([
    { u: 0.16, two: 0, hip: [0, -0.14, 0], hipR: [0.06, 0, 0], spine: [0.12, 0, 0], chest: [0.08, 0, 0], head: [0.1, 0, 0], R: [-0.36, 0.7, 0.0], dR: [-0.5, 0.6, -0.6], L: [0.34, 0.74, -0.1], dL: [0, 0.6, -0.8], fR: [-0.14, 0, -0.12], fL: [0.14, 0, 0.14] },
    { u: 0.4, two: 0, hip: [0, -0.24, 0.02], hipR: [0.12, 0, 0], spine: [0.22, 0, 0], chest: [0.16, 0, 0], head: [0.24, 0, 0], R: [-0.32, 0.72, -0.08], dR: [-0.5, 0.6, -0.6], L: [0.3, 0.76, -0.16], dL: [0, 0.6, -0.8] },
    { u: 0.45, two: 0, hip: [0, -0.3, 0.1], hipR: [0.26, 0, 0], spine: [0.3, 0, 0], chest: [0.24, 0, 0], head: [-0.3, 0, 0], R: [-0.56, -0.1, 0.7], dR: [-0.5, 0.3, 0.8], L: [0.56, -0.1, 0.7], dL: [0.3, 0.2, 0.9], fR: [-0.16, 0, -0.24, 0.3], fL: [0.16, 0, 0.26] },
    { u: 0.57, two: 0, hip: [0, -0.06, -0.02], hipR: [-0.06, -0.3, 0], spine: [-0.06, -0.14, 0], chest: [-0.08, -0.2, 0], head: [-0.1, 0.4, 0], R: [-0.6, 0.1, 0.5], dR: [-0.3, 0.6, 0.7], L: [0.6, -0.3, 0.4] },
    { u: 0.655, two: 0, hip: [0, -0.1, 0.02], hipR: [0, 0.2, 0], spine: [0.02, 0.1, 0], chest: [0.02, 0.16, 0], head: [-0.06, -0.3, 0], R: [-0.4, 0.62, 0.14], dR: [0.42, 0.42, -0.8], L: [0.7, -0.2, 0.3] }, { u: 0.7, two: 0, R: [-0.5, 0.6, 0.24], dR: [0.1, 0.8, -0.5] },
    { u: 0.8, two: 0, hip: [0, 0, 0.08], hipR: [-0.1, 0, 0], spine: [-0.14, 0, 0], chest: [-0.2, 0, 0], head: [-0.3, 0, 0], R: [-0.7, 0.36, 0.3], dR: [-0.3, 0.92, 0.1], L: [0.76, 0.1, 0.2], dL: [0.4, 0.6, 0.6], jaw: 1, fR: [-0.16, 0, -0.14], fL: [0.16, 0, 0.22] }, { u: 0.92, two: 0, hip: [0, 0, 0.08], hipR: [-0.1, 0, 0], spine: [-0.14, 0, 0], chest: [-0.18, 0, 0], head: [-0.26, 0, 0], R: [-0.68, 0.3, 0.34], dR: [-0.3, 0.9, 0.2], L: [0.74, 0.04, 0.24], dL: [0.4, 0.6, 0.6], jaw: 0.8, fR: [-0.16, 0, -0.14], fL: [0.16, 0, 0.22] } ]) },
};
/** Ausschlag der Rückenglocke: nach dem Schlag beim Phasenwechsel und beim Anschlagen der großen Glocke */
export const bellBlow = (act: string, t: number): number => { const s = act === 'phase' ? t - 2.1 : act === 'to_toll' || act === 'to_slam' ? (t - 1.06) * 0.6 : -1; return s < 0 ? 0 : Math.exp(-s * 1.6) * Math.sin(s * 11); };
/** Flug des Klöppels beim Anschlagen: 0 = in der Hand, 1 = oben außer Sicht */
export const clapperFlight = (act: string, u: number): number => (act === 'to_toll' && u > 1.07 ? ramp(u, 1.07, 1.3) * (1 - ramp(u, 2.0, 2.45)) : 0);
/** Wachspfropfen links: 0 = im Ohr, dazwischen in der Hand, 1 = weg */
export const waxOut = (clip: string, u: number): number => (clip === 'death' ? (u < 0.49 ? 0 : u < 0.72 ? 0.5 : 1) : 0);

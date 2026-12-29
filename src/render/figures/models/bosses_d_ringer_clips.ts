/** Bewegungen Gesches. Nicht sie schwingt den Klöppel, er schwingt sie: weites Anlaufen, der dünne Leib hängt als Gegengewicht daran. Berührung bei u = 1,06. */
import { C, type Key } from '../anim/pose';
import type { ClipSet, MoveSet } from '../anim/clips';
import { heavyClips } from './bosses_b_clips';
import { bell, jar, pant, ramp, seen, tremble } from './wardens_b_kit';
import { forge, harder } from './force_kit';
import { knelt } from './bosses_d_kit';

/** Mitte der Birne im Waffenrahmen */ export const CLAPPER = 1.16;
const TWO = { two: 1 } as const;
// Rundschlag: Klöppel schleift rechts hinten an, sie wirft sich herum und wird mitgerissen
const SWING: Key[] = [
  { u: 0.42, ...TWO, hip: [0.05, -0.16, 0.02], hipR: [0.1, -0.44, 0.06], spine: [0.24, -0.28, 0.02], chest: [0.16, -0.34, -0.04], head: [-0.26, 0.7, 0], R: [-0.5, -0.5, 0.14], dR: [-0.62, -0.5, -0.5], fR: [-0.08, 0, -0.22, 0, -0.3], fL: [0.08, 0, 0.2] },
  { u: 0.86, hip: [0.12, -0.26, 0.1], hipR: [0.14, -0.9, 0.12], spine: [0.16, -0.46, 0.04], chest: [0.08, -0.56, -0.08], head: [-0.2, 1.15, 0], R: [-0.54, -0.36, -0.16], dR: [-0.5, -0.1, -0.88], fR: [-0.1, 0, -0.28, 0, -0.5], fL: [0.12, 0.05, 0.2, -0.2] },
  { u: 0.97, R: [-0.56, -0.34, 0.38], dR: [-0.98, -0.06, 0.15], hipR: [0.12, -0.2, 0.04], spine: [0.14, -0.26, 0], chest: [0.12, -0.4, 0] },
  { u: 1.06, ...TWO, hip: [-0.04, -0.24, 0.06], hipR: [0.06, 0.22, 0], spine: [0.02, 0.08, 0], chest: [0.0, 0.04, 0], head: [-0.1, -0.12, 0], R: [-0.14, -0.3, 0.86], dR: [0.12, -0.14, 0.98], fR: [-0.1, 0, -0.26, 0.4, -0.2], fL: [0.12, 0, 0.36, -0.1] },
  { u: 1.36, hip: [-0.1, -0.22, -0.04], hipR: [0.0, 0.4, -0.08], spine: [0.02, 0.24, -0.03], chest: [0.0, 0.28, -0.1], head: [-0.05, -0.55, 0], R: [0.26, -0.28, 0.76], dR: [0.84, -0.06, 0.52], fR: [-0.08, 0.02, -0.2, 0.9, 0.1], fL: [0.14, 0, 0.36, 0, 0.4] },
  { u: 1.75, hip: [0.14, -0.24, 0.1], hipR: [0.12, 0.66, -0.12], spine: [0.2, 0.32, -0.08], chest: [0.16, 0.4, -0.16], head: [-0.1, -0.8, 0.1], R: [0.44, -0.44, 0.5], dR: [0.94, -0.34, 0.0], fR: [0.02, 0, 0.14, 0, 0.3], fL: [0.14, 0, 0.36, 0, 0.4] },
  { u: 2.45, ...TWO, hip: [0.02, -0.14, 0.02], hipR: [0.1, 0.08, 0], spine: [0.26, 0.06, 0], chest: [0.2, 0.06, 0], head: [-0.34, -0.1, 0], R: [-0.1, -0.62, 0.52], dR: [0.3, -0.6, 0.7], fR: [-0.05, 0, -0.14, 0.2], fL: [0.05, 0, 0.18] },
];
// Klöppel fallen lassen: stemmt ihn zitternd über den Kopf und lässt nur noch los
const DROP: Key[] = [
  { u: 0.36, ...TWO, hip: [0, -0.28, 0.02], hipR: [0.2, 0, 0], spine: [0.34, 0, 0], chest: [0.26, 0, 0], head: [-0.4, 0, 0], R: [-0.08, -0.5, 0.62], dR: [0, -0.4, 0.92], fR: [-0.1, 0, -0.12], fL: [0.1, 0, 0.16] },
  { u: 0.66, hip: [0, -0.12, -0.08], hipR: [-0.04, 0, 0], spine: [0.02, 0, 0], chest: [-0.06, 0, 0], head: [-0.05, 0, 0], R: [-0.06, 0.4, 0.5], dR: [0, 0.95, 0.3] },
  { u: 0.9, hip: [0, 0.06, -0.12], hipR: [-0.14, 0, 0], spine: [-0.2, 0, 0], chest: [-0.26, 0, 0], head: [0.24, 0, 0], R: [-0.04, 0.84, 0.16], dR: [0, 0.66, -0.75], fR: [-0.1, 0, -0.16, 0.5], fL: [0.1, 0, 0.1, 0.5] },
  { u: 1.06, ...TWO, hip: [0, -0.26, 0.1], hipR: [0.3, 0, 0], spine: [0.32, 0, 0], chest: [0.26, 0, 0], head: [-0.4, 0, 0], R: [-0.06, -0.36, 0.78], dR: [0, -0.62, 0.78], fR: [-0.12, 0, -0.28, 0.5], fL: [0.12, 0, 0.3] },
  { u: 1.24, hip: [0, -0.36, 0.08], hipR: [0.36, 0, 0], spine: [0.4, 0, 0], chest: [0.34, 0, 0], head: [-0.5, 0, 0], R: [-0.06, -0.42, 0.72], dR: [0, -0.62, 0.78] },
  { u: 1.85, ...TWO, hip: [0, -0.32, 0.06], hipR: [0.32, 0, 0], spine: [0.38, 0, 0], chest: [0.32, 0, 0], head: [-0.36, 0, 0.06], R: [-0.06, -0.42, 0.7], dR: [0, -0.62, 0.78], fR: [-0.12, 0, -0.28, 0.5], fL: [0.12, 0, 0.3] },
  { u: 2.5, ...TWO, hip: [0.02, -0.16, 0], hipR: [0.12, 0, 0], spine: [0.28, 0, 0], chest: [0.22, 0, 0], head: [-0.36, 0, 0], R: [-0.24, -0.6, 0.5], dR: [-0.1, -0.7, 0.7] },
];
// Dreimal läuten: Die kleine Glocke steigt hoch über den Kopf, das Gesicht folgt ihr
const PEAL: Key[] = [
  { u: 0.4, two: 0, hip: [0, -0.18, 0], hipR: [0.12, 0.2, 0], spine: [0.28, 0.1, 0], chest: [0.24, 0.1, 0], head: [0.1, 0.1, 0], R: [-0.4, -0.66, 0.4], dR: [-0.3, -0.72, 0.6], L: [0.24, -0.62, 0.4], dL: [0, 0.9, 0.3], fR: [-0.08, 0, -0.1], fL: [0.08, 0, 0.12] },
  { u: 0.86, hip: [-0.07, 0.03, -0.05], hipR: [-0.08, -0.2, 0.07], spine: [-0.1, -0.1, 0.06], chest: [-0.2, -0.14, 0.12], head: [-0.36, 0.0, -0.1], R: [-0.44, -0.72, 0.3], dR: [-0.3, -0.76, 0.5], L: [0.6, 0.76, -0.16], dL: [0, 0.98, 0.1], fR: [-0.09, 0, -0.12, 0.3], fL: [0.09, 0, 0.12, 0.2] },
  { u: 1.06, two: 0, hip: [0.08, -0.22, 0.1], hipR: [0.12, 0.2, -0.08], spine: [0.1, 0.1, -0.05], chest: [0.04, 0.12, -0.1], head: [-0.44, -0.2, 0.1], R: [-0.5, -0.66, 0.24], dR: [-0.3, -0.76, 0.5], L: [0.38, 0.84, 0.4], dL: [0, 0.98, 0.1], fR: [-0.11, 0, -0.16], fL: [0.11, 0, 0.2] },
  { u: 1.36, hip: [-0.07, 0.0, -0.03], hipR: [-0.06, -0.16, 0.08], spine: [-0.1, -0.06, 0.05], chest: [-0.2, -0.08, 0.11], head: [-0.34, 0.06, -0.1], L: [0.46, 0.86, 0.08] }, { u: 1.6, hip: [0.07, -0.22, 0.08], hipR: [0.12, 0.18, -0.07], spine: [0.12, 0.08, -0.04], chest: [0.06, 0.1, -0.09], head: [-0.48, -0.16, 0.1], L: [0.5, 0.3, 0.72] }, { u: 1.84, hip: [-0.05, -0.02, -0.02], hipR: [-0.04, -0.12, 0.06], spine: [-0.07, -0.05, 0.04], chest: [-0.15, -0.06, 0.09], head: [-0.34, 0.04, -0.08], L: [0.48, 0.82, 0.12] },
  { u: 2.1, two: 0, hip: [0.05, -0.19, 0.06], hipR: [0.1, 0.14, -0.05], spine: [0.12, 0.05, -0.02], chest: [0.06, 0.06, -0.06], head: [-0.42, -0.1, 0.05], R: [-0.44, -0.68, 0.36], dR: [-0.3, -0.76, 0.5], L: [0.48, 0.3, 0.7], dL: [0, 0.98, 0.1], fR: [-0.1, 0, -0.14], fL: [0.1, 0, 0.16] }, { u: 2.6, L: [0.26, -0.3, 0.5], hip: [0.02, -0.12, 0], spine: [0.24, 0, 0], chest: [0.2, 0, 0] },
];
// Helle Töne: schlägt die Glocke quer nach vorn aus wie einen Fächer
const NOTES: Key[] = [
  { u: 0.4, two: 0, hip: [0, -0.14, -0.02], hipR: [0.08, 0.34, 0], spine: [0.2, 0.18, 0], chest: [0.12, 0.22, 0], head: [-0.2, -0.4, 0], R: [-0.44, -0.66, 0.34], dR: [-0.3, -0.72, 0.6], L: [0.6, -0.2, 0.3], dL: [0, 0.9, 0.3], fR: [-0.06, 0, 0.1], fL: [0.06, 0, -0.14] },
  { u: 0.86, hip: [0.04, -0.18, -0.1], hipR: [0.02, 0.6, 0], spine: [0.1, 0.32, 0], chest: [0.02, 0.4, -0.06], head: [-0.1, -0.95, 0], R: [-0.5, -0.66, 0.36], dR: [-0.3, -0.72, 0.6], L: [0.72, 0.26, 0.0], dL: [0.1, 0.96, -0.2], fR: [-0.08, 0.04, 0.2, -0.2], fL: [0.08, 0, -0.24, 0, 0.4] },
  { u: 1.06, two: 0, hip: [0, -0.2, 0.12], hipR: [0.16, -0.16, 0], spine: [0.22, -0.06, 0], chest: [0.16, -0.08, 0], head: [-0.4, 0.2, 0], R: [-0.6, -0.6, 0.1], dR: [-0.4, -0.7, 0.5], L: [0.24, -0.06, 0.92], dL: [0, 0.8, 0.6], fR: [-0.1, 0, 0.32], fL: [0.1, 0, -0.28, 0.5] },
  { u: 1.36, hip: [0, -0.2, 0.16], hipR: [0.18, -0.4, 0], spine: [0.24, -0.18, 0], chest: [0.18, -0.24, 0.05], head: [-0.42, 0.6, 0], L: [-0.14, -0.1, 0.9], dL: [-0.3, 0.7, 0.6] },
  { u: 1.9, two: 0, hip: [0, -0.18, 0.12], hipR: [0.16, -0.32, 0], spine: [0.24, -0.14, 0], chest: [0.18, -0.18, 0], head: [-0.4, 0.45, 0], R: [-0.56, -0.62, 0.16], dR: [-0.36, -0.7, 0.5], L: [-0.06, -0.24, 0.84], fR: [-0.1, 0, 0.3], fL: [0.1, 0, -0.26, 0.4] },
];
// Der große Schlag: lässt den Klöppel anpendeln, vor, weit zurück, noch weiter, und schlägt dann die Glocke, die hier nicht mehr hängt
const TOLL: Key[] = [
  { u: 0.14, ...TWO, hip: [0, -0.2, 0.02], hipR: [0.16, 0.1, 0], spine: [0.3, 0.06, 0], chest: [0.22, 0.1, 0], head: [-0.4, -0.1, 0], R: [-0.08, -0.62, 0.56], dR: [0.1, -0.7, 0.7], fR: [-0.12, 0, -0.14], fL: [0.12, 0, 0.16] },
  { u: 0.3, hip: [0.02, -0.14, -0.06], hipR: [0.0, 0.3, 0], spine: [0.06, 0.16, 0], chest: [0.02, 0.2, 0], head: [-0.2, -0.45, 0], R: [0.14, -0.3, 0.74], dR: [0.6, 0.0, 0.8] },
  { u: 0.5, hip: [0.06, -0.24, 0.04], hipR: [0.14, -0.5, 0.04], spine: [0.2, -0.3, 0], chest: [0.14, -0.36, 0], head: [-0.2, 0.85, 0], R: [-0.5, -0.44, 0.0], dR: [-0.5, -0.36, -0.78] },
  { u: 0.66, hip: [0, -0.18, -0.04], hipR: [0.06, 0.24, 0], spine: [0.12, 0.12, 0], chest: [0.06, 0.16, 0], head: [-0.24, -0.3, 0], R: [0.1, -0.44, 0.7], dR: [0.5, -0.3, 0.8] },
  { u: 0.9, hip: [0.1, -0.2, 0.06], hipR: [-0.06, -0.86, 0.08], spine: [-0.08, -0.48, 0.03], chest: [-0.16, -0.6, -0.06], head: [0.02, 1.35, 0.05], R: [-0.58, 0.06, -0.3], dR: [-0.5, 0.36, -0.8], fR: [-0.14, 0, -0.34, 0, -0.6], fL: [0.16, 0.16, 0.26, -0.3] },
  { u: 0.98, R: [-0.56, 0.0, 0.32], dR: [-0.96, 0.1, 0.24], hipR: [0.06, -0.2, 0.04], spine: [0, -0.26, 0], chest: [0, -0.4, 0] },
  { u: 1.06, ...TWO, hip: [-0.02, -0.12, 0.2], hipR: [0.0, 0.3, 0], spine: [-0.08, 0.14, 0], chest: [-0.16, 0.16, 0], head: [-0.2, -0.3, 0], R: [-0.04, 0.0, 0.94], dR: [-0.12, 0.12, 0.98], jaw: 1, fR: [-0.14, 0, -0.4, 0.8, -0.2], fL: [0.16, 0, 0.44] },
  { u: 1.3, hip: [-0.02, -0.14, -0.06], hipR: [-0.06, 0.12, 0], spine: [-0.12, 0.04, 0], chest: [-0.24, 0.04, 0], head: [-0.24, -0.08, 0], R: [-0.12, 0.02, 0.8], dR: [-0.2, 0.4, 0.9] },
  { u: 2.05, ...TWO, hip: [0, -0.2, -0.02], hipR: [0.02, 0.06, 0], spine: [0.06, 0.02, 0], chest: [-0.02, 0.02, 0], head: [-0.2, 0, 0], R: [-0.12, -0.3, 0.72], dR: [-0.1, -0.1, 0.98], jaw: 0.4, fR: [-0.14, 0, -0.34, 0.4], fL: [0.16, 0, 0.38] },
  { u: 2.6, ...TWO, hip: [0, -0.2, 0], hipR: [0.12, 0, 0], spine: [0.28, 0, 0], chest: [0.22, 0, 0], head: [-0.3, 0, 0], R: [-0.16, -0.62, 0.54], dR: [-0.05, -0.66, 0.74] },
];
const KNEEL: Omit<Key, 'u'> = { hip: [0, -0.56, 0], hipR: [0.18, 0.06, 0.02], spine: [0.36, 0, 0.03], chest: [0.3, 0, 0.04], head: [0.24, 0, 0.06], R: [-0.4, -0.3, 0.6], dR: [-0.2, -0.45, 0.86], two: 0, L: [0.12, -0.6, 0.56], dL: [0, -0.5, 0.8], fR: [-0.1, 0.02, -0.46, 1.35], fL: [0.12, 0, 0.26] };

export const RINGER_STANCE = { hip: [0.03, -0.09, 0], hipR: [0.1, -0.12, 0.05], spine: [0.26, 0.04, 0.02], chest: [0.22, 0.06, -0.06], head: [-0.56, 0.06, 0.04], R: [-0.36, -0.68, 0.42], dR: [-0.24, -0.72, 0.66], L: [0.26, -0.44, 0.46], dL: [-0.4, 0.3, 0.8], two: 0, fR: [-0.03, 0, -0.12], fL: [0.03, 0, 0.14] } satisfies Omit<Key, 'u'>;
const { blow, revise } = forge('maul', RINGER_STANCE), ringing = (p: Float32Array, t: number, u: number) => { if (u > 1.06 && u < 2.1) { const k = Math.exp(-(u - 1.06) * 2.2) * Math.min(1, (u - 1.06) * 30); p[C.chest]! += Math.sin(t * 63) * 0.03 * k; p[C.head]! += Math.sin(t * 71) * 0.045 * k; p[C.R + 1]! += Math.sin(t * 67) * 0.03 * k; } };
const swing = blow(SWING, { main: 'both', swing: 0.23, follow: 0.28, heft: 0.9 }), drop = blow(DROP, { main: 'both', swing: 0.2, follow: 0.12, heft: 1, lead: 0.8, add: jar(0.08) }), peal = blow(PEAL, { main: 'L', swing: 0.2, follow: 0.2, heft: 0.2, settle: 0 }), notes = blow(NOTES, { main: 'L', swing: 0.17, follow: 0.2, heft: 0.4 }), toll = blow(TOLL, { main: 'both', gaze: 0.5, swing: 0.24, follow: 0.14, heft: 0.7, add: ringing });
export const RINGER_CLIPS: ClipSet = {
  ...heavyClips({ roarR: [-0.5, -0.5, 0.4], roarD: [-0.3, -0.7, 0.6], roarL: [0.4, 0.6, 0.4] }), sweep: swing, attack1: swing, attack2: swing, slam: drop, heavy: drop, attack3: drop, castUp: peal, summon: peal, roar: peal, shout: peal, cast: notes, throw: notes,
  channel: toll,
  ...knelt(KNEEL, { fling: [-0.6, -0.3, 0.3], dFling: [-0.5, -0.4, 0.7], L: [0.1, -0.56, 0.5] }),
};
const scenes: MoveSet = {
  // Auftritt (2,6 s): zählt die Schläge mit dem Finger mit, hebt lauschend den Kopf, läutet einmal und packt den Klöppel
  intro: { o: { phased: false, dur: 2.6, fullBody: true, blend: 0.01, add: (p, t) => { const k = 1 - ramp(t, 0.7, 0.9); p[C.head]! += 0.07 * Math.sin(t * 8) * k; p[C.L + 1]! += 0.05 * Math.sin(t * 8) * k; } }, k: seen([
    { u: 0, two: 0, hip: [0.04, -0.16, 0], hipR: [0.12, -0.2, 0.05], spine: [0.34, 0.02, 0], chest: [0.28, 0.02, 0], head: [0.24, 0.1, 0.06], R: [-0.36, -0.66, 0.42], dR: [-0.2, -0.76, 0.6], L: [0.14, -0.14, 0.54], dL: [0, 0.9, 0.4] }, { u: 0.28, head: [0.22, 0.1, 0.06], L: [0.14, -0.14, 0.54], spine: [0.34, 0.02, 0], chest: [0.28, 0.02, 0] },
    { u: 0.42, hip: [0.02, -0.08, 0], spine: [0.16, 0, 0.03], chest: [0.08, 0.02, 0.04], head: [-0.4, 0.3, 0.24], L: [0.22, 0.32, 0.3], dL: [-0.3, 0.9, 0] }, { u: 0.58, head: [-0.4, 0.26, 0.26], L: [0.22, 0.32, 0.3] },
    { u: 0.72, two: 0, hip: [0, -0.24, 0], hipR: [0.14, -0.3, 0.03], spine: [0.28, -0.1, 0], chest: [0.2, -0.12, 0], head: [-0.4, 0.3, 0], R: [-0.4, -0.56, 0.44], dR: [-0.3, -0.7, 0.64], L: [0.08, -0.4, 0.62] }, { u: 0.82, two: 1, hip: [0, -0.2, -0.04], R: [-0.3, -0.46, 0.5], dR: [-0.4, -0.4, 0.8], spine: [0.2, -0.1, 0], chest: [0.12, -0.12, 0] }, { u: 0.95, two: 1, hip: [0.02, -0.14, 0], hipR: [0.1, -0.2, 0.04], spine: [0.24, 0, 0], chest: [0.18, 0, 0], head: [-0.4, 0.1, 0], R: [-0.3, -0.58, 0.46], dR: [-0.3, -0.62, 0.7], jaw: 0.5 } ]) },
  // Phasenwechsel (3,2 s): Der Klang fährt in sie, sie presst die Hand ans Ohr, dann bricht das Salz auf und sie steht hoch aufgerichtet
  phase: { o: { phased: false, dur: 3.2, fullBody: true, blend: 0.18, add: (p, t) => { tremble(p, t, 1.6 * bell(t, 0.3, 1.1, 1.3, 1.6)); if (t > 2.3) pant(p, t, 0.6 * Math.min(1, t - 2.3)); } }, k: seen([
    { u: 0.14, two: 0, hip: [0, -0.3, 0], hipR: [0.2, 0, 0], spine: [0.42, 0, 0.04], chest: [0.36, 0, 0.04], head: [0.4, -0.1, 0.2], R: [-0.36, -0.5, 0.5], dR: [-0.1, -0.7, 0.7], L: [0.18, 0.3, 0.24], dL: [-0.4, 0.8, 0], fR: [-0.12, 0, -0.14], fL: [0.12, 0, 0.16] }, { u: 0.4, hip: [0, -0.46, 0], hipR: [0.26, 0, 0], spine: [0.5, 0, 0.03], chest: [0.44, 0, 0.03], head: [0.5, -0.1, 0.12], L: [0.16, 0.32, 0.26], R: [-0.36, -0.4, 0.52] },
    { u: 0.49, two: 0, hip: [0, 0.06, 0], hipR: [-0.1, 0, 0], spine: [-0.2, 0, 0], chest: [-0.3, 0, 0], head: [-0.5, 0, 0], R: [-0.66, -0.4, 0.3], dR: [-0.5, -0.6, 0.6], L: [0.84, 0.3, 0.1], dL: [0.5, 0.8, 0.2], jaw: 1, fR: [-0.14, 0, -0.12, 0.2], fL: [0.14, 0, 0.14, 0.2] }, { u: 0.68, hip: [0, 0.03, 0], spine: [-0.14, 0, 0], chest: [-0.24, 0, 0], head: [-0.44, 0, 0], L: [0.8, 0.2, 0.16], R: [-0.64, -0.46, 0.32], jaw: 0.6 },
    { u: 0.88, two: 0, hip: [0.02, -0.12, 0], hipR: [0.06, -0.1, 0.03], spine: [0.18, 0, 0], chest: [0.12, 0, 0], head: [-0.36, 0.05, 0], R: [-0.4, -0.66, 0.42], dR: [-0.3, -0.7, 0.64], L: [0.4, -0.3, 0.5] } ]) },
};
/** Vom Salz aufgebrochen: Der Klöppel wirft sie noch weiter herum, und sie lässt ihn */
export const RINGER_MOVES: MoveSet = {
  intro: revise(scenes.intro!), phase: revise(scenes.phase!), 'fr_swing@2': blow(harder(SWING, 0.06, 0.14, 0.9), { main: 'both', swing: 0.2, follow: 0.32, heft: 1 }), 'fr_drop@2': blow(harder(DROP, 0.04, 0.08, 1), { main: 'both', swing: 0.18, follow: 0.12, heft: 1, lead: 0.8, add: jar(0.12) }), 'fr_rings@2': blow(harder(PEAL, 0.05, 0.12, 0.8), { main: 'L', swing: 0.18, follow: 0.18, heft: 0.3, settle: 0 }), 'fr_echo@2': blow(harder(PEAL, 0.03, -0.12, 1), { main: 'L', swing: 0.18, follow: 0.18, heft: 0.3, settle: 0 }), 'fr_notes@2': blow(harder(NOTES, 0.06, 0.12, 0.9), { main: 'L', swing: 0.15, follow: 0.24, heft: 0.6 }),
};
/** Handglocke in der Linken: 0 am Gürtel, 1 in der Hand */
export const handBell = (clip: string, act: string, u: number) => (act === 'phase' ? 0 : act === 'intro' ? bell(u, 0.3, 0.4, 0.64, 0.74) : ['castUp', 'summon', 'roar', 'shout', 'cast', 'throw'].includes(clip) ? bell(u, 0.24, 0.4, 2.3, 2.6) : 0);
/** Ausschlag der Handglocke (rad): dreimal beim Läuten, einmal beim Fächer */
export const pealed = (clip: string, act: string, u: number, t: number) => (act === 'intro' ? 0.7 * bell(u, 0.42, 0.46, 0.54, 0.62) * Math.sin(t * 15) : clip === 'cast' || clip === 'throw' ? 0.9 * bell(u, 0.96, 1.06, 1.2, 1.7) * Math.cos(t * 19) : clip ? 0.85 * bell(u, 0.8, 1.0, 1.9, 2.3) * Math.sin(t * 15) : 0);

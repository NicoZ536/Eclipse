/** Bewegungen Sönkes: lauter Handgriffe eines Fischers. Er hakt ein, schleudert das Blei, wirft, schleppt und holt ein. Berührung bei u = 1,06. */
import type { Key } from '../anim/pose';
import { C } from '../anim/pose';
import type { ClipSet, MoveSet } from '../anim/clips';
import { heavyClips } from './bosses_b_clips';
import { bell, jar, pant, ramp, seen, tremble } from './wardens_b_kit';
import { forge, harder } from './force_kit';
import { knelt } from './bosses_d_kit';

const TWO = { two: 1 } as const;
// Bootshaken: weit zurück, dann mit dem ganzen Gewicht nach vorn, einhaken und zu sich reißen
const GAFF: Key[] = [
  { u: 0.4, ...TWO, hip: [0, -0.15, -0.08], hipR: [0.08, -0.5, 0], spine: [0.14, -0.22, 0], chest: [0.1, -0.26, 0], head: [-0.2, 0.7, 0], R: [-0.5, -0.4, 0.02], dR: [0.2, 0.05, 0.98], fR: [-0.08, 0, -0.26], fL: [0.08, 0, 0.18] },
  { u: 0.86, hip: [-0.03, -0.26, -0.24], hipR: [0.1, -0.72, 0], spine: [0.12, -0.32, 0], chest: [0.06, -0.38, 0], head: [-0.2, 1.1, 0], R: [-0.48, -0.26, -0.34], dR: [0.12, 0.06, 0.99], fR: [-0.1, 0, -0.42, 0.1, -0.4], fL: [0.1, 0.06, 0.06, -0.25] },
  { u: 1.06, ...TWO, hip: [0, -0.32, 0.26], hipR: [0.36, 0.2, 0], spine: [0.24, 0.1, 0], chest: [0.12, 0.12, 0], head: [-0.6, -0.2, 0], R: [-0.24, -0.24, 0.9], dR: [-0.42, -0.12, 0.9], fR: [-0.1, 0, -0.54, 0.8], fL: [0.12, 0, 0.48] },
  { u: 1.36, hip: [0, -0.32, 0.32], hipR: [0.38, 0.26, 0], spine: [0.24, 0.12, 0], chest: [0.12, 0.16, 0], head: [-0.62, -0.3, 0], R: [-0.28, -0.2, 0.92], dR: [-0.5, -0.1, 0.86], fR: [-0.1, 0, -0.58, 1], fL: [0.12, 0, 0.48] },
  { u: 1.8, hip: [-0.03, -0.34, -0.28], hipR: [-0.24, -0.46, 0.04], spine: [-0.08, -0.18, 0], chest: [-0.12, -0.24, 0.04], head: [0.06, 0.6, 0], R: [-0.46, -0.36, 0.1], dR: [0.1, 0.04, 1], jaw: 0.6, fR: [-0.11, 0, -0.46, 0.1, -0.2], fL: [0.13, 0, 0.36, -0.35] },
  { u: 2.45, ...TWO, hip: [0, -0.15, 0], hipR: [0.08, -0.16, 0], spine: [0.15, 0, 0], chest: [0.1, 0, 0], head: [-0.2, 0.05, 0], R: [-0.4, -0.42, 0.42], dR: [0.1, 0.5, 0.86], fR: [-0.08, 0, -0.24], fL: [0.08, 0, 0.22] },
];
// Bleigewichte: Haken in den Boden gestemmt, die Linke schwingt das beschwerte Netzende von links hinten durch den ganzen Halbkreis
const LEADS: Key[] = [
  { u: 0.35, two: 0, hip: [0.04, -0.14, -0.02], hipR: [0.06, 0.42, -0.02], spine: [0.12, 0.24, 0], chest: [0.08, 0.3, 0], head: [-0.1, -0.6, 0], R: [-0.6, -0.12, 0.36], dR: [-0.12, 0.98, 0.1], L: [0.72, -0.36, 0.05], dL: [0.7, -0.4, -0.5], fR: [-0.1, 0, 0.12], fL: [0.1, 0, -0.18, 0, 0.3] },
  { u: 0.86, hip: [0.1, -0.24, -0.1], hipR: [0.08, 0.78, -0.05], spine: [0.1, 0.46, 0], chest: [0.06, 0.56, -0.1], head: [-0.1, -1.15, 0], R: [-0.62, -0.1, 0.5], dR: [-0.1, 0.98, 0.1], L: [0.66, 0.0, -0.36], dL: [0.6, 0.1, -0.85], fR: [-0.12, 0.02, 0.18, -0.15], fL: [0.12, 0, -0.3, 0, 0.5] },
  { u: 0.97, L: [0.74, -0.24, 0.34], dL: [0.98, -0.05, 0.1], hipR: [0.12, 0.24, -0.02], spine: [0.12, 0.28, 0], chest: [0.12, 0.4, -0.04] },
  { u: 1.06, two: 0, hip: [-0.02, -0.28, 0.12], hipR: [0.18, -0.16, 0], spine: [0.18, -0.06, 0], chest: [0.16, 0, 0], head: [-0.34, 0.12, 0], R: [-0.7, -0.16, 0.24], dR: [-0.2, 0.96, 0.05], L: [0.2, -0.4, 0.86], dL: [0.02, -0.2, 0.98], fR: [-0.14, 0, 0.36], fL: [0.12, 0, -0.32, 0.45, 0.2] },
  { u: 1.36, hip: [-0.1, -0.26, 0.12], hipR: [0.14, -0.46, 0.05], spine: [0.12, -0.3, 0], chest: [0.08, -0.38, 0.1], head: [-0.18, 0.75, 0], R: [-0.74, -0.14, 0.0], dR: [-0.3, 0.94, 0], L: [-0.34, -0.3, 0.7], dL: [-0.94, -0.05, 0.2], fR: [-0.16, 0, 0.36, 0, -0.3], fL: [0.1, 0, -0.28, 0.8] },
  { u: 1.8, hip: [-0.12, -0.26, 0.13], hipR: [0.16, -0.62, 0.05], spine: [0.16, -0.34, 0.02], chest: [0.12, -0.42, 0.12], head: [-0.06, 0.85, 0], R: [-0.62, -0.18, 0.24], dR: [-0.2, 0.96, 0.05], L: [-0.42, -0.3, 0.56], dL: [-0.9, 0.0, -0.35], fR: [-0.16, 0, 0.36, 0, -0.3], fL: [0.12, 0, 0.0, 0, -0.1] },
  { u: 2.45, two: 0, hip: [0, -0.14, 0.02], hipR: [0.08, -0.14, 0], spine: [0.14, -0.06, 0], chest: [0.1, -0.06, 0], head: [-0.14, 0.16, 0], R: [-0.54, -0.26, 0.44], dR: [-0.14, 0.97, 0.12], L: [0.12, -0.52, 0.56], dL: [-0.4, -0.5, 0.7], fR: [-0.08, 0, 0.1], fL: [0.08, 0, -0.06] },
];
// Netz auswerfen: Ballen aufnehmen, hinter die Schulter, im weiten Bogen hinaus, die Hand bleibt offen stehen
const CAST: Key[] = [
  { u: 0.34, two: 0, hip: [0.02, -0.18, -0.02], hipR: [0.1, 0.4, 0], spine: [0.2, 0.2, 0], chest: [0.12, 0.26, 0], head: [-0.05, -0.5, 0], R: [-0.6, -0.1, 0.36], dR: [-0.1, 0.98, 0.1], L: [0.6, -0.62, -0.05], dL: [0, 0.1, 1], fR: [-0.1, 0, 0.14], fL: [0.1, 0, -0.18, 0, 0.4] },
  { u: 0.86, hip: [0.06, -0.18, -0.14], hipR: [-0.02, 0.76, 0], spine: [-0.04, 0.36, 0], chest: [-0.1, 0.46, -0.12], head: [0, -1.1, 0], R: [-0.66, -0.1, 0.5], dR: [-0.1, 0.98, 0.1], L: [0.68, 0.5, -0.4], fR: [-0.1, 0.05, 0.22, -0.22], fL: [0.1, 0, -0.3, 0, 0.6] },
  { u: 1.06, two: 0, hip: [0, -0.24, 0.16], hipR: [0.22, -0.2, 0], spine: [0.18, -0.1, 0], chest: [0.14, -0.12, 0.04], head: [-0.42, 0.25, 0], R: [-0.7, -0.16, 0.1], dR: [-0.2, 0.96, 0.05], L: [0.22, 0.3, 0.92], fR: [-0.12, 0, 0.4], fL: [0.12, 0, -0.34, 0.6] },
  { u: 1.36, hip: [0, -0.27, 0.24], hipR: [0.3, -0.46, 0], spine: [0.24, -0.2, 0], chest: [0.2, -0.26, 0.04], head: [-0.5, 0.6, 0], L: [-0.08, -0.08, 0.96], R: [-0.74, -0.16, -0.06], dR: [-0.3, 0.94, 0], fR: [-0.12, 0, 0.42], fL: [0.12, 0.02, -0.4, 0.9] },
  { u: 1.85, hip: [0, -0.2, 0.16], hipR: [0.2, -0.34, 0], spine: [0.18, -0.14, 0], chest: [0.14, -0.16, 0], head: [-0.36, 0.45, 0], L: [0.02, -0.26, 0.86], R: [-0.66, -0.2, 0.1], dR: [-0.2, 0.96, 0.1], fR: [-0.12, 0, 0.4], fL: [0.12, 0, -0.36, 0.6] },
  { u: 2.5, two: 0, hip: [0, -0.12, 0.02], hipR: [0.06, -0.16, 0], L: [0.32, -0.55, 0.5], R: [-0.52, -0.28, 0.46], dR: [-0.12, 0.96, 0.14] },
];
// Schleppnetz: Haken unter dem Arm, die Linke zieht das Netz über der Schulter hinter sich her, tief nach vorn gelehnt
const HAUL: Key[] = [
  { u: 0.45, two: 0, hip: [0, -0.24, -0.1], hipR: [0.16, 0.2, 0], spine: [0.2, 0.1, 0], chest: [0.12, 0.12, 0], head: [-0.36, -0.3, 0], R: [-0.44, -0.46, 0.16], dR: [0.12, 0.02, 0.99], L: [0.3, 0.12, 0.2], dL: [0, 0.4, -0.9], fR: [-0.1, 0, -0.32, 0.3], fL: [0.1, 0, 0.16] },
  { u: 0.66, hip: [0, -0.28, -0.14], fR: [-0.1, 0.1, -0.18, 0.2] }, { u: 0.86, hip: [0, -0.36, -0.2], hipR: [0.26, 0.24, 0], spine: [0.26, 0.1, 0], chest: [0.14, 0.12, 0], head: [-0.54, -0.36, 0], R: [-0.46, -0.44, -0.02], dR: [0.12, 0.02, 0.99], L: [0.26, 0.16, 0.24], fR: [-0.1, 0, -0.46, 0.8], fL: [0.1, 0, 0.12] },
  { u: 1.08, two: 0, hip: [0, -0.22, 0.14], hipR: [0.46, 0, 0], spine: [0.28, 0, 0], chest: [0.12, 0, 0], head: [-0.76, 0, 0], R: [-0.3, -0.42, 0.5], dR: [0.06, -0.1, 0.99], L: [0.22, 0.12, 0.3], dL: [0, 0.4, -0.9] },
  { u: 1.95, two: 0, hip: [0, -0.22, 0.14], hipR: [0.46, 0, 0], spine: [0.28, 0, 0], chest: [0.12, 0, 0], head: [-0.76, 0, 0], R: [-0.3, -0.42, 0.5], dR: [0.06, -0.1, 0.99], L: [0.22, 0.12, 0.3], dL: [0, 0.4, -0.9] },
  { u: 2.15, two: 0, hip: [0, -0.28, -0.14], hipR: [-0.06, 0.2, 0], spine: [0.04, 0, 0], chest: [0.02, 0, 0], head: [-0.12, -0.2, 0], R: [-0.5, -0.3, 0.4], dR: [0.1, 0.5, 0.86], L: [0.5, -0.3, 0.4], fR: [-0.1, 0, -0.16], fL: [0.1, 0, 0.38, -0.25] },
  { u: 2.6, two: 0, hip: [0, -0.14, -0.02], spine: [0.15, 0, 0], chest: [0.11, 0, 0], head: [-0.2, 0.1, 0], R: [-0.5, -0.3, 0.46], dR: [-0.05, 0.92, 0.3] },
];
// Alle Netze einholen: greift hoch in die Luft, als hinge dort das Tau, und reißt es mit beiden Fäusten herunter
const DRAW: Key[] = [
  { u: 0.4, two: 0, hip: [0, -0.2, 0.02], hipR: [0.12, 0, 0], spine: [0.24, 0, 0], chest: [0.2, 0, 0], head: [0.1, 0, 0], R: [-0.46, -0.44, 0.44], dR: [-0.05, 0.98, 0.1], L: [0.3, -0.6, 0.4], dL: [0, 0.9, 0.3], fR: [-0.12, 0, -0.1], fL: [0.12, 0, 0.12] },
  { u: 0.86, hip: [0, 0.04, -0.04], hipR: [-0.12, 0.06, 0], spine: [-0.16, 0.04, 0], chest: [-0.22, 0.06, 0], head: [-0.34, 0, 0], R: [-0.44, 0.56, 0.34], dR: [-0.1, 0.99, 0.08], L: [0.24, 0.94, 0.26], dL: [0, 0.9, 0.3], fR: [-0.12, 0, -0.12, 0.3], fL: [0.12, 0, 0.12, 0.3] },
  { u: 1.06, two: 0, hip: [0, -0.34, 0.02], hipR: [0.22, -0.2, 0], spine: [0.26, -0.08, 0], chest: [0.22, -0.1, 0], head: [-0.5, 0.2, 0], R: [-0.52, -0.1, 0.5], dR: [-0.12, 0.98, 0.1], L: [0.2, -0.46, 0.6], dL: [0, 0.6, 0.8], jaw: 1, fR: [-0.16, 0, -0.18], fL: [0.16, 0, 0.24] },
  { u: 1.36, hip: [0, -0.42, -0.04], hipR: [0.2, -0.3, 0], spine: [0.26, -0.12, 0], chest: [0.2, -0.16, 0], head: [-0.52, 0.34, 0], L: [0.3, -0.66, 0.16], R: [-0.54, -0.06, 0.5] },
  { u: 1.62, hip: [0.02, -0.18, 0.02], hipR: [0.02, -0.1, 0], spine: [0.06, 0, 0], chest: [0.0, 0.02, 0], head: [-0.3, 0.1, 0], L: [0.26, 0.5, 0.5], dL: [0, 0.8, 0.6], R: [-0.5, 0.1, 0.48], jaw: 0.3 },
  { u: 1.92, two: 0, hip: [-0.02, -0.4, -0.06], hipR: [0.22, -0.34, 0], spine: [0.28, -0.14, 0], chest: [0.24, -0.18, 0], head: [-0.4, 0.4, 0], L: [0.32, -0.66, 0.14], dL: [0, 0.6, 0.8], R: [-0.54, -0.08, 0.5], dR: [-0.12, 0.98, 0.1], jaw: 0.8, fR: [-0.16, 0, -0.18], fL: [0.16, 0, 0.24] },
  { u: 2.5, two: 0, hip: [0, -0.14, 0], spine: [0.14, 0, 0], chest: [0.1, 0, 0], R: [-0.5, -0.26, 0.46] },
];
const KNEEL: Omit<Key, 'u'> = { hip: [0, -0.62, 0], hipR: [0.18, 0.06, 0], spine: [0.3, 0, 0.04], chest: [0.26, 0, 0.08], head: [0.3, 0, -0.02], R: [-0.42, 0.34, 0.54], dR: [-0.05, 0.98, 0.1], two: 0, L: [0.3, -0.74, 0.5], dL: [0, -0.4, 0.9], fR: [-0.14, 0.02, -0.48, 1.35], fL: [0.16, 0, 0.3] };

/** Ruht mit dem Haken im Boden */ export const NET_STANCE = { hip: [0, -0.09, 0], hipR: [0.05, -0.16, 0.03], spine: [0.13, 0.03, 0.02], chest: [0.1, 0.06, 0.04], head: [-0.16, 0.06, -0.05], R: [-0.5, -0.3, 0.46], dR: [-0.34, 0.92, 0.2], L: [0.3, -0.62, 0.42], dL: [-0.1, 0.1, 1], two: 0, fR: [-0.05, 0, -0.14], fL: [0.06, 0, 0.16] } satisfies Omit<Key, 'u'>;
const { blow, revise } = forge('maul', NET_STANCE);
const gaff = blow(GAFF, { main: 'both', swing: 0.17, follow: 0.18, heft: 0.7 }), leads = blow(LEADS, { main: 'L', swing: 0.2, follow: 0.24, heft: 0.8 }), draw = blow(DRAW, { main: 'both', swing: 0.18, follow: 0.18, gaze: 0, heft: 0.8, lead: 0.8, add: jar(0.05) }), cast = blow(CAST, { main: 'L', swing: 0.19, follow: 0.22, heft: 0.5 });
export const NET_CLIPS: ClipSet = {
  ...heavyClips({ roarR: [-0.54, 0.5, 0.3], roarD: [-0.1, 0.99, 0.05], roarL: [0.5, 0.5, 0.4] }), thrust: gaff, sweep: leads, attack1: leads, attack2: gaff, throw: cast, roar: draw, shout: draw,
  dash: { k: seen(HAUL), o: { run: true, blend: 0.16, add: (p, t, u) => { const k = bell(u, 1.04, 1.16, 1.86, 1.99); if (k > 0) { const z = Math.sin(t * 10.5) * k, r = Math.max(0, z); p[C.L + 1]! -= 0.16 * r; p[C.L + 2]! += 0.2 * r; p[C.chest]! += 0.14 * r; p[C.spine]! += 0.07 * r; p[C.head]! -= 0.12 * r; p[C.chest + 2]! += 0.09 * z; p[C.chest + 1]! += 0.12 * z; p[C.R + 1]! += 0.06 * Math.sin(t * 10.5 - 0.7) * k; /* reißt die Leine Schritt für Schritt nach */ } } } },
  ...knelt(KNEEL),
};
const scenes: MoveSet = {
  // Auftritt (2,6 s): flickt eine Masche, hört die Helden, dreht den Kopf, wirft den Wulst hoch und stößt den Haken auf
  intro: { o: { phased: false, dur: 2.6, fullBody: true, blend: 0.01, add: (p, t) => { const k = 1 - ramp(t, 0.8, 1), a = Math.sin(t * 11); p[C.L]! += 0.05 * a * k; p[C.L + 1]! += 0.05 * Math.cos(t * 11) * k; if (t > 1.95) jar(0.05, 0)(p, t, (t - 1.95) * 1.2); } }, k: seen([
    { u: 0, two: 0, hip: [0, -0.2, 0], hipR: [0.14, 0.3, 0], spine: [0.28, 0.1, 0], chest: [0.22, 0.1, 0], head: [0.36, 0.1, 0], R: [-0.44, -0.2, 0.5], dR: [-0.05, 0.98, 0.1], L: [0.08, -0.3, 0.5], dL: [-0.4, 0.3, 0.8] }, { u: 0.3, hip: [0, -0.2, 0], hipR: [0.14, 0.3, 0], spine: [0.28, 0.1, 0], chest: [0.22, 0.1, 0], head: [0.36, 0.1, 0], L: [0.08, -0.3, 0.5] },
    { u: 0.42, head: [-0.1, 0.1, 0.12], chest: [0.16, 0.08, 0], L: [0.12, -0.34, 0.5] }, { u: 0.58, two: 0, hip: [0, -0.26, 0], hipR: [0.12, 0.1, 0], spine: [0.26, 0, 0.06], chest: [0.2, 0, 0.1], head: [-0.24, 0, 0], L: [0.16, 0.02, 0.36], R: [-0.44, -0.14, 0.5], dR: [-0.05, 0.98, 0.1] },
    { u: 0.69, hip: [0, 0.03, 0], hipR: [-0.06, 0, 0], spine: [-0.08, 0, -0.04], chest: [-0.12, 0, -0.08], head: [-0.05, 0, 0], L: [0.34, 0.3, 0.2], R: [-0.5, 0.26, 0.46], dR: [-0.05, 0.99, 0.05] }, { u: 0.76, two: 0, hip: [0, -0.18, 0.02], hipR: [0.06, 0, 0], spine: [0.14, 0, 0.02], chest: [0.1, 0, 0.04], head: [-0.24, 0, 0], L: [0.4, -0.4, 0.4], R: [-0.52, -0.16, 0.5], dR: [-0.05, 0.99, 0.05] },
    { u: 0.95, two: 0, hip: [0, -0.08, 0], hipR: [0, -0.1, 0], spine: [0.02, 0, 0], chest: [-0.04, 0.05, 0.03], head: [-0.18, 0.04, -0.04], L: [0.44, -0.5, 0.36], R: [-0.54, -0.18, 0.48], dR: [-0.08, 0.98, 0.1], jaw: 0.8 } ]) },
  // Phasenwechsel (3,2 s): greift hinter sich, zieht ein zweites Netz herauf, wirft es sich über und richtet sich unter der Last auf
  phase: { o: { phased: false, dur: 3.2, fullBody: true, blend: 0.18, add: (p, t) => { tremble(p, t, bell(t, 0.5, 0.8, 1.2, 1.4)); jar(0.08, 0)(p, t, (t - 1.45) * 1.4); if (t > 2.3) pant(p, t * 1.2, Math.min(1, t - 2.3)); } }, k: seen([
    { u: 0.14, two: 0, hip: [0, -0.3, 0.02], hipR: [0.24, 0.3, 0], spine: [0.34, 0.2, 0], chest: [0.28, 0.24, 0], head: [0.2, -0.3, 0], R: [-0.44, -0.06, 0.5], dR: [0, 0.98, 0.15], L: [0.5, -0.86, 0.1], dL: [0, -0.6, -0.4], fR: [-0.12, 0, -0.16], fL: [0.12, 0, 0.18] }, { u: 0.3, hip: [0, -0.42, 0], hipR: [0.28, 0.34, 0], spine: [0.38, 0.22, 0], chest: [0.32, 0.26, 0], head: [0.3, -0.3, 0], L: [0.5, -0.84, 0.0], R: [-0.44, 0.04, 0.5] },
    { u: 0.42, hip: [0, 0.02, 0.02], hipR: [-0.1, -0.2, 0], spine: [-0.16, -0.12, 0], chest: [-0.24, -0.16, 0.06], head: [-0.3, 0.2, 0], L: [0.2, 0.86, 0.2], dL: [0, 0.9, 0.2], R: [-0.56, 0.1, 0.4], dR: [-0.1, 0.98, 0.1], jaw: 0.6 }, { u: 0.5, two: 0, hip: [0, -0.4, 0.04], hipR: [0.26, -0.1, 0], spine: [0.32, 0, 0], chest: [0.3, 0, 0.04], head: [0.1, 0, 0], L: [-0.26, 0.04, 0.44], R: [-0.5, 0.06, 0.5], dR: [0, 0.98, 0.15], fR: [-0.14, 0, -0.18], fL: [0.14, 0, 0.2] },
    { u: 0.62, hip: [0, -0.36, 0.02], hipR: [0.24, 0, 0], spine: [0.34, 0, 0], chest: [0.3, 0, 0], head: [0.24, 0, 0], L: [0.3, -0.5, 0.5], R: [-0.48, 0.0, 0.5] }, { u: 0.76, two: 0, hip: [0, 0, 0], hipR: [-0.06, 0, 0], spine: [-0.14, 0, 0], chest: [-0.24, 0, 0], head: [-0.36, 0, 0], L: [0.8, 0.1, 0.24], dL: [0.6, 0.4, 0.4], R: [-0.6, 0.34, 0.36], dR: [-0.15, 0.98, 0.05], jaw: 1 }, { u: 0.86, hip: [0, -0.02, 0], spine: [-0.1, 0, 0], chest: [-0.18, 0, 0], head: [-0.3, 0, 0], L: [0.78, 0.0, 0.26], R: [-0.6, 0.28, 0.38], jaw: 0.6 } ]) },
};
/** Zweites Netz über den Schultern: tiefer, breiter, wütender */
export const NET_MOVES: MoveSet = {
  intro: revise(scenes.intro!), phase: revise(scenes.phase!), 'nm_hook@2': blow(harder(GAFF, 0.05, 0.08, 0.9), { main: 'both', swing: 0.15, follow: 0.2, heft: 0.9 }), 'nm_swing@2': blow(harder(LEADS, 0.07, 0.12, 0.9), { main: 'L', swing: 0.18, follow: 0.28, heft: 1 }), 'nm_net@2': blow(harder(CAST, 0.06, 0.1, 0.8), { main: 'L', swing: 0.17, follow: 0.26, heft: 0.7 }), 'nm_rows@2': blow(harder(DRAW, 0.05, 0.08, 1), { main: 'both', swing: 0.16, follow: 0.18, gaze: 0, heft: 1, lead: 0.8, add: jar(0.08) }),
};

/** Der Haken gleitet beim Stoß durch die Fäuste */
export const slideOf = (clip: string, u: number) => (clip === 'thrust' || clip === 'attack2' ? 0.36 * bell(u, 0.88, 1.06, 1.45, 1.85) - 0.18 * bell(u, 0.3, 0.86, 0.9, 1.05) : 0);
/** Größe der Netzschleuder in der Linken */
export const swungNet = (clip: string, u: number) => (clip === 'sweep' || clip === 'attack1' ? bell(u, 0.08, 0.34, 2.05, 2.5) : 0);
/** Größe des Wurfballens in der Linken */
export const thrownNet = (clip: string, u: number) => (clip === 'throw' ? ramp(u, 0.1, 0.34) * (u < 1.08 ? 1 : 0) : 0);

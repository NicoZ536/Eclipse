/** Bewegungen Sigmars: aufrecht, lautlos, ohne Hast. Nur die Arme und der Stab arbeiten, der Leib gleitet mit; kurz vor dem Schlag wird er plötzlich schnell. Berührung bei u = 1,06. */
import { C, type Key } from '../anim/pose';
import type { ClipSet, MoveSet } from '../anim/clips';
import { heavyClips } from './bosses_b_clips';
import { TWO, hit, pant, seen, shiver, whole } from './wardens_a_kit';

/** Spitze der Krümme entlang des Stiels */ export const STAFF_TIP = 1.42;

// Stoß: hebt den Stab waagerecht neben den Kopf und gleitet in den Stich
const STAB: Key[] = [
  { u: 0.4, ...TWO, hip: [0, 0.0, -0.06], hipR: [0, -0.5, 0], spine: [0, -0.2, 0], chest: [0, -0.2, 0], head: [0.02, 0.8, 0], R: [-0.5, 0.0, 0.3], dR: [0.5, 0.3, 0.8], fR: [0, 0, -0.2], fL: [0, 0, 0.1] },
  { u: 0.86, hip: [0, 0.03, -0.22], hipR: [-0.06, -0.8, 0], spine: [-0.06, -0.3, 0], chest: [-0.06, -0.3, 0], head: [0.06, 1.3, 0], R: [-0.62, 0.22, -0.02], dR: [0.98, 0.06, 0.5], fR: [0, 0, -0.34], fL: [0, 0, 0.06] },
  { u: 1.06, ...TWO, hip: [0, -0.14, 0.34], hipR: [0.3, 0.06, 0], spine: [0.16, 0.06, 0], chest: [0.1, 0.08, 0], head: [-0.3, -0.1, 0], R: [-0.2, -0.06, 0.94], dR: [-0.2, -0.06, 0.98], fR: [0, 0, -0.3, 0.6], fL: [0, 0, 0.44] },
  { u: 1.36, hip: [0, -0.14, 0.38], hipR: [0.32, 0.1, 0], spine: [0.18, 0.08, 0], chest: [0.1, 0.1, 0], head: [-0.32, -0.15, 0], R: [-0.2, -0.08, 0.96], dR: [-0.26, -0.12, 0.96], fR: [0, 0, -0.3, 0.7], fL: [0, 0, 0.44] },
  { u: 2.1, two: 0.4, hip: [0, -0.06, 0.1], hipR: [0.1, -0.1, 0], spine: [0.08, 0, 0], chest: [0.06, 0, 0], head: [-0.06, 0, 0], R: [-0.4, -0.3, 0.6], dR: [0, 0.6, 0.8], fR: [0, 0, -0.14, 0.2], fL: [0, 0, 0.2] },
];
// Sensenschwung: das Hütchen fliegt in weitem Bogen in Brusthöhe von rechts nach links
const REAP: Key[] = [
  { u: 0.4, ...TWO, hip: [0, 0, -0.04], hipR: [0, -0.4, 0], spine: [0, -0.25, 0], chest: [0, -0.3, 0], head: [0, 0.7, 0], R: [-0.6, 0.1, 0.3], dR: [-0.7, 0.7, 0], fR: [0, 0, -0.14, 0, -0.3], fL: [0, 0, 0.1] },
  { u: 0.86, hip: [-0.05, 0.02, -0.1], hipR: [-0.04, -0.7, 0], spine: [-0.06, -0.45, 0], chest: [-0.06, -0.55, 0.05], head: [0.05, 1.3, 0], R: [-0.7, 0.24, -0.1], dR: [-0.7, 0.35, -0.7], fR: [0, 0, -0.2, 0, -0.4], fL: [0, 0, 0.1] },
  { u: 0.97, R: [-0.64, 0.0, 0.42], dR: [-0.97, 0.1, 0.2], hipR: [0, -0.25, 0], chest: [0, -0.35, 0] },
  { u: 1.06, ...TWO, hip: [0.02, -0.1, 0.1], hipR: [0.06, 0.12, 0], spine: [0.08, 0.04, 0], chest: [0.08, 0.02, 0], head: [-0.12, -0.1, 0], R: [-0.16, -0.12, 0.88], dR: [-0.12, -0.12, 0.98], fR: [0, 0, -0.16, 0.3, -0.2], fL: [0, 0, 0.26] },
  { u: 1.36, hip: [0.06, -0.12, 0.08], hipR: [0.06, 0.5, 0], spine: [0.08, 0.28, 0], chest: [0.08, 0.36, -0.05], head: [-0.1, -0.8, 0], R: [0.36, -0.12, 0.7], dR: [0.85, -0.04, 0.5], fR: [0, 0, -0.14, 0.5], fL: [0, 0, 0.24, 0, 0.2] },
  { u: 1.75, hip: [0.06, -0.1, 0.06], hipR: [0.05, 0.6, 0], spine: [0.06, 0.34, 0], chest: [0.06, 0.46, -0.05], head: [-0.06, -1, 0], R: [0.46, -0.06, 0.54], dR: [0.98, 0.12, -0.05], fR: [0, 0, -0.14, 0.5], fL: [0, 0, 0.24, 0, 0.2] },
  { u: 2.45, two: 0, hip: [0, -0.03, 0.02], hipR: [0.02, 0.1, 0], spine: [0.05, 0.08, 0], chest: [0.05, 0.1, 0], head: [0, -0.2, 0], R: [-0.24, -0.3, 0.62], dR: [0.1, 0.9, 0.4] },
];
// Lampe löschen: reckt den Stab steil in die Höhe, stülpt das Hütchen mit einem Ruck nach unten
const SNUFF: Key[] = [
  { u: 0.4, two: 0, hip: [0, -0.06, 0], hipR: [0.02, 0, 0], spine: [0.1, 0, 0], chest: [0.08, 0, 0], head: [0.1, 0, 0], R: [-0.4, -0.3, 0.5], dR: [-0.1, 0.9, 0.3], L: [0.3, -0.5, 0.5] },
  { u: 0.86, two: 0, hip: [0, 0.07, -0.06], hipR: [-0.08, 0, 0], spine: [-0.1, 0, 0], chest: [-0.14, 0, 0], head: [-0.24, 0, 0], R: [-0.34, 0.82, 0.26], dR: [-0.05, 0.98, 0.12], L: [0.5, 0.3, 0.5], dL: [0, 0.8, 0.5], fR: [0, 0, -0.06, 0.45], fL: [0, 0, 0.06, 0.4] },
  { u: 1.06, two: 0, hip: [0, -0.06, 0.06], hipR: [0.06, 0, 0], spine: [0.08, 0, 0], chest: [0.06, 0, 0], head: [0.06, 0, 0], R: [-0.34, 0.34, 0.76], dR: [-0.05, 0.72, 0.7], L: [0.4, -0.2, 0.7], dL: [0, -0.8, 0.4] },
  { u: 1.24, two: 0, hip: [0, -0.1, 0.08], hipR: [0.08, 0, 0], spine: [0.14, 0, 0], chest: [0.12, 0, 0], head: [0.16, 0, 0], R: [-0.34, 0.1, 0.8], dR: [-0.05, 0.5, 0.86], L: [0.36, -0.4, 0.66], dL: [0, -0.8, 0.4] },
  { u: 2, two: 0, hip: [0, -0.08, 0.06], hipR: [0.06, 0, 0], spine: [0.12, 0, 0], chest: [0.1, 0, 0], head: [0.12, 0, 0], R: [-0.36, 0.06, 0.78], dR: [-0.05, 0.55, 0.84], L: [0.34, -0.44, 0.6] },
];
// Heißes Wachs: pflückt eine Kerze vom Joch, drückt sie aus und schleudert das Wachs im Bogen
const WAXES: Key[] = [
  { u: 0.36, two: 0, hip: [0, 0, 0], hipR: [0, 0.1, 0], spine: [0.02, 0.05, 0], chest: [0.02, 0.08, 0], head: [-0.1, 0.6, 0.1], L: [0.5, 0.36, 0.1], dL: [0.2, 0.9, 0], R: [-0.46, -0.3, 0.46], dR: [-0.1, 0.99, 0] },
  { u: 0.5, two: 0, L: [0.46, 0.44, 0.16], dL: [0.1, 0.95, 0.1], head: [-0.1, 0.7, 0.1] },
  { u: 0.86, two: 0, hip: [0, 0.02, -0.16], hipR: [-0.04, 0.55, 0], spine: [-0.04, 0.3, 0], chest: [-0.06, 0.4, 0], head: [0, -1, 0], L: [0.76, 0.34, -0.24], dL: [0.5, 0.7, -0.5], R: [-0.4, -0.3, 0.56], dR: [-0.2, 0.96, 0.1], fR: [0, 0, 0.1], fL: [0, 0, -0.26] },
  { u: 1.06, two: 0, hip: [0, -0.1, 0.16], hipR: [0.12, -0.12, 0], spine: [0.12, -0.08, 0], chest: [0.1, -0.12, 0], head: [-0.2, 0.2, 0], L: [0.12, 0.16, 0.94], dL: [0, 0.3, 1], R: [-0.6, -0.36, 0.1], dR: [-0.2, 0.98, 0], fR: [0, 0, 0.26], fL: [0, 0, -0.3, 0.6] },
  { u: 1.36, two: 0, hip: [0, -0.12, 0.2], hipR: [0.16, -0.4, 0], spine: [0.16, -0.2, 0], chest: [0.14, -0.3, 0], head: [-0.26, 0.6, 0], L: [-0.36, -0.12, 0.84], dL: [-0.6, -0.2, 0.8], R: [-0.64, -0.3, 0], dR: [-0.2, 0.98, 0], fR: [0, 0, 0.26], fL: [0, 0, -0.3, 0.75] },
  { u: 2.1, two: 0, hip: [0, -0.04, 0.06], hipR: [0.05, -0.2, 0], spine: [0.08, 0, 0], chest: [0.06, 0, 0], head: [0, 0.16, 0], L: [0.1, -0.46, 0.6], R: [-0.48, -0.32, 0.4], dR: [-0.1, 0.99, 0], fR: [0, 0, 0.1], fL: [0, 0, -0.12, 0.2] },
];
// Gleiten: hüllt sich ein, wird schmal und klein, taucht weit vorgebeugt wieder auf
const GLIDE: Key[] = [
  { u: 0.5, two: 0, hip: [0, -0.16, -0.06], hipR: [0.1, 0.2, 0], spine: [0.2, 0.1, 0], chest: [0.2, 0.1, 0], head: [0.3, 0, 0], R: [-0.16, -0.36, 0.52], dR: [0.3, 0.9, 0.1], L: [-0.1, -0.2, 0.5], dL: [-1, 0.2, 0] },
  { u: 0.95, two: 0, hip: [0, -0.4, -0.04], hipR: [0.2, 0.9, 0], spine: [0.34, 0.2, 0], chest: [0.32, 0.2, 0], head: [0.46, 0, 0], R: [-0.1, -0.4, 0.5], dR: [0.4, 0.88, 0.1], L: [-0.2, -0.24, 0.46], dL: [-1, 0.2, 0], root: [1.4, 0, 0, 0, 0] },
  { u: 1.1, root: [0, 0, 0, 0, 0] }, { u: 2, two: 0, hip: [0, -0.3, 0.1], hipR: [0.34, -0.5, 0], spine: [0.24, -0.2, 0], chest: [0.2, -0.2, 0], head: [-0.4, 0.7, 0], R: [-0.62, -0.2, -0.1], dR: [-0.5, 0.4, -0.7], L: [0.3, -0.1, 0.8], dL: [0, 0.3, 1], fR: [0, 0, -0.3, 0.4], fL: [0, 0, 0.3] },
  { u: 2.5, two: 0, hip: [0, -0.2, 0.06], hipR: [0.22, -0.4, 0], spine: [0.16, -0.14, 0], chest: [0.14, -0.14, 0], head: [-0.26, 0.5, 0], R: [-0.6, -0.16, 0], dR: [-0.5, 0.6, -0.5], L: [0.3, -0.3, 0.66] }, { u: 3, root: [0, 0, 0, 0, 0] },
];
// Alles aus: breitet Arme und Umhang, reckt sich, dann schlägt er beide über der Flamme zusammen und verneigt sich tief
const DARKEN: Key[] = [
  { u: 0.3, two: 0, hip: [0, -0.06, 0], spine: [0.12, 0, 0], chest: [0.12, 0, 0], head: [0.16, 0, 0], R: [-0.36, -0.36, 0.5], dR: [0, 1, 0.1], L: [0.24, -0.46, 0.5] },
  { u: 0.62, two: 0, hip: [0, 0.06, -0.02], hipR: [-0.06, 0, 0], spine: [-0.08, 0, 0], chest: [-0.12, 0, 0], head: [-0.2, 0, 0], R: [-0.8, 0.34, 0.1], dR: [-0.3, 0.95, 0], L: [0.8, 0.34, 0.1], dL: [0.5, 0.8, 0], fR: [0, 0, -0.04, 0.35], fL: [0, 0, 0.04, 0.3] },
  { u: 0.9, two: 0, hip: [0, 0.08, -0.04], hipR: [-0.08, 0, 0], spine: [-0.12, 0, 0], chest: [-0.18, 0, 0], head: [-0.3, 0, 0], R: [-0.7, 0.62, 0.0], dR: [-0.35, 0.93, -0.1], L: [0.7, 0.64, 0.0], dL: [0.4, 0.9, 0], fR: [0, 0, -0.04, 0.5], fL: [0, 0, 0.04, 0.45] },
  { u: 1.06, two: 0, hip: [0, -0.2, 0.04], hipR: [0.14, 0, 0], spine: [0.24, 0, 0], chest: [0.24, 0, 0], head: [0.3, 0, 0], R: [-0.3, -0.16, 0.66], dR: [0.1, 0.98, 0.1], L: [0.2, -0.16, 0.66], dL: [-1, 0, 0.2], fR: [0, 0, -0.08, 0.1], fL: [0, 0, 0.1] },
  { u: 1.4, two: 0, hip: [0, -0.34, 0.02], hipR: [0.2, 0, 0], spine: [0.36, 0, 0], chest: [0.34, 0, 0], head: [0.44, 0, 0], R: [-0.3, -0.1, 0.6], dR: [0.1, 0.98, 0.1], L: [0.1, -0.24, 0.6], dL: [-1, 0, 0.2] },
  { u: 2.1, two: 0, hip: [0, -0.3, 0.02], hipR: [0.18, 0, 0], spine: [0.32, 0, 0], chest: [0.3, 0, 0], head: [0.4, 0, 0], R: [-0.3, -0.12, 0.6], dR: [0.1, 0.98, 0.1], L: [0.1, -0.26, 0.6], fR: [0, 0, -0.08, 0.1], fL: [0, 0, 0.1] },
];
// Stab aufstoßen
const KNOCK: Key[] = [
  { u: 0.86, ...TWO, hip: [0, 0.05, -0.04], hipR: [-0.06, 0, 0], spine: [-0.08, 0, 0], chest: [-0.1, 0, 0], head: [-0.1, 0, 0], R: [-0.2, 0.5, 0.56], dR: [0, 1, 0.05] },
  { u: 1.06, ...TWO, hip: [0, -0.24, 0.06], hipR: [0.12, 0, 0], spine: [0.2, 0, 0], chest: [0.16, 0, 0], head: [-0.1, 0, 0], R: [-0.16, -0.22, 0.7], dR: [0, 1, 0.12] },
  { u: 1.7, ...TWO, hip: [0, -0.22, 0.05], hipR: [0.1, 0, 0], spine: [0.18, 0, 0], chest: [0.14, 0, 0], head: [-0.06, 0, 0], R: [-0.16, -0.22, 0.7], dR: [0, 1, 0.12] },
];
/** kniet, die Hände im Schoß, der Stab lehnt an der Schulter */
const READ: Omit<Key, 'u'> = { two: 0, hip: [0, -0.62, -0.02], hipR: [0.08, 0, 0], spine: [0.2, 0, 0], chest: [0.2, 0, 0], head: [0.36, 0, 0], R: [-0.36, -0.5, 0.4], dR: [0.16, 0.97, -0.14], L: [0.08, -0.56, 0.5], dL: [-0.8, 0.5, 0.3], fR: [-0.02, 0.02, -0.42, 1.4], fL: [0.02, 0.02, -0.42, 1.4] };
const SB = { k: seen(STAB), o: { ...hit, heft: 0.4 } }, RE = { k: seen(REAP), o: { ...hit, heft: 0.5 } }, SN = { k: seen(SNUFF), o: { ...hit, heft: 0.4 } }, WA = { k: seen(WAXES), o: { ...hit, heft: 0.4 } }, GL = { k: seen(GLIDE), o: { fullBody: true, blend: 0.1 } }, DA = { k: seen(DARKEN), o: { ...whole, blend: 0.2, add: shiver(0.012, 0.5, 1.02, 41) } }, KN = { k: seen(KNOCK), o: { ...hit, heft: 0.6 } };

export const ARCHIVE_CLIPS: ClipSet = {
  ...heavyClips({ roarR: [-0.7, 0.6, 0], roarD: [-0.3, 0.95, 0], roarL: [0.7, 0.6, 0] }),
  thrust: SB, attack1: SB, sweep: RE, attack2: RE, attack3: SB, castUp: SN, summon: SN, throw: WA, cast: WA, dash: GL, roar: DA, shout: DA, slam: KN, heavy: KN, castGround: KN,
  // Taumeln: Der Löscher verrutscht, er tastet mit beiden Händen nach dem Rand und schwankt blind
  stagger: { o: { phased: false, dur: 1.1, fix: true, hold: true, fullBody: true, blend: 0.06, add: (p, t) => { if (t < 0.7) return; const k = Math.min(1, (t - 0.7) * 2); p[C.hip]! += 0.07 * Math.sin(t * 2.6) * k; p[C.chest + 2]! += 0.1 * Math.sin(t * 2.6) * k; p[C.head + 1]! += 0.24 * Math.sin(t * 3.7) * k; p[C.L + 1]! += 0.05 * Math.sin(t * 9) * k; pant(p, t, 0.5 * k); } }, k: seen([
    { u: 0.12, two: 0, hip: [0, -0.06, -0.24], hipR: [-0.26, 0.1, 0], spine: [-0.18, 0.1, 0.05], chest: [-0.24, 0.1, 0.08], head: [-0.4, 0, 0.1], R: [-0.7, 0.2, 0.3], dR: [-0.5, 0.86, 0.1], L: [0.8, 0.3, 0.2], fR: [0, 0, -0.32, 0.1], fL: [0, 0.04, 0.1, -0.2] },
    { u: 0.45, two: 0, hip: [0, -0.2, 0.02], hipR: [0.16, 0, 0], spine: [0.24, 0, 0], chest: [0.24, 0, 0], head: [0.3, 0, -0.16], R: [-0.36, 0.1, 0.56], dR: [-0.4, 0.9, 0.2], L: [0.2, 0.4, 0.44], dL: [-0.6, 0.6, 0.2], fR: [-0.04, 0, -0.14], fL: [0.04, 0, 0.16] },
    { u: 1, two: 0, hip: [0, -0.22, 0], hipR: [0.16, 0, 0], spine: [0.26, 0, 0], chest: [0.26, 0, 0], head: [0.3, 0, -0.18], R: [-0.34, 0.1, 0.54], dR: [-0.4, 0.9, 0.2], L: [0.18, 0.42, 0.42], dL: [-0.6, 0.6, 0.2], fR: [-0.04, 0, -0.14], fL: [0.04, 0, 0.16] } ]) },
  // Tod: sinkt in sich zusammen, der Löscher kippt vom Kopf, und er hält die offenen Hände vor sich wie ein Buch
  death: { o: { phased: false, dur: 3.4, fix: true, hold: true, fullBody: true, blend: 0.08 }, k: seen([
    { u: 0.08, two: 0, hip: [0, -0.04, -0.16], hipR: [-0.2, 0.1, 0], spine: [-0.14, 0.05, 0.03], chest: [-0.2, 0.05, 0.05], head: [-0.3, 0, 0.06], R: [-0.6, 0.1, 0.36], dR: [-0.3, 0.94, 0.1], L: [0.7, 0.2, 0.3], fR: [0, 0, -0.26, 0.1], fL: [0, 0, 0.1] },
    { u: 0.3, ...READ, hip: [0, -0.5, 0], head: [0.2, 0, 0] }, { u: 0.44, ...READ, head: [0.5, 0, -0.1] }, { u: 0.5, ...READ, head: [0.62, 0, -0.2] }, { u: 0.66, ...READ, head: [-0.1, 0.1, 0] }, { u: 0.78, ...READ, head: [-0.14, 0.12, 0], spine: [0.14, 0, 0] },
    { u: 1, ...READ, hip: [0, -0.64, -0.03], spine: [0.2, 0, 0], chest: [0.22, 0, 0], head: [0.16, 0.04, 0.06], L: [0.06, -0.5, 0.54] } ]) },
};
export const ARCHIVE_MOVES: MoveSet = {
  // Auftritt (2,6 s): steht abgewandt, drückt eine Kerze auf dem Joch aus, dreht langsam den Löscher, dann den Leib und stößt den Stab auf
  intro: { o: { phased: false, dur: 2.6, fullBody: true, blend: 0.01, add: (p, t) => { if (t > 0.35 && t < 0.9) p[C.L + 1]! += 0.02 * Math.sin(t * 40); } }, k: seen([
    { u: 0, two: 0, hip: [0, 0, 0], hipR: [0, 0.9, 0], spine: [0.05, 0.16, 0], chest: [0.05, 0.16, 0], head: [0.1, 0.5, 0.1], R: [-0.46, -0.34, 0.46], dR: [-0.05, 1, 0], L: [0.44, 0.2, 0.3], dL: [0, 0.9, 0.2], fR: [0, 0, 0.1], fL: [0, 0, -0.1] },
    { u: 0.14, two: 0, L: [0.46, 0.44, 0.14], dL: [0, 1, 0], head: [-0.06, 0.6, 0.12], hipR: [0, 0.9, 0] }, { u: 0.34, two: 0, L: [0.46, 0.43, 0.14], dL: [0, 1, 0], head: [-0.06, 0.6, 0.12], hipR: [0, 0.9, 0], spine: [0.05, 0.16, 0], chest: [0.05, 0.16, 0] },
    { u: 0.5, two: 0, L: [0.4, -0.1, 0.4], head: [0.02, -0.9, 0], hipR: [0, 0.86, 0], chest: [0.05, 0, 0] }, { u: 0.66, two: 0, hip: [0, 0.03, 0], hipR: [0, 0.1, 0], spine: [0, 0, 0], chest: [-0.02, 0, 0], head: [0, 0, 0], L: [0.3, -0.5, 0.36], R: [-0.44, 0.06, 0.5], dR: [-0.04, 1, 0], fR: [0, 0, -0.02], fL: [0, 0, 0.04] },
    { u: 0.72, two: 0, hip: [0, -0.1, 0.02], hipR: [0.04, 0, 0], spine: [0.1, 0, 0], chest: [0.08, 0, 0], head: [0.1, 0, 0], R: [-0.44, -0.36, 0.52], dR: [-0.04, 1, 0] }, { u: 0.95, two: 0, hip: [0, 0.01, 0], hipR: [0, -0.08, 0], spine: [0, 0, 0], chest: [-0.02, 0, 0], head: [0.02, 0, 0.12], R: [-0.46, -0.3, 0.5], dR: [-0.05, 1, 0], L: [0.4, -0.56, 0.3], fR: [0, 0, -0.04], fL: [0, 0, 0.06] } ]) },
  // Phasenwechsel (3,2 s): krümmt sich um die letzte Flamme, hält den Löscher mit der Hand zu, bis sie umschlägt; dann reißt er sich hoch und der Rauch steigt aus allen Kerzen
  phase: { o: { phased: false, dur: 3.2, fullBody: true, blend: 0.18, add: (p, t) => { const k = t < 1.42 ? 0.006 + 0.03 * (t / 1.42) ** 2 : 0; p[C.chest]! += Math.sin(t * 45) * k; p[C.head]! += Math.sin(t * 53) * k; if (t > 1.6) p[C.hip + 1]! += 0.02 * Math.sin(t * 5); } }, k: seen([
    { u: 0.14, two: 0, hip: [0, -0.12, 0], hipR: [0.1, 0, 0], spine: [0.22, 0, 0], chest: [0.22, 0, 0], head: [0.3, 0, 0], R: [-0.4, -0.2, 0.5], dR: [-0.1, 0.98, 0.1], L: [0.06, 0.3, 0.52], dL: [-0.8, 0.6, 0] },
    { u: 0.42, two: 0, hip: [0, -0.32, 0], hipR: [0.2, 0, 0], spine: [0.4, 0, 0], chest: [0.36, 0, 0], head: [0.46, 0, 0], R: [-0.4, -0.04, 0.46], dR: [-0.1, 0.98, 0.1], L: [0.02, 0.36, 0.5], dL: [-0.8, 0.6, 0] },
    { u: 0.485, two: 0, hip: [0, 0.08, 0.02], hipR: [-0.12, 0, 0], spine: [-0.16, 0, 0], chest: [-0.26, 0, 0], head: [-0.36, 0, 0], R: [-0.76, 0.5, 0.04], dR: [-0.35, 0.93, 0], L: [0.8, 0.5, 0.0], dL: [0.6, 0.8, 0], fR: [0, 0, -0.06, 0.45], fL: [0, 0, 0.06, 0.4] },
    { u: 0.74, two: 0, hip: [0, 0.07, 0.02], hipR: [-0.1, 0, 0], spine: [-0.14, 0, 0], chest: [-0.22, 0, 0], head: [-0.3, 0.1, 0], R: [-0.78, 0.44, 0.04], dR: [-0.35, 0.93, 0], L: [0.82, 0.42, 0.02], dL: [0.6, 0.8, 0], fR: [0, 0, -0.06, 0.4], fL: [0, 0, 0.06, 0.35] },
    { u: 0.92, two: 0, hip: [0, 0, 0.04], hipR: [0.02, -0.1, 0], spine: [0.04, 0, 0], chest: [0.02, 0, 0], head: [0.06, 0, 0.1], R: [-0.46, -0.24, 0.5], dR: [-0.06, 1, 0], L: [0.4, -0.3, 0.5], fR: [0, 0, -0.04], fL: [0, 0, 0.06] } ]) },
};
/** Kerze in der linken Hand: vom Joch bis zum Loslassen */
export const heldCandle = (act: string, u: number): boolean => act === 'sm_wax' && u > 0.48 && u < 1.07;

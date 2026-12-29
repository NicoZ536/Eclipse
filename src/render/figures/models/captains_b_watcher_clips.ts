/** Bewegungen Selmas: sparsam und ruhig. Zum Zielen geht sie aufs rechte Knie, das Dreibein klappt auf, und der Lauf steht still. Schuss und Berührung bei u = 1,06. */
import { C, type Key } from '../anim/pose';
import type { ClipSet, MoveSet } from '../anim/clips';
import { heavyClips } from './bosses_b_clips';
import { bell, jar, pant, ramp, seen, tremble } from './captains_b_kit';
import { flow, deed, hit, over, wilder } from './captains_force';

/** kniend im Anschlag; der Schaft liegt an der rechten Schulter */
const AIMED: Omit<Key, 'u'> = { two: 1, hip: [0, -0.46, 0], hipR: [0.06, -0.34, 0], spine: [0.1, 0.06, 0], chest: [0.06, 0.02, 0], head: [-0.06, 0.24, -0.2], R: [0.06, -0.22, 0.56], dR: [0.16, -0.01, 0.98], fR: [-0.06, 0.03, -0.52, 1.35], fL: [0.1, 0, 0.34] };
const AIM: Key[] = [
  { u: 0.12, two: 1, hip: [0, -0.1, 0], R: [-0.1, -0.4, 0.54], dR: [0.2, 0.1, 0.97], fR: [-0.04, 0.02, -0.3, 0.4], fL: [0.06, 0, 0.26] }, { u: 0.3, ...AIMED, hip: [0, -0.5, 0.02] }, { u: 0.42, ...AIMED }, { u: 0.86, ...AIMED, head: [-0.02, 0.24, -0.24] },
  { u: 1.04, ...AIMED }, { u: 1.06, ...AIMED }, { u: 1.36, ...AIMED, hip: [0, -0.44, -0.1], spine: [-0.02, 0, 0], chest: [-0.1, -0.06, 0], head: [0.1, 0.3, 0], R: [0.06, -0.14, 0.4], dR: [0.35, 0.2, 0.92] }, { u: 1.8, ...AIMED, head: [-0.2, 0.3, 0] }, { u: 2.3, ...AIMED, head: [-0.24, 0.3, 0] }, { u: 2.75, two: 1, hip: [0, -0.16, 0], R: [-0.12, -0.5, 0.5], dR: [0.3, 0.2, 0.92] },
];
// Zweiter Bolzen: bleibt unten, spannt mit einem Ruck nach und schießt sofort wieder
const SNAP: Key[] = [
  { u: 0.14, ...AIMED, two: 1 }, { u: 0.3, ...AIMED, two: 0, L: [0.0, -0.4, 0.5], head: [0.2, 0.2, 0], dR: [0.27, -0.16, 0.95] }, { u: 0.42, ...AIMED, two: 0, L: [0.06, -0.36, 0.16], chest: [-0.04, 0.2, 0], head: [0.2, 0.2, 0], dR: [0.27, -0.16, 0.95] }, { u: 0.58, ...AIMED }, ...AIM.slice(3),
];
// Fächer: aus der Hüfte, der Lauf fährt mit den Bolzen von rechts nach links
const FAN: Key[] = [
  { u: 0.45, two: 1, hip: [0, -0.14, -0.04], hipR: [0.06, -0.4, 0], spine: [0.08, -0.14, 0], chest: [0.02, -0.2, 0], head: [-0.06, 0.5, 0], R: [-0.24, -0.56, 0.36], dR: [-0.3, 0.05, 0.95], fR: [-0.08, 0, -0.24], fL: [0.08, 0, 0.18] },
  { u: 0.86, two: 1, hip: [-0.02, -0.22, -0.08], hipR: [0.08, -0.54, 0], spine: [0.1, -0.2, 0], chest: [0.02, -0.26, 0], head: [-0.06, 0.8, 0], R: [-0.26, -0.54, 0.36], dR: [-0.36, 0.02, 0.93], fR: [-0.1, 0, -0.32], fL: [0.1, 0, 0.18] },
  { u: 1.06, two: 1, hip: [0, -0.26, 0.04], hipR: [0.1, -0.1, 0], spine: [0.12, 0, 0], chest: [0.06, 0, 0], head: [-0.16, 0.1, 0], R: [-0.08, -0.5, 0.54], dR: [0.22, 0, 0.98], fR: [-0.12, 0, -0.34, 0.3], fL: [0.12, 0, 0.3] },
  { u: 1.4, two: 1, hip: [0.03, -0.24, 0.0], hipR: [0.06, 0.3, 0], spine: [0.06, 0.16, 0], chest: [-0.02, 0.2, 0], head: [-0.1, -0.5, 0], R: [-0.06, -0.44, 0.46], dR: [0.3, 0.12, 0.94], fR: [-0.12, 0, -0.34, 0.3], fL: [0.12, 0, 0.3] }, { u: 2.4, two: 1, hip: [0, -0.1, 0], R: [-0.14, -0.6, 0.46], dR: [0.4, 0.26, 0.88] },
];
// Kolben: dreht die Armbrust herum und stößt mit dem Schaftende zu
const BUTT: Key[] = [
  { u: 0.45, two: 0.4, hip: [0, -0.12, -0.04], hipR: [0.06, -0.4, 0], spine: [0.08, -0.2, 0], chest: [0.04, -0.3, 0], head: [-0.1, 0.7, 0], R: [-0.5, -0.1, 0.3], dR: [-0.5, 0.8, 0.2], L: [0.2, -0.3, 0.6] },
  { u: 0.86, two: 0, hip: [-0.03, -0.22, -0.16], hipR: [0.06, -0.66, 0], spine: [0.08, -0.34, 0], chest: [-0.02, -0.44, 0], head: [-0.06, 1.1, 0], R: [-0.62, 0.02, 0.0], dR: [-0.4, 0.62, -0.66], L: [0.24, -0.2, 0.7], dL: [0, 0.4, 0.9], fR: [-0.08, 0, -0.36], fL: [0.08, 0.05, 0.06, -0.2] },
  { u: 1.06, two: 0, hip: [0, -0.24, 0.26], hipR: [0.24, 0.3, 0], spine: [0.18, 0.16, 0], chest: [0.12, 0.26, 0], head: [-0.4, -0.4, 0], R: [-0.08, -0.12, 0.92], dR: [-0.12, 0.24, -0.96], L: [0.34, -0.28, 0.5], fR: [-0.08, 0, -0.52, 0.8], fL: [0.1, 0, 0.5] },
  { u: 1.42, hip: [0, -0.22, 0.28], hipR: [0.2, 0.5, 0], chest: [0.1, 0.36, 0], head: [-0.36, -0.6, 0], R: [0.14, -0.06, 0.88], dR: [-0.5, 0.2, -0.84], L: [0.36, -0.3, 0.42], fR: [-0.08, 0, -0.52, 0.9], fL: [0.1, 0, 0.5] },
  { u: 1.95, two: 0, hip: [0, -0.14, 0.06], hipR: [0.06, 0, 0], R: [-0.4, -0.2, 0.5], dR: [-0.6, 0.76, 0.2], L: [0.3, -0.3, 0.5] }, { u: 2.6, two: 1, hip: [0, -0.06, 0], R: [-0.14, -0.6, 0.46], dR: [0.4, 0.3, 0.86] },
];
// Stellungswechsel: streut Krähenfüße und springt im weiten Satz davon, der Mantel hinterher
const SHIFT: Key[] = [
  { u: 0.45, two: 0, hip: [0, -0.2, 0], hipR: [0.14, 0.3, 0], spine: [0.2, 0.1, 0], chest: [0.12, 0.1, 0], head: [-0.1, -0.3, 0], R: [-0.4, -0.4, 0.4], dR: [-0.2, 0.7, 0.7], L: [0.1, -0.7, 0.3] },
  { u: 0.86, hip: [0, -0.4, -0.06], hipR: [0.3, 0, 0], spine: [0.24, 0, 0], chest: [0.14, 0, 0], head: [-0.4, 0, 0], R: [-0.44, -0.3, 0.3], dR: [-0.2, 0.8, 0.5], L: [0.7, -0.5, 0.3], fR: [-0.08, 0, -0.16, 0.2], fL: [0.08, 0, 0.12] },
  { u: 1.06, two: 0, hip: [0, 0.06, 0.04], hipR: [0.1, 0, 0], spine: [0.04, 0, 0], chest: [-0.04, 0, 0], head: [-0.1, 0, 0], R: [-0.5, -0.1, 0.4], dR: [-0.2, 0.9, 0.3], L: [0.8, 0.2, -0.1], fR: [-0.06, 0.1, -0.4, 1], fL: [0.08, 0.2, 0.3, 0.3] },
  { u: 1.6, hip: [0, 0.02, 0], hipR: [0.24, 0, 0], spine: [0.14, 0, 0], head: [-0.3, 0, 0], L: [0.84, 0.3, -0.3], R: [-0.5, -0.2, 0.4], fR: [-0.06, 0.34, -0.36, 1], fL: [0.08, 0.36, 0.4, 0.2] },
  { u: 2.0, two: 0, hip: [0, -0.4, 0.04], hipR: [0.26, 0, 0], spine: [0.2, 0, 0], chest: [0.1, 0, 0], head: [-0.4, 0, 0], L: [0.6, -0.6, 0.3], R: [-0.44, -0.4, 0.44], dR: [-0.1, 0.6, 0.8], fR: [-0.1, 0, -0.3, 0.5], fL: [0.1, 0, 0.2] }, { u: 2.6, two: 1, hip: [0, -0.1, 0], R: [-0.14, -0.6, 0.46], dR: [0.4, 0.3, 0.86] },
];
// Schanzkörbe: zwei Finger an die Lippen, Pfiff, dann weist der Arm über den Platz
const CALL: Key[] = [
  { u: 0.4, two: 0, hip: [0, -0.06, 0], hipR: [0.0, -0.1, 0], spine: [0.02, 0, 0], chest: [-0.04, 0, 0], head: [0.04, 0, 0], L: [-0.16, 0.12, 0.44], dL: [-0.7, 0.6, 0.1], R: [-0.3, -0.7, 0.3], dR: [-0.2, 0.7, 0.7] }, { u: 0.86, hip: [-0.05, -0.2, -0.08], hipR: [0.08, -0.5, 0], spine: [0.08, -0.16, 0], chest: [0.04, -0.2, 0], head: [-0.2, 0.7, 0], L: [-0.24, 0.0, 0.5], R: [-0.3, -0.7, 0.3], fR: [-0.07, 0, -0.24, 0, -0.3], fL: [0.09, 0, 0.1] },
  // schleudert den Arm hinauf zu den Körben und zeigt weit im Bogen, wo sie hängen sollen
  { u: 1.06, two: 0, hip: [0.03, 0.02, 0.06], hipR: [-0.06, 0.1, 0], spine: [-0.06, 0, 0], chest: [-0.12, 0.06, 0], head: [-0.3, 0.1, 0], L: [0.4, 0.84, 0.4], dL: [0.2, 0.95, 0.3], R: [-0.34, -0.72, 0.14], dR: [-0.2, 0.7, 0.7], fR: [-0.07, 0, -0.24, 0.3, -0.3], fL: [0.1, 0, 0.22] }, { u: 1.8, L: [0.96, 0.36, 0.1], dL: [0.95, 0.4, 0.1], hipR: [0.04, 0.5, 0], chest: [0.02, 0.24, -0.06], head: [-0.16, 0.4, 0], hip: [0.05, -0.1, 0.03] }, { u: 2.6, two: 1, hip: [0, -0.04, 0], R: [-0.14, -0.62, 0.46], dR: [0.42, 0.3, 0.86] },
];
// Zielen: kniet sich ein, die Linke stellt am Fernrohr nach, die Wange sinkt an den Schaft; zuletzt atmet sie aus und wird still. Der Schlag kommt aus der Schulter
const KICK: Key[] = [{ u: 1.14, ...AIMED, hip: [0, -0.42, -0.16], hipR: [-0.02, -0.4, 0], spine: [-0.08, -0.04, 0], chest: [-0.2, -0.1, 0], head: [0.18, 0.34, -0.1], R: [0.04, -0.08, 0.3], dR: [0.3, 0.34, 0.9] }, { u: 1.36, ...AIMED, hip: [0, -0.5, -0.04], spine: [0.08, 0.04, 0], chest: [0.02, 0, 0], head: [0, 0.26, -0.16], R: [0.06, -0.24, 0.5], dR: [0.2, -0.02, 0.98] }, { u: 1.56, ...AIMED, hip: [0, -0.45, -0.02], head: [-0.14, 0.28, -0.05] }];
const MARK: Key[] = over(AIM.filter((k) => k.u !== 1.36), KICK, [
  { u: 0.2, two: 1, hip: [0, -0.34, 0.06], hipR: [0.16, -0.3, 0.04], spine: [0.18, 0.04, 0], chest: [0.12, 0, 0], head: [-0.14, 0.2, -0.06], R: [0.0, -0.32, 0.56], dR: [0.18, 0.0, 0.98], fR: [-0.05, 0.03, -0.46, 1.1], fL: [0.1, 0, 0.34] }, { u: 0.4, ...AIMED, two: 0, L: [0.06, 0.02, 0.6], dL: [-0.4, 0.6, 0.6], head: [-0.02, 0.24, -0.1] }, { u: 0.5, ...AIMED, two: 0, L: [0.1, 0.06, 0.62], dL: [-0.1, 0.8, 0.6], head: [0, 0.24, -0.16] }, { u: 0.6, ...AIMED, hip: [0, -0.47, 0.01] }, { u: 0.72, ...AIMED, hip: [0, -0.46, 0], spine: [0.08, 0.06, 0], chest: [0.02, 0.02, 0], head: [-0.02, 0.24, -0.22] }, { u: 0.86, ...AIMED, hip: [0, -0.49, 0.01], spine: [0.12, 0.06, 0], chest: [0.08, 0.02, 0], head: [-0.06, 0.24, -0.26] },
]);
const RELOAD: Key[] = over(SNAP.filter((k) => k.u !== 1.36), KICK, [{ u: 0.36, ...AIMED, two: 0, L: [0.02, -0.4, 0.44], chest: [0.12, 0.06, 0], head: [0.26, 0.2, 0], dR: [0.27, -0.16, 0.95] }, { u: 0.44, ...AIMED, two: 0, hip: [0, -0.44, -0.08], L: [0.2, -0.3, 0.0], chest: [-0.12, 0.26, 0], head: [0.1, 0.16, 0], dR: [0.27, -0.16, 0.95] }]);
/** Fächer im Stehen: Die Beine bleiben hoch, der Oberkörper fährt, jeder Bolzen stößt sie ein Stück zurück */
const SPRAY: Key[] = over(FAN.map(({ hip, fR, fL, ...k }) => ({ ...k, ...(hip ? { hip: [hip[0], hip[1] * 0.4, hip[2]] as [number, number, number] } : {}), ...(fR ? { fR: [-0.09, 0, -0.26, 0.15] } : {}), ...(fL ? { fL: [0.09, 0, 0.24] } : {}) })), [
  { u: 0.2, two: 1, hip: [0.03, -0.07, 0.02], hipR: [0.05, -0.06, 0.03], spine: [0.1, 0.05, 0], chest: [0.06, 0.08, 0], head: [-0.08, 0, 0], R: [-0.14, -0.5, 0.5], dR: [0.3, 0.1, 0.95] }, { u: 0.66, two: 1, hipR: [0.07, -0.5, 0], spine: [0.09, -0.18, 0], chest: [0.02, -0.24, 0], head: [-0.06, 0.7, 0] },
  { u: 1.64, two: 1, hip: [0.02, -0.12, -0.06], hipR: [0.0, 0.36, 0], spine: [0.0, 0.18, 0], chest: [-0.1, 0.24, 0], head: [-0.02, -0.6, 0], R: [-0.08, -0.3, 0.44], dR: [0.3, 0.44, 0.86] },
]);
/** Rückstoß in schneller Folge */ const rattle = (p: Float32Array, t: number, u: number) => { const k = bell(u, 1.04, 1.08, 1.36, 1.5); if (k > 0) { const a = Math.max(0, Math.sin(t * 75)); p[C.R + 2]! -= 0.06 * a * k; p[C.chest]! -= 0.05 * a * k; p[C.head]! += 0.05 * a * k; p[C.hip + 2]! -= 0.02 * a * k; } };
const RAMMER: Key[] = over(BUTT, [
  { u: 0.2, two: 1, hip: [0, -0.1, 0.04], hipR: [0.08, -0.1, 0], spine: [0.12, 0, 0], chest: [0.06, 0, 0], head: [-0.12, 0.05, 0], R: [-0.16, -0.5, 0.5], dR: [0.3, 0.3, 0.9] }, { u: 0.66, two: 0, hip: [-0.02, -0.18, -0.12], hipR: [0.06, -0.56, 0], spine: [0.08, -0.28, 0], chest: [0, -0.38, 0], head: [-0.08, 0.92, 0], R: [-0.62, 0.0, 0.1], dR: [-0.5, 0.8, -0.3], L: [0.24, -0.2, 0.7], fR: [-0.08, 0, -0.36, 0.1], fL: [0.08, 0, 0.14] }, { u: 0.86, fL: [0.08, 0.13, 0.12, -0.2] }, { u: 0.98, R: [-0.5, -0.16, 0.5], dR: [-0.6, 0.5, -0.6] },
  { u: 1.68, two: 0, hip: [0.02, -0.2, 0.2], hipR: [0.14, 0.36, 0], spine: [0.12, 0.18, 0], chest: [0.06, 0.26, 0], head: [-0.26, -0.5, 0], R: [-0.02, -0.16, 0.74], dR: [-0.7, 0.36, -0.5], fR: [-0.08, 0, -0.52, 0.6], fL: [0.1, 0, 0.5] },
]);
/** Versteck: Sie hasst es, wenn jemand so nah ist, und schlägt den Kolben aus der ganzen Drehung */
const WHEEL: Key[] = over(RAMMER, [{ u: 0.5, root: [0, 0, 0, 0, 0] }, { u: 0.66, root: [-0.3, 0, 0, 0, 0] }, { u: 0.86, root: [Math.PI, 0, 0, 0.03, 0], hip: [0, -0.1, -0.06], fR: [-0.08, 0.06, 0.0, 0.4], fL: [0.08, 0.05, 0.05, 0.3] }, { u: 1.05, root: [Math.PI * 2, 0, 0, 0, 0] }, { u: 3, root: [Math.PI * 2, 0, 0, 0, 0] }]);
/** kniet, die Armbrust steht mit dem Steigbügel am Boden */
const CRANK: Omit<Key, 'u'> = { two: 0, hip: [0, -0.48, -0.02], hipR: [0.18, 0, 0], spine: [0.24, 0, 0], chest: [0.16, 0, 0], head: [0.12, 0, 0], R: [0.02, -0.32, 0.56], dR: [0.05, -0.86, 0.5], L: [0.02, -0.12, 0.56], dL: [-0.6, 0.1, 0.7], fR: [-0.08, 0.03, -0.52, 1.35], fL: [0.12, 0, 0.36] };
const KNEEL: Omit<Key, 'u'> = { hip: [0, -0.56, -0.02], hipR: [0.12, 0, 0], spine: [0.26, 0, 0.02], chest: [0.22, 0, 0.03], head: [0.34, 0, 0.04], two: 0, fR: [-0.08, 0.02, -0.5, 1.35], fL: [0.1, 0.02, -0.44, 1.35] };
const STEADY = { waves: 1.2, ring: 0.16 } as const, SHOT = { ring: 0, creep: 0, chain: 0 } as const, aim = hit(MARK, 0.5, SHOT, { gaze: 0, add: jar(0.03), swing: 0.085, follow: 0.13 }), butt = hit(RAMMER, 0.65, { ...STEADY, rest: 1.68 }, { swing: 0.14 }), call = deed(CALL, { ring: 0.1 });
export const WATCHER_CLIPS: ClipSet = {
  ...heavyClips({ roarR: [-0.4, 0.3, 0.5], roarD: [0, 0.95, 0.3], roarL: [0.7, 0.3, 0.3] }), bow: aim, throw: aim, heavy: butt, attack1: butt, attack2: butt, attack3: butt, thrust: butt, sweep: butt, slam: butt, summon: call, shout: call, roar: call,
  leap: hit(SHIFT, 0, { feet: 'raw', ring: 0.2, rest: 2.1, waves: 1.2, chain: 0.4 }, { sustain: true, gaze: 0, swing: 0.1, follow: 0.11 }),
  // Nachladen (5 s): Bügel auf den Boden, kurbeln, Bolzen auflegen, wieder hoch
  interact: { o: { phased: false, dur: 5, fix: true, fullBody: true, blend: 0.2, add: (p, t, u) => { const k = bell(u, 0.1, 0.15, 0.76, 0.82), a = t * 7; p[C.L + 1]! += 0.17 * Math.sin(a) * k; p[C.L + 2]! += 0.12 * Math.cos(a) * k; p[C.chest]! += 0.05 * Math.sin(a) * k; p[C.head]! += 0.03 * Math.sin(a) * k; const l = bell(u, 0.42, 0.46, 0.54, 0.58); p[C.head]! -= 0.44 * l; p[C.head + 1]! += 0.3 * l; } }, k: seen([ // sieht einmal gehetzt auf
    { u: 0.07, two: 0.5, hip: [0, -0.2, 0], hipR: [0.1, 0, 0], spine: [0.14, 0, 0], head: [0.2, 0, 0], R: [0, -0.4, 0.5], dR: [0.1, -0.3, 0.95], fR: [-0.06, 0.02, -0.4, 0.8], fL: [0.1, 0, 0.3] }, { u: 0.13, ...CRANK }, { u: 0.77, ...CRANK }, { u: 0.83, ...CRANK, L: [0.4, -0.8, 0.1], head: [0.2, 0.5, 0] }, { u: 0.89, ...CRANK, L: [0.02, -0.1, 0.6], head: [0.2, 0, 0] }, { u: 1, two: 1, hip: [0, -0.06, 0], hipR: [0.02, -0.2, 0], spine: [0.04, 0.05, 0], chest: [0.02, 0.07, 0], head: [-0.04, 0.12, 0], R: [-0.14, -0.6, 0.46], dR: [0.42, 0.3, 0.86], fR: [-0.03, 0, -0.14], fL: [0.03, 0, 0.14] } ]) },
  // Taumeln: sackt auf ein Knie, stützt sich auf die Armbrust wie auf eine Krücke
  stagger: flow({ o: { phased: false, dur: 0.9, fix: true, hold: true, fullBody: true, blend: 0.06, add: (p, t) => { const k = ramp(t, 0.6, 1); pant(p, t, k, 3.6); p[C.head + 1]! += 0.25 * Math.sin(t * 2.6) * k; } }, k: seen([
    { u: 0.16, two: 0, hip: [0.04, -0.06, -0.2], hipR: [-0.24, 0.2, 0.05], spine: [-0.12, 0.1, 0.03], chest: [-0.18, 0.1, 0.06], head: [0.3, -0.1, 0.1], R: [-0.6, 0.1, 0.4], dR: [-0.4, 0.7, 0.5], L: [0.8, 0.1, 0.2], fR: [-0.08, 0, -0.36, 0.3], fL: [0.1, 0.04, 0.2, -0.3] },
    { u: 0.55, two: 0, hip: [0, -0.52, 0.02], hipR: [0.3, 0, 0], spine: [0.34, 0, 0], chest: [0.24, 0, 0], head: [0.24, 0, 0.1], R: [-0.24, -0.3, 0.66], dR: [0.12, -0.12, 1], L: [0.44, -0.7, 0.3], fR: [-0.08, 0.03, -0.54, 1.35], fL: [0.12, 0, 0.3] }, { u: 1, two: 0, hip: [0, -0.5, 0], hipR: [0.26, 0, 0], spine: [0.32, 0, 0], chest: [0.22, 0, 0], head: [0.16, 0, 0.08], R: [-0.24, -0.3, 0.66], dR: [0.12, -0.12, 1], L: [0.4, -0.72, 0.34], fR: [-0.08, 0.03, -0.54, 1.35], fL: [0.12, 0, 0.3] } ]) }),
  // Tod: legt die Armbrust ab, nimmt die Hand an die Stirn, als suchte sie noch einmal den Horizont ab, und senkt sie
  death: flow({ o: { phased: false, dur: 3.4, fix: true, hold: true, fullBody: true, blend: 0.08, add: (p, t, u) => pant(p, t, 0.7 * (1 - ramp(u, 0.5, 0.9))) }, k: seen([
    { u: 0.08, two: 0, hip: [0, -0.06, -0.14], hipR: [-0.18, 0.1, 0.03], spine: [-0.12, 0, 0], chest: [-0.16, 0, 0.04], head: [0.24, 0, 0], R: [-0.5, -0.2, 0.4], dR: [-0.2, 0.4, 0.9], L: [0.7, -0.1, 0.3], fR: [-0.08, 0, -0.32, 0.3], fL: [0.1, 0, 0.12] }, { u: 0.28, ...KNEEL, R: [-0.3, -0.5, 0.6], dR: [0, -0.2, 0.97], L: [0.44, -0.6, 0.4] },
    { u: 0.44, ...KNEEL, R: [-0.36, -0.76, 0.5], dR: [-0.4, -0.3, 0.86], L: [-0.06, 0.32, 0.5], dL: [-0.8, 0.4, 0.2], head: [-0.2, 0.2, 0], spine: [0.1, 0, 0], chest: [0.02, 0, 0] }, { u: 0.62, ...KNEEL, R: [-0.36, -0.76, 0.5], dR: [-0.4, -0.3, 0.86], L: [-0.06, 0.34, 0.5], dL: [-0.8, 0.4, 0.2], head: [-0.2, -0.3, 0], spine: [0.1, 0, 0], chest: [0.02, 0, 0] },
    { u: 1, ...KNEEL, hip: [0, -0.62, -0.06], spine: [0.36, 0, 0.03], chest: [0.36, 0, 0.05], head: [0.5, 0.1, 0.12], R: [-0.36, -0.74, 0.46], dR: [-0.4, -0.3, 0.86], L: [0.3, -0.78, 0.44], dL: [0, 0, 1] } ]) }),
};
export const WATCHER_MOVES: MoveSet = {
  tw_snap: hit(RELOAD, 0.5, SHOT, { gaze: 0, add: jar(0.03), swing: 0.085, follow: 0.13 }), tw_volley: hit(SPRAY, 0.5, { ...STEADY, chain: 0.6, feet: 'raw' }, { gaze: 0.4, add: rattle }), 'tw_volley@2': hit(wilder(SPRAY, { twist: 1.22, hip: 1.6, bend: 1, arms: 1 }), 0.6, { ...STEADY, chain: 0.6, feet: 'raw' }, { gaze: 0.4, add: rattle, follow: 0.2 }), 'tw_butt@2': hit(WHEEL, 0.75, { ...STEADY, rest: 1.68 }, { swing: 0.19, gaze: 0.2 }),
  // Auftritt: liegt schon im Anschlag, schwenkt suchend, findet die Helden, erhebt sich
  intro: flow({ o: { phased: false, dur: 2.6, fullBody: true, blend: 0.01 }, k: seen([ { u: 0, ...AIMED, hipR: [0.06, -0.9, 0], fR: [-0.06, 0.03, -0.52, 1.35], fL: [0.1, 0, 0.34] }, { u: 0.26, ...AIMED, hipR: [0.06, -0.1, 0] }, { u: 0.36, ...AIMED, hipR: [0.06, -0.12, 0] }, { u: 0.5, ...AIMED, hipR: [0.06, -0.34, 0] }, { u: 0.6, ...AIMED, head: [-0.2, 0.3, 0] }, { u: 0.8, two: 1, hip: [0, 0, 0], hipR: [0, -0.2, 0], spine: [0, 0, 0], chest: [-0.06, 0, 0], head: [-0.06, 0.1, 0], R: [-0.24, -0.2, 0.5], dR: [0.1, 0.9, 0.4], fR: [-0.03, 0, -0.12], fL: [0.03, 0, 0.14] }, { u: 0.97, two: 1, hip: [0, -0.04, 0], hipR: [0.02, -0.26, 0], spine: [0.04, 0.05, 0], chest: [0.02, 0.07, 0], head: [-0.02, 0.12, 0], R: [-0.14, -0.6, 0.46], dR: [0.42, 0.3, 0.86] } ]) }),
  // Wandlung: Visier herunter (0,45 s), Rohr heraus (0,9 s), mit einem Ruck springt das zweite Bogenpaar auf (1,5 s), Anschlag zur Probe
  phase: flow({ o: { phased: false, dur: 3.2, fullBody: true, blend: 0.18, add: (p, t) => { if (t > 1.5) jar(0.08, 0)(p, t, (t - 1.5) * 1.4); tremble(p, t, 0.8 * bell(t, 1.1, 1.3, 1.48, 1.55)); } }, k: seen([
    { u: 0.09, two: 0, hip: [0, -0.16, -0.06], hipR: [0.06, 0, 0], spine: [0.14, 0, 0], chest: [0.1, 0, 0], head: [0.24, 0, 0], L: [0.0, 0.44, 0.4], dL: [-0.5, 0.8, 0.2], R: [-0.3, -0.6, 0.4], dR: [-0.1, 0.4, 0.9] }, { u: 0.15, L: [0.0, 0.2, 0.46], head: [-0.06, 0, 0] }, { u: 0.25, two: 0, hip: [0, -0.1, 0], R: [-0.14, -0.3, 0.52], dR: [0.2, 0.3, 0.93], L: [0.04, -0.2, 0.56], head: [0.16, 0, 0] }, { u: 0.33, L: [0.1, -0.12, 0.84], head: [0.1, 0, 0] },
    { u: 0.42, two: 1, hip: [0, -0.28, 0], hipR: [0.12, 0, 0], spine: [0.2, 0, 0], chest: [0.16, 0, 0], head: [0.1, 0, 0], R: [-0.06, -0.5, 0.4], dR: [0.1, 0.6, 0.8] }, { u: 0.48, two: 1, hip: [0, 0.03, 0], hipR: [-0.04, 0, 0], spine: [-0.08, 0, 0], chest: [-0.14, 0, 0], head: [-0.1, 0, 0], R: [-0.1, 0.1, 0.62], dR: [0.05, 0.8, 0.6] }, { u: 0.66, two: 1, hip: [0, -0.02, 0], chest: [-0.1, 0, 0], R: [-0.1, 0.04, 0.62], dR: [0.05, 0.8, 0.6] }, { u: 0.78, two: 1, hip: [0, -0.18, 0.04], hipR: [0.08, -0.3, 0], spine: [0.1, 0.05, 0], chest: [0.04, 0.05, 0], head: [-0.06, 0.24, -0.16], R: [0.06, -0.2, 0.56], dR: [0.2, 0, 0.98], fR: [-0.08, 0, -0.3], fL: [0.08, 0, 0.24] }, { u: 0.88, R: [0.06, -0.2, 0.56], dR: [0.2, 0, 0.98], hip: [0, -0.18, 0.04] }, { u: 0.98, two: 1, hip: [0, -0.06, 0], hipR: [0.02, -0.26, 0], spine: [0.04, 0.05, 0], chest: [0.02, 0.07, 0], head: [-0.02, 0.12, 0], R: [-0.14, -0.6, 0.46], dR: [0.42, 0.3, 0.86] } ]) }),
};
/** Dreibein gespreizt 0..1 */
export const legsOut = (clip: string, act: string, u: number, t: number) => (act === 'intro' ? 1 - ramp(t, 1.5, 1.7) : clip === 'bow' && !act.endsWith('_volley') ? (act.endsWith('_snap') ? 1 - ramp(u, 2.3, 2.6) : bell(u, 0.1, 0.24, 2.3, 2.6)) : 0);
/** Sehne: 0 gespannt, 1 vorn */
export const stringAt = (clip: string, act: string, u: number, t: number) => (clip === 'interact' ? 1 - ramp(t, 0.6, 3.9) : clip === 'bow' ? (act.endsWith('_snap') ? (u < 0.2 ? 1 : u < 0.4 ? 1 - ramp(u, 0.26, 0.4) : u >= 1.05 && u < 2.7 ? 1 : 0) : u >= 1.05 && u < 2.7 ? 1 : 0) : 0);
/** Bolzen auf der Bahn */
export const boltOn = (clip: string, act: string, u: number, t: number) => (clip === 'interact' ? ramp(t, 4.3, 4.45) : clip === 'bow' ? (act.endsWith('_snap') && u < 0.55 ? ramp(u, 0.46, 0.54) : u < 1.05 ? 1 : ramp(u, 2.72, 2.9)) : 1);

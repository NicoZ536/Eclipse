/** Bewegungen Bodos: langsam, aus dem Kreuz. Die Ketten hängen an beiden Fäusten; ihre Bahn steht je Bewegung in `chainAt`. Berührung bei u = 1,06, das doppelte Aufschlagen erst bei u = 2. */
import { C, type Key } from '../anim/pose';
import type { ClipSet, MoveSet } from '../anim/clips';
import { heavyClips } from './bosses_b_clips';
import { lerp } from './bosses_b_parts';
import { bell, jar, pant, ramp, seen, tremble } from './captains_b_kit';
import { flow, force, hit, over } from './captains_force';

// Beide Ketten fahren von rechts hinten im weiten Kreis nach links
const SWING: Key[] = [
  { u: 0.45, two: 0, hip: [-0.04, -0.16, 0], hipR: [0.1, -0.4, 0], spine: [0.14, -0.26, 0], chest: [0.1, -0.34, 0.04], head: [-0.16, 0.6, 0], R: [-0.7, -0.3, -0.2], dR: [-0.8, -0.1, -0.5], L: [-0.3, -0.3, 0.6], dL: [-0.9, -0.1, 0.3], fR: [-0.12, 0, -0.2, 0, -0.3], fL: [0.12, 0, 0.2] },
  { u: 0.86, hip: [-0.08, -0.24, -0.06], hipR: [0.1, -0.7, 0.04], spine: [0.14, -0.4, 0], chest: [0.08, -0.52, 0.06], head: [-0.14, 1.0, 0], R: [-0.74, -0.1, -0.4], dR: [-0.6, 0, -0.8], L: [-0.4, -0.14, 0.56], dL: [-0.95, 0, -0.1], fR: [-0.14, 0, -0.26, 0, -0.4], fL: [0.14, 0.04, 0.16, -0.1] },
  { u: 1.06, two: 0, hip: [0.02, -0.26, 0.1], hipR: [0.14, 0.2, 0], spine: [0.16, 0.1, 0], chest: [0.12, 0.12, 0], head: [-0.24, -0.2, 0], R: [-0.24, -0.24, 0.84], dR: [0.1, -0.1, 0.98], L: [0.24, -0.3, 0.78], dL: [0.3, -0.1, 0.95], fR: [-0.14, 0, -0.28, 0.4], fL: [0.16, 0, 0.32] },
  { u: 1.42, hip: [0.08, -0.22, 0.08], hipR: [0.08, 0.6, 0], spine: [0.12, 0.36, 0], chest: [0.06, 0.46, -0.05], head: [-0.16, -0.9, 0], R: [0.42, -0.14, 0.6], dR: [0.9, 0, 0.2], L: [0.8, -0.1, 0.1], dL: [0.9, 0, -0.3], fR: [-0.14, 0, -0.26, 0.6], fL: [0.16, 0, 0.32] },
  { u: 1.8, hip: [0.08, -0.2, 0.08], hipR: [0.08, 0.5, 0], R: [0.4, -0.3, 0.6], dR: [0.8, -0.4, 0.4], L: [0.7, -0.4, 0.2], spine: [0.14, 0.3, 0], chest: [0.1, 0.36, 0], head: [-0.2, -0.7, 0] }, { u: 2.5, two: 0, hip: [0, -0.14, 0], hipR: [0.08, 0, 0], R: [-0.34, -0.7, 0.36], dR: [0, -0.7, 0.7], L: [0.38, -0.7, 0.3], dL: [0, -0.7, 0.7] },
];
// Beide Ketten: kreisen über dem Kopf, während die Bahnen warnen, und schlagen am Ende zugleich auf
const LASH: Key[] = [
  { u: 0.5, two: 0, hip: [0, -0.24, -0.04], hipR: [0.2, 0, 0], spine: [0.22, 0, 0], chest: [0.18, 0, 0], head: [-0.2, 0, 0], R: [-0.6, -0.7, -0.2], dR: [-0.2, -0.4, -0.8], L: [0.6, -0.7, -0.2], dL: [0.2, -0.4, -0.8], fR: [-0.16, 0, -0.16], fL: [0.16, 0, 0.18] },
  { u: 1.06, hip: [0, 0.0, -0.04], hipR: [-0.08, 0, 0], spine: [-0.1, 0, 0], chest: [-0.18, 0, 0], head: [0.05, 0, 0], R: [-0.5, 0.74, 0.3], dR: [-0.2, 0.9, 0.2], L: [0.5, 0.74, 0.3], dL: [0.2, 0.9, 0.2] },
  { u: 1.7, hip: [0, 0.05, -0.12], hipR: [-0.16, 0, 0], spine: [-0.18, 0, 0], chest: [-0.28, 0, 0], head: [0.2, 0, 0], R: [-0.44, 0.84, 0.0], dR: [0, 0.4, -0.9], L: [0.44, 0.84, 0.0], dL: [0, 0.4, -0.9], fR: [-0.16, 0, -0.2, 0.4], fL: [0.16, 0, 0.14, 0.3] },
  { u: 2.0, two: 0, hip: [0, -0.34, 0.14], hipR: [0.36, 0, 0], spine: [0.32, 0, 0], chest: [0.26, 0, 0], head: [-0.6, 0, 0], R: [-0.36, -0.36, 0.84], dR: [0, -0.4, 0.92], L: [0.36, -0.36, 0.84], dL: [0, -0.4, 0.92], fR: [-0.18, 0, -0.26, 0.4], fL: [0.18, 0, 0.32] },
  { u: 2.4, hip: [0, -0.36, 0.12], hipR: [0.34, 0, 0], spine: [0.32, 0, 0], chest: [0.24, 0, 0], head: [-0.5, 0, 0], R: [-0.36, -0.5, 0.76], L: [0.36, -0.5, 0.76], fR: [-0.18, 0, -0.26, 0.4], fL: [0.18, 0, 0.32] },
];
// Zusammenketten: wirft beide Enden aus den Fäusten nach vorn auseinander
const SHACKLE: Key[] = [
  { u: 0.45, two: 0, hip: [0, -0.18, -0.04], hipR: [0.1, 0, 0], spine: [0.2, 0, 0], chest: [0.16, 0, 0], head: [0, 0, 0], R: [0.05, -0.5, 0.56], dR: [0.7, 0, 0.6], L: [-0.05, -0.36, 0.6], dL: [-0.7, 0, 0.6], fR: [-0.14, 0, -0.14], fL: [0.14, 0, 0.16] },
  { u: 0.86, hip: [0, -0.26, -0.12], hipR: [-0.02, 0, 0], spine: [-0.06, 0, 0], chest: [-0.2, 0, 0], head: [-0.1, 0, 0], R: [-0.74, -0.2, -0.36], dR: [-0.6, 0.2, -0.7], L: [0.74, -0.2, -0.36], dL: [0.6, 0.2, -0.7] },
  { u: 1.06, two: 0, hip: [0, -0.2, 0.2], hipR: [0.22, 0, 0], spine: [0.2, 0, 0], chest: [0.16, 0, 0], head: [-0.44, 0, 0], R: [-0.36, 0.0, 0.92], dR: [-0.3, 0.1, 0.95], L: [0.36, 0.0, 0.92], dL: [0.3, 0.1, 0.95], fR: [-0.14, 0, -0.44, 0.7], fL: [0.16, 0, 0.42] },
  { u: 1.5, hip: [0, -0.2, 0.22], R: [-0.3, 0.06, 0.94], L: [0.3, 0.06, 0.94], chest: [0.2, 0, 0], fR: [-0.14, 0, -0.44, 0.8], fL: [0.16, 0, 0.42] }, { u: 2.5, two: 0, hip: [0, -0.12, 0], R: [-0.34, -0.7, 0.4], dR: [0, -0.6, 0.8], L: [0.36, -0.7, 0.36], dL: [0, -0.6, 0.8] },
];
// Einholen: rechte Kette schießt gerade hinaus, dann reißt er sie mit beiden Fäusten zu sich
const HAUL: Key[] = [
  { u: 0.45, two: 0, hip: [0, -0.18, -0.06], hipR: [0.08, -0.4, 0], spine: [0.12, -0.2, 0], chest: [0.04, -0.26, 0], head: [-0.14, 0.6, 0], R: [-0.7, -0.1, -0.2], dR: [-0.3, 0.2, -0.9], L: [0.3, -0.2, 0.7], fR: [-0.12, 0, -0.3, 0, -0.3], fL: [0.14, 0, 0.2] },
  { u: 0.86, hip: [-0.02, -0.26, -0.2], hipR: [0.02, -0.7, 0], spine: [0.06, -0.36, 0], chest: [-0.06, -0.46, 0], head: [-0.05, 1.1, 0], R: [-0.7, 0.1, -0.5], dR: [-0.2, 0.3, -0.92], L: [0.24, -0.1, 0.8], fR: [-0.14, 0, -0.42, 0, -0.4], fL: [0.14, 0.05, 0.1, -0.2] },
  { u: 1.06, two: 0, hip: [0, -0.28, 0.24], hipR: [0.24, 0.3, 0], spine: [0.18, 0.2, 0], chest: [0.12, 0.26, 0], head: [-0.4, -0.5, 0], R: [-0.14, -0.1, 0.98], dR: [0, -0.02, 1], L: [0.6, -0.5, -0.1], fR: [-0.14, 0, -0.5, 0.8], fL: [0.16, 0, 0.5] },
  { u: 1.34, hip: [0, -0.28, 0.24], hipR: [0.24, 0.3, 0], R: [-0.12, -0.06, 0.98], L: [0.1, -0.2, 0.8], chest: [0.1, 0.2, 0], fR: [-0.14, 0, -0.5, 0.8], fL: [0.16, 0, 0.5] },
  { u: 1.75, hip: [0, -0.34, -0.26], hipR: [-0.24, -0.3, 0], spine: [-0.1, -0.1, 0], chest: [-0.1, -0.2, 0], head: [0, 0.3, 0], R: [-0.4, -0.4, 0.14], dR: [0.1, 0, 0.98], L: [0.1, -0.34, 0.5], dL: [0, 0, 1], fR: [-0.14, 0, -0.4], fL: [0.16, 0, 0.36, -0.3] }, { u: 2.6, two: 0, hip: [0, -0.12, 0], hipR: [0.06, 0, 0], R: [-0.36, -0.7, 0.34], dR: [0, -0.7, 0.7], L: [0.36, -0.7, 0.3] },
];
// Losrennen: Kopf und Joch voran, die Ketten schleifen hinterher
const RUSH: Key[] = [
  { u: 0.5, two: 0, hip: [0, -0.3, -0.1], hipR: [0.3, 0, 0], spine: [0.26, 0, 0], chest: [0.1, 0, 0], head: [-0.4, 0, 0], R: [-0.5, -0.7, -0.1], dR: [0, -0.5, -0.8], L: [0.5, -0.7, -0.1], dL: [0, -0.5, -0.8], fR: [-0.12, 0, -0.36, 0.5], fL: [0.12, 0, 0.2] },
  { u: 0.86, hip: [0, -0.38, -0.2], hipR: [0.36, 0, 0], spine: [0.3, 0, 0], chest: [0.1, 0, 0], head: [-0.5, 0, 0], fR: [-0.12, 0, -0.44, 0.7], fL: [0.12, 0, 0.16] }, { u: 1.08, two: 0, hip: [0, -0.2, 0.2], hipR: [0.56, 0, 0], spine: [0.3, 0, 0], chest: [0.06, 0, 0], head: [-0.5, 0, 0], R: [-0.6, -0.5, -0.4], dR: [-0.1, -0.2, -0.9], L: [0.6, -0.5, -0.4], dL: [0.1, -0.2, -0.9] },
  { u: 1.95, hip: [0, -0.2, 0.2], hipR: [0.56, 0, 0], spine: [0.3, 0, 0], chest: [0.06, 0, 0], head: [-0.5, 0, 0], R: [-0.6, -0.5, -0.4], dR: [-0.1, -0.2, -0.9], L: [0.6, -0.5, -0.4], dL: [0.1, -0.2, -0.9] }, { u: 2.3, two: 0, hip: [0, -0.3, -0.14], hipR: [0.04, 0, 0], spine: [0.1, 0, 0], chest: [0.1, 0, 0], head: [-0.2, 0, 0], R: [-0.7, -0.3, 0.2], L: [0.7, -0.3, 0.2], fR: [-0.16, 0, -0.2], fL: [0.16, 0, 0.4, -0.2] },
];
const STOMP: Key[] = [
  { u: 0.45, two: 0, hip: [0.08, -0.12, 0], hipR: [0, 0, -0.08], spine: [0.06, 0, 0], chest: [0, 0, 0], head: [-0.1, 0, 0], R: [-0.6, -0.4, 0.3], dR: [-0.3, -0.6, 0.6], L: [0.6, -0.4, 0.3], dL: [0.3, -0.6, 0.6], fR: [-0.1, 0.14, 0.1, 0], fL: [0.1, 0, 0] },
  { u: 0.86, hip: [0.14, -0.04, -0.08], hipR: [-0.14, 0, -0.14], spine: [-0.08, 0, 0], chest: [-0.12, 0, 0], head: [0.05, 0, 0], R: [-0.76, 0.2, 0.2], L: [0.76, 0.2, 0.2], fR: [-0.1, 0.56, 0.4, -0.2], fL: [0.08, 0, 0] },
  { u: 1.06, two: 0, hip: [-0.02, -0.38, 0.06], hipR: [0.3, 0, 0.03], spine: [0.26, 0, 0], chest: [0.2, 0, 0], head: [-0.46, 0, 0], R: [-0.6, -0.76, 0.3], dR: [-0.2, -0.7, 0.6], L: [0.6, -0.76, 0.3], dL: [0.2, -0.7, 0.6], fR: [-0.14, 0, 0.3], fL: [0.16, 0, -0.2, 0.3] },
  { u: 1.9, hip: [-0.02, -0.36, 0.06], hipR: [0.28, 0, 0.03], spine: [0.26, 0, 0], chest: [0.2, 0, 0], head: [-0.4, 0, 0], R: [-0.6, -0.74, 0.3], L: [0.6, -0.74, 0.3], fR: [-0.14, 0, 0.3], fL: [0.16, 0, -0.2, 0.3] }, { u: 2.6, two: 0, hip: [0, -0.12, 0], fR: [-0.1, 0, -0.04], fL: [0.1, 0, 0.1] },
];
// Bodo zieht seit Jahren: Jede Bewegung beginnt mit einem Schritt gegen die Last, dann erst kommt die Kette nach und schleppt ihn weiter
const HEAVE: Key[] = over(SWING, [
  { u: 0.2, hip: [0.07, -0.18, -0.02], hipR: [0.12, 0.3, 0.05], spine: [0.2, 0.16, 0.03], chest: [0.14, 0.22, 0], head: [-0.24, -0.3, 0], R: [-0.2, -0.6, 0.6], dR: [0.2, -0.5, 0.8], L: [0.6, -0.56, 0.3], fR: [-0.12, 0, -0.1], fL: [0.12, 0, 0.12] },
  { u: 0.66, hip: [-0.08, -0.2, -0.05], hipR: [0.1, -0.6, 0.04], spine: [0.14, -0.36, 0], chest: [0.08, -0.46, 0.06], head: [-0.14, 0.9, 0], R: [-0.76, -0.14, -0.3], L: [-0.36, -0.2, 0.58], fR: [-0.14, 0, -0.26, 0, -0.4], fL: [0.14, 0, 0.2] }, { u: 0.86, fL: [0.14, 0.12, 0.16, -0.15] }, { u: 0.98, R: [-0.72, -0.24, 0.3], dR: [-0.9, -0.1, 0.4], L: [-0.16, -0.26, 0.76], dL: [-0.6, -0.1, 0.8] },
  // Die Kette hört nicht auf, wo er aufhören will
  { u: 1.72, hip: [0.12, -0.26, 0.06], hipR: [0.1, 0.66, 0.06], spine: [0.14, 0.4, 0.04], chest: [0.08, 0.5, -0.06], head: [-0.16, -0.96, 0.05], R: [0.5, -0.24, 0.5], dR: [0.95, -0.1, 0], L: [0.84, -0.2, -0.1], dL: [0.8, -0.2, -0.5], fR: [-0.08, 0, 0.06, 0.2, 0.2], fL: [0.18, 0, 0.32, 0, 0.3] },
  { u: 2.1, hip: [0.04, -0.28, 0.04], hipR: [0.14, 0.2, 0], spine: [0.24, 0.1, 0], chest: [0.2, 0.12, 0], head: [-0.2, -0.3, 0], R: [-0.1, -0.7, 0.5], dR: [0.3, -0.7, 0.6], L: [0.5, -0.7, 0.2], dL: [0.2, -0.8, 0.4] },
]);
/** Versteck: Das Joch ist ab, er dreht sich ganz mit den Ketten */
const CAROUSEL: Key[] = over(HEAVE, [{ u: 1.2, root: [0, 0, 0, 0, 0] }, { u: 1.5, hip: [0.04, -0.2, 0], hipR: [0.0, 0.4, 0], spine: [0.02, 0.2, 0], chest: [-0.06, 0.2, 0], head: [-0.1, -0.4, 0], root: [Math.PI, 0, 0, 0, 0], fR: [-0.14, 0.05, 0.08, 0.3], fL: [0.16, 0, 0.1] }, { u: 1.76, root: [Math.PI * 1.8, 0, 0, 0, 0], hipR: [0.06, 0.3, 0.05], spine: [0.1, 0.16, 0], chest: [0.04, 0.2, 0], fR: [-0.14, 0, -0.1], fL: [0.16, 0.05, 0.0, 0.3] }, { u: 1.95, root: [Math.PI * 2, 0, 0, 0, 0], fL: [0.16, 0, 0.26] }, { u: 3, root: [Math.PI * 2, 0, 0, 0, 0] }]);
// Beide Ketten: Der Leib kreist unter ihnen mit, bis er sie auf beide Bahnen niederreißt
const THRASH: Key[] = over(LASH, [
  { u: 0.24, hip: [0, -0.12, 0.04], hipR: [0.1, 0, 0], spine: [0.1, 0, 0], chest: [0.04, 0, 0], head: [-0.2, 0, 0], R: [-0.5, -0.5, 0.4], L: [0.5, -0.5, 0.4] }, { u: 0.78, hip: [0, -0.18, -0.02], hipR: [0.06, 0, 0], spine: [0.06, 0, 0], chest: [0, 0, 0], R: [-0.74, 0.1, -0.1], dR: [-0.5, 0.6, -0.3], L: [0.74, 0.1, -0.1], dL: [0.5, 0.6, -0.3] },
  { u: 1.3, hip: [0, 0.02, -0.04], hipR: [-0.1, 0, 0], R: [-0.5, 0.8, 0.2], L: [0.5, 0.8, 0.2] }, { u: 1.88, hip: [0, 0.0, 0.0], R: [-0.42, 0.7, 0.5], dR: [0, 0.8, 0.4], L: [0.42, 0.7, 0.5], dL: [0, 0.8, 0.4] },
  { u: 2.16, hip: [0, -0.46, 0.16], hipR: [0.44, 0, 0], spine: [0.38, 0, 0], chest: [0.3, 0, 0], head: [-0.66, 0, 0], R: [-0.36, -0.5, 0.8], L: [0.36, -0.5, 0.8], fR: [-0.18, 0, -0.26, 0.5], fL: [0.18, 0, 0.32] },
]);
/** Kreisen der Hüfte unter den kreisenden Ketten */ const stir = (p: Float32Array, t: number, u: number) => { const k = bell(u, 0.6, 1.0, 1.66, 1.84), a = t * 7.5; if (k > 0) { p[C.hip]! += 0.09 * Math.sin(a) * k; p[C.hip + 2]! += 0.06 * Math.cos(a) * k; p[C.hipR + 2]! -= 0.08 * Math.sin(a) * k; p[C.spine + 2]! -= 0.07 * Math.sin(a - 0.4) * k; p[C.chest + 1]! += 0.12 * Math.cos(a - 0.6) * k; p[C.head + 2]! += 0.08 * Math.sin(a - 0.9) * k; p[C.R]! += 0.14 * Math.sin(a) * k; p[C.R + 2]! += 0.16 * Math.cos(a) * k; p[C.L]! += 0.14 * Math.sin(a) * k; p[C.L + 2]! += 0.16 * Math.cos(a) * k; } jar(0.07, 2.0)(p, t, u); };
const BIND: Key[] = over(SHACKLE, [
  { u: 0.2, hip: [0, -0.22, 0.04], hipR: [0.2, 0, 0], spine: [0.28, 0, 0], chest: [0.24, 0, 0], head: [0.06, 0, 0], R: [-0.2, -0.76, 0.5], L: [0.2, -0.76, 0.5] }, { u: 0.45, R: [0.1, -0.3, 0.6], L: [-0.1, -0.2, 0.64], chest: [0.1, 0, 0], head: [-0.1, 0, 0] }, { u: 0.58, R: [-0.16, -0.24, 0.62], L: [0.16, -0.14, 0.64] }, { u: 0.66, R: [0.0, -0.24, 0.62], L: [0.0, -0.16, 0.64] },
  { u: 0.86, hip: [0, -0.3, -0.16], hipR: [-0.06, 0, 0], chest: [-0.26, 0, 0], fR: [-0.14, 0, -0.2, 0.2], fL: [0.14, 0.14, 0.1, -0.2] }, { u: 1.34, hip: [0, -0.32, 0.26], hipR: [0.34, 0, 0], spine: [0.28, 0, 0], chest: [0.26, 0, 0], head: [-0.6, 0, 0], R: [-0.5, -0.2, 0.86], L: [0.5, -0.2, 0.86] },
  // reißt sie stramm und nickt zufrieden
  { u: 1.86, hip: [0, -0.3, -0.06], hipR: [0.02, 0, 0], spine: [0.04, 0, 0], chest: [-0.1, 0, 0], head: [-0.2, 0, 0], R: [-0.7, -0.2, 0.4], dR: [-0.3, 0.1, 0.95], L: [0.7, -0.2, 0.4], dL: [0.3, 0.1, 0.95], fR: [-0.14, 0, -0.44, 0.2], fL: [0.16, 0, 0.42] }, { u: 2.1, head: [0.04, 0, 0] },
]);
// Einholen: wirft, hängt sich mit dem Rücken ins Seil und geht zwei Schritte zurück, wie all die Jahre
const REEL: Key[] = over(HAUL, [
  { u: 0.2, hip: [0, -0.2, 0.06], hipR: [0.16, 0.1, 0], spine: [0.24, 0, 0], chest: [0.18, 0.06, 0], head: [-0.3, -0.1, 0], R: [-0.4, -0.76, 0.3], L: [0.3, -0.6, 0.5] }, { u: 0.66, hip: [-0.02, -0.22, -0.14], hipR: [0.05, -0.56, 0], spine: [0.08, -0.28, 0], chest: [-0.02, -0.36, 0], head: [-0.1, 0.86, 0], R: [-0.74, 0.0, -0.36] }, { u: 0.86, fL: [0.14, 0.14, 0.12, -0.25] },
  { u: 1.5, hip: [0, -0.34, 0.1], hipR: [0.1, 0.1, 0], spine: [0.1, 0.05, 0], chest: [0.04, 0.06, 0], R: [-0.16, -0.16, 0.86], L: [0.06, -0.24, 0.8] }, { u: 1.75, hip: [0, -0.42, -0.34], hipR: [-0.34, -0.3, 0], fR: [-0.14, 0, -0.56, 0.1] }, { u: 2.05, hip: [0, -0.34, -0.3], hipR: [-0.2, 0.1, 0], spine: [-0.06, 0.05, 0], chest: [-0.06, 0.1, 0], R: [-0.2, -0.3, 0.6], L: [0.36, -0.4, 0.2], fR: [-0.14, 0, -0.56, 0.1], fL: [0.16, 0, -0.06, -0.1] },
]);
/** Stampfen: erst sammelt er sich auf dem Standbein, dann fällt der ganze Kerl auf die Ferse */
const TREAD: Key[] = over(STOMP, [
  { u: 0.2, hip: [-0.06, -0.2, 0], hipR: [0.12, 0, 0.06], spine: [0.2, 0, 0], chest: [0.16, 0, 0], head: [-0.2, 0, 0], R: [-0.5, -0.7, 0.2], L: [0.5, -0.7, 0.2], fR: [-0.1, 0, 0], fL: [0.1, 0, 0] }, { u: 0.66, hip: [0.12, -0.1, -0.06], hipR: [-0.08, 0, -0.12], R: [-0.72, 0.0, 0.24], L: [0.72, 0.0, 0.24], fR: [-0.1, 0.4, 0.3, -0.1], fL: [0.08, 0, 0] }, { u: 0.86, hip: [0.15, 0.0, -0.1], fR: [-0.1, 0.64, 0.42, -0.3], fL: [0.08, 0, 0, 0.2] }, { u: 0.99, hip: [0.08, -0.08, -0.02], fR: [-0.12, 0.44, 0.36, -0.2] },
  { u: 1.22, hip: [-0.04, -0.46, 0.08], hipR: [0.36, 0, 0.04], spine: [0.3, 0, 0], chest: [0.26, 0, 0], head: [-0.5, 0, 0] }, { u: 1.5, hip: [0, -0.36, 0.06], hipR: [0.26, 0, 0.02] },
]);
/** Er rennt, wie er gezogen hat: Schulter um Schulter, jeder Tritt ein Ruck */
const trudge = (p: Float32Array, t: number, u: number) => { const k = bell(u, 1.02, 1.14, 1.9, 2.04); if (k <= 0) return; const a = t * 10.5, s = Math.sin(a), q = Math.abs(s); p[C.hip + 1]! += (0.07 * q - 0.04) * k; p[C.hipR + 2]! += 0.1 * s * k; p[C.hipR + 1]! += 0.12 * s * k; p[C.chest + 1]! -= 0.2 * s * k; p[C.chest + 2]! -= 0.08 * s * k; p[C.spine]! += (0.06 - 0.1 * q) * k; p[C.head]! += (0.08 * q - 0.04) * k; p[C.head + 1]! += 0.1 * s * k; p[C.R + 1]! += 0.1 * Math.sin(a - 0.8) * k; p[C.L + 1]! -= 0.1 * Math.sin(a - 0.8) * k; };
/** rutscht auf den Fersen aus, die Ketten fahren ihm in den Rücken */
const HALT: Key[] = [{ u: 2.16, two: 0, hip: [0, -0.42, -0.24], hipR: [-0.2, 0, 0], spine: [-0.02, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], R: [-0.8, -0.1, 0.2], L: [0.8, -0.1, 0.2], fR: [-0.16, 0, 0.1, -0.2], fL: [0.16, 0, 0.44, -0.3] }, { u: 2.42, hip: [0, -0.28, 0.12], hipR: [0.26, 0, 0], spine: [0.28, 0, 0], chest: [0.22, 0, 0], head: [-0.2, 0, 0], R: [-0.6, -0.5, 0.5], L: [0.6, -0.5, 0.5], fR: [-0.16, 0, 0.1], fL: [0.16, 0, 0.3] }];
/** Längelang: auf Knie und Fäuste gefallen */
const DOWN: Omit<Key, 'u'> = { hip: [0, -0.52, -0.1], hipR: [0.9, 0, 0.03], spine: [0.24, 0, 0], chest: [0.06, 0, 0], head: [0.1, 0, 0.05], R: [-0.24, -0.76, 0.5], dR: [0.2, 0.1, 0.97], L: [0.26, -0.76, 0.46], dL: [-0.2, 0.1, 0.97], two: 0, fR: [-0.14, 0.02, -0.66, 1.4], fL: [0.16, 0.02, -0.6, 1.4] };
const KNEEL: Omit<Key, 'u'> = { hip: [0, -0.56, -0.04], hipR: [0.14, 0, 0], spine: [0.3, 0, 0.02], chest: [0.26, 0, 0.03], head: [0.3, 0, 0.04], two: 0, fR: [-0.14, 0.02, -0.5, 1.35], fL: [0.16, 0.02, -0.46, 1.35] };
const OX = { waves: 0.8, ring: 0.26 } as const, swing = hit(HEAVE, 0.9, { ...OX, rest: 1.72 }, { swing: 0.18, follow: 0.22 }), lash = hit(THRASH, 0, { ...OX, hits: [2.0], main: 'both', rest: 2.16, ring: 0.12 }, { sustain: true, gaze: 0, swing: 0.085, follow: 0.11, add: stir }), stomp = hit(TREAD, 1, { ...OX, main: 'foot', chain: 0.5, ring: 0.14, rest: 1.22 }, { swing: 0.15, add: jar(0.08) }), haul = hit(REEL, 0.75, { ...OX, rest: 1.75, ring: 0.12 }, { swing: 0.17 }), shackle = hit(BIND, 0.5, { ...OX, main: 'both', ring: 0.12 });
const free = (a: number, b: number) => (u: number) => bell(u, a, a + 0.1, b, b + 0.1);
export const CHAINER_CLIPS: ClipSet = {
  ...heavyClips({ roarR: [-0.74, 0.3, 0.3], roarD: [-0.5, 0.4, 0.6], roarL: [0.74, 0.3, 0.3] }), sweep: swing, attack1: swing, attack2: haul, attack3: stomp, slam: lash, thrust: haul, throw: shackle, heavy: stomp, summon: shackle, leap: stomp,
  dash: force({ k: seen(over(RUSH, HALT)), o: { phased: true, fullBody: false, run: true, blend: 0.16, add: trudge } }, { ring: 0 }),
  // Taumeln: über die gespannte Kette gestürzt, schüttelt den Schädel und stemmt sich wieder hoch
  stagger: flow({ o: { phased: false, dur: 1.0, fix: true, hold: true, fullBody: true, blend: 0.06, add: (p, t) => { const k = ramp(t, 0.8, 1.1); pant(p, t, k); p[C.head + 1]! += 0.35 * Math.sin(t * 7) * k * (1 - ramp(t, 1.8, 2.4)); const j = free(2.5, 3.1)(t); p[C.hip + 1]! += 0.07 * j; p[C.chest]! -= 0.2 * j; } }, k: seen([
    { u: 0.16, hip: [0, -0.06, 0.24], hipR: [0.4, 0, 0.05], spine: [0.1, 0, 0], chest: [-0.1, 0, 0], head: [-0.3, 0, 0], R: [-0.7, 0.3, 0.6], dR: [-0.3, 0.4, 0.8], L: [0.7, 0.3, 0.6], two: 0, fR: [-0.1, 0.1, -0.6, 0.9], fL: [0.12, 0, -0.3, 0.6] }, { u: 0.42, ...DOWN, hip: [0, -0.58, -0.08], chest: [0.16, 0, 0], head: [0.3, 0, 0.05] }, { u: 0.6, ...DOWN }, { u: 1, ...DOWN } ]) }, 1, 'both'),
  // Tod: die Ketten gleiten ihm aus den Fäusten, er setzt sich und legt die Hände in den Schoß
  death: flow({ o: { phased: false, dur: 3.6, fix: true, hold: true, fullBody: true, blend: 0.08, add: (p, t, u) => pant(p, t * 0.8, 1 - ramp(u, 0.6, 1)) }, k: seen([
    { u: 0.08, hip: [0, -0.06, -0.14], hipR: [-0.16, 0, 0.03], spine: [-0.12, 0, 0], chest: [-0.16, 0, 0], head: [0.2, 0, 0], R: [-0.6, -0.3, 0.2], L: [0.6, -0.3, 0.2], two: 0, fR: [-0.12, 0, -0.3, 0.2], fL: [0.14, 0, 0.12] }, { u: 0.3, ...KNEEL, R: [-0.5, -0.7, 0.3], dR: [-0.2, -0.6, 0.6], L: [0.5, -0.7, 0.3] },
    { u: 0.48, ...KNEEL, R: [0.1, -0.3, 0.5], dR: [0.6, 0, 0.6], L: [0.3, -0.7, 0.5], head: [0.4, 0, 0] }, { u: 0.64, ...KNEEL, R: [0.1, -0.4, 0.5], dR: [0.6, 0, 0.6], L: [0.1, -0.66, 0.5], dL: [-0.6, -0.2, 0.7] }, { u: 1, ...KNEEL, hip: [0, -0.62, -0.1], spine: [0.42, 0, 0.03], chest: [0.36, 0, 0.05], head: [0.5, 0.1, 0.12], R: [-0.14, -0.72, 0.5], dR: [0.3, -0.5, 0.8], L: [0.16, -0.72, 0.5], dL: [-0.3, -0.5, 0.8] } ]) }, 1, 'both'),
};
export const CHAINER_MOVES: MoveSet = {
  'kn_swing@2': hit(CAROUSEL, 0.9, { ...OX, rest: 1.95 }, { swing: 0.18, follow: 0.2, gaze: 0.2 }),
  kn_stomp: stomp,
  // Auftritt: zieht noch immer an einer Kette, die nicht mehr da ist, dreht sich um und lässt die Enden fallen
  intro: flow({ o: { phased: false, dur: 2.6, fullBody: true, blend: 0.01, add: (p, t) => { p[C.hip + 2]! += 0.05 * Math.sin(t * 6) * (1 - ramp(t, 0.9, 1.1)); if (t > 1.9) jar(0.06, 0)(p, t, (t - 1.9) * 1.2); } }, k: seen([
    { u: 0, two: 0, hip: [0, -0.28, 0.1], hipR: [0.5, -0.5, 0], spine: [0.26, -0.2, 0], chest: [0.1, -0.2, 0], head: [0.1, 0, 0], R: [-0.24, -0.1, -0.1], dR: [0, 0.3, -0.9], L: [0.24, -0.1, -0.1], dL: [0, 0.3, -0.9], fR: [-0.1, 0, -0.5, 0.8], fL: [0.12, 0, 0.3] }, { u: 0.34, hip: [0, -0.28, 0.18], hipR: [0.52, -0.5, 0], head: [0.05, 0, 0], R: [-0.24, -0.06, 0], L: [0.24, -0.06, 0] },
    { u: 0.48, two: 0, hip: [0, -0.16, 0], hipR: [0.2, -0.2, 0], spine: [0.2, 0, 0], chest: [0.16, 0, 0], head: [-0.2, 0.4, 0], R: [-0.4, -0.6, 0.3], dR: [0, -0.6, 0.6], L: [0.4, -0.6, 0.3], dL: [0, -0.6, 0.6], fR: [-0.12, 0, -0.14], fL: [0.12, 0, 0.16] }, { u: 0.64, hip: [0, 0.02, 0], hipR: [-0.06, 0, 0], spine: [-0.06, 0, 0], chest: [-0.16, 0, 0], head: [-0.16, 0, 0], R: [-0.7, 0.1, 0.4], dR: [-0.3, 0.2, 0.9], L: [0.7, 0.1, 0.4], dL: [0.3, 0.2, 0.9], jaw: 1 }, { u: 0.74, hip: [0, -0.26, 0.02], hipR: [0.2, 0, 0], spine: [0.22, 0, 0], chest: [0.16, 0, 0], head: [-0.36, 0, 0], R: [-0.5, -0.76, 0.34], dR: [0, -0.7, 0.7], L: [0.5, -0.76, 0.34], dL: [0, -0.7, 0.7] }, { u: 0.97, two: 0, hip: [0, -0.12, 0], hipR: [0.08, 0, 0], spine: [0.16, 0, 0], chest: [0.12, 0, 0], head: [-0.24, 0, 0], R: [-0.36, -0.78, 0.3], L: [0.36, -0.76, 0.28] } ]) }, 1, 'both'),
  // Wandlung: greift nach dem Joch, reißt es über dem Nacken auseinander (Bruch bei 1,05 s) und brüllt
  phase: flow({ o: { phased: false, dur: 3.2, fullBody: true, blend: 0.18, add: (p, t) => { tremble(p, t, 2 * bell(t, 0.5, 0.9, 1.03, 1.1)); if (t > 1.05) jar(0.1, 0)(p, t, (t - 1.05) * 1.3); if (t > 1.6) tremble(p, t, bell(t, 1.7, 1.9, 2.5, 2.8)); } }, k: seen([
    { u: 0.12, two: 0, hip: [0, -0.24, 0], hipR: [0.14, 0, 0], spine: [0.26, 0, 0], chest: [0.22, 0, 0], head: [0.24, 0, 0], R: [-0.44, 0.24, 0.1], dR: [-0.8, 0.3, -0.2], L: [0.44, 0.24, 0.1], dL: [0.8, 0.3, -0.2], fR: [-0.16, 0, -0.12], fL: [0.16, 0, 0.14] }, { u: 0.3, hip: [0, -0.34, 0], spine: [0.34, 0, 0], chest: [0.26, 0, 0], head: [0.3, 0, 0], R: [-0.4, 0.3, 0], L: [0.4, 0.3, 0] },
    { u: 0.35, two: 0, hip: [0, 0.02, 0], hipR: [-0.1, 0, 0], spine: [-0.14, 0, 0], chest: [-0.24, 0, 0], head: [-0.2, 0, 0], R: [-0.94, 0.26, 0.0], dR: [-0.8, 0.4, 0.2], L: [0.94, 0.26, 0.0], dL: [0.8, 0.4, 0.2], jaw: 1 }, { u: 0.5, hip: [0, -0.1, 0], R: [-0.8, -0.2, 0.2], dR: [-0.4, -0.4, 0.6], L: [0.8, -0.2, 0.2], dL: [0.4, -0.4, 0.6], chest: [0.1, 0, 0], spine: [0.1, 0, 0], head: [0.1, 0, 0] }, { u: 0.62, hip: [0, 0, 0], hipR: [-0.06, 0, 0], spine: [-0.14, 0, 0], chest: [-0.26, 0, 0], head: [-0.4, 0, 0], R: [-0.8, 0.4, 0.3], dR: [-0.4, 0.5, 0.7], L: [0.8, 0.4, 0.3], dL: [0.4, 0.5, 0.7], jaw: 1 }, { u: 0.84, R: [-0.8, 0.36, 0.3], L: [0.8, 0.36, 0.3], chest: [-0.24, 0, 0], head: [-0.36, 0, 0], jaw: 1 }, { u: 0.98, two: 0, hip: [0, -0.12, 0], hipR: [0.08, 0, 0], spine: [0.16, 0, 0], chest: [0.14, 0, 0], head: [-0.24, 0, 0], R: [-0.36, -0.74, 0.34], dR: [0, -0.7, 0.7], L: [0.38, -0.74, 0.3], dL: [0, -0.7, 0.7] } ]) }, 1, 'both'),
};
/** Ruhelage der Kettenenden am Boden: mittlerer und letzter Stützpunkt */
export const REST_R = [-0.3, 0.07, 0.3, -0.24, 0.07, 1.1], REST_L = [0.3, 0.07, 0.25, 0.4, 0.07, 0.85];
/** Bahn einer Kette: drei Stützpunkte im Figurenraum nach der Faust; liefert den Anteil, zu dem sie gilt */
export function chainAt(h: 'L' | 'R', clip: string, act: string, u: number, _t: number, o: number[]): number {
  const m = h === 'R' ? -1 : 1, set = (...v: number[]) => { for (let i = 0; i < 9; i++) o[i] = v[i]!; }, polar = (th: number, r: number, y: number, bend: number) => { const p = (a: number, q: number, yy: number) => [Math.sin(a) * q, yy, Math.cos(a) * q]; set(...p(th - bend * 0.25, r * 0.5, y + 0.2), ...p(th - bend * 0.6, r * 0.78, y + 0.06), ...p(th - bend, r, y)); };
  if (clip === 'sweep' || clip === 'attack1') { const k = u < 0.86 ? lerp(-0.9, -2.9, ramp(u, 0.1, 0.86)) : u < 1.06 ? lerp(-2.9, 0.12, ((u - 0.86) / 0.2) ** 1.3) : lerp(0.12, 2.0, ramp(u, 1.0, 1.56)); polar(k + (m > 0 ? -0.22 : 0.1), m > 0 ? 2.6 : 3.1, 0.55 + 0.4 * bell(u, 0.3, 0.8, 0.9, 1.04), u < 1.06 && u > 0.86 ? 0.24 : u < 0.86 ? -0.1 : 0.4); return bell(u, 0.05, 0.4, 1.6, 2.2); }
  if (act === 'kn_stomp') return 0;
  if (clip === 'slam') { if (u < 1.86) { const a = m * (u * 9 + 1.2), r = lerp(1.3, 1.7, ramp(u, 0.6, 1.4)); set(m * 0.5 + Math.sin(a - m * 0.9) * r * 0.5, 2.9, Math.cos(a - m * 0.9) * r * 0.5, m * 0.5 + Math.sin(a - m * 0.5) * r * 0.9, 3.0, Math.cos(a - m * 0.5) * r * 0.9, m * 0.5 + Math.sin(a) * r, 2.8, Math.cos(a) * r); return ramp(u, 0.35, 0.8); } const y = u < 2 ? lerp(2.4, 0.07, ((u - 1.86) / 0.14) ** 1.5) : 0.07; set(m * 0.87, Math.max(0.3, y + 0.5), 1.4, m * 0.87, y * 1.1, 2.2, m * 0.87, y, 3.2); return 1 - ramp(u, 2.55, 2.95); }
  if (clip === 'throw') { if (u < 0.88) { set(m * 0.9, 1.0, -0.4, m * 1.2, 0.5, -0.9, m * 1.1, 0.2, -1.6); return ramp(u, 0.5, 0.86); } const k = ramp(u, 0.88, 1.08), d = 1 - ramp(u, 1.5, 2.1); set(m * 0.6, lerp(1.4, 1.5, k), lerp(-0.2, 1.5, k), m * 0.85, 1.35 * d + 0.1, lerp(-0.6, 2.2, k), m * 1.1, 1.1 * d + 0.07, lerp(-1.2, 3.1, k)); return 1 - ramp(u, 2.1, 2.7); }
  if (clip === 'thrust' && m < 0) { if (u < 0.88) { set(-0.8, 1.7, -0.8, -0.8, 1.0, -1.5, -0.6, 0.3, -2.0); return ramp(u, 0.4, 0.84); } const k = ramp(u, 0.88, 1.06), b = ramp(u, 1.4, 1.75); set(-0.15, 1.35, lerp(lerp(-0.4, 1.6, k), 0.8, b), -0.05, lerp(1.2, 0.3, b), lerp(lerp(-0.8, 2.6, k), 1.1, b), 0, lerp(lerp(0.6, 1.05, k), 0.07, b), lerp(lerp(-1.6, 3.6, k), 2.0, b)); return 1 - ramp(u, 2.2, 2.8); }
  if (clip === 'dash') { set(m * 0.7, 0.7, -1.0, m * 0.75, 0.2 + 0.12 * Math.sin(u * 26 + m), -1.8, m * 0.7 + 0.15 * Math.sin(u * 19 + m), 0.1, -2.9); return bell(u, 0.6, 1.1, 2.0, 2.6); }
  return 0;
}

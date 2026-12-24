/** Leben der Frostkrone: sieben Gegner, Halvar und Edda. Neue Fassungen für die Schüsse der Zinnenwache, das Weben und das Heulen, dazu Tode, die zur Figur gehören. */
import type { V3 } from '../core/rig';
import { C, type Key } from '../anim/pose';
import { death } from './midbosses_kit';
import type { Add } from './bosses_labour';
import { aim, bell, cast, draw, heft, inhale, lurk, reelAs, scrape, swing, type Life } from './life_kit';

/** Durchfroren: Zähneklappern läuft durch den ganzen Leib, stärker, je länger er ausholt */
const chill = (k: number): Add => (p, t, u) => { const w = bell(u, 0.05, 0.4, 0.92, 0.99) * k; p[C.chest + 2]! += 0.03 * Math.sin(t * 44) * w; p[C.head + 1]! += 0.05 * Math.sin(t * 51) * w; p[C.L + 1]! += 0.03 * Math.sin(t * 47 + 1) * w; };
const two = (a: Add, b: Add): Add => (p, t, u) => { a(p, t, u); b(p, t, u); };
const paw = (x: number, y: number, z: number): V3 => [x, y, z];

// ---------------------------------------------------------------- Zinnenwache
/** Kniender Schuss: das hintere Knie setzt in den Schnee, die Armbrust liegt über dem vorderen; der Rückstoß drückt ihn auf die Ferse */
const KNEEL: Key[] = [
  { u: 0.4, hip: [0, -0.34, -0.06], fR: [-0.08, 0.02, -0.42, 1.0, -0.3], fL: [0.07, 0, 0.26], spine: [0.1, 0.14, 0], chest: [0.1, 0.22, 0], head: [-0.04, 0.1, 0] },
  { u: 0.86, hip: [0, -0.48, 0], hipR: [0.02, -0.5, 0], fR: [-0.1, 0.02, -0.46, 1.3, -0.3], fL: [0.08, 0, 0.3], head: [0.02, 0.1, -0.24] },
  { u: 1.05, hip: [0, -0.48, 0], fR: [-0.1, 0.02, -0.46, 1.3, -0.3], fL: [0.08, 0, 0.3] },
  { u: 1.15, hip: [0, -0.5, -0.16], hipR: [-0.1, -0.6, 0], spine: [-0.14, 0.08, 0], chest: [-0.2, 0.18, 0], head: [0.2, 0.16, -0.1], R: [-0.22, 0.12, 0.26], dR: [0.08, 0.46, 0.88] },
  { u: 1.42, hip: [0, -0.4, -0.06], fR: [-0.1, 0.02, -0.44, 1.2, -0.3], fL: [0.08, 0, 0.3] },
];
/** Fächer: steht breit, der Lauf wandert von rechts nach links durch den Schuss, der ganze Oberkörper dreht mit */
const FAN: Key[] = [
  { u: 0.4, hip: [-0.05, -0.16, -0.04], hipR: [0, -0.56, 0], chest: [0.02, 0.1, 0.06], fR: [-0.16, 0, -0.26, 0.15, -0.4], fL: [0.14, 0, 0.24] },
  { u: 0.86, hip: [-0.08, -0.24, 0], hipR: [0.02, -0.66, -0.05], spine: [0.06, 0.02, -0.06], chest: [0.04, -0.02, -0.08], head: [0, 0.44, -0.1], R: [-0.24, 0.06, 0.42], dR: [-0.04, 0, 1], fR: [-0.18, 0, -0.28, 0.2, -0.45], fL: [0.16, 0, 0.26] },
  { u: 1.05, hip: [0, -0.22, 0.02], hipR: [0.03, -0.52, 0], spine: [0.06, 0.14, 0], chest: [0.05, 0.26, 0], head: [0, 0.1, -0.2], R: [-0.17, 0.02, 0.45], dR: [0.1, -0.03, 1] },
  { u: 1.15, hip: [0.04, -0.2, -0.04], hipR: [-0.02, -0.36, 0], spine: [0, 0.2, 0.04], chest: [-0.05, 0.4, 0.06], head: [0.04, -0.12, -0.1], R: [-0.16, 0.08, 0.34], dR: [0.12, 0.2, 0.96] },
  { u: 1.42, hip: [0.07, -0.18, 0], hipR: [0, -0.2, 0], spine: [0.04, 0.26, 0.05], chest: [0.02, 0.5, 0.06], head: [0, -0.34, 0], R: [-0.14, -0.02, 0.42], fR: [-0.16, 0, -0.26, 0.3, -0.4], fL: [0.14, 0, 0.26] },
];
/** Schuss ins Vordach: lehnt sich weit zurück, der Lauf steht steil; danach duckt er sich weg, bevor die Zapfen kommen */
const HIGH: Key[] = [
  { u: 0.4, hip: [0, -0.12, -0.02], spine: [-0.06, 0.12, 0], chest: [-0.1, 0.2, 0], head: [-0.24, 0.1, 0], R: [-0.2, 0.1, 0.42], dR: [0.1, 0.5, 0.86] },
  { u: 0.86, hip: [0, -0.2, 0.08], hipR: [-0.14, -0.44, 0], spine: [-0.2, 0.12, 0], chest: [-0.26, 0.22, 0], head: [-0.36, 0.08, -0.14], R: [-0.17, 0.3, 0.38], dR: [0.06, 0.74, 0.67], fR: [-0.08, 0, -0.3, 0.4, -0.35], fL: [0.08, 0, 0.26] },
  { u: 1.05, hip: [0, -0.2, 0.08], hipR: [-0.14, -0.44, 0], spine: [-0.2, 0.12, 0], chest: [-0.26, 0.22, 0], head: [-0.36, 0.08, -0.14], R: [-0.17, 0.3, 0.38], dR: [0.06, 0.74, 0.67] },
  { u: 1.15, hip: [0, -0.3, 0], hipR: [-0.06, -0.5, 0], spine: [-0.16, 0.08, 0], chest: [-0.24, 0.16, 0], head: [-0.2, 0.14, 0], R: [-0.2, 0.18, 0.28], dR: [0.06, 0.86, 0.5] },
  { u: 1.42, hip: [0, -0.34, -0.08], hipR: [0.16, -0.4, 0], spine: [0.24, 0.1, 0], chest: [0.2, 0.16, 0], head: [-0.6, 0.1, 0.1], R: [-0.2, -0.2, 0.42], dR: [0.12, 0.1, 1], fR: [-0.1, 0, -0.3, 0.5, -0.35], fL: [0.1, 0, 0.2] },
];
/** Bricht nicht zusammen: rammt den Bügel in den Boden, sinkt daran aufs Knie, der Kopf fällt auf die Fäuste – dann kippt der Posten samt Waffe */
const POST = death(1.9, [
  { u: 0.07, hip: [0, -0.06, -0.12], hipR: [-0.2, 0.1, 0], spine: [-0.2, 0.1, 0], chest: [-0.3, 0.1, 0.05], head: [0.4, 0, 0], R: [-0.5, -0.2, 0.4], dR: [-0.2, 0.2, 1], L: [0.6, -0.1, 0.3], fR: [-0.06, 0, -0.3, 0.2], fL: [0.06, 0.05, 0.12, -0.2], root: [0, 0, 0, 0, 0], two: 0 },
  { u: 0.2, hip: [0, -0.22, 0], hipR: [0.2, 0, 0], spine: [0.3, 0, 0], chest: [0.2, 0, 0], head: [0, 0, 0], R: [-0.06, -0.46, 0.7], dR: [0, -0.8, 0.6], L: [0.06, -0.4, 0.68], fR: [-0.08, 0, -0.34, 0.5], fL: [0.08, 0, 0.2], root: [0, 0, 0, 0, 0], two: 1 },
  { u: 0.34, hip: [0, -0.52, 0], hipR: [0.2, 0, 0], spine: [0.3, 0, 0], chest: [0.26, 0, 0], head: [0.3, 0, 0], R: [-0.06, -0.2, 0.66], dR: [0, -0.82, 0.57], fR: [-0.1, 0.02, -0.46, 1.3], fL: [0.1, 0, 0.26], root: [0, 0, 0, 0, 0], two: 1 },
  { u: 0.56, hip: [0.02, -0.56, 0], hipR: [0.22, 0, 0.03], spine: [0.36, 0, 0.03], chest: [0.34, 0, 0.04], head: [0.62, 0, 0.1], R: [-0.06, -0.14, 0.62], dR: [0, -0.84, 0.54], fR: [-0.1, 0.02, -0.46, 1.3], fL: [0.1, 0, 0.26], root: [0, 0, 0.03, 0, 0], two: 1 },
  { u: 0.7, hip: [0.02, -0.5, 0], hipR: [0.2, 0, 0.1], spine: [0.34, 0, 0.06], chest: [0.3, 0, 0.1], head: [0.5, 0, 0.3], R: [-0.2, -0.3, 0.6], dR: [0.2, -0.5, 0.8], root: [0.1, 0.1, 0.55, 0, 0], two: 0.4, L: [0.3, -0.4, 0.6] },
  { u: 0.8, hip: [0, -0.34, 0], hipR: [0.2, 0, 0.04], spine: [0.34, 0, 0.04], chest: [0.26, 0, 0.08], head: [0.2, 0, 0.34], R: [-0.34, 0.24, 0.66], dR: [-0.2, 0.3, 0.95], L: [0.26, -0.36, 0.72], fR: [-0.08, 0.1, -0.2, 1.1], fL: [0.08, 0.14, 0.04, 0.8], root: [0.2, 0.06, 1.46, 0.2, 0], two: 0 },
  { u: 0.88, root: [0.22, 0.05, 1.42, 0.22, 0], head: [0.1, 0, 0.2] }, { u: 1, hip: [0, -0.3, 0], hipR: [0.24, 0, 0.03], spine: [0.36, -0.05, 0], chest: [0.3, -0.08, 0.04], head: [0.26, -0.1, 0.34], R: [-0.34, 0.26, 0.66], L: [0.22, -0.42, 0.72], fR: [-0.08, 0.06, -0.16, 1], fL: [0.06, 0.12, 0.06, 0.8], root: [0.22, 0.05, 1.5, 0.16, 0], two: 0 },
], [0.65, 1.52]);

// ---------------------------------------------------------------- Frostweberin
/** Feuer ersticken: zieht die Fäden mit weiten Armen zusammen, reckt sich über das Feuer und schlägt die Hände darüber zu */
const SMOTHER: Key[] = [
  { u: 0.18, hip: [0, -0.06, -0.04], hipR: [0, -0.1, 0], spine: [-0.04, 0, 0], chest: [-0.1, 0, 0], head: [0.1, 0, 0], R: [-0.8, -0.1, 0.36], dR: [-0.5, 0.5, 0.6], L: [0.8, -0.14, 0.36], dL: [0.5, 0.5, 0.6] },
  { u: 0.5, hip: [0, -0.02, -0.04], hipR: [-0.02, 0, 0], spine: [-0.04, 0, 0], chest: [-0.12, 0, 0], head: [0.14, 0, 0], R: [-0.62, 0.2, 0.5], dR: [-0.1, 0.7, 0.7], L: [0.62, 0.14, 0.5], dL: [0.1, 0.7, 0.7] },
  { u: 0.9, hip: [0, 0.05, 0.02], hipR: [-0.08, 0, 0], spine: [-0.14, 0, 0], chest: [-0.24, 0, 0], head: [0.1, 0, 0], R: [-0.4, 0.86, 0.3], dR: [0, 1, 0.1], L: [0.44, 0.82, 0.3], dL: [0, 1, 0.1], fR: [-0.02, 0, -0.08, 0.4], fL: [0.02, 0, 0.08, 0.4] },
  { u: 1.06, hip: [0, -0.2, 0.1], hipR: [0.2, 0, 0], spine: [0.24, 0, 0], chest: [0.2, 0, 0], head: [-0.36, 0, 0], R: [0.05, -0.16, 0.94], dR: [0.6, -0.3, 0.8], L: [-0.02, -0.2, 0.92], dL: [-0.6, -0.3, 0.8], fR: [-0.05, 0, -0.26, 0.5], fL: [0.05, 0, 0.24] },
  { u: 1.5, hip: [0, -0.26, 0.1], hipR: [0.24, 0, 0], spine: [0.3, 0, 0], chest: [0.24, 0, 0], head: [-0.4, 0, 0], R: [0.06, -0.4, 0.84], dR: [0.6, -0.5, 0.6], L: [-0.02, -0.44, 0.82], dL: [-0.6, -0.5, 0.6], fR: [-0.05, 0, -0.26, 0.5], fL: [0.05, 0, 0.24] },
  { u: 2.3, hip: [0, -0.1, 0.02], spine: [0.06, 0, 0], chest: [0.04, 0, 0], R: [-0.5, -0.4, 0.5], L: [0.5, -0.44, 0.5] },
];
/** Nadel: dreht sich vom Ziel weg, bis der Faden schreit, dann wirft sie den ganzen langen Leib hinterher */
const NEEDLE: Key[] = [
  { u: 0.45, hip: [-0.03, -0.12, -0.08], hipR: [0, -0.42, 0], spine: [0, -0.26, 0.05], chest: [-0.08, -0.34, 0.06], fR: [-0.05, 0, -0.26, 0.1], fL: [0.03, 0.04, 0.14, -0.2] },
  { u: 0.92, hip: [-0.06, -0.18, -0.16], hipR: [-0.03, -0.62, 0], spine: [-0.06, -0.34, 0.08], chest: [-0.16, -0.46, 0.1], head: [0.14, 1.1, 0], R: [-0.86, 0.36, -0.34], fR: [-0.06, 0, -0.32, 0.2], fL: [0.04, 0.1, 0.2, -0.3] },
  { u: 1.06, hip: [0.02, -0.2, 0.2], hipR: [0.12, 0.3, 0], spine: [0.16, 0.2, 0], chest: [0.16, 0.26, 0], head: [-0.24, -0.5, 0], fL: [0.04, 0, 0.42], fR: [-0.05, 0, -0.36, 0.7] },
  { u: 1.4, hip: [0.04, -0.24, 0.24], hipR: [0.18, 0.46, 0.03], spine: [0.22, 0.3, 0.04], chest: [0.24, 0.42, 0.05], head: [-0.34, -0.8, 0], R: [0.24, -0.2, 0.9], dR: [0.3, -0.2, 0.9], L: [0.7, -0.2, -0.2], fL: [0.04, 0, 0.42], fR: [-0.05, 0, -0.38, 0.85] },
  { u: 1.8, hip: [0.03, -0.18, 0.18], fL: [0.04, 0, 0.4], fR: [-0.04, 0, -0.34, 0.5] },
];
/** Der Faden reißt: Arme fahren hoch, als hielte sie noch jemand, dann fällt sie senkrecht in ihr Kleid */
const UNRAVEL = death(1.7, [
  { u: 0.08, hip: [0, 0, -0.08], hipR: [-0.1, 0.1, 0], spine: [-0.16, 0.1, 0], chest: [-0.3, 0.1, 0], head: [-0.4, 0, 0.1], R: [-0.6, 0.5, 0.2], dR: [-0.3, 1, 0], L: [0.6, 0.6, 0.2], dL: [0.3, 1, 0], root: [0, 0, 0, 0, 0] },
  { u: 0.24, hip: [0, 0.04, 0], hipR: [0, 0, 0.04], spine: [-0.1, 0, 0.05], chest: [-0.2, 0, 0.06], head: [-0.5, 0, 0.2], R: [-0.3, 0.94, 0.1], dR: [0, 1, 0], L: [0.34, 0.92, 0.1], dL: [0, 1, 0], fR: [0, 0, 0, 0.5], fL: [0, 0, 0, 0.5], root: [0, 0, 0, 0, 0] },
  { u: 0.42, hip: [0, -0.6, 0], hipR: [0.06, 0, 0], spine: [0.1, 0, 0.04], chest: [0.1, 0, 0.06], head: [0.4, 0, 0.1], R: [-0.36, 0.7, 0.2], dR: [0, 1, 0.2], L: [0.42, 0.66, 0.2], dL: [0, 1, 0.2], fR: [-0.06, 0.02, -0.4, 1.4], fL: [0.06, 0.02, -0.34, 1.35], root: [0, 0, 0, 0, 0] },
  { u: 0.58, hip: [0, -0.7, -0.02], hipR: [0.2, 0.1, 0], spine: [0.44, 0, 0.04], chest: [0.4, 0, 0.06], head: [0.6, 0, 0.1], R: [-0.44, -0.6, 0.6], dR: [-0.3, -0.6, 0.7], L: [0.46, -0.56, 0.62], dL: [0.3, -0.6, 0.7], fR: [-0.06, 0.02, -0.42, 1.5], fL: [0.06, 0.02, -0.36, 1.45], root: [0, 0.1, 0, 0, 0] },
  { u: 0.78, hip: [0, -0.5, 0], hipR: [0.3, 0.1, 0.04], spine: [0.5, 0.05, 0.05], chest: [0.44, 0.05, 0.06], head: [0.4, 0.3, 0.1], R: [-0.6, 0.1, 0.7], dR: [-0.3, 0.3, 0.9], L: [0.6, 0.2, 0.7], dL: [0.3, 0.3, 0.9], fR: [-0.06, 0.06, -0.3, 1.4], fL: [0.06, 0.06, -0.26, 1.35], root: [0.1, 0.62, 0.05, -0.02, 0] },
  { u: 1, hip: [0, -0.5, 0], hipR: [0.32, 0.1, 0.04], spine: [0.54, 0.05, 0.05], chest: [0.46, 0.05, 0.06], head: [0.44, 0.5, 0.1], R: [-0.7, 0.14, 0.66], L: [0.66, 0.24, 0.66], fR: [-0.06, 0.06, -0.3, 1.45], fL: [0.06, 0.06, -0.26, 1.4], root: [0.1, 0.66, 0.05, -0.04, 0] },
], [0.72, 1.32]);

// ---------------------------------------------------------------- Schneegänger, Wärmedieb
/** Mitten im Schritt erstarrt: ein Ruck, dann steht er wie gegossen, kippt steif wie ein Brett und federt vom Eis */
const STIFF: Omit<Key, 'u'> = { hip: [0, -0.1, 0.04], hipR: [0.06, 0.2, 0.04], spine: [0.12, 0.1, 0.06], chest: [0.06, 0.12, 0.05], head: [-0.3, -0.2, -0.16], R: [-0.7, 0.36, 0.34], dR: [-0.6, 0.5, 0.4], L: [0.36, 0.3, 0.74], dL: [0, 0.6, 0.8], fR: [-0.05, 0.02, -0.34, 0.5], fL: [0.05, 0.06, 0.34, -0.2] };
const STATUE = death(1.8, [
  { u: 0.06, hip: [0, -0.06, -0.12], hipR: [-0.1, 0.1, 0], spine: [-0.1, 0.1, 0], chest: [-0.2, 0.1, 0.05], head: [0.2, 0, 0], R: [-0.8, -0.1, 0.2], L: [0.7, 0, 0.3], fR: [-0.05, 0, -0.26, 0.2], fL: [0.05, 0.06, 0.2], root: [0, 0, 0, 0, 0] },
  { u: 0.16, ...STIFF, root: [0, 0, 0, 0, 0] }, { u: 0.4, ...STIFF, root: [0.02, -0.05, 0.03, 0, 0] }, { u: 0.54, ...STIFF, root: [0.05, -0.34, 0.08, 0, 0] }, { u: 0.67, ...STIFF, root: [0.1, -1.46, 0.12, 0.1, 0] },
  { u: 0.74, ...STIFF, root: [0.13, -1.3, 0.16, 0.13, 0] }, { u: 0.81, ...STIFF, root: [0.15, -1.48, 0.1, 0.1, 0] }, { u: 0.86, ...STIFF, root: [0.16, -1.42, 0.13, 0.11, 0] }, { u: 0.92, ...STIFF, root: [0.16, -1.48, 0.11, 0.1, 0] }, { u: 1, ...STIFF, root: [0.16, -1.48, 0.11, 0.1, 0] },
]);
/** Krümmt sich um den letzten Funken, wärmt noch einmal die Hände daran und rollt sich auf die Seite wie einer, der schläft */
const LAST_WARMTH = death(2.1, [
  { u: 0.07, hip: [0, -0.12, -0.12], hipR: [-0.1, 0.1, 0], spine: [-0.1, 0, 0], chest: [-0.3, 0.1, 0], head: [-0.3, 0, 0], R: [-0.7, 0, 0.2], L: [0.7, 0, 0.2], fR: [-0.06, 0, -0.26], fL: [0.06, 0.04, 0.1], root: [0, 0, 0, 0, 0] },
  { u: 0.22, hip: [0, -0.46, -0.04], hipR: [0.2, 0, 0], spine: [0.4, 0, 0], chest: [0.36, 0, 0], head: [0.3, 0, 0], R: [0.1, -0.4, 0.4], dR: [0.9, 0, 0.4], L: [-0.08, -0.48, 0.42], dL: [-0.9, 0, 0.4], fR: [-0.1, 0.02, -0.4, 1.3], fL: [0.1, 0.02, -0.32, 1.25], root: [0, 0, 0, 0, 0] },
  { u: 0.36, hip: [0, -0.52, -0.06], hipR: [0.1, 0, 0], spine: [0.26, 0, 0], chest: [0.2, 0, 0], head: [0.36, 0, 0], R: [-0.04, -0.36, 0.62], dR: [0.5, 0.2, 0.9], L: [0.06, -0.42, 0.62], dL: [-0.5, 0.2, 0.9], fR: [-0.1, 0.02, -0.42, 1.4], fL: [0.1, 0.02, -0.36, 1.35], root: [0, 0, 0, 0, 0] },
  { u: 0.54, hip: [0, -0.52, -0.06], hipR: [0.14, 0, 0], spine: [0.36, 0, 0], chest: [0.32, 0, 0], head: [0.44, 0, 0.1], R: [0.08, -0.4, 0.46], dR: [0.9, 0, 0.4], L: [-0.06, -0.48, 0.46], dL: [-0.9, 0, 0.4], root: [0, 0, 0.06, 0, 0] },
  { u: 0.7, hip: [0, -0.42, 0], hipR: [0.3, 0, 0], spine: [0.46, 0, 0], chest: [0.4, 0, 0], head: [0.5, 0, 0.2], fR: [-0.08, 0.14, -0.1, 1.1], fL: [0.08, 0.2, 0.02, 1], root: [0.1, 0.1, 1.4, 0.16, 0] },
  { u: 1, hip: [0, -0.4, 0], hipR: [0.4, 0, 0], spine: [0.52, 0, 0], chest: [0.46, 0, 0], head: [0.56, 0, 0.16], R: [0.1, -0.4, 0.42], L: [-0.08, -0.5, 0.42], fR: [-0.08, 0.2, 0.06, 1], fL: [0.06, 0.28, 0.16, 0.9], root: [0.12, 0.06, 1.5, 0.12, 0] },
], [0.48, 1.48]);

// ---------------------------------------------------------------- Schlittenhund
/** Heulen: scharrt sich fest, schüttelt den Schnee aus der Krause, dann steigt der Hals und die Vorderpfoten heben ab */
const HOWL: Key[] = [
  { u: 0.3, hip: [0, -0.2, 0], hipR: [0.1, 0, 0], spine: [0.06, 0, 0], chest: [0.5, 0.2, 0], head: [0.34, 0, 0.1], jaw: 0, fR: paw(-0.04, 0, 0.12), fL: paw(0.04, 0, 0.04) },
  { u: 0.62, hip: [0, -0.24, -0.08], hipR: [0.04, 0, 0], chest: [0.44, -0.2, 0], head: [0.3, 0, -0.1], jaw: 0.1 },
  { u: 1.2, hip: [0, -0.1, -0.16], hipR: [-0.5, 0, 0], spine: [-0.1, 0, 0], chest: [-0.72, 0.05, 0], head: [-0.46, 0, 0], jaw: 1, fR: paw(-0.04, 0.24, 0.16), fL: paw(0.04, 0.16, 0.1), dR: paw(-0.06, 0, 0.18), dL: paw(0.06, 0, 0.26) },
  { u: 1.55, hip: [0, -0.1, -0.16], hipR: [-0.48, 0, 0.03], chest: [-0.76, -0.12, 0.06], head: [-0.5, -0.06, 0.08], fR: paw(-0.04, 0.2, 0.14), fL: paw(0.04, 0.14, 0.1) },
  { u: 1.95, hip: [0, -0.12, -0.14], hipR: [-0.42, 0, -0.03], chest: [-0.74, 0.1, -0.05], head: [-0.46, 0.06, -0.06], fR: paw(-0.04, 0.1, 0.1), fL: paw(0.04, 0.05, 0.06) },
];
/** Zweite Fassung des Bisses: täuscht an, weicht mit dem Kopf zur Seite und schnappt von unten */
const FEINT: Key[] = [
  { u: 0.3, hip: [-0.06, -0.14, 0.06], hipR: [0, -0.1, -0.05], chest: [0.16, -0.24, 0], head: [-0.1, -0.2, 0], jaw: 0.6, fR: paw(-0.06, 0.1, 0.24), fL: paw(0.03, 0, 0.02) },
  { u: 0.5, hip: [0.06, -0.24, -0.16], hipR: [0, 0.14, 0.08], spine: [0.12, 0.1, 0], chest: [0.4, 0.34, 0.1], head: [0.1, 0.26, 0.3], jaw: 0.1 },
  { u: 0.86, hip: [0.07, -0.34, -0.24], hipR: [0.02, 0.16, 0.08], spine: [0.2, 0.12, 0], chest: [0.5, 0.4, 0.14], head: [0.16, 0.24, 0.5], jaw: 0.7 },
  { u: 1.36, hip: [-0.02, -0.02, 0.3], hipR: [-0.1, 0.1, 0.05], chest: [-0.2, 0.3, 0.2], head: [-0.3, 0.3, 0.4], jaw: 0.05 }, { u: 1.62, hip: [0.02, -0.12, 0.24], chest: [0.24, -0.34, -0.22], head: [0, -0.24, -0.4] },
];

/** Halvar schiebt: hebt die Schaufel, haut sie in den Schnee, dass es staubt, und stemmt sich erst dann mit der Schulter dahinter */
const DIG_IN: Key[] = [
  { u: 0.24, hip: [0, -0.02, -0.12], hipR: [-0.12, -0.12, 0], spine: [-0.14, -0.06, 0], chest: [-0.2, -0.08, 0], head: [0.04, 0.1, 0], R: [-0.26, 0.24, 0.6], dR: [0, 0.75, 0.66], fR: [-0.1, 0, -0.26, 0.2], fL: [0.1, 0.12, 0.14, -0.2] },
  { u: 0.36, hip: [0, -0.36, 0.08], hipR: [0.32, 0, 0], spine: [0.32, 0, 0], chest: [0.22, 0, 0], head: [-0.44, 0, 0], fR: [-0.1, 0, -0.3, 0.4], fL: [0.1, 0, 0.26] },
];

export const FROST_LIFE: Record<string, Life> = {
  rime_walker: { wind: { slam: two(heft(1), chill(1)), attack1: two(swing(0.7), chill(0.7)) }, clips: { death: STATUE } },
  ice_hound: { tense: 0.4, wind: { attack1: lurk(1), leap: lurk(1.2), roar: (p, t, u) => { const w = bell(u, 0.12, 0.3, 0.5, 0.7); p[C.head + 2]! += 0.4 * Math.sin(t * 30) * w; p[C.chest + 2]! += 0.2 * Math.sin(t * 30 - 0.7) * w; p[C.spine + 2]! += 0.1 * Math.sin(t * 30 - 1.5) * w; const q = bell(u, 1.1, 1.3, 1.9, 2.2); p[C.head]! += 0.04 * Math.sin(t * 27) * q; } }, clips: { roar: { keys: HOWL }, attack1: { alts: [FEINT] } } },
  snow_lurker: { tense: 0.5, wind: { attack1: swing(0.8), sn_dive: heft(0.8) } },
  crown_archer: { tense: 0, wind: { wa_bolt: aim(0.7), wa_volley: aim(0.5), wa_icicles: aim(0.55), bow: aim(0.7), thrust: draw(0.9) }, moves: { wa_bolt: { from: 'bow', keys: KNEEL }, wa_volley: { from: 'bow', keys: FAN }, wa_icicles: { from: 'bow', keys: HIGH } }, clips: { death: POST } },
  frost_weaver: { tense: 0.6, wind: { castUp: cast(0.8, 1.5), castGround: cast(0.7, 1), cast: swing(0.7), we_snuff: cast(1, 4) }, moves: { we_snuff: { k: SMOTHER, o: { strike: true, heft: 0.3, blend: 0.2 } }, we_needle: { from: 'cast', keys: NEEDLE, o: { strike: true, heft: 0.5 } } }, clips: { castUp: { o: { strike: true, heft: 0.3 } }, castGround: { o: { strike: true, heft: 0.4 } }, death: UNRAVEL } },
  warmth_thief: { tense: 0.6, wind: { attack1: draw(1), channel: inhale(0.9), roar: scrape(0.4) }, clips: { death: LAST_WARMTH } },
  glacier: { tense: 0.7, wind: { slam: heft(0.7), sweep: swing(0.7), throw: heft(0.6) } },
  snow_warden: { wind: { sweep: swing(1), thrust: draw(1.1), dash: (p, t, u) => scrape(1.1)(p, t, u < 0.4 ? 0 : (u - 0.4) / 0.6), slam: heft(1.1), throw: swing(0.8), roar: inhale(1) }, clips: { dash: { keys: DIG_IN } }, stagger: reelAs('shake', 0.9), fall: 1.2 },
  // Edda bleibt sparsam: Sie wiegt sich in alles hinein, nur Sturm und Schlag kosten sie Kraft
  frost_nurse: { tense: 0.5, wind: { sweep: swing(0.6), slam: heft(0.7), castGround: cast(0.35, 1), throw: swing(0.6), castUp: cast(0.7, 3), roar: cast(0.8, 1.5), summon: inhale(0.9) }, stagger: reelAs('grope', 0.6, 0.9), fall: 0.5 },
};

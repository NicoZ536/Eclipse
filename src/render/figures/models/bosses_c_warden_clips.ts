/** Bewegungen Halvars. Er kämpft nicht, er räumt: Jeder Angriff ist ein Handgriff mit der Schneeschaufel, schwer angesetzt und mit einem Seufzer beendet. Zeiten nach anim/timing.ts, Berührung bei u = 1,06. */
import type { V3 } from '../core/rig';
import { C, type Key, type Pose } from '../anim/pose';
import type { ClipSet, MoveSet } from '../anim/clips';
import { join } from '../anim/strikes';
import { heavyClips } from './bosses_b_clips';
import { later, shop } from './wardens_craft';

/** Grundhaltung: gebeugt, die Schaufel schräg vor sich im Schnee */
export const HALVAR: Omit<Key, 'u'> = { hip: [0, -0.07, 0], hipR: [0.02, -0.08, 0.02], spine: [0.08, 0.02, 0], chest: [0.08, 0.03, 0.03], head: [-0.08, 0.04, -0.04], R: [-0.28, -0.5, 0.6], dR: [0.04, -0.86, 0.5], L: [0.2, -0.3, 0.6], dL: [0, 0, 1], two: 1, fR: [-0.05, 0, -0.1], fL: [0.05, 0, 0.14] };
const TWO = { two: 1 } as const;
/** Schaufelrichtungen stehen unten so, wie man sie sieht (−Y = Boden); die Pose rechnet im Brustsystem, darum wird die Beugung von Hüfte, Rücken und Brust herausgedreht */
const seen = (keys: Key[]): Key[] => { const bow = { hipR: 0, spine: 0, chest: 0 }; return keys.map((k) => { for (const n of ['hipR', 'spine', 'chest'] as const) if (k[n]) bow[n] = k[n]![0]; if (!k.dR) return k; const p = bow.hipR + bow.spine + bow.chest, c = Math.cos(p), s = Math.sin(p), [x, y, z] = k.dR; return { ...k, dR: [x, y * c + z * s, z * c - y * s] as V3 }; }); };
/** Nachzittern des Leibs nach einem harten Aufprall */
const jar = (amp: number, from = 1.06) => (p: Pose, _t: number, u: number) => { if (u < from || u > from + 1) return; const k = amp * Math.exp(-(u - from) * 5) * Math.min(1, (u - from) * 30); /* setzt weich ein, sonst springt der Kopf */ p[C.chest]! += Math.sin(u * 60) * k; p[C.head]! += Math.sin(u * 66 + 1) * k; p[C.R + 1]! += Math.sin(u * 71) * k * 0.6; };
/** schwerer Atem im Halt */
const pant = (p: Pose, t: number, k: number) => { const b = Math.sin(t * 3.1); p[C.chest]! += 0.07 * b * k; p[C.spine]! += 0.025 * b * k; p[C.head]! += 0.05 * Math.sin(t * 3.1 - 0.8) * k; p[C.L + 1]! += 0.03 * b * k; };

/** auf ein Knie gesunken, die Schaufel als Stütze */
const KNEEL: Omit<Key, 'u'> = { hip: [0, -0.56, 0], hipR: [0.18, 0.06, 0], spine: [0.32, 0, 0.03], chest: [0.28, 0, 0.06], head: [0.36, 0, 0.06], R: [-0.46, 0.42, 0.46], dR: [0, -0.8, 0.6], two: 1, fR: [-0.14, 0.02, -0.5, 1.35], fL: [0.16, 0, 0.3] };
const { blow, scene } = shop(HALVAR);
/** Der Schnee ist schwer: Er setzt tief an, zieht aus dem Rücken und lässt sich von der Schaufel mitnehmen */
// Freiräumen: Schaufel hochkant weit hinter die rechte Hüfte, das Blatt schiebt den Schnee vor sich her und kippt ihn links ab; die Ladung reißt ihn einen Schritt mit
const SWEEP: Key[] = [
  { u: 0.2, ...TWO, hip: [0.07, -0.1, 0.02], hipR: [0.06, 0.16, -0.04], spine: [0.12, 0.08, -0.03], chest: [0.1, 0.12, -0.04], head: [-0.12, -0.1, 0], R: [-0.14, -0.52, 0.6], dR: [0.3, -0.76, 0.5] },
  { u: 0.5, ...TWO, hip: [-0.08, -0.18, -0.05], hipR: [0.1, -0.46, 0.05], spine: [0.16, -0.3, 0.03], chest: [0.12, -0.36, 0.06], head: [-0.12, 0.75, 0], R: [-0.52, -0.46, 0.1], dR: [-0.66, -0.5, -0.4], fR: [-0.14, 0, -0.26, 0, -0.4], fL: [0.1, 0, 0.2, 0, 0.1] },
  { u: 0.86, hip: [-0.15, -0.3, -0.12], hipR: [0.14, -0.74, 0.08], spine: [0.2, -0.46, 0.05], chest: [0.14, -0.58, 0.12], head: [-0.16, 1.15, -0.04], R: [-0.5, -0.42, -0.1], dR: [-0.5, -0.32, -0.8], fR: [-0.14, 0, -0.26, 0, -0.45], fL: [0.12, 0.05, 0.16, -0.25, 0.1] },
  { u: 0.97, R: [-0.46, -0.5, 0.42], dR: [-0.95, -0.38, 0.1] },
  { u: 1.06, ...TWO, hip: [0.05, -0.34, 0.14], hipR: [0.2, 0.2, 0], spine: [0.22, 0.06, 0], chest: [0.18, 0.0, 0], head: [-0.34, -0.1, 0], R: [-0.14, -0.5, 0.74], dR: [-0.18, -0.42, 0.9], fR: [-0.14, 0, -0.26, 0.5, -0.2], fL: [0.17, 0, 0.42, 0, 0.1] },
  { u: 1.36, hip: [0.18, -0.3, 0.14], hipR: [0.14, 0.5, -0.09], spine: [0.14, 0.32, -0.05], chest: [0.06, 0.44, -0.14], head: [-0.16, -0.75, 0.06], R: [0.36, -0.28, 0.58], dR: [0.86, 0.02, 0.5], fR: [-0.12, 0, -0.2, 0.9, 0.15], fL: [0.17, 0, 0.42, 0, 0.3] },
  // die Ladung ist fort, das leere Blatt zieht noch nach: Er fängt sich mit dem rechten Fuß
  { u: 1.72, hip: [0.15, -0.22, 0.12], hipR: [0.1, 0.56, -0.05], spine: [0.1, 0.34, -0.02], chest: [0.02, 0.5, -0.08], head: [-0.1, -0.85, 0], R: [0.42, -0.16, 0.5], dR: [0.94, 0.14, 0.16], fR: [-0.06, 0, -0.04, 0.2, 0.1], fL: [0.17, 0, 0.42, 0, 0.3] },
  { u: 2.3, ...TWO, hip: [0.04, -0.2, 0.05], hipR: [0.14, 0.18, 0], spine: [0.24, 0.1, 0], chest: [0.2, 0.1, 0], head: [-0.06, -0.3, 0], R: [0.06, -0.54, 0.62], dR: [0.5, -0.66, 0.5], fR: [-0.08, 0, -0.06, 0.05], fL: [0.12, 0, 0.3] },
];
// Zu Tuch und Pelz heraus: ohne das Eis dreht er sich weiter und räumt auch mit der Rückhand, von links hoch gegen den Wall
const SWEEP2: Key[] = [
  { u: 0.18, ...TWO, hip: [-0.08, -0.12, 0], hipR: [0.06, -0.24, 0.05], spine: [0.1, -0.12, 0.03], chest: [0.08, -0.16, 0.05], head: [-0.1, 0.24, 0], R: [-0.36, -0.44, 0.5], dR: [-0.4, -0.6, 0.6] },
  { u: 0.48, ...TWO, hip: [0.1, -0.2, -0.04], hipR: [0.1, 0.5, -0.06], spine: [0.16, 0.3, -0.03], chest: [0.1, 0.36, -0.06], head: [-0.12, -0.75, 0], R: [0.36, -0.46, 0.5], dR: [0.84, -0.42, 0.1], fR: [-0.1, 0, 0.16, 0, -0.1], fL: [0.14, 0, -0.2, 0, 0.4] },
  { u: 0.86, hip: [0.17, -0.34, -0.1], hipR: [0.14, 0.82, -0.1], spine: [0.2, 0.46, -0.05], chest: [0.12, 0.56, -0.12], head: [-0.16, -1.15, 0.04], R: [0.5, -0.44, 0.36], dR: [0.82, -0.34, -0.46], fR: [-0.12, 0.06, 0.12, -0.25, -0.1], fL: [0.14, 0, -0.2, 0, 0.5] },
  { u: 0.97, R: [0.4, -0.5, 0.56], dR: [0.92, -0.36, 0.3] },
  { u: 1.06, ...TWO, hip: [-0.04, -0.36, 0.16], hipR: [0.2, -0.16, 0], spine: [0.22, -0.06, 0], chest: [0.18, 0, 0], head: [-0.34, 0.1, 0], R: [0.04, -0.5, 0.76], dR: [0.16, -0.42, 0.9], fR: [-0.18, 0, 0.46, 0, -0.1], fL: [0.14, 0, -0.24, 0.5, 0.2] },
  { u: 1.36, hip: [-0.18, -0.26, 0.16], hipR: [0.06, -0.52, 0.1], spine: [0.02, -0.34, 0.06], chest: [-0.06, -0.42, 0.16], head: [-0.04, 0.8, -0.06], R: [-0.5, 0.06, 0.56], dR: [-0.8, 0.44, 0.4], fR: [-0.18, 0, 0.46, 0, -0.3], fL: [0.12, 0, -0.2, 0.9, -0.1] },
  { u: 1.74, hip: [-0.14, -0.18, 0.14], hipR: [0.02, -0.56, 0.06], spine: [-0.02, -0.34, 0.03], chest: [-0.08, -0.46, 0.1], head: [0, 0.85, 0], R: [-0.56, 0.16, 0.4], dR: [-0.86, 0.5, 0.02], fR: [-0.18, 0, 0.46, 0, -0.3], fL: [0.08, 0, 0, 0.2, 0] },
  { u: 2.3, ...TWO, hip: [-0.03, -0.22, 0.05], hipR: [0.14, -0.2, 0], spine: [0.26, -0.08, 0], chest: [0.24, -0.1, 0], head: [-0.06, 0.24, 0], R: [-0.32, -0.5, 0.58], dR: [-0.3, -0.74, 0.55], fR: [-0.12, 0, 0.3], fL: [0.1, 0, 0.02] },
];
// Beiseiteschieben: haut das Blatt flach in den Schnee, legt die Schulter hinter den Stiel und schiebt mit zwei Schritten weg
const PUSH: Key[] = [
  { u: 0.18, ...TWO, hip: [0, -0.06, -0.06], hipR: [-0.02, -0.14, 0], spine: [0, -0.08, 0], chest: [-0.06, -0.1, 0], head: [0, 0.2, 0], R: [-0.24, -0.24, 0.58], dR: [0.02, -0.3, 0.95] },
  { u: 0.34, ...TWO, hip: [0, -0.28, 0.02], hipR: [0.24, -0.14, 0], spine: [0.26, -0.08, 0], chest: [0.18, -0.12, 0], head: [-0.36, 0.25, 0], R: [-0.24, -0.62, 0.46], dR: [0.05, -0.74, 0.66], fR: [-0.08, 0, -0.26, 0.1], fL: [0.09, 0, 0.18] },
  { u: 0.6, hip: [-0.04, -0.3, -0.14], hipR: [0.24, -0.38, 0.02], spine: [0.26, -0.18, 0], chest: [0.18, -0.24, 0.04], head: [-0.44, 0.65, 0], R: [-0.34, -0.6, 0.2], dR: [0.06, -0.66, 0.75], fR: [-0.12, 0, -0.42, 0.3, -0.3], fL: [0.09, 0, 0.18] },
  { u: 0.86, hip: [-0.06, -0.42, -0.26], hipR: [0.28, -0.56, 0.04], spine: [0.28, -0.26, 0], chest: [0.2, -0.34, 0.08], head: [-0.5, 0.95, 0], R: [-0.38, -0.58, 0.04], dR: [0.06, -0.58, 0.8], fR: [-0.12, 0, -0.42, 0.55, -0.35], fL: [0.1, 0.09, 0.12, -0.3] },
  { u: 1.06, ...TWO, hip: [0.02, -0.38, 0.24], hipR: [0.4, 0.16, 0], spine: [0.26, 0.08, 0], chest: [0.12, 0.1, 0], head: [-0.68, -0.14, 0], R: [-0.08, -0.5, 0.8], dR: [0, -0.46, 0.89], fR: [-0.12, 0, -0.5, 0.85, -0.2], fL: [0.13, 0, 0.46] },
  { u: 1.36, hip: [0.02, -0.32, 0.36], hipR: [0.4, 0.26, 0], spine: [0.22, 0.12, 0], chest: [0.02, 0.18, 0], head: [-0.62, -0.36, 0], R: [-0.02, -0.3, 0.92], dR: [0, -0.16, 0.98], fR: [-0.12, 0, -0.42, 1.05, 0], fL: [0.13, 0, 0.46] },
  { u: 1.78, hip: [0, -0.3, 0.3], hipR: [0.32, 0.12, 0], spine: [0.26, 0.05, 0], chest: [0.14, 0.05, 0], head: [-0.5, -0.1, 0], R: [-0.06, -0.46, 0.8], dR: [0, -0.4, 0.92], fR: [-0.1, 0, -0.08, 0.2], fL: [0.13, 0, 0.44] },
  { u: 2.36, ...TWO, hip: [0, -0.18, 0.1], hipR: [0.1, -0.04, 0], spine: [0.16, 0, 0], chest: [0.08, 0, 0], head: [-0.1, 0, 0], R: [-0.18, -0.46, 0.64], dR: [0.05, -0.76, 0.64], fR: [-0.08, 0, -0.08, 0.05], fL: [0.1, 0, 0.3] },
];
// Jetzt mit Wut: drückt nicht mehr, er rammt; das Blatt reißt am Ende steil nach oben
const PUSH2: Key[] = [
  { u: 0.86, hip: [-0.08, -0.48, -0.32], hipR: [0.34, -0.72, 0.06], spine: [0.32, -0.32, 0], chest: [0.22, -0.42, 0.1], head: [-0.56, 1.2, 0], R: [-0.42, -0.56, -0.08], dR: [0.04, -0.5, 0.86] },
  { u: 1.36, hip: [0.02, -0.18, 0.38], hipR: [0.1, 0.34, 0], spine: [-0.04, 0.16, 0], chest: [-0.14, 0.24, 0], head: [-0.1, -0.5, 0], R: [-0.04, 0.24, 0.86], dR: [0, 0.6, 0.8] },
  { u: 1.78, hip: [0, -0.2, 0.3], hipR: [0.1, 0.2, 0], spine: [0.04, 0.1, 0], chest: [0, 0.12, 0], head: [-0.16, -0.25, 0], R: [-0.02, -0.02, 0.82], dR: [0, 0.2, 0.98] },
];
// Eis aufhacken: Schaufel im weiten Bogen seitlich über den Kopf, auf die Zehen, dann fährt die Kante senkrecht hinein. Danach hebelt er sie mit dem Körpergewicht los
const HACK: Key[] = [
  { u: 0.22, ...TWO, hip: [0, -0.24, 0], hipR: [0.2, -0.06, 0], spine: [0.26, -0.04, 0], chest: [0.18, -0.06, 0], head: [-0.2, 0.1, 0], R: [-0.22, -0.56, 0.5], dR: [-0.2, -0.8, 0.5], fR: [-0.12, 0, -0.14], fL: [0.12, 0, 0.12] },
  { u: 0.46, ...TWO, hip: [-0.04, -0.12, -0.06], hipR: [0, -0.26, 0.04], spine: [0, -0.16, 0.03], chest: [-0.06, -0.2, 0.06], head: [-0.04, 0.4, 0], R: [-0.44, 0.02, 0.5], dR: [-0.72, 0.42, 0.54] },
  { u: 0.7, hip: [0, 0.02, -0.09], hipR: [-0.12, -0.1, 0], spine: [-0.18, -0.08, 0], chest: [-0.24, -0.1, 0], head: [0.2, 0.15, 0], R: [-0.16, 0.6, 0.38], dR: [-0.2, 0.94, -0.28] },
  { u: 0.86, hip: [0, 0.07, -0.12], hipR: [-0.17, 0, 0], spine: [-0.24, 0, 0], chest: [-0.33, 0, 0], head: [0.32, 0, 0], R: [-0.08, 0.76, 0.3], dR: [0, 0.8, -0.6], fR: [-0.12, 0, -0.14, 0.7], fL: [0.12, 0.02, 0.12, 0.5], root: [0, 0, 0, 0.03, 0] },
  { u: 0.97, hip: [0, -0.04, 0.02], R: [-0.08, 0.56, 0.64], dR: [0, 0.55, 0.84] },
  { u: 1.06, ...TWO, hip: [0, -0.34, 0.14], hipR: [0.32, 0, 0], spine: [0.32, 0, 0], chest: [0.28, 0, 0], head: [-0.54, 0, 0], R: [-0.08, -0.1, 0.72], dR: [0, -0.86, 0.5], fR: [-0.15, 0, -0.26, 0.55], fL: [0.15, 0, 0.36], root: [0, 0, 0, 0, 0] },
  { u: 1.2, hip: [0, -0.48, 0.14], hipR: [0.38, 0, 0], spine: [0.38, 0, 0], chest: [0.34, 0, 0], head: [-0.62, 0, 0], R: [-0.08, -0.14, 0.72], dR: [0, -0.88, 0.48] },
  { u: 1.6, hip: [0, -0.4, 0.1], hipR: [0.32, 0, 0], spine: [0.3, 0, 0], chest: [0.24, 0, 0], head: [-0.4, 0, 0], R: [-0.08, -0.1, 0.72], dR: [0, -0.86, 0.5], fR: [-0.15, 0, -0.26, 0.5], fL: [0.15, 0, 0.36] },
  // Hebeln: ruckt zweimal am Stiel, das Blatt bricht frei
  { u: 1.84, hip: [0, -0.5, -0.06], hipR: [0.26, 0.05, 0], spine: [0.38, 0.03, 0], chest: [0.34, 0.05, 0], head: [-0.4, -0.05, 0], R: [-0.08, -0.3, 0.62], dR: [0, -0.7, 0.72] },
  { u: 1.98, hip: [0, -0.42, 0], hipR: [0.28, 0, 0], spine: [0.32, 0, 0], chest: [0.28, 0, 0], head: [-0.36, 0, 0], R: [-0.08, -0.2, 0.66], dR: [0, -0.76, 0.65] },
  { u: 2.18, hip: [0, -0.44, -0.16], hipR: [0.16, 0, 0], spine: [0.3, 0, 0], chest: [0.26, 0, 0], head: [-0.24, 0, 0], R: [-0.08, -0.4, 0.58], dR: [0, -0.36, 0.93], fR: [-0.15, 0, -0.26, 0.2], fL: [0.15, 0, 0.36, -0.2] },
  { u: 2.5, ...TWO, hip: [0, -0.18, -0.05], hipR: [0.06, 0, 0], spine: [0.16, 0, 0], chest: [0.1, 0, 0], head: [0, 0, 0], R: [-0.16, -0.42, 0.62], dR: [0.05, -0.5, 0.86], fR: [-0.1, 0, -0.16], fL: [0.1, 0, 0.22] },
];
// Mit voller Wut: ein Satz mit beiden Füßen, und nach dem Einschlag stampft er das Blatt mit dem Stiefel nach
const HACK2: Key[] = [
  { u: 0.7, hip: [0, -0.02, -0.1], root: [0, 0, 0, 0, 0] }, { u: 0.86, hip: [0, 0.05, -0.1], root: [0, 0, 0, 0.14, 0], fR: [-0.12, 0.06, -0.24, 1], fL: [0.12, 0.08, -0.06, 0.7] },
  { u: 0.97, root: [0, 0, 0, 0.13, 0] }, { u: 1.06, hip: [0, -0.4, 0.14], root: [0, 0, 0, 0, 0], fR: [-0.18, 0, -0.2, 0.4], fL: [0.18, 0, 0.3] }, { u: 1.2, hip: [0, -0.58, 0.14] },
  { u: 1.6, fR: [-0.06, 0.34, 0.24, -0.5], hip: [0.08, -0.26, 0.08], spine: [0.2, 0, 0], chest: [0.1, 0, 0] }, { u: 1.84, fR: [-0.04, 0.05, 0.5, 0.1], hip: [0.04, -0.34, 0.2], spine: [0.36, 0, 0] }, { u: 1.98, fR: [-0.04, 0.05, 0.5, 0.1] }, { u: 2.18, fR: [-0.12, 0, -0.1, 0.1] },
];
// Volle Schaufel: sticht tief ein, kniet fast, wuchtet die Ladung über die rechte Schulter und wirft sie im hohen Bogen mit dem ganzen Rücken
const LOAD: Key[] = [
  { u: 0.2, ...TWO, hip: [0, -0.2, -0.08], hipR: [0.14, -0.24, 0], spine: [0.14, -0.12, 0], chest: [0.1, -0.16, 0], head: [-0.2, 0.3, 0], R: [-0.3, -0.5, 0.4], dR: [-0.05, -0.62, 0.78], fR: [-0.12, 0, -0.28, 0.2], fL: [0.12, 0, 0.14] },
  { u: 0.36, ...TWO, hip: [0.02, -0.46, 0.12], hipR: [0.4, -0.04, 0], spine: [0.36, -0.02, 0], chest: [0.26, -0.04, 0], head: [-0.34, 0.05, 0], R: [-0.1, -0.6, 0.74], dR: [0, -0.36, 0.93], fR: [-0.12, 0, -0.28, 0.6], fL: [0.13, 0, 0.3] },
  { u: 0.46, hip: [0.02, -0.5, 0.1], R: [-0.1, -0.56, 0.72], dR: [0, -0.1, 1] },
  { u: 0.64, hip: [-0.06, -0.26, -0.02], hipR: [0.08, -0.36, 0.02], spine: [0.06, -0.24, 0.02], chest: [-0.02, -0.28, 0.08], head: [-0.05, 0.75, 0], R: [-0.36, -0.1, 0.56], dR: [-0.35, 0.62, 0.7], fR: [-0.12, 0, -0.28, 0.1, -0.2], fL: [0.13, 0, 0.3] },
  { u: 0.86, hip: [-0.12, -0.2, -0.2], hipR: [-0.12, -0.64, 0.04], spine: [-0.18, -0.34, 0.06], chest: [-0.24, -0.42, 0.12], head: [0.12, 1.25, 0], R: [-0.36, 0.26, 0.26], dR: [-0.32, 0.7, -0.64], fR: [-0.12, 0, -0.28, 0, -0.35], fL: [0.12, 0.08, 0.2, -0.3] },
  { u: 1.06, ...TWO, hip: [0.02, -0.2, 0.14], hipR: [0.14, 0.18, 0], spine: [0.1, 0.1, 0], chest: [0.06, 0.1, 0], head: [-0.2, -0.14, 0], R: [-0.14, 0.32, 0.74], dR: [-0.05, 0.5, 0.86], fR: [-0.12, 0, -0.32, 0.7], fL: [0.14, 0, 0.42] },
  { u: 1.32, hip: [0.05, -0.32, 0.26], hipR: [0.32, 0.26, 0], spine: [0.3, 0.12, 0], chest: [0.26, 0.14, 0], head: [-0.5, -0.32, 0], R: [0.02, -0.2, 0.9], dR: [0.1, -0.2, 0.97], fR: [-0.1, 0, -0.26, 1.05], fL: [0.14, 0, 0.42] },
  { u: 1.8, hip: [0.02, -0.26, 0.2], hipR: [0.24, 0.1, 0], spine: [0.3, 0.04, 0], chest: [0.26, 0.04, 0], head: [-0.4, -0.1, 0], R: [-0.06, -0.52, 0.76], dR: [0.05, -0.56, 0.82], fR: [-0.08, 0, 0.02, 0.1], fL: [0.14, 0, 0.42] },
  { u: 2.4, ...TWO, hip: [0, -0.14, 0.07], hipR: [0.04, 0, 0], spine: [0.12, 0, 0], chest: [0.04, 0, 0], head: [-0.05, 0, 0], R: [-0.18, -0.48, 0.64], dR: [0.06, -0.74, 0.66], fR: [-0.08, 0, 0], fL: [0.1, 0, 0.26] },
];
// Ohne Eis auf den Schultern: dreht sich mit der Ladung einmal ganz herum und schleudert sie
const LOAD2: Key[] = [
  { u: 0, root: [0, 0, 0, 0, 0] }, { u: 0.5, root: [0, 0, 0, 0, 0] }, { u: 0.64, root: [0.9, 0, 0, 0, 0], fR: [-0.14, 0.05, 0.1, 0.2], fL: [0.14, 0, 0.02] }, { u: 0.76, root: [2.3, 0, 0, 0, 0], fR: [-0.14, 0, 0.14], fL: [0.14, 0.08, -0.1, 0.3] },
  { u: 0.86, root: [3.8, 0, 0, 0.03, 0], hip: [-0.08, -0.28, -0.08], hipR: [0, -0.4, 0.04], spine: [0, -0.24, 0.05], chest: [-0.06, -0.3, 0.1], head: [-0.05, 0.8, 0], R: [-0.46, -0.04, 0.46], dR: [-0.8, 0.42, -0.2], fR: [-0.14, 0.03, -0.1, 0.3], fL: [0.14, 0.03, 0.14] },
  { u: 0.97, root: [5.6, 0, 0, 0.02, 0], R: [-0.36, 0.16, 0.66], dR: [-0.7, 0.5, 0.5] }, { u: 1.06, root: [Math.PI * 2, 0, 0, 0, 0] }, { u: 3, root: [Math.PI * 2, 0, 0, 0, 0] },
];
// Schneepflug: haut das Blatt in den Schnee, scharrt, dann rennt er tief hinter der Schaufel her; am Ende stemmt er sich zurück und wischt sich die Stirn
const PLOW: Key[] = [
  { u: 0.18, ...TWO, hip: [0, 0, -0.12], hipR: [-0.12, -0.12, 0], spine: [-0.12, -0.06, 0], chest: [-0.18, -0.08, 0], head: [0.04, 0.1, 0], R: [-0.24, 0.24, 0.6], dR: [0, 0.6, 0.8], fR: [-0.1, 0, -0.26, 0.2], fL: [0.1, 0.12, 0.14, -0.2] },
  { u: 0.3, ...TWO, hip: [0, -0.36, 0.06], hipR: [0.34, 0, 0], spine: [0.34, 0, 0], chest: [0.24, 0, 0], head: [-0.46, 0, 0], R: [-0.12, -0.56, 0.64], dR: [0.02, -0.7, 0.7], fR: [-0.1, 0, -0.3, 0.4], fL: [0.1, 0, 0.26] },
  { u: 0.46, hip: [0, -0.28, -0.08], hipR: [0.24, 0.05, 0], spine: [0.26, 0, 0], chest: [0.16, 0, 0], head: [-0.44, 0, 0], fR: [-0.1, 0.16, -0.1, 0.1] }, { u: 0.56, fR: [-0.1, 0, -0.5, 0.75], hip: [0, -0.32, -0.16] },
  { u: 0.68, fR: [-0.1, 0.15, -0.12, 0.1], hip: [0.02, -0.3, -0.12] }, { u: 0.8, fR: [-0.1, 0, -0.52, 0.8], hip: [0, -0.4, -0.24], hipR: [0.36, 0, 0], spine: [0.3, 0, 0], chest: [0.14, 0, 0], head: [-0.6, 0, 0], R: [-0.12, -0.62, 0.42], dR: [0.02, -0.6, 0.8], fL: [0.1, 0, 0.18] },
  { u: 1.08, ...TWO, hip: [0, -0.3, 0.16], hipR: [0.5, 0, 0], spine: [0.3, 0, 0], chest: [0.12, 0, 0], head: [-0.78, 0, 0], R: [-0.1, -0.44, 0.78], dR: [0.02, -0.56, 0.83] },
  { u: 1.95, ...TWO, hip: [0, -0.3, 0.16], hipR: [0.5, 0, 0], spine: [0.3, 0, 0], chest: [0.12, 0, 0], head: [-0.78, 0, 0], R: [-0.1, -0.44, 0.78], dR: [0.02, -0.56, 0.83] },
  { u: 2.12, two: 1, hip: [0, -0.36, -0.18], hipR: [-0.12, 0, 0], spine: [0.02, 0, 0], chest: [-0.04, 0, 0], head: [-0.1, 0, 0], R: [-0.14, -0.42, 0.7], dR: [0.04, -0.4, 0.9], fR: [-0.12, 0, -0.14], fL: [0.12, 0, 0.44, -0.3] },
  { u: 2.45, two: 0, hip: [0, -0.12, -0.02], hipR: [0, 0, 0], spine: [0.12, 0, 0], chest: [0.04, 0.1, 0], head: [0.1, -0.1, 0.14], R: [-0.4, -0.36, 0.5], dR: [-0.05, -0.92, 0.3], L: [0.04, 0.24, 0.5], dL: [-1, 0.2, 0.2], fR: [-0.1, 0, -0.1], fL: [0.1, 0, 0.2] },
  { u: 2.7, two: 0, L: [-0.12, 0.3, 0.48], dL: [-1, 0.2, 0.2], head: [0.12, 0.1, 0.1] },
];
// Dachlawine: Hand an den Mund, die Schaufel hoch, ein Ruf ins Gebälk, und noch einer; der Stiel zeigt, wo es herunterkommt
const CALL: Key[] = [
  { u: 0.3, two: 0, hip: [0, -0.2, 0.03], hipR: [0.14, 0.1, 0], spine: [0.3, 0.06, 0], chest: [0.24, 0.08, 0], head: [0.16, -0.1, 0], R: [-0.46, -0.56, 0.4], dR: [-0.1, -0.85, 0.4], L: [0.34, -0.6, 0.4], fR: [-0.12, 0, -0.1], fL: [0.12, 0, 0.12] },
  { u: 0.62, two: 0, hip: [-0.05, -0.08, -0.04], hipR: [0, -0.16, 0], spine: [0.04, -0.1, 0], chest: [0, -0.12, 0], head: [-0.1, 0.2, 0], R: [-0.66, 0.0, 0.36], dR: [-0.6, 0.6, 0.5], L: [0.12, -0.1, 0.44] },
  { u: 0.9, two: 0, hip: [-0.05, 0.02, -0.08], hipR: [-0.12, -0.2, 0], spine: [-0.2, -0.1, 0], chest: [-0.28, -0.08, 0], head: [-0.24, 0.3, 0], R: [-0.64, 0.42, 0.2], dR: [-0.25, 0.96, -0.1], L: [-0.02, 0.24, 0.42], dL: [-0.5, 0.8, 0.4], jaw: 0.2, fR: [-0.15, 0, -0.16, 0, -0.2], fL: [0.15, 0, 0.16] },
  { u: 1.06, hip: [0.03, -0.1, 0.08], hipR: [-0.02, 0.1, 0], spine: [-0.12, 0.06, 0], chest: [-0.2, 0.1, 0], head: [-0.44, -0.1, 0], R: [-0.64, 0.56, 0.24], dR: [-0.2, 0.96, 0.15], L: [-0.02, 0.24, 0.44], dL: [-0.5, 0.8, 0.4], jaw: 1, fR: [-0.15, 0, -0.16, 0.25, -0.2], fL: [0.15, 0, 0.26] },
  { u: 1.6, hip: [0, -0.16, 0.02], hipR: [0.02, 0.0, 0], spine: [0.04, 0, 0], chest: [-0.04, 0, 0], head: [-0.2, 0, 0], R: [-0.66, 0.34, 0.2], dR: [-0.4, 0.9, 0.1], jaw: 0.1 },
  { u: 2.0, two: 0, hip: [0.02, -0.04, 0.08], hipR: [-0.08, 0.06, 0], spine: [-0.2, 0.04, 0], chest: [-0.28, 0.08, 0], head: [-0.46, 0.1, 0], R: [-0.64, 0.56, 0.2], dR: [-0.2, 0.97, 0.05], L: [-0.02, 0.24, 0.44], dL: [-0.5, 0.8, 0.4], jaw: 1, fR: [-0.15, 0, -0.16, 0.25, -0.2], fL: [0.15, 0, 0.26] },
  { u: 2.5, two: 0, hip: [0, -0.14, 0], hipR: [0.06, 0, 0], spine: [0.14, 0, 0], chest: [0.1, 0, 0], head: [-0.3, 0.3, 0], R: [-0.5, -0.36, 0.44], dR: [-0.1, -0.8, 0.5], L: [0.34, -0.5, 0.4], jaw: 0, fR: [-0.1, 0, -0.12], fL: [0.1, 0, 0.18] },
];

const SWEEPS = blow(SWEEP, { swing: 0.2, follow: 0.2, side: 1 }), PUSHES = blow(PUSH, { swing: 0.18, follow: 0.2, heft: 0.6 }), HACKS = blow(HACK, { swing: 0.2, heft: 1, add: jar(0.07) }), LOADS = blow(LOAD, { swing: 0.2, follow: 0.18, side: 0.6 });
const CALLS = blow(CALL, { swing: 0.2, heft: 0.4, ebb: 0.4, add: (p, t, u) => { if (u > 1.04 && u < 2.1) { const k = Math.min(1, (u - 1.04) * 8) * Math.min(1, (2.1 - u) * 8); p[C.chest]! += Math.sin(t * 33) * 0.014 * k; p[C.head]! += Math.sin(t * 37) * 0.024 * k; } } });
export const WARDEN_CLIPS: ClipSet = {
  ...heavyClips({ roarR: [-0.64, 0.46, 0.2], roarD: [-0.2, 0.97, 0.05], roarL: [0.75, -0.2, 0.2] }),
  sweep: SWEEPS, thrust: PUSHES, slam: HACKS, throw: LOADS, attack1: SWEEPS, attack2: PUSHES, heavy: HACKS,
  dash: { k: seen(PLOW), o: { run: true, blend: 0.16, add: (p, t, u) => { if (u > 1.05 && u < 2) { p[C.R + 1]! += Math.sin(t * 46) * 0.014; p[C.chest]! += Math.sin(t * 38) * 0.014; } } } }, roar: CALLS,
  // Taumeln: Es reißt ihm die Beine weg, er fängt sich an der Schaufel, will hoch und sackt zurück
  stagger: scene(1.2, [
    { u: 0.1, hip: [0.05, -0.08, -0.24], hipR: [-0.28, 0.2, 0.05], spine: [-0.22, 0.14, 0.06], chest: [-0.28, 0.2, 0.1], head: [0.4, -0.2, 0.1], R: [-0.7, 0.0, 0.35], dR: [-0.5, -0.6, 0.6], L: [0.85, 0.25, 0.2], two: 0, fR: [-0.1, 0, -0.44, 0.3], fL: [0.12, 0.1, 0.16, -0.35] },
    { u: 0.26, hip: [-0.06, -0.2, -0.18], hipR: [-0.02, -0.14, -0.06], spine: [0.06, -0.08, -0.04], chest: [0.02, -0.12, -0.08], head: [0.1, 0.2, -0.1], R: [-0.5, 0.2, 0.5], dR: [-0.3, -0.75, 0.6], L: [0.7, -0.2, 0.4] },
    { u: 0.46, hip: [0, -0.4, -0.04], hipR: [0.18, 0.05, 0], spine: [0.32, 0, 0.05], chest: [0.28, 0, 0.08], head: [0.24, 0, 0], R: [-0.2, 0.3, 0.6], dR: [-0.05, -0.85, 0.5], L: [0.3, -0.2, 0.6], two: 0.6, fR: [-0.14, 0.02, -0.46, 1.1], fL: [0.16, 0, 0.28] }, { u: 0.62, ...KNEEL, hip: [0, -0.64, 0] }, { u: 0.78, ...KNEEL, hip: [0, -0.54, 0] }, { u: 1, ...KNEEL } ],
    { fix: true, hold: true, blend: 0.06, add: (p, t) => { pant(p, t, Math.min(1, Math.max(0, t - 0.7) * 1.6)); } }),
  // Tod: Er stützt sich auf die Schaufel, legt noch einmal die Hand über die Augen und schaut den Pass hinunter, ob der Schlitten kommt. Dann sinkt die Hand, und er legt den Kopf auf den Stiel
  death: scene(3.4, [
    { u: 0.05, hip: [0.04, -0.1, -0.2], hipR: [-0.22, 0.12, 0.04], spine: [-0.18, 0.1, 0.04], chest: [-0.24, 0.12, 0.08], head: [0.3, 0, 0.1], R: [-0.6, -0.1, 0.45], dR: [-0.4, -0.75, 0.5], L: [0.8, 0.1, 0.25], two: 0, fR: [-0.1, 0, -0.4, 0.3], fL: [0.12, 0.06, 0.14, -0.2] },
    { u: 0.17, ...KNEEL, two: 0, L: [0.4, -0.6, 0.3], hip: [0, -0.62, 0], head: [0.4, 0, 0.06] }, { u: 0.24, ...KNEEL, two: 0, L: [0.36, -0.7, 0.36], hip: [0, -0.53, 0], head: [0.3, 0, 0.06] },
    { u: 0.4, ...KNEEL, two: 0, spine: [0.18, 0.08, 0.02], chest: [0.02, 0.12, 0.04], head: [-0.24, 0.42, 0], R: [-0.46, 0.2, 0.54], L: [-0.16, 0.4, 0.46], dL: [-1, 0.1, 0.2] }, { u: 0.53, ...KNEEL, two: 0, spine: [0.18, 0.1, 0.02], chest: [0.02, 0.16, 0.04], head: [-0.26, 0.6, 0.02], R: [-0.46, 0.2, 0.54], L: [-0.16, 0.41, 0.46], dL: [-1, 0.1, 0.2] },
    { u: 0.66, ...KNEEL, two: 0, hip: [0, -0.58, 0], spine: [0.3, 0.02, 0.02], chest: [0.22, 0.02, 0.04], head: [0.2, 0.3, 0.06], R: [-0.44, 0.34, 0.46], L: [0.3, -0.5, 0.5] },
    { u: 0.82, ...KNEEL, hip: [0, -0.63, 0], spine: [0.42, 0, 0.03], chest: [0.4, 0, 0.06], head: [0.62, 0.14, 0.14], R: [-0.44, 0.42, 0.4] }, { u: 1, ...KNEEL, hip: [0, -0.64, 0], spine: [0.45, 0, 0.03], chest: [0.43, 0, 0.06], head: [0.7, 0.12, 0.17], R: [-0.44, 0.42, 0.38] } ],
    { fix: true, hold: true, blend: 0.08, add: (p, t) => pant(p, t * 0.7, Math.max(0, 1 - t / 2.6)) }),
};
export const WARDEN_MOVES: MoveSet = {
  ...later(2, { hv_sweep: blow(SWEEP2, { swing: 0.2, follow: 0.2, side: -1 }), hv_push: blow(join(PUSH, PUSH2), { swing: 0.18, follow: 0.2, heft: 0.8 }), hv_slam: blow(join(HACK, HACK2), { swing: 0.2, heft: 1.2, add: jar(0.09) }), hv_load: blow(join(LOAD, LOAD2), { swing: 0.24, follow: 0.18, side: 0.8 }) }),
  // Auftritt (2,6 s): schippt noch eine Ladung beiseite, bemerkt die Helden, richtet sich auf und pflanzt die Schaufel vor sich
  intro: { o: { phased: false, dur: 2.6, fullBody: true, blend: 0.01, add: (p, t) => { if (t > 1.88) jar(0.05, 0)(p, t, (t - 1.88) * 1.2); } }, k: seen([
    { u: 0, ...TWO, hip: [0, -0.36, 0.06], hipR: [0.32, -0.5, 0], spine: [0.34, -0.1, 0], chest: [0.26, -0.1, 0], head: [0.1, 0, 0], R: [-0.12, -0.6, 0.62], dR: [0, -0.5, 0.86], fR: [-0.12, 0, -0.26, 0.3, -0.4], fL: [0.12, 0, 0.26] }, { u: 0.12, hip: [0, -0.4, 0.1], R: [-0.12, -0.58, 0.68], dR: [0, -0.42, 0.9] },
    { u: 0.27, hip: [0.02, -0.18, 0], hipR: [0.08, 0.1, 0], spine: [0.08, 0.24, 0], chest: [0.04, 0.3, 0], head: [0, 0, 0], R: [0.2, -0.1, 0.66], dR: [0.62, 0.5, 0.6] }, { u: 0.33, R: [0.32, -0.02, 0.56], dR: [0.92, 0.36, 0.1] },
    { u: 0.5, hip: [0, -0.16, 0], hipR: [0.08, 0, 0], spine: [0.2, 0.06, 0], chest: [0.16, 0.06, 0], head: [-0.35, 0, 0.1], R: [-0.06, -0.5, 0.66], dR: [0.2, -0.7, 0.65], fR: [-0.12, 0, -0.16], fL: [0.12, 0, 0.16] },
    { u: 0.66, two: 0.4, hip: [0, 0.02, -0.02], hipR: [-0.06, 0, 0], spine: [-0.08, 0, 0], chest: [-0.12, 0, 0], head: [-0.1, 0, 0], R: [-0.3, 0.3, 0.6], dR: [0, -0.98, 0.15], L: [0.2, -0.1, 0.6] }, { u: 0.72, two: 0, hip: [0, -0.12, 0.02], hipR: [0.04, 0, 0], spine: [0.04, 0, 0], chest: [-0.04, 0, 0], head: [-0.16, 0, 0], R: [-0.34, 0.02, 0.62], dR: [0, -0.99, 0.1], L: [0.4, -0.5, 0.3] },
    { u: 0.95, two: 0, hip: [0, -0.06, 0], hipR: [-0.02, 0, 0], spine: [0, 0, 0], chest: [-0.12, 0, 0], head: [-0.2, 0, 0], R: [-0.34, 0.06, 0.6], dR: [0, -0.99, 0.1], L: [0.52, -0.4, 0.2], jaw: 0.8, fR: [-0.12, 0, -0.12], fL: [0.12, 0, 0.14] } ]) },
  // Phasenwechsel (3,2 s): Dreimal stemmt er sich gegen das Eis auf dem Panzer, jedes Mal kommt er höher; beim dritten Mal sprengt es ab. Er schüttelt sich aus wie ein Bär, reißt die Schaufel hoch und haut sie vor sich hin
  phase: scene(3.2, [
    { u: 0.1, two: 0, hip: [0, -0.34, -0.04], hipR: [0.22, 0, 0], spine: [0.38, 0, 0], chest: [0.34, 0, 0], head: [0.42, 0, 0], R: [-0.34, -0.2, 0.5], dR: [0, -0.96, 0.2], L: [-0.14, -0.4, 0.42], dL: [-1, 0, 0.3], fR: [-0.14, 0, -0.16], fL: [0.14, 0, 0.16] },
    { u: 0.17, hip: [0, -0.22, -0.02], hipR: [0.12, 0.06, 0], spine: [0.22, 0.05, 0], chest: [0.12, 0.1, 0.06], head: [0.12, 0, 0.1], L: [0.3, -0.2, 0.44] }, { u: 0.23, hip: [0, -0.4, -0.04], hipR: [0.24, 0, 0], spine: [0.42, 0, 0], chest: [0.4, 0, 0], head: [0.5, 0, 0], L: [-0.16, -0.38, 0.4] },
    { u: 0.31, hip: [0, -0.16, 0], hipR: [0.06, -0.08, 0], spine: [0.12, -0.06, 0], chest: [0, -0.12, -0.08], head: [-0.02, 0, -0.12], R: [-0.5, -0.1, 0.44], L: [0.5, -0.1, 0.36] }, { u: 0.39, hip: [0, -0.5, -0.06], hipR: [0.28, 0, 0], spine: [0.48, 0, 0], chest: [0.46, 0, 0], head: [0.56, 0, 0], R: [-0.32, -0.1, 0.44], dR: [0, -0.96, 0.2], L: [-0.18, -0.34, 0.36], dL: [-1, 0, 0.3] },
    { u: 0.47, two: 0, hip: [0, 0.05, 0.04], hipR: [-0.14, 0, 0], spine: [-0.26, 0, 0], chest: [-0.4, 0, 0], head: [-0.44, 0, 0], R: [-0.78, 0.3, 0.26], dR: [-0.6, -0.2, 0.7], L: [0.92, 0.3, 0.0], dL: [0.8, 0.4, 0.2], jaw: 1, fR: [-0.2, 0, -0.14], fL: [0.2, 0, 0.14] }, { u: 0.55, hip: [0, -0.06, 0.02], spine: [-0.18, 0, 0], chest: [-0.3, 0, 0], head: [-0.3, 0, 0], R: [-0.76, 0.12, 0.3], dR: [-0.5, -0.5, 0.7], L: [0.9, 0.08, 0.05], jaw: 0.7 },
    { u: 0.59, hip: [0.05, -0.16, 0], hipR: [0.06, 0.16, 0.05], spine: [0.1, 0.14, 0.05], chest: [0.06, 0.26, 0.1], head: [0.14, 0.4, 0.2], jaw: 0.3 }, { u: 0.635, hip: [-0.05, -0.17, 0], hipR: [0.06, -0.16, -0.05], spine: [0.1, -0.14, -0.05], chest: [0.06, -0.26, -0.1], head: [0.14, -0.4, -0.2] }, { u: 0.68, hip: [0.03, -0.15, 0], hipR: [0.05, 0.1, 0.03], spine: [0.08, 0.08, 0.03], chest: [0.04, 0.16, 0.06], head: [0.08, 0.24, 0.12], R: [-0.6, 0.0, 0.4], L: [0.7, -0.2, 0.3] },
    { u: 0.77, ...TWO, hip: [0, 0.02, -0.06], hipR: [-0.1, 0, 0], spine: [-0.12, 0, 0], chest: [-0.18, 0, 0], head: [0, 0, 0], R: [-0.22, 0.44, 0.52], dR: [-0.1, 0.6, 0.8] }, { u: 0.84, ...TWO, hip: [0, -0.34, 0.08], hipR: [0.24, -0.06, 0], spine: [0.26, 0, 0], chest: [0.2, 0, 0], head: [-0.46, 0.06, 0], R: [-0.16, -0.36, 0.7], dR: [0.05, -0.8, 0.6], jaw: 1, fR: [-0.16, 0, -0.22], fL: [0.16, 0, 0.26] },
    { u: 0.93, ...TWO, hip: [0, -0.24, 0.04], hipR: [0.16, -0.1, 0], spine: [0.18, 0, 0], chest: [0.12, 0, 0], head: [-0.34, 0.1, 0], R: [-0.2, -0.46, 0.66], dR: [0.05, -0.8, 0.6], jaw: 0.4 } ],
    { blend: 0.18, add: (p, t) => { const k = t < 1.45 ? 0.008 + 0.034 * (t / 1.45) ** 2 : 0; p[C.chest]! += Math.sin(t * 49) * k; p[C.head]! += Math.sin(t * 57) * k; if (t > 2.6) pant(p, t * 1.3, Math.min(1, (t - 2.6) * 2)); } }),
};

const ramp = (u: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (u - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Drehung der Schaufel um ihren Stiel (rad): Beim Räumen steht das Blatt hochkant und schiebt nach links */
export const bladeRoll = (clip: string, u: number): number => (clip === 'sweep' || clip === 'attack1' ? -1.25 * ramp(u, 0.25, 0.8) * (1 - ramp(u, 1.7, 2.5)) : 0);
/** Anteil der Schneeladung auf dem Blatt */
export const bladeLoad = (clip: string, act: string, u: number): number => (clip === 'throw' ? ramp(u, 0.28, 0.4) * (u < 1.07 ? 1 : 0) : act === 'intro' ? ramp(u, 0.06, 0.13) * (u < 0.32 ? 1 : 0) : clip === 'dash' ? 0.9 * ramp(u, 1, 1.3) * (1 - ramp(u, 2.05, 2.2)) : clip === 'thrust' || clip === 'attack2' ? 0.8 * ramp(u, 0.95, 1.1) * (1 - ramp(u, 1.3, 1.5)) : 0);

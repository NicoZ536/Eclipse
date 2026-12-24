/** Bewegungen Halvars. Er kämpft nicht, er räumt: Jeder Angriff ist ein Handgriff mit der Schneeschaufel, schwer angesetzt und mit einem Seufzer beendet. Zeiten nach anim/timing.ts, Berührung bei u = 1,06. */
import type { V3 } from '../core/rig';
import { C, type Key, type Pose } from '../anim/pose';
import type { ClipSet, MoveSet } from '../anim/clips';
import { heavyClips } from './bosses_b_clips';

const TWO = { two: 1 } as const, hit = { strike: true, fullBody: true, gaze: 0.7, blend: 0.2 } as const;
/** Schaufelrichtungen stehen unten so, wie man sie sieht (−Y = Boden); die Pose rechnet im Brustsystem, darum wird die Beugung von Hüfte, Rücken und Brust herausgedreht */
const seen = (keys: Key[]): Key[] => { const bow = { hipR: 0, spine: 0, chest: 0 }; return keys.map((k) => { for (const n of ['hipR', 'spine', 'chest'] as const) if (k[n]) bow[n] = k[n]![0]; if (!k.dR) return k; const p = bow.hipR + bow.spine + bow.chest, c = Math.cos(p), s = Math.sin(p), [x, y, z] = k.dR; return { ...k, dR: [x, y * c + z * s, z * c - y * s] as V3 }; }); };
/** Nachzittern des Leibs nach einem harten Aufprall */
const jar = (amp: number, from = 1.06) => (p: Pose, _t: number, u: number) => { if (u < from || u > from + 1) return; const k = amp * Math.exp(-(u - from) * 5) * Math.min(1, (u - from) * 30); /* setzt weich ein, sonst springt der Kopf */ p[C.chest]! += Math.sin(u * 60) * k; p[C.head]! += Math.sin(u * 66 + 1) * k; p[C.R + 1]! += Math.sin(u * 71) * k * 0.6; };
/** schwerer Atem im Halt */
const pant = (p: Pose, t: number, k: number) => { const b = Math.sin(t * 3.1); p[C.chest]! += 0.07 * b * k; p[C.spine]! += 0.025 * b * k; p[C.head]! += 0.05 * Math.sin(t * 3.1 - 0.8) * k; p[C.L + 1]! += 0.03 * b * k; };

// Freiräumen: Schaufel hochkant von rechts hinten, das Blatt schiebt den Schnee vor sich her und kippt ihn links ab
const SWEEP: Key[] = [
  { u: 0.42, ...TWO, hip: [-0.05, -0.14, -0.04], hipR: [0.08, -0.42, 0.03], spine: [0.14, -0.28, 0], chest: [0.1, -0.34, 0.04], head: [-0.1, 0.7, 0], R: [-0.5, -0.5, 0.1], dR: [-0.6, -0.55, -0.4], fR: [-0.1, 0, -0.2, 0, -0.3], fL: [0.1, 0, 0.2] },
  { u: 0.86, hip: [-0.1, -0.24, -0.08], hipR: [0.12, -0.64, 0.05], spine: [0.16, -0.42, 0], chest: [0.12, -0.52, 0.08], head: [-0.12, 1.05, 0], R: [-0.5, -0.5, -0.05], dR: [-0.62, -0.4, -0.68], fR: [-0.12, 0, -0.26, 0, -0.45], fL: [0.12, 0.02, 0.18, -0.1] },
  { u: 0.97, hip: [-0.02, -0.26, 0.02], hipR: [0.14, -0.16, 0.02], spine: [0.18, -0.24, 0], chest: [0.16, -0.36, 0.04], R: [-0.46, -0.5, 0.45], dR: [-0.95, -0.38, 0.15] },
  { u: 1.06, ...TWO, hip: [0.04, -0.27, 0.12], hipR: [0.16, 0.16, 0], spine: [0.2, 0.04, 0], chest: [0.16, 0.0, 0], head: [-0.3, -0.1, 0], R: [-0.14, -0.5, 0.74], dR: [-0.18, -0.42, 0.9], fR: [-0.12, 0, -0.24, 0.35, -0.2], fL: [0.14, 0, 0.32] },
  { u: 1.36, hip: [0.12, -0.26, 0.12], hipR: [0.14, 0.32, -0.05], spine: [0.16, 0.2, 0], chest: [0.1, 0.26, -0.08], head: [-0.2, -0.5, 0], R: [0.3, -0.36, 0.62], dR: [0.62, -0.16, 0.76], fR: [-0.1, 0, -0.2, 0.6, 0], fL: [0.16, 0, 0.32, 0, 0.2] },
  { u: 1.7, hip: [0.12, -0.24, 0.1], hipR: [0.12, 0.38, -0.05], spine: [0.14, 0.26, 0], chest: [0.08, 0.34, -0.08], head: [-0.15, -0.6, 0], R: [0.36, -0.3, 0.56], dR: [0.82, 0.02, 0.5], fR: [-0.1, 0, -0.2, 0.6, 0], fL: [0.16, 0, 0.32, 0, 0.2] },
  { u: 2.3, ...TWO, hip: [0.04, -0.18, 0.03], hipR: [0.12, 0.2, 0], spine: [0.2, 0.12, 0], chest: [0.16, 0.12, 0], head: [-0.1, -0.3, 0], R: [0.1, -0.5, 0.62], dR: [0.55, -0.6, 0.5], fR: [-0.08, 0, -0.16, 0.2], fL: [0.12, 0, 0.24] },
];
// Beiseiteschieben: setzt das Blatt flach auf, stemmt sich mit dem ganzen Gewicht dahinter und drückt weg
const PUSH: Key[] = [
  { u: 0.45, ...TWO, hip: [0, -0.18, -0.06], hipR: [0.14, -0.3, 0], spine: [0.2, -0.14, 0], chest: [0.14, -0.18, 0], head: [-0.3, 0.45, 0], R: [-0.3, -0.62, 0.3], dR: [0.05, -0.72, 0.68], fR: [-0.08, 0, -0.22], fL: [0.08, 0, 0.18] },
  { u: 0.86, hip: [-0.02, -0.3, -0.2], hipR: [0.22, -0.42, 0], spine: [0.24, -0.2, 0], chest: [0.16, -0.26, 0], head: [-0.42, 0.7, 0], R: [-0.36, -0.6, 0.12], dR: [0.06, -0.62, 0.78], fR: [-0.1, 0, -0.34, 0.2], fL: [0.1, 0.04, 0.1, -0.2] },
  { u: 1.06, ...TWO, hip: [0, -0.34, 0.22], hipR: [0.36, 0.12, 0], spine: [0.24, 0.06, 0], chest: [0.12, 0.08, 0], head: [-0.62, -0.1, 0], R: [-0.08, -0.5, 0.8], dR: [0, -0.46, 0.89], fR: [-0.1, 0, -0.46, 0.7], fL: [0.12, 0, 0.44] },
  { u: 1.36, hip: [0, -0.3, 0.3], hipR: [0.34, 0.16, 0], spine: [0.22, 0.08, 0], chest: [0.08, 0.1, 0], head: [-0.6, -0.2, 0], R: [-0.04, -0.34, 0.88], dR: [0, -0.22, 0.97], fR: [-0.1, 0, -0.5, 0.95], fL: [0.12, 0, 0.44] },
  { u: 1.8, hip: [0, -0.28, 0.24], hipR: [0.3, 0.12, 0], spine: [0.24, 0.06, 0], chest: [0.12, 0.06, 0], head: [-0.5, -0.1, 0], R: [-0.06, -0.44, 0.8], dR: [0, -0.36, 0.93], fR: [-0.1, 0, -0.48, 0.8], fL: [0.12, 0, 0.42] },
  { u: 2.4, ...TWO, hip: [0, -0.16, 0.06], hipR: [0.14, 0, 0], spine: [0.2, 0, 0], chest: [0.16, 0, 0], head: [-0.2, 0, 0], R: [-0.14, -0.52, 0.66], dR: [0.04, -0.7, 0.7], fR: [-0.08, 0, -0.26, 0.25], fL: [0.1, 0, 0.26] },
];
// Eis aufhacken: Schaufel senkrecht über den Kopf, mit der Kante voran in den Boden, dann hebelt er sie wieder heraus
const HACK: Key[] = [
  { u: 0.4, ...TWO, hip: [0, -0.16, -0.02], hipR: [0.14, 0, 0], spine: [0.22, 0, 0], chest: [0.14, 0, 0], head: [-0.1, 0, 0], R: [-0.12, -0.3, 0.6], dR: [0, -0.96, 0.26], fR: [-0.12, 0, -0.12], fL: [0.12, 0, 0.12] },
  { u: 0.86, hip: [0, 0.05, -0.08], hipR: [-0.12, 0, 0], spine: [-0.2, 0, 0], chest: [-0.26, 0, 0], head: [0.26, 0, 0], R: [-0.08, 0.68, 0.5], dR: [0, -0.72, 0.7], fR: [-0.12, 0, -0.14, 0.6], fL: [0.12, 0, 0.12, 0.45] },
  { u: 0.97, R: [-0.08, 0.36, 0.74], dR: [0, -0.8, 0.6] },
  { u: 1.06, ...TWO, hip: [0, -0.3, 0.12], hipR: [0.3, 0, 0], spine: [0.3, 0, 0], chest: [0.26, 0, 0], head: [-0.5, 0, 0], R: [-0.08, -0.1, 0.72], dR: [0, -0.86, 0.5], fR: [-0.14, 0, -0.3, 0.5], fL: [0.14, 0, 0.32] },
  { u: 1.2, hip: [0, -0.4, 0.12], hipR: [0.34, 0, 0], spine: [0.34, 0, 0], chest: [0.3, 0, 0], head: [-0.6, 0, 0], R: [-0.08, -0.12, 0.72], dR: [0, -0.86, 0.5] },
  { u: 1.75, hip: [0, -0.36, 0.06], hipR: [0.3, 0, 0], spine: [0.3, 0, 0], chest: [0.26, 0, 0], head: [-0.5, 0, 0], R: [-0.08, -0.12, 0.72], dR: [0, -0.86, 0.5], fR: [-0.14, 0, -0.3, 0.5], fL: [0.14, 0, 0.32] },
  // Hebeln: Gewicht auf den Stiel, das Blatt bricht frei
  { u: 2.05, hip: [0, -0.4, -0.12], hipR: [0.2, 0, 0], spine: [0.34, 0, 0], chest: [0.3, 0, 0], head: [-0.4, 0, 0], R: [-0.08, -0.36, 0.6], dR: [0, -0.5, 0.86], fR: [-0.14, 0, -0.28, 0.2], fL: [0.14, 0, 0.3, -0.15] },
  { u: 2.45, ...TWO, hip: [0, -0.2, -0.04], hipR: [0.12, 0, 0], spine: [0.22, 0, 0], chest: [0.2, 0, 0], head: [-0.1, 0, 0], R: [-0.16, -0.5, 0.6], dR: [0.05, -0.6, 0.75] },
];
// Volle Schaufel: tief in den Schnee, die Ladung über die rechte Schulter heben und im hohen Bogen werfen
const LOAD: Key[] = [
  { u: 0.36, ...TWO, hip: [0, -0.38, 0.08], hipR: [0.34, -0.1, 0], spine: [0.34, -0.06, 0], chest: [0.26, -0.08, 0], head: [-0.3, 0.1, 0], R: [-0.12, -0.6, 0.66], dR: [0, -0.4, 0.92], fR: [-0.12, 0, -0.28, 0.4], fL: [0.12, 0, 0.3] },
  { u: 0.62, hip: [-0.03, -0.24, -0.02], hipR: [0.08, -0.3, 0], spine: [0.08, -0.2, 0], chest: [0, -0.24, 0.06], head: [-0.05, 0.6, 0], R: [-0.34, -0.1, 0.56], dR: [-0.35, 0.62, 0.7], fR: [-0.12, 0, -0.26, 0.1], fL: [0.12, 0, 0.24] },
  { u: 0.88, hip: [-0.06, -0.12, -0.14], hipR: [-0.1, -0.46, 0], spine: [-0.14, -0.26, 0.04], chest: [-0.2, -0.34, 0.08], head: [0.1, 0.95, 0], R: [-0.34, 0.24, 0.3], dR: [-0.3, 0.72, -0.63], fR: [-0.12, 0, -0.24, 0], fL: [0.12, 0.05, 0.14, -0.2] },
  { u: 1.06, ...TWO, hip: [0.02, -0.2, 0.12], hipR: [0.14, 0.12, 0], spine: [0.12, 0.08, 0], chest: [0.08, 0.08, 0], head: [-0.25, -0.1, 0], R: [-0.14, 0.3, 0.74], dR: [-0.05, 0.5, 0.86], fR: [-0.12, 0, -0.32, 0.55], fL: [0.13, 0, 0.36] },
  { u: 1.3, hip: [0.04, -0.26, 0.2], hipR: [0.24, 0.14, 0], spine: [0.24, 0.06, 0], chest: [0.22, 0.06, 0], head: [-0.45, -0.15, 0], R: [-0.02, -0.12, 0.88], dR: [0.05, -0.12, 0.99], fR: [-0.12, 0, -0.36, 0.8], fL: [0.13, 0, 0.36] },
  { u: 1.9, hip: [0.03, -0.24, 0.14], hipR: [0.2, 0.12, 0], spine: [0.24, 0.05, 0], chest: [0.2, 0.05, 0], head: [-0.4, -0.12, 0], R: [-0.06, -0.42, 0.78], dR: [0.05, -0.45, 0.88], fR: [-0.12, 0, -0.34, 0.6], fL: [0.13, 0, 0.34] },
  { u: 2.45, ...TWO, hip: [0, -0.15, 0.03], spine: [0.18, 0, 0], chest: [0.14, 0, 0], head: [-0.15, 0, 0], R: [-0.16, -0.52, 0.64], dR: [0.06, -0.7, 0.68] },
];
// Schneepflug: setzt an, scharrt, dann rennt er tief hinter der Schaufel her; am Ende wischt er sich die Stirn
const PLOW: Key[] = [
  { u: 0.4, ...TWO, hip: [0, -0.22, -0.08], hipR: [0.2, 0, 0], spine: [0.24, 0, 0], chest: [0.14, 0, 0], head: [-0.4, 0, 0], R: [-0.12, -0.6, 0.56], dR: [0.02, -0.66, 0.74], fR: [-0.1, 0, -0.3, 0.2], fL: [0.1, 0, 0.14] },
  { u: 0.62, fR: [-0.1, 0.1, -0.16, 0.2], hip: [0, -0.26, -0.12] }, { u: 0.8, fR: [-0.1, 0, -0.44, 0.7], hip: [0, -0.32, -0.16], hipR: [0.28, 0, 0], spine: [0.26, 0, 0], chest: [0.14, 0, 0], head: [-0.52, 0, 0], R: [-0.12, -0.6, 0.5], dR: [0.02, -0.62, 0.78], fL: [0.1, 0, 0.14] },
  { u: 1.08, ...TWO, hip: [0, -0.26, 0.12], hipR: [0.44, 0, 0], spine: [0.28, 0, 0], chest: [0.12, 0, 0], head: [-0.7, 0, 0], R: [-0.1, -0.44, 0.76], dR: [0.02, -0.56, 0.83] },
  { u: 1.95, ...TWO, hip: [0, -0.26, 0.12], hipR: [0.44, 0, 0], spine: [0.28, 0, 0], chest: [0.12, 0, 0], head: [-0.7, 0, 0], R: [-0.1, -0.44, 0.76], dR: [0.02, -0.56, 0.83] },
  { u: 2.12, two: 1, hip: [0, -0.3, -0.12], hipR: [-0.04, 0, 0], spine: [0.06, 0, 0], chest: [0.02, 0, 0], head: [-0.2, 0, 0], R: [-0.14, -0.5, 0.66], dR: [0.04, -0.6, 0.78], fR: [-0.1, 0, -0.1], fL: [0.1, 0, 0.36, -0.2] },
  { u: 2.45, two: 0, hip: [0, -0.12, -0.02], spine: [0.1, 0, 0], chest: [0.0, 0.1, 0], head: [0.05, -0.1, 0.12], R: [-0.4, -0.36, 0.5], dR: [-0.05, -0.92, 0.3], L: [0.04, 0.24, 0.5], dL: [-1, 0.2, 0.2] },
  { u: 2.7, two: 0, L: [-0.12, 0.3, 0.48], dL: [-1, 0.2, 0.2], head: [0.1, 0.1, 0.1] },
];
// Dachlawine: Hand an den Mund, die Schaufel hoch, ein Ruf ins Gebälk
const CALL: Key[] = [
  { u: 0.5, two: 0, hip: [0, -0.14, 0.02], hipR: [0.08, 0, 0], spine: [0.24, 0, 0], chest: [0.2, 0, 0], head: [0.1, 0, 0], R: [-0.44, -0.5, 0.42], dR: [-0.1, -0.85, 0.4], L: [0.3, -0.6, 0.4], fR: [-0.12, 0, -0.1], fL: [0.12, 0, 0.12] },
  { u: 0.9, two: 0, hip: [0, 0.0, -0.04], hipR: [-0.08, 0, 0], spine: [-0.16, 0, 0], chest: [-0.2, 0.08, 0], head: [-0.3, 0, 0], R: [-0.62, 0.3, 0.3], dR: [-0.2, 0.96, -0.1], L: [-0.02, 0.24, 0.42], dL: [-0.5, 0.8, 0.4], jaw: 0.2, fR: [-0.13, 0, -0.14], fL: [0.13, 0, 0.14] },
  { u: 1.06, hip: [0, -0.06, 0.04], hipR: [-0.06, 0, 0], spine: [-0.18, 0, 0], chest: [-0.24, 0.08, 0], head: [-0.42, 0, 0], R: [-0.64, 0.5, 0.2], dR: [-0.2, 0.97, 0.05], L: [-0.02, 0.24, 0.44], dL: [-0.5, 0.8, 0.4], jaw: 1, fR: [-0.13, 0, -0.14], fL: [0.13, 0, 0.14] },
  { u: 2.0, two: 0, hip: [0, -0.06, 0.04], hipR: [-0.06, 0, 0], spine: [-0.16, 0, 0], chest: [-0.22, 0.08, 0], head: [-0.4, 0.1, 0], R: [-0.64, 0.46, 0.2], dR: [-0.2, 0.97, 0.05], L: [-0.02, 0.22, 0.44], dL: [-0.5, 0.8, 0.4], jaw: 0.8, fR: [-0.13, 0, -0.14], fL: [0.13, 0, 0.14] },
];
/** auf ein Knie gesunken, die Schaufel als Stütze */
const KNEEL: Omit<Key, 'u'> = { hip: [0, -0.56, 0], hipR: [0.18, 0.06, 0], spine: [0.32, 0, 0.03], chest: [0.28, 0, 0.06], head: [0.36, 0, 0.06], R: [-0.46, 0.42, 0.46], dR: [0, -0.8, 0.6], two: 1, fR: [-0.14, 0.02, -0.5, 1.35], fL: [0.16, 0, 0.3] };

export const WARDEN_CLIPS: ClipSet = {
  ...heavyClips({ roarR: [-0.64, 0.46, 0.2], roarD: [-0.2, 0.97, 0.05], roarL: [0.75, -0.2, 0.2] }),
  sweep: { k: seen(SWEEP), o: { ...hit, heft: 0.7 } }, thrust: { k: seen(PUSH), o: { ...hit, heft: 0.6 } }, slam: { k: seen(HACK), o: { ...hit, heft: 1, add: jar(0.07) } }, throw: { k: seen(LOAD), o: { ...hit, heft: 0.6 } },
  dash: { k: seen(PLOW), o: { run: true, blend: 0.16, add: (p, t, u) => { if (u > 1.05 && u < 2) { p[C.R + 1]! += Math.sin(t * 46) * 0.014; p[C.chest]! += Math.sin(t * 38) * 0.014; } } } }, roar: { k: seen(CALL), o: { fullBody: true, blend: 0.18, add: (p, t, u) => { if (u > 1.04 && u < 2.05) { p[C.chest]! += Math.sin(t * 33) * 0.012; p[C.head]! += Math.sin(t * 37) * 0.02; } } } },
  attack1: { k: seen(SWEEP), o: { ...hit, heft: 0.7 } }, attack2: { k: seen(PUSH), o: { ...hit, heft: 0.6 } }, heavy: { k: seen(HACK), o: { ...hit, heft: 1, add: jar(0.07) } },
  // Taumeln: Es reißt ihm die Beine weg, er fängt sich an der Schaufel, will hoch und sackt zurück
  stagger: { o: { phased: false, dur: 1.2, fix: true, hold: true, fullBody: true, blend: 0.06, add: (p, t) => { pant(p, t, Math.min(1, Math.max(0, t - 0.7) * 1.6)); const q = (t - 1.9) / 1; if (q > 0 && q < 1) { const k = Math.sin(q * Math.PI); p[C.hip + 1]! += 0.2 * k; p[C.head]! -= 0.4 * k; p[C.chest]! += Math.sin(t * 40) * 0.025 * k; } } }, k: seen([
    { u: 0.1, hip: [0.05, -0.08, -0.24], hipR: [-0.28, 0.2, 0.05], spine: [-0.22, 0.14, 0.06], chest: [-0.28, 0.2, 0.1], head: [0.4, -0.2, 0.1], R: [-0.7, 0.0, 0.35], dR: [-0.5, -0.6, 0.6], L: [0.85, 0.05, 0.2], two: 0, fR: [-0.1, 0, -0.44, 0.3], fL: [0.12, 0.06, 0.12, -0.25] },
    { u: 0.4, hip: [0, -0.34, -0.06], hipR: [0.14, 0.05, 0], spine: [0.3, 0, 0.05], chest: [0.24, 0, 0.08], head: [0.2, 0, 0], R: [-0.2, 0.3, 0.6], dR: [-0.05, -0.85, 0.5], L: [0.3, -0.2, 0.6], two: 0.6, fR: [-0.14, 0.02, -0.46, 1.1], fL: [0.16, 0, 0.26] }, { u: 0.72, ...KNEEL, hip: [0, -0.6, 0] }, { u: 1, ...KNEEL } ]) },
  // Tod: Er stützt sich auf die Schaufel, schaut noch einmal den Pass hinunter und lässt den Kopf sinken
  death: { o: { phased: false, dur: 3.4, fix: true, hold: true, fullBody: true, blend: 0.08, add: (p, t) => pant(p, t * 0.7, Math.max(0, 1 - t / 2.6)) }, k: seen([
    { u: 0.06, hip: [0.04, -0.1, -0.2], hipR: [-0.22, 0.12, 0.04], spine: [-0.18, 0.1, 0.04], chest: [-0.24, 0.12, 0.08], head: [0.3, 0, 0.1], R: [-0.6, -0.1, 0.45], dR: [-0.4, -0.75, 0.5], L: [0.8, -0.1, 0.25], two: 0, fR: [-0.1, 0, -0.4, 0.3], fL: [0.12, 0, 0.12] },
    { u: 0.24, ...KNEEL, hip: [0, -0.5, 0], head: [0.3, 0, 0.06] }, { u: 0.4, ...KNEEL, spine: [0.22, 0, 0.02], chest: [0.12, 0, 0.04], head: [-0.2, 0.5, 0], R: [-0.46, 0.26, 0.54] }, { u: 0.62, ...KNEEL, spine: [0.22, 0, 0.02], chest: [0.12, 0, 0.04], head: [-0.24, 0.56, 0.02], R: [-0.46, 0.26, 0.54] },
    { u: 0.86, ...KNEEL, hip: [0, -0.62, 0], spine: [0.42, 0, 0.03], chest: [0.4, 0, 0.06], head: [0.62, 0.14, 0.14], R: [-0.44, 0.42, 0.4] }, { u: 1, ...KNEEL, hip: [0, -0.63, 0], spine: [0.44, 0, 0.03], chest: [0.42, 0, 0.06], head: [0.68, 0.12, 0.16], R: [-0.44, 0.42, 0.38] } ]) },
};
export const WARDEN_MOVES: MoveSet = {
  // Auftritt (2,6 s): schippt noch eine Ladung beiseite, bemerkt die Helden, richtet sich auf und pflanzt die Schaufel vor sich
  intro: { o: { phased: false, dur: 2.6, fullBody: true, blend: 0.01, add: (p, t) => { if (t > 1.88) jar(0.05, 0)(p, t, (t - 1.88) * 1.2); } }, k: seen([
    { u: 0, ...TWO, hip: [0, -0.36, 0.06], hipR: [0.32, -0.5, 0], spine: [0.34, -0.1, 0], chest: [0.26, -0.1, 0], head: [0.1, 0, 0], R: [-0.12, -0.6, 0.62], dR: [0, -0.5, 0.86], fR: [-0.12, 0, -0.26, 0.3, -0.4], fL: [0.12, 0, 0.26] }, { u: 0.12, hip: [0, -0.4, 0.1], R: [-0.12, -0.58, 0.68], dR: [0, -0.42, 0.9] },
    { u: 0.27, hip: [0.02, -0.18, 0], hipR: [0.08, 0.1, 0], spine: [0.08, 0.24, 0], chest: [0.04, 0.3, 0], head: [0, 0, 0], R: [0.2, -0.1, 0.66], dR: [0.62, 0.5, 0.6] }, { u: 0.33, R: [0.32, -0.02, 0.56], dR: [0.92, 0.36, 0.1] },
    { u: 0.5, hip: [0, -0.16, 0], hipR: [0.08, 0, 0], spine: [0.2, 0.06, 0], chest: [0.16, 0.06, 0], head: [-0.35, 0, 0.1], R: [-0.06, -0.5, 0.66], dR: [0.2, -0.7, 0.65], fR: [-0.12, 0, -0.16], fL: [0.12, 0, 0.16] },
    { u: 0.66, two: 0.4, hip: [0, 0.02, -0.02], hipR: [-0.06, 0, 0], spine: [-0.08, 0, 0], chest: [-0.12, 0, 0], head: [-0.1, 0, 0], R: [-0.3, 0.3, 0.6], dR: [0, -0.98, 0.15], L: [0.2, -0.1, 0.6] }, { u: 0.72, two: 0, hip: [0, -0.12, 0.02], hipR: [0.04, 0, 0], spine: [0.04, 0, 0], chest: [-0.04, 0, 0], head: [-0.16, 0, 0], R: [-0.34, 0.02, 0.62], dR: [0, -0.99, 0.1], L: [0.4, -0.5, 0.3] },
    { u: 0.95, two: 0, hip: [0, -0.06, 0], hipR: [-0.02, 0, 0], spine: [0, 0, 0], chest: [-0.12, 0, 0], head: [-0.2, 0, 0], R: [-0.34, 0.06, 0.6], dR: [0, -0.99, 0.1], L: [0.52, -0.4, 0.2], jaw: 0.8, fR: [-0.12, 0, -0.12], fL: [0.12, 0, 0.14] } ]) },
  // Phasenwechsel (3,2 s): Er stemmt sich gegen das Eis auf dem Panzer, sprengt es ab und steht dampfend da
  phase: { o: { phased: false, dur: 3.2, fullBody: true, blend: 0.18, add: (p, t) => { const k = t < 1.4 ? 0.01 + 0.04 * (t / 1.4) ** 2 : 0; p[C.chest]! += Math.sin(t * 49) * k; p[C.head]! += Math.sin(t * 57) * k; if (t > 1.9) pant(p, t * 1.3, Math.min(1, t - 1.9)); } }, k: seen([
    { u: 0.14, two: 0, hip: [0, -0.3, -0.04], hipR: [0.2, 0, 0], spine: [0.36, 0, 0], chest: [0.32, 0, 0], head: [0.4, 0, 0], R: [-0.34, -0.2, 0.5], dR: [0, -0.96, 0.2], L: [-0.14, -0.4, 0.42], dL: [-1, 0, 0.3], fR: [-0.14, 0, -0.16], fL: [0.14, 0, 0.16] }, { u: 0.42, hip: [0, -0.42, -0.04], hipR: [0.24, 0, 0], spine: [0.44, 0, 0], chest: [0.42, 0, 0], head: [0.5, 0, 0], R: [-0.34, -0.1, 0.46], dR: [0, -0.96, 0.2], L: [-0.18, -0.36, 0.38] },
    { u: 0.48, two: 0, hip: [0, 0.03, 0.02], hipR: [-0.12, 0, 0], spine: [-0.24, 0, 0], chest: [-0.36, 0, 0], head: [-0.4, 0, 0], R: [-0.72, 0.2, 0.3], dR: [-0.5, -0.5, 0.7], L: [0.9, 0.16, 0.0], dL: [0.8, 0.4, 0.2], jaw: 1, fR: [-0.18, 0, -0.14], fL: [0.18, 0, 0.14] }, { u: 0.62, hip: [0, 0, 0.02], spine: [-0.18, 0, 0], chest: [-0.3, 0, 0], head: [-0.3, 0, 0], R: [-0.72, 0.1, 0.3], dR: [-0.5, -0.6, 0.6], L: [0.88, 0.02, 0.05], jaw: 0.6 },
    { u: 0.84, ...TWO, hip: [0, -0.16, 0.02], hipR: [0.1, -0.1, 0], spine: [0.16, 0, 0], chest: [0.12, 0, 0], head: [-0.2, 0.1, 0], R: [-0.16, -0.5, 0.64], dR: [0.05, -0.72, 0.66], jaw: 0.3, fR: [-0.12, 0, -0.18], fL: [0.12, 0, 0.18] } ]) },
};

const ramp = (u: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (u - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Drehung der Schaufel um ihren Stiel (rad): Beim Räumen steht das Blatt hochkant und schiebt nach links */
export const bladeRoll = (clip: string, u: number): number => (clip === 'sweep' || clip === 'attack1' ? -1.25 * ramp(u, 0.25, 0.8) * (1 - ramp(u, 1.7, 2.5)) : 0);
/** Anteil der Schneeladung auf dem Blatt */
export const bladeLoad = (clip: string, act: string, u: number): number => (clip === 'throw' ? ramp(u, 0.28, 0.4) * (u < 1.07 ? 1 : 0) : act === 'intro' ? ramp(u, 0.06, 0.13) * (u < 0.32 ? 1 : 0) : clip === 'dash' ? 0.9 * ramp(u, 1, 1.3) * (1 - ramp(u, 2.05, 2.2)) : clip === 'thrust' || clip === 'attack2' ? 0.8 * ramp(u, 0.95, 1.1) * (1 - ramp(u, 1.3, 1.5)) : 0);

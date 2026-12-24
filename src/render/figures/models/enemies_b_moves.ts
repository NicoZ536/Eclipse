/**
 * Eigene Angriffe der Dornenbestie, des Glutteufels und des Aschenschamanen, jeweils mit Ausholen, Schlag und Nachschwung.
 * Einfache Zählung 0..1 Ausholen, 1..2 Wirkung, 2..3 Erholung; `weighted` legt sie auf die Zeitkarte aller Schläge.
 */
import type { V3 } from '../core/rig';
import type { Own } from '../anim/clips';
import { C, type Key } from '../anim/pose';
import type { Move } from '../anim/strikes';
import { family, weighted } from '../anim/weight';
import { blow, clamp01, PI, strain } from './midbosses_kit';

type Add = NonNullable<NonNullable<Move['o']>['add']>;
/** Glocke: 0 vor a, 1 zwischen b und c, 0 ab d */
const bell = (x: number, a: number, b: number, c: number, d: number) => { const f = (v: number) => { const t = clamp01(v); return t * t * (3 - 2 * t); }; return f((x - a) / (b - a)) * (1 - f((x - c) / (d - c))); };
const both = (...l: Add[]): Add => (p, t, u) => { for (const f of l) f(p, t, u); };
const paw = (x: number, y: number, z: number): V3 => [x, y, z];

// ---------------------------------------------------------------- Dornenbestie
/** Schnauben: Der Schädel ruckt, die Flanken pumpen */
const snort: Add = (p, t, u) => { const w = bell(u, 0.2, 0.4, 0.86, 0.96), s = Math.sin(t * 15); p[C.head + 1]! += 0.12 * w * s; p[C.head + 2]! += 0.14 * w * Math.sin(t * 15 + 1); p[C.spine]! += 0.03 * w * Math.sin(t * 11); };
/** Schüttelt die Dornen aus dem Fell: rollt von den Schultern bis ins Becken durch */
const shed: Add = (p, t, u) => { const w = bell(u, 1.5, 1.7, 2.35, 2.8); p[C.head + 2]! += 0.36 * w * Math.sin(t * 27); p[C.chest + 2]! += 0.18 * w * Math.sin(t * 27 - 0.7); p[C.spine + 2]! += 0.11 * w * Math.sin(t * 27 - 1.6); p[C.hipR + 2]! += 0.08 * w * Math.sin(t * 27 - 2.4); };
/** Bebt, während sich die Dornen aufstellen */
const bristle: Add = (p, t, u) => { const w = bell(u, 0.15, 0.8, 0.94, 1); p[C.hipR + 2]! += 0.035 * w * Math.sin(t * 44); p[C.spine + 2]! += 0.04 * w * Math.sin(t * 51 + 1); p[C.head + 2]! += 0.06 * w * Math.sin(t * 39); };

const BEAST: Record<string, Move> = {
  // Ansturm: scharrt zweimal, das Gewicht rutscht in die Hinterhand, der Schädel sinkt; am Ende stemmt sie die Vorderläufe ein und rutscht aus
  tb_charge: { k: [
    { u: 0.12, hip: [0.02, -0.12, -0.1], hipR: [0.06, 0.05, 0], chest: [-0.12, 0.1, 0], head: [-0.12, 0, 0], fR: paw(-0.03, 0.34, 0.3), fL: paw(0.05, 0, 0.12), dR: paw(-0.05, 0, -0.1), dL: paw(0.05, 0, 0.04) },
    { u: 0.24, hip: [0.02, -0.16, -0.16], fR: paw(-0.03, 0, 0.3), chest: [0.28, 0.06, 0] }, { u: 0.36, fR: paw(-0.03, 0.02, -0.34), chest: [0.42, 0, 0], head: [0.24, 0, 0], hip: [0.03, -0.18, -0.12] }, { u: 0.48, fR: paw(-0.03, 0.36, 0.26), hip: [0.02, -0.2, -0.2] },
    { u: 0.58, fR: paw(-0.03, 0, 0.3), chest: [0.5, -0.05, 0] }, { u: 0.7, fR: paw(-0.03, 0.02, -0.36), hip: [0.03, -0.24, -0.2], hipR: [0.16, 0, 0], spine: [0.12, 0, 0], chest: [0.58, 0, 0], head: [0.34, 0, 0], dR: paw(-0.06, 0, -0.16), dL: paw(0.06, 0, -0.02) },
    { u: 0.92, hip: [0, -0.33, -0.34], hipR: [0.2, 0, 0], spine: [0.2, 0, 0], chest: [0.66, 0, 0], head: [0.4, 0, 0], jaw: 0.3, fR: paw(-0.05, 0, 0.06), fL: paw(0.05, 0, 0.2), dR: paw(-0.07, 0, -0.12), dL: paw(0.07, 0, 0.02) },
    { u: 1.05, hip: [0, -0.02, 0.3], hipR: [-0.1, 0, 0], spine: [-0.18, 0, 0], chest: [0.5, 0, 0], head: [0.36, 0, 0], jaw: 0.6, fR: paw(-0.03, 0.4, 0.5), fL: paw(0.03, 0.3, 0.6), dR: paw(-0.05, 0, -0.6), dL: paw(0.05, 0, -0.5) },
    { u: 1.35, hip: [0, -0.1, 0.12], hipR: [0.04, 0, 0], spine: [0, 0, 0], chest: [0.58, 0, 0], head: [0.4, 0, 0], jaw: 0.3 }, { u: 1.92, hip: [0, -0.1, 0.1], hipR: [0.05, 0, 0], chest: [0.58, 0, 0], head: [0.4, 0, 0], jaw: 0.3, fR: paw(-0.03, 0.16, 0.3), fL: paw(0.03, 0.1, 0.36), dR: paw(-0.05, 0, 0.1), dL: paw(0.05, 0, 0.2) },
    { u: 2.12, hip: [0, -0.2, -0.24], hipR: [-0.16, 0, 0.05], spine: [0.2, 0, 0], chest: [-0.36, 0.1, 0], head: [-0.2, 0, 0], jaw: 0.8, fR: paw(-0.09, 0, 0.5), fL: paw(0.09, 0, 0.56), dR: paw(-0.09, 0, 0.24), dL: paw(0.09, 0, 0.32) },
    { u: 2.34, hip: [0, -0.28, 0.02], hipR: [0.14, 0, -0.03], spine: [0.1, 0, 0], chest: [0.46, -0.06, 0], head: [0.22, 0, 0], jaw: 0.5, fR: paw(-0.08, 0, 0.3), fL: paw(0.08, 0, 0.36), dR: paw(-0.07, 0, 0.08), dL: paw(0.07, 0, 0.16) },
    { u: 2.62, hip: [0, -0.16, 0], hipR: [0.05, 0, 0], chest: [0.3, 0.05, 0], head: [0.14, 0, 0], jaw: 0.6 } ], o: { blend: 0.12, run: true, gaze: 0.3, add: both(strain(0.7), snort) } },
  // Dornensalve: rollt sich ein und bebt, dann schnellt der ganze Rücken auf, Vorderläufe in der Luft; danach schüttelt sie sich
  tb_spikes: { k: [
    { u: 0.35, hip: [0, -0.2, -0.12], hipR: [0.06, 0, 0], spine: [0.16, 0, 0], chest: [0.5, 0, 0], head: [0.4, 0, 0], fR: paw(-0.07, 0, 0.02), fL: paw(0.07, 0, 0.06), dR: paw(-0.08, 0, 0.04), dL: paw(0.08, 0, 0.12) },
    { u: 0.92, hip: [0, -0.36, -0.22], hipR: [0.16, 0, 0], spine: [0.34, 0, 0], chest: [0.82, 0, 0], head: [0.62, 0, 0], jaw: 0.05, fR: paw(-0.09, 0, -0.06), fL: paw(0.09, 0, 0), dR: paw(-0.1, 0, 0.1), dL: paw(0.1, 0, 0.18) },
    { u: 1.05, hip: [0, 0.14, 0.02], hipR: [-0.34, 0, 0], spine: [-0.24, 0, 0], chest: [0.02, 0, 0], head: [-0.1, 0, 0], jaw: 1, fR: paw(-0.08, 0.36, 0.24), fL: paw(0.08, 0.3, 0.3), dR: paw(-0.09, 0, 0), dL: paw(0.09, 0, 0.08) },
    { u: 1.3, hip: [0, 0.18, 0.04], hipR: [-0.42, 0, 0], spine: [-0.28, 0, 0], chest: [-0.22, 0, 0], head: [-0.24, 0, 0], jaw: 1, fR: paw(-0.08, 0.44, 0.26), fL: paw(0.08, 0.4, 0.32) },
    { u: 1.62, hip: [0, -0.26, 0.06], hipR: [0.18, 0, 0], spine: [0.08, 0, 0], chest: [0.34, 0, 0], head: [0.1, 0, 0], jaw: 0.4, fR: paw(-0.1, 0, 0.2), fL: paw(0.1, 0, 0.24) },
    { u: 2.1, hip: [0, -0.15, 0.02], hipR: [0.05, 0, 0], spine: [0, 0, 0], chest: [0.16, 0, 0], head: [0.05, 0, 0], jaw: 0.5, fR: paw(-0.1, 0, 0.18), fL: paw(0.1, 0, 0.22), dR: paw(-0.08, 0, -0.04), dL: paw(0.08, 0, 0.06) } ], o: { blend: 0.14, gaze: 0.2, fullBody: true, add: both(strain(0.6), bristle, shed) } },
};
export const THORN_MOVES = weighted(BEAST, { tb_charge: { heft: 0.9, sustain: true, mirror: true, load: 0.92, hit: 1.05, through: 1.35 }, tb_spikes: { heft: 0.8, swing: 0.1, follow: 0.14 } }, true);
/** Kamm der Bestie: stellt sich beim Ausholen auf, schnellt mit den Dornen zurück und richtet sich langsam wieder */
export const crestOf = (clip: string, u: number, t: number) => { if (clip === 'dash') return 0.14 * bell(u, 0.2, 0.8, 1.9, 2.5); if (clip !== 'shout' && clip !== 'roar') return 0; const up = bell(u, 0.05, 0.9, 0.98, 1.1); return 0.46 * up + 0.05 * up * Math.sin(t * 46) - 0.24 * bell(u, 1, 1.14, 1.4, 2.6); };

// ---------------------------------------------------------------- Glutteufel
/** Glut staut sich in Stößen, immer schneller: Jeder Stoß weitet Brust und Arme ein Stück und lässt wieder nach. Wert 0..1 */
export const swell = (u: number) => { if (u <= 0 || u >= 2) return 0; const w = clamp01(u / 0.92), n = Math.sin(PI * (1 + 6.5 * w * w)); return (w * w * 0.7 + 0.3 * w * n * n) * (1 - clamp01((u - 1.2) / 0.5)); };
const stoke: Add = (p, t, u) => {
  if (u > 1) return; const s = swell(u) * (1 - clamp01((u - 0.88) / 0.1)), j = u * u * 0.03; p[C.hip + 1]! += 0.13 * s; p[C.spine]! -= 0.24 * s; p[C.chest]! -= 0.34 * s; p[C.head]! += 0.1 * s; p[C.R]! -= 0.34 * s; p[C.L]! += 0.34 * s; p[C.R + 1]! += 0.28 * s; p[C.L + 1]! += 0.28 * s;
  p[C.chest + 2]! += j * Math.sin(t * 49); p[C.head + 2]! += j * 1.6 * Math.sin(t * 41 + 1); p[C.R + 1]! += j * Math.sin(t * 57); p[C.L + 1]! += j * Math.sin(t * 53 + 2);
};
/** Beine des Klauenhiebs: hüpft an, wirft sich weit hinein */
const pounce: Key[] = [
  { u: 0.5, hip: [-0.03, -0.3, -0.12], fR: [-0.06, 0, -0.26, 0.2], fL: [0.05, 0.1, 0.08, -0.1] }, { u: 0.9, hip: [-0.05, -0.36, -0.2], fR: [-0.06, 0, -0.3, 0.35], fL: [0.06, 0.2, 0.16, -0.25] }, { u: 1.05, hip: [0.02, -0.26, 0.24], fR: [-0.07, 0, -0.42, 0.7], fL: [0.07, 0, 0.46] },
  { u: 1.5, hip: [0.05, -0.38, 0.32], fR: [-0.08, 0.06, -0.38, 0.95], fL: [0.07, 0, 0.46] }, { u: 2.2, hip: [0.02, -0.26, 0.16], fR: [-0.06, 0, -0.2, 0.3], fL: [0.06, 0, 0.36] },
];
const FIEND: Record<string, Move> = {
  // Glutklaue: reißt den Arm hinter den Kopf und den ganzen Leib mit
  ef_slash: blow(pounce, [
    { u: 0.5, hipR: [0.18, -0.4, 0], spine: [0.26, -0.24, 0.04], chest: [0.12, -0.38, -0.1], head: [-0.68, 0.46, 0], R: [-0.78, 0.2, -0.24], dR: [-0.3, 0.7, -0.6], L: [0.24, -0.26, 0.66], dL: [-0.2, 0.2, 1], jaw: 0.3 }, { u: 0.9, hipR: [0.1, -0.62, 0], spine: [0.16, -0.36, 0.06], chest: [0, -0.56, -0.16], head: [-0.6, 0.72, 0], R: [-0.62, 0.66, -0.4], dR: [-0.2, 0.7, -0.7], L: [0.2, -0.2, 0.74], jaw: 0.5 },
    { u: 1.05, hipR: [0.34, 0.24, 0], spine: [0.46, 0.12, 0], chest: [0.36, 0.16, 0.06], head: [-1, -0.2, 0], R: [-0.14, -0.1, 0.98], dR: [0.1, -0.3, 0.95], L: [0.62, -0.3, -0.2], dL: [0.4, 0, 0.9], jaw: 1 }, { u: 1.5, hipR: [0.42, 0.6, 0], spine: [0.52, 0.32, 0], chest: [0.46, 0.54, 0.14], head: [-1.05, -0.56, 0], R: [0.6, -0.7, 0.3], dR: [0.6, -0.7, 0.3], L: [0.8, -0.04, -0.5], jaw: 0.6 },
    { u: 2.2, hipR: [0.3, 0.24, 0], spine: [0.38, 0.1, 0.04], chest: [0.28, 0.16, 0.04], head: [-0.88, -0.2, -0.1], R: [0.1, -0.74, 0.5], dR: [0.3, -0.4, 0.9], L: [0.6, -0.4, 0.2], jaw: 0.2 } ]),
  // Glutsprung: kauert sich auf den Boden, schnellt flach hinaus, beide Klauen voran, und schlittert auf allen vieren aus
  ef_dash: { o: { gaze: 0.4, blend: 0.14, fullBody: true, add: strain(0.8) }, k: [
    { u: 0.45, hip: [0, -0.4, -0.16], hipR: [0.4, 0, 0], spine: [0.42, 0, 0], chest: [0.26, 0, 0], head: [-0.98, 0, 0], R: [-0.36, -0.8, 0.4], dR: [0, -0.5, 0.9], L: [0.36, -0.8, 0.4], dL: [0, -0.5, 0.9], fR: [-0.1, 0, -0.18, 0.3], fL: [0.1, 0, 0.1, 0.1], root: [0, 0, 0, 0, 0], jaw: 0.2 },
    { u: 0.92, hip: [0, -0.56, -0.3], hipR: [0.5, 0, 0], spine: [0.5, 0, 0], chest: [0.3, 0, 0], head: [-1.15, 0, 0], R: [-0.4, -0.72, -0.4], dR: [-0.1, -0.2, -0.9], L: [0.4, -0.72, -0.4], dL: [0.1, -0.2, -0.9], fR: [-0.11, 0, -0.24, 0.6], fL: [0.11, 0, 0, 0.4], root: [0, 0, 0, 0, 0], jaw: 0.5 },
    { u: 1.05, hip: [0, 0.02, 0.24], hipR: [0.7, 0, 0], spine: [0.24, 0, 0], chest: [0, 0, 0], head: [-0.9, 0, 0], R: [-0.24, 0.24, 0.92], dR: [0, 0.1, 1], L: [0.24, 0.24, 0.92], dL: [0, 0.1, 1], fR: [-0.08, 0.06, -0.72, 1.1], fL: [0.08, 0, -0.6, 0.9], root: [0, 0, 0, 0.1, 0], jaw: 1 },
    { u: 1.5, hip: [0, 0.04, 0.2], hipR: [0.86, 0, 0], spine: [0.2, 0, 0], chest: [0, 0, 0], head: [-0.96, 0, 0], R: [-0.2, 0.12, 0.96], L: [0.2, 0.12, 0.96], fR: [-0.08, 0.36, -0.7, 1.3], fL: [0.08, 0.26, -0.66, 1.2], root: [0, 0, 0, 0.2, 0], jaw: 1 },
    { u: 1.95, hip: [0, -0.3, 0.06], hipR: [0.5, 0, 0], spine: [0.44, 0, 0], chest: [0.3, 0, 0], head: [-1.05, 0, 0], R: [-0.34, -0.4, 0.86], dR: [0, -0.6, 0.8], L: [0.34, -0.4, 0.86], dL: [0, -0.6, 0.8], fR: [-0.1, 0, 0.2, 0.1], fL: [0.1, 0, 0.36], root: [0, 0, 0, 0.02, 0], jaw: 0.7 },
    { u: 2.25, hip: [0, -0.58, -0.04], hipR: [0.56, 0.1, 0], spine: [0.54, 0, 0], chest: [0.36, 0, 0], head: [-1.1, 0, 0], R: [-0.42, -0.72, 0.6], dR: [0, -0.6, 0.8], L: [0.42, -0.72, 0.6], dL: [0, -0.6, 0.8], fR: [-0.12, 0, -0.14, 0.5], fL: [0.12, 0, 0.3], root: [0, 0, 0, 0, 0], jaw: 0.4 },
    { u: 2.65, hip: [0, -0.34, 0], hipR: [0.36, 0.08, 0], spine: [0.42, 0, 0.04], chest: [0.28, 0, 0], head: [-0.9, 0, -0.1], jaw: 0.2 } ] },
  // Selbstzündung: presst die Klauen auf den Ofen, schwillt stoßweise an, krümmt sich ein letztes Mal zusammen und reißt auf
  ef_detonate: { o: { gaze: 0, blend: 0.14, add: stoke }, k: [
    { u: 0.18, hip: [0, -0.3, -0.06], hipR: [0.3, 0, 0], spine: [0.5, 0, 0], chest: [0.42, 0, 0], head: [-0.5, 0, 0], R: [0.12, -0.34, 0.5], dR: [0.6, 0.1, 0.6], L: [-0.12, -0.34, 0.5], dL: [-0.6, 0.1, 0.6], jaw: 0.2, fR: [-0.12, 0, -0.06], fL: [0.12, 0, 0.1] },
    { u: 0.55, hip: [0, -0.22, -0.02], hipR: [0.2, 0, 0], spine: [0.36, 0, 0], chest: [0.24, 0, 0], head: [-0.66, 0, 0], R: [-0.08, -0.24, 0.54], L: [0.08, -0.24, 0.54], jaw: 0.5 },
    { u: 0.86, hip: [0, -0.06, 0], hipR: [0.06, 0, 0], spine: [0.1, 0, 0], chest: [0, 0, 0], head: [-0.7, 0, 0], R: [-0.4, 0, 0.46], dR: [0, 0.6, 0.7], L: [0.4, 0, 0.46], dL: [0, 0.6, 0.7], jaw: 1, fR: [-0.14, 0, -0.08], fL: [0.14, 0, 0.12], root: [0, 0, 0, 0, 0] },
    { u: 0.97, hip: [0, -0.42, 0], hipR: [0.36, 0, 0], spine: [0.56, 0, 0], chest: [0.5, 0, 0], head: [-0.2, 0, 0], R: [0.1, -0.4, 0.5], L: [-0.1, -0.4, 0.5], jaw: 0.1, root: [0, 0, 0, 0, 0] },
    { u: 1.06, hip: [0, 0.2, 0], hipR: [-0.1, 0, 0], spine: [-0.26, 0, 0], chest: [-0.4, 0, 0], head: [-0.3, 0, 0], R: [-0.9, 0.5, 0.1], dR: [-0.6, 0.7, 0], L: [0.9, 0.5, 0.1], dL: [0.6, 0.7, 0], jaw: 1.1, fR: [-0.2, 0.1, -0.1, 0.6], fL: [0.2, 0.1, 0.1, 0.6], root: [0, 0, 0, 0.16, 0] },
    { u: 1.5, hip: [0, 0.14, -0.04], hipR: [-0.16, 0, 0], spine: [-0.3, 0, 0], chest: [-0.46, 0, 0], head: [-0.36, 0, 0], R: [-0.96, 0.6, -0.16], L: [0.96, 0.6, -0.16], jaw: 1, root: [0, 0, 0, 0.1, 0] }, { u: 2.4, root: [0, 0, 0, 0, 0] } ] },
};
const RAKE: Key[] = [
  { u: 0.5, R: [-0.6, -0.74, -0.3], dR: [-0.2, -0.6, -0.7], chest: [0.36, -0.3, 0.12], spine: [0.42, -0.2, 0] }, { u: 0.9, R: [-0.5, -0.8, -0.46], dR: [-0.1, -0.7, -0.7], hipR: [0.36, -0.5, 0], spine: [0.52, -0.3, 0], chest: [0.44, -0.46, 0.16], head: [-0.95, 0.6, 0] }, { u: 1.05, R: [-0.12, -0.1, 0.98], dR: [0, 0.4, 0.9], spine: [0.26, 0.1, 0], chest: [0.1, 0.12, 0] },
  { u: 1.5, hip: [0.04, -0.12, 0.3], hipR: [0.06, 0.5, 0], spine: [0.06, 0.3, 0], chest: [-0.16, 0.5, -0.1], head: [-0.5, -0.5, 0], R: [0.44, 0.7, 0.4], dR: [0.3, 0.9, 0.1] },
];
export const FIEND_MOVES = weighted(FIEND, { ef_slash: { heft: 0.45, swing: 0.09, alts: [RAKE], mirror: true }, ef_dash: { heft: 0.6, sustain: true, load: 0.92, hit: 1.05, through: 1.35 }, ef_detonate: { even: true } });

/** Der leichte Leib fliegt bei jedem Treffer sichtbar: `z` > 0 von vorn, `x` = zur Seite */
const knocked = (z: number, x: number, s: number): Move => ({ o: { phased: false, dur: 0.38, blend: 0.03 }, k: [
  { u: 0.16, hip: [0.12 * x, 0.02, -0.22 * z], hipR: [0.26 - 0.34 * z, 0.3 * s, -0.16 * x], spine: [0.34 - 0.5 * z, 0.2 * s, -0.14 * x], chest: [0.22 - 0.56 * z, 0.3 * s, -0.2 * x], head: [-0.5 - 0.1 * z, 0.3 * s, 0.34 * (x || s)], R: [-0.8, 0.1 - 0.2 * s, 0.4 * z], L: [0.8, 0.1 + 0.2 * s, 0.4 * z], jaw: 1 },
  { u: 0.5, hip: [0.1 * x, -0.34, -0.16 * z], hipR: [0.34, 0.14 * s, 0.06 * x], spine: [0.46, 0.08 * s, 0], chest: [0.36, 0.1 * s, 0], head: [-0.9, 0.1 * s, -0.16 * s], R: [-0.6, -0.5, 0.4], L: [0.62, -0.4, 0.42], jaw: 0.4 },
] });
const HIT = { front: [knocked(1, 0, 1), knocked(1, 0.2, -1)], back: [knocked(-0.7, 0, 1), knocked(-0.7, -0.2, -1)], left: [knocked(0.2, -1, -1)], right: [knocked(0.2, 1, 1)] };
export const FIEND_CLIPS: { hit: Own } = { hit: { ...family(HIT.front), side: HIT } };

// ---------------------------------------------------------------- Aschenschamane
/** Beim Tanz stampft er im Takt von einem Bein aufs andere, der Stab rasselt, der Kopf ruckt gegen den Schritt */
const dance: Add = (p, _t, u) => {
  const w = bell(u, 0.06, 0.2, 0.74, 0.86); if (w <= 0) return; const a = (u * 4.4) % 2, s = a < 1 ? 1 : -1, h = Math.sin(PI * (a % 1)), f = s > 0 ? C.fR : C.fL;
  p[f + 1]! += 0.34 * h * w; p[f + 2]! += 0.12 * h * w; p[C.hip]! += 0.09 * s * h * w; p[C.hip + 1]! += (0.1 * h - 0.08) * w; p[C.hipR + 2]! += 0.12 * s * h * w; p[C.spine + 2]! -= 0.14 * s * h * w; p[C.chest + 1]! += 0.3 * s * h * w; p[C.head + 1]! -= 0.24 * s * h * w; p[C.head]! += 0.2 * h * w;
  p[C.R + 1]! += 0.2 * h * w; p[C.L + 1]! += 0.3 * h * w;
};
/** Glut in der Hand: Finger und Arm zittern */
const scorch: Add = (p, t, u) => { const w = bell(u, 0.4, 0.8, 0.92, 1) * 0.02; p[C.L]! += w * Math.sin(t * 43); p[C.L + 1]! += w * Math.sin(t * 51 + 1); };
const SHAMAN: Record<string, Move> = {
  // Glutfächer: schöpft Glut aus der Tiefe, dreht sich ein und schleudert sie im Bogen von links nach rechts, der Stab hält dagegen
  as_embers: { ...blow([
    { u: 0.4, hip: [0.05, -0.3, -0.02], hipR: [0.3, 0.3, 0], spine: [0.5, 0.2, 0.08], chest: [0.4, 0.26, 0.1], head: [-0.7, -0.3, 0], L: [0.3, -0.92, 0.3], dL: [0.1, -0.8, 0.6], R: [-0.44, -0.2, 0.62], dR: [-0.1, 0.96, 0.2], fR: [-0.1, 0, -0.18, 0.3], fL: [0.12, 0, 0.2] },
    { u: 0.9, hip: [0.06, -0.12, -0.18], hipR: [0.04, 0.7, 0], spine: [0.1, 0.36, 0.05], chest: [-0.04, 0.52, 0.1], head: [-0.4, -0.9, 0], L: [0.72, 0.16, -0.5], dL: [0.4, 0.6, -0.6], R: [-0.2, -0.1, 0.8], dR: [-0.24, 0.9, 0.36], fR: [-0.08, 0.1, -0.02, 0.1], fL: [0.1, 0, -0.2, 0.3], jaw: 0.3 },
    { u: 1.05, hip: [-0.02, -0.18, 0.16], hipR: [0.26, -0.16, 0], spine: [0.4, -0.1, 0], chest: [0.3, -0.16, 0], head: [-0.76, 0.16, 0], L: [-0.02, 0.06, 0.98], dL: [-0.4, 0.2, 0.9], R: [-0.66, -0.2, 0.3], dR: [-0.4, 0.86, 0.1], fR: [-0.1, 0, 0.4], fL: [0.1, 0, -0.32, 0.5], jaw: 1 },
    { u: 1.5, hip: [-0.06, -0.24, 0.2], hipR: [0.3, -0.56, 0], spine: [0.44, -0.32, 0], chest: [0.36, -0.5, -0.08], head: [-0.8, 0.6, 0], L: [-0.66, -0.2, 0.7], dL: [-0.9, 0, 0.3], R: [-0.8, -0.16, 0.04], dR: [-0.5, 0.8, -0.2], fR: [-0.1, 0, 0.4], fL: [0.1, 0, -0.34, 0.7], jaw: 0.7 },
    { u: 2.2, hip: [-0.02, -0.16, 0.1], hipR: [0.2, -0.26, 0], spine: [0.4, -0.12, 0.04], chest: [0.3, -0.16, 0.04], head: [-0.68, 0.24, -0.1], L: [-0.1, -0.56, 0.66], dL: [-0.3, -0.2, 1], R: [-0.66, -0.28, 0.36], dR: [-0.3, 0.86, -0.2], fR: [-0.06, 0, 0.3], fL: [0.08, 0, -0.2, 0.3], jaw: 0.2 } ]), o: { gaze: 0.3, blend: 0.16, add: both(strain(0.8), scorch) } },
  // Glutkreis: hebt den Stab hoch über sich, rammt ihn in die Erde und zieht mit der freien Hand das Feuer herauf
  as_pool: blow([
    { u: 0.5, hip: [0, 0, -0.08], hipR: [0, -0.2, 0], spine: [0.06, -0.1, 0], chest: [-0.06, -0.14, 0], head: [-0.4, 0, 0], R: [-0.3, 0.5, 0.5], dR: [-0.04, 0.98, -0.16], L: [0.3, 0.1, 0.6], dL: [0, 0.4, 0.9], fR: [-0.08, 0, -0.18, 0.2], fL: [0.08, 0.12, 0.12] }, { u: 0.9, hip: [0, 0.05, -0.1], hipR: [-0.06, -0.26, 0], spine: [-0.06, -0.12, 0], chest: [-0.2, -0.16, 0], head: [-0.2, 0, 0], R: [-0.26, 0.72, 0.4], dR: [0, 0.96, -0.26], L: [0.36, 0.3, 0.5], fR: [-0.08, 0, -0.2, 0.4], fL: [0.08, 0.26, 0.2, -0.1], jaw: 0.4 },
    { u: 1.05, hip: [0, -0.34, 0.14], hipR: [0.34, 0.06, 0], spine: [0.5, 0.04, 0], chest: [0.42, 0.06, 0], head: [-0.8, 0, 0], R: [-0.2, -0.16, 0.8], dR: [0, 0.99, 0.1], L: [0.4, -0.9, 0.3], dL: [0.2, -0.8, 0.5], fR: [-0.1, 0, -0.3, 0.6], fL: [0.1, 0, 0.36], jaw: 1 }, { u: 1.25, hip: [0, -0.42, 0.14], spine: [0.54, 0.04, 0], chest: [0.46, 0.06, 0], R: [-0.2, -0.1, 0.8], L: [0.44, -0.92, 0.24] },
    { u: 1.7, hip: [0, -0.24, 0.1], hipR: [0.2, 0.1, 0], spine: [0.3, 0.1, 0], chest: [0.16, 0.16, 0], head: [-0.6, 0, 0], R: [-0.24, -0.24, 0.76], dR: [0, 0.99, 0.1], L: [0.6, 0.26, 0.5], dL: [0.3, 0.9, 0.2], jaw: 0.6 }, { u: 2.2, hip: [0, -0.16, 0.06], L: [0.56, 0.1, 0.5], dL: [0.2, 0.9, 0.3], R: [-0.4, -0.28, 0.6], dR: [-0.1, 0.95, -0.1], fR: [-0.08, 0, -0.2, 0.2], fL: [0.08, 0, 0.26] } ]),
  // Aschetanz: stampft sich in den Takt, reißt Stab und Hand zum Himmel, wirft die Maske zurück und bleibt bebend stehen
  as_rally: { o: { gaze: 0, blend: 0.18, fullBody: true, add: both(dance, strain(0.7)) }, k: [
    { u: 0.16, hip: [0, -0.16, 0], hipR: [0.16, 0, 0], spine: [0.34, 0, 0], chest: [0.24, 0, 0], head: [-0.5, 0, 0], R: [-0.5, -0.1, 0.56], dR: [-0.1, 0.98, 0], L: [0.62, -0.1, 0.4], dL: [0.2, 0.7, 0.6], fR: [-0.12, 0, -0.04], fL: [0.12, 0, 0.06] }, { u: 0.7, hip: [0, -0.16, 0], hipR: [0.16, 0, 0], spine: [0.32, 0, 0], chest: [0.2, 0, 0], head: [-0.5, 0, 0], R: [-0.5, 0.06, 0.56], dR: [0.1, 0.98, 0.1], L: [0.66, 0.06, 0.4], fR: [-0.12, 0, -0.04], fL: [0.12, 0, 0.06], jaw: 0.4 },
    { u: 0.92, hip: [0, -0.4, 0.02], hipR: [0.34, 0, 0], spine: [0.56, 0, 0], chest: [0.5, 0, 0], head: [-0.3, 0, 0], R: [-0.24, -0.4, 0.64], dR: [0, 0.99, 0.1], L: [0.2, -0.76, 0.5], dL: [0, -0.4, 0.9], fR: [-0.13, 0, -0.08, 0.2], fL: [0.13, 0, 0.1], jaw: 0.1 },
    { u: 1.05, hip: [0, 0.08, 0.02], hipR: [-0.06, 0, 0], spine: [-0.1, 0, 0], chest: [-0.26, 0, 0], head: [-0.36, 0, 0], R: [-0.46, 0.7, 0.36], dR: [-0.12, 0.98, 0.05], L: [0.7, 0.62, 0.24], dL: [0.4, 0.9, 0], fR: [-0.14, 0, -0.08, 0.3], fL: [0.14, 0, 0.1, 0.3], jaw: 1 }, { u: 1.5, hip: [0, 0.06, 0], hipR: [-0.1, 0, 0], spine: [-0.16, 0, 0], chest: [-0.32, 0, 0], head: [-0.46, 0, 0], R: [-0.5, 0.76, 0.3], dR: [-0.16, 0.98, 0], L: [0.76, 0.68, 0.14], jaw: 1 },
    { u: 2.1, hip: [0, -0.06, 0], hipR: [0.04, 0, 0], spine: [0.14, 0, 0], chest: [0, 0, 0], head: [-0.5, 0, 0], R: [-0.54, 0.3, 0.46], dR: [-0.16, 0.95, -0.1], L: [0.7, 0.2, 0.36], fR: [-0.12, 0, -0.06], fL: [0.12, 0, 0.1], jaw: 0.4 } ] },
};
export const SHAMAN_MOVES = weighted(SHAMAN, { as_embers: { heft: 0.6, swing: 0.11 }, as_pool: { heft: 0.8, swing: 0.1 }, as_rally: { heft: 0.7, swing: 0.12, follow: 0.18 } });

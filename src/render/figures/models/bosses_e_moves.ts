/** Bewegungen von Osric und Wenzel. Zeiten nach anim/timing.ts: 0–1 Ausholen, 1–2 Wirken, 2–3 Erholen, Berührung bei u = 1,06. */
import { C, type Key, type Pose } from '../anim/pose';
import type { MoveSet } from '../anim/clips';

const hit = { strike: true, fullBody: true, gaze: 0.6, blend: 0.18 } as const, hold = { fullBody: true, blend: 0.2, sustain: true } as const, STAND: Pick<Key, 'fR' | 'fL'> = { fR: [-0.1, 0, -0.14], fL: [0.1, 0, 0.16] };
const nod = (f: number, amp: number) => (p: Pose, t: number) => { p[C.chest]! += Math.sin(t * f) * amp; p[C.head]! -= Math.sin(t * f + 0.6) * amp * 1.3; };
/** Hammer hoch, Hand hinter dem Ohr, der Kopf wandert langsam: Er lauscht. */
const LISTEN: Key[] = [
  { u: 0.3, two: 0, hip: [0, -0.02, 0], hipR: [-0.02, -0.1, 0], spine: [-0.04, 0, 0], chest: [-0.08, 0, 0], head: [-0.05, 0.1, 0.1], R: [-0.3, 0.2, 0.36], dR: [0.1, 0.96, -0.2], L: [0.2, -0.1, 0.34], dL: [0, 0.9, 0.3], jaw: 0.6, fR: [-0.1, 0, -0.14], fL: [0.1, 0, 0.16] },
  { u: 0.95, hip: [0, 0.01, 0], hipR: [-0.02, -0.16, 0.02], spine: [-0.02, 0.05, 0.05], chest: [0.02, 0.05, 0.08], head: [0.08, 0.2, 0.3], R: [-0.26, 0.5, 0.2], dR: [0.12, 0.9, -0.42], L: [0.1, 0.18, 0.1], dL: [-0.2, 0.9, 0.2], jaw: 0 },
  { u: 2, hip: [0, 0.01, 0], hipR: [-0.02, -0.16, 0.02], spine: [-0.02, 0.05, 0.05], chest: [0.02, 0.05, 0.08], head: [0.08, 0.2, 0.3], R: [-0.26, 0.5, 0.2], dR: [0.12, 0.9, -0.42], L: [0.1, 0.18, 0.1], dL: [-0.2, 0.9, 0.2] },
  { u: 2.6, two: 0, hip: [0, -0.05, 0], hipR: [0, -0.18, 0], spine: [0.12, 0.05, 0], chest: [0.14, 0.05, 0], head: [-0.1, 0.1, 0], R: [-0.26, -0.4, 0.4], dR: [-0.55, 0.78, 0.25], L: [0.2, -0.5, 0.3], dL: [-0.4, 0.2, 0.8], fR: [-0.1, 0, -0.14], fL: [0.1, 0, 0.16] },
];
/** Er stemmt sich mit dem Rücken gegen die Tür, Arme breit. */
const BRACE: Key[] = [
  { u: 0.25, two: 0, hip: [0, -0.16, 0.04], hipR: [-0.1, 0, 0], spine: [-0.14, 0, 0], chest: [-0.16, 0, 0], head: [0.1, 0, 0], R: [-0.62, 0.0, 0.1], dR: [-0.6, 0.6, 0.4], L: [0.7, 0.02, 0.0], dL: [0.9, 0.2, 0.2], jaw: 0.7, fR: [-0.18, 0, 0.1], fL: [0.18, 0, 0.3] },
  { u: 0.9, hip: [0, -0.22, -0.02], hipR: [-0.12, 0.05, 0], spine: [-0.16, 0, 0], chest: [-0.2, 0, 0], head: [0.16, 0.1, 0], R: [-0.66, 0.06, 0.02], dR: [-0.6, 0.66, 0.3], L: [0.74, 0.08, -0.08], dL: [0.9, 0.3, 0], jaw: 0.4 },
  { u: 1.2, hip: [0, -0.3, 0.2], hipR: [0.2, 0.1, 0], spine: [0.24, 0, 0], chest: [0.26, 0, 0], head: [-0.2, 0, 0], R: [-0.6, -0.1, 0.4], dR: [-0.3, 0.7, 0.6], L: [0.6, -0.1, 0.4], dL: [0.4, 0.2, 0.8], jaw: 1 },
  { u: 2.5, two: 0, hip: [0, -0.06, 0], hipR: [0, -0.18, 0], spine: [0.14, 0.05, 0], chest: [0.16, 0.05, 0], head: [-0.18, 0.12, 0], R: [-0.26, -0.5, 0.36], dR: [-0.55, 0.78, 0.25], L: [0.18, -0.44, 0.34], dL: [-0.6, 0.2, 0.7], jaw: 0, fR: [-0.1, 0, -0.14], fL: [0.1, 0, 0.16] },
];
/** In seinen Ketten: zusammengekauert, beide Arme um sich, das Kinn auf der Brust */
const CURL: Key[] = [
  { u: 0.04, two: 0, hip: [0, -0.02, 0], hipR: [-0.05, 0, 0], spine: [-0.1, 0, 0], chest: [-0.12, 0, 0], head: [-0.1, 0, 0], R: [-0.6, -0.1, 0.36], dR: [-0.2, 0.95, 0.1], L: [0.6, -0.1, 0.36], dL: [0.4, 0.5, 0.6], jaw: 0.8, fR: [-0.1, 0, -0.1], fL: [0.1, 0, 0.12] },
  { u: 0.1, hip: [0, -0.24, 0], hipR: [0.14, 0, 0], spine: [0.34, 0, 0], chest: [0.34, 0, 0], head: [0.34, 0, 0], R: [0.02, -0.26, 0.3], dR: [0.15, 0.96, 0.1], L: [-0.06, -0.3, 0.26], dL: [-0.95, 0.1, 0.2], jaw: 0 },
  { u: 0.96, hip: [0, -0.26, 0], hipR: [0.14, 0, 0], spine: [0.36, 0, 0], chest: [0.36, 0, 0], head: [0.4, 0, 0], R: [0.02, -0.26, 0.3], dR: [0.15, 0.96, 0.1], L: [-0.06, -0.3, 0.26], dL: [-0.95, 0.1, 0.2] },
  { u: 1.1, hip: [0, 0.02, 0.02], hipR: [-0.1, 0, 0], spine: [-0.24, 0, 0], chest: [-0.3, 0, 0], head: [-0.3, 0, 0], R: [-0.7, 0.2, 0.2], dR: [-0.5, 0.8, 0.2], L: [0.8, 0.2, 0.1], dL: [0.8, 0.5, 0.1], jaw: 1 },
  { u: 2.6, two: 0, hip: [0, -0.05, 0], hipR: [0, -0.18, 0], spine: [0.12, 0.05, 0], chest: [0.14, 0.05, 0], head: [-0.18, 0.12, 0], R: [-0.26, -0.5, 0.36], dR: [-0.55, 0.78, 0.25], L: [0.18, -0.44, 0.34], dL: [-0.6, 0.2, 0.7], jaw: 0, fR: [-0.1, 0, -0.14], fL: [0.1, 0, 0.16] },
];
export const OSRIC_MOVES: MoveSet = {
  os_hush: { k: LISTEN, o: { ...hold, add: (p, t, u) => { if (u > 0.9 && u < 2.1) { p[C.head + 1]! += Math.sin(t * 1.3) * 0.45; p[C.head]! += Math.sin(t * 2.9) * 0.05; } } } },
  os_crowd: { k: BRACE, o: { ...hold, add: (p, t, u) => { if (u < 1) { const k = 0.03 + 0.07 * u * Math.max(0, Math.sin(t * 5)); p[C.chest]! += Math.sin(t * 37) * k; p[C.hip + 2]! += Math.max(0, Math.sin(t * 5)) * 0.05; } } } },
  os_shut: { k: CURL, o: { ...hold, add: nod(1.6, 0.03) } },
  // Der Schlüsselbund am langen Arm: Er dreht sich hinein, die Linke schleudert ihn herum
  os_keys: { o: hit, k: [
    { u: 0.4, two: 0, hip: [0.03, -0.12, 0], hipR: [0.06, 0.4, 0], spine: [0.1, 0.26, 0], chest: [0.08, 0.3, 0], head: [-0.1, -0.5, 0], R: [-0.3, -0.4, 0.3], dR: [0, 0.95, 0.2], L: [0.5, -0.2, -0.1], dL: [0.7, -0.2, -0.5], ...STAND },
    { u: 0.9, hip: [0.06, -0.2, -0.04], hipR: [0.08, 0.66, 0], spine: [0.12, 0.4, 0], chest: [0.1, 0.44, 0], head: [-0.1, -0.95, 0], R: [-0.34, -0.36, 0.3], dR: [0, 0.95, 0.2], L: [0.62, 0.0, -0.3], dL: [0.6, 0, -0.8] },
    { u: 1.06, hip: [0, -0.24, 0.1], hipR: [0.12, -0.1, 0], spine: [0.16, -0.06, 0], chest: [0.14, -0.1, 0], head: [-0.2, 0, 0], R: [-0.5, -0.3, -0.1], dR: [-0.3, 0.9, -0.1], L: [0.24, -0.16, 0.74], dL: [0.1, -0.1, 1], fR: [-0.12, 0, -0.26, 0.4], fL: [0.12, 0, 0.32] },
    { u: 1.4, hip: [-0.06, -0.22, 0.1], hipR: [0.1, -0.5, 0], spine: [0.12, -0.32, 0], chest: [0.1, -0.36, 0], head: [-0.15, 0.7, 0], R: [-0.56, -0.24, -0.2], dR: [-0.4, 0.86, -0.2], L: [-0.36, -0.1, 0.6], dL: [-0.8, 0, 0.5] },
    { u: 2.5, two: 0, hip: [0, -0.06, 0], hipR: [0, -0.18, 0], spine: [0.12, 0.05, 0], chest: [0.14, 0.05, 0], head: [-0.18, 0.12, 0], R: [-0.26, -0.5, 0.36], dR: [-0.55, 0.78, 0.25], L: [0.18, -0.44, 0.34], dL: [-0.6, 0.2, 0.7], ...STAND } ] },
};
/** Stab senkrecht aufgestellt, Kopf im Nacken, die Linke am Mund: Er ruft und hört nicht auf. */
const CALL: Key[] = [
  { u: 0.4, two: 0, hip: [0, -0.02, 0], hipR: [0.04, 0, 0], spine: [0.1, 0, 0], chest: [0.12, 0, 0], head: [0.1, 0, 0], R: [-0.42, -0.1, 0.34], dR: [0, 1, 0.05], L: [0.24, -0.1, 0.5], dL: [-0.6, 0.2, 0.7], jaw: 0.2, fR: [-0.13, 0, -0.1], fL: [0.13, 0, 0.14] },
  { u: 0.95, hip: [0, 0.03, 0.02], hipR: [-0.08, 0, 0], spine: [-0.16, 0, 0], chest: [-0.22, 0, 0], head: [-0.26, 0, 0], R: [-0.46, 0.06, 0.3], dR: [-0.08, 0.99, 0], L: [0.2, 0.16, 0.34], dL: [-0.5, 0.7, 0.4], jaw: 1 },
  { u: 2, hip: [0, 0.03, 0.02], hipR: [-0.08, 0, 0], spine: [-0.16, 0, 0], chest: [-0.22, 0, 0], head: [-0.26, 0, 0], R: [-0.46, 0.06, 0.3], dR: [-0.08, 0.99, 0], L: [0.2, 0.16, 0.34], dL: [-0.5, 0.7, 0.4], jaw: 1 },
  { u: 2.6, two: 0, hip: [0, -0.05, 0], hipR: [0, -0.1, 0], spine: [0, 0.04, 0], chest: [0, 0.06, 0], head: [-0.06, 0.08, 0], R: [-0.34, -0.34, 0.36], dR: [-0.05, 0.98, 0.15], L: [0.2, -0.26, 0.42], dL: [-0.55, 0.1, 0.8], jaw: 0, fR: [-0.13, 0, -0.1], fL: [0.13, 0, 0.14] },
];
/** Der Mund geht im Takt der Wörter, der Stab schlägt dazu auf. */
const speak = (p: Pose, t: number, u: number) => { if (u < 0.8 || u > 2.1) return; p[C.jaw]! = 0.35 + 0.65 * Math.abs(Math.sin(t * 7.3)) * (0.6 + 0.4 * Math.sin(t * 2.1)); p[C.head + 1]! += Math.sin(t * 1.4) * 0.35; const b = Math.max(0, Math.sin(t * 4.2)); p[C.R + 1]! += b * b * 0.09; p[C.chest]! += b * 0.04; };
export const CRIER_MOVES: MoveSet = {
  wz_proclaim: { k: CALL, o: { ...hold, add: speak } },
  wz_shout: { k: CALL, o: { fullBody: true, blend: 0.16, add: (p, _t, u) => { if (u > 0.9 && u < 2) p[C.chest]! += 0.3 * Math.exp(-(u - 0.9) * 4); } } },
  wz_gather: { k: CALL, o: { fullBody: true, blend: 0.18, add: speak } },
};

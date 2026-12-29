/** Bewegungen Nesrins: ruhig, aus den Schultern, nie hastig. Sie führt den langen Haken, die Spiegel folgen ihr (Stellung in bosses_d_keeper.ts). Berührung bei u = 1,06. */
import { C, type Key } from '../anim/pose';
import type { ClipSet, MoveSet } from '../anim/clips';
import type { V3 } from '../core/rig';
import { floatClips } from './bosses_b_clips';
import { bell, jar, pant, ramp, seen } from './wardens_b_kit';
import { bolder, forge, harder } from './force_kit';

/** Haken ruht aufrecht in der Rechten, die Linke liegt offen vor dem Leib */ const REST = { R: [-0.42, -0.4, 0.46] as V3, dR: [-0.02, 1, 0.03] as V3, L: [0.14, -0.52, 0.46] as V3, dL: [-0.5, 0.2, 0.8] as V3 };
export const KEEPER_STANCE = { hip: [0, -0.03, 0], hipR: [0, 0.04, 0], spine: [0, 0.01, 0], chest: [-0.01, 0.01, 0], head: [-0.02, 0, 0.04], R: [-0.42, -0.4, 0.46], dR: [-0.02, 1, 0.03], L: [0.14, -0.52, 0.46], dL: [-0.5, 0.2, 0.8], fR: [-0.02, 0, -0.05], fL: [0.03, 0, 0.06] } satisfies Omit<Key, 'u'>;
const { blow, revise } = forge('staff', KEEPER_STANCE);
// Haken: waagerecht von rechts nach links, beide Hände am Schaft, der ganze Leib dreht sich mit
const HOOK: Key[] = [
  { u: 0.42, two: 1, R: [-0.36, -0.16, 0.36], dR: [-0.6, 0.6, 0.1], hip: [-0.03, -0.05, 0], hipR: [0.02, -0.34, 0], spine: [0, -0.2, 0], chest: [-0.02, -0.26, 0], head: [0, 0.6, 0], fR: [-0.06, 0, -0.14, 0, -0.2], fL: [0.06, 0, 0.12] },
  { u: 0.86, two: 1, R: [-0.44, 0.06, 0.1], dR: [-0.74, 0.3, -0.6], hip: [-0.06, -0.09, -0.05], hipR: [0.02, -0.64, 0.03], spine: [0, -0.38, 0], chest: [-0.06, -0.5, 0.05], head: [0.02, 1.1, 0], fR: [-0.07, 0, -0.2, 0, -0.4], fL: [0.07, 0.03, 0.14, -0.1] },
  { u: 1.06, two: 1, R: [-0.08, -0.34, 0.82], dR: [-0.2, -0.24, 0.95], hip: [0.01, -0.13, 0.1], hipR: [0.08, 0.12, 0], spine: [0.08, 0.04, 0], chest: [0.06, 0.04, 0], head: [-0.12, -0.1, 0], fR: [-0.07, 0, -0.24, 0.4], fL: [0.08, 0, 0.3] },
  { u: 1.42, two: 1, R: [0.34, -0.24, 0.62], dR: [0.95, -0.06, 0.1], hip: [0.06, -0.11, 0.1], hipR: [0.05, 0.52, -0.03], spine: [0.05, 0.32, 0], chest: [0.02, 0.42, -0.04], head: [-0.06, -0.8, 0], fR: [-0.07, 0, -0.22, 0.6], fL: [0.08, 0, 0.3] },
  { u: 1.85, two: 1, R: [0.3, -0.3, 0.6], dR: [0.86, 0.1, 0], hip: [0.05, -0.1, 0.08], hipR: [0.05, 0.44, 0], spine: [0.05, 0.26, 0], chest: [0.03, 0.34, 0], head: [-0.06, -0.6, 0] }, { u: 2.55, two: 0, ...REST, hip: [0, -0.03, 0], hipR: [0, 0, 0] },
];
// Aufstoßen: hebt den Haken mit beiden Händen und setzt ihn vor sich in den Boden
const STRIKE: Key[] = [
  { u: 0.45, two: 1, R: [-0.16, -0.1, 0.56], dR: [0, 0.99, 0.1], hip: [0, -0.05, -0.02], hipR: [0, 0, 0], spine: [0.02, 0, 0], chest: [0.02, 0, 0], head: [0.04, 0, 0] }, { u: 0.86, two: 1, R: [-0.12, 0.62, 0.36], dR: [0, 0.94, -0.34], hip: [0, 0.04, -0.08], hipR: [-0.08, 0, 0], spine: [-0.1, 0, 0], chest: [-0.18, 0, 0], head: [0.1, 0, 0], fR: [-0.06, 0, -0.16, 0.4], fL: [0.06, 0.06, 0.1, -0.2] },
  { u: 1.06, two: 1, R: [-0.04, -0.34, 0.84], dR: [0, -0.3, 0.95], hip: [0, -0.2, 0.12], hipR: [0.2, 0, 0], spine: [0.2, 0, 0], chest: [0.14, 0, 0], head: [-0.3, 0, 0], fR: [-0.07, 0, -0.24, 0.5], fL: [0.08, 0, 0.34] }, { u: 1.5, two: 1, R: [-0.04, -0.38, 0.82], dR: [0, -0.34, 0.94], hip: [0, -0.24, 0.12], hipR: [0.22, 0, 0], spine: [0.22, 0, 0], chest: [0.16, 0, 0], head: [-0.32, 0, 0], fR: [-0.07, 0, -0.24, 0.5], fL: [0.08, 0, 0.34] },
  { u: 2, two: 1, R: [-0.06, -0.38, 0.76], dR: [0, 0, 1], hip: [0, -0.18, 0.08], fR: [-0.07, 0, -0.22, 0.3], fL: [0.08, 0, 0.3] }, { u: 2.7, two: 0, ...REST, hip: [0, -0.03, 0] },
];
// Licht aus den Spiegeln: hebt die Linke, die Spiegel drehen sich, sie lässt die Hand fallen
const RAYS: Key[] = [
  { u: 0.4, ...REST, L: [0.3, 0.1, 0.6], dL: [0, 0.8, 0.6], hip: [0, -0.02, -0.02], chest: [-0.04, 0.06, 0], head: [-0.06, 0.1, 0.05] }, { u: 0.88, ...REST, R: [-0.5, -0.2, 0.4], L: [0.44, 0.74, 0.3], dL: [0.1, 1, 0.1], hip: [0, 0.03, -0.04], hipR: [-0.04, 0.05, 0], spine: [-0.06, 0, 0], chest: [-0.18, 0.05, 0], head: [-0.2, 0, 0.05] },
  { u: 1.06, ...REST, R: [-0.52, -0.3, 0.4], L: [0.16, 0.08, 0.94], dL: [0, 0.1, 1], hip: [0, -0.07, 0.07], hipR: [0.05, -0.1, 0], spine: [0.05, -0.05, 0], chest: [0.04, -0.08, 0], head: [-0.06, 0.1, 0], fR: [-0.05, 0, -0.16, 0.2], fL: [0.06, 0, 0.22] }, { u: 1.7, ...REST, R: [-0.52, -0.3, 0.4], L: [0.14, 0.04, 0.94], dL: [0, 0.06, 1], hip: [0, -0.07, 0.06], fR: [-0.05, 0, -0.16, 0.2], fL: [0.06, 0, 0.22] }, { u: 2.5, ...REST, hip: [0, -0.03, 0] },
];
// Spiegel werfen: streift mit dem Haken im Bogen hinter sich durch den Kranz und schickt drei Spiegel los
const DISCS: Key[] = [
  { u: 0.42, R: [-0.36, 0.2, 0.4], dR: [0.2, 0.9, -0.3], L: [0.4, -0.3, 0.5], dL: [0.3, 0.4, 0.8], hip: [0, -0.03, -0.02], hipR: [0, -0.2, 0], spine: [0, -0.12, 0], chest: [-0.06, -0.16, 0], head: [0, 0.34, 0] }, { u: 0.88, R: [-0.4, 0.66, -0.06], dR: [0.5, 0.6, -0.62], L: [0.36, -0.14, 0.7], dL: [0, 0.4, 0.9], hip: [-0.03, -0.05, -0.08], hipR: [-0.05, -0.5, 0.02], spine: [-0.06, -0.3, 0], chest: [-0.16, -0.38, 0.06], head: [0.04, 0.9, 0], fR: [-0.06, 0, -0.2, 0, -0.3], fL: [0.07, 0.04, 0.12, -0.1] },
  { u: 1.06, R: [-0.06, 0.12, 0.94], dR: [0.1, 0.3, 0.95], L: [0.62, -0.3, 0.2], dL: [0.6, 0.3, 0.6], hip: [0.01, -0.1, 0.1], hipR: [0.08, 0.16, 0], spine: [0.08, 0.1, 0], chest: [0.06, 0.12, 0], head: [-0.14, -0.2, 0], fR: [-0.07, 0, -0.24, 0.5], fL: [0.08, 0, 0.3] }, { u: 1.4, R: [0.3, -0.06, 0.72], dR: [0.8, 0.1, 0.5], L: [0.7, -0.36, 0], hip: [0.03, -0.1, 0.1], hipR: [0.06, 0.4, 0], spine: [0.06, 0.24, 0], chest: [0.02, 0.3, 0], head: [-0.1, -0.5, 0], fR: [-0.07, 0, -0.24, 0.6], fL: [0.08, 0, 0.3] }, { u: 2.5, ...REST, hip: [0, -0.03, 0], hipR: [0, 0, 0] },
];
// Linsen richten: der Haken zeigt nacheinander auf drei Stellen am Boden
const SPOTS: Key[] = [
  { u: 0.45, R: [-0.4, 0.3, 0.5], dR: [0, 0.9, 0.4], L: [0.3, -0.3, 0.5], hip: [0, -0.02, -0.03], chest: [-0.1, 0, 0], head: [-0.1, 0, 0] }, { u: 0.88, R: [-0.46, 0.5, 0.36], dR: [-0.1, 0.98, 0.1], L: [0.46, 0, 0.5], dL: [0.2, 0.7, 0.6], hip: [0, 0.02, -0.05], spine: [-0.05, 0, 0], chest: [-0.16, -0.05, 0], head: [-0.16, 0.05, 0] },
  { u: 1.06, R: [-0.3, -0.06, 0.88], dR: [-0.24, -0.1, 0.96], L: [0.5, -0.2, 0.4], dL: [0.3, 0.3, 0.9], hip: [0, -0.08, 0.08], hipR: [0.06, -0.1, 0], spine: [0.08, -0.05, 0], chest: [0.06, -0.06, 0], head: [0.02, 0, 0], fR: [-0.06, 0, -0.18, 0.3], fL: [0.07, 0, 0.26] }, { u: 1.4, R: [-0.1, -0.08, 0.9], dR: [0.05, -0.12, 0.99], hipR: [0.06, 0.05, 0], chest: [0.06, 0.06, 0], fR: [-0.06, 0, -0.18, 0.3], fL: [0.07, 0, 0.26] }, { u: 1.75, R: [0.12, -0.08, 0.86], dR: [0.4, -0.12, 0.9], hipR: [0.06, 0.2, 0], chest: [0.06, 0.2, 0], head: [0.02, -0.2, 0], hip: [0, -0.08, 0.07], fR: [-0.06, 0, -0.18, 0.3], fL: [0.07, 0, 0.26] }, { u: 2.5, ...REST, hip: [0, -0.03, 0], hipR: [0, 0, 0] },
];
// Motten rufen: sammelt sie mit beiden Händen wie zu einem alten Lied, öffnet die Linke über dem Kopf und sieht ihnen nach
const CALL: Key[] = [
  { u: 0.3, ...REST, L: [0.1, -0.24, 0.6], dL: [-0.4, 0.4, 0.8], hip: [0, -0.12, 0.03], hipR: [0.06, -0.1, 0], spine: [0.1, -0.05, 0], chest: [0.12, -0.06, 0], head: [0.22, 0.12, 0.08] },
  { u: 0.62, ...REST, R: [-0.4, -0.3, 0.44], L: [0.06, -0.1, 0.56], dL: [-0.3, 0.9, 0.2], hip: [-0.04, -0.09, 0], hipR: [0.04, -0.14, 0.03], spine: [0.06, -0.06, 0.03], chest: [0.06, -0.1, 0.05], head: [0.12, 0.16, -0.12] },
  { u: 0.86, ...REST, R: [-0.4, -0.26, 0.44], L: [0.2, 0.2, 0.5], dL: [0, 0.98, 0.2], hip: [-0.03, 0.0, -0.04], hipR: [-0.04, -0.04, 0], spine: [-0.04, 0, 0], chest: [-0.1, -0.02, 0], head: [-0.2, 0.1, 0.0], fR: [-0.06, 0, -0.14], fL: [0.07, 0, 0.12] },
  { u: 1.06, ...REST, R: [-0.4, -0.3, 0.42], L: [0.42, 0.74, 0.32], dL: [0.2, 0.98, 0.1], hip: [0.03, 0.03, 0.0], hipR: [-0.08, 0.12, -0.03], spine: [-0.1, 0.06, -0.03], chest: [-0.2, 0.08, -0.05], head: [-0.4, 0.14, 0.12], fR: [-0.06, 0, -0.14, 0.4], fL: [0.07, 0, 0.12, 0.2] },
  { u: 1.36, ...REST, R: [-0.42, -0.32, 0.4], L: [0.68, 0.72, 0.1], dL: [0.5, 0.9, 0], hip: [0.05, 0.02, 0.0], hipR: [-0.08, 0.2, -0.04], spine: [-0.1, 0.1, -0.04], chest: [-0.22, 0.14, -0.08], head: [-0.44, 0.26, 0.16], fR: [-0.06, 0, -0.14, 0.4], fL: [0.07, 0, 0.12] },
  { u: 1.95, ...REST, R: [-0.4, -0.36, 0.42], L: [0.8, 0.46, 0.16], dL: [0.7, 0.6, 0.1], hip: [0.03, -0.03, 0], hipR: [-0.04, 0.18, 0], spine: [-0.05, 0.08, 0], chest: [-0.12, 0.12, -0.03], head: [-0.34, 0.36, 0.12] }, { u: 2.6, ...REST, hip: [0, -0.03, 0] },
];
// Den Turm drehen: hakt sich hoch oben ein und zieht mit dem ganzen Gewicht im Kreis
const TURN: Key[] = [
  { u: 0.4, two: 1, R: [-0.2, 0.1, 0.56], dR: [0, 0.98, 0.2], hip: [0, -0.04, 0], chest: [-0.04, 0, 0], head: [-0.16, 0, 0] }, { u: 0.9, two: 1, R: [-0.34, 0.74, 0.34], dR: [-0.12, 0.96, 0.1], hip: [0, 0.04, -0.03], hipR: [-0.06, 0.2, 0], spine: [-0.08, 0.05, 0], chest: [-0.2, 0.05, 0], head: [-0.34, 0, 0], fR: [-0.09, 0, -0.1], fL: [0.09, 0, 0.12] },
  { u: 1.08, two: 1, R: [-0.3, 0.04, 0.74], dR: [-0.1, 0.9, 0.4], hip: [0, -0.24, -0.12], hipR: [-0.06, 0.1, 0], spine: [-0.04, 0.05, 0], chest: [-0.1, 0.05, 0], head: [-0.3, 0, 0], fR: [-0.11, 0, -0.16], fL: [0.11, 0, 0.24, -0.2] }, { u: 2, two: 1, R: [-0.3, 0.04, 0.74], dR: [-0.1, 0.9, 0.4], hip: [0, -0.24, -0.1], hipR: [-0.06, 0.1, 0], spine: [-0.04, 0.05, 0], chest: [-0.1, 0.05, 0], head: [-0.3, 0, 0], fR: [-0.11, 0, -0.16], fL: [0.11, 0, 0.24, -0.2] }, { u: 2.6, two: 0, ...REST, hip: [0, -0.04, 0], hipR: [0, 0, 0] },
];
const turn = blow(TURN, { main: 'both', swing: 0.2, follow: 0.24, sustain: true, gaze: 0, heft: 0, settle: 0, blend: 0.28, add: (p: Float32Array, t: number, u: number) => { const k = bell(u, 0.96, 1.08, 1.92, 2.05), a = t * 2.3; p[C.R]! += 0.2 * Math.sin(a) * k; p[C.R + 1]! += 0.14 * Math.cos(a) * k; p[C.dR]! += 0.42 * Math.sin(a) * k; p[C.dR + 2]! += 0.3 * Math.cos(a) * k; p[C.hip]! += 0.11 * Math.sin(a + 0.5) * k; p[C.hip + 2]! += 0.08 * Math.cos(a + 0.5) * k; p[C.chest + 1]! += 0.28 * Math.sin(a) * k; p[C.hipR + 1]! += 0.18 * Math.sin(a + 0.4) * k; p[C.spine + 1]! += 0.1 * Math.sin(a + 0.2) * k; p[C.chest + 2]! += 0.06 * Math.cos(a) * k; } });
// Alles Licht auf einmal: beide Arme öffnen sich ganz langsam, zuletzt steht sie auf den Zehen; dann schließt sie die Hände
const DAWN: Key[] = [
  { u: 0.12, R: [-0.3, -0.5, 0.5], dR: [0, 1, 0], L: [0.24, -0.5, 0.5], dL: [-0.2, 0.4, 0.9], hip: [0, -0.06, 0], spine: [0.06, 0, 0], chest: [0.08, 0, 0], head: [0.2, 0, 0] }, { u: 0.5, R: [-0.7, -0.1, 0.4], dR: [-0.1, 0.99, 0], L: [0.7, -0.1, 0.4], dL: [0.4, 0.7, 0.5], hip: [0, 0, 0], spine: [-0.03, 0, 0], chest: [-0.08, 0, 0], head: [-0.06, 0, 0] },
  { u: 0.95, R: [-0.86, 0.4, 0.2], dR: [-0.2, 0.98, 0], L: [0.86, 0.44, 0.2], dL: [0.5, 0.85, 0.2], hip: [0, 0.04, -0.02], hipR: [-0.04, 0, 0], spine: [-0.08, 0, 0], chest: [-0.24, 0, 0], head: [-0.4, 0, 0], fR: [-0.06, 0, -0.06, 0.3], fL: [0.06, 0, 0.02, 0.3] }, { u: 1.04, R: [-0.4, 0.0, 0.7], dR: [0, 0.98, 0.1], L: [0.4, 0.0, 0.7], dL: [-0.2, 0.5, 0.9], hip: [0, -0.12, 0.04], hipR: [0.08, 0, 0], spine: [0.1, 0, 0], chest: [0.12, 0, 0], head: [0.12, 0, 0] }, { u: 2, R: [-0.36, -0.2, 0.66], dR: [0, 0.98, 0.1], L: [0.34, -0.2, 0.66], hip: [0, -0.12, 0.03], spine: [0.1, 0, 0], chest: [0.12, 0, 0], head: [0.16, 0, 0] }, { u: 2.8, ...REST, hip: [0, -0.03, 0] },
];
// Nach hundert Jahren allein im Turm geht sie sparsam mit ihrer Kraft um; nur wenn der Haken trifft, geht alles hinein
const hook = blow(bolder(HOOK, 1.3), { main: 'both', swing: 0.22, follow: 0.26, heft: 0.6, blend: 0.24 }), strike = blow(bolder(STRIKE, 1.25), { main: 'both', swing: 0.18, follow: 0.13, heft: 0.9, lead: 0.8, blend: 0.24, add: jar(0.04) }), rays = blow(bolder(RAYS, 1.3), { main: 'L', swing: 0.18, follow: 0.18, heft: 0.2, blend: 0.24 }), discs = blow(bolder(DISCS, 1.3), { swing: 0.2, follow: 0.24, heft: 0.4, blend: 0.24 }), spots = blow(bolder(SPOTS, 1.3), { swing: 0.18, follow: 0.2, heft: 0.2, blend: 0.24 }), call = blow(CALL, { main: 'L', swing: 0.26, follow: 0.3, heft: 0, settle: 0, blend: 0.28 });
/** Geblendet: Ärmel vor dem Gesicht, der Haken stützt sie */
const BLIND: Omit<Key, 'u'> = { two: 0, hip: [0, -0.2, -0.04], hipR: [0.08, 0.1, 0.03], spine: [0.16, 0.05, 0.03], chest: [0.16, 0.1, 0.04], head: [0.3, 0.3, 0.12], R: [-0.44, -0.24, 0.5], dR: [0, 0.99, 0.12], L: [-0.44, 0.32, 0.46], dL: [-0.8, 0.5, 0.2], fR: [-0.08, 0, 0.1], fL: [0.09, 0, -0.18, 0.2] };
/** Sitzt: Beine untergeschlagen, Hände im Schoß */
const SEAT: Omit<Key, 'u'> = { two: 0, hip: [0, -0.78, -0.06], hipR: [0.02, 0, 0], spine: [0.08, 0, 0.01], chest: [0.06, 0, 0.01], fR: [-0.07, 0.02, -0.42, 1.4], fL: [0.08, 0.02, -0.36, 1.4] };
export const KEEPER_CLIPS: ClipSet = {
  ...floatClips(), sweep: hook, attack1: hook, attack2: hook, attack3: strike, slam: strike, heavy: strike, castUp: rays, cast: rays, throw: discs, castGround: spots, summon: call, roar: call, shout: call, channel: turn, leap: strike,
  stagger: { o: { phased: false, dur: 1.0, fix: true, hold: true, fullBody: true, blend: 0.08, add: (p, t) => { const k = ramp(t, 0.7, 1.1); pant(p, t, 0.6 * k, 2.4); p[C.head + 1]! += 0.16 * Math.sin(t * 2.1) * k; p[C.hip]! += 0.03 * Math.sin(t * 1.5) * k; p[C.L]! += 0.02 * Math.sin(t * 5) * k; } }, k: seen([
    { u: 0.16, two: 0, hip: [0, -0.03, -0.16], hipR: [-0.1, 0.1, 0.05], spine: [-0.1, 0, 0], chest: [-0.24, 0.1, 0.05], head: [-0.36, -0.2, 0.1], R: [-0.6, 0, 0.4], dR: [-0.3, 0.94, 0.1], L: [0.1, 0.4, 0.66], dL: [-0.6, 0.7, 0.4], fR: [-0.07, 0, -0.26, 0.3], fL: [0.08, 0, 0.06] }, { u: 0.45, ...BLIND, hip: [0, -0.26, -0.06] }, { u: 0.7, ...BLIND }, { u: 1, ...BLIND } ]) },
  // Ende: legt den Haken beiseite, löst die Binde im Nacken, lässt sie sinken, sieht zum ersten Mal wieder hinauf und setzt sich
  death: { o: { phased: false, dur: 5.6, fix: true, hold: true, fullBody: true, blend: 0.2, add: (p, t, u) => { const b = Math.sin(t * 1.5) * ramp(u, 0.1, 0.3); p[C.chest]! += 0.02 * b; p[C.head]! -= 0.012 * b; } }, k: seen([
    { u: 0.08, two: 0, hip: [0, -0.06, -0.02], chest: [0.06, 0, 0], head: [0.16, 0, 0], R: [-0.44, -0.36, 0.5], dR: [0, 1, 0.05], L: [0.2, -0.5, 0.46] }, { u: 0.2, hip: [0, -0.04, 0], chest: [0.02, 0, 0], head: [0.2, 0, 0], R: [0.0, 0.42, 0.16], dR: [0.4, 0.8, -0.3], L: [0.0, 0.42, 0.16], dL: [-0.4, 0.8, -0.3] }, { u: 0.32, hip: [0, -0.04, 0], chest: [0, 0, 0], head: [0.24, 0, 0], R: [0.08, 0.42, 0.06], dR: [0.5, 0.8, -0.3], L: [-0.08, 0.42, 0.06], dL: [-0.5, 0.8, -0.3] },
    { u: 0.42, hip: [0, -0.03, 0], chest: [-0.02, 0, 0], head: [0.1, 0, 0], R: [0.1, 0.12, 0.54], dR: [0.2, 0.6, 0.8], L: [-0.14, 0.12, 0.54], dL: [-0.2, 0.6, 0.8] }, { u: 0.54, hip: [0, -0.02, 0], spine: [-0.03, 0, 0], chest: [-0.1, 0, 0], head: [-0.36, 0.12, 0.05], R: [0.08, -0.4, 0.5], dR: [0.2, 0.2, 1], L: [-0.1, -0.36, 0.54], dL: [-0.2, 0.2, 1], fR: [-0.05, 0, -0.08], fL: [0.06, 0, 0.06] },
    { u: 0.66, hip: [0, -0.04, 0], chest: [-0.08, 0, 0], head: [-0.34, -0.06, 0.02], R: [0.06, -0.44, 0.48], L: [-0.08, -0.4, 0.52], fR: [-0.05, 0, -0.08], fL: [0.06, 0, 0.06] }, { u: 0.84, ...SEAT, head: [0.06, 0, 0], R: [-0.16, -0.62, 0.46], dR: [0.3, 0, 0.95], L: [0.16, -0.62, 0.46], dL: [-0.3, 0, 0.95] }, { u: 1, ...SEAT, head: [-0.1, 0.12, 0.05], R: [-0.14, -0.64, 0.46], dR: [0.3, 0, 0.95], L: [0.14, -0.66, 0.46], dL: [-0.3, 0, 0.95] } ]) },
};
const scenes: MoveSet = {
  lk_dawn: blow(DAWN, { main: 'both', swing: 0.24, follow: 0.2, heft: 0.3, gaze: 0, dip: 0, blend: 0.3, lead: 0.5, add: (p, t, u) => { const k = bell(u, 0.5, 0.95, 0.99, 1.02); p[C.chest]! += 0.012 * Math.sin(t * 31) * k; p[C.L + 1]! += 0.01 * Math.sin(t * 27) * k; p[C.R + 1]! += 0.01 * Math.sin(t * 29) * k; } }),
  // Auftritt: stellt mit dem Haken einen Spiegel im Kranz nach, horcht, wendet sich um
  intro: { o: { phased: false, dur: 2.6, fullBody: true, blend: 0.01 }, k: seen([
    { u: 0, two: 1, hip: [0, 0, 0], hipR: [0, 1.0, 0], spine: [-0.04, 0.5, 0], chest: [-0.12, 0.5, 0], head: [-0.3, 0.2, 0], R: [-0.1, 0.4, 0.6], dR: [0, 0.98, 0.2], fR: [-0.06, 0, 0.08], fL: [0.08, 0, -0.08, 0, 0.6] }, { u: 0.26, two: 1, R: [-0.06, 0.46, 0.6], dR: [0.12, 0.97, 0.2], hipR: [0, 1.0, 0], spine: [-0.04, 0.5, 0], chest: [-0.12, 0.5, 0], head: [-0.26, 0.24, 0.05], fR: [-0.06, 0, 0.08], fL: [0.08, 0, -0.08, 0, 0.6] }, { u: 0.42, two: 0.6, R: [-0.2, 0.2, 0.6], dR: [0, 1, 0.05], hipR: [0, 0.9, 0], spine: [0, 0.4, 0], chest: [0, 0.3, 0], head: [0.02, -0.6, 0.2] },
    { u: 0.7, two: 0, ...REST, R: [-0.42, -0.24, 0.48], hipR: [0, 0.05, 0], spine: [0, 0, 0], chest: [0, 0, 0], head: [0.02, 0, 0.12], fR: [-0.05, 0, -0.04], fL: [0.06, 0, 0.05] }, { u: 0.95, two: 0, ...REST, hip: [0, -0.03, 0], head: [-0.02, 0, 0.05] } ]) },
  // Wandlung: hebt den Haken über sich, etwas rastet ein; Tuch und Kranz antworten bei 1,05 s
  phase: { o: { phased: false, dur: 3.2, fullBody: true, blend: 0.24 }, k: seen([
    { u: 0.14, two: 0, ...REST, hip: [0, -0.07, 0], spine: [0.06, 0, 0], chest: [0.1, 0, 0], head: [0.24, 0, 0] }, { u: 0.3, two: 0, R: [-0.44, 0.56, 0.4], dR: [0, 1, 0], L: [0.5, -0.3, 0.4], dL: [0.4, 0.4, 0.7], hip: [0, 0.02, -0.02], spine: [-0.05, 0, 0], chest: [-0.12, 0, 0], head: [-0.16, 0, 0] }, { u: 0.34, R: [-0.4, 0.2, 0.52], dR: [0, 1, 0], L: [0.66, -0.1, 0.4], dL: [0.5, 0.5, 0.6], hip: [0, -0.1, 0], chest: [0.04, 0, 0], head: [0, 0, 0] },
    { u: 0.56, R: [-0.76, 0.2, 0.36], dR: [-0.1, 0.99, 0], L: [0.8, 0.3, 0.3], dL: [0.6, 0.7, 0.3], hip: [0, 0.03, -0.02], hipR: [-0.04, 0, 0], spine: [-0.08, 0, 0], chest: [-0.24, 0, 0], head: [-0.34, 0.1, 0.05] }, { u: 0.8, R: [-0.74, 0.2, 0.36], dR: [-0.1, 0.99, 0], L: [0.8, 0.26, 0.3], chest: [-0.2, 0, 0], head: [-0.3, -0.05, 0] }, { u: 0.98, ...REST, hip: [0, -0.03, 0], chest: [0, 0, 0], head: [-0.02, 0, 0] } ]) },
};
/** Ab der zweiten Phase brennt das Licht in ihr mit: größere Bögen, kürzer entschlossen */
export const KEEPER_MOVES: MoveSet = {
  ...scenes, intro: revise(scenes.intro!), phase: revise(scenes.phase!),
  'lk_hook@2': blow(harder(bolder(HOOK, 1.5), 0.04, 0.05, 0), { main: 'both', swing: 0.18, follow: 0.28, heft: 0.8, blend: 0.22 }), 'lk_slam@2': blow(harder(bolder(STRIKE, 1.4), 0.05, 0.04, 0.6), { main: 'both', swing: 0.16, follow: 0.13, heft: 1, lead: 0.8, blend: 0.22, add: jar(0.06) }), 'lk_discs@2': blow(harder(bolder(DISCS, 1.5), 0.04, 0.06, 0), { swing: 0.17, follow: 0.28, heft: 0.6, blend: 0.22 }), 'lk_rays@2': blow(harder(bolder(RAYS, 1.6), 0.03, 0.03, 0.5), { main: 'L', swing: 0.15, follow: 0.18, heft: 0.4, blend: 0.22 }),
};

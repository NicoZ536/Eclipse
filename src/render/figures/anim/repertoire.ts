/** Angriffe und Zauber je Kampfstil, jeweils in mehreren Fassungen. figure.ts wählt bei jedem Einsatz die, deren Ausholen der jetzigen Hand am nächsten liegt, und nie zweimal dieselbe hintereinander: So fließen Ketten von selbst. */
import type { AnimClip } from '../../../contracts/ids';
import type { V3 } from '../core/rig';
import type { StyleId } from './clips';
import type { Key } from './pose';
import { BLADE as B, deflect, GREAT as G, join, rush, smash, spell, strike, vault, whirl, type Blow, type Carry, type Move, type Spell } from './strikes';

export type Repertoire = Partial<Record<AnimClip, Move[]>>;
const flip = (v: V3): V3 => [-v[0], v[1], v[2]];
/** Schild bleibt schützend vor der Brust und gibt beim Schlag nur so weit frei wie nötig */
const guarded = (b: Blow): Move => strike({ off: [[0.04, -0.26, 0.68], [0.24, -0.36, 0.52], [0.48, -0.42, 0.24]], offDir: [[0.1, 0.05, 1], [0.45, 0, 0.9], [0.75, 0, 0.65]], ...b });
/** Zwei Klingen: Die linke führt `b` gespiegelt aus, um `lag` versetzt */
function both(a: Blow, b: Blow, lag = 0.12): Move { const r = strike(a), l = strike(b); return { ...r, k: join(r.k.map(({ L: _l, dL: _d, ...k }) => k), l.k.filter((k) => k.R).map((k) => ({ u: k.u + (k.u > 0.86 && k.u < 1.9 ? lag : 0), L: flip(k.R!), dL: flip(k.dR!) }))) }; }
/** Dieselbe Bewegung mit der anderen Seite des Leibes; Waffen bleiben in ihrer Hand, nur die Arme tauschen den Weg */
export function mirrored(m: Move): Move { const f = (v?: V3): V3 | undefined => v && [v[0], -v[1], -v[2]], g = (v?: number[]) => v && [-v[0]!, v[1]!, v[2]!, v[3] ?? 0, -(v[4] ?? 0)]; return { ...m, k: m.k.map((k) => { const o: Key = { u: k.u }; for (const [a, b] of [['hipR', f(k.hipR)], ['spine', f(k.spine)], ['chest', f(k.chest)], ['head', f(k.head)], ['hip', k.hip && flip(k.hip)], ['R', k.L && flip(k.L)], ['L', k.R && flip(k.R)], ['dR', k.dL && flip(k.dL)], ['dL', k.dR && flip(k.dR)], ['fR', g(k.fL)], ['fL', g(k.fR)], ['root', k.root && [-k.root[0]!, k.root[1]!, -k.root[2]!, k.root[3]!, k.root[4]!]], ['two', k.two], ['jaw', k.jaw]] as const) if (b !== undefined) (o as unknown as Record<string, unknown>)[a] = b; return o; }) }; }

const low = { sink: 0.12, pitch: 0.12 };
const sweepR: Blow = { ...B.cutR, load: [[-0.72, -0.24, -0.36], [-0.55, 0.1, -0.83]], via: [[-0.84, -0.26, 0.4], [-0.95, 0, 0.15]], hit: [[-0.24, -0.32, 0.9], [-0.24, -0.04, 1]], end: [[0.72, -0.36, 0.36], [0.86, 0, -0.5]], twist: 1.25, ...low }, sweepL: Blow = { ...B.cutL, load: [[0.62, -0.3, 0.32], [0.8, 0.1, -0.55]], end: [[-0.9, -0.32, 0.06], [-0.8, 0, -0.6]], twist: -1.1, ...low };
const blade = (S: (b: Blow) => Move): Repertoire => ({
  attack1: [S(B.cutR), S(B.cutRD), S(B.cutRU)], attack2: [S(B.cutL), S(B.cutLU), S(B.cutLD)],
  attack3: [S({ ...B.chop, hop: 0.1 }), S({ ...B.cutRD, drive: 1.4, twist: 1.1, heft: 0.8 }), S({ ...B.stab, drive: 1.5, heft: 0.7 }), S({ ...B.cutL, whirl: -1, drive: 0.7, sink: 0.05, heft: 0.8 })],
  heavy: [S({ ...B.chop, drive: 1.5, pitch: 0.44, hop: 0.2, heft: 1 }), S({ ...B.cutRD, drive: 1.6, twist: 1.2, pitch: 0.34, heft: 1 }), S({ ...B.cutR, whirl: 1, drive: 0.9, sink: 0.08, twist: 1.1, heft: 1 })],
  thrust: [S(B.stab), S(B.stabHigh), S(B.stabLow)], sweep: [S(sweepR), S(sweepL)],
});
const two: Repertoire = {
  attack1: [strike(G.greatR), strike(G.greatRD), strike(G.greatRU)], attack2: [strike(G.greatL), strike(G.greatLD), strike({ ...G.greatL, sink: 0.08, end: [[-0.4, 0.3, 0.42], [-0.8, 0.6, -0.2]] })],
  attack3: [strike({ ...G.greatChop, hop: 0.14 }), strike({ ...G.greatRD, drive: 1.5, heft: 1 }), strike({ ...G.greatR, whirl: 1, drive: 0.8, heft: 1 })],
  heavy: [strike({ ...G.greatChop, hop: 0.26, drive: 1.6 }), strike({ ...G.greatRD, twist: 1.35, pitch: 0.42, drive: 1.6, heft: 1 }), strike(G.greatScoop)],
  thrust: [strike(G.greatStab), strike({ ...G.greatStab, load: [[-0.34, 0.14, 0.02], [0.14, -0.1, 1]], via: [[-0.24, 0.08, 0.44], [0.06, -0.1, 1]], pitch: 0.2, sink: 0 })],
  sweep: [strike({ ...G.greatR, load: [[-0.46, -0.28, -0.06], [-0.65, 0, -0.75]], hit: [[-0.02, -0.36, 0.82], [-0.24, -0.05, 1]], end: [[0.54, -0.34, 0.46], [0.86, 0.02, -0.5]], twist: 1.6, sink: 0.14 }), strike({ ...G.greatL, load: [[0.44, -0.26, 0.38], [0.96, 0.12, -0.26]], hit: [[0.02, -0.36, 0.82], [0.24, -0.05, 1]], twist: -1.5, sink: 0.14 })],
  slam: [smash({ R: [0.05, -0.6, 0.62], dR: [0.1, -0.5, 0.86], two: 1, wide: true }), smash({ R: [0.05, -0.62, 0.66], dR: [0.05, -0.5, 0.86], two: 1, wide: true, side: -1, twist: 0.7 })],
};
const hammer = (hop: number, side = 0, out?: number, dR: V3 = [0, -0.5, 0.86]) => smash({ R: [0.05, -0.62, 0.66], dR, two: 1, wide: true, high: out !== undefined, hop, side, out, twist: side ? 0.8 : 0.25 });
/** dasselbe einhändig: Das Totem ist zu kurz für zwei Hände */
const mace = (hop: number, side = 0) => smash({ R: [0.05, -0.62, 0.66], dR: [0, -0.5, 0.86], two: 0, hop, side, twist: side ? 0.8 : 0.25 });
/** Stab: beide Enden schlagen, die Hände wandern kaum */
const S0 = { twist: 0.8, drive: 0.7, heft: 0.35 };
const staffHit: Repertoire = {
  attack1: [strike({ ...S0, load: [[-0.52, -0.1, -0.16], [-0.5, 0.8, -0.35]], via: [[-0.5, -0.16, 0.5], [-0.7, 0.6, 0.4]], hit: [[-0.1, -0.24, 0.86], [-0.1, 0.35, 0.95]], end: [[0.42, -0.4, 0.56], [0.75, 0.35, 0.45]] }), strike({ ...S0, load: [[-0.44, 0.4, -0.05], [-0.25, 0.7, -0.66]], hit: [[-0.08, -0.12, 0.88], [-0.05, 0.3, 0.95]], end: [[0.3, -0.52, 0.6], [0.55, 0.15, 0.8]], pitch: 0.2 })],
  attack2: [strike({ ...S0, twist: -0.75, load: [[0.36, -0.16, 0.48], [0.72, 0.7, -0.1]], hit: [[-0.1, -0.24, 0.86], [0.05, 0.35, 0.95]], end: [[-0.6, -0.2, 0.5], [-0.8, 0.36, 0.5]] }), strike({ ...S0, twist: -0.7, load: [[0.3, -0.5, 0.58], [0.6, 0.75, 0.2]], hit: [[-0.12, -0.3, 0.84], [0, 0.25, 1]], end: [[-0.55, 0.2, 0.62], [-0.45, 0.85, -0.28]], pitch: -0.05 })],
  attack3: [strike({ ...B.stab, drive: 1, load: [[-0.42, -0.3, -0.3], [0.1, 0.35, 0.95]], hit: [[0, -0.16, 0.92], [0.02, 0.2, 1]], end: [[0.08, -0.14, 0.94], [0.02, 0.2, 1]] }), strike({ ...S0, whirl: 1, load: [[-0.52, -0.1, -0.16], [-0.5, 0.8, -0.35]], hit: [[-0.1, -0.24, 0.86], [-0.1, 0.35, 0.95]], end: [[0.42, -0.4, 0.56], [0.75, 0.35, 0.45]] })],
};
const totR: Partial<Blow> & Pick<Blow, 'load' | 'hit' | 'end'> = { load: [[-0.62, 0.02, -0.24], [-0.45, 0.75, -0.5]], hit: [[-0.18, -0.2, 0.9], [-0.15, 0.25, 0.95]], end: [[0.55, -0.36, 0.5], [0.85, 0.15, 0.2]], twist: 0.9 }, totL: typeof totR = { load: [[0.5, -0.05, 0.42], [0.75, 0.6, -0.2]], hit: [[-0.12, -0.2, 0.92], [0.12, 0.25, 0.95]], end: [[-0.72, -0.24, 0.32], [-0.8, 0.3, 0.1]], twist: -0.8 };
/** Kopfschwere Stäbe gehen aufrecht vor dem Gesicht vorbei zur Rückhand */ const PAST: Key[] = [{ u: 0.3, R: [0, -0.3, 0.66], dR: [0.1, 0.94, 0.32] }];
const up: [V3, V3, V3] = [[0, 1, 0.05], [0.02, 0.96, 0.25], [0.02, 1, 0.12]], aimed: [V3, V3, V3] = [[-0.2, 0.95, -0.2], [0.04, 0.3, 0.98], [0.04, 0.42, 0.92]];
const casts = (dir: [V3, V3, V3]): Move[] => [
  // Stoß: Stab nach vorn, freie Hand zurück
  spell({ R: [[-0.42, -0.1, -0.14], [-0.02, -0.06, 0.96], [-0.04, -0.12, 0.92]], dR: dir, L: [[0.1, -0.24, 0.74], [0.5, -0.3, -0.12], [0.5, -0.38, 0.02]], twist: 1, pitch: 0.12, drive: 0.9 }),
  // Fächer: von links nach rechts gezogen
  spell({ R: [[0.36, 0.16, 0.5], [-0.3, 0.06, 0.88], [-0.6, 0.04, 0.6]], dR: [[0.5, 0.85, 0.1], [-0.05, 0.45, 0.9], [-0.5, 0.7, 0.5]], L: [[0.3, -0.35, 0.5], [0.3, -0.1, 0.72], [0.56, 0.06, 0.5]], twist: -0.8, pitch: 0.06, lead: 'R', drive: 0.7 }),
  // Wurf aus der freien Hand, der Stab gibt den Halt
  spell({ R: [[-0.3, -0.36, 0.5], [-0.44, -0.3, 0.3], [-0.42, -0.34, 0.34]], dR: up, L: [[0.4, 0.3, -0.3], [-0.06, 0.02, 0.98], [-0.14, -0.14, 0.92]], twist: -1, pitch: 0.14, lead: 'R', drive: 0.9 }),
];
const hands = (r: V3, l: V3): [V3, V3] => [r, l];
const pairs = (a: [V3, V3], b: [V3, V3], c: [V3, V3], o: Partial<Spell> = {}): Move => spell({ R: [a[0], b[0], c[0]], L: [a[1], b[1], c[1]], ...o });
/** Leere oder fokusführende Hände */
const palms: Move[] = [
  pairs(hands([-0.5, -0.12, -0.2], [0.18, -0.2, 0.66]), hands([0.04, -0.02, 0.98], [0.42, -0.34, 0.1]), hands([0.02, -0.08, 0.95], [0.4, -0.4, 0.2]), { twist: 1, pitch: 0.12, drive: 0.9 }),
  pairs(hands([0.4, 0.06, 0.46], [0.2, -0.4, 0.5]), hands([-0.42, 0.06, 0.86], [0.3, -0.2, 0.5]), hands([-0.66, 0.06, 0.58], [0.4, -0.3, 0.4]), { twist: -0.8, pitch: 0.05, lead: 'R', drive: 0.7 }),
  pairs(hands([-0.18, 0.72, -0.05], [0.3, 0.3, 0.5]), hands([0, -0.06, 0.97], [0.2, -0.2, 0.84]), hands([0, -0.2, 0.92], [0.24, -0.26, 0.76]), { twist: 0.4, pitch: 0.24, drive: 1 }),
];
const push: Move = pairs(hands([-0.32, -0.24, 0.1], [0.32, -0.24, 0.1]), hands([-0.1, 0, 0.97], [0.1, 0, 0.97]), hands([-0.16, -0.06, 0.92], [0.16, -0.06, 0.92]), { pitch: 0.2, drive: 1, dR: [[0, 0.8, 0.6], [0, 0.5, 0.86], [0, 0.6, 0.8]] });
/** Beschwören: die Tiefe greifen und mit dem ganzen Rücken nach oben ziehen */
const raise = (dR?: [V3, V3, V3]): Move[] => [
  pairs(hands([-0.26, -0.8, 0.44], [0.26, -0.86, 0.42]), hands([-0.62, 0.34, 0.46], [0.66, 0.4, 0.44]), hands([-0.64, 0.42, 0.36], [0.72, 0.48, 0.34]), { pitch: -0.24, lift: 1, sink: 0.14, drive: 0.3, ...(dR ? { dR } : {}) }),
  pairs(hands([-0.4, -0.7, 0.3], [0.1, -0.86, 0.5]), hands([-0.52, -0.1, 0.4], [0.2, 0.86, 0.34]), hands([-0.5, -0.16, 0.44], [0.3, 0.9, 0.2]), { pitch: -0.2, lift: 1, sink: 0.12, drive: 0.35, twist: -0.6, ...(dR ? { dR } : {}) }),
];
const heaven = (dR?: [V3, V3, V3]): Move[] => [
  pairs(hands([-0.12, -0.6, 0.44], [0.12, -0.68, 0.42]), hands([-0.3, 0.88, 0.2], [0.36, 0.86, 0.18]), hands([-0.36, 0.86, 0.16], [0.44, 0.82, 0.14]), { pitch: -0.26, lift: 1, sink: 0.08, drive: 0.25, ...(dR ? { dR } : {}) }),
  pairs(hands([-0.24, -0.4, 0.5], [0.4, -0.3, -0.2]), hands([-0.24, 0.94, 0.12], [0.5, -0.2, 0.1]), hands([-0.24, 0.92, 0.14], [0.52, -0.26, 0.14]), { pitch: -0.2, lift: 1, sink: 0.06, drive: 0.3, twist: 0.5, ...(dR ? { dR } : {}) }),
];
/** dasselbe mit beiden Händen am Schaft: vor der Brust sammeln, die Waffe aufrecht vor dem Gesicht in die Höhe stemmen */
export const aloft: Move = spell({ two: 1, R: [[-0.1, -0.62, 0.52], [-0.12, 0.36, 0.7], [-0.12, 0.3, 0.72]], dR: [[0.2, 0.86, 0.46], [0.06, 0.99, -0.04], [0.06, 0.99, -0.04]] /* das hintere Ende bleibt vor der Brust */, L: [[0.12, -0.6, 0.5], [0.12, 0.36, 0.68], [0.12, 0.3, 0.68]], pitch: -0.2, lift: 1, sink: 0.08, drive: 0.25 });
const ground = (dR?: [V3, V3, V3], R: V3 = [-0.16, -0.4, 0.66]): Move[] => [
  spell({ R: [[-0.16, 0.34, 0.58], R, [R[0], R[1] + 0.03, R[2]]], ...(dR ? { dR } : {}), L: [[0.3, 0.3, 0.5], [0.46, -0.44, 0.5], [0.5, -0.4, 0.44]], pitch: 0.24, sink: 0.06, drive: 0.6 }),
  spell({ R: [[-0.2, 0.2, 0.6], [R[0] - 0.12, R[1] - 0.04, R[2] - 0.1], [R[0] - 0.12, R[1], R[2] - 0.08]], ...(dR ? { dR } : {}), L: [[0.24, 0.72, 0.2], [0.04, -0.8, 0.56], [0.06, -0.78, 0.56]], pitch: 0.36, sink: 0.16, drive: 0.8 }),
];
const hurl: Move[] = [
  spell({ two: 0, R: [[-0.26, -0.5, 0.5], [-0.5, -0.5, 0], [-0.46, -0.56, 0.12]], L: [[0.5, 0.5, -0.46], [-0.02, 0.16, 0.97], [-0.34, -0.5, 0.66]], twist: -1.25, pitch: 0.16, lead: 'R', drive: 1 }),
  spell({ two: 0, R: [[-0.24, -0.46, 0.5], [-0.5, -0.46, 0.05], [-0.46, -0.5, 0.16]], L: [[0.66, -0.5, -0.4], [0.04, -0.14, 0.97], [-0.2, 0.34, 0.8]], twist: -1.1, pitch: 0.06, lead: 'R', drive: 0.9, sink: 0.06 }),
];
const roar: Move[] = [
  pairs(hands([-0.16, -0.5, 0.52], [0.16, -0.5, 0.52]), hands([-0.8, -0.4, -0.05], [0.8, -0.4, -0.05]), hands([-0.8, -0.44, 0], [0.8, -0.44, 0]), { two: 0, pitch: -0.3, lift: 0.6, sink: 0.06, drive: 0.4, jaw: 1 }),
  pairs(hands([-0.3, -0.62, 0.3], [0.1, -0.4, 0.56]), hands([-0.52, 0.62, 0.32], [0.62, -0.5, 0.02]), hands([-0.5, 0.6, 0.34], [0.62, -0.52, 0.06]), { two: 0, pitch: -0.22, lift: 0.7, drive: 0.5, twist: 0.4, jaw: 1, dR: [[0, 0.6, 0.8], [0, 1, 0.15], [0, 1, 0.2]] }),
];
/** Halten: die Hände bleiben vorn, der Körper stemmt sich dagegen */
const beam: Move[] = ([[[0.02, -0.14, 0.9], [-0.06, -0.06, 0.92]], [[-0.2, 0.02, 0.88], [0.22, -0.1, 0.86]]] as [V3, V3][]).map(([R, L], i) => ({ o: { gaze: 0.6, blend: 0.18, add: (p, t) => { const s = Math.sin(t * 17) + Math.sin(t * 26.3 + 1); p[9]! += s * 0.012; p[10]! += Math.sin(t * 21.7 + 2) * 0.012; p[16]! += Math.sin(t * 5.1) * 0.03; p[22]! += Math.sin(t * 5.1 + 1.6) * 0.03; p[2]! += Math.sin(t * 3.3) * 0.012; } }, k: [
  { u: 0.4, hip: [0, -0.08, -0.05], spine: [-0.04, 0.1, 0], chest: [-0.1, 0.12, 0], R: [-0.34, -0.3, 0.2], dR: [0, 0.95, 0.3], L: [0.34, -0.3, 0.24] }, { u: 0.86, hip: [0, -0.12, -0.03], spine: [0, 0.1, 0], chest: [-0.06, 0.14, 0], R: [-0.36, -0.2, 0.22], dR: [0, 0.95, 0.3], L: [0.36, -0.2, 0.24], fR: [-0.06, 0, -0.2], fL: [0.06, 0, 0.2] },
  { u: 1.05, hip: [0, -0.15, 0.06], hipR: [0.08, i ? -0.2 : 0.05, 0], spine: [0.16, 0, 0], chest: [0.08, 0, 0], head: [-0.18, 0, 0], R, dR: [0, 0.6, 0.8], L, dL: [0, 0, 1], fR: [-0.07, 0, -0.28, 0.2], fL: [0.06, 0, 0.26] }, { u: 1.95, hip: [0, -0.16, 0.05], hipR: [0.08, i ? -0.2 : 0.05, 0], spine: [0.17, 0, 0], chest: [0.08, 0, 0], head: [-0.18, 0, 0], R, dR: [0, 0.6, 0.8], L, dL: [0, 0, 1], fR: [-0.07, 0, -0.28, 0.2], fL: [0.06, 0, 0.26] }, { u: 2.4, hip: [0, -0.1, -0.02], spine: [0.1, 0, 0], chest: [0.06, 0, 0] } ] }));
/** Bogen: ausziehen, halten, lösen; die Zughand fliegt zurück */
const shot = (o: { y?: number; knee?: number; lean?: number }): Move => { const y = o.y ?? 0, kn = o.knee ?? 0, ln = o.lean ?? 0, feet = { fR: [-0.05, kn ? 0.02 : 0, -0.26 - kn * 0.2, kn * 1.3, -0.5], fL: [0.05, 0, 0.24] }, hip: V3 = [0, -0.09 - kn * 0.42, -0.02]; const at = (u: number, R: V3, L: V3, dL: V3, c: number, more: Partial<Key> = {}): Key => ({ u, R, dR: [0, 1, 0.1], L, dL, hip, hipR: [0, -0.8, ln], spine: [0, -0.25, ln * 0.5], chest: [-0.02 - y * 0.3, c, 0], head: [-y * 0.4, 1.2, 0], ...feet, ...more });
  return { o: { strike: true, heft: 0.3, blend: 0.2 }, k: [at(0.28, [0.3, -0.05, 0.75], [0.5, 0.02 + y * 0.4, 0.82], [-0.1, 1, 0], -0.32, { hip: [0, -0.06 - kn * 0.3, 0] }), at(0.66, [-0.34, 0.04 + y * 0.1, 0.26], [0.86, 0.02 + y, 0.48], [-0.05, 1, 0], -0.4), at(1.04, [-0.42, 0.05 + y * 0.1, 0.18], [0.86, 0.02 + y, 0.48], [-0.05, 1, 0], -0.44), at(1.14, [-0.74, 0.1, -0.08], [0.88, 0.03 + y, 0.46], [-0.24, 0.94, 0.22], -0.38), at(1.4, [-0.8, -0.02, -0.12], [0.86, y * 0.9, 0.48], [-0.2, 0.9, 0.4], -0.36), at(1.95, [-0.6, -0.2, 0], [0.72, -0.16 + y * 0.5, 0.52], [-0.1, 0.9, 0.4], -0.3, { head: [0, 0.95, 0] }), { u: 2.4, hip: [0, -0.07 - kn * 0.2, 0], fR: [-0.04, kn * 0.06, -0.2, kn * 0.4, -0.2] }] }; };
const shots = [shot({}), shot({ y: 0.2, lean: -0.08 }), shot({ knee: 1 })];

const claws: Blow = { ...B.cutRD, load: [[-0.74, 0.44, -0.3], [-0.3, 0.6, -0.7]], via: [[-0.8, 0.3, 0.4], [-0.5, 0.4, 0.7]], end: [[0.52, -0.56, 0.44], [0.5, -0.6, 0.6]], twist: 1, pitch: 0.26, off: [[0.4, -0.3, 0.5], [0.5, -0.5, 0.1], [0.56, -0.5, -0.2]] }, rake: Blow = { ...claws, load: [[-0.64, -0.72, -0.2], [-0.2, -0.6, 0.6]], via: [[-0.62, -0.6, 0.42], [-0.2, 0, 1]], hit: [[-0.16, -0.16, 0.95], [0, 0.3, 1]], end: [[0.4, 0.6, 0.52], [0.3, 0.8, 0.4]], pitch: -0.12, sink: 0.08 };
const maulR = strike(claws), rakeR = strike(rake), overhead: Blow = { ...B.chop, load: [[-0.44, 0.76, -0.24], [-0.1, 0.6, -0.8]], via: [[-0.42, 0.7, 0.4], [0, 0.8, 0.6]], hit: [[-0.14, 0.02, 0.96], [0, -0.1, 1]], end: [[-0.06, -0.66, 0.56], [0, -0.6, 0.8]], twist: 0.05, pitch: 0.4, lead: 'L' };
// Wirbel, Sprung, Ansturm und Abwehr: gleiche Körperarbeit, je Stil eine eigene Waffenhaltung
const arm = (R: V3, dR: V3, L: V3, dL?: V3): Carry => ({ R, dR, L, ...(dL ? { dL } : {}) }), grip = (R: V3, dR: V3): Carry => ({ R, dR, L: [0, 0, 1], two: 1 });
const high = arm([-0.1, 0.88, -0.05], [0, 0.45, -0.9], [0.3, 0.6, 0.4]), down = arm([0.05, -0.6, 0.7], [0, -0.5, 0.86], [0.5, -0.4, -0.2]), trail = arm([-0.42, -0.5, -0.55], [-0.2, 0.1, -1], [0.3, -0.3, 0.55]);
const moves = (spun: [Carry, Carry], air: Carry, landed: Carry, run: [Carry, Carry], beat: [Carry, Carry, Carry, Carry]): Repertoire => ({
  spin: [whirl(spun[0], 1), whirl(spun[1], -1, 0.12)], leap: [vault(air, landed), vault(air, landed, { lead: -1, twist: 0.7, kneel: 1 })], dash: [rush(run[0], 1), rush(run[1], -1, { low: 0.06, twist: 0.45 })], parry: [deflect(beat[0], beat[1], -0.9), deflect(beat[2], beat[3], 0.4, 1)],
});
const oneHand = moves([arm([-0.92, -0.12, 0.2], [-0.96, 0, -0.25], [0.6, -0.2, -0.4]), arm([-0.9, -0.3, 0.3], [-0.95, -0.12, 0.2], [0.7, 0, 0.3])], high, down, [trail, arm([-0.6, -0.1, -0.5], [-0.3, 0.3, -0.9], [0.1, -0.2, 0.75])],
  [arm([0.1, -0.2, 0.62], [0.6, 0.75, 0.2], [0.3, -0.4, 0.4]), arm([-0.6, 0.08, 0.7], [-0.4, 0.88, 0.3], [0.5, -0.3, -0.1]), arm([-0.2, -0.5, 0.5], [0.8, 0.2, 0.5], [0.3, -0.4, 0.4]), arm([-0.2, 0.55, 0.7], [0.85, 0.35, 0.35], [0.5, -0.2, 0.2])]);
const shielded: Repertoire = { ...oneHand,
  dash: [rush(arm([-0.5, -0.5, -0.4], [-0.1, 0.2, -1], [-0.2, 0.16, 0.82], [0, 0.3, 0.95]), 1), rush(arm([-0.44, -0.3, -0.5], [-0.1, 0.4, -0.9], [-0.06, 0.24, 0.8], [0.1, 0.3, 0.95]), -1, { low: 0.08, twist: -0.3 })],
  parry: [deflect(arm([-0.5, -0.4, 0], [0, 0.5, 0.85], [-0.24, -0.2, 0.6], [-0.2, 0, 1]), arm([-0.55, -0.4, -0.3], [-0.2, 0.5, 0.8], [0.44, 0, 0.84], [0.6, 0.15, 0.8]), 0.9), deflect(arm([-0.5, -0.5, 0.1], [0, 0.4, 0.9], [0.05, -0.5, 0.56], [0, -0.1, 1]), arm([-0.6, -0.35, -0.2], [-0.2, 0.5, 0.8], [0.05, 0.42, 0.78], [0, 0.55, 0.85]), 0.3, 1)] };
const greatMoves = moves([grip([-0.24, -0.28, 0.72], [-0.9, 0, 0.4]), grip([-0.1, -0.4, 0.76], [-0.85, -0.1, 0.5])], grip([0, 0.7, 0.24], [0, 0.75, -0.66]), grip([0.05, -0.62, 0.66], [0, -0.5, 0.86]), [grip([-0.24, -0.5, 0.3], [-0.45, 0.1, -0.85]), grip([-0.22, -0.1, 0.34], [-0.2, 0.75, -0.6])],
  [grip([0.1, -0.2, 0.6], [0.75, 0.6, 0.2]), grip([-0.4, 0, 0.66], [-0.5, 0.8, 0.3]), grip([-0.1, -0.5, 0.5], [0.85, 0.1, 0.4]), grip([-0.1, 0.42, 0.66], [0.92, 0.25, 0.3])]);
const twin = moves([arm([-0.92, -0.18, 0.2], [-0.95, 0, -0.2], [0.92, -0.18, 0.2], [0.95, 0, 0.3]), arm([-0.86, -0.34, 0.3], [-0.95, -0.1, 0.2], [0.86, 0.2, 0.1], [0.9, 0.3, -0.2])], arm([-0.4, 0.8, -0.1], [-0.1, 0.5, -0.85], [0.4, 0.8, -0.1], [0.1, 0.5, -0.85]), arm([-0.16, -0.56, 0.7], [0, -0.55, 0.84], [0.16, -0.56, 0.7], [0, -0.55, 0.84]), [arm([-0.44, -0.46, -0.6], [-0.2, 0.1, -1], [0.44, -0.46, -0.6], [0.2, 0.1, -1]), arm([-0.5, -0.4, -0.55], [-0.2, 0.1, -1], [-0.05, -0.16, 0.7], [-0.7, 0.3, 0.6])],
  [arm([0.05, -0.2, 0.6], [0.7, 0.65, 0.2], [0, -0.3, 0.62], [-0.7, 0.6, 0.2]), arm([-0.62, 0.05, 0.66], [-0.5, 0.8, 0.3], [0.62, 0, 0.66], [0.5, 0.8, 0.3]), arm([-0.1, -0.5, 0.5], [0.6, 0.4, 0.6], [0.1, -0.5, 0.5], [-0.6, 0.4, 0.6]), arm([-0.12, 0.5, 0.72], [0.7, 0.6, 0.35], [0.12, 0.5, 0.72], [-0.7, 0.6, 0.35])]);
/** Stab: im Wirbel quer, im Sprung senkrecht, sonst dicht am Leib */
const rod = moves([arm([-0.7, -0.1, 0.5], [-0.9, 0.35, 0.2], [0.7, 0, 0.3]), arm([-0.6, -0.3, 0.6], [-0.95, 0.1, 0.3], [0.8, 0.1, 0])], arm([-0.2, 0.7, 0.4], [0, 1, 0.1], [0.5, 0.5, 0.2]), arm([-0.16, -0.36, 0.7], [0, 0.96, 0.28], [0.46, -0.6, 0.4]), [arm([-0.5, -0.4, 0.1], [-0.1, 0.8, -0.6], [0.3, -0.3, 0.6]), arm([-0.4, -0.2, 0.4], [-0.6, 0.75, 0.1], [0.5, -0.4, -0.3])],
  [arm([0.1, -0.2, 0.62], [0.4, 0.9, 0.1], [0.3, -0.4, 0.4]), arm([-0.55, 0, 0.7], [-0.4, 0.9, -0.2], [0.4, -0.2, 0.5]), arm([-0.2, -0.4, 0.55], [0.7, 0.7, 0.1], [0.3, -0.4, 0.4]), arm([-0.2, 0.4, 0.7], [0.9, 0.42, 0.1], [0.4, 0.3, 0.6])]);
const paws = moves([arm([-0.92, -0.1, 0.1], [-0.6, 0, 0.8], [0.92, -0.1, 0.1]), arm([-0.8, -0.4, 0.3], [-0.6, 0, 0.8], [0.8, 0.2, 0.2])], arm([-0.6, 0.7, 0.2], [0, 0.7, 0.7], [0.6, 0.7, 0.2]), arm([-0.2, -0.3, 0.9], [0, -0.5, 0.86], [0.2, -0.3, 0.9]), [arm([-0.5, -0.4, -0.5], [0, 0, 1], [0.5, -0.4, -0.5]), arm([-0.4, -0.2, 0.6], [0, 0.3, 1], [0.5, -0.4, -0.4])],
  [arm([-0.05, -0.2, 0.6], [0, 0.7, 0.7], [0.05, -0.2, 0.6]), arm([-0.7, 0.05, 0.6], [-0.5, 0.6, 0.6], [0.7, 0.05, 0.6]), arm([-0.1, -0.5, 0.5], [0, 0.5, 0.8], [0.1, -0.5, 0.5]), arm([-0.2, 0.55, 0.65], [0, 0.9, 0.4], [0.2, 0.55, 0.65])]);
export const REPERTOIRE: Record<StyleId | 'common', Repertoire> = {
  common: { ...blade(strike), ...oneHand, cast: palms, castUp: heaven(up), castGround: ground(up), summon: raise(), throw: hurl, shout: roar, roar, channel: beam, slam: [smash({ R: [0.05, -0.62, 0.66], dR: [0, -0.5, 0.86] }), smash({ R: [0.02, -0.6, 0.68], dR: [0, -0.5, 0.86], side: -1, twist: 0.8, hop: 0.06 })], bow: shots },
  sword: { ...blade(strike), ...oneHand }, shield: { ...blade(guarded), ...shielded },
  great: { ...two, ...greatMoves }, maul: { ...two, ...greatMoves, attack3: [hammer(0.12), hammer(0.08, -1)], heavy: [hammer(0.24, 0, -0.42), hammer(0.16, -1, -0.42)], slam: [hammer(0.12, 0, -0.42, [0.03, -0.5, 0.86]), hammer(0.12, -1, -0.42)], castGround: [hammer(0.12, 0, undefined, [0.2, -0.5, 0.84]), hammer(0.06, 1)] },
  dual: { ...twin, sweep: twin.spin!,
    attack1: [both(B.cutR, { ...B.cutL, load: [[0.3, -0.3, 0.6], [0.6, 0.4, -0.5]], end: [[-0.6, -0.4, 0.2], [-0.8, 0, -0.4]] }, 0.14), both({ ...B.cutRD, sink: 0.05 }, B.cutRU, 0.16), both({ ...B.stab, drive: 1 }, { ...B.stab, load: [[-0.3, -0.2, 0.5], [0, 0, 1]], end: [[-0.5, -0.3, -0.2], [0, 0.2, 1]] }, 0.05)],
    attack2: [both(B.cutL, B.cutR, 0.12), both(B.cutLU, B.cutRU, 0.14), both({ ...B.cutLD, sink: 0.05 }, B.cutRD, 0.12)],
    attack3: [both({ ...B.cutRD, drive: 1.3, hop: 0.1 }, B.cutRD, 0.06), both({ ...B.cutRU, twist: 0.4, hop: 0.18 }, B.cutRU, 0.03), both({ ...B.cutR, whirl: 1, drive: 0.8, sink: 0.08 }, B.cutL, 0.1), both({ ...B.stab, twist: 0.3, drive: 1.6 }, B.stab, 0.04)],
    heavy: [both({ ...B.chop, drive: 1.6, hop: 0.24, twist: 0.15, heft: 1 }, B.chop, 0.03), both({ ...B.cutR, whirl: 1, drive: 1, sink: 0.12, heft: 1 }, B.cutL, 0.08)],
    thrust: [both(B.stab, B.stab, 0.12), both(B.stabLow, B.stabHigh, 0.1), both({ ...B.stabHigh, hop: 0.12 }, B.stabHigh, 0.04)],
    slam: [smash({ R: [-0.12, -0.6, 0.66], dR: [0, -0.5, 0.86], L: [0.12, -0.6, 0.66], hop: 0.24 }), smash({ R: [-0.1, -0.6, 0.66], dR: [0.1, -0.5, 0.86], L: [0.14, -0.58, 0.66], hop: 0.12, side: -1, twist: 0.8 })],
  },
  staff: { ...staffHit, ...rod, shout: [spell({ R: [[-0.3, -0.42, 0.55], [-0.35, 0.34, 0.6], [-0.35, 0.28, 0.6]], dR: up, L: [[0.1, -0.5, 0.5], [0.76, 0.22, 0.2], [0.76, 0.16, 0.22]], pitch: -0.2, lift: 0.7, drive: 0.4, jaw: 1 }), spell({ R: [[-0.24, 0.2, 0.6], [-0.3, -0.3, 0.62], [-0.3, -0.3, 0.6]], dR: up, L: [[0.4, 0.1, 0.3], [0.36, 0.8, 0.3], [0.4, 0.76, 0.26]], pitch: 0.1, drive: 0.6, sink: 0.06, jaw: 1 })], cast: casts(aimed), castUp: heaven(up), castGround: ground(up), summon: raise(up), heavy: [strike({ ...B.chop, load: [[-0.1, 0.7, 0.1], [0, 0.9, -0.4]], hit: [[-0.05, -0.1, 0.86], [0, 0.6, 0.8]], end: [[-0.05, -0.44, 0.72], [0, 0.95, 0.3]], drive: 1.2 }), ...ground(up).slice(1)] },
  focus: { ...paws, attack1: [palms[0]!, palms[2]!], attack2: [palms[1]!, push], attack3: [push, pairs(hands([-0.18, 0.74, -0.1], [0.3, 0.6, 0]), hands([0, -0.08, 0.97], [0.14, -0.1, 0.94]), hands([0, -0.2, 0.92], [0.16, -0.2, 0.88]), { pitch: 0.3, drive: 1.2, lift: 0 }), { ...palms[0]!, k: join(palms[0]!.k, [{ u: 0.7, root: [-0.2, 0, 0, 0, 0] }, { u: 1.02, root: [5, 0, 0, 0.04, 0] }, { u: 1.35, root: [Math.PI * 2, 0, 0, 0, 0] }, { u: 3, root: [Math.PI * 2, 0, 0, 0, 0] }]) }], castGround: ground(undefined, [-0.12, -0.72, 0.62]) },
  claw: { ...paws,
    attack1: [maulR, rakeR], attack2: [mirrored(maulR), mirrored(rakeR)], attack3: [both(overhead, overhead, 0.03), both({ ...rake, twist: 0.1, hop: 0.12, lead: 'L' }, rake, 0.04)], heavy: [both({ ...overhead, pitch: 0.5, drive: 1.5, hop: 0.16, heft: 1 }, overhead, 0.03), smash({ R: [-0.12, 0.05, 0.96], dR: [0, -0.4, 0.9], L: [0.12, 0.05, 0.96], hop: 0.1 })],
    slam: [smash({ R: [0.05, 0.1, 0.96], dR: [0, -0.4, 0.9], L: [-0.05, 0.1, 0.96], hop: 0.1 }), smash({ R: [0.05, 0.1, 0.96], dR: [0, -0.4, 0.9], L: [-0.05, 0.1, 0.96], hop: 0.04, side: -1, twist: 0.8 })], sweep: [strike({ ...claws, ...low, load: [[-0.8, -0.1, -0.4], [-0.4, 0, -0.9]], end: [[0.7, -0.3, 0.4], [0.8, 0, 0.2]], twist: 1.3 }), mirrored(strike({ ...claws, ...low, load: [[-0.8, -0.1, -0.4], [-0.4, 0, -0.9]], end: [[0.7, -0.3, 0.4], [0.8, 0, 0.2]], twist: 1.3 }))],
    thrust: [strike({ ...B.stab, off: [[0.36, -0.3, 0.36], [0.4, -0.3, 0.5], [0.5, -0.4, 0.2]] }), both({ ...B.stab, twist: 0.2 }, B.stab, 0.02)],
  },
  bow: { attack1: shots, attack2: shots, attack3: shots, heavy: [shots[2]!, shots[0]!], cast: shots, castUp: [shot({ y: 0.45, lean: -0.16 }), shots[1]!] },
  totem: { ...rod, attack1: [strike({ ...S0, ...totR }), strike({ ...B.cutRD, drive: 0.8, end: [[0.52, -0.6, 0.56], [0.84, -0.4, 0.4]] })], attack2: [strike({ ...S0, ...totL, more: PAST }), strike({ ...B.cutLD, drive: 0.7, load: [[0.44, 0.42, 0.5], [0.72, 0.68, -0.1]], more: PAST })], attack3: [strike({ ...B.chop, two: 0 }), strike({ ...B.cutRD, drive: 1.2 })], heavy: [mace(0.12), mace(0.08, -1)], castGround: [smash({ R: [0, -0.5, 0.76], dR: [0, 0.8, 0.6], hop: 0.06 }), ...ground(up)], cast: [palms[0]!, palms[1]!, push] },
  float: {
    attack1: [both({ ...claws, drive: 0, lead: 'none' }, { ...claws, twist: 0.2 }, 0.16), both({ ...rake, drive: 0, lead: 'none' }, rake, 0.1)], attack2: [mirrored(strike({ ...claws, drive: 0, lead: 'none' })), mirrored(strike({ ...rake, drive: 0, lead: 'none' }))], heavy: [both({ ...overhead, lead: 'none', heft: 1 }, overhead, 0.03)],
    cast: [push, palms[0]!, palms[1]!].map((m) => ({ ...m, k: m.k.map(({ fR: _r, fL: _l, ...k }) => k) })), summon: raise().map((m) => ({ ...m, k: m.k.map(({ fR: _r, fL: _l, ...k }) => k) })),
  },
};

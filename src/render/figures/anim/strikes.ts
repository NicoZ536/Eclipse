/**
 * Schläge, Stiche und Würfe als Kraftkette: Die Hüfte geht voraus, Bauch, Brust und Arm folgen nacheinander, die Waffe kommt zuletzt und am schnellsten. Danach überschwingt der Körper, und das Gewicht der Waffe sinkt zurück in die Haltung.
 * Zeiten in Clipzeit nach `strikeU` (timing.ts): 0,86 größte Spannung, 1,06 Berührung, 1,36 Ende des Durchschwungs, danach Erholung.
 * Hände in Armlängen im Brustsystem, rechts = −X; Füße und Hüfte in Beinlängen.
 */
import type { V3 } from '../core/rig';
import type { ClipOpt, Key } from './pose';

export interface Move { k: Key[]; o?: ClipOpt }
type At = [V3, V3];
export interface Blow {
  /** Ausholen, Berührung, Ende: Lage der Waffenhand und Richtung der Waffe */ load: At; hit: At; end: At; /** Zwischenlage kurz vor der Berührung, legt den Bogen fest */ via?: At;
  /** freie Hand zu denselben Zeiten; ohne Angabe hält sie die Balance */ off?: [V3, V3, V3]; offDir?: [V3, V3, V3];
  /** Rumpfdrehung, + = nach links */ twist?: number; /** Beugung nach vorn */ pitch?: number; /** Seitneigung zum Schlag */ roll?: number; /** Schritt nach vorn */ drive?: number; /** Tiefe */ sink?: number;
  /** Fuß, der vortritt; ohne Angabe nach dem Drehsinn */ lead?: 'L' | 'R' | 'none'; /** ganze Drehungen um die eigene Achse, + = nach links */ whirl?: number; /** Satz vom Boden in Beinlängen */ hop?: number; /** Wucht: Ausschwingen danach 0..1 */ heft?: number;
  two?: number; more?: Key[]; o?: ClipOpt;
}
const mul = (v: V3, k: number): V3 => [v[0] * k, v[1] * k, v[2] * k], mix = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** Führt Schlüssel gleicher Zeit zusammen, spätere Angaben gehen vor. */
export const join = (...l: Key[][]): Key[] => { const m = new Map<number, Key>(); for (const k of l.flat()) m.set(k.u, { ...(m.get(k.u) ?? { u: k.u }), ...k }); return [...m.values()].sort((a, b) => a.u - b.u); };
const TAU = Math.PI * 2;

/** Beine eines Schlags: Gewicht auf das hintere Bein, ein Fuß löst sich, tritt mit dem Schlag auf und trägt den Körper nach vorn. */
export function footwork(lead: 'L' | 'R' | 'none', drive: number, sink: number, hop = 0): Key[] {
  const L = lead === 'L', f = (sg: number, x: number, y: number, z: number, p = 0, w = 0) => [sg * x, y, z, p, w], front = L ? 'fL' : 'fR', rear = L ? 'fR' : 'fL', a = L ? 1 : -1, d = drive;
  const hip: Key[] = [{ u: 0.5, hip: [-0.02 * a, -0.06 - sink * 0.6, -0.07 * Math.max(0.4, d)] }, { u: 0.86, hip: [-0.035 * a, -0.09 - sink, -0.12 * Math.max(0.4, d)] }, { u: 0.98, hip: [0, -0.1 - sink, 0.02 * d] }, { u: 1.06, hip: [0.02 * a, -0.12 - sink - 0.03 * d, 0.13 * d] }, { u: 1.3, hip: [0.03 * a, -0.15 - sink - 0.05 * d, 0.2 * d] }, { u: 1.9, hip: [0.02 * a, -0.12 - sink * 0.8 - 0.03 * d, 0.16 * d] }, { u: 2.35, hip: [0, -0.09 - sink * 0.4, 0.08 * d] }];
  if (lead === 'none') return hip;
  return join(hip, [
    { u: 0.45, [front]: f(a, 0.02, 0, 0.1), [rear]: f(-a, 0.03, 0, -0.16) }, { u: 0.8, [front]: f(a, 0.03, 0.09 + hop * 0.6, 0.06, -0.25), [rear]: f(-a, 0.04, 0, -0.2, 0.1) },
    { u: 1.03, [front]: f(a, 0.05, 0, 0.14 + 0.24 * d), [rear]: f(-a, 0.05, 0, -0.24, 0.35, -a * 0.12) }, { u: 1.36, [rear]: f(-a, 0.05, 0, -0.26 - 0.06 * d, 0.65, -a * 0.25) }, { u: 2.05, [front]: f(a, 0.05, 0, 0.14 + 0.24 * d), [rear]: f(-a, 0.05, 0, -0.26 - 0.05 * d, 0.45, -a * 0.2) },
    { u: 2.5, [front]: f(a, 0.03, 0.05, 0.14 + 0.1 * d, 0.2), [rear]: f(-a, 0.04, 0, -0.2, 0.1) },
  ]);
}
export function strike(b: Blow): Move {
  const t = b.twist ?? 0.8, p = b.pitch ?? 0.1, r = b.roll ?? 0, d = b.drive ?? 1, sink = b.sink ?? 0, w = b.whirl ?? 0, hop = b.hop ?? (w ? 0.12 : 0), lead = b.lead ?? (t >= 0 ? 'L' : 'R');
  const via = b.via ?? [mul(mix(b.load[0], b.hit[0], 0.55), 1.12), mix(b.load[1], b.hit[1], 0.45)];
  const body = (u: number, hip: number, spine: number, chest: number, bend: number, tilt: number): Key => ({ u, hipR: [0.02 + bend * 0.35 * p, hip * t, -tilt * r * 0.2], spine: [0.05 + bend * 0.75 * p, spine * t, -tilt * r * 0.5], chest: [0.03 + bend * 1.1 * p, chest * t, -tilt * r * 0.7], head: [-bend * 0.95 * p, 0, tilt * r * 0.6] });
  const k: Key[] = join([
    body(0.5, -0.3, -0.16, -0.2, -0.45, -0.6), body(0.86, -0.42, -0.26, -0.44, -0.9, -1), body(0.97, 0.12, -0.12, -0.3, -0.2, -0.4), body(1.06, 0.34, 0.12, 0.1, 0.7, 0.4), body(1.36, 0.42, 0.3, 0.5, 1.25, 1), body(1.62, 0.32, 0.24, 0.38, 0.95, 0.7), body(2, 0.26, 0.2, 0.3, 0.7, 0.5), body(2.4, 0.04, 0.08, 0.12, 0.3, 0.2),
    { u: 0.62, R: b.load[0], dR: b.load[1] }, { u: 0.86, R: mul(b.load[0], 1.05), dR: b.load[1] }, { u: 0.97, R: via[0], dR: via[1] }, { u: 1.06, R: b.hit[0], dR: b.hit[1] }, { u: 1.36, R: mul(b.end[0], 1.03), dR: b.end[1] }, { u: 1.7, R: mul(b.end[0], 0.97), dR: b.end[1] },
    // Die Waffe ist schwer: Sie sinkt erst, dann holt der Arm sie zurück
    { u: 2.15, R: [b.end[0][0] * 0.8, b.end[0][1] * 0.7 - 0.24, b.end[0][2] * 0.8 + 0.08], dR: [b.end[1][0] * 0.8, b.end[1][1] * 0.6 - 0.25, b.end[1][2] * 0.6 + 0.4] },
  ], footwork(lead, d, sink, hop));
  const off = b.off ?? [[0.1, -0.28, 0.68], [0.42, -0.42, 0.24], [0.62, -0.42, -0.28]] as [V3, V3, V3];
  if (!(b.two ?? 0)) k.push(...[0.5, 0.86, 1.06, 1.36, 1.9].map((u, i): Key => ({ u, L: off[[0, 0, 1, 2, 2][i]!]!, ...(b.offDir ? { dL: b.offDir[[0, 0, 1, 2, 2][i]!]! } : {}) }))); else k.push({ u: 0.5, two: b.two! }, { u: 2.4, two: b.two! });
  if (w || hop) k.push({ u: 0.5, root: [-0.22 * Math.sign(w), 0, 0, 0, 0] }, { u: 0.7, root: [w * TAU * 0.02, 0, 0, 0, 0] }, { u: 0.86, root: [w * TAU * 0.24, 0, 0, hop * 0.7, 0] }, { u: 0.96, root: [w * TAU * 0.58, 0, 0, hop, 0], ...(w ? { fR: [-0.05, 0.05, -0.14, 0.6], fL: [0.05, 0.05, 0.1, 0.4] } : {}) }, { u: 1.06, root: [w * TAU * 0.84, 0, 0, hop * 0.3, 0] }, { u: 1.3, root: [w * TAU, 0, 0, 0, 0] }, { u: 3, root: [w * TAU, 0, 0, 0, 0] });
  return { k: join(k, b.more ?? []), o: { strike: true, gaze: 0.85, heft: b.heft ?? 0.5, blend: 0.16, ...b.o } };
}

// ---------------------------------------------------------------- einhändige Klinge
/** von rechts, waagerecht */ const cutR: Blow = { load: [[-0.66, 0.06, -0.3], [-0.45, 0.6, -0.66]], via: [[-0.8, -0.02, 0.42], [-0.95, 0.2, 0.05]], hit: [[-0.24, -0.16, 0.93], [-0.24, 0, 0.97]], end: [[0.66, -0.3, 0.45], [0.95, -0.12, -0.2]], twist: 0.95 };
/** schräg von rechts oben */ const cutRD: Blow = { load: [[-0.5, 0.66, -0.3], [-0.2, 0.55, -0.8]], via: [[-0.66, 0.5, 0.42], [-0.7, 0.65, 0.2]], hit: [[-0.18, -0.06, 0.95], [-0.15, -0.05, 1]], end: [[0.55, -0.68, 0.38], [0.72, -0.6, 0.1]], twist: 0.85, pitch: 0.2, roll: 0.14 };
/** aufsteigend von rechts unten */ const cutRU: Blow = { load: [[-0.62, -0.74, -0.2], [-0.35, -0.35, -0.87]], via: [[-0.62, -0.68, 0.42], [-0.6, -0.5, 0.6]], hit: [[-0.18, -0.24, 0.93], [-0.16, 0.1, 1]], end: [[0.52, 0.56, 0.46], [0.6, 0.76, -0.2]], twist: 0.8, pitch: -0.1, roll: -0.12, sink: 0.05 };
/** Rückhand waagerecht */ const cutL: Blow = { load: [[0.6, -0.06, 0.4], [0.75, 0.5, -0.42]], via: [[0.42, -0.12, 0.82], [0.92, 0.15, 0.35]], hit: [[-0.12, -0.15, 0.96], [0.2, 0, 1]], end: [[-0.88, -0.14, 0.14], [-0.85, 0, -0.5]], twist: -0.85 };
/** Rückhand von links oben */ const cutLD: Blow = { load: [[0.44, 0.52, 0.4], [0.5, 0.62, -0.6]], via: [[0.42, 0.34, 0.78], [0.75, 0.6, 0.3]], hit: [[-0.12, -0.1, 0.96], [0.12, -0.05, 1]], end: [[-0.82, -0.6, 0.12], [-0.75, -0.55, -0.2]], twist: -0.75, pitch: 0.18, roll: -0.12 };
/** Rückhand aufsteigend */ const cutLU: Blow = { load: [[0.5, -0.62, 0.3], [0.7, -0.35, -0.5]], via: [[0.4, -0.5, 0.72], [0.85, -0.25, 0.4]], hit: [[-0.14, -0.2, 0.95], [0.1, 0.1, 1]], end: [[-0.7, 0.62, 0.12], [-0.45, 0.85, -0.3]], twist: -0.75, pitch: -0.1, roll: 0.12, sink: 0.05 };
/** Überkopf */ const chop: Blow = { load: [[-0.14, 0.84, -0.2], [0.05, 0.3, -0.95]], via: [[-0.14, 0.86, 0.4], [0, 0.92, 0.4]], hit: [[-0.02, 0.06, 0.97], [0, -0.05, 1]], end: [[0.16, -0.7, 0.58], [0.14, -0.66, 0.72]], twist: 0.4, pitch: 0.34, drive: 1.15, heft: 0.8 };
/** gerader Stich */ const stab: Blow = { load: [[-0.46, -0.3, -0.42], [0.12, 0.05, 1]], via: [[-0.3, -0.24, 0.35], [0.06, 0.02, 1]], hit: [[0.05, -0.12, 0.98], [0.02, 0, 1]], end: [[0.12, -0.12, 0.99], [0.02, -0.02, 1]], off: [[0.2, -0.16, 0.8], [0.48, -0.36, 0.1], [0.58, -0.4, -0.3]], twist: 0.9, pitch: 0.08, drive: 1.35, sink: 0.05 };
/** Stich vom Ohr herab */ const stabHigh: Blow = { ...stab, load: [[-0.42, 0.34, -0.1], [0.12, -0.12, 1]], via: [[-0.36, 0.26, 0.5], [0.06, -0.14, 1]], hit: [[0.02, 0.02, 0.98], [0.02, -0.12, 1]], end: [[0.12, -0.14, 0.97], [0.04, -0.22, 1]], pitch: 0.2, sink: 0 };
/** tiefer Ausfallstich */ const stabLow: Blow = { ...stab, load: [[-0.4, -0.62, -0.34], [0.1, 0.12, 1]], via: [[-0.28, -0.5, 0.35], [0.05, 0.14, 1]], hit: [[0.04, -0.26, 0.95], [0.02, 0.12, 1]], end: [[0.1, -0.18, 0.98], [0.02, 0.1, 1]], pitch: 0.14, drive: 1.6, sink: 0.14 };
export const BLADE = { cutR, cutRD, cutRU, cutL, cutLD, cutLU, chop, stab, stabHigh, stabLow };

// ---------------------------------------------------------------- zweihändig: Beide Hände bleiben vor dem Rumpf, darum trägt die Drehung mehr
const G = { two: 1, heft: 0.8, drive: 1.15 };
const greatR: Blow = { ...G, load: [[-0.44, 0.1, 0.02], [-0.45, 0.5, -0.74]], via: [[-0.34, -0.06, 0.62], [-0.95, 0.16, 0.2]], hit: [[-0.02, -0.24, 0.84], [-0.24, 0, 1]], end: [[0.5, -0.3, 0.52], [0.92, 0.02, -0.38]], twist: 1.3 };
const greatRD: Blow = { ...G, load: [[-0.2, 0.62, 0.02], [-0.3, 0.45, -0.84]], via: [[-0.22, 0.5, 0.56], [-0.6, 0.75, 0.25]], hit: [[0.04, -0.12, 0.88], [-0.12, -0.05, 1]], end: [[0.46, -0.66, 0.42], [0.72, -0.62, 0.05]], twist: 1.1, pitch: 0.28, roll: 0.16 };
const greatRU: Blow = { ...G, load: [[-0.38, -0.66, 0.12], [-0.5, -0.4, -0.76]], via: [[-0.3, -0.6, 0.5], [-0.8, -0.4, 0.45]], hit: [[0, -0.3, 0.84], [-0.16, 0.08, 1]], end: [[0.34, 0.5, 0.52], [0.5, 0.82, -0.28]], twist: 1.15, pitch: -0.12, roll: -0.12, sink: 0.08 };
const greatL: Blow = { ...G, load: [[0.42, -0.02, 0.34], [0.72, 0.5, -0.48]], via: [[0.3, -0.12, 0.66], [0.95, 0.15, 0.25]], hit: [[0.02, -0.24, 0.84], [0.24, 0, 1]], end: [[-0.46, -0.22, 0.42], [-0.94, 0.02, -0.34]], twist: -1.25 };
const greatLD: Blow = { ...G, load: [[0.28, 0.54, 0.2], [0.45, 0.55, -0.7]], via: [[0.24, 0.42, 0.6], [0.7, 0.7, 0.2]], hit: [[0.04, -0.14, 0.88], [0.12, -0.05, 1]], end: [[-0.4, -0.62, 0.4], [-0.75, -0.6, 0]], twist: -1.05, pitch: 0.26, roll: -0.14 };
const greatChop: Blow = { ...G, load: [[-0.02, 0.76, -0.04], [0.05, 0.28, -0.96]], via: [[0, 0.76, 0.42], [0, 0.95, 0.3]], hit: [[0.06, 0.02, 0.92], [0, -0.05, 1]], end: [[0.12, -0.68, 0.56], [0.06, -0.62, 0.78]], twist: 0.35, pitch: 0.42, drive: 1.35, heft: 1 };
const greatStab: Blow = { ...G, load: [[-0.42, -0.36, 0.02], [0.14, 0.06, 1]], via: [[-0.26, -0.3, 0.42], [0.06, 0.03, 1]], hit: [[0.04, -0.2, 0.9], [0.02, 0, 1]], end: [[0.08, -0.16, 0.94], [0, 0, 1]], twist: 1, drive: 1.5, sink: 0.06 };
/** aus der tiefen Rückhalte wie ein Golfschlag */ const greatScoop: Blow = { ...greatRU, load: [[-0.42, -0.62, 0], [-0.4, -0.5, -0.8]], end: [[0.24, 0.66, 0.4], [0.3, 0.9, -0.35]], pitch: -0.2, sink: 0.14, drive: 1.4, heft: 1 };
export const GREAT = { greatR, greatRD, greatRU, greatL, greatLD, greatChop, greatStab, greatScoop };

// ---------------------------------------------------------------- Zauber und Rufe, gleiche Zeitkarte
export interface Spell { /** Ausholen, Auslösen, Nachhall: rechte und linke Hand */ R: [V3, V3, V3]; dR?: [V3, V3, V3]; L: [V3, V3, V3]; dL?: [V3, V3, V3]; twist?: number; pitch?: number; lift?: number; drive?: number; lead?: 'L' | 'R' | 'none'; sink?: number; two?: number; more?: Key[]; whirl?: number; jaw?: number; o?: ClipOpt }
/** Zauber: sammeln, loslassen, die Hände wirken nach. Die Geste bleibt am Ziel stehen, statt durchzuschwingen. */
export function spell(s: Spell): Move {
  const t = s.twist ?? 0, p = s.pitch ?? 0.1, y = s.lift ?? 0, sink = s.sink ?? 0, w = s.whirl ?? 0;
  const body = (u: number, a: number, b: number, up: number): Key => ({ u, hipR: [0.02 + 0.3 * p * b, 0.35 * t * a, 0], spine: [0.04 + 0.6 * p * b, 0.25 * t * a, 0], chest: [0.02 + p * b, 0.4 * t * a, 0], head: [-0.8 * p * b - 0.12 * up * y, 0, 0] }), hand = (u: number, i: number, k = 1): Key => ({ u, R: mul(s.R[i]!, k), L: mul(s.L[i]!, k), ...(s.dR ? { dR: s.dR[i]! } : {}), ...(s.dL ? { dL: s.dL[i]! } : {}), ...(s.two !== undefined ? { two: s.two } : {}) });
  return { k: join([body(0.55, -0.7, -0.5, 0), body(0.86, -1, -1, 0), body(0.98, 0.3, 0.2, 0.5), body(1.1, 0.9, 1, 1), body(1.4, 1, 1.15, 1), body(1.95, 0.8, 0.85, 0.7), body(2.4, 0.3, 0.35, 0.2), hand(0.58, 0, 0.97), hand(0.86, 0, 1.03), hand(1.08, 1, 1.03), hand(1.32, 1, 0.97), hand(1.75, 2), hand(2.1, 2, 0.97)], footwork(s.lead ?? 'L', s.drive ?? 0.6, sink), y ? [{ u: 0.86, hip: [0, -0.1 - sink, -0.03] }, { u: 1.06, hip: [0, -0.04 + 0.08 * y, 0.03] }, { u: 1.3, hip: [0, -0.02 + 0.06 * y, 0.03] }, { u: 1.9, hip: [0, -0.02 + 0.03 * y, 0.02] }] : [], w ? [{ u: 0.7, root: [-0.2 * Math.sign(w), 0, 0, 0, 0] }, { u: 1.02, root: [w * TAU * 0.8, 0, 0, 0, 0] }, { u: 1.35, root: [w * TAU, 0, 0, 0, 0] }, { u: 3, root: [w * TAU, 0, 0, 0, 0] }] : [], s.jaw ? [{ u: 0.9, jaw: 0 }, { u: 1.1, jaw: s.jaw }, { u: 1.8, jaw: s.jaw * 0.8 }, { u: 2.3, jaw: 0 }] : [], s.more ?? []), o: { strike: true, gaze: 0.8, heft: 0.25, blend: 0.18, ...s.o } };
}
/** Sprung an Ort und Stelle mit Aufprall: tief gehen, abheben, Waffe über den Kopf, niederfahren */
export function smash(o: { R: V3; dR: V3; L?: V3; two?: number; hop?: number; side?: number; twist?: number }): Move {
  const h = o.hop ?? 0.12, s = o.side ?? 0, t = o.twist ?? 0.25, L = (v: V3): Partial<Key> => (o.two ? { two: 1 } : { L: v });
  return { o: { strike: true, gaze: 0.6, heft: 1, blend: 0.16 }, k: [
    { u: 0.34, hip: [0, -0.24, -0.05], hipR: [0.16, -0.1 * t, 0], spine: [0.2, -0.2 * t, 0], chest: [0.12, -0.2 * t, 0], head: [-0.2, 0, 0], R: [-0.3 + s * 0.2, -0.66, 0.34], dR: [-0.2, -0.3, 0.9], ...L([0.25, -0.6, 0.4]), fR: [-0.05, 0, -0.16], fL: [0.05, 0, 0.12] },
    { u: 0.7, hip: [0, -0.02, -0.06], hipR: [-0.1, -0.5 * t, 0], spine: [-0.16, -0.4 * t, 0.05 * s], chest: [-0.2, -0.5 * t, 0.1 * s], head: [0.16, 0, 0], R: [-0.06 + s * 0.3, 0.84, -0.06], dR: [0.1 * s, 0.5, -0.86], ...L([0.1, 0.8, 0.1]), fR: [-0.05, 0.02, -0.2, 0.5], fL: [0.05, 0.05, 0.06, 0.25], root: [0, 0, 0, h * 0.5, 0] },
    { u: 0.86, hip: [0, 0, -0.05], hipR: [-0.14, -0.6 * t, 0], spine: [-0.2, -0.5 * t, 0.06 * s], chest: [-0.26, -0.6 * t, 0.12 * s], head: [0.2, 0, 0], R: [-0.06 + s * 0.3, 0.88, -0.16], dR: [0.1 * s, 0.32, -0.95], ...L([0.1, 0.86, 0]), fR: [-0.06, 0.05 + h * 0.3, -0.22, 0.8], fL: [0.06, 0.08 + h * 0.3, 0.06, 0.3], root: [0, 0, 0, h, 0] },
    { u: 0.97, hip: [0, -0.06, 0.02], hipR: [0.08, 0, 0], spine: [0.02, 0, 0], chest: [-0.04, 0, 0], head: [0, 0, 0], R: [0, 0.76, 0.5], dR: [0, 0.8, 0.5], ...L([0.08, 0.7, 0.55]), fR: [-0.08, 0, -0.24, 0.5], fL: [0.08, 0.02, 0.26, 0], root: [0, 0, 0, h * 0.3, 0] },
    { u: 1.06, hip: [0, -0.24, 0.1], hipR: [0.28, 0.2 * t, 0], spine: [0.3, 0.2 * t, 0], chest: [0.26, 0.2 * t, 0], head: [-0.36, 0, 0], R: o.R, dR: o.dR, ...L([o.R[0] + 0.12, o.R[1], o.R[2]]), fR: [-0.1, 0, -0.28, 0.45], fL: [0.1, 0, 0.34], root: [0, 0, 0, 0, 0] },
    { u: 1.24, hip: [0, -0.34, 0.12], hipR: [0.38, 0.25 * t, 0], spine: [0.4, 0.2 * t, 0], chest: [0.36, 0.2 * t, 0], head: [-0.46, 0, 0] },
    { u: 1.55, hip: [0, -0.25, 0.08], hipR: [0.3, 0.2 * t, 0], spine: [0.27, 0.2 * t, 0], chest: [0.22, 0.2 * t, 0], head: [-0.38, 0, 0], R: [o.R[0], o.R[1] + 0.06, o.R[2]], dR: o.dR },
    { u: 2.05, hip: [0, -0.27, 0.07], hipR: [0.3, 0.15 * t, 0], spine: [0.28, 0.1 * t, 0], chest: [0.24, 0.1 * t, 0], head: [-0.38, 0, 0], R: o.R, dR: o.dR, ...L([0.3, -0.5, 0.5]), fR: [-0.1, 0, -0.28, 0.45], fL: [0.1, 0, 0.34] },
    { u: 2.45, hip: [0, -0.14, 0], fR: [-0.07, 0, -0.22, 0.2], fL: [0.07, 0.05, 0.22, 0.1], R: [o.R[0] - 0.05, -0.7, 0.5], root: [0, 0, 0, 0, 0] },
  ] };
}

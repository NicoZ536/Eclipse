/**
 * Haltung und Bewegung der beiden Kater. Eine Haltung legt Becken, Brust, Hals, Pfoten und Schwanz fest; die Wirbelsäule spannt sich als Bogen dazwischen, die Beine lösen sich auf ihre Pfoten.
 * Übergänge laufen wie bei echten Katzen in Etappen: Vorder- und Hinterhand kommen nacheinander, und Pfoten am Boden bleiben stehen, bis sie einzeln umsetzen. Beim Gehen setzen sie im Vierschlag.
 * Was die beiden gerade tun und fühlen, schreibt die Darstellung in `moodOf(actor)` (environment/objects/catKinds.ts).
 */
import { moodOf, type CatPose } from './cats_mood';
import * as THREE from 'three';
import type { Actor } from '../../../contracts/sim';
import type { V3 } from '../core/rig';
import type { ExtraCtx } from '../model';
import { C as POSE } from '../anim/pose';

const far = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const leg = (root: V3, mid: V3, ankle: V3, ball: V3) => ({ root, mid, ankle, ball, u: far(root, mid), m: far(mid, ankle), f: far(ankle, ball) });
/** Gerüst in Ruhelage (stehend), Meter eines wirklichen Katers. Beine je linke Seite. */
export const CAT = {
  hips: [0, 0.212, -0.1] as V3, loin: [0, 0.215, -0.045] as V3, spine: [0, 0.212, 0.005] as V3, chest: [0, 0.205, 0.06] as V3, neck: [0, 0.219, 0.105] as V3, neck2: [0, 0.239, 0.126] as V3, head: [0, 0.257, 0.145] as V3, jaw: [0, 0.257, 0.174] as V3, blade: [0.029, 0.23, 0.083] as V3,
  front: leg([0.034, 0.195, 0.128], [0.036, 0.13, 0.1], [0.032, 0.042, 0.113], [0.032, 0.006, 0.122]), back: leg([0.036, 0.213, -0.113], [0.041, 0.145, -0.074], [0.036, 0.07, -0.152], [0.036, 0.0095, -0.125]),
  tail: { n: 8, len: 0.037, y: 0.224, z: -0.148 }, /** in Kopfmaß um die Schädelmitte: Mitte, Radius, Drehung nach außen, Schrägstellung, halbe Breite und Höhe der Lidspalte; `verge` = so weit stehen die Augäpfel gegen die Lidspalte nach innen, damit beide geradeaus sehen und keiner schielt */ eye: { verge: 0.24, x: 0.0212, y: 0.0035, z: 0.029, r: 0.0114, out: 0.25, slant: 0.16, a: 0.0106, b: 0.009 },
};

/** Dicke des Schwanzes: Halbmesser im Abstand `s` hinter seiner Wurzel, ohne die Zotteln */
export function tailR(tail: number, bushy: boolean, s: number): number { const v = clamp01((s + 0.028) / (CAT.tail.n * CAT.tail.len + 0.028)); return 0.0112 * tail * (bushy ? 0.74 + 0.4 * Math.sin(Math.min(1, v * 1.02) * 2.5) : 1.08 - 0.3 * v) * Math.min(1, Math.sqrt(Math.max(0, (1 - v) * 11))) + 0.0003; }

/** Was ein Kater gerade tut: Pfote lecken und übers Ohr wischen, Freund putzen, eigene Brust putzen, mit dem Hinterbein kratzen, gähnen, treteln, Kopf reiben, schnuppern, schütteln, langsam blinzeln, maunzen */

/**
 * Eine Haltung, gedacht für ein Tier, dessen Beine nach links (+x) zeigen, falls es liegt; für die andere Seite wird gespiegelt.
 * H, C: Becken und Brust [x, y, z, Neigung, Drehung, Rolle] · N Hals, D Kopf [Neigung, Drehung, Rolle] · F, G Vorderpfote links und rechts [x, y, z, Neigung, Drehung] · B, E Hinterpfote [x, y, z, Winkel des Mittelfußes zum Boden, Drehung, Knie nach außen, Knie nach oben]
 * T Schwanz [Neigung der Wurzel, Krümmung nach oben, Schwung zu den Beinen hin, Drehung der Wurzel dorthin] · up Wölbung des Rückens · hold Vorder- und Hinterpfoten stehen fest am Boden
 */
interface Row { H: number[]; C: number[]; N: number[]; D: number[]; F: number[]; G?: number[]; B: number[]; E?: number[]; T: number[]; up: number; hold: [number, number]; /** wie viel Leibesfülle anhebt: Becken, Brust */ fat: [number, number] }
const ROWS: Record<CatPose, Row> = {
  stand: { H: [0, 0.211, -0.1, 0, 0, 0], C: [0, 0.204, 0.06, 0, 0, 0], N: [-0.1, 0, 0], D: [0, 0, 0], F: [0.029, 0.006, 0.124, 0, 0.06], B: [0.034, 0.0095, -0.125, 1.15, 0.12, 0.3, 0.2], T: [0.75, -0.06, 0.05, 0], up: 0.004, hold: [1, 1], fat: [0, 0] },
  sit: { H: [0, 0.05, -0.07, -0.98, 0, 0], C: [0, 0.147, 0.03, -0.72, 0, 0], N: [-0.24, 0, 0], D: [0, 0, 0], F: [0.0165, 0.006, 0.09, 0, 0.12], B: [0.046, 0.0095, 0.022, 0.1, 0.3, 0.12, 0.5], T: [0.35, 0.02, 0.42, 0.35], up: 0.017, hold: [1, 1], fat: [0.004, 0.002] },
  loaf: { H: [0, 0.052, -0.098, -0.12, 0, 0], C: [0, 0.06, 0.05, -0.12, 0, 0], N: [-0.14, 0, 0], D: [0, 0, 0], F: [0.024, 0.006, 0.128, 0, -0.22], B: [0.05, 0.0095, -0.018, 0.12, 0.2, 0.06, 0.2], T: [0.25, 0.02, 0.4, 0.45], up: 0.015, hold: [0, 0], fat: [0.0165, 0.0185] },
  sphinx: { H: [0, 0.052, -0.1, -0.1, 0, 0], C: [0, 0.071, 0.05, -0.3, 0, 0], N: [-0.22, 0, 0], D: [0, 0, 0], F: [0.032, 0.006, 0.196, 0, 0.05], B: [0.052, 0.0095, -0.018, 0.12, 0.25, 0.08, 0.2], T: [0.25, 0.02, 0.3, 0.3], up: 0.011, hold: [1, 0], fat: [0.0165, 0.0165] },
  side: { H: [-0.014, 0.05, -0.1, 0, 0.12, 1.38], C: [-0.014, 0.054, 0.05, -0.05, -0.12, 1.2], N: [-0.3, 0.1, 0.55], D: [0.02, 0.15, 0.12], F: [0.128, 0.03, 0.128, 0.75, 0.9], G: [0.152, 0.012, 0.075, 0.5, 1], B: [0.128, 0.026, -0.105, 0.35, 0.9, 0.1, 0.15], E: [0.15, 0.014, -0.15, 0.3, 1, 0.1, 0.1], T: [0.1, 0, 0.16, 0.1], up: 0.002, hold: [0, 0], fat: [0.018, 0.016] },
  curl: { H: [0.012, 0.055, -0.072, 0.04, -0.85, 0.5], C: [-0.048, 0.058, 0.05, 0.05, 0.72, 0.42], N: [0.55, 1.45, 0.25], D: [-0.42, 2.1, 0.32], F: [0.044, 0.014, 0.062, 0.6, 1.9], G: [0.024, 0.012, 0.04, 0.5, 1.9], B: [0.068, 0.016, 0.02, 0.1, 0.5, 0.2, 0.7], E: [0.055, 0.012, 0.006, 0.1, 0.6, 0.2, 0.3], T: [0.2, 0.01, 0.36, 0.55], up: 0.006, hold: [0, 0], fat: [0.012, 0.013] },
  belly: { H: [-0.01, 0.052, -0.1, 0, 0.1, 2], C: [-0.01, 0.055, 0.05, -0.02, -0.15, 1.95], N: [0.1, 0.1, 1.5], D: [0.1, 0.2, 1.25], F: [0.075, 0.15, 0.1, 1.5, 0.6], G: [0.13, 0.085, 0.09, 1.4, 0.8], B: [0.09, 0.15, -0.1, 0.9, 0.6, 0.6, 0.3], E: [0.14, 0.06, -0.12, 0.5, 0.9, 0.2, 0.2], T: [0.05, 0, 0.16, 0.2], up: 0.002, hold: [0, 0], fat: [0.018, 0.016] },
  stretch: { H: [0, 0.222, -0.098, 0.42, 0, 0], C: [0, 0.108, 0.02, 0.12, 0, 0], N: [-0.62, 0, 0], D: [0.12, 0, 0], F: [0.034, 0.006, 0.232, 0, 0.02], B: [0.036, 0.0095, -0.13, 1.25, 0.08, 0.2, 0.2], T: [-0.55, 0.2, 0.03, 0], up: -0.012, hold: [1, 1], fat: [0, 0.01] },
  arch: { H: [0, 0.208, -0.068, -0.62, 0, 0], C: [0, 0.2, 0.054, 0.5, 0, 0], N: [0.5, 0, 0], D: [-0.3, 0, 0], F: [0.026, 0.006, 0.098, 0, 0.06], B: [0.03, 0.0095, -0.085, 1.25, 0.1, 0.25, 0.2], T: [-0.5, -0.24, 0.04, 0], up: 0.017, hold: [1, 1], fat: [0, 0] },
  crouch: { H: [0, 0.128, -0.098, 0.02, 0, 0], C: [0, 0.112, 0.058, 0.04, 0, 0], N: [0.45, 0, 0], D: [-0.2, 0, 0], F: [0.034, 0.006, 0.12, 0, 0.05], B: [0.046, 0.0095, -0.075, 0.55, 0.2, 0.5, 0.6], T: [0.35, 0.04, 0.12, 0.1], up: 0.012, hold: [1, 1], fat: [0.004, 0.004] },
};
/** Welche Haltungen ohne Zwischenschritt ineinander übergehen */
const NEXT: Record<CatPose, readonly CatPose[]> = { stand: ['sit', 'crouch', 'stretch', 'arch'], sit: ['stand', 'sphinx', 'crouch'], crouch: ['stand', 'loaf', 'sphinx', 'sit'], sphinx: ['sit', 'loaf', 'side', 'curl', 'crouch', 'stretch'], loaf: ['sphinx', 'crouch', 'curl', 'side'], side: ['sphinx', 'belly'], belly: ['side'], curl: ['sphinx'], stretch: ['stand', 'sphinx'], arch: ['stand'] };
/** nächste Haltung auf dem kürzesten Weg */
function route(from: CatPose, to: CatPose): CatPose { if (from === to) return to; const seen = new Map<CatPose, CatPose>(NEXT[from].map((p) => [p, p])); for (const [p, first] of seen) { if (p === to) return first; for (const q of NEXT[p]) if (!seen.has(q) && q !== from) seen.set(q, first); } return to; }
/** Dauer eines Übergangs und wer vorangeht: + die Vorderhand, − die Hinterhand (Anteil der Dauer) */
function pace(from: CatPose, to: CatPose): [number, number] {
  if (from === 'stand' && to === 'sit') return [1.05, -0.2]; if (from === 'sit' && to === 'stand') return [0.95, 0.22]; if (to === 'crouch' && from === 'stand') return [0.8, 0.12]; if (from === 'crouch') return [0.9, to === 'stand' ? 0.15 : -0.1]; if (from === 'sit') return [1.15, 0.18]; if (to === 'sit') return [1.1, 0.25];
  if (to === 'side' || to === 'curl') return [1.45, -0.18]; if (from === 'side' || from === 'curl') return [1.3, 0.2]; if (to === 'stretch') return [1.25, 0.12]; if (to === 'belly' || from === 'belly') return [1.1, 0.1]; return [1, 0];
}

// Spaltenplan der flachen Zeile: vordere und hintere Gruppe laufen getrennt
const N_ALL = 6 + 6 + 3 + 3 + 5 + 5 + 7 + 7 + 4 + 1 + 2 + 2, O = { H: 0, C: 6, N: 12, D: 15, F: 18, G: 23, B: 28, E: 35, T: 42, up: 46, hold: 47, fat: 49 } as const;
const HIND = (i: number) => i < 6 || (i >= O.B && i < O.up) || i === O.hold + 1 || i === O.fat;
/** Spiegelt x, Drehung und Rolle */
const flip = (v: number[], neg: readonly number[]) => v.map((x, i) => (neg.includes(i) ? -x : x));
function flat(r: Row, side: number): Float64Array {
  const G = r.G ?? flip(r.F, [0, 4]), E = r.E ?? flip(r.B, [0, 4]), m = side < 0; // Knie nach außen (5) zählt je Seite
  return Float64Array.from([...(m ? flip(r.H, [0, 4, 5]) : r.H), ...(m ? flip(r.C, [0, 4, 5]) : r.C), ...(m ? flip(r.N, [1, 2]) : r.N), ...(m ? flip(r.D, [1, 2]) : r.D), ...(m ? flip(G, [0, 4]) : r.F), ...(m ? flip(r.F, [0, 4]) : G), ...(m ? flip(E, [0, 4]) : r.B), ...(m ? flip(r.B, [0, 4]) : E), ...(m ? r.T : flip(r.T, [2, 3])), r.up, ...r.hold, ...r.fat]);
}
const made = new Map<string, Float64Array>(), rowOf = (p: CatPose, side: number) => { const k = p + side; let r = made.get(k); if (!r) made.set(k, (r = flat(ROWS[p], side))); return r; };

const V = THREE.Vector3, Q = THREE.Quaternion, X = new V(1, 0, 0), TAU = Math.PI * 2;
const damp = (a: number, b: number, l: number, dt: number) => a + (b - a) * (1 - Math.exp(-l * dt)), clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), clamp01 = (x: number) => clamp(x, 0, 1), lerp = (a: number, b: number, t: number) => a + (b - a) * t, ease = (x: number) => { const t = clamp01(x); return t * t * t * (t * (6 * t - 15) + 10); }, wave = (t: number, f: number, p = 0) => Math.sin(t * f + p);
const hash = (n: number) => { const x = Math.sin(n * 91.345 + 47.853) * 47453.5453; return x - Math.floor(x); };
/** kurzer Schlag alle `every` Sekunden, w lang */ const blip = (t: number, every: number, at: number, w: number) => { const u = ((t + at) % every) / w; return u < 1 ? Math.sin(u * Math.PI) : 0; };
/** 0 → 1 → 0 zwischen a und b, weiche Flanken der Breite w */ const span = (t: number, a: number, b: number, w: number) => ease((t - a) / w) * (1 - ease((t - b + w) / w));

/** Eine Pfote am Boden: steht, bis das Ziel weit genug weg ist, und setzt dann in einem Bogen um */
class Paw { readonly at = new V(); readonly from = new V(); readonly to = new V(); k = 1; dur = 0.24; lift = 0.02; /** Beugung in der Luft 0..1 */ bend = 0;
  aim(x: number, y: number, z: number, dur: number, lift: number) { this.from.copy(this.at); this.to.set(x, y, z); this.k = 0; this.dur = dur; this.lift = lift; }
  step(dt: number) { if (this.k < 1) { this.k = Math.min(1, this.k + dt / this.dur); const u = this.k, e = u * u * (3 - 2 * u); this.at.lerpVectors(this.from, this.to, e); this.at.y += this.lift * Math.sin(Math.PI * Math.pow(u, 0.85)); this.bend = Math.sin(Math.PI * Math.min(1, u * 1.15)); } else this.bend *= Math.exp(-18 * dt); } }
const ACTS = ['wash', 'mate', 'bib', 'scratch', 'yawn', 'knead', 'rub', 'sniff', 'shake', 'blink', 'meow'] as const;
interface Own {
  row: Float64Array; from: Float64Array; pose: CatPose; side: number; k: number; dur: number; lead: number; paws: Paw[]; free: number[]; act: string; at: number; w: Record<string, number>;
  pet: number; drowsy: number; glad: number; /** Kopf: Ziel, laufende Drehung, Augen */ yaw: number; pitch: number; y0: number; p0: number; y1: number; p1: number; tk: number; td: number; hold: number; n: number; ey: number; ep: number; /** wohin Ellbogen und Knie zeigen */ knees: THREE.Vector3[]; tail: Float64Array; tv: Float64Array; ears: number[]; earAim: number[]; earT: number[];
  x: number; z: number; ry: number; vx: number; vz: number; spin: number; go: number; phase: number; fresh: boolean;
}
const own = new WeakMap<object, Own>();
const v1 = new V(), v2 = new V(), v3 = new V(), v4 = new V(), ax = new V(), ay = new V(), az = new V(), m4 = new THREE.Matrix4(), q1 = new Q(), q2 = new Q(), qH = new Q(), qC = new Q(), qN = new Q(), qD = new Q(), e1 = new THREE.Euler(), lat = new V(), pole = new V(), end = new V(), mouth = new V();
/** Neigung (+ nach unten), Drehung (+ nach links), Rolle */
const spin = (x: number, y: number, z: number, out: THREE.Quaternion) => out.setFromEuler(e1.set(x, y, z, 'YXZ'));
function frame(dir: THREE.Vector3, side: THREE.Vector3, out: THREE.Quaternion) { ay.copy(dir).multiplyScalar(-1).normalize(); az.crossVectors(side, ay); if (az.lengthSq() < 1e-6) az.set(0, 0, 1); az.normalize(); ax.crossVectors(ay, az); return out.setFromRotationMatrix(m4.makeBasis(ax, ay, az)); }
type Leg = typeof CAT.front; const dirOf = (a: V3, b: V3) => new V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), inv0 = (a: V3, b: V3) => frame(dirOf(a, b), X, new Q()).invert(), REST = new Map<Leg, { u: THREE.Quaternion; m: THREE.Quaternion; f: THREE.Quaternion }>([CAT.front, CAT.back].map((L) => [L, { u: inv0(L.root, L.mid), m: inv0(L.mid, L.ankle), f: inv0(L.ankle, L.ball) }]));
/** Bein aus zwei Gliedern von der Wurzel zum Gelenk über dem Fuß; `pole`: wohin Knie oder Ellbogen zeigt; `was`: wohin es eben zeigte, es schwenkt höchstens um `turn` weiter, damit es nie auf die andere Seite springt */
function limb(S: ExtraCtx['S'], a: number, L: Leg, to: THREE.Vector3, dirPole: THREE.Vector3, side: THREE.Vector3, was: THREE.Vector3, turn: number) {
  const root = S.p[a]!, R = REST.get(L)!; v1.copy(to).sub(root); let d = v1.length(); const max = (L.u + L.m) * 0.9985, min = Math.abs(L.u - L.m) + 0.006; if (d > max) { v1.multiplyScalar(max / d); d = max; } else if (d < min) { v1.multiplyScalar(min / (d || 1)); d = min; }
  const dir = v2.copy(v1).divideScalar(d), c = (L.u * L.u + d * d - L.m * L.m) / (2 * d), h = Math.sqrt(Math.max(0, L.u * L.u - c * c)); v3.copy(dirPole).addScaledVector(dir, -dirPole.dot(dir)); if (v3.lengthSq() < 1e-8) v3.set(0, 0, 1); v3.normalize();
  if (was.lengthSq() > 0) { was.addScaledVector(dir, -was.dot(dir)); if (was.lengthSq() > 1e-6) { was.normalize(); const off = Math.atan2(v4.crossVectors(was, v3).dot(dir), was.dot(v3)); if (Math.abs(off) > turn) v3.copy(was).applyAxisAngle(dir, Math.sign(off) * turn); } } was.copy(v3);
  const knee = v4.copy(root).addScaledVector(dir, c).addScaledVector(v3, h); S.p[a + 2]!.copy(root).add(v1); frame(v3.copy(knee).sub(root), side, S.q[a]!).multiply(R.u); S.p[a + 1]!.copy(knee); frame(v3.copy(S.p[a + 2]!).sub(knee), side, S.q[a + 1]!).multiply(R.m);
}
/** Kubischer Bogen zwischen Becken und Brust */
function bow(a: THREE.Vector3, ta: THREE.Vector3, b: THREE.Vector3, tb: THREE.Vector3, t: number, out: THREE.Vector3) { const t2 = t * t, t3 = t2 * t; return out.set(0, 0, 0).addScaledVector(a, 2 * t3 - 3 * t2 + 1).addScaledVector(ta, t3 - 2 * t2 + t).addScaledVector(b, 3 * t2 - 2 * t3).addScaledVector(tb, t3 - t2); }
const tH = new V(), tC = new V(), upv = new V();
/** Schrittfolge im Vierschlag: hinten links, vorn links, hinten rechts, vorn rechts; Reihenfolge der Pfoten VL, VR, HL, HR */
const BEAT = [0.25, 0.75, 0, 0.5] as const, DUTY = 0.64, /** so schnell schwenken Ellbogen und Knie höchstens, rad/s */ KNEE = 9;

/** `full`: wie viel breiter der Leib als bei einem schlanken Kater ist, m; `heavy`: 1 = Gizmo; `tail`: Dicke des Schwanzes */
export const catFrame = ({ full, heavy, tail }: { full: number; heavy: number; tail: number }) => (c: ExtraCtx) => {
  const { S, rig } = c, dt = Math.min(0.05, c.dt), M = moodOf(c.who!), t = c.t + M.seed * 7.31, safe = -M.mate as number; let o = own.get(S);
  if (!o) { const row = Float64Array.from(rowOf(M.pose, safe)); own.set(S, (o = { row, from: row.slice(), pose: M.pose, side: safe, k: 1, dur: 1, lead: 0, paws: [new Paw(), new Paw(), new Paw(), new Paw()], free: [0, 0, 0, 0], act: '', at: 0, w: Object.fromEntries(ACTS.map((a) => [a, 0])), pet: M.pet, drowsy: M.drowsy, glad: M.glad, yaw: M.yaw, pitch: M.pitch, y0: M.yaw, p0: M.pitch, y1: M.yaw, p1: M.pitch, tk: 1, td: 1, hold: 1 + hash(M.seed), n: Math.floor(M.seed * 97), ey: 0, ep: 0, knees: [new V(), new V(), new V(), new V()], tail: new Float64Array(CAT.tail.n * 2), tv: new Float64Array(CAT.tail.n * 2), ears: [0, 0], earAim: [0, 0], earT: [0, 0], x: NaN, z: 0, ry: 0, vx: 0, vz: 0, spin: 0, go: 0, phase: 0, fresh: true })); }
  c.P.fill(0, POSE.root, POSE.root + 5); const w = o.w, paws = o.paws;

  // ---------------------------------------------------------------- eigener Weg seit dem letzten Bild, im Raum des Tiers
  const root = c.root!, sc = root.scale.x || 1, px = root.position.x, pz = root.position.z, ry = root.rotation.y; if (!(Math.abs(px - o.x) + Math.abs(pz - o.z) < 1.5)) { o.x = px; o.z = pz; o.ry = ry; }
  const cs = Math.cos(ry), sn = Math.sin(ry), wx = (px - o.x) / sc, wz = (pz - o.z) / sc, mx = wx * cs - wz * sn, mz = wx * sn + wz * cs; let turn = ry - o.ry; turn -= Math.round(turn / TAU) * TAU; o.x = px; o.z = pz; o.ry = ry; const ct = Math.cos(turn), st = Math.sin(turn);
  if (c.dt > 0) { o.vx = damp(o.vx, mx / c.dt, 10, dt); o.vz = damp(o.vz, mz / c.dt, 10, dt); o.spin = damp(o.spin, turn / c.dt, 8, dt); } const speed = Math.hypot(o.vx, o.vz) + Math.abs(o.spin) * 0.07; o.go = damp(o.go, speed > 0.035 ? 1 : 0, speed > 0.035 ? 9 : 5, dt); const go = ease(o.go);
  // Pfoten am Boden bleiben stehen, während der Leib weiterzieht
  const drag = (p: THREE.Vector3) => { const x = p.x - mx, z = p.z - mz; p.x = x * ct - z * st; p.z = x * st + z * ct; }; for (const p of paws) { drag(p.at); drag(p.from); if (p.k >= 1) p.to.copy(p.at); }

  // ---------------------------------------------------------------- Haltung
  const want: CatPose = speed > 0.035 ? 'stand' : M.pose; if (o.k >= 1 && (o.pose !== want || (o.side !== safe && o.pose !== 'side' && o.pose !== 'belly' && o.pose !== 'curl'))) { const next = route(o.pose, want); [o.dur, o.lead] = pace(o.pose, next); o.dur *= heavy ? 1.16 : 1; if (speed > 0.035) o.dur *= 0.5; o.from.set(o.row); o.pose = next; o.side = safe; o.k = 0; }
  else if (o.k < 1 && speed > 0.035 && o.pose !== 'stand' && o.k < 0.4) { o.from.set(o.row); o.pose = 'stand'; o.k = 0; o.dur = 0.5; o.lead = 0.1; }
  o.k = Math.min(1, o.k + dt / o.dur); const aim = rowOf(o.pose, o.side), R = o.row, gap = Math.abs(o.lead), kF = ease(o.lead >= 0 ? o.k / (1 - gap) : (o.k - gap) / (1 - gap)), kH = ease(o.lead <= 0 ? o.k / (1 - gap) : (o.k - gap) / (1 - gap)), busy = o.k < 1; for (let i = 0; i < N_ALL; i++) R[i] = lerp(o.from[i]!, aim[i]!, HIND(i) ? kH : kF);
  // Hinlegen und Aufstehen brauchen Schwung: Der Leib sackt oder stemmt sich in einem leichten Bogen
  const heaveF = busy ? Math.sin(kF * Math.PI) : 0, heaveH = busy ? Math.sin(kH * Math.PI) : 0;
  o.pet = damp(o.pet, M.pet, 4, dt); o.drowsy = damp(o.drowsy, M.drowsy, 0.9, dt); o.glad = damp(o.glad, M.glad, 2.2, dt);
  // Erst klingt aus, was er tat, dann beginnt das Nächste: Sonst spränge die alte Bewegung an ihren Anfang
  /* Ein Ruf wartet nicht: Maul und Laut gehören zusammen */ if (M.act !== o.act && ((w[o.act] ?? 0) < 0.03 || (M.act === 'meow' && o.act === 'blink'))) { o.act = M.act; o.at = 0; } else o.at += dt; for (const a of ACTS) w[a] = damp(w[a]!, a === o.act && a === M.act && (!busy || a === 'meow') ? 1 : 0, a === 'shake' ? 14 : a === 'meow' ? 24 : 4.2, dt);
  const at = o.at, pet = o.pet, wash = w.wash!, mate = w.mate!, bib = w.bib!, scratch = w.scratch!, rub = w.rub!, sniff = w.sniff!, knead = w.knead! * R[O.hold]!, shake = w.shake! * (at < 1.1 ? 1 : 0), yawn = w.yawn! * span(at, 0.15, 2.5, 0.7), meow = w.meow! * span(at, 0, M.cry, 0.16), md = M.mate, low = clamp01((0.13 - R[O.H + 1]!) / 0.05), lying = clamp01((0.1 - R[O.C + 1]!) / 0.03), rolled = clamp01(Math.abs(R[O.C + 5]!) / 1.2), sleep = clamp01((o.drowsy - 0.75) * 4), asleep = sleep * clamp01(lying * 1.2);

  // Atem: ruhig und tief im Liegen, beim Schnurren zittert die Flanke
  const breath = wave(t, lerp(2.1, 1.35, lying)), purr = pet * wave(t, 78) * 0.0005, air = lerp(0.0014, 0.0028, lying);
  // Gang: Phase aus dem Weg, damit keine Pfote rutscht
  const stride = 0.2 + Math.min(0.12, speed * 0.16); o.phase = (o.phase + (speed * dt) / stride) % 1; const ph = o.phase * TAU, tread = Math.max(0, wave(at, 3.6)) - Math.max(0, wave(at, 3.6, Math.PI));

  // ---------------------------------------------------------------- Rumpf
  const H = S.p[0]!, CH = S.p[2]!, idle = 1 - go, swayX = 0.0022 * wave(t, 0.63, 1) * idle * (1 - lying), lickB = wave(at, 8.2);
  H.set(R[0]! + swayX * 0.5 + go * 0.0035 * Math.sin(ph) - scratch * o.side * 0.004, R[1]! + full * 0.55 * R[O.fat]! / 0.012 + R[O.fat]! + air * breath * 0.4 + heaveH * 0.008 * (1 - lying) + go * 0.0028 * Math.cos(ph * 2 + 0.6), R[2]!);
  spin(R[3]!, R[4]! + go * 0.05 * Math.cos(ph), R[5]! + go * 0.055 * Math.sin(ph) - scratch * o.side * 0.1, qH);
  const lean = mate * md * 0.012 + rub * md * (0.016 + 0.008 * wave(at, 2.3)) + knead * tread * 0.004 + pet * 0.003 * wave(t, 1.45);
  CH.set(R[6]! + swayX + lean + go * 0.003 * Math.sin(ph + 1.4) + wash * o.side * -0.003, R[7]! + full * 0.4 * R[O.fat + 1]! / 0.012 + R[O.fat + 1]! + air * breath + purr + heaveF * 0.009 * (1 - lying) - wash * 0.004 - go * 0.0026 * Math.cos(ph * 2 - 0.4) + yawn * 0.004, R[8]! + mate * 0.004 + sniff * 0.012 + heaveF * 0.006);
  spin(R[9]! - yawn * 0.07 - pet * 0.05 * (1 - lying) + sniff * 0.08, R[10]! - go * 0.05 * Math.cos(ph) + mate * md * 0.2 + clamp(o.yaw, -0.9, 0.9) * 0.12 * (1 - lying) + rub * md * 0.12, R[11]! - go * 0.03 * Math.sin(ph) - lean * 3, qC); S.q[0]!.copy(qH); S.q[2]!.copy(qC); S.s[0] = 1; S.s[2] = 1 + 0.011 * breath * (0.6 + 0.6 * lying);
  // Wirbelsäule als Bogen, die Wölbung drückt sich beim Streicheln in die Hand
  const span0 = H.distanceTo(CH); tH.set(0, 0, 1).applyQuaternion(qH).multiplyScalar(span0); tC.set(0, 0, 1).applyQuaternion(qC).multiplyScalar(span0); const arch = R[O.up]! + pet * 0.006 * (1 - rolled) + go * 0.0015 * Math.cos(ph * 2) + yawn * 0.004, loin = rig.id('x_loin');
  for (const [b, u] of [[loin, 0.34], [1, 0.66]] as const) { bow(H, tH, CH, tC, u, S.p[b]!); q1.copy(qH).slerp(qC, u); upv.set(0, 1, 0).applyQuaternion(q1); S.p[b]!.addScaledVector(upv, arch * 0.92 + 0.006); S.q[b]!.copy(q1); S.s[b] = 1 + 0.016 * breath * (0.5 + 0.6 * lying); }

  // ---------------------------------------------------------------- Blick: in raschen Wendungen mit Ruhe dazwischen, die Augen gehen voraus
  o.hold -= dt; const calm = asleep > 0.5; if (o.tk >= 1) {
    const ty = M.gaze > 0.5 ? M.yaw : o.y1, tp = M.gaze > 0.5 ? M.pitch : o.p1, offAim = Math.abs(ty - o.yaw) + Math.abs(tp - o.pitch); let ny = o.y1, np = o.p1, go2 = false;
    if (M.gaze > 0.5) { if (offAim > 0.16 || (o.hold < 0 && offAim > 0.04)) { ny = ty; np = tp; go2 = true; } } else if (o.hold < 0 && !calm) { o.n++; const a = hash(o.n * 1.7 + M.seed), b = hash(o.n * 2.9 + M.seed + 5); ny = clamp(M.yaw + (a - 0.5) * lerp(1.5, 0.6, o.drowsy), -1.25, 1.25); np = clamp(M.pitch + (b - 0.55) * 0.4, -0.5, 0.45); go2 = true; }
    if (go2) { o.y0 = o.yaw; o.p0 = o.pitch; o.y1 = ny; o.p1 = np; o.tk = 0; o.td = (0.2 + 0.3 * Math.min(1.2, Math.abs(ny - o.yaw) + Math.abs(np - o.pitch))) * lerp(1, 2.1, o.drowsy) * (heavy ? 1.12 : 1); o.hold = 1.2 + 3.6 * hash(o.n * 4.1 + M.seed) + 2 * o.drowsy; } }
  if (o.tk < 1) { o.tk = Math.min(1, o.tk + dt / o.td); const e = ease(o.tk); o.yaw = lerp(o.y0, o.y1, e); o.pitch = lerp(o.p0, o.p1, e); }
  const away = Math.max(wash, mate, bib, scratch * 0.7, asleep), seen = (1 - away) * (1 - pet * 0.75) * (1 - rub * 0.8) * (1 - yawn * 0.8); o.ey = damp(o.ey, clamp((o.y1 - o.yaw) * 0.9, -0.32, 0.32) * seen, 26, dt); o.ep = damp(o.ep, clamp((o.p1 - o.pitch) * 0.8, -0.22, 0.22) * seen, 26, dt);

  // ---------------------------------------------------------------- Hals und Kopf. Der Kopf hält sich im Raum ruhig, der Hals gleicht aus
  const sd = o.side, WC = 5.2, wu = (at % WC) / WC, lickK = wash * span(wu, 0, 0.52, 0.06), wipe = wash * span(wu, 0.5, 1, 0.07), wl = wave(at, 9.4), wp = Math.sin((clamp01((wu - 0.54) / 0.42)) * TAU * 1.5 - Math.PI / 2), sw = pet * wave(t, 1.45, 0.4), rb = wave(at, 2.3), bl = wave(at, 7.6), sh = shake * Math.sin(at * 46) * Math.sin(clamp01(at / 1.1) * Math.PI), sn2 = sniff * wave(at, 13) * (wave(at, 1.7) > -0.3 ? 1 : 0.2);
  const yaw = R[O.D + 1]! + o.yaw * seen * (1 - rolled * 0.45) + lickK * -sd * -0.28 + wipe * sd * (0.12 - 0.1 * wp) + mate * md * (1.18 + 0.06 * wave(at, 1.1)) + rub * md * (0.55 + 0.25 * rb) - scratch * sd * 0.2 + go * 0.02 * Math.sin(ph), pit = R[O.D]! + -o.pitch * seen + lickK * (0.62 + 0.13 * wl) + wipe * (0.42 + 0.2 * wp) + mate * (0.06 + 0.2 * lickB) + bib * (1.12 + 0.16 * bl) - pet * (0.24 + 0.05 * wave(t, 2.1)) - yawn * 0.42 - meow * 0.16 + sniff * 0.3 + sn2 * 0.045 + rub * (0.1 - 0.12 * rb) + scratch * 0.2 + asleep * 0.32 * (1 - rolled) + o.drowsy * 0.08 + knead * 0.1, tilt = R[O.D + 2]! + sw * 0.2 + wipe * sd * (0.3 + 0.16 * wp) + mate * md * -0.3 + rub * md * (-0.42 - 0.12 * rb) + scratch * sd * (0.42 + 0.03 * Math.sin(at * 48)) + sh * 0.42 + lickK * sd * 0.12;
  const np = R[O.N]! + lickK * 0.42 + wipe * 0.36 + bib * 0.7 - yawn * 0.16 - pet * 0.08 * (1 - rolled) + sniff * 0.42 + mate * 0.1 + asleep * 0.75 * (1 - rolled) * lying + go * 0.2 + scratch * 0.1, ny = R[O.N + 1]!, nr = R[O.N + 2]!; S.follow(3); spin(np * 0.75 + R[O.C + 3]! * 0.12, ny * 0.5 + yaw * 0.22, nr * 0.6 + tilt * 0.15, q1); S.q[3]!.copy(q1).slerp(qC, 0.12); S.follow(4); spin(np, ny * 0.85 + yaw * 0.5, nr + tilt * 0.4, qN); S.q[4]!.copy(qN); S.follow(5); spin(pit, yaw, tilt, qD); S.q[5]!.copy(qD); S.follow(6);
  const open = Math.max(yawn * 0.82, meow * 0.46, lickK * (0.12 + 0.08 * wl), mate * (0.11 + 0.08 * lickB), bib * (0.11 + 0.07 * bl)); S.q[6]!.multiply(q2.setFromAxisAngle(X, open)); mouth.set(0, -0.012, 0.072).applyQuaternion(qD).add(S.p[5]!);

  // ---------------------------------------------------------------- Pfoten: Ziele
  const holdF = R[O.hold]!, holdB = R[O.hold + 1]!; let flying = 0; for (const p of paws) if (p.k < 1) flying++;
  for (let i = 0; i < 4; i++) {
    const p = paws[i]!, front = i < 2, b = (front ? O.F : O.B) + (i % 2) * (front ? 5 : 7), aimRow = aim, tx = aimRow[b]! + (front ? full * 0.45 : full * 0.6) * Math.sign(i % 2 ? -1 : 1) * (rolled > 0.3 ? 0 : 1), ty = aimRow[b + 1]!, tz = aimRow[b + 2]!, planted = (front ? holdF : holdB) > 0.5 && aimRow[O.hold + (front ? 0 : 1)]! > 0.5;
    if (o.fresh) { p.at.set(tx, ty, tz); p.to.copy(p.at); continue; }
    if (go > 0.3 && speed > 0.035) { // Vierschlag: Schwungphase zum Landepunkt vor der Ruhelage, danach steht die Pfote fest
      const f = (o.phase - BEAT[i]! + 1) % 1; if (f > DUTY && p.k >= 1 && o.free[i]! < 0.5) { const T = stride / Math.max(speed, 0.05), sT = clamp((1 - DUTY) * T, 0.12, 0.42), ahead = DUTY * T * 0.5 + 0, hx = tx * 0.8, a = o.spin * (sT + ahead) * 0.6, lx = hx + o.vx * ahead, lz = tz + o.vz * ahead; p.aim(lx * Math.cos(a) + lz * Math.sin(a) + o.vx * sT, ty, lz * Math.cos(a) - lx * Math.sin(a) + o.vz * sT, sT, front ? 0.022 : 0.017); o.free[i] = 1; } if (f < DUTY) o.free[i] = 0;
      if (p.k < 1) { p.to.x -= 0; p.to.z -= 0; }
    } else if (planted) { o.free[i] = 0; const d = Math.hypot(p.to.x - tx, p.to.z - tz) + Math.abs(p.to.y - ty), ready = front ? kF > 0.12 : kH > 0.12; if (d > 0.007 && p.k >= 1 && ready && (flying < 1 || (busy && flying < 2 && paws[i ^ 1]!.k >= 0.55))) { p.aim(tx, ty, tz, clamp(0.17 + d * 1.1, 0.17, 0.34), clamp(0.007 + d * 0.16, 0.008, 0.024)); flying++; } }
    else { const l = 9; p.k = 1; p.at.set(damp(p.at.x, lerp(o.from[b]!, tx, front ? kF : kH), l * 2, dt), damp(p.at.y, lerp(o.from[b + 1]!, ty, front ? kF : kH), l * 2, dt), damp(p.at.z, lerp(o.from[b + 2]!, tz, front ? kF : kH), l * 2, dt)); p.at.y = Math.max(p.at.y, front ? 0.006 : 0.0095); p.to.copy(p.at); }
    p.step(dt); if (go > 0.3 && p.k < 1) { p.to.x -= mx; p.to.z -= mz; }
  }
  o.fresh = false;

  // ---------------------------------------------------------------- Vorderbeine mit Schulterblatt
  for (let i = 0; i < 2; i++) {
    const m = i ? -1 : 1, a = 7 + i * 3, p = paws[i]!, b = O.F + i * 5, bl2 = rig.id(i ? 'x_bladeR' : 'x_bladeL'), hand = rig.id(i ? 'x_handR' : 'x_handL'), L = CAT.front, reach = clamp((p.at.z - (CH.z + 0.066)) / 0.08, -1, 1.2) * (1 - rolled) * (1 - lying * 0.6), load = (1 - p.bend) * (1 - lying) * (1 - rolled);
    S.follow(bl2); v1.set(0, 0.0035 * load * (0.4 + go) - 0.006 * lying, 0.006 * reach).applyQuaternion(qC); S.p[bl2]!.add(v1); S.q[bl2]!.multiply(q2.setFromAxisAngle(X, -0.3 * reach)); S.s[bl2] = 1; S.follow(a); S.p[a]!.add(v1.multiplyScalar(1.4)); if (lying > 0 && rolled < 0.5) S.p[a]!.y += 0.012 * lying * (1 - rolled);
    // Ziel: Pfote am Boden, zum Lecken gehoben oder tretelnd
    const act = m === sd ? wash : 0, kn = knead * Math.max(0, wave(at, 3.6, i * Math.PI)); let pitch = lerp(o.from[b + 3]!, aim[b + 3]!, kF) + p.bend * 0.75, turnY = R[b + 4]!; end.copy(p.at); end.y += kn * 0.013; end.z += kn * 0.004; pitch += kn * 0.35;
    if (act > 0.001) { // lecken: Pfote vor dem Maul; wischen: vom Hinterkopf über das Ohr nach vorn
      v2.copy(mouth); v2.x += m * 0.003; v2.y -= 0.006 - 0.004 * wl; v2.z += 0.004; v3.set(m * (0.046 - 0.008 * wp), 0.052 - 0.034 * wp, 0.022 + 0.04 * (0.5 + 0.5 * wp)).applyQuaternion(qD).add(S.p[5]!); v2.lerp(v3, wipe / Math.max(0.001, wash)); end.lerp(v2, ease(act)); pitch = lerp(pitch, 1.05 - 0.5 * wipe, act); turnY = lerp(turnY, -m * 0.5, act); }
    const flatten = 1.05 * Math.max(lying, clamp01((p.at.z - CH.z - 0.13) / 0.06) * (1 - go)) * (1 - rolled) * (1 - act) * (1 - p.bend); spin(pitch, turnY, m * act * -0.35, S.q[hand]!); spin(pitch - flatten, turnY, m * act * -0.35, S.q[a + 2]!); S.p[hand]!.copy(end); v2.set(m * (L.ankle[0] - L.ball[0]), L.ankle[1] - L.ball[1], L.ankle[2] - L.ball[2]).applyQuaternion(S.q[a + 2]!).multiplyScalar(1 - rolled); end.add(v2); if (end.y < 0.013) end.y = 0.013;
    lat.copy(X).applyQuaternion(qC); lat.y *= lerp(0.35, 1, rolled); lat.normalize(); pole.set(m * (0.14 + 0.5 * act + 0.25 * lying), lerp(0.05, -0.45, lying * (1 - rolled)), -1); if (rolled > 0.05) { v3.set(0, 0.2, -1).applyQuaternion(qC); pole.lerp(v3, rolled); } limb(S, a, L, end, pole, lat, o.knees[i]!, KNEE * dt);
    if (rolled > 0) { q1.copy(S.q[a + 1]!).multiply(q2.setFromAxisAngle(X, 0.55)); S.q[a + 2]!.slerp(q1, rolled); S.q[hand]!.slerp(q1, rolled); } S.p[hand]!.set(m * (L.ball[0] - L.ankle[0]), L.ball[1] - L.ankle[1], L.ball[2] - L.ankle[2]).applyQuaternion(S.q[a + 2]!).add(S.p[a + 2]!);
  }
  // ---------------------------------------------------------------- Hinterbeine: Mittelfuß flach im Sitzen, steil im Stand
  for (let i = 0; i < 2; i++) {
    const m = i ? -1 : 1, a = 13 + i * 3, p = paws[2 + i]!, b = O.B + i * 7, L = CAT.back, toe = rig.id(i ? 'x_toeR' : 'x_toeL'), sc2 = m === -sd ? scratch : 0; S.follow(a); let ang = R[b + 3]!, ty = R[b + 4]!, tp = p.bend * 0.8; end.copy(p.at);
    if (go > 0) { const back = clamp((CAT.back.ball[2] - p.at.z) / 0.1, -1, 1); ang += go * (0.3 * Math.max(0, back) - 0.1 * Math.max(0, -back)) * (1 - p.bend) + p.bend * go * 0.25; tp += go * 0.35 * Math.max(0, back) * (1 - p.bend); }
    if (sc2 > 0.001) { const kick = Math.sin(at * 44) * (Math.sin(at * 2.1) > -0.55 ? 1 : 0.12); v2.set(m * 0.052, 0.012 + 0.01 * kick, 0.004 + 0.014 * kick).applyQuaternion(qD).add(S.p[5]!); end.lerp(v2, ease(sc2)); ang = lerp(ang, 0.15 + 0.12 * kick, sc2); ty = lerp(ty, -m * 0.35, sc2); tp -= sc2 * 0.8; }
    const cx = Math.cos(ang), sx = Math.sin(ang); v3.set(-Math.sin(ty) * cx * L.f, sx * L.f, -Math.cos(ty) * cx * L.f); if (sc2 > 0) v3.lerp(v2.set(m * 0.012, -0.035, -0.052), sc2); S.p[toe]!.copy(end); lat.set(Math.cos(ty), 0, -Math.sin(ty)); end.addScaledVector(v3, 1 - rolled); if (end.y < 0.0135) end.y = 0.0135;
    pole.set(m * (R[b + 5]! + sc2 * 0.8), R[b + 6]!, 1); if (Math.abs(R[5]!) > 0.05) { v2.set(m * 0.12, 0.1, 1).applyQuaternion(qH); pole.lerp(v2, clamp01(Math.abs(R[5]!))); } v2.copy(X).applyQuaternion(qH); v2.lerp(lat, 0.35).normalize(); limb(S, a, L, end, pole, v2.clone(), o.knees[2 + i]!, KNEE * dt);
    // Fuß vom Sprunggelenk zum Ballen; reicht das Bein nicht, wandert der Ballen mit
    v1.copy(S.p[toe]!).sub(S.p[a + 2]!); const fl = v1.length(); if (Math.abs(fl - L.f) > 1e-4) S.p[toe]!.copy(S.p[a + 2]!).addScaledVector(v1, L.f / (fl || 1)); frame(v1, lat, S.q[a + 2]!).multiply(REST.get(L)!.f); spin(tp, ty, 0, S.q[toe]!); if (rolled > 0) { q1.copy(S.q[a + 1]!).multiply(q2.setFromAxisAngle(X, -0.5)); S.q[a + 2]!.slerp(q1, rolled); S.q[toe]!.slerp(q1, rolled); S.p[toe]!.set(m * (L.ball[0] - L.ankle[0]), L.ball[1] - L.ankle[1], L.ball[2] - L.ankle[2]).applyQuaternion(S.q[a + 2]!).add(S.p[a + 2]!); } S.s[a] = S.s[a + 1] = S.s[a + 2] = S.s[toe] = 1;
  }

  // ---------------------------------------------------------------- Schwanz: jedes Glied folgt dem vorigen mit Verzug, die Spitze zuckt für sich
  const t0 = rig.id('x_tail0'), n = CAT.tail.n, /** So hoch liegt die Mitte des Schwanzes, wenn er den Boden berührt */ rest = (i: number) => tailR(tail, heavy > 0, i * CAT.tail.len) * (heavy ? 1.14 : 1.02) + 0.0008, high = o.glad * (1 - low) + pet * 0.8 * (1 - low), rootP = lerp(R[O.T]!, -1.28, high), curlP = lerp(R[O.T + 1]!, 0.015, high), swing = R[O.T + 2]! * (1 - high), rootY = R[O.T + 3]! * (1 - high), flick = (0.5 * blip(t, 6.7, 1.3, 0.55) + 0.4 * blip(t, 9.1, 4, 0.45) - 0.35 * blip(t, 9.1, 3.6, 0.4)) * (1 - asleep), slow = lerp(1, 0.35, lying); let pt = rootP, yw = 0; S.follow(t0); S.p[t0]!.y = Math.max(S.p[t0]!.y, rest(0)); spin(0, R[4]!, 0, q2);
  for (let i = 0; i < n; i++) {
    const j = t0 + i, f = i / (n - 1); if (i) S.follow(j); const k = lerp(26, 8, f), hook = high * (f > 0.6 ? 0.42 * (0.6 + 0.4 * wave(t, 1.1)) : 0);
    const wantP = (i ? curlP : 0) + hook * 0.5 + 0.03 * slow * wave(t, 1.25, -i * 0.65), wantY = (i ? swing * (0.62 + 0.5 * f) : rootY) + 0.07 * slow * f * wave(t, 0.83, -i * 0.6) + go * 0.07 * wave(1, ph, -i * 0.5) + (f > 0.55 ? flick * 0.55 * sd : 0) - clamp(o.spin, -3, 3) * 0.04 * f + pet * high * 0.1 * wave(t, 2.4, -i * 0.7);
    o.tail[i * 2] = damp(o.tail[i * 2]!, wantP, k, dt); o.tail[i * 2 + 1] = damp(o.tail[i * 2 + 1]!, wantY, k, dt); pt += i ? o.tail[i * 2]! : o.tail[0]!; yw += o.tail[i * 2 + 1]!;
    const drop = (S.p[j]!.y - rest(i + 1)) / CAT.tail.len; let pp = clamp(pt, -1.55, 1.5); if (Math.sin(pp) > drop) { pp = Math.asin(clamp(drop, -0.6, 1)); pt = Math.min(pt, pp); } spin(-pp, yw, 0, S.q[j]!).premultiply(q2); S.s[j] = 1; }

  // ---------------------------------------------------------------- Ohren, Lider, Augen
  const blinkN = Math.max(blip(t, 4.7, 2, 0.17), blip(t, 11.3, 2.3, 0.17)), slowB = w.blink! * span(at % 3.4, 0.2, 2.2, 0.7), bliss = Math.max(pet * 0.94, sleep, o.drowsy * 0.62, Math.max(lickK, mate, bib) * 0.72, wipe * 0.95, yawn * 0.98, scratch * 0.8, rub * 0.85, slowB, meow * 0.4, shake), shut = Math.max(blinkN * (1 - sleep), bliss);
  for (let i = 0; i < 2; i++) {
    const m = i ? -1 : 1, s = i ? 'R' : 'L', e = rig.id('x_ear' + s), l = rig.id('x_lid' + s), b = rig.id('x_low' + s), y = rig.id('x_eye' + s); o.earT[i]! -= dt; if (o.earT[i]! < 0) { const r = hash(t * 3.3 + i * 17); o.earAim[i] = r > 0.45 ? (r - 0.7) * 1.7 : 0; o.earT[i] = 0.5 + 3.2 * hash(t * 1.9 + i * 5); } o.ears[i] = damp(o.ears[i]!, o.earAim[i]! * (1 - away) * (1 - asleep), 16, dt);
    const tw = 0.5 * blip(t, 5.3, i * 2.1, 0.13) + 0.45 * blip(t, 13.7, 5 + i, 0.12), flatE = Math.max(pet * 0.42, yawn * 0.75, scratch * 0.5, rub * 0.4, m === sd ? wipe * 0.8 * (0.6 + 0.4 * wp) : 0, shake * 0.6), hear = o.glad * 0.12; S.follow(e); S.q[e]!.multiply(spin(-0.28 * flatE - tw * 0.2 + hear, m * (-o.ears[i]! * 0.55 + flatE * 0.75 + tw * 0.6), -m * (flatE * 0.62 + 0.04 * wave(t, 0.7, i)) + sh * 0.5, q2));
    S.follow(y); S.q[y]!.multiply(spin(-o.ep, o.ey - m * CAT.eye.verge, 0, q2)); const up = lerp(-0.94 + heavy * 0.14, 0.2, shut), dn = lerp(0.92 - heavy * 0.1 - pet * 0.2, 0.06, shut), ax2 = v1.set(Math.cos(CAT.eye.out), 0, -m * Math.sin(CAT.eye.out)); S.follow(l); S.q[l]!.multiply(q2.setFromAxisAngle(ax2, up)); S.follow(b); S.q[b]!.multiply(q2.setFromAxisAngle(ax2, dn));
  }
};

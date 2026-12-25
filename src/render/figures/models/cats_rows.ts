/**
 * Gerüst und Haltungen der beiden Kater. Eine Haltung legt Becken, Brust, Hals, Pfoten und Schwanz fest; bewegt werden sie in cats_pose.ts.
 */
import type { V3 } from '../core/rig';
import type { CatPose } from './cats_mood';
import { clamp01 } from './cats_ease';

const far = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const leg = (root: V3, mid: V3, ankle: V3, ball: V3) => ({ root, mid, ankle, ball, u: far(root, mid), m: far(mid, ankle), f: far(ankle, ball) });
/** Gerüst in Ruhelage (stehend), Meter eines wirklichen Katers. Beine je linke Seite. */
export const CAT = {
  hips: [0, 0.212, -0.1] as V3, loin: [0, 0.215, -0.045] as V3, spine: [0, 0.212, 0.005] as V3, chest: [0, 0.205, 0.06] as V3, neck: [0, 0.219, 0.105] as V3, neck2: [0, 0.239, 0.126] as V3, head: [0, 0.257, 0.145] as V3, jaw: [0, 0.257, 0.174] as V3, blade: [0.029, 0.23, 0.083] as V3, /** weicher Bauch, schwingt nach */ belly: [0, 0.15, -0.025] as V3,
  front: leg([0.034, 0.195, 0.128], [0.036, 0.13, 0.1], [0.032, 0.042, 0.113], [0.032, 0.006, 0.122]), back: leg([0.036, 0.213, -0.113], [0.041, 0.145, -0.074], [0.036, 0.07, -0.152], [0.036, 0.0095, -0.125]),
  tail: { n: 12, len: 0.0247, y: 0.224, z: -0.148 }, /** in Kopfmaß um die Schädelmitte: Mitte, Radius, Drehung nach außen, Schrägstellung, halbe Breite und Höhe der Lidspalte; `verge` = so weit stehen die Augäpfel gegen die Lidspalte nach innen, damit beide geradeaus sehen und keiner schielt */ eye: { verge: 0.24, x: 0.0212, y: 0.0035, z: 0.029, r: 0.0114, out: 0.25, slant: 0.16, a: 0.0106, b: 0.009 },
};

/** Dicke des Schwanzes: Halbmesser im Abstand `s` hinter seiner Wurzel, ohne die Zotteln */
export function tailR(tail: number, bushy: boolean, s: number): number { const v = clamp01((s + 0.028) / (CAT.tail.n * CAT.tail.len + 0.028)); return 0.0112 * tail * (bushy ? 0.74 + 0.4 * Math.sin(Math.min(1, v * 1.02) * 2.5) : 1.08 - 0.3 * v) * Math.min(1, Math.sqrt(Math.max(0, (1 - v) * 11))) + 0.0003; }

/**
 * Eine Haltung, gedacht für ein Tier, dessen Beine nach links (+x) zeigen, falls es liegt; für die andere Seite wird gespiegelt.
 * H, C: Becken und Brust [x, y, z, Neigung, Drehung, Rolle] · N Hals, D Kopf [Neigung, Drehung, Rolle] · F, G Vorderpfote links und rechts [x, y, z, Neigung, Drehung] · B, E Hinterpfote [x, y, z, Winkel des Mittelfußes zum Boden, Drehung, Knie nach außen, Knie nach oben]
 * T Schwanz [Neigung der Wurzel, Krümmung nach oben, Schwung zu den Beinen hin, Drehung der Wurzel dorthin] · up Wölbung des Rückens · hold Vorder- und Hinterpfoten stehen fest am Boden
 */
interface Row { H: number[]; C: number[]; N: number[]; D: number[]; F: number[]; G?: number[]; B: number[]; E?: number[]; T: number[]; up: number; hold: [number, number]; /** wie viel Leibesfülle anhebt: Becken, Brust */ fat: [number, number]; /** um so viel fülliger wird der Leib, wenn sich Fell und Bauch zusammenschieben (Anteil) */ full?: number }
const ROWS: Record<CatPose, Row> = {
  stand: { H: [0, 0.211, -0.1, 0, 0, 0], C: [0, 0.204, 0.06, 0, 0, 0], N: [-0.1, 0, 0], D: [0, 0, 0], F: [0.029, 0.006, 0.124, 0, 0.06], B: [0.034, 0.0095, -0.125, 1.15, 0.12, 0.3, 0.2], T: [0.92, -0.15, 0.03, 0], up: 0.004, hold: [1, 1], fat: [0, 0] },
  sit: { full: 0.18, H: [0, 0.058, -0.064, -1.02, 0, 0], C: [0, 0.153, 0.028, -0.6, 0, 0], N: [-0.08, 0, 0], D: [0, 0, 0], F: [0.0165, 0.006, 0.081, 0, 0.12], B: [0.046, 0.0095, 0.018, 0.1, 0.3, 0.12, 0.5], T: [0.35, 0.02, 0.42, 0.35], up: 0.014, hold: [1, 1], fat: [0.0125, 0.003] },
  loaf: { full: 0.12, H: [0, 0.052, -0.098, -0.12, 0, 0], C: [0, 0.06, 0.05, -0.12, 0, 0], N: [-0.14, 0, 0], D: [0, 0, 0], F: [0.024, 0.006, 0.128, 0, -0.22], B: [0.05, 0.0095, -0.018, 0.12, 0.2, 0.06, 0.2], T: [0.62, 0.02, 0.4, 0.45], up: 0.015, hold: [0, 0], fat: [0.0165, 0.0185] },
  sphinx: { full: 0.1, H: [0, 0.052, -0.1, -0.1, 0, 0], C: [0, 0.071, 0.05, -0.3, 0, 0], N: [-0.22, 0, 0], D: [0, 0, 0], F: [0.032, 0.006, 0.196, 0, 0.05], B: [0.052, 0.0095, -0.018, 0.12, 0.25, 0.08, 0.2], T: [0.6, 0.02, 0.3, 0.3], up: 0.011, hold: [1, 0], fat: [0.0165, 0.0165] },
  side: { H: [-0.014, 0.05, -0.1, 0, 0.12, 1.38], C: [-0.014, 0.054, 0.05, -0.05, -0.12, 1.2], N: [-0.3, 0.1, 0.55], D: [0.02, 0.15, 0.12], F: [0.128, 0.03, 0.128, 0.75, 0.9], G: [0.152, 0.012, 0.075, 0.5, 1], B: [0.128, 0.026, -0.105, 0.35, 0.9, 0.1, 0.15], E: [0.15, 0.014, -0.15, 0.3, 1, 0.1, 0.1], T: [0.55, 0, 0.16, 0.1], up: 0.002, hold: [0, 0], fat: [0.018, 0.016] },
  curl: { full: 0.08, H: [0.012, 0.055, -0.072, 0.04, -0.85, 0.5], C: [-0.048, 0.058, 0.05, 0.05, 0.72, 0.42], N: [0.55, 1.45, 0.25], D: [-0.42, 2.1, 0.32], F: [0.044, 0.014, 0.062, 0.6, 1.9], G: [0.024, 0.012, 0.04, 0.5, 1.9], B: [0.068, 0.016, 0.02, 0.1, 0.5, 0.2, 0.7], E: [0.055, 0.012, 0.006, 0.1, 0.6, 0.2, 0.3], T: [0.6, 0.01, 0.54, 0.55], up: 0.006, hold: [0, 0], fat: [0.012, 0.013] },
  belly: { H: [-0.01, 0.052, -0.1, 0, 0.1, 2], C: [-0.01, 0.055, 0.05, -0.02, -0.15, 1.95], N: [0.1, 0.1, 1.5], D: [0.1, 0.2, 1.25], F: [0.075, 0.15, 0.1, 1.5, 0.6], G: [0.13, 0.085, 0.09, 1.4, 0.8], B: [0.09, 0.15, -0.1, 0.9, 0.6, 0.6, 0.3], E: [0.14, 0.06, -0.12, 0.5, 0.9, 0.2, 0.2], T: [0.5, 0, 0.16, 0.2], up: 0.002, hold: [0, 0], fat: [0.018, 0.016] },
  stretch: { H: [0, 0.222, -0.098, 0.42, 0, 0], C: [0, 0.108, 0.02, 0.12, 0, 0], N: [-0.62, 0, 0], D: [0.12, 0, 0], F: [0.034, 0.006, 0.232, 0, 0.02], B: [0.036, 0.0095, -0.13, 1.25, 0.08, 0.2, 0.2], T: [-0.55, 0.2, 0.03, 0], up: -0.012, hold: [1, 1], fat: [0, 0.01] },
  arch: { H: [0, 0.208, -0.068, -0.62, 0, 0], C: [0, 0.2, 0.054, 0.5, 0, 0], N: [0.5, 0, 0], D: [-0.3, 0, 0], F: [0.026, 0.006, 0.098, 0, 0.06], B: [0.03, 0.0095, -0.085, 1.25, 0.1, 0.25, 0.2], T: [-0.5, -0.24, 0.04, 0], up: 0.017, hold: [1, 1], fat: [0, 0] },
  long: { H: [0, 0.196, -0.062, 0.1, 0, 0], C: [0, 0.196, 0.098, -0.24, 0, 0], N: [-0.3, 0, 0], D: [-0.1, 0, 0], F: [0.026, 0.006, 0.13, 0, 0.04], B: [0.03, 0.0095, -0.215, 0.62, 0.06, 0.12, 0.1], T: [0.5, -0.1, 0.02, 0], up: -0.008, hold: [1, 1], fat: [0, 0] },
  crouch: { full: 0.08, H: [0, 0.128, -0.098, 0.02, 0, 0], C: [0, 0.112, 0.058, 0.04, 0, 0], N: [0.45, 0, 0], D: [-0.2, 0, 0], F: [0.034, 0.006, 0.12, 0, 0.05], B: [0.046, 0.0095, -0.075, 0.55, 0.2, 0.5, 0.6], T: [0.75, 0.04, 0.12, 0.1], up: 0.012, hold: [1, 1], fat: [0.004, 0.004] },
};
/** Welche Haltungen ohne Zwischenschritt ineinander übergehen */
export const NEXT: Record<CatPose, readonly CatPose[]> = { stand: ['sit', 'crouch', 'stretch', 'arch', 'long'], sit: ['stand', 'sphinx', 'crouch'], crouch: ['stand', 'loaf', 'sphinx', 'sit'], sphinx: ['sit', 'loaf', 'side', 'curl', 'crouch', 'stretch'], loaf: ['sphinx', 'crouch', 'curl', 'side'], side: ['sphinx', 'belly'], belly: ['side'], curl: ['sphinx'], stretch: ['stand', 'sphinx', 'long'], arch: ['stand'], long: ['stand'] };
/** nächste Haltung auf dem kürzesten Weg */
export function route(from: CatPose, to: CatPose): CatPose { if (from === to) return to; const seen = new Map<CatPose, CatPose>(NEXT[from].map((p) => [p, p])); for (const [p, first] of seen) { if (p === to) return first; for (const q of NEXT[p]) if (!seen.has(q) && q !== from) seen.set(q, first); } return to; }
/** Dauer eines Übergangs und wer vorangeht: + die Vorderhand, − die Hinterhand (Anteil der Dauer) */
export function pace(from: CatPose, to: CatPose): [number, number] {
  if (to === 'sit') return from === 'stand' ? [1.35, -0.24] : [1.5, 0.28];
  if (from === 'sit') return to === 'stand' ? [1.15, 0.26] : [1.9, 0.16];
  if (from === 'crouch') return to === 'stand' ? [1, 0.18] : [1.2, -0.12]; if (to === 'crouch') return [1.05, 0.14];
  if (to === 'side' || to === 'curl') return [1.9, -0.22]; if (from === 'side' || from === 'curl') return [1.6, 0.26];
  if (to === 'belly' || from === 'belly') return [1.35, 0.16]; if (to === 'stretch') return [1.5, 0.2]; if (to === 'long') return [1.6, 0.24];
  return [1.25, 0.1];
}

// Spaltenplan der flachen Zeile: vordere und hintere Gruppe laufen getrennt
export const N_ALL = 6 + 6 + 3 + 3 + 5 + 5 + 7 + 7 + 4 + 1 + 2 + 2 + 1, O = { H: 0, C: 6, N: 12, D: 15, F: 18, G: 23, B: 28, E: 35, T: 42, up: 46, hold: 47, fat: 49, full: 51 } as const;
export const HIND = (i: number) => i < 6 || (i >= O.B && i < O.up) || i === O.hold + 1 || i === O.fat || i === O.full;
/** Spiegelt x, Drehung und Rolle */
const flip = (v: number[], neg: readonly number[]) => v.map((x, i) => (neg.includes(i) ? -x : x));
function flat(r: Row, side: number): Float64Array {
  const G = r.G ?? flip(r.F, [0, 4]), E = r.E ?? flip(r.B, [0, 4]), m = side < 0; // Knie nach außen (5) zählt je Seite
  return Float64Array.from([...(m ? flip(r.H, [0, 4, 5]) : r.H), ...(m ? flip(r.C, [0, 4, 5]) : r.C), ...(m ? flip(r.N, [1, 2]) : r.N), ...(m ? flip(r.D, [1, 2]) : r.D), ...(m ? flip(G, [0, 4]) : r.F), ...(m ? flip(r.F, [0, 4]) : G), ...(m ? flip(E, [0, 4]) : r.B), ...(m ? flip(r.B, [0, 4]) : E), ...(m ? r.T : flip(r.T, [2, 3])), r.up, ...r.hold, ...r.fat, r.full ?? 0]);
}
const made = new Map<string, Float64Array>();
/** Zeile einer Haltung, `side` +1: Beine nach links */
export const rowOf = (p: CatPose, side: number) => { const k = p + side; let r = made.get(k); if (!r) made.set(k, (r = flat(ROWS[p], side))); return r; };

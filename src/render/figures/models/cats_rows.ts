/**
 * Gerüst und Haltungen der beiden Kater. Eine Haltung legt Becken, Brust, Hals, Pfoten und Schwanz fest; bewegt werden sie in cats_pose.ts.
 */
import type { CatPose } from './cats_mood';
import type { CatFrame } from './cats_skin';

/**
 * Eine Haltung, gedacht für ein Tier, dessen Beine nach links (+x) zeigen, falls es liegt; für die andere Seite wird gespiegelt.
 * H, C: Becken und Brust [x, y, z, Neigung, Drehung, Rolle] · N Hals, D Kopf [Neigung, Drehung, Rolle] · F, G Vorderpfote links und rechts [x, y, z, Neigung, Drehung] · B, E Hinterpfote [x, y, z, Winkel des Mittelfußes zum Boden, Drehung, Knie nach außen, Knie nach oben]
 * T Schwanz [Neigung der Wurzel, Krümmung nach oben, Schwung zu den Beinen hin, Drehung der Wurzel dorthin] · up Wölbung des Rückens · hold Vorder- und Hinterpfoten stehen fest am Boden
 */
export interface Row { H: number[]; C: number[]; N: number[]; D: number[]; F: number[]; G?: number[]; B: number[]; E?: number[]; T: number[]; up: number; hold: [number, number]; /** wie viel Leibesfülle anhebt: Becken, Brust */ fat: [number, number]; /** um so viel fülliger wird der Leib, wenn sich Fell und Bauch zusammenschieben (Anteil) */ full?: number }
export const KUSCHEL_POSES: Record<CatPose, Row> = {
  stand: { H: [0, 0.2278, -0.09, 0, 0, 0], C: [0, 0.2253, 0.07, 0, 0, 0], N: [0, 0, 0], D: [0, 0, 0], F: [0.032, 0.00775, 0.145, 0, 0], B: [0.036, 0.01075, -0.05, 1.07, 0, 0.04, 0], T: [1.2, -0.2, 0.03, 0], up: 0.002, hold: [1, 1], fat: [0, 0] },
  sit: { full: 0.02, H: [0, 0.036, -0.056, -1.12, 0, 0], C: [0, 0.178, 0.024, -0.52, 0, 0], N: [-0.3, 0, 0], D: [0, 0, 0], F: [0.02, 0.00775, 0.1, 0, 0.06], B: [0.05, 0.01075, 0.066, 0.08, 0.16, 0.12, 0.8], T: [0.42, 0.01, 0.2, 0.12], up: 0.018, hold: [1, 1], fat: [0, 0] },
  loaf: { full: 0.02, H: [0, 0.072, -0.09, -0.06, 0, 0], C: [0, 0.076, 0.06, -0.08, 0, 0], N: [-0.1, 0, 0], D: [0, 0, 0], F: [0.024, 0.009, 0.226, 1.3, -0.3], B: [0.052, 0.01075, 0.01, 0.1, 0.2, 0.06, 0.2], T: [1.15, 0.02, 0.4, 0.45], up: 0.01, hold: [0, 0], fat: [0, 0] },
  sphinx: { full: 0.02, H: [0, 0.072, -0.095, -0.06, 0, 0], C: [0, 0.079, 0.052, -0.14, 0, 0], N: [-0.1, 0, 0], D: [0, 0, 0], F: [0.034, 0.00775, 0.235, 0, 0.05], B: [0.054, 0.01075, 0.004, 0.1, 0.25, 0.08, 0.2], T: [1.15, 0.02, 0.3, 0.3], up: 0.008, hold: [1, 0], fat: [0, 0] },
  side: { H: [-0.02, 0.054, -0.09, 0, 0.12, 1.38], C: [-0.02, 0.056, 0.064, -0.05, -0.12, 1.2], N: [-0.2, 0.1, 0.55], D: [0.02, 0.15, 0.12], F: [0.128, 0.03, 0.15, 0.75, 0.9], G: [0.152, 0.012, 0.095, 0.5, 1], B: [0.128, 0.026, -0.085, 0.35, 0.9, 0.1, 0.15], E: [0.15, 0.014, -0.13, 0.3, 1, 0.1, 0.1], T: [0.55, 0, 0.16, 0.1], up: 0.002, hold: [0, 0], fat: [0, 0] },
  curl: { full: 0.02, H: [0.012, 0.07, -0.072, 0.04, -0.85, 0.5], C: [-0.048, 0.074, 0.055, 0.05, 0.72, 0.42], N: [0.55, 1.45, 0.25], D: [-0.42, 2.1, 0.32], F: [0.044, 0.014, 0.07, 0.6, 1.9], G: [0.024, 0.012, 0.045, 0.5, 1.9], B: [0.068, 0.016, 0.02, 0.1, 0.5, 0.2, 0.7], E: [0.055, 0.012, 0.006, 0.1, 0.6, 0.2, 0.3], T: [0.6, 0.01, 0.54, 0.55], up: 0.006, hold: [0, 0], fat: [0, 0] },
  belly: { H: [-0.01, 0.068, -0.09, 0, 0.1, 2], C: [-0.01, 0.07, 0.064, -0.02, -0.15, 1.95], N: [0.1, 0.1, 1.5], D: [0.1, 0.2, 1.25], F: [0.075, 0.185, 0.125, 1.5, 0.6], G: [0.145, 0.125, 0.115, 1.4, 0.8], B: [0.09, 0.165, -0.085, 0.9, 0.6, 0.6, 0.3], E: [0.14, 0.075, -0.1, 0.5, 0.9, 0.2, 0.2], T: [0.5, 0, 0.16, 0.2], up: 0.002, hold: [0, 0], fat: [0, 0] },
  stretch: { H: [0, 0.232, -0.088, 0.36, 0, 0], C: [0, 0.13, 0.032, 0.12, 0, 0], N: [-0.34, 0, 0], D: [0.05, 0, 0], F: [0.034, 0.00775, 0.25, 0, 0.02], B: [0.036, 0.01075, -0.07, 1.2, 0, 0.1, 0.1], T: [-0.55, 0.2, 0.03, 0], up: -0.01, hold: [1, 1], fat: [0, 0] },
  arch: { H: [0, 0.226, -0.06, -0.5, 0, 0], C: [0, 0.22, 0.064, 0.42, 0, 0], N: [0.4, 0, 0], D: [-0.25, 0, 0], F: [0.028, 0.00775, 0.12, 0, 0.04], B: [0.032, 0.01075, -0.02, 1.2, 0, 0.1, 0.1], T: [-0.5, -0.24, 0.04, 0], up: 0.017, hold: [1, 1], fat: [0, 0] },
  long: { H: [0, 0.212, -0.052, 0.1, 0, 0], C: [0, 0.214, 0.108, -0.2, 0, 0], N: [-0.2, 0, 0], D: [-0.1, 0, 0], F: [0.03, 0.00775, 0.16, 0, 0.02], B: [0.032, 0.01075, -0.15, 0.62, 0, 0.1, 0.1], T: [0.5, -0.1, 0.02, 0], up: -0.006, hold: [1, 1], fat: [0, 0] },
  crouch: { full: 0.02, H: [0, 0.145, -0.09, 0.02, 0, 0], C: [0, 0.135, 0.066, 0.04, 0, 0], N: [0.35, 0, 0], D: [-0.2, 0, 0], F: [0.036, 0.00775, 0.14, 0, 0.05], B: [0.046, 0.01075, -0.03, 0.55, 0.1, 0.4, 0.5], T: [0.75, 0.04, 0.12, 0.1], up: 0.01, hold: [1, 1], fat: [0, 0] },
};
export const GIZMO_POSES: Record<CatPose, Row> = {
  stand: { H: [0, 0.2127, -0.09, 0, 0, 0], C: [0, 0.2077, 0.07, 0, 0, 0], N: [0, 0, 0], D: [0, 0, 0], F: [0.0295, 0.00665, 0.15, 0, 0], B: [0.041, 0.00965, -0.0575, 1.07, 0, 0.04, 0], T: [1.2, -0.2, 0.03, 0], up: 0.002, hold: [1, 1], fat: [0, 0] },
  sit: { full: 0.02, H: [0, 0.054, -0.056, -1.08, 0, 0], C: [0, 0.188, 0.028, -0.5, 0, 0], N: [-0.3, 0, 0], D: [0, 0, 0], F: [0.026, 0.00665, 0.112, 0, 0.06], B: [0.066, 0.00965, 0.066, 0.08, 0.2, 0.16, 0.8], T: [0.42, 0.01, 0.2, 0.12], up: 0.016, hold: [1, 1], fat: [0, 0] },
  loaf: { full: 0.02, H: [0, 0.104, -0.09, -0.04, 0, 0], C: [0, 0.102, 0.066, -0.06, 0, 0], N: [-0.1, 0, 0], D: [0, 0, 0], F: [0.032, 0.012, 0.196, 1.5, -0.45], B: [0.066, 0.00965, 0.006, 0.1, 0.22, 0.08, 0.2], T: [1.15, 0.02, 0.4, 0.45], up: 0.008, hold: [0, 0], fat: [0, 0] },
  sphinx: { full: 0.02, H: [0, 0.104, -0.095, -0.04, 0, 0], C: [0, 0.106, 0.06, -0.12, 0, 0], N: [-0.1, 0, 0], D: [0, 0, 0], F: [0.04, 0.00665, 0.236, 0, 0.05], B: [0.068, 0.00965, 0, 0.1, 0.27, 0.1, 0.2], T: [1.15, 0.02, 0.3, 0.3], up: 0.006, hold: [1, 0], fat: [0, 0] },
  side: { H: [-0.02, 0.07, -0.09, 0, 0.12, 1.36], C: [-0.02, 0.07, 0.066, -0.05, -0.12, 1.2], N: [-0.2, 0.1, 0.5], D: [0.02, 0.15, 0.12], F: [0.135, 0.036, 0.15, 0.75, 0.9], G: [0.156, 0.012, 0.095, 0.5, 1], B: [0.138, 0.032, -0.085, 0.35, 0.9, 0.1, 0.15], E: [0.158, 0.014, -0.13, 0.3, 1, 0.1, 0.1], T: [0.55, 0, 0.16, 0.1], up: 0.002, hold: [0, 0], fat: [0, 0] },
  curl: { full: 0.02, H: [0.012, 0.092, -0.074, 0.04, -0.8, 0.5], C: [-0.048, 0.094, 0.056, 0.05, 0.68, 0.42], N: [0.52, 1.3, 0.25], D: [-0.4, 1.95, 0.32], F: [0.056, 0.014, 0.076, 0.6, 1.9], G: [0.036, 0.012, 0.05, 0.5, 1.9], B: [0.084, 0.016, 0.022, 0.1, 0.5, 0.2, 0.7], E: [0.07, 0.012, 0.008, 0.1, 0.6, 0.2, 0.3], T: [0.6, 0.01, 0.54, 0.55], up: 0.006, hold: [0, 0], fat: [0, 0] },
  belly: { H: [-0.01, 0.07, -0.09, 0, 0.1, 2], C: [-0.01, 0.074, 0.066, -0.02, -0.15, 1.95], N: [0.1, 0.1, 1.4], D: [0.1, 0.2, 1.2], F: [0.08, 0.196, 0.125, 1.5, 0.6], G: [0.155, 0.135, 0.115, 1.4, 0.8], B: [0.1, 0.18, -0.085, 0.9, 0.6, 0.6, 0.3], E: [0.152, 0.085, -0.1, 0.5, 0.9, 0.2, 0.2], T: [0.5, 0, 0.16, 0.2], up: 0.002, hold: [0, 0], fat: [0, 0] },
  stretch: { H: [0, 0.217, -0.088, 0.3, 0, 0], C: [0, 0.142, 0.038, 0.1, 0, 0], N: [-0.34, 0, 0], D: [0.05, 0, 0], F: [0.036, 0.00665, 0.236, 0, 0.02], B: [0.041, 0.00965, -0.074, 1.2, 0, 0.1, 0.1], T: [-0.55, 0.2, 0.03, 0], up: -0.008, hold: [1, 1], fat: [0, 0] },
  arch: { H: [0, 0.212, -0.064, -0.42, 0, 0], C: [0, 0.206, 0.066, 0.36, 0, 0], N: [0.4, 0, 0], D: [-0.25, 0, 0], F: [0.029, 0.00665, 0.124, 0, 0.04], B: [0.039, 0.00965, -0.026, 1.2, 0, 0.1, 0.1], T: [-0.5, -0.24, 0.04, 0], up: 0.014, hold: [1, 1], fat: [0, 0] },
  long: { H: [0, 0.2, -0.056, 0.09, 0, 0], C: [0, 0.2, 0.1, -0.18, 0, 0], N: [-0.2, 0, 0], D: [-0.1, 0, 0], F: [0.03, 0.00665, 0.162, 0, 0.02], B: [0.038, 0.00965, -0.142, 0.62, 0, 0.1, 0.1], T: [0.5, -0.1, 0.02, 0], up: -0.005, hold: [1, 1], fat: [0, 0] },
  crouch: { full: 0.02, H: [0, 0.148, -0.09, 0.02, 0, 0], C: [0, 0.142, 0.066, 0.04, 0, 0], N: [0.35, 0, 0], D: [-0.2, 0, 0], F: [0.038, 0.00665, 0.146, 0, 0.05], B: [0.056, 0.00965, -0.036, 0.55, 0.12, 0.4, 0.5], T: [0.75, 0.04, 0.12, 0.1], up: 0.008, hold: [1, 1], fat: [0, 0] },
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
/** Zeile einer Haltung, `side` +1: Beine nach links */
export const rowOf = (f: CatFrame, p: CatPose, side: number) => { const k = p + side; let r = f.made.get(k); if (!r) f.made.set(k, (r = flat(f.poses[p], side))); return r; };

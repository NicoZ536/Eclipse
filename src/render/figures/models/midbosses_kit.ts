/** Gemeinsames der Zwischengegner: Bewegungsbausteine über den Fassungen aus anim/weight.ts, Federn, Kettenschlaufen, Augenlicht. */
import type { V3 } from '../core/rig';
import type { Paint, Sculpt, Skin } from '../core/sculpt';
import type { Key } from '../anim/pose';
import type { Move } from '../anim/strikes';
import { join } from '../anim/strikes';
import { C } from '../anim/pose';
import { links } from './enemies_b_bits';

export const PI = Math.PI, lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** Zerfall nach dem Tod: erst liegen, dann vergehen; die Simulation räumt nach 6 s auf */ export const DECAY: [number, number] = [2.9, 2.4];
export type Mv = Record<string, Move>;

const ramp = (x: number, a: number, b: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/**
 * Spannung und Nachschwung über einem Schlag. Vor dem Schlag steht der Leib nie still: Er zieht sich bis zuletzt weiter auf und zittert unter der Last; danach sackt er in die Knie, die Brust hebt und senkt sich schwer.
 * Die Berührung selbst (u um 1) bleibt unberührt, damit Waffe und Warnfläche genau zusammenfallen.
 */
export const strain = (k = 1): NonNullable<NonNullable<Move['o']>['add']> => (p, t, u) => {
  if (u < 0.98) { const w = ramp(u, 0.3, 0.97) * (1 - ramp(u, 0.94, 0.98)) * k, q = w * w * 0.012; p[C.hip + 1]! -= 0.05 * w; p[C.hip + 2]! -= 0.055 * w; p[C.spine]! -= 0.03 * w; p[C.chest]! -= 0.05 * w; p[C.head]! += 0.05 * w; p[C.chest + 2]! += q * Math.sin(t * 39); p[C.R]! += q * Math.sin(t * 47); p[C.R + 1]! += q * Math.sin(t * 43 + 1); p[C.L + 1]! += q * Math.sin(t * 41 + 2); return; }
  if (u < 1.35) return; const a = ramp(u, 1.35, 1.75) * (1 - ramp(u, 2.25, 2.95)) * k, b = Math.sin(t * 6.4); p[C.hip + 1]! -= (0.055 + 0.012 * b) * a; p[C.spine]! += 0.07 * a; p[C.chest]! += (0.03 - 0.05 * b) * a; p[C.head]! += (0.08 + 0.03 * b) * a; p[C.R + 1]! -= 0.05 * a; p[C.L + 1]! -= 0.06 * a;
};
/** Schlag aus Schlüsseln in der einfachen Zählung 0..1 Ausholen, 1..2 Wirkung, 2..3 Erholung */
export const blow = (...k: Key[][]): Move => ({ k: join(...k), o: { gaze: 0.4, blend: 0.16, add: strain() } });
/** Aus dem Tritt: schwankt auf dem Knie, ringt nach Luft, versucht einmal aufzustehen und sackt wieder ein */
export const reel = (k = 1): NonNullable<NonNullable<Move['o']>['add']> => (p, t, u) => {
  const w = ramp(u, 0.2, 0.4) * (1 - ramp(u, 0.86, 1)) * k; if (w <= 0) return; const up = ramp(u, 0.5, 0.62) * (1 - ramp(u, 0.65, 0.7)), b = Math.sin(t * 5.6);
  p[C.hip]! += 0.035 * Math.sin(t * 2.1) * w; p[C.hip + 1]! += (0.16 * up + 0.012 * b) * w; p[C.hipR + 2]! += 0.05 * Math.sin(t * 2.1 + 0.6) * w; p[C.spine]! -= 0.16 * up * w; p[C.spine + 2]! += 0.06 * Math.sin(t * 2.1 + 0.3) * w; p[C.chest]! += (0.05 * b - 0.12 * up) * w; p[C.head]! += (0.05 * b - 0.3 * up) * w; p[C.head + 1]! += 0.16 * Math.sin(t * 1.7) * w; p[C.head + 2]! += 0.1 * Math.sin(t * 2.3) * w; p[C.R + 1]! -= 0.1 * up * w;
};
/** Schwerer Körper schlägt auf: Zu den Zeiten `at` (s) federt er kurz nach */
export const thud = (at: readonly number[], k = 1): NonNullable<NonNullable<Move['o']>['add']> => (p, t) => { for (const a of at) { const q = t - a; if (q < 0 || q > 0.7) continue; const e = Math.exp(-7 * q) * Math.sin(q * 24) * k; p[C.hip + 1]! += 0.05 * e; p[C.chest]! -= 0.1 * e; p[C.spine]! -= 0.05 * e; p[C.head]! += 0.16 * e; p[C.R + 1]! += 0.05 * e; p[C.L + 1]! += 0.05 * e; } };
/** Zustand mit eigener Dauer: Auftritt, Wendung, Taumeln, Tod */
export const state = (dur: number, k: Key[], o: Move['o'] = {}): Move => ({ k, o: { phased: false, dur, fullBody: true, blend: 0.14, ...o } });
/** Tod; `land`: Zeiten in s, zu denen Knie und Leib aufschlagen */
export const death = (dur: number, k: Key[], land: readonly number[] = []) => ({ k, o: { phased: false, dur, fix: true, hold: true, fullBody: true, blend: 0.06, add: thud(land) } });

/** Ausfallschritt in den Schlag; `deep` = Tiefe, `k` = Weite */
export const lunge = (k = 1, deep = 0): Key[] => [
  { u: 0.55, hip: [-0.02, -0.12 - deep, -0.12 * k], fR: [-0.06, 0, -0.26, 0.12], fL: [0.05, 0.05, 0.08, -0.12] }, { u: 0.9, hip: [-0.03, -0.15 - deep, -0.17 * k], fR: [-0.06, 0, -0.28, 0.2], fL: [0.05, 0.1, 0.16, -0.25] },
  { u: 1.05, hip: [0.02, -0.18 - deep, 0.18 * k], fR: [-0.07, 0, -0.38, 0.55], fL: [0.06, 0, 0.4 * k] }, { u: 1.5, hip: [0.02, -0.2 - deep, 0.22 * k], fR: [-0.07, 0, -0.4, 0.62], fL: [0.06, 0, 0.4 * k] }, { u: 2.3, hip: [0.01, -0.14 - deep, 0.12 * k], fR: [-0.06, 0, -0.34, 0.35], fL: [0.05, 0, 0.36 * k] },
];
/** Breiter Stand für Rufe und Zauber */
export const wide = (deep = 0.1): Key[] => [{ u: 0.5, hip: [0, -deep * 1.5, -0.04], fR: [-0.12, 0, -0.16, 0.1], fL: [0.12, 0, 0.18] }, { u: 1.1, hip: [0, -deep, 0.03], fR: [-0.13, 0, -0.18, 0.14], fL: [0.13, 0, 0.2] }, { u: 2.2, hip: [0, -deep, 0.02], fR: [-0.12, 0, -0.16, 0.1], fL: [0.12, 0, 0.18] }];
/** Knie brechen ein, der Leib sackt nach: Beine und Hüfte für das Sterben im Knien */
export const kneel = (a: number, b: number): Key[] => [{ u: a, hip: [0.02, -0.12, -0.08], fR: [-0.08, 0, -0.26, 0.2], fL: [0.08, 0, 0.12] }, { u: b, hip: [0, -0.56, 0.02], fR: [-0.1, 0.02, -0.46, 1.3], fL: [0.12, 0, 0.26] }, { u: 1, hip: [0, -0.62, 0], fR: [-0.1, 0.02, -0.48, 1.35], fL: [0.12, 0, 0.26] }];
/** Zittern im Zustand: Stärke, von, bis (s) */
export const shake = (k: number, a: number, b: number): NonNullable<Move['o']>['add'] => (p, t) => { if (t < a || t > b) return; const e = Math.min(1, (t - a) * 6, (b - t) * 6) * k; p[9]! += Math.sin(t * 47) * e; p[10]! += Math.sin(t * 36 + 1) * e; p[12]! += Math.sin(t * 53) * e; };

/** Eine Feder als flaches Blatt: Kiel innen, Spitze außen */
export function feather(s: Sculpt, a: V3, dir: V3, len: number, w: number, p: Paint, skin: Skin, droop = 0.35) {
  const at = (t: number): V3 => [a[0] + dir[0] * len * t, a[1] + dir[1] * len * t - droop * len * t * t, a[2] + dir[2] * len * t]; s.horn([at(0), at(0.35), at(0.72), at(1)], w, p, { skin, seg: 4, steps: 4, flat: 0.34, taper: 0.7, crease: 40 });
}
/** Schlaufe aus Kettengliedern um eine Achse */
export const coil = (s: Sculpt, c: V3, rx: number, rz: number, n: number, size: number, p: Paint, skin: Skin, o: { tilt?: number; roll?: number; a0?: number; a1?: number; thick?: number } = {}) => {
  const pts: V3[] = []; for (let i = 0; i <= 14; i++) { const a = lerp(o.a0 ?? 0, o.a1 ?? 2 * PI, i / 14), x = Math.sin(a) * rx, z = Math.cos(a) * rz; pts.push([c[0] + x, c[1] + (o.tilt ?? 0) * z + (o.roll ?? 0) * x, c[2] + z]); } links(s, pts, n, size, p, skin, { thick: o.thick ?? size * 0.3 });
};

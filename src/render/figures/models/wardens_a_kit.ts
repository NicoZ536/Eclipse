/** Gemeinsames Werkzeug der ersten vier Türwärter: Rumpffläche, Dienstzeichen des Fürsten, Farben, Bewegungshelfer. */
import * as THREE from 'three';
import type { V3 } from '../core/rig';
import type { Paint, Sculpt, Skin } from '../core/sculpt';
import { C, type Key, type Pose } from '../anim/pose';
import type { BoneState } from '../anim/biped';
import { cloth, glow, leather, metal, stone } from '../parts/body';
import { PI, lerp, type Fn } from './bosses_b_parts';

export const raw = { raw: true, noise: 0.25 };
/** Eis jenes Winters: bei allen Wärtern gleich */
export const FROST: Paint = { c: '#aecfe2', c2: '#dcebf3', raw: true, noise: 0.12, stipple: true, glow: 0.12, ao: false }, COLD = glow('#8fdcff', 0.85, '#c9efff');
export const STEEL = metal('#8b949c', '#687480', { ...raw, metal: 0.45 }), STEELD = metal('#5f6973', '#464f5a', { ...raw, metal: 0.35 }), IRON = metal('#4a4c55', '#33353e', { ...raw, metal: 0.35 }), BRASS = metal('#b49a62', '#8a7448', { ...raw, metal: 0.5 }), GOLD = metal('#d9ae52', '#b58a3a', { ...raw, metal: 0.5, noise: 0.15 });
export const HIDE = leather('#7a6552', '#5d4c40', raw), HIDED = leather('#4f4238', '#3b312b', raw), WOOD = leather('#a3825c', '#80633f', { ...raw, noise: 0.35 }), LINEN = cloth('#d9cdb2', '#bfb193', raw);
/** Müllerstein und Kalk */ export const FLOUR = stone('#ece5d3', '#d8cfba', { raw: true, noise: 0.08 });

/** Rumpffläche aus Zeilen [Höhe t, halbe Breite, vorn, hinten], t = 0 Hüfte … 1 Schulter; (Azimut ab vorn nach +X, t, Zuwachs) → Punkt */
export type Trunk = (a: number, t: number, g?: number) => V3;
export function trunkOf(Y: (t: number) => number, T: readonly (readonly [number, number, number, number])[], e = 0.88): Trunk {
  return (a, t, g = 0) => { let i = 0; while (i < T.length - 2 && t > T[i + 1]![0]) i++; const p = T[i]!, q = T[i + 1]!, k = Math.min(1, Math.max(0, (t - p[0]) / (q[0] - p[0]))), s = k * k * (3 - 2 * k), sa = Math.sin(a), ca = Math.cos(a); return [Math.sign(sa) * Math.abs(sa) ** e * (lerp(p[1], q[1], s) + g), Y(t), Math.sign(ca) * Math.abs(ca) ** e * ((ca > 0 ? lerp(p[2], q[2], s) : lerp(p[3], q[3], s)) + g)]; };
}
/** Dieselben Zeilen als geschlossener Leib */
export function hull(s: Sculpt, Y: (t: number) => number, T: readonly (readonly [number, number, number, number])[], p: Paint, skin: Skin, o: { seg?: number; folds?: number } = {}) { const f = o.folds ?? 0.2; s.loft(T.map(([t, x, z, b]) => ({ p: [0, Y(t), 0] as V3, r: [x, z] as [number, number], back: b, n: 2.25 })), p, { skin, seg: o.seg ?? 18, flat: true, caps: 'end', crease: 50, hatch: 0.1, shade: (a) => 0.92 + f * Math.abs(Math.sin(a * 7)) }); }
/** Zackenkrone der Burg, das Zeichen aller Dienstleute des Fürsten: Band mit drei Spitzen auf einer Fläche um (u, v) */
export const crownMark = (s: Sculpt, f: Fn, c: [number, number], r: [number, number], p: Paint, skin: Skin, from: V3, thick = 0.04) => s.plate((u, v) => { const x = u * 2 - 1, z = Math.abs(((u * 2.5 + 0.25) % 1) * 2 - 1); return f(c[0] + x * r[0], c[1] - r[1] * (1 - v) * (0.3 + 0.7 * (1 - z)) + 0.3 * r[1] * v); }, p, { skin, nu: 10, nv: 1, trim: 0.1, from, thick, raise: 0.002, noOcc: true });
/** Ring um eine senkrechte Achse aus [Höhe, x, z]-Zeilen */
export const band = (s: Sculpt, c: V3, rows: readonly (readonly [number, number, number])[], p: Paint, skin: Skin, seg = 18, caps: boolean | 'start' | 'end' = false) => s.loft(rows.map(([y, x, z]) => ({ p: [c[0], c[1] + y, c[2]] as V3, r: [x, z] as [number, number] })), p, { skin, seg, flat: true, crease: 32, caps });
/** Kettenglied längs +Z um den lokalen Ursprung */
export const link = (s: Sculpt, r: number, l: number, w: number, p: Paint, skin: Skin, roll = 0) => s.at([0, 0, 0], [0, 0, roll], 1, () => s.tube(Array.from({ length: 9 }, (_, k): V3 => { const a = (k / 8) * 2 * PI; return [Math.sin(a) * r, 0, Math.cos(a) * l]; }), w, p, { skin, seg: 4, steps: 8, caps: false, noOcc: true }));

// ---------------------------------------------------------------- Bewegung
export const TWO = { two: 1 } as const, hit = { strike: true, fullBody: true, gaze: 0.7, blend: 0.2 } as const, whole = { fullBody: true, blend: 0.18 } as const;
/** Waffenrichtungen stehen in den Bewegungen so, wie man sie sieht (−Y = Boden); die Pose rechnet im Brustsystem, darum wird die Beugung herausgedreht */
export const seen = (keys: Key[]): Key[] => { const bow = { hipR: 0, spine: 0, chest: 0 }; return keys.map((k) => { for (const n of ['hipR', 'spine', 'chest'] as const) if (k[n]) bow[n] = k[n]![0]; const p = bow.hipR + bow.spine + bow.chest, c = Math.cos(p), s = Math.sin(p), t = ([x, y, z]: V3): V3 => [x, y * c + z * s, z * c - y * s]; return { ...k, ...(k.dR ? { dR: t(k.dR) } : {}), ...(k.dL ? { dL: t(k.dL) } : {}) }; }); };
/** Nachzittern des Leibs nach einem harten Aufprall */
export const jar = (amp: number, from = 1.06) => (p: Pose, _t: number, u: number) => { if (u < from || u > from + 1) return; const k = amp * Math.exp(-(u - from) * 5) * Math.min(1, (u - from) * 30); /* setzt weich ein, sonst springt der Kopf */ p[C.chest]! += Math.sin(u * 60) * k; p[C.head]! += Math.sin(u * 66 + 1) * k; p[C.R + 1]! += Math.sin(u * 71) * k * 0.6; };
/** schwerer Atem im Halt */
export const pant = (p: Pose, t: number, k: number, f = 3.1) => { const b = Math.sin(t * f); p[C.chest]! += 0.07 * b * k; p[C.spine]! += 0.025 * b * k; p[C.head]! += 0.05 * Math.sin(t * f - 0.8) * k; p[C.L + 1]! += 0.03 * b * k; };
/** Zittern des Leibs zwischen zwei Clipzeiten */
export const shiver = (amp: number, a: number, b: number, f = 37) => (p: Pose, t: number, u: number) => { if (u > a && u < b) { p[C.chest]! += Math.sin(t * f) * amp; p[C.head]! += Math.sin(t * f * 1.13) * amp * 1.4; } };
export const ramp = (u: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (u - a) / (b - a))); return t * t * (3 - 2 * t); };

const x3 = new THREE.Vector3(), z3 = new THREE.Vector3();
/** Lage aus Längsachse +Z und ungefährer Oberseite +Y */
const M4 = new THREE.Matrix4(), y3 = new THREE.Vector3();
export function aimQ(z: THREE.Vector3, up: THREE.Vector3, out: THREE.Quaternion) { z3.copy(z).normalize(); x3.crossVectors(up, z3); if (x3.lengthSq() < 1e-6) x3.set(1, 0, 0); x3.normalize(); return out.setFromRotationMatrix(M4.makeBasis(x3, y3.crossVectors(z3, x3), z3)); }
/** Abgesprungenes Teil: fliegt in Richtung d, dreht sich und verschwindet; liefert falsch, sobald es fort ist */
export function fling(S: BoneState, i: number, d: V3, f: number, spin = 5): boolean { if (f <= 0) { S.s[i] = 1; return true; } if (f > 0.75) return false; const q = S.q[i]!, v = new THREE.Vector3(d[0] * f * 2, d[1] * f * 2 - 3.4 * f * f, d[2] * f * 2).applyQuaternion(q); S.p[i]!.add(v); q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(d[2] * f * spin, 0, -d[0] * f * spin))); S.s[i] = 1 - 0.4 * (f / 0.75); return true; }

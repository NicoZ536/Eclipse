/** Werkzeug der vier Bosse des Nebelmeers: Farben (nasses Holz, Schiefergrün, Tau, Salz), Salzkristalle, Tang, Netz, Laterne, Nebelfahnen, leuchtender Blick und das gemeinsame Taumeln und Sterben. */
import * as THREE from 'three';
import { B, type Rig, type V3 } from '../core/rig';
import { curve, type Paint, type Ring, type Sculpt, type Skin } from '../core/sculpt';
import type { BoneState } from '../anim/biped';
import type { Capsule } from '../anim/chains';
import type { Key } from '../anim/pose';
import type { ClipSet } from '../anim/clips';
import { cloth, glow, leather, metal } from '../parts/body';
import { chainSkin } from '../parts/gear';
import { PI, hash, lerp, type Fn } from './bosses_b_parts';
import { shard } from './enemies_d_glacier';
import { pant, ramp, ring, seen } from './wardens_b_kit';

export const raw = { raw: true, noise: 0.25 };
export const SLATE = cloth('#6d8a7f', '#526e66', raw), SLATED = cloth('#48605a', '#374a47', raw), SEA = cloth('#6f8f86', '#557069', raw), WOOL = cloth('#8f9a91', '#717d76', raw), CANVAS = cloth('#cfc7ae', '#aaa389', { raw: true, noise: 0.3 }), LINEN = cloth('#ddd6c2', '#bdb6a0', raw);
export const HIDE = leather('#6a5342', '#4d3d33', raw), HIDED = leather('#46392f', '#342b26', raw), WOOD = leather('#94785a', '#705a43', { ...raw, noise: 0.35 }), WOODW = leather('#b9b09b', '#918876', { ...raw, noise: 0.4 }), WOODD = leather('#5d4a3a', '#46382e', { ...raw, noise: 0.35 }), ROPE = leather('#c6b084', '#a08a60', { ...raw, noise: 0.35 }), ROPED = leather('#8f8262', '#6e644c', { ...raw, noise: 0.3 });
export const STEEL = metal('#a3b0b3', '#7a878c', { ...raw, metal: 0.45 }), STEELD = metal('#66757a', '#4b585e', { ...raw, metal: 0.35 }), LEAD = metal('#8b979c', '#667278', { ...raw, metal: 0.3 }), VERDIGRIS = metal('#7ea595', '#587b6e', { ...raw, metal: 0.3 }), BRASS = metal('#bf9f5c', '#8f7643', { ...raw, metal: 0.5 }), IRON = metal('#525c61', '#3b4348', { ...raw, metal: 0.35 });
/** Salzkruste: punktiert, nie reinweiß */ export const SALT: Paint = { c: '#dfe3da', c2: '#c3cdc8', raw: true, noise: 0.14, stipple: true, glow: 0.12, ao: false };
export const KELP = leather('#8b9a55', '#667744', { ...raw, noise: 0.3 }), KELPD = leather('#667a4c', '#4c5f3c', raw), MUSSEL: Paint = { c: '#4a5a6b', c2: '#7f93a0', raw: true, noise: 0.15 }, BARNACLE: Paint = { c: '#c9c6b4', c2: '#a7a796', raw: true, noise: 0.2, stipple: true };
export const FIRE = glow('#ffb04e', 0.88, '#ffd98e'), HEART = glow('#ffe7b0', 1, '#fff2d2'), GAZE = glow('#ffe2a4', 1);
/** Nebel als gestochene Wolke: hell, matt, ohne Tuscherand */ export const FOG: Paint = { c: '#aebfbc', c2: '#cbd7d2', raw: true, noise: 0.12, glow: 0.42, ao: false };
export const DARK: Paint = { c: '#1f2424', raw: true, noise: 0.05, ao: false };

// ---------------------------------------------------------------- Bewuchs
/** Salz wächst in Büscheln kantiger Kristalle; `out` = Richtung nach außen */
export function salt(s: Sculpt, p: V3, out: V3, size: number, skin: Skin, n = 4, seed = 1) { for (let i = 0; i < n; i++) { const a = i * 2.4 + seed, k = i ? 0.55 + 0.35 * hash(i + seed * 3) : 1, d = i ? 0.55 : 0.1, o: V3 = [out[0] + Math.cos(a) * d, out[1] + Math.sin(a * 1.3) * d, out[2] + Math.sin(a) * d]; shard(s, [p[0] + Math.cos(a) * size * 0.3 * (i ? 1 : 0), p[1], p[2] + Math.sin(a) * size * 0.3 * (i ? 1 : 0)], o, size * k, [size * 0.27 * k, size * 0.23 * k], SALT, skin, { seed: seed + i, sides: 5, tip: 0.4 }); } }
/** Tangband: gewellter Riemen entlang einer Kurve, zur Spitze schmal; `side` = Breitenrichtung */
export function kelp(s: Sculpt, pts: V3[], w: number, p: Paint, skin: Skin, side: V3 = [1, 0, 0]) {
  s.cloth((u, v) => { const c = curve(pts, v), x = u * 2 - 1, q = w * (0.55 + 0.45 * Math.sin(Math.min(1, v * 1.5) * PI * 0.5)) * (1 - v ** 3) + 0.004, y = 0.4 * w * Math.sin(v * 17 + x * 1.6) * Math.abs(x); return [c[0] + side[0] * q * x + side[2] * y, c[1] + side[1] * q * x, c[2] + side[2] * q * x - side[0] * y]; }, p, { skin, nu: 3, nv: 5, thick: 0.008, noOcc: true, crease: 70, hatch: 0, shade: (u) => 1.1 - 0.45 * Math.exp(-(((u - 0.5) / 0.12) ** 2)) });
}
/** Seepocke: offener kleiner Kegel */
export const barnacle = (s: Sculpt, p: V3, rot: V3, r: number, skin: Skin) => s.at(p, rot, 1, () => { ring(s, [0, 0, 0], [[-0.2 * r, r], [r * 0.9, r * 0.62], [r * 0.95, r * 0.4]], BARNACLE, skin, { seg: 6, crease: 25 }); ring(s, [0, r * 0.6, 0], [[0, r * 0.45], [0.01, 0.002]], DARK, skin, { seg: 5, caps: 'end' }); });

// ---------------------------------------------------------------- Netz, Blei, Kork
/** Maschen über einer Fläche: zwei Scharen schräger Stränge; `n` je Schar, `slant` = seitlicher Weg eines Strangs */
export function mesh(s: Sculpt, fn: Fn, n: number, r: number, p: Paint, skin: Skin, slant = 0.34, rows = 7) {
  const sk = typeof skin === 'function' ? skin : null; for (const g of [1, -1]) for (let i = 0; i < n; i++) { const a = g > 0 ? lerp(0, 1 - slant, i / (n - 1)) : lerp(1, slant, i / (n - 1)), U = (t: number) => Math.min(1, Math.max(0, a + g * slant * t));
    s.loft(Array.from({ length: rows }, (_, j): Ring => { const t = j / (rows - 1); return { p: fn(U(t), t), r, v: t }; }), p, { skin: sk ? (x, y, z, _u, v) => sk(x, y, z, U(v), v) : skin, seg: 4, caps: true, noOcc: true }); }
}
/** Zusammengeraffter Netzwulst entlang einer Kurve: dunkler Kern, darüber schräg gekreuzte helle Maschen; `up` = Seite, auf der die Maschen gezählt werden */
export function netRoll(s: Sculpt, pts: V3[], r: number, skin: Skin, o: { core?: Paint; net?: Paint; turns?: number; ph?: number; cord?: number } = {}) {
  const ph = o.ph ?? 0, T = o.turns ?? 1.6, R = (t: number) => r * (1 + 0.12 * Math.sin(t * 21 + ph * 5)), side = new THREE.Vector3(), up = new THREE.Vector3(), dir = new THREE.Vector3(); s.tube(pts, (t) => R(t), o.core ?? ROPED, { skin, seg: 7, steps: 9, hatch: 0.8, crease: 70 });
  const on = (t: number, a: number): V3 => { const p = curve(pts, t), q = curve(pts, Math.min(1, t + 0.03)), b = curve(pts, Math.max(0, t - 0.03)); dir.set(q[0] - b[0], q[1] - b[1], q[2] - b[2]).normalize(); side.set(1, 0, 0).addScaledVector(dir, -dir.x).normalize(); up.crossVectors(dir, side); const k = R(t) * 1.06, c = Math.cos(a) * k, d = Math.sin(a) * k; return [p[0] + side.x * c + up.x * d, p[1] + side.y * c + up.y * d, p[2] + side.z * c + up.z * d]; };
  for (const g of [1, -1]) for (let i = 0; i < (r > 0.08 ? 4 : 3); i++) { const a = (i / (r > 0.08 ? 4 : 3)) * 2 * PI + ph, n = r > 0.06 ? 11 : 7; s.loft(Array.from({ length: n + 1 }, (_, j): Ring => ({ p: on(j / n, a + (g * T * 2 * PI * j) / n), r: o.cord ?? 0.014 })), o.net ?? ROPE, { skin, seg: 3, caps: false, noOcc: true, hatch: 0.9 }); }
}
/** Bleigewicht: Tropfen mit Öse, hängt mit der Öse in p */
export const lead = (s: Sculpt, p: V3, k: number, skin: Skin, paint: Paint = LEAD) => { ring(s, p, [[-0.235 * k, 0.012 * k], [-0.215 * k, 0.055 * k], [-0.15 * k, 0.078 * k], [-0.06 * k, 0.045 * k], [-0.02 * k, 0.03 * k], [0, 0.012 * k]], paint, skin, { seg: 6, caps: true, crease: 34 }); s.tube(Array.from({ length: 6 }, (_, i): V3 => { const a = (i / 5) * 2 * PI; return [p[0] + Math.sin(a) * 0.026 * k, p[1] + 0.012 * k + Math.cos(a) * 0.026 * k, p[2]]; }), 0.009 * k, IRON, { skin, seg: 3, steps: 5, caps: false, noOcc: true }); };
/** Korkschwimmer auf einer Leine */
export const cork = (s: Sculpt, p: V3, k: number, skin: Skin) => ring(s, p, [[-0.05 * k, 0.03 * k], [-0.042 * k, 0.05 * k], [0.042 * k, 0.05 * k], [0.05 * k, 0.03 * k]], WOODW, skin, { seg: 7, caps: true });
/** Tau als gedrehter Strang entlang einer Kurve */
export const rope = (s: Sculpt, pts: V3[], r: number, skin: Skin, p: Paint = ROPE, steps = pts.length * 3) => s.tube(pts, (t) => r * (1 + 0.12 * Math.sin(t * steps * 2.6)), p, { skin, seg: 6, steps, hatch: 0.9, crease: 60, noOcc: r < 0.03 });

// ---------------------------------------------------------------- Laterne
/** Schiffslaterne, hängt mit dem Bügel im Ursprung; `fire` = Knochen des Lichts */
export function shipLamp(s: Sculpt, k: number, skin: Skin, fire: Skin, frame: Paint = BRASS) {
  s.tube(Array.from({ length: 9 }, (_, i): V3 => { const a = lerp(-1.9, 1.9, i / 8); return [Math.sin(a) * 0.075 * k, (-0.075 + Math.cos(a) * 0.075) * k, 0]; }), 0.011 * k, IRON, { skin, seg: 5, steps: 8, noOcc: true });
  ring(s, [0, -0.1 * k, 0], [[-0.07 * k, 0.135 * k], [-0.055 * k, 0.15 * k], [-0.03 * k, 0.115 * k], [0.005 * k, 0.05 * k], [0.03 * k, 0.045 * k], [0.035 * k, 0.02 * k]], frame, skin, { seg: 9, caps: true, crease: 28 }); ring(s, [0, -0.44 * k, 0], [[-0.05 * k, 0.12 * k], [-0.03 * k, 0.15 * k], [0.01 * k, 0.15 * k], [0.025 * k, 0.12 * k]], frame, skin, { seg: 9, caps: true, crease: 28 });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * PI + 0.3; s.tube([[-0.42, 0.118], [-0.29, 0.14], [-0.16, 0.12]].map(([y, r]): V3 => [Math.sin(a) * r! * k, y! * k, Math.cos(a) * r! * k]), 0.012 * k, frame, { skin, seg: 4, steps: 3, noOcc: true }); }
  s.loft([[-0.42, 0.085], [-0.36, 0.112], [-0.29, 0.118], [-0.22, 0.108], [-0.165, 0.08]].map(([y, r]): Ring => ({ p: [0, y! * k, 0], r: r! * k })), FIRE, { skin: fire, seg: 9, flat: true, caps: true, noOcc: true, line: false }); s.ball([0, -0.31 * k, 0.05 * k], [0.05 * k, 0.085 * k, 0.075 * k], HEART, { skin: fire, seg: 7, rows: 5, noOcc: true, line: false });
}
/** Flammenzunge ab p nach oben */
export const tongue = (s: Sculpt, p: V3, h: number, r: number, skin: Skin, lean = 0) => s.loft(Array.from({ length: 6 }, (_, i): Ring => { const t = i / 5; return { p: [p[0] + lean * h * t * t + 0.18 * r * Math.sin(t * 6), p[1] + h * t, p[2]], r: r * Math.sin(PI * (0.16 + 0.84 * t)) ** 0.9 + 0.002 }; }), FIRE, { skin, seg: 6, caps: true, noOcc: true, line: false });

// ---------------------------------------------------------------- Nebel
/** Nebelbank: liegendes Band aus runden Ballen, zu beiden Enden hin auslaufend; `n` = Zahl der Ballen */
export const mist = (s: Sculpt, pts: V3[], r: number, skin: Skin, n = 5, flat = 0.62) => { const N = n * 4; s.loft(Array.from({ length: N + 1 }, (_, i): Ring => { const t = i / N, env = Math.sin(PI * (0.03 + 0.94 * t)) ** 0.75, ball = 0.68 + 0.42 * Math.abs(Math.sin(t * n * PI)) ** 0.7 * (0.75 + 0.25 * Math.sin(t * 23 + pts[0]![0] * 9)), q = r * env * ball; return { p: curve(pts, t), r: [q, q * flat], v: t }; }), FOG, { skin, seg: 6, caps: true, crease: 85, noOcc: true, line: false, hatch: 0, shade: (a, v) => 0.94 + 0.1 * Math.sin(a) + 0.08 * Math.abs(Math.sin(v * n * PI)) }); };

// ---------------------------------------------------------------- Kleid
export interface Tails { y0: number; y1: number; r0: [number, number]; r1: [number, number]; az: [number, number]; /** Falten und ihre Tiefe */ n?: number; deep?: number; back?: number }
/** Mantelschöße auf den Ketten aus `skirtChains` (gleiche Maße); liefert Fläche und Gewichte für Flicken und Borten */
export function coatTails(s: Sculpt, rig: Rig, names: string[], c: Tails, p: Paint, o: { edge?: Paint; hem?: Paint; hemW?: number; wear?: number; nu?: number; nv?: number; rise?: (a: number) => number }): { fn: Fn; skin: Skin } {
  const skin = chainSkin(rig, names), n = c.n ?? 8, d = c.deep ?? 0.08, fold = (a: number) => Math.sin(a * n) * 0.6 + Math.sin(a * n * 0.62 + 1) * 0.4, fn: Fn = (u, v) => { const a = lerp(c.az[0], c.az[1], u), f = 1 + d * v * fold(a), b = (c.back ?? 0) * v * v * Math.max(0, -Math.cos(a)); return [Math.sin(a) * lerp(c.r0[0], c.r1[0], v ** 0.8) * f, lerp(c.y0, c.y1 + (o.rise?.(a) ?? 0), v), Math.cos(a) * (lerp(c.r0[1], c.r1[1], v ** 0.8) * f + b)]; };
  s.cloth(fn, p, { skin, nu: o.nu ?? 24, nv: o.nv ?? 7, from: [0, (c.y0 + c.y1) / 2, 0], thick: 0.022, crease: 62, hatch: 0.05, wear: o.wear ?? 0, ...(o.edge ? { edge: o.edge, edgeW: 0.03 } : {}), ...(o.hem ? { hem: o.hem, hemW: o.hemW ?? 0.08 } : {}), shade: (u, v) => 1 + 0.26 * v * fold(lerp(c.az[0], c.az[1], u)) }); return { fn, skin };
}
/** Rückenrichtung einer Schneidwaffe entlang `d`, damit die Schneide im Schwung vorangeht: `flat` = waagerechter Hieb von rechts nach links, sonst Hieb von oben nach vorn */
export function backOf(d: THREE.Vector3, flat: boolean, out: V3) { if (flat) { out[0] = -d.z; out[1] = 0.12; out[2] = d.x; } else { out[0] = 0; out[1] = d.z; out[2] = -d.y; } return out; }
/** Leuchtender Blick: zwei schmale Lichter über den Augen an einem eigenen Knochen; `at` = Augenmitte links */
export const gaze = (s: Sculpt, at: V3, r: V3, skin: Skin, p: Paint = GAZE) => { for (const g of [1, -1]) s.ball([at[0] * g, at[1], at[2]], r, p, { skin, seg: 7, rows: 4, noOcc: true, line: false }); };

// ---------------------------------------------------------------- Bewegung
/** Körper unter einem langen Mantel: Knie, Waden und Stiefel dicker, damit der Rücken ihnen ausweicht, bevor sie hindurchstoßen */
export const coatCaps = (rig: Rig, leg = 0.15): Capsule[] => { const k = rig.body.shW / 0.205; return [{ a: B.hips, b: B.chest, r: 0.12 * k }, { a: B.chest, b: B.neck, r: 0.13 * k }, ...([[B.legL, B.shinL, B.footL, B.toeL], [B.legR, B.shinR, B.footR, B.toeR]] as const).flatMap(([a, b, c, d]) => [{ a, b, r: leg }, { a: b, b: c, r: leg }, { a: c, b: d, r: leg * 0.8 }])]; };
/** Taumeln (auf ein Knie, mit Versuchen hochzukommen) und Sterben aus einer knienden Haltung */
export function knelt(KNEEL: Omit<Key, 'u'>, o: { fling?: V3; dFling?: V3; L?: V3; stagger?: number; death?: number; /** so weit tritt der rechte Fuß zurück; unter langen Mänteln weniger, sonst stößt er hindurch */ step?: number } = {}): Pick<ClipSet, 'stagger' | 'death'> {
  const back: Key = { u: 0.1, hip: [0.05, -0.08, -0.22], hipR: [-0.28, 0.2, 0.05], spine: [-0.22, 0.14, 0.06], chest: [-0.26, 0.18, 0.1], head: [0.42, -0.2, 0.1], R: o.fling ?? [-0.72, 0.05, 0.32], dR: o.dFling ?? [-0.4, 0.6, 0.6], L: [0.86, 0.12, 0.12], two: 0, fR: [-0.1, 0, o.step ?? -0.44, 0.3], fL: [0.12, 0.08, 0.16, -0.28] }, hip = KNEEL.hip!;
  return {
    stagger: { o: { phased: false, dur: o.stagger ?? 1.2, fix: true, hold: true, fullBody: true, blend: 0.06, add: (p, t) => { pant(p, t, Math.min(1, Math.max(0, t - 0.7) * 1.6)); for (const s of [1.8, 3.2]) { const j = (t - s) / 0.95; if (j > 0 && j < 1) { const k = Math.sin(j * PI) ** 1.4; p[1]! += 0.2 * k; p[12]! -= 0.36 * k; p[9]! += Math.sin(t * 41) * 0.025 * k; p[22]! += 0.2 * k; } } } }, k: seen([back, { ...KNEEL, u: 0.42, hip: [hip[0], hip[1] * 0.62, hip[2]], two: 0, L: [0.34, -0.2, 0.6] }, { ...KNEEL, u: 0.74, hip: [hip[0], hip[1] - 0.05, hip[2]] }, { ...KNEEL, u: 1 }]) },
    death: { o: { phased: false, dur: o.death ?? 3.3, fix: true, hold: true, fullBody: true, blend: 0.08, add: (p, t) => pant(p, t * 0.7, Math.max(0, 1 - t / 2.4)) }, k: seen([{ ...back, u: 0.06 }, { ...KNEEL, u: 0.25 }, { ...KNEEL, u: 0.42, spine: [0.2, 0, 0.02], chest: [0.1, 0, 0.04], head: [-0.16, 0.5, 0.04], L: o.L ?? [0.46, -0.8, 0.3] }, { ...KNEEL, u: 0.62, spine: [0.2, 0, 0.02], chest: [0.1, 0, 0.04], head: [-0.18, 0.55, 0.04], L: o.L ?? [0.46, -0.82, 0.3] }, { ...KNEEL, u: 0.86, hip: [hip[0], hip[1] - 0.06, hip[2]], spine: [0.4, 0, 0.05], chest: [0.4, 0, 0.09], head: [0.58, 0.12, 0.16], L: o.L ?? [0.44, -0.82, 0.3] }, { ...KNEEL, u: 1, hip: [hip[0], hip[1] - 0.07, hip[2]], spine: [0.42, 0, 0.05], chest: [0.43, 0, 0.1], head: [0.66, 0.12, 0.18], L: o.L ?? [0.44, -0.82, 0.3] }]) },
  };
}
const v3 = new THREE.Vector3(), q3 = new THREE.Quaternion(), e3 = new THREE.Euler(0, 0, 0, 'YXZ');
/** Nebelfahne am Ort halten, wogen lassen und nach ihrer Stärke wachsen lassen */
export function drift(S: BoneState, i: number, host: number, t: number, k: number, ph: number, amp = 0.05) { if (k < 0.03) { S.p[i]!.copy(S.p[host]!); S.s[i] = 0.001; return; } S.p[i]!.add(v3.set(Math.sin(t * 0.9 + ph) * amp, Math.sin(t * 1.3 + ph * 2) * amp * 0.6, Math.cos(t * 0.7 + ph) * amp)); S.q[i]!.multiply(q3.setFromEuler(e3.set(0.1 * Math.sin(t * 0.8 + ph), 0.22 * Math.sin(t * 0.5 + ph), 0.09 * Math.sin(t * 1.1 + ph)))); S.s[i] = k * (1 + 0.07 * Math.sin(t * 1.7 + ph)); }
/** Lichtstärke des Blicks: glimmt, flackert beim Taumeln, erlischt im Tod */
export const lit = (clip: string, u: number, t: number, base: number) => (clip === 'death' ? base * (1 - ramp(u, 0.5, 0.85)) : clip === 'stagger' ? base * (0.5 + 0.3 * Math.sin(t * 23) * Math.sin(t * 9.1)) : base * (1 + 0.06 * Math.sin(t * 2.7)));

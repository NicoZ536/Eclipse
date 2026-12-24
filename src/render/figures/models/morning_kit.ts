/** Gemeinsames der Figuren aus dem Land im Morgen: Farben (Leinen, Wachs, altes Holz, Stroh, Livree), helle Totenmaske, hängende Tuchbahnen auf starren Knochen, Flammen und Rauch. */
import * as THREE from 'three';
import type { Rig, V3 } from '../core/rig';
import type { Paint, Sculpt, Skin } from '../core/sculpt';
import type { BoneState } from '../anim/biped';
import type { ExtraCtx } from '../model';
import { bone, cloth, glow, leather, metal, skin, stone } from '../parts/body';
import { PI, VOID, bump, clamp01, lerp, type Surf } from './enemies_a_util';

const raw = { raw: true, noise: 0.22 };
export const MORNING = {
  linen: cloth('#e2d8bf', '#c9bb9b', { ...raw, noise: 0.14 }), linenD: cloth('#b3a689', '#94876c', raw), sheet: cloth('#ebe2cc', '#cfc2a4', { raw: true, noise: 0.1, glow: 0.08 }),
  wax: { c: '#efe4c4', c2: '#d8c79c', raw: true, noise: 0.06, stipple: true, glow: 0.22, ao: false } as Paint, wick: { c: '#241d28', noise: 0.1, raw: true, ao: false } as Paint,
  wood: leather('#8a6d4e', '#6a5140', { ...raw, noise: 0.35 }), woodL: leather('#b0906a', '#8f7252', { ...raw, noise: 0.3 }), woodD: leather('#5b4838', '#443630', { ...raw, noise: 0.3 }), sage: leather('#93a58d', '#728874', { ...raw, noise: 0.3 }), sageL: leather('#b9c6ab', '#9aac92', { ...raw, noise: 0.2 }),
  straw: cloth('#d3b264', '#a98645', { ...raw, noise: 0.3 }), strawL: cloth('#ead08a', '#cbaa5e', { ...raw, noise: 0.2 }), strawD: cloth('#93743f', '#735a35', raw),
  livery: cloth('#5a6b8d', '#455372', raw), liveryL: cloth('#8193b0', undefined, raw), plum: cloth('#6a5a78', '#51465f', raw), plumD: cloth('#463d56', '#352f45', raw), night: cloth('#3a3850', '#2a2939', raw),
  brass: metal('#cfa552', '#9a7738', { ...raw, metal: 0.5, noise: 0.14 }), iron: metal('#6a6d7a', '#4c4f5c', { ...raw, metal: 0.35 }), ironL: metal('#9ea3ae', '#787d8b', { ...raw, metal: 0.4 }), hide: leather('#6b5747', '#4f4037', raw), shoe: leather('#3f3743', '#2f2a34', raw),
  mask: bone('#f3ebd5', '#d9d0b8', { raw: true, noise: 0.05, stipple: true, glow: 0.3, ao: false }), flesh: skin('#a093ae', '#776a8c', { raw: true }), fleshL: skin('#c3b9cc', '#978aa8', { raw: true }),
  eye: glow('#ffd58a', 0.95), smoke: { c: '#aaa3b2', c2: '#d2ccd4', raw: true, noise: 0.06, ao: false, glow: 0.3 } as Paint, fur: stone('#a79a94', '#7b6f78', raw),
};

export interface MaskOpt { w: number; h: number; /** Tiefe der Wölbung */ d?: number; /** Breite von Stirn, Wange, Kinn als Anteil */ brow?: number; jaw?: number; chin?: number; /** Lage und Größe der Augenhöhle: seitlich, hoch (Anteil), Halbachsen */ eye?: [number, number, number, number]; /** Neigung der Augen: + = traurig */ tilt?: number; mouth?: 'none' | 'slit' | 'o' | 'frown' | 'smile'; paint?: Paint; trim?: Paint; lamp?: Paint | null; lampR?: number; skin?: Skin; nose?: number; from?: V3; nu?: number; nv?: number }
/** Helle Totenmaske um c, Blick +Z: glatte Schale mit dunklen Höhlen und einem kleinen Licht darin. Der Lesepunkt jeder Figur. */
export function mask(s: Sculpt, c: V3, o: MaskOpt): Surf {
  const sk = o.skin ?? 'head', d = o.d ?? 0.12, W: [number, number][] = [[0, 0.3], [0.1, 0.72 * (o.brow ?? 1)], [0.3, 0.98 * (o.brow ?? 1)], [0.5, 1], [0.74, o.jaw ?? 0.74], [0.92, o.chin ?? 0.4], [1, (o.chin ?? 0.4) * 0.45]], half = o.w / 2;
  const wide = (v: number) => { let i = 0; while (i < W.length - 2 && v > W[i + 1]![0]) i++; const a = W[i]!, b = W[i + 1]!, k = clamp01((v - a[0]) / (b[0] - a[0])); return half * lerp(a[1], b[1], k * k * (3 - 2 * k)); };
  const face: Surf = (u, v) => { const x = (u * 2 - 1) * wide(v), q = x / half, y = lerp(0.5, -0.5, v); return [c[0] + x, c[1] + y * o.h, c[2] + d * (1 - 0.72 * q * q) - 0.55 * d * Math.max(0, y - 0.12) ** 1.5 * 4 - d * 0.5 * Math.max(0, -y - 0.3) * 2]; };
  const [ex, ey, erx, ery] = o.eye ?? [0.42, 0.42, 0.24, 0.15], from: V3 = o.from ?? [c[0], c[1], c[2] - 0.3], n = o.nose ?? 1;
  s.plate(face, o.paint ?? MORNING.mask, { skin: sk, ...(o.trim ? { trimPaint: o.trim } : {}), nu: o.nu ?? 8, nv: o.nv ?? 7, trim: 0.05, from, thick: 0.016, raise: 0.002, hatch: 0.1, crease: 34, ridge: (u, v) => { const x = Math.abs(u - 0.5) * 2; return o.h * (0.085 * n * bump(x, 0, 0.17) * bump(v, 0.52, 0.15) + 0.045 * bump(v, ey - 0.13 + x * 0.1, 0.06) * Math.min(1, x * 5) + 0.03 * bump(x, 0.62, 0.22) * bump(v, 0.62, 0.09)); } });
  s.both2(() => {
    const tilt = o.tilt ?? 0, y = c[1] + (0.5 - ey) * o.h, x = c[0] + ex * half, z = face(0.5 + ex / 2, ey)[2] + 0.016, rx = erx * half, ry = ery * o.h;
    s.at([x, y, z], [0, 0.32, -tilt], 1, () => { s.ball([0, 0, 0], [rx, ry, 0.026], VOID, { skin: sk, seg: 8, rows: 4, noOcc: true, line: false }); if (o.lamp !== null) { const r = o.lampR ?? 0.34; s.ball([-rx * 0.08, -ry * 0.05, 0.021], [rx * r, ry * r * 1.1, 0.012], o.lamp ?? MORNING.eye, { skin: sk, seg: 6, rows: 3, noOcc: true, line: false }); } });
  }, c[0]);
  const m = o.mouth ?? 'slit', my = 0.79, at = (x: number, v: number, l = 0.02): V3 => { const w = wide(v) / half, q = face(0.5 + (x / w) * 0.5, v); return [q[0], q[1], q[2] + l]; };
  if (m === 'o') s.ball(at(0, my, 0.006), [half * 0.24, o.h * 0.075, 0.024], VOID, { skin: sk, seg: 8, rows: 4, noOcc: true, line: false });
  else if (m !== 'none') { const b = m === 'frown' ? 0.045 : m === 'smile' ? -0.05 : 0.006; s.tube([-0.36, -0.14, 0.12, 0.34].map((x) => at(x, my + b * ((x / 0.36) ** 2) - b * 0.4)), (t) => o.h * 0.021 * (0.35 + Math.sin(t * PI)), VOID, { skin: sk, seg: 4, steps: 5, noOcc: true, line: false }); }
  return face;
}

/** Wachsfluss: Rinnsale mit dicken Tropfen am Ende, auf einer Fläche von oben nach unten */
export function drips(s: Sculpt, at: (t: number, y: number) => V3, list: readonly (readonly [number, number, number])[], r: number, sk: Skin, p: Paint = MORNING.wax) {
  for (const [t, a, b] of list) { const q = [0, 0.35, 0.7, 1].map((k) => at(t, lerp(a, b, k))); s.tube(q, (k) => r * (0.75 + 0.2 * Math.sin(k * 9 + t * 7) + 0.55 * bump(k, 0.95, 0.12)), p, { skin: sk, seg: 5, steps: 6, noOcc: true }); }
}
/** Flamme aus zwei Zungen, aufrecht um den Punkt c */
export function flame(s: Sculpt, c: V3, h: number, r: number, outer: Paint, inner: Paint, sk: Skin) {
  for (const [k, p, z] of [[1, outer, 0], [0.55, inner, 0.006]] as const) s.loft([[0, 0.25], [0.12, 0.8], [0.32, 1], [0.6, 0.62], [0.84, 0.24], [1, 0.02]].map(([y, q]) => ({ p: [c[0] + 0.12 * r * Math.sin(y! * 5), c[1] + y! * h * k + z * 0.5, c[2] + z] as V3, r: r * q! * k })), p, { skin: sk, seg: 6, noOcc: true, line: k === 1, crease: 70, caps: 'start' });
}

// ---------------------------------------------------------------- Tuchbahnen auf starren Knochen
export interface Panels { up: number[]; low: number[]; az: number[]; names: [string, string][] }
/** Bahnen eines rundum hängenden Tuchs, je zwei Knochen. Anders als Ketten lassen sie sich als Ganzes abwerfen und legen sich über erhobene Arme. `at(a, v)` = Punkt des Tuchs, v0 Drehpunkt oben, v1 Knick. */
export function panelBones(rig: Rig, name: string, parent: string, n: number, at: (a: number, v: number) => V3, v0: number, v1: number): Panels {
  const o: Panels = { up: [], low: [], az: [], names: [] };
  for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * 2 * PI, u = `${name}o${i}`, l = `${name}u${i}`; o.up.push(rig.bone(u, parent, at(a, v0))); o.low.push(rig.bone(l, u, at(a, v1))); o.az.push(a); o.names.push([u, l]); } return o;
}
/** Gewichte dazu: über v0 liegt das Tuch auf `top`, darunter gleitet es auf die Bahnen */
export function panelSkin(o: Panels, top: (a: number, v: number) => (string | number)[], v0: number, v1: number, az: (u: number, v: number) => number): Skin {
  const n = o.az.length; return (_x, _y, _z, u, v) => {
    const a = az(u, v), k = clamp01((v - (v0 - 0.08)) / 0.14), out = k < 1 ? top(a, v).map((e) => (typeof e === 'number' ? e * (1 - k) : e)) : []; if (k <= 0) return out;
    const f = ((((a / (2 * PI)) * n - 0.5) % n) + n) % n, i = Math.floor(f), t = f - i, d = clamp01((v - v1 + 0.08) / 0.16); for (const [j, w] of [[i, 1 - t], [(i + 1) % n, t]] as const) { if (w < 0.02) continue; const [p, q] = o.names[j]!; if (d < 1) out.push(p, w * k * (1 - d)); if (d > 0) out.push(q, w * k * d); } return out.length > 8 ? out.slice(-8) : out;
  };
}
const Z = new THREE.Vector3(), R = new THREE.Vector3(), AX = new THREE.Vector3(), QY = new THREE.Quaternion(), QA = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), angles = new WeakMap<object, Map<Panels, Float32Array>>();
/** Hängt die Bahnen lotrecht unter ihre Drehpunkte und legt sie über Gelenke, die hinausragen (Ellbogen, erhobene Hände, Knie). `flare` stellt sie ab. */
export function hangPanels(c: ExtraCtx, o: Panels, host: number, joints: readonly [number, number][], flare = 0, wind = 1) {
  const S = c.S; let all = angles.get(S); if (!all) angles.set(S, (all = new Map())); let st = all.get(o); if (!st) all.set(o, (st = new Float32Array(o.az.length).fill(NaN)));
  Z.set(0, 0, 1).applyQuaternion(S.q[host]!); const yaw = Math.atan2(Z.x, Z.z), k = 1 - Math.exp(-24 * c.dt); QY.setFromAxisAngle(UP, yaw);
  for (let i = 0; i < o.az.length; i++) {
    const a = o.az[i]!, u = o.up[i]!, l = o.low[i]!, dx = Math.sin(a + yaw), dz = Math.cos(a + yaw); S.follow(u); const p = S.p[u]!; let g = flare + wind * (0.05 * Math.sin(c.t * 1.9 + i * 1.7) - c.speed * Math.cos(a) * (Math.cos(a) < 0 ? 0.55 : 0.3) + c.speed * 0.07 * Math.sin(c.t * 9 + i * 2.1));
    for (const [j, m] of joints) { R.copy(S.p[j]!).sub(p); const w = Math.exp(-(((R.x * dz - R.z * dx) / 0.26) ** 2)), out = R.x * dx + R.z * dz + m; if (out > 0 && w > 0.05) g = Math.max(g, w * Math.min(2, Math.atan2(out, -R.y))); }
    g = Math.max(-0.12, g); st[i] = Number.isNaN(st[i]!) ? g : st[i]! + (g - st[i]!) * k; g = st[i]!; AX.set(Math.cos(a), 0, -Math.sin(a)); S.q[u]!.copy(QY).multiply(QA.setFromAxisAngle(AX, -g)); S.follow(l); S.q[l]!.multiply(QA.setFromAxisAngle(AX, g * 0.5 - 0.06 * wind * Math.sin(c.t * 1.9 + i * 1.7 - 0.9)));
  }
}
/** Stellt Knochen beiseite: winzig am Wirt, damit auch der Tuscherand nicht punktet */
export function hide(S: BoneState, ids: readonly number[], host: number) { for (const i of ids) { S.p[i]!.copy(S.p[host]!); S.s[i] = 0.001; } }
/** weicher Übergang 0..1 */
export const ease = (x: number, a: number, b: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** 0..1..0 über den Schlag eines Clips: steigt beim Ausholen, hält im Wirkteil, klingt aus */
export const surge = (u: number) => ease(u, 0.35, 1) * (1 - ease(u, 1.9, 2.8));
/** Träger Wert je Figur, 1/e nach 1/k Sekunden */
export function slow(k: number, from = 0) { const all = new WeakMap<object, number>(); return (c: ExtraCtx, goal: number, rate = k) => { let v = all.get(c.S) ?? from; v += (goal - v) * (1 - Math.exp(-rate * c.dt)); all.set(c.S, v); return v; }; }

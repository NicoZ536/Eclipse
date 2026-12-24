/** Gemeinsame Bauteile des Nebelmeers: nasses Holz, Tau, Tang, Muscheln, Seepocken, gebleichte Gesichter. Farben gedämpft, Leuchten nur in Augen und Ködern. */
import * as THREE from 'three';
import type { V3 } from '../core/rig';
import { curve, type Paint, type Sculpt, type Skin } from '../core/sculpt';
import type { Key, Pose } from '../anim/pose';
import { bone, cloth, glow, leather, metal, stone } from '../parts/body';
import { DARK, PI, bump, lerp, scallop } from './enemies_b_bits';

export { DARK, PI, bump, lerp } from './enemies_b_bits';
export { lean, tuft } from './enemies_c_bits';
const RAW = { raw: true, noise: 0.3 };
export const SEA = {
  oil: cloth('#4f655d', '#71867a', RAW), oilD: cloth('#3a4a47', '#4d605a', RAW), oilL: cloth('#8c9c8b', '#a9b5a2', RAW), wool: cloth('#4e5b5e', '#404c50', RAW), cream: cloth('#d3cbb4', '#c2b99f', { ...RAW, noise: 0.18 }), sail: cloth('#b9b49e', '#9a9985', RAW),
  wood: leather('#77604b', '#8f775c', { ...RAW, noise: 0.4 }), woodD: leather('#54473c', '#66564a', { ...RAW, noise: 0.4 }), woodL: leather('#a18a6b', '#b7a483', { ...RAW, noise: 0.35 }), paint: leather('#6b7c75', '#89978a', { ...RAW, noise: 0.45 }), rope: leather('#b9a377', '#9c875f', { ...RAW, noise: 0.35 }), hide: leather('#524d40', '#3d3a31', RAW),
  kelp: leather('#59663a', '#7c8748', RAW), kelpD: leather('#3f4a33', '#56623c', RAW), shell: bone('#e0d5bd', '#b5a792', { ...RAW, noise: 0.2 }), mussel: stone('#4a5672', '#7f8da3', { raw: true, noise: 0.25, stipple: false }), salt: stone('#dcdfd6', '#b9c2ba', { raw: true, noise: 0.12 }), mask: bone('#e6dcc2', '#c0b596', { raw: true, noise: 0.15 }),
  flesh: stone('#83988f', '#a3b3a3', RAW), fleshD: stone('#5f736f', '#75887f', RAW), iron: metal('#59616a', '#444b54', { ...RAW, metal: 0.4 }), ironL: metal('#8c969c', '#6d777f', { ...RAW, metal: 0.5 }), brass: metal('#b39a62', '#8a7448', { ...RAW, metal: 0.5 }), fog: { c: '#c6d6d0', c2: '#e6eee8', raw: true, noise: 0.05, ao: false, glow: 0.22 }, eye: glow('#a9ecd2', 0.85), lure: glow('#ffb458', 1, '#ffd58a'),
} satisfies Record<string, Paint>;

/** Brett von a nach b mit gesplitterten Enden; Breite w quer, Stärke t */
export function plank(s: Sculpt, a: V3, b: V3, w: number, t: number, p: Paint, skin: Skin, o: { noOcc?: boolean; end?: number } = {}) {
  const at = (k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)], e = o.end ?? 0.25;
  s.loft([{ p: at(0), r: [w * 0.92, t] as [number, number], n: 5 }, { p: at(0.06), r: [w, t] as [number, number], n: 5 }, { p: at(0.88), r: [w, t] as [number, number], n: 5 }, { p: at(1), r: [w * e, t * 0.5] as [number, number], n: 3 }], p, { skin, seg: 8, caps: true, crease: 28, hatch: 0, ...(o.noOcc ? { noOcc: true } : {}) });
}
/** Seil mit sichtbarem Schlag */
export const hawser = (s: Sculpt, pts: V3[], r: number, p: Paint, skin: Skin, steps = 12, seg = 6) => s.tube(pts, (t) => r * (1 + 0.12 * Math.sin(t * steps * 2.6)), p, { skin, seg, steps, hatch: 0.9, crease: 60 });
/** Tangblatt: flach, gewellt, läuft spitz aus */
export function kelp(s: Sculpt, pts: V3[], w: number, p: Paint, skin: Skin, o: { flat?: number; steps?: number } = {}) {
  const n = o.steps ?? 6; s.loft(Array.from({ length: n + 1 }, (_, i) => { const t = i / n, k = w * (0.45 + 0.65 * Math.sin(Math.min(1, t * 1.25 + 0.12) * PI)) * (i % 2 ? 1.12 : 0.88) * (t > 0.99 ? 0.2 : 1); return { p: curve(pts, t), r: [k, k * (o.flat ?? 0.22)] as [number, number], v: t }; }), p, { skin, seg: 5, caps: true, crease: 50, hatch: 0.05, noOcc: true });
}
/** Seepocke: stumpfer Kegel mit dunklem Schlund, Achse n */
export function barnacle(s: Sculpt, p: V3, n: V3, r: number, skin: Skin) {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...n).normalize()); s.at(p, q, 1, () => { s.loft([[-0.3, 1.1], [0.2, 0.95], [0.75, 0.55]].map(([y, k]) => ({ p: [0, y! * r, 0] as V3, r: k! * r, f: (a: number) => 1 + 0.12 * Math.sin(a * 5) })), SEA.shell, { skin, seg: 6, crease: 30, noOcc: true }); s.ball([0, 0.66 * r, 0], [0.34 * r, 0.16 * r, 0.34 * r], SEA.hide, { skin, seg: 5, rows: 3, noOcc: true, line: false }); });
}
/** Muschel, die von einer Fläche absteht: Schloss in p, Lippe nach `rot` */
export const clam = (s: Sculpt, p: V3, rot: V3, r: number, skin: Skin, paint: Paint = SEA.shell, trim: Paint = SEA.salt) => s.at(p, rot, 1, () => scallop(s, paint, trim, skin, { r, span: 1.1, ribs: 5, depth: 0.42, nu: 6, nv: 2, inner: true }));

export interface FaceOpt2 { eyes?: Paint; paint?: Paint; /** rechtes Auge zugewachsen */ blind?: boolean; jaw?: number; k?: number; skin?: string; back?: Paint }
/** Vom Salz gebleichtes Gesicht eines Ertrunkenen: eingefallene Maske, große Höhlen, offener Mund. Maße in Kopfgrößen. */
export function pallid(s: Sculpt, o: FaceOpt2 = {}) {
  const H = s.rig.body.head * (o.k ?? 1), h = s.rig.at('head'), P = (x: number, y: number, z: number): V3 => [x * H, h[1] + y * H, h[2] + z * H], sk = o.skin ?? 'head', paint = o.paint ?? SEA.mask, from = P(0, 0.45, 0);
  s.loft([{ p: P(0, -0.35, -0.08), r: 0.26 * H }, { p: P(0, 0.08, -0.02), r: [0.36 * H, 0.36 * H] }, { p: P(0, 0.5, -0.04), r: [0.46 * H, 0.44 * H] }, { p: P(0, 0.88, -0.05), r: [0.38 * H, 0.4 * H] }, { p: P(0, 1.02, -0.05), r: 0.1 * H }], o.back ?? SEA.fleshD, { skin: ['neck', sk], seg: 8, flat: true, hatch: 0.1 });
  const f = (u: number, v: number): V3 => { const a = lerp(-1.25, 1.25, u), t = 1 - v, x = Math.abs(a), eye = bump(x, 0.5, 0.28) * bump(t, 0.6, 0.15), brow = bump(x, 0.45, 0.5) * bump(t, 0.8, 0.09), nose = bump(a, 0, 0.18) * bump(t, 0.45, 0.16), hollow = bump(x, 0.75, 0.25) * bump(t, 0.24, 0.14), k = 1 - 0.2 * eye + 0.1 * brow + 0.2 * nose - 0.14 * hollow; return P(Math.sin(a) * 0.52 * k * (0.36 + 0.64 * Math.sin(Math.min(1, t * 1.7) * PI * 0.5)), -0.2 + t * 1.1 + 0.07 * (1 - t) * x, 0.05 + Math.cos(a) * 0.54 * k); };
  s.plate(f, paint, { skin: sk, trimPaint: paint, nu: 8, nv: 7, trim: 0.05, from, thick: 0.016, crease: 50, hatch: 0.08 });
  s.both((sd) => {
    const e = f(0.72, 0.36), k = sd > 0 ? 1.15 : 0.95, blind = o.blind && sd < 0; s.at([e[0], e[1], e[2] + 0.014], [0, 0.4, -0.3], 1, () => { if (blind) return; s.ball([0, 0, 0], [0.2 * H * k, 0.17 * H * k, 0.09 * H], DARK, { skin: sk, seg: 7, rows: 4, noOcc: true, line: false }); s.gem([-0.002, -0.004, 0.09 * H], 0.04 * H * k, 0.05 * H * k, o.eyes ?? SEA.eye, { skin: sk, seg: 5, noOcc: true, waist: 0.3 }); });
    if (blind) for (const [x, y, r] of [[0, 0, 0.15], [0.16, 0.13, 0.1], [0.04, -0.2, 0.1]] as const) barnacle(s, [e[0] + x * H, e[1] + y * H, e[2] - x * 0.3 * H], [0.35, 0.05, 1], r * H, sk);
    s.tube([P(0.05, 0.68, 0.64), P(0.26, 0.8, 0.6), P(0.5, 0.64, 0.34)], (t) => H * (0.05 + 0.03 * Math.sin(t * PI)), paint, { skin: sk, seg: 5, steps: 3, hatch: 0.1 });
  });
  s.ball(P(0.02, 0.14, 0.45), [0.15 * H, (0.07 + (o.jaw ?? 0.07)) * H, 0.08 * H], DARK, { skin: sk, seg: 7, rows: 4, noOcc: true, line: false });
  return { P, f, H };
}
/** Bewegung einer Größe entlang der Clipzeit: weich von a nach b */
export const ramp = (u: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (u - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mix = (p: Pose, i: number, to: number, k: number) => { p[i]! += (to - p[i]!) * k; };
/** kurze Schreibweise der Rumpfbeugung */
export const bow = (h: number, s: number, c: number, head: number, yaw = 0): Pick<Key, 'hipR' | 'spine' | 'chest' | 'head'> => ({ hipR: [h, yaw * 0.3, 0], spine: [s, yaw * 0.3, 0], chest: [c, yaw * 0.4, 0], head: [head, -yaw * 0.9, 0] });

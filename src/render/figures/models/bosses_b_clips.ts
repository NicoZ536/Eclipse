/** Eigene Angriffsbewegungen der drei späten Bosse: langes Aufladen, ein wuchtiger Schlag, Nachklang im Gewicht der Waffe. */
import type { V3 } from '../core/rig';
import type { ClipSet } from '../anim/clips';
import type { Key } from '../anim/pose';

/** Beide Hände greifen während des Schlags zu; Kanäle sind unabhängig, darum genügen angehängte Schlüssel. */
const grab = (a = 0.4, b = 2.35): Key[] => [{ u: 0, two: 0 }, { u: a, two: 1 }, { u: b, two: 1 }, { u: 3, two: 0 }];
const stride = (k: number): Key[] => [{ u: 0.75, fR: [-0.08, 0, -0.3, 0.1], fL: [0.06, 0.02, 0.06, -0.1] }, { u: 1.2, fR: [-0.08, 0, -0.4, 0.55], fL: [0.07, 0, 0.36 * k] }, { u: 2.2, fR: [-0.08, 0, -0.38, 0.5], fL: [0.07, 0, 0.36 * k] }];
interface Arc { from: V3; dFrom: V3; pre: V3; dPre: V3; mid: V3; dMid: V3; to: V3; dTo: V3; twist: number; pitch: number; low: number }
/** Weiter Hieb: Hüfte zieht vor, Brust folgt, Waffe kommt zuletzt. */
const arc = (a: Arc): Key[] => { const t = a.twist, p = a.pitch; return [
  { u: 0.72, R: a.from, dR: a.dFrom, hip: [0, -a.low * 0.7, -0.08], hipR: [0, -0.42 * t, 0], spine: [-p * 0.3, -0.34 * t, 0], chest: [-p * 0.5, -0.4 * t, 0], head: [0.05, 0.75 * t, 0] },
  { u: 0.95, R: a.from, dR: a.dFrom, hip: [0, -a.low, -0.06], hipR: [0.03, -0.36 * t, 0], spine: [-p * 0.4, -0.4 * t, 0], chest: [-p * 0.6, -0.5 * t, 0], head: [0.05, 0.8 * t, 0] },
  { u: 1.05, R: a.pre, dR: a.dPre }, { u: 1.2, R: a.mid, dR: a.dMid, hip: [0.02, -a.low - 0.03, 0.12], hipR: [0.08, 0.2 * t, 0], spine: [0.08 + p * 0.5, 0.1 * t, 0], chest: [0.05 + p, 0.12 * t, 0], head: [-p * 0.7, -0.25 * t, 0] },
  { u: 1.62, R: a.to, dR: a.dTo, hip: [0.02, -a.low, 0.12], hipR: [0.08, 0.4 * t, 0], spine: [0.1 + p * 0.5, 0.34 * t, 0], chest: [0.05 + p, 0.46 * t, 0], head: [-p * 0.7, -0.75 * t, 0] },
  { u: 2.25, R: a.to, dR: a.dTo, hip: [0.02, -a.low * 0.9, 0.1], hipR: [0.08, 0.36 * t, 0], spine: [0.1 + p * 0.4, 0.3 * t, 0], chest: [0.05 + p * 0.8, 0.4 * t, 0], head: [-p * 0.6, -0.65 * t, 0] },
]; };
const RIGHT: Arc = { from: [-0.62, -0.22, -0.3], dFrom: [-0.5, 0.12, -0.85], pre: [-0.5, -0.34, 0.4], dPre: [-0.95, 0.02, 0.2], mid: [0.1, -0.42, 0.8], dMid: [-0.05, -0.05, 1], to: [0.55, -0.4, 0.46], dTo: [0.86, 0, -0.5], twist: 1.2, pitch: 0.16, low: 0.18 };
const LEFT: Arc = { from: [0.45, -0.15, 0.52], dFrom: [0.8, 0.3, -0.45], pre: [0.4, -0.3, 0.66], dPre: [0.92, 0.05, 0.35], mid: [0.02, -0.38, 0.84], dMid: [0, -0.05, 1], to: [-0.5, -0.32, 0.42], dTo: [-0.88, 0, -0.42], twist: -1.1, pitch: 0.12, low: 0.16 };
const DOWN: Arc = { from: [-0.2, 0.66, -0.05], dFrom: [-0.3, 0.45, -0.84], pre: [-0.12, 0.74, 0.35], dPre: [-0.1, 0.95, 0.3], mid: [0.1, -0.1, 0.92], dMid: [0, -0.15, 1], to: [0.12, -0.72, 0.6], dTo: [0.05, -0.5, 0.86], twist: 0.35, pitch: 0.4, low: 0.2 };
/** Waffe über den Kopf, Luft holen, einschlagen; der Leib geht mit in die Knie. */
const slam = (lift: number): Key[] => [
  { u: 0.55, R: [-0.02, 0.7, 0.0], dR: [-0.05, 0.6, -0.8], hip: [0, 0, -0.08], hipR: [-0.08, 0, 0], spine: [-0.14, 0, 0], chest: [-0.2, 0, 0], head: [0.15, 0, 0], fR: [-0.06, 0, -0.2, 0.3], fL: [0.06, 0, 0.12, 0.2], root: [0, 0, 0, 0, 0] },
  { u: 0.92, R: [-0.02, 0.76, -0.1], dR: [-0.05, 0.4, -0.92], hip: [0, 0.03, -0.1], hipR: [-0.12, 0, 0], spine: [-0.2, 0, 0], chest: [-0.28, 0, 0], head: [0.2, 0, 0], fR: [-0.06, 0, -0.2, 0.45], fL: [0.06, 0, 0.12, 0.35], root: [0, 0, 0, lift, 0] },
  { u: 1.14, R: [0.05, -0.2, 0.9], dR: [0, -0.2, 1], hip: [0, -0.24, 0.08], hipR: [0.3, 0, 0], spine: [0.3, 0, 0], chest: [0.24, 0, 0], head: [-0.35, 0, 0], fR: [-0.12, 0, -0.28, 0.4], fL: [0.12, 0, 0.34], root: [0, 0, 0, 0, 0] },
  { u: 1.38, R: [0.05, -0.68, 0.64], dR: [0, -0.45, 0.88], hip: [0, -0.33, 0.08], hipR: [0.36, 0, 0], spine: [0.34, 0, 0], chest: [0.28, 0, 0], head: [-0.45, 0, 0], fR: [-0.12, 0, -0.28, 0.5], fL: [0.12, 0, 0.34] },
  { u: 2.3, R: [0.05, -0.66, 0.64], dR: [0, -0.42, 0.9], hip: [0, -0.3, 0.08], hipR: [0.32, 0, 0], spine: [0.3, 0, 0], chest: [0.24, 0, 0], head: [-0.38, 0, 0], fR: [-0.12, 0, -0.28, 0.45], fL: [0.12, 0, 0.34] },
];
/** Brust aufreißen: erst einrollen, dann die Lichtquelle nach oben zeigen. */
const roar = (R: V3, dR: V3, L: V3): Key[] => [
  { u: 0.6, hip: [0, -0.16, 0], hipR: [0.1, 0, 0], spine: [0.24, 0, 0], chest: [0.24, 0, 0], head: [0.3, 0, 0], R: [-0.42, -0.72, 0.3], dR: [-0.3, -0.35, -0.85], L: [0.2, -0.5, 0.5], fR: [-0.1, 0, -0.14], fL: [0.1, 0, 0.16], jaw: 0 },
  { u: 1.12, hip: [0, -0.06, 0.05], hipR: [-0.05, 0, 0], spine: [-0.18, 0, 0], chest: [-0.34, 0, 0], head: [-0.3, 0, 0], R, dR, L, dL: [0.3, 0.2, 0.9], fR: [-0.13, 0, -0.18], fL: [0.13, 0, 0.2], jaw: 1 },
  { u: 2.05, hip: [0, -0.07, 0.05], hipR: [-0.05, 0, 0], spine: [-0.16, 0, 0], chest: [-0.31, 0, 0], head: [-0.26, 0, 0], R, dR, L, dL: [0.3, 0.2, 0.9], fR: [-0.13, 0, -0.18], fL: [0.13, 0, 0.2], jaw: 1 },
];
/** Drehung mit gestreckter Waffe */
const spin: Key[] = [
  { u: 0.7, R: [0.42, -0.35, 0.5], dR: [0.9, 0.05, -0.35], hip: [0, -0.18, 0], hipR: [0.05, 0.4, 0], spine: [0.1, 0.25, 0], chest: [0.05, 0.35, 0], root: [0.4, 0, 0, 0, 0], fR: [-0.1, 0, 0.12], fL: [0.1, 0, -0.1, 0.3] },
  { u: 1.0, R: [0.1, -0.4, 0.72], dR: [0.6, 0, 0.8], root: [0.3, 0, 0, 0, 0] },
  { u: 1.18, R: [-0.3, -0.36, 0.66], dR: [-0.85, 0, 0.5], hip: [0, -0.22, 0], hipR: [0.06, -0.1, 0], spine: [0.1, -0.15, 0], chest: [0.08, -0.2, 0], root: [-1.3, 0, 0, 0, 0], fR: [-0.14, 0.03, -0.14, 0.4], fL: [0.14, 0, 0.18] },
  { u: 1.5, R: [-0.36, -0.34, 0.62], dR: [-0.92, 0, 0.35], root: [-3.8, 0, 0, 0, 0], fR: [-0.14, 0, 0.12], fL: [0.14, 0.04, -0.12, 0.5] },
  { u: 2, R: [-0.34, -0.36, 0.62], dR: [-0.92, -0.05, 0.35], hip: [0, -0.2, 0], root: [-Math.PI * 2, 0, 0, 0, 0], fR: [-0.14, 0, -0.2, 0.3], fL: [0.12, 0, 0.24], spine: [0.1, -0.12, 0], chest: [0.08, -0.15, 0] }, { u: 3, root: [-Math.PI * 2, 0, 0, 0, 0] },
];
const full = { fullBody: true } as const, shake = (amp: number) => ({ add: (p: Float32Array, t: number, u: number) => { if (u > 0.9 && u < 2.1) { p[9]! += Math.sin(t * 43) * amp; p[10]! += Math.sin(t * 31 + 1) * amp; } } });

/** Zweihandwaffe, die in Ruhe einhändig nachschleift */
export const heavyClips = (o: { roarR: V3; roarD: V3; roarL: V3 }): ClipSet => ({
  attack1: { k: [...arc(RIGHT), ...stride(1), ...grab()] }, attack2: { k: [...arc(LEFT), ...stride(0.8), ...grab()] }, attack3: { k: [...arc(DOWN), ...stride(1.1), ...grab()] },
  sweep: { k: [...arc({ ...RIGHT, twist: 1.55, low: 0.24 }), ...stride(1.05), ...grab()] }, heavy: { k: [...slam(0.06), ...grab()] }, slam: { k: [...slam(0.1), ...grab()] }, spin: { k: [...spin, ...grab()], o: full },
  castGround: { k: [...slam(0.05), ...grab()] }, roar: { k: roar(o.roarR, o.roarD, o.roarL), o: shake(0.018) }, shout: { k: roar(o.roarR, o.roarD, o.roarL), o: shake(0.018) },
  channel: { o: shake(0.012), k: [{ u: 0.7, hip: [0, -0.18, 0], hipR: [0.05, 0, 0], spine: [-0.08, 0, 0], chest: [-0.2, 0, 0], head: [0.12, 0, 0], R: o.roarR, dR: o.roarD, L: o.roarL, dL: [0, 0.3, 1], fR: [-0.14, 0, -0.2], fL: [0.14, 0, 0.22] }, { u: 1.05, hip: [0, -0.22, 0.02], spine: [-0.12, 0, 0], chest: [-0.28, 0, 0], head: [-0.1, 0, 0], L: o.roarL, R: o.roarR, dR: o.roarD }, { u: 2, hip: [0, -0.22, 0.02], spine: [-0.12, 0, 0], chest: [-0.28, 0, 0], head: [-0.1, 0, 0], L: o.roarL, R: o.roarR, dR: o.roarD, fR: [-0.14, 0, -0.2], fL: [0.14, 0, 0.22] }] },
  dash: { o: { ...full, blend: 0.08 }, k: [
    { u: 0.7, hip: [0, -0.24, -0.1], hipR: [0.2, -0.35, 0], spine: [0.16, -0.1, 0], chest: [0.08, -0.15, 0], head: [-0.25, 0.4, 0], R: [-0.5, -0.6, -0.3], dR: [-0.35, -0.05, -0.93], L: [0.35, -0.3, 0.6], fR: [-0.05, 0, -0.34, 0.6], fL: [0.05, 0, 0.18] },
    { u: 1.2, hip: [0, -0.26, 0.14], hipR: [0.45, -0.25, 0], spine: [0.24, 0, 0], chest: [0.1, 0.05, 0], head: [-0.55, 0.15, 0], R: [-0.5, -0.52, -0.5], dR: [-0.3, 0.05, -0.95], L: [0.5, -0.3, 0.55], fR: [-0.03, 0.16, -0.7, 1.2], fL: [0.03, 0.04, 0.32, 0.2] },
    { u: 1.85, hip: [0, -0.25, 0.13], hipR: [0.42, -0.2, 0], spine: [0.22, 0, 0], chest: [0.1, 0.05, 0], head: [-0.5, 0.1, 0], R: [-0.5, -0.52, -0.45], dR: [-0.3, 0.05, -0.95], L: [0.5, -0.32, 0.5], fR: [-0.03, 0.05, -0.55, 1], fL: [0.03, 0, 0.42] }, { u: 2.35, hip: [0, -0.18, 0.02], hipR: [0.1, -0.25, 0], fR: [-0.05, 0, -0.3, 0.4], fL: [0.05, 0, 0.3] } ] },
});

const flip = (v: V3): V3 => [-v[0], v[1], v[2]];
/** Schwebende Gestalt: beide Klauen führen, der Leib folgt wie im Wasser. */
const claws = (l: { u: number; R: V3; L?: V3; spine?: V3; chest?: V3; head?: V3; hip?: V3; root?: number[] }[]): Key[] => l.map((k) => ({ ...k, L: k.L ?? flip(k.R), dR: [0, 0.25, 1] as V3, dL: [0, 0.25, 1] as V3 }));
export const floatClips = (): ClipSet => {
  const rake = (m: 1 | -1): Key[] => { const a: V3 = [-0.85, 0.35, -0.3], b: V3 = [-0.75, 0.1, 0.55], c: V3 = [0.3, -0.35, 0.85], d: V3 = [0.6, -0.55, 0.4], idle: V3 = [0.6, -0.35, -0.2], put = (u: number, r: V3, tw: number, p: number, z: number): Key => ({ u, ...(m > 0 ? { R: r, L: idle } : { L: flip(r), R: flip(idle) }), hipR: [0.05 + p * 0.3, -0.3 * tw * m, 0], spine: [p * 0.5, -0.35 * tw * m, 0], chest: [p, -0.45 * tw * m, 0.12 * tw * m], head: [-p, 0.7 * tw * m, 0], hip: [0, p < 0 ? 0.04 : -0.06, z] }); return [put(0.7, a, 1, -0.12, -0.12), put(0.95, a, 1.15, -0.16, -0.14), put(1.08, b, 0.4, 0.05, 0.05), put(1.25, c, -0.5, 0.2, 0.22), put(1.7, d, -1, 0.2, 0.22), put(2.2, d, -0.85, 0.15, 0.16)]; };
  const smash = claws([{ u: 0.6, R: [-0.35, 0.75, -0.1], spine: [-0.14, 0, 0], chest: [-0.24, 0, 0], head: [0.2, 0, 0], hip: [0, 0.1, -0.1] }, { u: 0.95, R: [-0.38, 0.85, -0.2], spine: [-0.18, 0, 0], chest: [-0.3, 0, 0], head: [0.25, 0, 0], hip: [0, 0.16, -0.12] }, { u: 1.15, R: [-0.15, -0.15, 0.95], spine: [0.24, 0, 0], chest: [0.24, 0, 0], head: [-0.2, 0, 0], hip: [0, -0.1, 0.12] }, { u: 1.4, R: [-0.22, -0.6, 0.72], spine: [0.3, 0, 0], chest: [0.26, 0, 0], head: [-0.3, 0, 0], hip: [0, -0.18, 0.12] }, { u: 2.25, R: [-0.24, -0.58, 0.7], spine: [0.26, 0, 0], chest: [0.22, 0, 0], head: [-0.26, 0, 0], hip: [0, -0.15, 0.1] }]);
  const rise = claws([{ u: 0.6, R: [-0.18, -0.5, 0.5], spine: [0.2, 0, 0], chest: [0.16, 0, 0], head: [0.25, 0, 0], hip: [0, -0.1, 0] }, { u: 1.1, R: [-0.62, 0.72, 0.15], spine: [-0.14, 0, 0], chest: [-0.3, 0, 0], head: [-0.2, 0, 0], hip: [0, 0.12, 0] }, { u: 2.0, R: [-0.66, 0.68, 0.12], spine: [-0.12, 0, 0], chest: [-0.27, 0, 0], head: [-0.16, 0, 0], hip: [0, 0.14, 0] }]);
  const open = (r: V3): Key[] => claws([{ u: 0.6, R: [-0.12, -0.28, 0.6], spine: [0.22, 0, 0], chest: [0.24, 0, 0], head: [0.3, 0, 0], hip: [0, -0.08, 0] }, { u: 1.12, R: r, spine: [-0.16, 0, 0], chest: [-0.34, 0, 0], head: [-0.22, 0, 0], hip: [0, 0.08, 0.04] }, { u: 2.05, R: r, spine: [-0.14, 0, 0], chest: [-0.31, 0, 0], head: [-0.18, 0, 0], hip: [0, 0.09, 0.04] }]);
  const glide: Key[] = claws([{ u: 0.7, R: [-0.4, -0.35, 0.5], spine: [-0.05, 0, 0], chest: [-0.1, 0, 0], head: [0.1, 0, 0], hip: [0, -0.04, -0.12] }, { u: 1.2, R: [-0.75, -0.3, -0.55], spine: [0.2, 0, 0], chest: [0.12, 0, 0], head: [-0.4, 0, 0], hip: [0, 0.0, 0.2] }, { u: 1.9, R: [-0.72, -0.32, -0.5], spine: [0.18, 0, 0], chest: [0.1, 0, 0], head: [-0.36, 0, 0], hip: [0, 0, 0.18] }]).map((k, i) => ({ ...k, hipR: [i ? 0.42 : -0.12, 0, 0] as V3 }));
  const whirl: Key[] = claws([{ u: 0.7, R: [-0.3, -0.2, 0.6], hip: [0, -0.05, 0] }, { u: 1.15, R: [-0.95, 0.0, 0.1], hip: [0, 0.05, 0] }, { u: 2, R: [-0.95, -0.02, 0.1], hip: [0, 0.05, 0] }]).map((k, i) => ({ ...k, root: [[0.5, 0, 0, 0, 0], [-1.2, 0, 0, 0, 0], [-Math.PI * 2, 0, 0, 0, 0]][i]! })).concat([{ u: 3, root: [-Math.PI * 2, 0, 0, 0, 0] } as never]);
  const fall: Key[] = [
    { u: 0.12, R: [-0.85, 0.1, 0.3], L: [0.85, 0.2, 0.3], hipR: [-0.12, 0, 0], spine: [-0.2, 0, 0.05], chest: [-0.4, 0, 0.08], head: [-0.4, 0, 0.1], hip: [0, 0.12, 0], root: [0, 0, 0, 0, 0] },
    { u: 0.4, R: [-0.3, -0.35, 0.55], L: [0.22, -0.3, 0.6], hipR: [0.15, 0, 0], spine: [0.3, 0, 0], chest: [0.35, 0, 0], head: [0.5, 0, 0], hip: [0, -0.05, 0], root: [0, 0, 0, 0, 0] },
    { u: 0.75, R: [-0.5, -0.8, 0.3], L: [0.45, -0.8, 0.35], hipR: [0.2, 0.1, 0.1], spine: [0.42, 0, 0.1], chest: [0.4, 0, 0.12], head: [0.6, 0, 0.15], hip: [0, -0.5, 0], root: [0.1, 0.05, 0.08, 0, 0] },
    { u: 1, R: [-0.6, -0.75, 0.4], L: [0.55, -0.8, 0.4], hipR: [0.3, 0.2, 0.15], spine: [0.5, 0, 0.12], chest: [0.42, 0, 0.14], head: [0.6, 0.1, 0.2], hip: [0, -0.72, 0.02], root: [0.15, 0.12, 0.12, 0, 0] }];
  return {
    attack1: { k: rake(1) }, attack2: { k: rake(-1) }, attack3: { k: smash }, sweep: { k: rake(1) }, heavy: { k: smash }, slam: { k: smash }, castGround: { k: smash }, leap: { k: smash, o: full }, dash: { k: glide, o: full }, spin: { k: whirl, o: full },
    castUp: { k: rise }, summon: { k: rise, o: shake(0.01) }, roar: { k: open([-0.92, -0.05, -0.05]), o: shake(0.02) }, shout: { k: open([-0.92, -0.05, -0.05]), o: shake(0.02) }, channel: { k: open([-0.82, 0.2, 0.3]), o: shake(0.014) },
    death: { k: fall, o: { phased: false, dur: 1.4, hold: true, fullBody: true, blend: 0.08 } },
  };
};

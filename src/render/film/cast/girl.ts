/** Zwei Mädchen: Reesa mit sieben Jahren und Linn, die Tochter des Fürsten. Gebaut im Erwachsenenmaß mit Kinderproportionen, auf der Bühne mit GIRL verkleinert. */
import { bipedRig, body, type V3 } from '../../figures/core/rig';
import { Sculpt, type Paint } from '../../figures/core/sculpt';
import type { ExtraCtx, FigureModel } from '../../figures/model';
import { arm, boot, cloth, fist, hairCap, leather, leg, lock, torso } from '../../figures/parts/body';
import { skirt, skirtChains } from '../../figures/parts/gear';
import { facePaint, limbPaint, shapeOf, throat, visage, type FaceOpt } from '../../figures/parts/face';
import { girdle, onHead, sleeve, trunk, wrap } from '../../figures/models/npcs_parts';
import { faceBones, fineFace, setMien, skull } from '../../figures/parts/fineface';
import { hairChains, longHair, type HairShape } from '../../figures/parts/longhair';
import { REESA_FACE, REESA_HAIR } from '../../figures/models/npcs_reesa';
import { lidBones, lids } from './kit';

/** kürzer als bei der Erwachsenen, sonst derselbe Schnitt */ const HAIR: HairShape = { front: 0.06, back: 0.13, child: 1, wavy: 0.011 };
/** Maßstab auf der Bühne: ergibt rund 1,2 m */
export const GIRL = 0.7;
export type GirlId = 'veyra' | 'awe' | 'linn';
/** veyra: lachend · awe: ernst, staunend · linn: leblos, blass */
export function girl(id: GirlId, detail: number): FigureModel {
  const linn = id === 'linn', rig = bipedRig(body({ shW: 0.158, hipW: 0.09, spine: 0.12, chest: 0.15, neckH: 0.2, neck: 0.05, shH: 0.165, head: 0.35, armU: 0.25, armL: 0.23, legU: 0.4, legL: 0.38, foot: 0.16 })), h = rig.body.hipH, c = rig.at('head'), H = rig.body.head;
  const dress = { y0: h + 0.07, y1: linn ? 0.16 : 0.34, r0: [0.125, 0.105] as [number, number], r1: linn ? [0.24, 0.23] as [number, number] : [0.31, 0.3] as [number, number], n: 8, segs: 3 }, dc = skirtChains(rig, { ...dress, stiff: 0.05, gravity: 5, drag: 2 });
  // Haar: Strähnen an eigenen Ketten, damit der Wind sie nimmt
  const L = linn ? 0.62 : 0.4, tufts: [number, number, number][] = [[PI, 0.16, L], [PI - 0.75, 0.12, L * 0.92], [PI + 0.75, 0.12, L * 0.92], [PI - 1.45, 0.06, L * 0.78], [PI + 1.45, 0.06, L * 0.78]], roots = (linn ? tufts : []).map(([a, y, l], i) => { const p: V3 = [Math.sin(a) * H * 0.36, c[1] + H * (0.46 + y), Math.cos(a) * H * 0.42], q = (k: number): V3 => [p[0] * (1 + 0.42 * k), p[1] - l * k * 0.86, p[2] * (1 + 0.42 * k) - 0.05 * k]; rig.chain('haar' + i, 'head', [p, q(0.34), q(0.68), q(1)], { hair: true, stiff: 0.05, gravity: 5, drag: 1.6, pad: 0.07, radial: [Math.sin(a), 0, Math.cos(a)] }); return [p, q(0.34), q(0.68), q(1)] as V3[]; });
  const locks = linn ? null : hairChains(rig, HAIR); if (linn) lidBones(rig); else faceBones(rig);
  const s = new Sculpt(rig, detail), form = { chest: 0.94, waist: 0.98, depth: 0.92, muscle: 0.2 }, core = trunk(s, form);
  const face: FaceOpt = linn
    ? { tone: '#d8cdca', deep: '#8f8796', warm: '#c3b0b4', iris: '#5a7fa0', jaw: 0.7, cheek: 0.9, nose: [0.72, 0.78, 0], brow: cloth('#b9a88a'), browW: 0.7, browTilt: -0.3, lips: '#a69aa8', smile: -0.05, lit: 1.36 }
    : { tone: '#8a6a55', deep: '#543f37', warm: '#a8705a', raw: true, iris: '#3d6d86', jaw: 0.72, cheek: 1.25, nose: [0.72, 0.95, 0], brow: { c: '#2b1f1d', raw: true, noise: 0, ao: false }, browW: 0.85, browTilt: id === 'awe' ? -0.9 : 0.25, lips: '#9c5f50', smile: id === 'awe' ? -0.15 : 1.05, lit: 1.42 }, sk = facePaint(face), fs = shapeOf(face);
  const gown = linn ? cloth('#dfe4ea', '#a9b2c4', { noise: 0.12 }) : cloth('#c9853a', '#8f5423', { noise: 0.2 }), under = linn ? cloth('#c6cedb', '#8f9ab2') : cloth('#eadfc4', '#b9a884'), band = linn ? cloth('#5f7fae', '#3f5a88') : cloth('#8d2f2a', '#5f1d1d'), hair: Paint = linn ? cloth('#d9c08a', '#a5884f', { noise: 0.25 }) : cloth('#3a2a26', '#1f1615', { noise: 0.3 }), shoe = linn ? leather('#b9b2ae') : leather('#5d4636', '#3b2c23');
  const limb: Paint = linn ? limbPaint(face) : { c: REESA_FACE.tone, raw: true, noise: 0.03, stipple: true, ao: false, glow: 0.45 };
  torso(s, gown, form);
  s.both(() => { leg(s, linn ? limb : gown, { r: 0.8, muscle: 0.8 }); if (!linn) boot(s, shoe, { shaft: 0.34, size: 0.94, cuff: leather('#7d624c') }); else boot(s, limb, { shaft: 0.1, size: 0.8 }); arm(s, limb, { r: 0.78, muscle: 0.8, from: 0.2 }); sleeve(s, linn ? under : gown, { to: linn ? 0.96 : 0.62, r0: 0.066, r1: 0.058, bell: linn ? 0.02 : 0, puff: 0.25 }); fist(s, limb, { size: 0.82, open: 1 }); });
  skirt(s, dc, under, { ...dress, y1: dress.y1 - 0.05, r1: [dress.r1[0] * 0.92, dress.r1[1] * 0.92], folds: 1.1, foldN: 9, nu: 24, nv: 6, name: 'robe' }); skirt(s, dc, gown, { ...dress, folds: 1.3, foldN: 8, nu: 30, nv: 7, hem: band, bulge: 0.2 });
  wrap(s, gown, core, { t0: 0.1, t1: 1.02, grow: 0.01, nu: 16, nv: 5, folds: 0.8, foldN: 9, hatch: 0.7 }); girdle(s, h + 0.11, [0.132, 0.112], 0.017, band, ['hips', 'spine']);
  s.tube([core(0.75, 1.0, 0.03), core(0.3, 0.86, 0.034), core(0, 0.8, 0.034), core(-0.3, 0.86, 0.034), core(-0.75, 1.0, 0.03)], 0.012, under, { skin: 'chest', seg: 5, steps: 8, noOcc: true });
  // Kopf
  if (locks) { const f = { ...REESA_FACE, child: 1 }; throat(s, { c: f.tone, raw: true, noise: 0.03, stipple: true, ao: false, glow: 0.6 }, 0.92); fineFace(s, f); longHair(s, locks, REESA_HAIR, HAIR); } else { throat(s, sk, 0.92); visage(s, face); lids(s, sk, { ...sk, c: face.deep }); hairCap(s, hair, { r: 1.1, front: -0.06, back: 1.0 }); }
  const at = onHead(s, fs, 0.012), bang = (pts: V3[], r: number) => lock(s, hair, pts, r, { skin: 'head', flat: 0.5, steps: 6 });
  if (linn) for (const [a, b, y] of [[0.1, 0.55, 0.52], [-0.05, -0.5, 0.46], [0.35, 0.95, 0.3], [-0.3, -0.98, 0.26], [0.2, 0.12, 0.56]] as const) bang([at(a * 0.6, 0.93), at(lerp(a, b, 0.45), 0.8), at(lerp(a, b, 0.8), lerp(0.8, y, 0.6)), at(b, y)], 0.034);
  roots.forEach((r, i) => { const top: V3 = [r[0]![0] * 0.7, r[0]![1] + H * 0.18, r[0]![2] * 0.7], sks = ['head', `haar${i}0`, `haar${i}1`, `haar${i}2`], w = [0.075, 0.07, 0.07, 0.055, 0.055][i]!; for (const [d, k] of [[0, 1], [0.045, 0.72], [-0.045, 0.72]] as const) { const sh = (p: V3, f: number): V3 => [p[0] + Math.cos(tufts[i]![0]) * d * f, p[1] - Math.abs(d) * f, p[2] - Math.sin(tufts[i]![0]) * d * f]; lock(s, hair, [top, sh(r[0]!, 0.6), sh(r[1]!, 1.1), sh(r[2]!, 1.4), sh(r[3]!, 0.9)], w * k, { skin: sks, flat: 0.42, steps: 9 }); } });
  // Haarband über dem Haar
  if (!linn) s.tube([1.5, 1.1, 0.55, 0, -0.55, -1.1, -1.5].map((a): V3 => { const p = skull(1).around(a, 0.93 - 0.3 * (Math.abs(a) / 1.5) ** 2, 0.072); return [c[0] + p[0] * H, c[1] + p[1] * H, c[2] + p[2] * H]; }), 0.013, band, { skin: 'head', seg: 5, steps: 12, noOcc: true });
  return { key: 'film_girl_' + id, geometry: s.finish(), rig, style: 'focus', height: 1.72, gait: { sway: 0.8, bob: 1.3, swing: 1.25, swingR: 1.25, stride: 1.05, lift: 1.25 }, opts: { handL: 'up', handR: 'up', toeOut: 0.06, wide: 0 }, wind: 1.6, ...(linn ? {} : { extra: (x: ExtraCtx) => setMien(x, x.mien ?? { smile: id === 'awe' ? 0 : 0.8, brows: 0.3 }) }) };
}
const PI = Math.PI, lerp = (a: number, b: number, t: number) => a + (b - a) * t;

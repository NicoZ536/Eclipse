/** Fürst Karhaz, als er noch ein Mensch war: groß, Pelz und dunkles Rot, Zackenkrone, dunkler Bart. `wrath` verhärtet das Gesicht. */
import { bipedRig, body } from '../../figures/core/rig';
import { Sculpt } from '../../figures/core/sculpt';
import type { FigureModel } from '../../figures/model';
import { arm, boot, cloth, fist, hairCap, leather, lock, metal, torso } from '../../figures/parts/body';
import { belt, cape, capeChains, fur, skirt, skirtChains, vambrace } from '../../figures/parts/gear';
import { facePaint, limbPaint, shapeOf, throat, visage, type FaceOpt } from '../../figures/parts/face';
import { beard, onHead, sleeve, trouser, trunk, wrap } from '../../figures/models/npcs_parts';
import type { V3 } from '../../figures/core/rig';
import { lively } from '../../figures/parts/character';
import { browBones, brows } from './kit';

export function karhaz(wrath: boolean, detail: number): FigureModel {
  const rig = bipedRig(body({ shW: 0.238, hipW: 0.116, spine: 0.145, chest: 0.19, neckH: 0.245, neck: 0.085, head: 0.245, armU: 0.31, armL: 0.29, legU: 0.48, legL: 0.47 })), h = rig.body.hipH, n = rig.at('neck'), c = rig.at('head'), H = rig.body.head;
  const coat = { y0: h + 0.08, y1: 0.3, r0: [0.165, 0.14] as [number, number], r1: [0.3, 0.29] as [number, number], n: 8, segs: 3 }, cc = skirtChains(rig, { ...coat, stiff: 0.09, gravity: 8 }), mant = { y0: n[1] - 0.01, y1: 0.06, w0: 0.25, w1: 0.5, z0: -0.16, z1: -0.4, cols: 4, segs: 5 }, mc = capeChains(rig, mant); browBones(rig);
  const s = new Sculpt(rig, detail), form = { chest: 1.06, waist: 1.05, depth: 1.05 }, core = trunk(s, form);
  const face: FaceOpt = { tone: '#c99f84', deep: '#7c5a50', iris: '#42566a', jaw: 1.2, cheek: 1.15, browRidge: 1.35, gaunt: 0.5, age: 0.65, nose: [1.2, 1.05, 0.65], brow: cloth('#2e2422'), browW: 1.35, browTilt: wrath ? 1.3 : -1.5, smile: wrath ? -0.5 : -0.35, lids: 0.3, lit: 1.32 }, sk = facePaint(face), fs = shapeOf(face);
  const red = cloth('#7a2a2c', '#471519', { noise: 0.2 }), night = cloth('#3c3340', '#241d2b', { noise: 0.2 }), gold = metal('#c79a45', '#8d6526', { noise: 0.15 }), pelt = cloth('#6f6157', '#3e342f', { noise: 0.4 }), lth = leather('#4a3a31', '#2c211c'), hair = cloth('#332824', '#1c1513', { noise: 0.3 });
  torso(s, night, form); wrap(s, night, core, { t0: 0.02, t1: 1.04, grow: 0.014, nu: 18, nv: 5, folds: 0.4, foldN: 9 });
  s.both(() => { trouser(s, wrath ? red : night, { r: wrath ? 0.72 : 1.08 }); boot(s, lth, { shaft: 0.72, size: 1.16, sole: leather('#1f1815'), cuff: pelt }); arm(s, night, { r: 1.05 }); sleeve(s, red, { r0: 0.09, r1: 0.072, folds: 1, to: 0.94 }); vambrace(s, gold, { k: 1.06 }); s.keep(() => fist(s, limbPaint(face), { size: 1.16, open: 0 })); });
  skirt(s, cc, red, { ...coat, folds: 1, foldN: 9, nu: 30, nv: 7, hem: gold, bulge: 0.1 }); belt(s, lth, { y: h + 0.1, r: [0.17, 0.145], h: 0.036, buckle: gold });
  s.plate((u, v) => core(lerp(-0.42, 0.42, u), lerp(0.12, 0.92, v), 0.03), red, { skin: ['chest', 'spine'], trimPaint: gold, trim: 0.09, nu: 4, nv: 6, from: [0, 1.2, 0], thick: 0.01 });
  cape(s, mc, red, { ...mant, hem: pelt, folds: 1.2, nu: 18, nv: 11, wrap: 0.14 }); fur(s, pelt, { r: 1.32, n: 30, len: 0.13, rows: 4, thick: 1.5, y: n[1] - 0.03 });
  throat(s, sk, 1.25); visage(s, face); brows(s, cloth('#2e2422')); beard(s, hair, fs, { len: 0.17, n: 9, rows: 3, r: 0.032, moustache: 1.05, wide: 1.3 }); hairCap(s, hair, { r: 1.09, front: 0.02, back: 1.1 });
  const at = onHead(s, fs, 0.01); for (const g of [1, -1]) for (const [a, l] of [[1.5, 0.24], [2.1, 0.29], [2.75, 0.31]] as const) { const p = at(a * g, 0.3); lock(s, hair, [at(a * g, 0.75), p, [p[0] * 1.12, p[1] - l * 0.5, p[2] * 1.08 - 0.01], [p[0] * 1.05, p[1] - l, p[2] * 1.05 - 0.02]] as V3[], 0.036, { skin: ['head', 'neck'], flat: 0.5, steps: 7 }); }
  // Zackenkrone
  const y0 = c[1] + H * 0.76, rx = H * 0.4, rz = H * 0.475, ring: V3[] = []; for (let i = 0; i <= 20; i++) { const a = (i / 20) * 2 * PI; ring.push([Math.sin(a) * rx, y0 - 0.012 * Math.cos(a), Math.cos(a) * rz]); } s.tube(ring, 0.016, gold, { skin: 'head', seg: 6, steps: 24, flat: 0.7, noOcc: true });
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI, k = i === 0 ? 1.5 : i % 2 ? 0.8 : 1.15, x = Math.sin(a), z = Math.cos(a); s.horn([[x * rx, y0 - 0.01, z * rz], [x * rx * 1.06, y0 + 0.05 * k, z * rz * 1.06], [x * rx * 1.1, y0 + 0.105 * k, z * rz * 1.1]], 0.019, gold, { skin: 'head', seg: 4, steps: 3, flat: 0.5, taper: 1.3, noOcc: true }); }
  s.gem([0, y0 + 0.006, rz + 0.012], 0.016, 0.024, { c: '#ffcf6a', glow: 0.7, noise: 0, ao: false }, { skin: 'head', noOcc: true });
  // Augen und Mund sind in der Modelldatei gezeichnet (tools/modelle/nachbesserungen.mjs) und hängen an den Mimikknochen
  return lively({ key: 'film_karhaz' + (wrath ? '_w' : ''), geometry: s.finish(), rig, style: 'focus', height: 1.98, gait: { sway: 0.8, bob: 0.9 }, opts: { handL: 'grip', handR: 'grip', wide: 0.035, toeOut: 0.22 }, wind: 1.1 }, { seed: 6.3, smile: 0, beam: 0, lids: 0.2, tilt: 0.3, gaze: 0.4 });
}
const PI = Math.PI, lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Die beiden Sonnenhüter: Bruder mit Strahlenhelm, Schwester mit langem Haar. Gestalten aus Licht, darum als leuchtende Linien gezeichnet. */
import { bipedRig, body, type V3 } from '../../figures/core/rig';
import { Sculpt } from '../../figures/core/sculpt';
import type { FigureModel } from '../../figures/model';
import { arm, cloth, fist, hairCap, leg, lock, metal, skin, torso } from '../../figures/parts/body';
import { cape, capeChains, pauldron, skirt, skirtChains } from '../../figures/parts/gear';
import { shapeOf, throat, visage, type FaceOpt } from '../../figures/parts/face';
import { lively } from '../../figures/parts/character';
import { onHead } from '../../figures/models/npcs_parts';

export function keeper(sister: boolean, detail: number): FigureModel {
  const rig = bipedRig(body(sister ? { shW: 0.19, hipW: 0.102, neckH: 0.24, neck: 0.105, armU: 0.3, armL: 0.29, legU: 0.49, legL: 0.49 } : { shW: 0.236, hipW: 0.108, spine: 0.14, chest: 0.18, armU: 0.31, armL: 0.3, legU: 0.49, legL: 0.48 })), h = rig.body.hipH, n = rig.at('neck'), c = rig.at('head'), H = rig.body.head;
  const robe = { y0: h + 0.07, y1: sister ? -0.1 : 0.24, r0: [0.14, 0.12] as [number, number], r1: sister ? [0.34, 0.36] as [number, number] : [0.29, 0.29] as [number, number], n: 8, segs: 4 }, rc = skirtChains(rig, { ...robe, stiff: 0.03, gravity: 1.5, drag: 1.4 }), wing = { y0: n[1] - 0.02, y1: -0.15, w0: 0.2, w1: 0.62, z0: -0.14, z1: -0.7, cols: 4, segs: 5 }, wc = capeChains(rig, { ...wing, stiff: 0.02, gravity: 1, drag: 1.2 });
  const locks: V3[][] = sister ? [0, 0.7, -0.7, 1.3, -1.3].map((a, i) => { const p: V3 = [Math.sin(PI + a) * H * 0.36, c[1] + H * 0.55, Math.cos(PI + a) * H * 0.42], pts = [0, 0.33, 0.66, 1].map((k): V3 => [p[0] * (1 + 0.8 * k), p[1] - 0.95 * k, p[2] * (1 + 0.8 * k) - 0.18 * k]); rig.chain('haar' + i, 'head', pts, { hair: true, stiff: 0.02, gravity: 1.2, drag: 1.2, pad: 0.06 }); return pts; }) : [];
  const s = new Sculpt(rig, detail), sun = metal('#ffe2a0', '#e0a850'), lin = cloth('#fff0cf', '#e8c98a'), sk = skin('#fff3dc', '#f0d2a0'), face: FaceOpt = { tone: '#fff0d8', deep: '#e0b880', iris: '#fff6e0', irisGlow: 0.9, jaw: sister ? 0.8 : 1.1, cheek: 1.2, brow: lin, browTilt: -0.3, nose: [0.9, 0.9, 0.2], lit: 1.4 };
  torso(s, lin, { bust: sister ? 0.5 : 0, waist: sister ? 0.85 : 1, muscle: 1.2 }); s.both(() => { leg(s, sk, { r: 0.95 }); arm(s, sk, { r: sister ? 0.9 : 1.15, muscle: 1.15 }); fist(s, sk, { size: 1.02 }); if (!sister) pauldron(s, sun, { size: 1.15, layers: 2, flare: 0.3 }); });
  skirt(s, rc, lin, { ...robe, folds: 1.3, foldN: 8, nu: 26, nv: 8, hem: sun }); cape(s, wc, lin, { ...wing, hem: sun, folds: 1.6, nu: 16, nv: 10 }); throat(s, sk); visage(s, face); hairCap(s, sun, { r: 1.08 }); const at = onHead(s, shapeOf(face), 0.01);
  locks.forEach((p, i) => { for (const d of [0, 0.05, -0.05]) lock(s, sun, [at(0, 0.95), ...p.map((q, k): V3 => [q[0] + d * k * 0.5, q[1], q[2] + Math.abs(d) * k * 0.4])], 0.055, { skin: ['head', `haar${i}0`, `haar${i}1`, `haar${i}2`], flat: 0.4, steps: 9 }); });
  // Strahlenkranz hinter dem Haupt
  const k = sister ? 13 : 9; for (let i = 0; i < k; i++) { const a = (i / (k - 1) - 0.5) * (sister ? 4.6 : 3.4), l = (i % 2 ? 0.2 : 0.32) * (sister ? 1 : 1.25), r0 = H * 0.62, y = c[1] + H * 0.5; s.horn([[Math.sin(a) * r0, y + Math.cos(a) * r0, -0.05], [Math.sin(a) * (r0 + l * 0.5), y + Math.cos(a) * (r0 + l * 0.5), -0.06], [Math.sin(a) * (r0 + l), y + Math.cos(a) * (r0 + l), -0.07]], 0.02, sun, { skin: 'head', seg: 4, steps: 2, flat: 0.5, taper: 1.2, noOcc: true }); }
  return lively({ key: 'film_keeper' + (sister ? '_s' : '_b'), geometry: s.finish(), rig, style: 'focus', height: 1.95, bound: 3, ghost: true, spirit: '#ffd27a', opts: { handL: 'grip', handR: 'grip', hover: 0 }, wind: 2 }, sister ? { seed: 2.4, smile: 0.3, beam: 0.6, lids: 0.12 } : { seed: 1.1, smile: 0.1, beam: 0.35, lids: 0.05 });
}
const PI = Math.PI;

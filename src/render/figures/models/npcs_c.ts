/** Heimatbasis III: Talla die Ausbilderin und Reesa die Portalwächterin. */
import { Euler, Quaternion } from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint } from '../core/sculpt';
import { arm, armFrame, boot, cloth, fist, glow, hairCap, leather, metal, strands, torso } from '../parts/body';
import { belt, cape, capeChains, cuirass, greave, pauldron, skirt, skirtChains, vambrace } from '../parts/gear';
import { gorget } from '../parts/helms';
import type { Builder } from './index';
import { reesa } from './npcs_reesa';
import { type FaceOpt, facePaint, limbPaint, shapeOf, throat, visage } from '../parts/face';
import { robeSkirt } from './npcs_robe';
import { PI, add, armBand, box, braid, faceLine, girdle, gold, hoop, iron, lerp, links, mantleChains, mantleCloth, onHead, sleeve, trouser, trunk, wood, wrap, type MantleShape, poised } from './npcs_parts';

const SOLE = leather('#2a211d');

/** Ausbilderin: breit und ruhig, halbe Rüstung links, moosgrüner Halbmantel rechts, langer Zopf, Übungsschwert vor sich aufgestellt. */
const talla: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.222, hipW: 0.118, spine: 0.13, chest: 0.175, neckH: 0.235, neck: 0.085, head: 0.232, armU: 0.29, armL: 0.27, legU: 0.46, legL: 0.45 })), h = rig.body.hipH, c = rig.at('head'), H = rig.body.head;
  const tail: V3[] = [[0, c[1] + H * 0.35, c[2] - H * 0.55], [0.03, 1.44, -0.2], [0.05, 1.26, -0.235], [0.065, 1.08, -0.235], [0.075, 0.9, -0.225]]; rig.chain('zopf', 'head', tail, { stiff: 0.05, gravity: 7, drag: 3, pad: 0.1, radial: [0, 0, -1] });
  const kilt = { name: 'kilt', y0: h + 0.05, y1: 0.6, r0: [0.16, 0.13] as [number, number], r1: [0.225, 0.2] as [number, number], n: 7, segs: 2 }, kc = skirtChains(rig, { ...kilt, stiff: 0.16 }), half: MantleShape = { name: 'half', az: [PI - 0.35, 2 * PI - 0.95], y1: 0.5, cols: 4, segs: 3, flare: 1.35, cut: (u) => 0.22 * (1 - u) ** 2 + 0.08 * u }, hc = mantleChains(rig, half);
  const s = new Sculpt(rig, detail), form = { chest: 1.0, waist: 0.98, bust: 0.55, hip: 1.05 }, core = trunk(s, form);
  const quilt = cloth('#8f8467', '#6d644d'), steel = metal('#8d8f90', '#5f6166'), trim = metal('#b3a88f'), lth = leather('#54463c', '#3b312b'), hair = cloth('#b09a68', '#8a744a', { noise: 0.3 }), moss = cloth('#646b4d', '#474d38', { noise: 0.22 }), linen = cloth('#d1c5a6', '#aa9d7f');
  const face: FaceOpt = { tone: '#bd8f70', deep: '#84604c', iris: '#3a5444', jaw: 1.12, cheek: 1.25, browRidge: 1.1, gaunt: 0.35, nose: [1, 1.05, 0.5], brow: cloth('#7d6840'), browW: 1.1, browTilt: 0.8, lips: '#9a6a58', smile: -0.3, lids: 0.25, lit: 1.34 }, sk = facePaint(face);
  torso(s, quilt, form); wrap(s, quilt, core, { t0: 0.0, t1: 1.03, grow: 0.012, nu: 16, nv: 5, folds: 0.9, foldN: 13, hatch: 0.8 });
  s.both(() => { trouser(s, cloth('#5b574f', '#45423d'), { r: 1.06 }); boot(s, lth, { shaft: 0.62, size: 1.14, sole: SOLE, cuff: leather('#75634f') }); });
  skirt(s, kc, leather('#6b5943', '#4c4032'), { ...kilt, folds: 0.5, foldN: 10, nu: 18, nv: 3, wear: 0.16, bulge: 0.08, hem: lth }); belt(s, lth, { y: h + 0.065, r: [0.158, 0.13], h: 0.034, buckle: trim, pouch: leather('#7a6450'), pouches: 1 }); wrap(s, moss, core, { t0: 0.17, t1: 0.36, grow: 0.022, nu: 16, nv: 3, folds: 0.6, foldN: 5, hatch: 1.4 });
  // halbe Rüstung links: Brustplatte, Halsberge, Schulter mit Polster, Armschiene, Beinschiene
  cuirass(s, steel, { trim, k: 0.97, belly: false, low: 0.42, back: false }); gorget(s, steel, { trim, k: 0.92 }); sleeve(s, quilt, { r0: 0.082, r1: 0.058 }); armFrame(s, () => s.ball([-0.02, -0.02, -0.005], [0.12, 0.118, 0.14], quilt, { skin: ['shL', 'armL'], seg: 9, rows: 5 })); pauldron(s, steel, { trim, size: 1.26, layers: 3, flare: 0.26 }); vambrace(s, steel, { trim, k: 1.14 }); fist(s, lth, { size: 1.06 }); greave(s, steel, { trim, k: 1.16 });
  s.tube([core(0.95, 0.9, 0.05), core(0.2, 0.66, 0.068), core(-0.75, 0.44, 0.045), core(-1.7, 0.36, 0.035), core(-2.8, 0.62, 0.035), core(2.5, 0.9, 0.035)], 0.015, lth, { skin: ['chest', 'spine'], seg: 5, steps: 12, flat: 2.2 });
  // rechter Arm nackt, bandagiert; Halbmantel darüber
  s.right(() => { arm(s, limbPaint(face), { r: 1.16, muscle: 1.22, from: 0.1 }); sleeve(s, quilt, { to: 0.17, r0: 0.082, r1: 0.084 }); armBand(s, quilt, 0.17, 0.088, 0.02); for (let i = 0; i < 3; i++) armBand(s, linen, 0.7 + i * 0.095, 0.058 - i * 0.004, 0.028); fist(s, limbPaint(face), { size: 1.06 }); });
  mantleCloth(s, hc, moss, { ...half, hem: linen, hemW: 0.05, folds: 1.1, foldN: 3, nu: 16, nv: 7, wear: 0.06 }); s.tube([core(-0.75, 0.98, 0.06), core(0.0, 0.93, 0.055), core(0.75, 0.96, 0.055)], 0.014, lth, { skin: 'chest', seg: 5, steps: 6, flat: 1.8, noOcc: true }); s.gem(core(-0.72, 0.98, 0.075), 0.03, 0.03, trim, { skin: 'chest', noOcc: true });
  // Kopf: Narbe über Braue und Wange, Stirnband, Zopf
  throat(s, sk, 1.12); visage(s, face); hairCap(s, hair, { r: 1.07, front: 0.0, back: 0.95 }); const fs = shapeOf(face), scar: Paint = { c: '#e2bda6', noise: 0, ao: false }; faceLine(s, fs, [[0.26, 0.46], [0.36, 0.24], [0.42, 0.0], [0.5, -0.24], [0.47, -0.42]], 0.0075, scar, 0.012); faceLine(s, fs, [[0.36, -0.22], [0.58, -0.12]], 0.005, scar, 0.012);
  const at = onHead(s, fs, 0.0); strands(s, hair, [{ pts: [at(-0.15, 0.86), at(-0.55, 0.62), at(-0.9, 0.25), at(-1.0, -0.12)].map((q): V3 => [q[0] * 1.06, q[1], q[2] * 1.06]), r: 0.02 }, { pts: [at(0.2, 0.86), at(0.75, 0.6), at(1.05, 0.3), at(1.1, 0.02)].map((q): V3 => [q[0] * 1.06, q[1], q[2] * 1.06]), r: 0.018 }]);
  girdle(s, c[1] + H * 0.745, [H * 0.352, H * 0.43], 0.0105, moss, 'head');
  braid(s, hair, [[0, c[1] + H * 0.55, c[2] - H * 0.42], ...tail], 0.046, ['head', 'zopf0', 'zopf1', 'zopf2', 'zopf3'], { n: 9, tie: moss, tail: 0.09 });
  // Übungsschwert aus Holz mit Eisenbändern
  s.weapon('R', (k) => { const w = wood('#a5835a', '#7c5f40'), e = wood('#c2a274', '#9a7c54'); s.tube([[0, -0.2, 0], [0, 0.09, 0]], (t) => 0.02 + 0.002 * Math.sin(t * 30), lth, { skin: k, seg: 6, steps: 8, noOcc: true }); s.ball([0, -0.215, 0], 0.034, iron, { skin: k, seg: 7, rows: 4, noOcc: true }); box(s, [0, 0.1, 0], [0.15, 0.025, 0.027], w, k, { hatch: 1.5 }); for (const x of [1, -1]) box(s, [x * 0.142, 0.1, 0], [0.016, 0.031, 0.033], iron, k); s.blade([{ y: 0.12, w: 0.062, t: 0.024 }, { y: 0.4, w: 0.06, t: 0.023 }, { y: 0.8, w: 0.054, t: 0.021 }, { y: 0.97, w: 0.048, t: 0.018 }, { y: 1.05, w: 0.004, t: 0.01 }], w, e, { skin: k, noOcc: true }); for (const y of [0.22, 0.7]) box(s, [0, y, 0], [0.064, 0.026, 0.027], y < 0.5 ? linen : iron, k, { hatch: 1.4 }); });
  return { key: 'npc_talla', geometry: s.finish(), rig, style: 'great', height: 1.92, tip: [0, 0, 1.05], gait: { sway: 1.1, swing: 0.1, swingR: 0.1 }, opts: { grip2: -0.12, wide: 0.06, toeOut: 0.32 },
    ...poised({ hip: [0.02, -0.02, 0], hipR: [-0.02, -0.08, 0.02], spine: [-0.03, 0.03, 0], chest: [-0.02, 0.05, -0.02], head: [0.04, 0.05, -0.03], R: [0.3, -0.52, 0.52], dR: [0, -1, 0.1], L: [-0.3, -0.45, 0.5], dL: [0, 0, 1], two: 1, fR: [-0.05, 0, -0.02], fL: [0.05, 0, 0.06] }, { two: 0, L: [0.34, -0.4, 0.6], dL: [0.4, 0.2, 1], chest: [-0.02, 0.14, -0.02], head: [-0.02, 0.0, 0.03] }, 3.2, { L: [0.42, -0.5, 0.52], head: [0.12, 0, 0.03] }) };
};

export const GUARD_GATE: Record<string, Builder> = { npc_talla: talla, npc_veyra: reesa };

/**
 * Reesa, Hüterin des letzten Feuers und des Portals: junge Frau, 1,70 m, langes dunkelbraunes Haar mit warmen Spitzen.
 * Krapproter Reisemantel mit hellem Wollkragen über honigfarbenem Kleid, goldene Sonne am Gürtel und auf dem Rücken, Schlüsselbund an der Hüfte, in der Rechten die Laterne mit dem Splitter.
 */
import { Euler, Quaternion, Vector3 } from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint } from '../core/sculpt';
import { boot, cloth, fist, glow, leather, metal, torso } from '../parts/body';
import { throat } from '../parts/face';
import { blinkAt, faceBones, fineFace, onFace, setMien, type FineFace } from '../parts/fineface';
import { belt, skirtChains, sunMark } from '../parts/gear';
import { hairChains, longHair, type HairShape } from '../parts/longhair';
import type { Builder } from './index';
import { robeSkirt } from './npcs_robe';
import { PI, add, box, hoop, lathe, lerp, poised, sleeve, trunk, wrap } from './npcs_parts';

export const REESA_FACE: FineFace = { tone: '#e2b394', deep: '#a96a55', warm: '#d98672', iris: '#76683a', rim: '#2c2618', brow: '#35241d', lips: '#b4665f', lipLow: '#c87c72' };
/** Haarfarbe mit wärmeren Spitzen */
export const REESA_HAIR: Paint = { c: '#3a2720', c2: '#6b4836', raw: true, noise: 0.22, rough: 0.9 };
const HAIR: HairShape = { front: 0.2, back: 0.27, tuck: true };

export const reesa: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.176, hipW: 0.099, spine: 0.12, chest: 0.16, neckH: 0.222, neck: 0.078, shH: 0.172, head: 0.238, armU: 0.265, armL: 0.25, legU: 0.43, legL: 0.425, ankle: 0.085, foot: 0.155 })), h = rig.body.hipH, n = rig.at('neck'), H = rig.body.head;
  const robe = { y0: h + 0.085, y1: 0.13, r0: [0.118, 0.1] as [number, number], r1: [0.27, 0.27] as [number, number], n: 7, segs: 3 }, rc = skirtChains(rig, robe), locks = hairChains(rig, HAIR); faceBones(rig);
  // Laterne pendelt am Griff, der Schlüsselbund an der linken Hüfte
  const grip = rig.at('wpnR'), ring: V3 = [0.135, h + 0.07, 0.075]; rig.bone('x_lamp', 'wpnR', grip); rig.chain('schluessel', 'hips', [ring, add(ring, [0.02, -0.1, 0.01]), add(ring, [0.03, -0.24, 0.012])], { stiff: 0.03, gravity: 12, drag: 2.6, pad: 0.05, radial: [0.85, 0, 0.5] });
  const s = new Sculpt(rig, detail), form = { chest: 0.95, waist: 0.84, depth: 0.94, bust: 0.55, muscle: 0.3 }, core = trunk(s, form);
  const coat = cloth('#a2443a', '#84322c', { noise: 0.2 }), wool = cloth('#e6d9bd', '#cbb994', { noise: 0.12 }), honey = cloth('#e0b060', '#c98f3e', { noise: 0.18 }), linen = cloth('#efe5cc', '#d3c29c'), hide = leather('#5a3c2a', '#3c281e'), gold = metal('#d6a94c', '#a87c30', { noise: 0.1 }), fine: Paint = { c: '#e2b659', raw: true, noise: 0, ao: false, glow: 0.35 }, skin: Paint = { c: REESA_FACE.tone, raw: true, noise: 0.03, stipple: true, ao: false, glow: 0.42 };
  // Kleid: Mieder und Rock honigfarben, Hemd mit kleinem Ausschnitt
  torso(s, honey, form); s.both(() => boot(s, hide, { shaft: 0.5, size: 0.9, sole: leather('#2a1d17'), cuff: wool }));
  robeSkirt(s, rc, linen, { ...robe, y1: robe.y1 + 0.03, r1: [0.226, 0.226], folds: 8, depth: 0.14, nu: 22, nv: 5 });
  robeSkirt(s, rc, honey, { ...robe, y1: robe.y1 + 0.075, r1: [0.24, 0.24], folds: 6, depth: 0.16, nu: 26, nv: 6, hem: gold, hemW: 0.03 });
  const tail = robeSkirt(s, rc, coat, { ...robe, part: [0.5, 2 * PI - 0.62], folds: 5, depth: 0.28, nu: 28, nv: 7, hem: wool, hemW: 0.05, edge: gold, edgeW: 0.018, lap: () => 0.03, rise: (a) => 0.16 * Math.exp(-(((a - 0.5) / 0.42) ** 2)) + 0.12 * Math.exp(-(((a - 2 * PI + 0.62) / 0.42) ** 2)) - 0.03 * Math.exp(-(((a - PI) / 1.1) ** 2)) });
  sunMark(s, tail, [0.51, 0.42], [0.052, 0.085], gold, { n: 14, from: [0, h - 0.2, 0], w: 0.009, lift: 0.014 }); // gestickte Sonne auf der Rückenbahn
  wrap(s, linen, core, { t0: 0.74, t1: 1.06, az: [-0.62, 0.62], grow: 0.006, nu: 8, nv: 3, hatch: 0.6 }); wrap(s, skin, core, { t0: 0.93, t1: 1.12, az: [-0.5, 0.5], grow: 0.011, nu: 6, nv: 3, drop: (a) => 0.06 * Math.abs(a) * 2 }); wrap(s, skin, core, { t0: 1.03, t1: 1.34, grow: 0.004, nu: 12, nv: 3 });
  s.fine(() => { for (let i = 0; i < 4; i++) { const t = 0.42 + i * 0.09; s.tube([core(-0.16, t, 0.012), core(0.16, t + 0.05, 0.014)], 0.0035, gold, { skin: ['chest', 'spine'], seg: 4, steps: 1, noOcc: true, line: false }); s.tube([core(0.16, t, 0.012), core(-0.16, t + 0.05, 0.014)], 0.0035, gold, { skin: ['chest', 'spine'], seg: 4, steps: 1, noOcc: true, line: false }); } });
  // Mantel: vorn offen, Rücken in einem Stück
  const back = wrap(s, coat, core, { t0: 0.1, t1: 1.06, az: [0.4, 2 * PI - 0.4], grow: 0.018, nu: 18, nv: 7, folds: 0.35, foldN: 7, edge: gold, edgeW: 0.022, drop: () => 0 }); void back;
  s.both(() => { sleeve(s, coat, { to: 0.9, r0: 0.056, r1: 0.05, bell: 0.05, puff: 0.04, cuff: wool, cuffLen: 0.1, cuffR: 0.012, lining: cloth('#4a2320') }); fist(s, skin, { size: 0.82 }); });
  // Wollkragen: liegt breit auf den Schultern, vorn offen, im Nacken hochgestellt
  const shawl = (u: number, v: number): V3 => { const a = lerp(0.34, 2 * PI - 0.34, u), nape = 0.5 - 0.5 * Math.cos(a), k = Math.sin(v * PI * 0.5), top = 0.045 + 0.03 * nape; return [Math.sin(a) * lerp(0.07, 0.185, v ** 0.8), n[1] + top * (1 - v) + 0.018 * Math.sin(v * PI) - 0.055 * k * v - (1 - nape) * 0.1 * v, Math.cos(a) * lerp(0.07, nape > 0.5 ? 0.145 : 0.135, v ** 0.8) - 0.012]; };
  s.cloth(shawl, wool, { skin: ['chest', 'shL'], nu: 22, nv: 5, from: [0, n[1] - 0.1, 0], thick: 0.022, crease: 70, wear: 0.02, hatch: 0.9, shade: (u, v) => 1 + 0.12 * Math.sin(u * 44) * v });
  // Gürtel mit Sonne
  const by = h + 0.105; belt(s, hide, { y: by, r: [0.134, 0.114], h: 0.024 }); const disc: V3 = [0, by, 0.133]; lathe(s, disc, [[0.034, -0.006], [0.036, 0.003], [0.024, 0.008], [0.01, 0.01]], gold, ['hips', 'spine'], { rot: [PI / 2, 0, 0], seg: 12 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, l = i % 2 ? 0.05 : 0.062; s.horn([[Math.sin(a) * 0.034, by + Math.cos(a) * 0.034, 0.133], [Math.sin(a) * (l + 0.012), by + Math.cos(a) * (l + 0.012), 0.131]], 0.0085, gold, { skin: ['hips', 'spine'], seg: 4, steps: 1, flat: 0.4, noOcc: true, line: false }); }
  // Schlüsselbund: Ring und drei große Schlüssel
  const K = ['schluessel0', 'schluessel1'], key = (p: V3, roll: number, yaw: number, z: number, pa: Paint) => s.at(p, [0, yaw, roll], z, () => { hoop(s, [0, -0.03, 0], [0.024, 0.026], 0.0075, pa, K[1]!, { n: 9, line: false }); s.tube([[0, -0.054, 0], [0, -0.158, 0]], 0.0075, pa, { skin: K[1]!, seg: 5, steps: 1, noOcc: true, line: false }); for (const [y, l] of [[-0.122, 0.026], [-0.15, 0.034]] as const) box(s, [l * 0.5, y, 0], [l * 0.5, 0.0085, 0.007], pa, K[1]!, { line: false }); });
  hoop(s, add(ring, [0.02, -0.05, 0.008]), 0.05, 0.007, gold, K[0]!, { rot: [0, 0.95, 0], n: 14 }); const pale: Paint = { c: '#d9d3c2', c2: '#aaa79c', noise: 0.08, ao: false }; key(add(ring, [0.026, -0.09, 0.012]), 0.2, 0.75, 1.3, fine); key(add(ring, [0.022, -0.094, 0.0]), -0.04, 1.0, 1.55, pale); key(add(ring, [0.016, -0.09, -0.012]), -0.26, 1.2, 1.2, gold);
  // Laterne: Messingkäfig um den leuchtenden Splitter
  const L = 'x_lamp', at = (y: number): V3 => add(grip, [0, y, 0]), light = glow('#ffcf74', 1); hoop(s, at(-0.012), 0.03, 0.005, gold, L, { n: 12 }); lathe(s, at(-0.15), [[0.074, 0], [0.09, 0.01], [0.066, 0.042], [0.022, 0.074], [0.012, 0.1]], gold, L, { seg: 8 }); lathe(s, at(-0.338), [[0.066, 0], [0.086, 0.012], [0.08, 0.032], [0.05, 0.04]], gold, L, { seg: 8 });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI + 0.2, x = Math.sin(a), z = Math.cos(a); s.tube([at(-0.3), at(-0.225), at(-0.145)].map((p, k): V3 => [p[0] + x * [0.07, 0.092, 0.072][k]!, p[1], p[2] + z * [0.07, 0.092, 0.072][k]!]), 0.005, gold, { skin: L, seg: 4, steps: 4, noOcc: true }); } s.gem(at(-0.222), 0.028, 0.062, light, { skin: L, seg: 6, noOcc: true, line: false });
  // Kopf und Haar
  throat(s, skin, 0.8); fineFace(s, REESA_FACE); longHair(s, locks, REESA_HAIR, HAIR);
  const f = onFace(s), hx = rig.at('head'), stud = f(-0.074, 0.312, 0.012); s.ball(stud, 0.0028, fine, { skin: 'head', seg: 6, rows: 4, noOcc: true, line: false });
  for (const g of [1, -1]) hoop(s, [hx[0] + g * H * (g > 0 ? 0.392 : 0.352), hx[1] + H * 0.215, hx[2] + H * (g > 0 ? 0.03 : 0.13)], 0.0115, 0.0017, fine, 'head', { rot: [0, g * 1.1, 0], n: 12, line: false }); // links am freien Ohr, rechts vor dem Haar
  s.loft([{ p: [hx[0] + H * 0.345, hx[1] + H * 0.3, 0.004], r: [0.02 * H, 0.034 * H] }, { p: [hx[0] + H * 0.38, hx[1] + H * 0.38, 0], r: [0.03 * H, 0.055 * H] }, { p: [hx[0] + H * 0.395, hx[1] + H * 0.48, -0.008], r: [0.024 * H, 0.05 * H] }, { p: [hx[0] + H * 0.385, hx[1] + H * 0.53, -0.01], r: [0.01 * H, 0.02 * H] }], { ...skin, c: '#d69a80' }, { skin: 'head', seg: 7, caps: true, noOcc: true });
  s.tube([[0.062, n[1] + 0.03, -0.004], [0.05, n[1] - 0.012, 0.052], [0.026, n[1] - 0.05, 0.079], [0, n[1] - 0.066, 0.088], [-0.026, n[1] - 0.05, 0.079], [-0.05, n[1] - 0.012, 0.052], [-0.062, n[1] + 0.03, -0.004]], 0.0021, fine, { skin: ['chest', 'neck'], seg: 4, steps: 14, noOcc: true, line: false }); s.gem([0, n[1] - 0.075, 0.091], 0.0058, 0.009, fine, { skin: 'chest', seg: 6, noOcc: true, line: false });
  const lamp = rig.id('x_lamp'), hand = new Vector3();
  return { key: 'npc_veyra', geometry: s.finish(), rig, style: 'focus', height: 1.7, tip: [0, 0.17, 0], gait: { sway: 0.95, bob: 0.8, swing: 0.55, swingR: 0.12, stride: 0.85, lift: 0.7 }, opts: { handL: 'up', handR: 'up', toeOut: 0.12, wide: -0.01 }, wind: 1.1,
    extra: (c) => { // Laterne hängt lotrecht und schwingt leicht nach; Gesicht lebt
      const { S, t, speed, clip } = c; hand.copy(S.p[lamp]!); S.q[lamp]!.setFromEuler(E.set(0.05 * Math.sin(t * 1.7) + 0.3 * speed, 0.3 * Math.sin(t * 0.4), 0.06 * Math.sin(t * 1.3 + 1), 'YXZ'));
      const talk = clip === 'interact', beam = clip === 'victory' ? 1 : 0.36 + 0.64 * wave(t * 0.23) ** 4, say = talk ? Math.max(0, Math.sin(t * 13) * 0.5 + Math.sin(t * 8.3 + 1) * 0.5) * (0.5 + 0.5 * Math.sin(t * 2.1)) : 0, g = wave(t * 0.31 + 0.4) - 0.5;
      setMien(c, c.mien ?? { lids: Math.max(0.07, blinkAt(t, 1.7)), smile: talk ? 0.55 : beam, smirk: 0.5 * wave(t * 0.17), talk: say, look: [Math.sign(g) * Math.max(0, Math.abs(g) - 0.2) * 1.8, 0.2 * Math.sin(t * 0.7)], brows: talk ? 0.5 * Math.sin(t * 3.1) : 0.2 * Math.sin(t * 0.6), arch: 0.4 * wave(t * 0.13 + 0.2) ** 4 }); },
    ...poised({ hip: [0.015, -0.01, 0], hipR: [0, 0.12, -0.03], spine: [-0.01, -0.03, 0.03], chest: [-0.03, -0.05, 0.02], head: [0.02, 0.03, -0.04], R: [-0.42, -0.36, 0.5], dR: [0, 0, 1], L: [0.32, -0.8, 0.16], dL: [0, 0, 1], fR: [-0.02, 0, 0.06], fL: [0.02, 0, -0.03, 0.05] }, { R: [-0.46, -0.24, 0.52], L: [0.42, -0.46, 0.5], head: [-0.05, -0.1, 0.06], chest: [-0.05, -0.02, 0] }, 4.2, { R: [-0.44, -0.3, 0.52], L: [0.2, -0.36, 0.5], head: [0.04, 0.08, -0.05] }) };
};
const E = new Euler(), wave = (x: number) => 0.5 + 0.5 * Math.sin(x * PI * 2); void Quaternion;

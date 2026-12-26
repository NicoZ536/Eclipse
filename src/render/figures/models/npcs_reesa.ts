/**
 * Reesa, Hüterin des letzten Feuers und des Portals: junge Frau, 1,70 m, langes dunkelbraunes Haar mit warmen Spitzen.
 * Krapproter Reisemantel mit hellem Wollkragen über honigfarbenem Kleid, goldene Sonne am Gürtel und auf dem Rücken, Schlüsselbund an der Hüfte, in der Rechten die Laterne mit dem Splitter.
 */
import { Euler } from 'three';
import type { Capsule } from '../anim/chains';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint } from '../core/sculpt';
import { boot, cloth, fist, glow, leather, metal, torso } from '../parts/body';
import { throat } from '../parts/face';
import { blinkAt, faceBones, fineFace, onFace, setMien, type FineFace } from '../parts/fineface';
import { belt, skirtChains, sunMark } from '../parts/gear';
import { hairChains, longHair, type HairShape } from '../parts/longhair';
import type { Builder } from './index';
import { robeSkirt } from './npcs_robe';
import { PI, add, box, hoop, lathe, lerp, poised, sleeve, trunk, wrap } from './npcs_parts';

export const REESA_FACE: FineFace = { tone: '#d9af93', deep: '#b0755f', warm: '#dd8f7e', iris: '#766a45', rim: '#30291c', brow: '#412d24', lips: '#c98479', lipLow: '#d8988c', scalp: '#2d211d' };
/** Haarfarbe mit wärmeren Spitzen */
export const REESA_HAIR: Paint = { c: '#2d211d', c2: '#6c4a38', raw: true, noise: 0.16, rough: 0.9, ao: false, glow: 0.4 };
/** Der Rumpf und darüber der dicke Kragen, auf dem das Haar liegt */ const CAPS: readonly Capsule[] = [{ a: B.hips, b: B.chest, r: 0.13 }, { a: B.legL, b: B.shinL, r: 0.1 }, { a: B.legR, b: B.shinR, r: 0.1 }, { a: B.shinL, b: B.footL, r: 0.065 }, { a: B.shinR, b: B.footR, r: 0.065 }];
const HAIR: HairShape = { over: true, wavy: 0.013, front: 0.2, back: 0.27, tuck: false };

export const reesa: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.168, hipW: 0.099, spine: 0.12, chest: 0.16, neckH: 0.222, neck: 0.078, shH: 0.165, head: 0.238, armU: 0.265, armL: 0.25, legU: 0.43, legL: 0.425, ankle: 0.085, foot: 0.155 })), h = rig.body.hipH, n = rig.at('neck'), H = rig.body.head;
  const robe = { y0: h + 0.085, y1: 0.13, r0: [0.118, 0.1] as [number, number], r1: [0.27, 0.27] as [number, number], n: 7, segs: 3 }, rc = skirtChains(rig, robe), locks = hairChains(rig, HAIR); faceBones(rig); for (const g of [1, -1]) rig.bone(g > 0 ? 'x_ruffL' : 'x_ruffR', 'chest', [0.1 * g, n[1] - 0.045, -0.005]); rig.bone('x_ruffB', 'chest', [0, n[1] - 0.045, -0.035]); // Mitte des Kragens
  // Laterne pendelt am Griff, der Schlüsselbund an der linken Hüfte
  const grip = rig.at('wpnR'), ring: V3 = [0.142, h + 0.075, 0.1]; rig.bone('x_lamp', 'wpnR', grip); rig.chain('schluessel', 'hips', [ring, add(ring, [0.03, -0.1, 0.02]), add(ring, [0.05, -0.24, 0.03])], { stiff: 0.03, gravity: 12, drag: 2.6, pad: 0.1, radial: [0.8, 0, 0.6] });
  const s = new Sculpt(rig, detail), form = { chest: 0.95, waist: 0.84, depth: 0.94, bust: 0.55, muscle: 0.3 }, core = trunk(s, form);
  const coat = cloth('#b2503f', '#93392f', { noise: 0.2 }), wool = cloth('#e3cfa6', '#c8ab78', { noise: 0.12 }), honey = cloth('#dba750', '#bd8236', { noise: 0.14, raw: true }), linen = cloth('#ead3a2', '#d0b27c'), hide = leather('#5a3c2a', '#3c281e'), gold = metal('#d6a94c', '#a87c30', { noise: 0.1 }), fine: Paint = { c: '#e2b659', raw: true, noise: 0, ao: false, glow: 0.35 }, skin: Paint = { c: REESA_FACE.tone, raw: true, noise: 0.03, stipple: true, ao: false, glow: 0.6 };
  // Kleid: Mieder und Rock honigfarben, Hemd mit kleinem Ausschnitt
  torso(s, honey, form); s.both(() => boot(s, hide, { shaft: 0.5, size: 0.9, sole: leather('#2a1d17'), cuff: wool }));
  robeSkirt(s, rc, honey, { ...robe, y1: robe.y1 + 0.05, r1: [0.24, 0.24], folds: 6, depth: 0.16, nu: 24, nv: 5, hem: linen, hemW: 0.07 });
  const tail = robeSkirt(s, rc, coat, { ...robe, part: [0.5, 2 * PI - 0.62], folds: 5, depth: 0.28, nu: 28, nv: 7, hem: wool, hemW: 0.05, edge: gold, edgeW: 0.018, lap: () => 0.03, rise: (a) => 0.16 * Math.exp(-(((a - 0.5) / 0.42) ** 2)) + 0.12 * Math.exp(-(((a - 2 * PI + 0.62) / 0.42) ** 2)) - 0.03 * Math.exp(-(((a - PI) / 1.1) ** 2)) });
  sunMark(s, tail, [0.51, 0.42], [0.052, 0.085], gold, { n: 14, from: [0, h - 0.2, 0], w: 0.009, lift: 0.014 }); // gestickte Sonne auf der Rückenbahn
  wrap(s, linen, core, { t0: 0.74, t1: 1.06, az: [-0.62, 0.62], grow: 0.006, nu: 8, nv: 3, hatch: 0.6 }); wrap(s, skin, core, { t0: 0.88, t1: 1.12, az: [-0.56, 0.56], grow: 0.011, nu: 6, nv: 3, drop: (a) => 0.06 * Math.abs(a) * 2 }); wrap(s, skin, core, { t0: 1.03, t1: 1.22, grow: 0.003, nu: 12, nv: 3 });
  s.fine(() => { for (let i = 0; i < 4; i++) { const t = 0.42 + i * 0.09; s.tube([core(-0.16, t, 0.012), core(0.16, t + 0.05, 0.014)], 0.0035, gold, { skin: ['chest', 'spine'], seg: 4, steps: 1, noOcc: true, line: false }); s.tube([core(0.16, t, 0.012), core(-0.16, t + 0.05, 0.014)], 0.0035, gold, { skin: ['chest', 'spine'], seg: 4, steps: 1, noOcc: true, line: false }); } });
  // Mantel: vorn offen, Rücken in einem Stück
  wrap(s, coat, core, { t0: 0.1, t1: 1.06, az: [0.4, 2 * PI - 0.4], grow: 0.018, nu: 18, nv: 7, folds: 0.35, foldN: 7, edge: gold, edgeW: 0.022, drop: () => 0 });
  s.both(() => { sleeve(s, coat, { to: 0.9, r0: 0.056, r1: 0.05, bell: 0.022, puff: 0.016, cuff: wool, cuffLen: 0.1, cuffR: 0.008, lining: cloth('#4a2320') }); fist(s, skin, { size: 0.82 }); });
  // Wollkragen: liegt breit auf den Schultern, vorn offen, im Nacken hochgestellt
  const shawl = (u: number, v: number): V3 => { const a = lerp(0.52, 2 * PI - 0.52, u), nape = 0.5 - 0.5 * Math.cos(a), k = Math.sin(v * PI * 0.5), top = lerp(0.03, 0.075, nape ** 0.7); return [Math.sin(a) * lerp(0.066, 0.158, v ** 0.8), n[1] + top * (1 - v) + 0.018 * Math.sin(v * PI) - 0.055 * k * v - (1 - nape) * 0.1 * v, Math.cos(a) * lerp(0.07, nape > 0.5 ? 0.128 : 0.135, v ** 0.8) - 0.012]; };
  const ruff = (part: number) => s.cloth((u, v) => shawl(u, v * part), wool, { skin: ['chest', 'shL'], nu: 20, nv: 4, from: [0, n[1] - 0.1, 0], thick: 0.005, inner: 0.8, line: false, crease: 70, wear: 0.02, hatch: 0.9, shade: (u, v) => 1 + 0.12 * Math.sin(u * 44) * v }); ruff(1);
  s.plug(() => ruff(0.6)); // schließt die Öffnung im Pelz der Modelldatei um den Hals
  // Futter zwischen Hals und Pelz: Aus der Nähe sähe man sonst durch die Lücke ins Dunkle
  const lining = (u: number, v: number): V3 => { const a = lerp(0.85, 2 * PI - 0.85, u); return [Math.sin(a) * lerp(0.046, 0.128, v), n[1] + 0.03 - 0.03 * v, Math.cos(a) * lerp(0.046, 0.1, v) - 0.012]; };
  s.plug(() => s.cloth(lining, { c: '#d2bd94', noise: 0.1, ao: false, glow: 0.3 }, { skin: ['chest', 'neck'], nu: 16, nv: 2, from: [0, n[1] - 0.12, 0], thick: 0.003, line: false, hatch: 0.6 }));
  // Gürtel mit Sonne
  const by = h + 0.105; belt(s, hide, { y: by, r: [0.134, 0.114], h: 0.024 }); const disc: V3 = [0, by, 0.133]; lathe(s, disc, [[0.034, -0.006], [0.036, 0.003], [0.024, 0.008], [0.01, 0.01]], gold, ['hips', 'spine'], { rot: [PI / 2, 0, 0], seg: 12 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, l = i % 2 ? 0.05 : 0.062; s.horn([[Math.sin(a) * 0.034, by + Math.cos(a) * 0.034, 0.133], [Math.sin(a) * (l + 0.012), by + Math.cos(a) * (l + 0.012), 0.131]], 0.0085, gold, { skin: ['hips', 'spine'], seg: 4, steps: 1, flat: 0.4, noOcc: true, line: false }); }
  // Schlüsselbund: Ring und drei große Schlüssel
  s.keep(() => {
    const K = ['schluessel0', 'schluessel1'], key = (p: V3, roll: number, yaw: number, z: number, pa: Paint) => s.at(p, [0, yaw, roll], z, () => { hoop(s, [0, -0.03, 0], [0.024, 0.026], 0.0075, pa, K[1]!, { n: 9, line: false }); s.tube([[0, -0.054, 0], [0, -0.158, 0]], 0.0075, pa, { skin: K[1]!, seg: 5, steps: 1, noOcc: true, line: false }); for (const [y, l] of [[-0.122, 0.026], [-0.15, 0.034]] as const) box(s, [l * 0.5, y, 0], [l * 0.5, 0.0085, 0.007], pa, K[1]!, { line: false }); });
    hoop(s, add(ring, [0.022, -0.05, 0.014]), 0.05, 0.007, gold, K[0]!, { rot: [0, 0.95, 0], n: 14 }); const pale: Paint = { c: '#d9d3c2', c2: '#aaa79c', noise: 0.08, ao: false }; key(add(ring, [0.036, -0.09, 0.024]), 0.2, 0.75, 1.3, fine); key(add(ring, [0.034, -0.094, 0.01]), -0.04, 1.0, 1.55, pale); key(add(ring, [0.03, -0.09, -0.004]), -0.26, 1.2, 1.2, gold);
  });
  // Laterne: Messingkäfig um den leuchtenden Splitter
  s.keep(() => {
    const L = 'x_lamp', at = (y: number): V3 => add(grip, [0, y, 0]), light = glow('#ffcf74', 1); hoop(s, at(-0.012), 0.03, 0.005, gold, L, { n: 12 }); lathe(s, at(-0.15), [[0.074, 0], [0.09, 0.01], [0.066, 0.042], [0.022, 0.074], [0.012, 0.1]], gold, L, { seg: 8 }); lathe(s, at(-0.338), [[0.066, 0], [0.086, 0.012], [0.08, 0.032], [0.05, 0.04]], gold, L, { seg: 8 });
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * PI + 0.4, x = Math.sin(a), z = Math.cos(a); s.tube([at(-0.3), at(-0.225), at(-0.145)].map((p, k): V3 => [p[0] + x * [0.07, 0.092, 0.072][k]!, p[1], p[2] + z * [0.07, 0.092, 0.072][k]!]), 0.0052, gold, { skin: L, seg: 4, steps: 3, noOcc: true }); } s.gem(at(-0.222), 0.036, 0.074, light, { skin: L, seg: 6, noOcc: true, line: false });
  });
  // Kopf und Haar
  s.keep(() => {
    s.ball([0, n[1] - 0.05, n[2] - 0.035], [0.135, 0.05, 0.1], { c: '#6b362f', c2: '#4f2723' }, { skin: 'chest', seg: 12, rows: 6, noOcc: true, line: false }); // Futter unter dem Kragen
    throat(s, skin, 0.9); s.loft([{ p: [0, n[1] - 0.075, n[2] - 0.004], r: [0.125, 0.074] }, { p: [0, n[1] - 0.03, n[2] - 0.004], r: [0.098, 0.064] }, { p: [0, n[1] + 0.022, n[2]], r: [0.05, 0.047] }], skin, { skin: ['chest', 'neck'], seg: 12, noOcc: true, line: false }); fineFace(s, REESA_FACE); longHair(s, locks, REESA_HAIR, HAIR);
    const f = onFace(s), hx = rig.at('head'), stud = f(-0.049, 0.326, 0.008); s.ball(stud, 0.0028, fine, { skin: 'head', seg: 6, rows: 4, noOcc: true, line: false });
    for (const g of [1, -1]) hoop(s, [hx[0] + g * H * 0.31, hx[1] + H * 0.215, hx[2] + H * 0.17], 0.0115, 0.0017, fine, 'head', { rot: [0, g * 1.1, 0], n: 12, line: false }); // lugen vor dem Haar hervor
  });
  s.tube([[1.5, 1.13], [0.95, 1.08], [0.5, 1.0], [0, 0.95], [-0.5, 1.0], [-0.95, 1.08], [-1.5, 1.13]].map(([a, k]) => core(a!, k!, 0.0145)), 0.0023, fine, { skin: ['chest', 'neck'], seg: 4, steps: 12, noOcc: true, line: false }); s.gem(core(0, 0.915, 0.017), 0.0065, 0.011, fine, { skin: 'chest', seg: 6, noOcc: true, line: false });
  const lamp = rig.id('x_lamp');
  return { key: 'npc_veyra', geometry: s.finish(), rig, capsules: [...CAPS, { a: B.chest, b: rig.id('x_ruffB'), r: 0.128 }, ...['x_ruffL', 'x_ruffR'].map((k) => ({ a: rig.id(k), b: rig.id('x_ruffB'), r: 0.088 }))], style: 'focus', height: 1.7, tip: [0, 0.17, 0], gait: { sway: 0.95, bob: 0.8, swing: 0.55, swingR: 0.12, stride: 0.85, lift: 0.7 }, opts: { handL: 'up', handR: 'up', toeOut: 0.12, wide: -0.01 }, wind: 1.1,
    extra: (c) => { // Laterne hängt lotrecht und schwingt leicht nach; Gesicht lebt
      const { S, t, speed, clip } = c; S.q[lamp]!.setFromEuler(E.set(0.05 * Math.sin(t * 1.7) + 0.3 * speed, 0.3 * Math.sin(t * 0.4), 0.06 * Math.sin(t * 1.3 + 1), 'YXZ'));
      const talk = clip === 'interact', beam = clip === 'victory' ? 1 : 0.36 + 0.64 * wave(t * 0.23) ** 4, say = talk ? Math.max(0, Math.sin(t * 13) * 0.5 + Math.sin(t * 8.3 + 1) * 0.5) * (0.5 + 0.5 * Math.sin(t * 2.1)) : 0, g = wave(t * 0.31 + 0.4) - 0.5;
      setMien(c, c.mien ?? { lids: Math.max(0.07, blinkAt(t, 1.7)), smile: talk ? 0.55 : beam, smirk: 0.5 * wave(t * 0.17), talk: say, look: [Math.sign(g) * Math.max(0, Math.abs(g) - 0.2) * 1.8, 0.2 * Math.sin(t * 0.7)], brows: talk ? 0.5 * Math.sin(t * 3.1) : 0.2 * Math.sin(t * 0.6), arch: 0.4 * wave(t * 0.13 + 0.2) ** 4 }); },
    ...poised({ hip: [0.015, -0.01, 0], hipR: [0, 0.12, -0.03], spine: [-0.01, -0.03, 0.03], chest: [-0.03, -0.05, 0.02], head: [0.02, 0.03, -0.04], R: [-0.09, -0.58, 0.46], dR: [0, 0, 1], L: [0.12, -0.92, 0.09], dL: [0, 0, 1], fR: [-0.02, 0, 0.06], fL: [0.02, 0, -0.03, 0.05] }, { R: [-0.2, -0.42, 0.52], L: [0.42, -0.46, 0.5], head: [-0.05, -0.1, 0.06], chest: [-0.05, -0.02, 0] }, 4.2, { R: [-0.18, -0.48, 0.5], L: [0.2, -0.36, 0.5], head: [0.04, 0.08, -0.05] }) };
};
const E = new Euler(), wave = (x: number) => 0.5 + 0.5 * Math.sin(x * PI * 2);

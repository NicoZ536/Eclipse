/** Begleiter: Aldric (alter Wächter), Ilvara (Arkanistin), Renn (Jäger), Seraphe (Seelenheilerin). Umhangfarbe über look.tint. */
import type { Builder } from './index';
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import type { ExtraCtx } from '../model';
import { arm, boot, bone, cloth, fist, glow, hairCap, head, leather, leg, metal, skin, strands, tinted, torso } from '../parts/body';
import { belt, cape, capeChains, cowl, cuirass, fur, gauntlet, greave, pauldron, skirtChains, strap, tassets, vambrace } from '../parts/gear';
import { gorget } from '../parts/helms';
import { TIER_GLOW, shield, sword } from '../parts/weapons';
import { PI, banner, bannerChain, bellSleeve, lantern, lerp, robe, shoulderSkin } from './soulcaller_parts';
import { beard, hairChains, halo, haloStaff, hat, hipPetals, longHair, longbow, moonstaff, petals, quiver, sweptHair, veil, veilChains, wingCollar } from './companions_parts';

const keyOf = (id: string, l: { weapon: string; armorTier: number; weaponTier: number }) => `${id}|${l.weapon}|${l.armorTier}|${l.weaponTier}`;
/** Metallkante je Rüstungsstufe */
const edge = (t: number) => metal(['#8d8674', '#a19880', '#b3a887', '#bda565', '#d3ab58', '#c98a72'][t]!, undefined, { rough: 0.35 });

/** Aldric: graubärtig, stahlblaue alte Platte, Pelzkragen, Wappenrock. */
const aldric: Builder = (look, detail) => {
  const t = look.armorTier, wt = look.weaponTier, rig = bipedRig(body({ shW: 0.226, hipW: 0.116, neckH: 0.215, head: 0.238, armU: 0.295, legU: 0.43, legL: 0.42 })), hip = rig.body.hipH;
  const shape = { y1: 0.3, w0: 0.2, w1: 0.31, z0: -0.18, z1: -0.33, cols: 3, segs: 4 }, cn = capeChains(rig, shape), front: V3[] = [[0, hip + 0.05, 0.15], [0, hip - 0.15, 0.185], [0, hip - 0.34, 0.2], [0, hip - 0.52, 0.205]]; bannerChain(rig, 'rock', 'hips', front, [0, 0, 1], { pad: 0.06, stiff: 0.08 });
  const s = new Sculpt(rig, detail), st = metal('#6c7e99', '#43536c'), worn = metal('#7b889c', '#505c70'), tr = edge(t), mail = metal('#525a68', '#3a404c', { noise: 0.45 }), lth = leather('#5b4231', '#3e2d22'), tab = tinted('#a6a6b2', '#62626f'), pale: Paint = cloth('#c9bfa6', '#a89c82'), flesh = skin('#bd957e', '#9c7561'), grey = cloth('#d2cec4', '#8f8b88', { noise: 0.2 });
  torso(s, mail, { chest: 1.02, waist: 1.12, depth: 1.06, belly: 0.25 }); s.both((sd) => { arm(s, mail, { r: 1.12, muscle: 1.1 }); leg(s, lth, { r: 1.14 }); fist(s, lth, { size: 1.12 }); boot(s, lth, { sole: leather('#2b211b'), shaft: 0.5, size: 1.18, cuff: pale }); gauntlet(s, sd > 0 ? st : lth, { trim: tr, k: 1.12 }); vambrace(s, sd > 0 ? st : lth, { trim: tr, k: 1.12, elbow: sd > 0 }); greave(s, worn, { trim: tr, k: 1.14, thigh: false }); });
  cuirass(s, st, { trim: tr, k: 1.03, depth: 1.12, belly: false }); tassets(s, worn, { trim: tr, len: 0.25, k: 1.14 });
  // breiter Gurt mit Horn und Taschen
  belt(s, lth, { buckle: tr, pouch: leather('#6b513c', '#49382b'), pouches: 2, r: [0.168, 0.138], h: 0.036 }); s.horn([[-0.2, hip + 0.02, -0.05], [-0.235, hip - 0.09, -0.02], [-0.2, hip - 0.17, 0.05], [-0.15, hip - 0.18, 0.12]], 0.034, bone(), { skin: 'hips', seg: 7, steps: 8, ribs: 0.05, tip: 0.3 });
  const big = { trim: tr, size: 1.36 + t * 0.02, layers: 4, flare: 0.34 }; pauldron(s, st, big); s.right(() => pauldron(s, worn, { ...big, size: 0.98, layers: 2, flare: 0.16 }));
  strap(s, lth, [0.17, 1.4, 0.13], [-0.13, 1.06, 0.13], { w: 0.022, bulge: 0.085 }); gorget(s, st, { trim: tr, k: 1.12 }); fur(s, cloth('#7d6a56', '#a8977f', { noise: 0.3 }), { n: 18, len: 0.12, r: 1.2, y: rig.at('neck')[1] - 0.03, rows: 2 });
  cape(s, cn, tab, { ...shape, hem: pale, wear: 0.12, folds: 1.25, nv: 10 }); banner(s, 'rock', tab, front, { w0: 0.11, w1: 0.125, hem: pale, edge: pale, wear: 0.08, folds: 0.5, rune: pale });
  head(s, flesh, { age: 1, browRidge: 1.35, brow: { c: '#d8d4ca' }, nose: 1.2, jaw: 1.1, cheek: 1.1, eyes: { c: '#31506e', ao: false } }); hairCap(s, grey, { r: 1.03, front: -0.18, back: 0.7 }); sweptHair(s, grey, lth); beard(s, grey, 0.24);
  const c = rig.at('head'), H = rig.body.head; for (const sg of [1, -1]) s.plate((u, v) => { const a = lerp(sg * 0.02, sg * 1.75, u); return [Math.sin(a) * H * 0.415, c[1] + H * (0.72 + 0.05 * Math.cos(a) - v * 0.1), c[2] + 0.004 + Math.cos(a) * H * 0.5]; }, st, { skin: 'head', trimPaint: tr, nu: 4, nv: 1, trim: 0.18, from: [0, c[1] + H * 0.6, c[2]], thick: 0.008 }); s.gem([0, c[1] + H * 0.72, c[2] + H * 0.53], 0.016, 0.026, glow('#6fb0ff', 0.7), { skin: 'head', noOcc: true });
  let tip = 1; s.weapon('R', (k) => { tip = sword(s, k, wt, { len: 0.88, w: 0.05 }); });
  s.held('L', (k) => s.at([0, 0, 0], [0, 0, 0], [1.16, 0.92, 1], () => { const face = cloth('#7c9ac6', '#4c6690', { noise: 0.3 }); shield(s, k, wt, face); for (const [x, y] of [[0.2, 0.26], [-0.2, 0.26], [0.2, -0.05], [-0.2, -0.05]] as const) s.gem([x, y, 0.052], 0.018, 0.02, tr, { skin: k, rot: [PI / 2, 0, 0], noOcc: true, seg: 6 }); }));
  return { key: keyOf('c_guardian', look), geometry: s.finish(), rig, style: 'shield', height: 1.9, tip: [0, 0, tip], gait: { swingR: 0.35, swing: 0.3, sway: 1, bob: 1.15 }, stance: { spine: [0.09, 0.08, 0], chest: [0.05, 0.12, 0], head: [-0.06, 0, 0] }, opts: { handL: 'up', wide: 0.035 } };
};

/** Ilvara: hohe Gestalt, silberblondes langes Haar, Fächerkragen, Mondstab. */
const ilvara: Builder = (look, detail) => {
  const t = look.armorTier, wt = look.weaponTier, rig = bipedRig(body({ shW: 0.17, hipW: 0.098, neckH: 0.225, neck: 0.1, head: 0.222, armU: 0.285, armL: 0.265, legU: 0.465, legL: 0.46, foot: 0.155 })), hip = rig.body.hipH, sh = rig.at('armL')[1], hairY = hip + 0.02;
  const rs = { y1: 0.07, r0: [0.138, 0.112] as [number, number], r1: [0.27, 0.3] as [number, number], n: 7, segs: 3 }, rn = skirtChains(rig, { ...rs, pad: 0.05 }), hn = hairChains(rig, hairY), shape = { name: 'cape', y0: sh - 0.02, y1: 0.05, w0: 0.13, w1: 0.27, z0: -0.13, z1: -0.42, cols: 3, segs: 4 }, cn = capeChains(rig, shape);
  const front: V3[] = [[0, hip + 0.06, 0.125], [0, hip - 0.2, 0.19], [0, hip - 0.45, 0.245], [0, hip - 0.72, 0.29]]; bannerChain(rig, 'front', 'hips', front, [0, 0, 1], { pad: 0.075 }); { const p = rig.at('wpnR'); rig.bone('x_orb', 'wpnR', [p[0], p[1], p[2] + 0.98]); }
  const s = new Sculpt(rig, detail), silver = metal('#b4bccb', '#8793aa'), pale = cloth('#c3cbd8', '#8c99b0', { noise: 0.1 }), deep = cloth('#56637f', '#7f8ca6'), tab = tinted('#a8a8b4', '#5f5f6c'), flesh = skin('#e0c0ad', '#c79f8c'), hair = cloth('#ece4cf', '#bdb3a6', { noise: 0.08 }), gl = glow(TIER_GLOW[Math.max(2, wt)]!, 0.85);
  torso(s, pale, { waist: 0.84, bust: 0.85, hip: 1.02, chest: 0.98, depth: 0.94 });
  s.both((sd) => { arm(s, pale, { r: 0.84, sleeve: 0.1, to: 0.6 }); arm(s, deep, { r: 0.86, from: 0.52 }); fist(s, deep, { size: 0.9, open: sd > 0 ? 1 : 0 }); leg(s, deep, { r: 0.92 }); boot(s, deep, { sole: leather('#39404e'), shaft: 0.5, size: 0.88 }); bellSleeve(s, tab, { hem: silver, r: 0.108, drop: 0.2, from: -0.18 }); });
  robe(s, rn, pale, { ...rs, hem: deep, folds: 1, n: 10, dark: 0.8 }); banner(s, 'front', tab, front, { w0: 0.06, w1: 0.13, edge: silver, hem: silver, point: 0.12, folds: 0.6, rune: gl }); hipPetals(s, [deep, pale], rn, { n: 9, len: 0.36, r: [0.15, 0.122] });
  // Mieder aus geschnürten Bahnen, Hüftgürtel als Sichel
  const Y = (k: number) => hip + (sh - hip) * k; for (const sg of [1, -1]) s.plate((u, v) => { const a = lerp(sg * 0.1, sg * 2.3, u), y = Y(lerp(0.66 - 0.1 * Math.abs(Math.sin(a)), 0.04, v)), w = 1 - 0.17 * Math.exp(-(((v - 0.62) / 0.3) ** 2)); return [Math.sin(a) * 0.152 * w, y - 0.03 * Math.cos(a) * v, Math.cos(a) * (0.124 + 0.026 * Math.max(0, 1 - v * 2)) * w]; }, deep, { skin: ['spine', 'chest', 'hips'], trimPaint: silver, nu: 5, nv: 4, trim: 0.07, from: [0, Y(0.3), 0], thick: 0.01, hatch: 0.1 });
  for (let i = 0; i < 3; i++) s.tube([[-0.028, Y(0.5 - i * 0.13), 0.138 - i * 0.006], [0.028, Y(0.45 - i * 0.13), 0.138 - i * 0.006]], 0.005, silver, { skin: ['spine', 'chest'], seg: 4, steps: 1, noOcc: true }); s.gem([0, Y(0.64), 0.142], 0.02, 0.034, gl, { skin: 'chest', noOcc: true });
  belt(s, deep, { y: hip + 0.015, r: [0.155, 0.125], h: 0.018, buckle: silver }); s.both(() => s.horn([[0.02, hip + 0.02, 0.146], [0.1, hip - 0.03, 0.14], [0.17, hip + 0.02, 0.06]], 0.018, silver, { skin: 'hips', seg: 5, steps: 5 }));
  // linke Schulter: Silberlamellen, Kragen
  pauldron(s, silver, { trim: metal('#cfd6e2'), size: 0.82 + t * 0.03, layers: 3, flare: 0.5, glow: gl }); s.right(() => cowlet(s, tab, silver)); wingCollar(s, tab, silver, 0.2); cape(s, cn, tab, { ...shape, hem: silver, folds: 1.3, nv: 10, nu: 12 });
  head(s, flesh, { brow: { c: '#c9bda6' }, eyes: glow('#5aa2ff', 0.55), jaw: 0.72, cheek: 1.15, nose: 0.8, browRidge: 0.5, lips: '#a86a66' }); hairCap(s, hair, { r: 1.1, front: -0.1, back: 1 }); longHair(s, hn, hair, hairY);
  const c = rig.at('head'), H = rig.body.head, sideLock: Skin = ['head', 'neck', 'chest']; s.both((sd) => strands(s, hair, [{ pts: [[H * 0.06, c[1] + H * 0.99, c[2] + H * 0.2], [H * 0.32, c[1] + H * 0.78, c[2] + H * 0.34], [H * 0.42, c[1] + H * 0.4, c[2] + H * 0.2], [H * 0.4, c[1] - H * 0.15, c[2] + H * 0.22], [H * 0.34, c[1] - H * (sd > 0 ? 1.1 : 0.7), c[2] + H * 0.38]], r: 0.026, flat: 0.6 }, { pts: [[H * 0.1, c[1] + H * 1.0, c[2]], [H * 0.42, c[1] + H * 0.72, c[2] + H * 0.05], [H * 0.47, c[1] + H * 0.2, c[2] - H * 0.05], [H * 0.4, c[1] - H * 0.5, c[2] - H * 0.1]], r: 0.03, flat: 0.6 }], sideLock));
  s.both(() => { s.tube([[0, c[1] + H * 0.76, c[2] + H * 0.46], [H * 0.25, c[1] + H * 0.8, c[2] + H * 0.38], [H * 0.42, c[1] + H * 0.78, c[2] + H * 0.05]], 0.0085, silver, { skin: 'head', seg: 5, steps: 5, noOcc: true }); for (let i = 0; i < 3; i++) s.horn([[H * (0.4 - i * 0.02), c[1] + H * (0.78 - i * 0.12), c[2] + H * 0.12], [H * (0.52 - i * 0.02), c[1] + H * (0.92 - i * 0.16), c[2] - H * 0.12], [H * (0.56 - i * 0.03), c[1] + H * (1.12 - i * 0.26), c[2] - H * (0.62 - i * 0.08)]], 0.021 - i * 0.003, silver, { skin: 'head', seg: 5, steps: 5, noOcc: true, flat: 0.45, taper: 1.7 }); s.horn([[H * 0.12, c[1] + H * 0.8, c[2] + H * 0.45], [H * 0.13, c[1] + H * 1.0, c[2] + H * 0.44]], 0.011, silver, { skin: 'head', seg: 4, steps: 2, noOcc: true }); }); s.gem([0, c[1] + H * 0.8, c[2] + H * 0.5], 0.016, 0.03, gl, { skin: 'head', noOcc: true });
  let tip = 1; s.weapon('R', (k) => { tip = moonstaff(s, k, wt, 'x_orb'); }); const orb = rig.id('x_orb');
  return { key: keyOf('c_arcanist', look), geometry: s.finish(), rig, style: 'staff', height: 1.95, tip: [0, 0, tip], gait: { swing: 0.25, swingR: 0.1, sway: 1.1, bob: 0.8, stride: 1 }, stance: { R: [-0.52, -0.52, 0.28], L: [0.2, -0.62, 0.5], head: [0.02, 0, 0] }, opts: { wide: -0.005 }, extra: (x) => spinOrb(x, orb) };
};
/** kurzer Schulterflügel aus Tuch (links gebaut) */
function cowlet(s: Sculpt, p: Paint, hem: Paint) { const a = s.rig.at('armL'); s.cloth((u, v) => { const q = lerp(-1.9, 1.9, u), r = lerp(0.05, 0.115, v ** 0.7); return [a[0] - 0.02 + Math.cos(q) * r * 1.05, a[1] + 0.085 - v * 0.14 - 0.02 * Math.cos(q) * v, a[2] + Math.sin(q) * r * 1.15]; }, p, { skin: ['armL', 'shL'], nu: 9, nv: 3, from: [a[0] - 0.02, a[1] - 0.08, a[2]], hem, hemW: 0.12, thick: 0.01, shade: (u, v) => 1 + 0.25 * v * Math.sin(u * 22) }); }
const qa = new THREE.Quaternion(), va = new THREE.Vector3(), vb = new THREE.Vector3(), UP = new THREE.Vector3(0, 0, 1);
/** Kristall bzw. Seelenlicht dreht sich und wippt entlang des Stabs. */
function spinOrb(x: ExtraCtx, i: number) { const S = x.S; S.q[i]!.multiply(qa.setFromAxisAngle(UP, x.t * 1.1)); S.p[i]!.add(va.set(0, 0, 0.014 * Math.sin(x.t * 2.3)).applyQuaternion(S.q[B.wpnR]!)); }

/** Renn: Waldläufer mit Federhut, Köcher, kurzem Umhang und Langbogen. */
const renn: Builder = (look, detail) => {
  const t = look.armorTier, wt = look.weaponTier, rig = bipedRig(body({ shW: 0.196, hipW: 0.1, head: 0.228, armU: 0.29, armL: 0.268, legU: 0.46, legL: 0.45 })), hip = rig.body.hipH;
  const shape = { y1: 0.56, w0: 0.17, w1: 0.27, z0: -0.15, z1: -0.27, cols: 3, segs: 3 }, cn = capeChains(rig, shape), sk = { y1: hip - 0.27, r0: [0.152, 0.122] as [number, number], r1: [0.225, 0.205] as [number, number], n: 6, segs: 2, name: 'tun' }, tn = skirtChains(rig, { ...sk, pad: 0.05, stiff: 0.12 });
  { const p = rig.at('wpnL'), r = rig.at('wpnR'); rig.bone('x_nock', 'wpnL', [p[0], p[1] + 0.1, p[2]]); rig.bone('x_arrow', 'wpnR', r); }
  const s = new Sculpt(rig, detail), tr = edge(Math.min(t, 3)), green = cloth('#4c5a3c', '#66744c'), jerkin = leather('#6e4e35', '#4c3524'), dark = leather('#5a4333', '#3f2f25'), trous = cloth('#7f7460', '#5f5648'), shirt = cloth('#d6caa8', '#a89b7c'), tab = tinted('#a2a2a8', '#5b5b64'), flesh = skin('#c99b7d', '#a5785c'), hair = cloth('#8a5a38', '#5c3b26'), f1 = cloth('#b9553a', '#e0c79a', { noise: 0.05 }), f2 = cloth('#d8cba8', '#6f7a55', { noise: 0.05 });
  torso(s, green, { chest: 1, waist: 0.94 }); s.both((sd) => { arm(s, shirt, { r: 1.04, sleeve: 0.35, to: 0.58 }); arm(s, shirt, { r: 0.94, from: 0.5 }); leg(s, trous, { r: 1.04, baggy: 0.08 }); fist(s, sd > 0 ? flesh : dark, { size: 1.0 }); boot(s, dark, { sole: leather('#2c221b'), shaft: 0.74, cuff: jerkin, size: 1.04 }); vambrace(s, sd > 0 ? jerkin : dark, { trim: tr, k: sd > 0 ? 1.12 : 0.95, elbow: false }); strapRing(s, jerkin); });
  robe(s, tn, green, { ...sk, hem: jerkin, wear: 0.14, folds: 1.1, n: 8, nu: 24, dark: 0.7 }); hipPetals(s, [jerkin, leather('#8f6f4c', '#6a4d35')], tn, { n: 7, len: 0.2, w: 0.062, r: [0.162, 0.132] });
  // Oberschenkelriemen mit Beinling
  { const l = rig.at('legL'); s.both((sd) => { for (const y of sd > 0 ? [0.36] : [0.24, 0.31]) s.loft([{ p: [l[0], l[1] - y - 0.016, 0.006], r: 0.074 }, { p: [l[0], l[1] - y - 0.012, 0.006], r: 0.084 }, { p: [l[0], l[1] - y + 0.012, 0.006], r: 0.086 }, { p: [l[0], l[1] - y + 0.016, 0.006], r: 0.074 }], dark, { skin: 'legL', seg: 9, flat: true, crease: 25 }); }); }
  // Lederkoller mit überlappenden Bahnen
  cuirass(s, jerkin, { trim: leather('#a98a62'), k: 0.99, depth: 1.02, belly: true, ridge: 0.3 }); for (let i = 0; i < 3; i++) s.tube([[-0.024, 1.36 - i * 0.05, 0.172], [0.026, 1.35 - i * 0.05, 0.172]], 0.006, tr, { skin: 'chest', seg: 4, steps: 1, noOcc: true });
  s.both(() => { for (let i = 0; i < 2; i++) s.at([0.075, 1.3 - i * 0.075, 0.158 - i * 0.012], [0.05, 0.45, 0], 1, () => s.loft([{ p: [0, -0.03, 0], r: [0.024, 0.01], n: 4 }, { p: [0, 0.0, 0.004], r: [0.03, 0.016], n: 4 }, { p: [0, 0.024, 0.002], r: [0.031, 0.013], n: 4 }, { p: [0, 0.03, 0], r: [0.024, 0.006], n: 4 }], leather('#8f6f4c'), { skin: 'chest', seg: 8, flat: true, caps: true, crease: 30 })); });
  belt(s, dark, { buckle: tr, pouch: leather('#7a5f43', '#57422f'), pouches: 4, r: [0.166, 0.136] }); strap(s, dark, [0.16, 1.41, 0.125], [-0.14, 1.03, 0.13], { w: 0.024, bulge: 0.075 }); strap(s, dark, [0.16, 1.41, -0.12], [-0.15, 1.03, -0.13], { w: 0.024, bulge: 0.05 });
  // Jagdmesser am Gürtel
  s.at([-0.19, hip + 0.03, 0.03], [0.25, 0, -0.12], 1, () => { s.loft([{ p: [0, -0.24, 0], r: [0.006, 0.012] }, { p: [0, -0.18, 0], r: [0.013, 0.024] }, { p: [0, 0, 0], r: [0.016, 0.03] }], dark, { skin: 'hips', seg: 6, caps: true }); s.tube([[0, 0.01, 0], [0, 0.1, 0.006]], 0.014, bone(), { skin: 'hips', seg: 6, steps: 2 }); s.gem([0, 0.0, 0], 0.024, 0.016, tr, { skin: 'hips' }); });
  s.right(() => pauldron(s, jerkin, { trim: tr, size: 0.96 + t * 0.02, layers: 3, flare: 0.22 })); cape(s, cn, tab, { ...shape, hem: { c: '#8f8463', rough: 0.9 }, wear: 0.16, folds: 1.25, nv: 7, nu: 12 }); quiver(s, leather('#8a6a4a', '#5f4731'), dark, [f1, f2, f2]); cowl(s, tab, { w: 0.9, h: 0.075, drop: 0.17, edge: { c: '#8f8463' } });
  // Halstuch, zurückgeschlagene Kapuze
  const nk = rig.at('neck'); for (let i = 0; i < 2; i++) s.tube([0, 1, 2, 3, 4, 5, 6, 7, 8].map((k): V3 => { const a = (k / 8) * 2 * PI; return [Math.sin(a) * (0.082 + i * 0.014), nk[1] + 0.07 - i * 0.035 + 0.012 * Math.cos(a), nk[2] + Math.cos(a) * (0.08 + i * 0.012)]; }), (v) => 0.026 - 0.005 * Math.sin(v * 9), i ? tab : f1, { skin: ['neck', 'chest'], seg: 6, steps: 12, caps: false });
  head(s, flesh, { brow: { c: '#5c3b26' }, eyes: { c: '#3f5c38', ao: false }, jaw: 1.05, nose: 1.1, browRidge: 1.1 }); hairCap(s, hair, { r: 1.05, front: -0.05, back: 1.05 }); const c = rig.at('head'), H = rig.body.head;
  s.both(() => strands(s, hair, [{ pts: [[H * 0.36, c[1] + H * 0.62, c[2] + H * 0.14], [H * 0.42, c[1] + H * 0.35, c[2] + H * 0.16], [H * 0.38, c[1] + H * 0.08, c[2] + H * 0.2]], r: 0.022 }, { pts: [[H * 0.3, c[1] + H * 0.5, c[2] - H * 0.32], [H * 0.36, c[1] + H * 0.12, c[2] - H * 0.42], [H * 0.3, c[1] - H * 0.12, c[2] - H * 0.5]], r: 0.03 }])); s.horn([[0, c[1] + H * 0.06, c[2] + H * 0.36], [0, c[1] - H * 0.08, c[2] + H * 0.4], [0, c[1] - H * 0.2, c[2] + H * 0.36]], 0.026, hair, { skin: 'head', seg: 5, steps: 3 }); s.both(() => s.horn([[0.004, c[1] + H * 0.265, c[2] + H * 0.45], [0.028, c[1] + H * 0.245, c[2] + H * 0.43], [0.05, c[1] + H * 0.21, c[2] + H * 0.37]], 0.011, hair, { skin: 'head', seg: 4, steps: 3 }));
  hat(s, leather('#6d7350', '#4c5238'), dark, [f1, f2]);
  s.weapon('L', (k) => longbow(s, k, wt, 'x_nock', tab));
  // Pfeil in der Zughand: nur beim Spannen sichtbar
  s.at(rig.at('x_arrow'), [PI / 2, 0, 0], 1, () => { const o = { skin: 'x_arrow', noOcc: true }; s.tube([[0, 0, 0], [0, 0.72, 0]], 0.0065, bone('#c9b48a'), { ...o, seg: 4, steps: 1 }); s.blade([{ y: 0.7, w: 0.004 }, { y: 0.72, w: 0.022 }, { y: 0.82, w: 0.001 }], metal('#9aa4b4'), wt >= 2 ? glow(TIER_GLOW[wt]!, 0.7) : metal('#dfe6f2'), o); s.both2(() => s.blade([{ y: 0.02, w: 0.004, x: 0.004 }, { y: 0.05, w: 0.016, x: 0.016 }, { y: 0.14, w: 0.003, x: 0.004 }], f1, f1, { ...o, line: false })); });
  const nock = rig.id('x_nock'), arrow = rig.id('x_arrow');
  return { key: keyOf('c_hunter', look), geometry: s.finish(), rig, style: 'bow', height: 1.95, gait: { swing: 0.25, swingR: 0.9, sway: 0.9, bob: 1 }, stance: { spine: [0.07, 0.1, 0], head: [-0.04, 0, 0] }, opts: { wide: 0.02 }, extra: (x) => drawBow(x, nock, arrow) };
};
/** Lederriemen um den Oberarm */
function strapRing(s: Sculpt, p: Paint) { const a = s.rig.at('armL'), f = s.rig.at('foreL'), m: V3 = [lerp(a[0], f[0], 0.68), lerp(a[1], f[1], 0.68), a[2]]; s.at(m, [0, 0, 0.32], 1, () => s.loft([{ p: [0, -0.014, 0], r: 0.054 }, { p: [0, -0.01, 0], r: 0.063 }, { p: [0, 0.01, 0], r: 0.064 }, { p: [0, 0.014, 0], r: 0.054 }], p, { skin: 'armL', seg: 8, flat: true, crease: 25 })); }
const BOWS = new Set(['bow', 'attack1', 'attack2', 'attack3', 'heavy', 'cast']);
/** Sehne und Pfeil folgen der Zughand, beim Lösen schnellt die Sehne zurück. */
function drawBow(x: ExtraCtx, nock: number, arrow: number) {
  const S = x.S, on = BOWS.has(x.clip) && x.u > 0.27 && x.u < 1.03; S.s[arrow] = on ? S.s[B.wpnR]! : 0.0001; if (!on) { if (BOWS.has(x.clip) && x.u >= 1.03 && x.u < 1.5) S.p[nock]!.add(va.set(0, 0.02 * Math.sin(x.u * 90) * (1.5 - x.u), 0).applyQuaternion(S.q[B.wpnL]!)); return; }
  va.copy(S.p[B.wpnR]!); S.p[nock]!.lerp(va, Math.min(1, (x.u - 0.27) * 8)); va.copy(S.p[nock]!); S.p[arrow]!.copy(va); vb.copy(S.p[B.wpnL]!).sub(va).normalize(); S.q[arrow]!.setFromUnitVectors(UP, vb);
}

/** Seraphe: helle Gewänder, Schleier, Strahlenkranz, Stab mit warmem Seelenlicht. */
const seraphe: Builder = (look, detail) => {
  const t = look.armorTier, wt = look.weaponTier, rig = bipedRig(body({ shW: 0.174, hipW: 0.1, neckH: 0.225, head: 0.224, armU: 0.275, armL: 0.262, legU: 0.45, legL: 0.44, foot: 0.15 })), hip = rig.body.hipH, sh = rig.at('armL')[1], veilY = hip - 0.12;
  const rs = { y1: 0.06, r0: [0.145, 0.118] as [number, number], r1: [0.29, 0.3] as [number, number], n: 7, segs: 3 }, rn = skirtChains(rig, { ...rs, pad: 0.05 }), vn = veilChains(rig, veilY);
  const front: V3[] = [[0, sh - 0.06, 0.14], [0, hip + 0.1, 0.15], [0, hip - 0.16, 0.19], [0, hip - 0.45, 0.25], [0, hip - 0.74, 0.29]], back = front.map((p): V3 => [0, p[1] - 0.02, -p[2] - 0.02]); bannerChain(rig, 'stola', 'chest', front, [0, 0, 1], { pad: 0.075, stiff: 0.09 }); bannerChain(rig, 'stolb', 'chest', back, [0, 0, -1], { pad: 0.075, stiff: 0.06 });
  const lampAt: V3 = [0.2, hip + 0.02, 0.05]; rig.chain('lamp', 'hips', [lampAt, [lampAt[0], lampAt[1] - 0.12, lampAt[2]], [lampAt[0], lampAt[1] - 0.3, lampAt[2]]], { stiff: 0.02, gravity: 9, drag: 1.8, pad: 0.08 }); { const p = rig.at('wpnR'); rig.bone('x_orb', 'wpnR', [p[0], p[1], p[2] + 0.89]); }
  const s = new Sculpt(rig, detail), gold = metal('#cda95e', '#93743a', { rough: 0.3 }), ivory = cloth('#e2dac6', '#b3a88e', { noise: 0.08 }), linen = cloth('#b7ac94', '#8d826c'), tab = tinted('#aeaeb4', '#6a6a74'), flesh = skin('#d9ae92', '#b98a6f'), soul = glow('#6be8c4', 0.9), warm = glow('#ffd48a', 0.8);
  torso(s, ivory, { waist: 0.88, bust: 0.7, chest: 0.98, depth: 0.96 });
  s.both((sd) => { arm(s, ivory, { r: 0.92, sleeve: 0.3, to: 0.6 }); arm(s, linen, { r: 0.86, from: 0.52 }); fist(s, flesh, { size: 0.9, open: sd > 0 ? 1 : 0 }); leg(s, linen, { r: 0.95 }); boot(s, leather('#8c7658', '#6a583f'), { sole: leather('#4d3f2e'), shaft: 0.35, size: 0.9 }); bellSleeve(s, ivory, { hem: gold, r: 0.115, drop: 0.17, from: -0.2 }); });
  robe(s, rn, ivory, { ...rs, hem: linen, n: 9, folds: 1.1, dark: 0.78 });
  hipPetals(s, [linen, ivory], rn, { n: 8, len: 0.42, w: 0.075, r: [0.15, 0.124] }); banner(s, 'stola', tab, front, { w0: 0.075, w1: 0.12, edge: gold, hem: gold, point: 0.1, folds: 0.45, rune: gold, nv: 9 }); banner(s, 'stolb', tab, back, { w0: 0.08, w1: 0.13, edge: gold, hem: gold, point: 0.1, folds: 0.8, nv: 9 });
  belt(s, leather('#8c7452', '#6a5538'), { r: [0.156, 0.158], h: 0.02, buckle: gold }); s.tube([[0.15, hip + 0.04, 0.06], [0.08, hip - 0.03, 0.165], [-0.05, hip - 0.06, 0.18], [-0.14, hip + 0.03, 0.09]], 0.011, linen, { skin: 'hips', seg: 5, steps: 6 }); for (const [x, l] of [[-0.03, 0.2], [-0.06, 0.26]] as const) s.tube([[x, hip - 0.055, 0.186], [x, hip - 0.055 - l, 0.24]], (v) => 0.008 + 0.008 * v ** 6, linen, { skin: 'hips', seg: 5, steps: 4 });
  lantern(s, [lampAt[0], lampAt[1] - 0.05, lampAt[2]], gold, soul, 'lamp1', 1.05);
  petals(s, [ivory, tab], shoulderSkin, { rows: 2, n: 10, len: 0.2 }); s.gem([0, sh - 0.02, 0.15], 0.022, 0.03, soul, { skin: 'chest', noOcc: true }); if (t >= 3) s.both(() => pauldron(s, gold, { size: 0.72, layers: 2, flare: 0.4 }));
  head(s, flesh, { brow: { c: '#6b4a35' }, eyes: glow('#7ff0cf', 0.6), jaw: 0.78, cheek: 1.1, nose: 0.85, browRidge: 0.55, lips: '#9c5f55' });
  const c = rig.at('head'), H = rig.body.head; hairCap(s, cloth('#6b4a35', '#4a3325'), { r: 1.02, front: -0.12, back: 0.8 }); s.both(() => strands(s, cloth('#6b4a35', '#4a3325'), [{ pts: [[H * 0.05, c[1] + H * 0.92, c[2] + H * 0.34], [H * 0.3, c[1] + H * 0.7, c[2] + H * 0.4], [H * 0.38, c[1] + H * 0.35, c[2] + H * 0.26], [H * 0.36, c[1] - H * 0.1, c[2] + H * 0.26]], r: 0.022, flat: 0.6 }], ['head', 'neck']));
  veil(s, vn, ivory, gold, veilY); halo(s, gold, warm, { r: 0.185 + t * 0.004, rays: 11 }); s.both(() => s.tube([[0, c[1] + H * 0.83, c[2] + H * 0.455], [H * 0.26, c[1] + H * 0.78, c[2] + H * 0.38], [H * 0.45, c[1] + H * 0.6, c[2] + H * 0.1]], 0.0095, gold, { skin: 'head', seg: 5, steps: 5, noOcc: true })); s.gem([0, c[1] + H * 0.8, c[2] + H * 0.485], 0.015, 0.028, soul, { skin: 'head', noOcc: true });
  let tip = 0.9; s.weapon('R', (k) => { tip = haloStaff(s, k, wt, gold, tab, 'x_orb'); }); const orb = rig.id('x_orb');
  return { key: keyOf('c_healer', look), geometry: s.finish(), rig, style: 'staff', height: 1.95, tip: [0, 0, tip], gait: { swing: 0.22, swingR: 0.1, sway: 0.9, bob: 0.75 }, stance: { R: [-0.52, -0.52, 0.28], L: [0.14, -0.5, 0.58], head: [0.05, 0, 0] }, opts: { wide: -0.005 }, extra: (x) => spinOrb(x, orb) };
};
export const COMPANIONS: Record<string, Builder> = { c_guardian: aldric, c_arcanist: ilvara, c_hunter: renn, c_healer: seraphe };

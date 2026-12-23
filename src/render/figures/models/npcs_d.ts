/** Unterwegs: der Wanderhändler und die verlorene Pilgerseele. */
import { Euler } from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, noise3, type Ring } from '../core/sculpt';
import { boot, cloth, fist, glow, hairCap, leather, metal, torso } from '../parts/body';
import { belt, cape, capeChains, cowl, hood, skirt, skirtChains } from '../parts/gear';
import type { Builder } from './index';
import { type FaceOpt, shapeOf, visage } from '../parts/face';
import { PI, add, beard, box, bronze, gold, hat, hoop, iron, lantern, lathe, scroll, sleeve, trouser, trunk, wood, poised } from './npcs_parts';
import { EDGE, PALE, VEIL, ghostMask } from './summons_parts';

const WARM = glow('#ffc266', 0.9), SOLE = leather('#2a211d');

/** Wanderhändler: krumm unter einem turmhohen Rucksack mit Teppichen, Töpfen und zwei Laternen; petrolfarbener Schal, Knotenstab. */
const merchant: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.195, hipW: 0.11, spine: 0.13, chest: 0.17, neckH: 0.21, neck: 0.07, head: 0.245, armU: 0.28, armL: 0.265, legU: 0.41, legL: 0.4 })), h = rig.body.hipH, n = rig.at('neck');
  const coat = { name: 'coat', y0: h + 0.05, y1: 0.24, r0: [0.16, 0.14] as [number, number], r1: [0.27, 0.27] as [number, number], n: 7, segs: 3, az: [0.25, 2 * PI - 0.25] as [number, number] }, cc = skirtChains(rig, coat);
  const hookL: V3 = [0.38, 1.62, -0.2], hookR: V3 = [-0.34, 1.48, -0.16]; for (const [k, p] of [['lampa', hookL], ['lampb', hookR]] as const) rig.chain(k, 'chest', [p, add(p, [0, -0.2, 0])], { stiff: 0.02, gravity: 9, drag: 1.2, collide: false });
  const s = new Sculpt(rig, detail), form = { chest: 0.98, waist: 1.2, depth: 1.08, belly: 0.4 }, core = trunk(s, form);
  const olive = cloth('#6d6a56', '#514f40', { noise: 0.3 }), ochre = cloth('#947548', '#6d5636'), sack = cloth('#a3937a', '#7c6d57', { noise: 0.35 }), lth = leather('#54463a', '#3d322b'), teal = cloth('#4f7a78', '#3b5c5c'), cream = cloth('#d3c6a6', '#ab9d7e'), wd = wood('#8a6c4a', '#614a34'), copper = metal('#a3764e', '#745034'), grey = cloth('#cfcabd', '#a5a093');
  const face: FaceOpt = { tone: '#c49a78', deep: '#8a6550', iris: '#3a302a', jaw: 0.95, cheek: 1.5, age: 1, nose: [1.7, 1.45, 0.3], brow: grey, browW: 1.9, browTilt: -0.5, smile: 1, lids: 0.35, lit: 1.38 };
  torso(s, olive, form); s.both(() => { trouser(s, cloth('#5c554d', '#46413b'), { r: 1.02 }); boot(s, lth, { shaft: 0.42, size: 1.16, sole: SOLE, cuff: leather('#75624e') }); sleeve(s, olive, { r0: 0.08, r1: 0.062, puff: 0.12, cuff: ochre, cuffLen: 0.09, cuffR: 0.016 }); fist(s, leather('#75604a'), { size: 1.05 }); });
  skirt(s, cc, olive, { ...coat, folds: 0.9, foldN: 7, nu: 17, nv: 5, wear: 0.12, edge: ochre, hem: ochre, bulge: 0.14 }); belt(s, lth, { y: h + 0.07, r: [0.17, 0.16], h: 0.028, buckle: bronze, pouch: ochre, pouches: 1 });
  // Schulterkragen und dicker Schal, ein Ende hängt vorn herab
  cowl(s, ochre, { w: 1.25, drop: 0.24, h: 0.05, edge: cream }); for (const [y, r] of [[0.03, 0.1], [-0.02, 0.122]] as const) { const pts: V3[] = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * 2 * PI; pts.push([Math.sin(a) * r * 1.08, n[1] + y + 0.014 * Math.sin(a * 3 + y * 40), Math.cos(a) * r]); } s.tube(pts, 0.038, teal, { skin: ['chest', 'neck'], seg: 5, steps: 11, caps: false }); }
  s.cloth((u, v) => [0.06 + (u - 0.5) * 0.12, n[1] - 0.02 - v * 0.36, 0.14 + 0.07 * Math.sin(v * 2.4)], teal, { skin: ['chest', 'spine'], nu: 3, nv: 5, side: -1, hem: cream, hemW: 0.18, wear: 0.12, thick: 0.014 });
  // Kopf: vorn aufgebogener Spitzhut lässt das Gesicht frei
  visage(s, face); beard(s, grey, shapeOf(face), { len: 0.16, n: 5, rows: 2, r: 0.042, moustache: 1.35 }); hairCap(s, grey, { r: 1.05, front: -0.05, back: 0.9 });
  hat(s, cloth('#7d6a4c', '#5d4e38', { noise: 0.3 }), { r: 0.112, y: 0.72, rot: [-0.2, 0, 0.07], nu: 18, edge: lth, brim: (a) => [0.265 + 0.02 * Math.sin(a * 3) - 0.03 * Math.cos(a), -0.035 + 0.045 * Math.max(0, Math.cos(a)) + 0.018 * Math.sin(a * 5)], crown: [{ p: [0, -0.02, 0], r: 0.11 }, { p: [0, 0.05, 0], r: [0.1, 0.104] }, { p: [0.012, 0.12, -0.01], r: [0.074, 0.08] }, { p: [0.03, 0.18, -0.03], r: [0.046, 0.05] }, { p: [0.06, 0.205, -0.07], r: 0.016 }], band: teal, bandY: [0.012, 0.02, 0.115] });
  // ---- Rucksack: Traggestell, Sack, Aufbauten
  const pk = 'chest', bz = -0.36, y0 = 0.86;
  s.both(() => { s.tube([[0.2, y0 - 0.02, -0.17], [0.205, 1.3, -0.17], [0.19, 1.98, -0.24]], 0.018, wd, { skin: pk, seg: 5, steps: 3 }); s.tube([core(0.55, 0.98, 0.05), core(0.62, 0.7, 0.045), core(1.2, 0.42, 0.04), [0.2, h + 0.16, -0.15]], 0.021, lth, { skin: ['chest', 'spine'], seg: 5, steps: 6, flat: 1.7 }); });
  const lump = (a: number, q: number) => 1 + 0.14 * (noise3(Math.cos(a) * 2 + 5, q * 4, Math.sin(a) * 2) - 0.5) + 0.03 * Math.sin(a * 6 + q * 5);
  s.loft(([[0, 0.16, 0.11], [0.06, 0.235, 0.17], [0.25, 0.268, 0.2], [0.42, 0.25, 0.185], [0.56, 0.262, 0.19], [0.7, 0.225, 0.165], [0.78, 0.13, 0.1], [0.8, 0.05, 0.05]] as const).map(([y, a, b]): Ring => ({ p: [y * 0.03, y0 + y, bz], r: [a, b], n: 3, f: (q) => lump(q, y) })), sack, { skin: pk, seg: 12, caps: true, crease: 55, flat: true, hatch: 0.2, shade: (a, v) => 1 + 0.12 * Math.sin(a * 6 + v * 4) });
  for (const y of [0.17, 0.5]) s.loft([-0.02, 0.02].map((d): Ring => ({ p: [0, y0 + y + d, bz], r: [0.278, 0.209], n: 3 })), lth, { skin: pk, seg: 12, flat: true, crease: 40, noOcc: true });
  for (const x of [0.12, -0.12]) { s.tube([[x, y0 + 0.02, bz - 0.17], [x, y0 + 0.28, bz - 0.218], [x, y0 + 0.56, bz - 0.208], [x, y0 + 0.78, bz - 0.09]], 0.015, lth, { skin: pk, seg: 5, steps: 5, flat: 0.5 }); box(s, [x, y0 + 0.34, bz - 0.218], [0.027, 0.029, 0.009], bronze, pk); }
  s.cloth((u, v) => [-0.05 + u * 0.16, y0 + 0.47 - v * 0.17 - 0.02 * u, bz - 0.224 - 0.004 * Math.sin(u * 3)], teal, { skin: pk, nu: 3, nv: 2, from: [0, y0 + 0.4, bz], thick: 0.004, hatch: 1.3, noOcc: true });
  for (const [y, z, r, l, p, t] of [[0.84, -0.43, 0.08, 0.36, ochre, cream], [0.85, -0.28, 0.072, 0.31, teal, gold], [0.965, -0.36, 0.068, 0.27, cream, ochre]] as const) s.at([0.02, y0 + y, z], [0, 0.05 * l, PI / 2 + (r - 0.07) * 6], 1, () => {
    s.loft([-1, -0.97, 0.97, 1].map((q): Ring => ({ p: [0, q * l, 0], r: r * (Math.abs(q) === 1 ? 0.85 : 1) })), p, { skin: pk, seg: 7, caps: true, crease: 50, hatch: 1.4 });
    for (const q of [-0.82, 0.82]) s.loft([-0.025, 0.025].map((d): Ring => ({ p: [0, q * l + d, 0], r: r * 1.03 })), t, { skin: pk, seg: 7, crease: 50, noOcc: true }); for (const q of [-0.42]) s.loft([-0.013, 0.013].map((d): Ring => ({ p: [0, q * l + d, 0], r: r * 1.12 })), lth, { skin: pk, seg: 7, crease: 50, noOcc: true }); });
  // Kiste, Töpfe, Schriftrollen, Schirm
  box(s, [0, y0 - 0.1, bz - 0.01], [0.21, 0.085, 0.13], wd, pk, { hatch: 0.05, occ: true }); for (const x of [0.15, -0.15]) box(s, [x, y0 - 0.1, bz - 0.01], [0.021, 0.09, 0.135], iron, pk); box(s, [0, y0 - 0.07, bz - 0.142], [0.03, 0.034, 0.009], bronze, pk);
  const pot = (p: V3, k: number, rot: V3, pa: typeof copper) => lathe(s, p, [[0.03, -0.075], [0.072, -0.06], [0.086, -0.02], [0.074, 0.035], [0.056, 0.05], [0.07, 0.068], [0.045, 0.04]], pa, pk, { rot, k, seg: 7, caps: 'start' });
  pot([0.33, 1.1, bz + 0.03], 1.2, [0.3, 0, -0.5], copper); pot([-0.31, 1.0, bz - 0.04], 0.95, [-0.4, 0, 0.8], iron);
  for (const [x, z, l, t] of [[-0.2, -0.5, 0.22, 0.1], [-0.14, -0.53, 0.16, 0.0]] as const) scroll(s, [x, y0 + 0.8, z], 0.03, l, pk, { rot: [-0.15, 0, t], tie: teal });
  s.tube([[0.25, y0 + 0.16, bz - 0.13], [0.27, y0 + 0.78, bz - 0.12]], (t) => 0.013 + 0.033 * Math.sin(t * PI) ** 0.6, teal, { skin: pk, seg: 6, steps: 4 }); hoop(s, [0.272, y0 + 0.84, bz - 0.105], [0.026, 0.05], 0.011, wd, pk, { arc: [-PI, PI * 0.6], n: 6 });
  for (const [k, p, z] of [['lampa', hookL, 1.55], ['lampb', hookR, 1.2]] as const) { const g = Math.sign(p[0]); s.tube([[g * 0.17, p[1] + 0.02, -0.24], [g * 0.28, p[1] + 0.075, -0.22], [p[0], p[1] + 0.05, p[2]], [p[0], p[1] - 0.005, p[2]]], 0.014, iron, { skin: pk, seg: 4, steps: 5, noOcc: true }); lantern(s, p, z, iron, WARM, k + '0'); }
  // Knotenstab
  s.weapon('R', (k) => { s.tube([[0, -0.95, 0], [0.012, -0.5, 0.01], [-0.008, 0, 0], [0.016, 0.35, 0.0], [-0.01, 0.6, 0.01], [0.07, 0.76, 0.01], [0.14, 0.68, 0.0], [0.09, 0.58, 0]], (t) => 0.022 + 0.006 * Math.sin(t * 31) + 0.006 * t, wd, { skin: k, seg: 5, steps: 12, noOcc: true }); lathe(s, [0, -0.93, 0], [[0.012, -0.03], [0.028, -0.02], [0.028, 0.03]], iron, k, { seg: 6 }); lathe(s, [0.004, 0.1, 0], [[0.024, -0.06], [0.032, -0.04], [0.032, 0.04], [0.024, 0.06]], teal, k, { seg: 6 }); });
  return { key: 'npc_merchant', geometry: s.finish(), rig, style: 'staff', height: 1.95, bound: 2.4, tip: [0, 0, 0.7], gait: { sway: 1.5, bob: 1.2, swing: 0.3, swingR: 0.2, stride: 0.75, lean: 0.4 }, opts: { reach: 0 },
    ...poised({ hip: [0, -0.07, -0.06], hipR: [0.1, -0.05, 0], spine: [0.2, 0, 0.02], chest: [0.14, 0.03, 0.03], head: [-0.36, 0.04, 0.05], R: [-0.36, -0.3, 0.62], dR: [-0.06, 0.93, -0.34], L: [0.0, -0.4, 0.4], dL: [-0.5, 0.6, 0.3], fR: [-0.03, 0, -0.02], fL: [0.03, 0, 0.12] }, { L: [0.3, -0.2, 0.62], dL: [0.2, 0.6, 0.8], spine: [0.28, 0.06, 0.02], head: [-0.42, -0.04, -0.06] }, 2.8, { L: [0.16, -0.3, 0.6], head: [-0.26, -0.04, -0.08] }) };
};

/** Verlorene Seele: hagerer junger Pilger, das Haupt gesenkt, Tränenspuren auf der Maske. Trägt eine erloschene Laterne vor sich her, an der anderen Hand hängt schlaff eine zerrissene Puppe; der lange Saum zerfasert zu Dunst. */
const lostSoul: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.135, hipW: 0.074, spine: 0.12, chest: 0.14, neckH: 0.18, neck: 0.06, shH: 0.15, head: 0.215, armU: 0.225, armL: 0.21, legU: 0.33, legL: 0.32, ankle: 0.07, foot: 0.11 })), h = rig.body.hipH, n = rig.at('neck'), c = rig.at('head'), H = rig.body.head;
  const robe = { y0: h + 0.08, y1: -0.08, r0: [0.1, 0.09] as [number, number], r1: [0.21, 0.23] as [number, number], n: 7, segs: 3 }, rc = skirtChains(rig, { ...robe, gravity: 1.5, stiff: 0.05, drag: 3 }), mist = { y0: h + 0.12, y1: -0.04, w0: 0.09, w1: 0.17, z0: -0.1, z1: -0.62 }, mc = capeChains(rig, { ...mist, name: 'mist', parent: 'hips', cols: 2, segs: 4, gravity: 0.6 });
  const hook = add(rig.at('wpnR'), [0, -0.09, 0]); rig.bone('x_lamp', 'wpnR', hook);
  const s = new Sculpt(rig, detail), tear = glow('#ffe6b0', 0.95), core = trunk(s, {}), hollow = { c: '#f4f0e6', raw: true, noise: 0, ao: false }, rag = { ...EDGE, c: '#6a6870' };
  // Schmale Totenmaske mit gesenkten Augen; sie verdeckt Kapuzenfutter und Hinterkopf
  ghostMask(s, [c[0], c[1] + H * 0.4, c[2] + H * 0.06], PALE, { w: H * 0.36, h: H * 0.52, d: H * 0.4, jaw: 0.4, cheek: 0.1, gaunt: 0.1, nu: 14, nv: 14, holes: [{ x: -0.37, y: 0.0, rx: 0.2, ry: 0.105, rot: 0.42 }, { x: 0.37, y: 0.0, rx: 0.2, ry: 0.105, rot: -0.42 }] });
  s.both((g) => s.tube([[H * 0.14, c[1] + H * 0.34, c[2] + H * 0.46], [H * 0.155, c[1] + H * 0.2, c[2] + H * 0.44], [H * 0.13, c[1] + H * (g > 0 ? 0.0 : 0.1), c[2] + H * 0.4]], (t) => 0.003 + 0.006 * t, tear, { skin: 'head', seg: 5, steps: 3, noOcc: true, line: false }));
  hood(s, VEIL, { r: 1.0, peak: 0.5, brim: -0.06, face: null, collar: false, edge: EDGE });
  s.loft([0, 0.25, 0.55, 0.8, 1.05].map((t): Ring => ({ p: core(0, t), r: 0.03 })), VEIL, { skin: ['hips', 'chest'], seg: 4, line: false, noOcc: true });
  s.both(() => { sleeve(s, VEIL, { r0: 0.056, r1: 0.05, bell: 0.17, cuff: EDGE, cuffLen: 0.02 }); fist(s, PALE, { size: 0.68 }); });
  // Gewand: tiefe Falten, langer zerfetzter Saum, dahinter ein Schleppen aus Dunst
  skirt(s, rc, VEIL, { ...robe, folds: 1.5, foldN: 5, nu: 26, nv: 7, wear: 0.62, bulge: 0.02 }); cape(s, mc, VEIL, { ...mist, folds: 1.3, wear: 0.65, nu: 10, nv: 8 });
  cowl(s, VEIL, { w: 1.5, drop: 0.3, h: 0.05, edge: EDGE });
  // Schwarze Sonne auf der Brust: dunkle Scheibe, ungleiche Strahlen
  s.at([0.012, n[1] - 0.13, 0.192], [PI / 2 - 0.3, 0, 0], 1.05, () => { lathe(s, [0, 0, 0], [[0.034, -0.004], [0.034, 0.006]], hollow, 'chest', { seg: 10 }); for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI, l = i % 2 ? 0.054 : 0.07; s.horn([[Math.sin(a) * 0.034, 0, Math.cos(a) * 0.034], [Math.sin(a) * l, 0, Math.cos(a) * l]], 0.0095, PALE, { skin: 'chest', seg: 4, steps: 1, taper: 1, noOcc: true, line: false }); } });
  // Erloschene Laterne an kurzer Kette: leeres Glas, nur am Docht ein letzter Funke
  s.tube([rig.at('wpnR'), hook], 0.006, EDGE, { skin: ['wpnR', 'x_lamp'], seg: 4, steps: 2, noOcc: true }); lantern(s, hook, 1.6, PALE, hollow, 'x_lamp'); s.gem(add(hook, [0, -0.19, 0.066]), 0.014, 0.022, tear, { skin: 'x_lamp', noOcc: true, line: false });
  // Puppe: hängt am Arm, Kopf vornüber, ein Schlappohr, ein Bein fehlt
  s.held('L', (k) => s.at([0, -0.01, 0.03], [0.1, -0.35, 0.12], 1.3, () => {
    s.tube([[0, 0.01, 0], [0.008, -0.05, 0], [0.026, -0.085, 0]], 0.0115, rag, { skin: k, seg: 5, steps: 3, noOcc: true }); s.ball([0.062, -0.082, 0.022], [0.034, 0.038, 0.032], PALE, { skin: k, seg: 7, rows: 4, noOcc: true });
    s.horn([[0.08, -0.06, 0.012], [0.112, -0.078, 0.016], [0.118, -0.15, 0.02]], 0.0155, PALE, { skin: k, seg: 5, steps: 4, noOcc: true, taper: 1.8 });
    s.loft([{ p: [0.036, -0.085, 0], r: 0.016 }, { p: [0.034, -0.13, 0], r: [0.027, 0.021] }, { p: [0.03, -0.2, 0], r: [0.034, 0.026] }], rag, { skin: k, seg: 7, caps: true, flat: true, noOcc: true });
    s.tube([[0.044, -0.195, 0], [0.05, -0.245, 0.006], [0.046, -0.29, 0]], 0.012, rag, { skin: k, seg: 5, steps: 3, noOcc: true }); s.tube([[0.052, -0.1, 0], [0.07, -0.15, 0.006], [0.068, -0.185, 0.01]], 0.01, rag, { skin: k, seg: 5, steps: 3, noOcc: true }); }));
  const lamp = rig.id('x_lamp');
  return { key: 'npc_lost_soul', geometry: s.finish(), rig, style: 'float', height: 1.5, ghost: true, spirit: '#94c2c8', rim: '#2b5866', tip: [0, 0, 0.1], opts: { hover: 0.2, handL: 'up' }, wind: 1.5, extra: ({ S, t }) => { S.q[lamp]!.setFromEuler(SWAY.set(0.09 * Math.sin(t * 1.3), 0.5, 0.11 * Math.sin(t * 0.9 + 1))); },
    ...poised({ hip: [0, 0, 0], hipR: [0.02, 0, 0], spine: [0.06, 0, 0], chest: [0.05, 0.04, 0], head: [0.05, 0.08, 0.07], R: [-0.5, -0.2, 0.72], dR: [0.1, 0.2, 1], L: [0.22, -0.84, 0.2], dL: [0, 0, 1] }, { R: [-0.2, -0.04, 0.86], head: [-0.1, 0.02, -0.04], spine: [0.06, 0, 0] }, 4.4, { R: [-0.24, -0.12, 0.84], head: [0.06, 0.02, 0.04] }) };
};
const SWAY = new Euler();
export const WANDERERS: Record<string, Builder> = { npc_merchant: merchant, npc_lost_soul: lostSoul };

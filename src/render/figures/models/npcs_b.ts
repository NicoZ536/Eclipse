/** Heimatbasis II: Maera die Priesterin und Corvin der Händler. */
import { Vector3 } from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint } from '../core/sculpt';
import { boot, cloth, fist, glow, hairCap, leather, strands, torso } from '../parts/body';
import { belt, cowl, hood, sash, skirt, skirtChains } from '../parts/gear';
import type { Builder } from './index';
import { type FaceOpt, facePaint, limbPaint, shapeOf, visage } from '../parts/face';
import { PI, add, bronze, feather, girdle, gold, hat, hoop, lathe, lerp, mantleChains, mantleCloth, onHead, sleeve, trouser, trunk, wrap, type MantleShape, poised } from './npcs_parts';

const SOLE = leather('#2a211d'), FLAME = glow('#ffd27a', 0.9), FIRE = glow('#ff9a3c', 0.75), WAX: Paint = { c: '#e8dcbc', c2: '#cdbb90', noise: 0.1, ao: false };

/** Priesterin des Letzten Lichts: Kerzenkrone über dem Schleier, Chormantel und Schleier in kaltem Aschviolett, Gold nur an Säumen und Kerzen, Flammenschale vor der Brust. */
const maera: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.178, hipW: 0.103, spine: 0.13, chest: 0.17, neckH: 0.235, neck: 0.095, head: 0.228, armU: 0.28, armL: 0.262, legU: 0.45, legL: 0.44 })), h = rig.body.hipH, c = rig.at('head'), H = rig.body.head;
  const robe = { y0: h + 0.1, y1: 0.035, r0: [0.122, 0.105] as [number, number], r1: [0.255, 0.255] as [number, number], n: 7, segs: 3 }, rc = skirtChains(rig, robe), cope: MantleShape = { name: 'cope', az: [0.95, 2 * PI - 0.95], y1: 0.06, cols: 6, segs: 4, flare: 1.5, deep: [0.182, 0.13], cut: (u) => 0.2 * (1 - Math.sin(u * PI)) }, cc = mantleChains(rig, cope);
  const st: V3[] = [[0, h + 0.09, 0.13], [0, h - 0.2, 0.21], [0, h - 0.45, 0.255], [0, h - 0.68, 0.28]]; rig.chain('stole', 'hips', st, { stiff: 0.09, gravity: 6, drag: 4, pad: 0.1 }); rig.bone('x_flame', 'wpnL', add(rig.at('wpnL'), [-0.1, 0.09, 0.05]));
  const s = new Sculpt(rig, detail), form = { chest: 0.98, waist: 0.9, depth: 0.95, bust: 0.7 }, core = trunk(s, form);
  const face: FaceOpt = { tone: '#c0946f', deep: '#83604a', iris: '#4a3626', jaw: 0.74, cheek: 1.1, browRidge: 0.6, nose: [0.85, 0.85, 0], brow: { c: '#4d382b', noise: 0.1 }, browW: 0.75, lips: '#a56a58', smile: 0.5, lids: 0.6, ears: false, lit: 1.38 };
  const sk = facePaint(face), ivory = cloth('#ddd1b6', '#b9aa88'), ash = cloth('#6a6480', '#4a4560', { noise: 0.24 }), under = cloth('#a99a7c', '#85775e');
  torso(s, ivory, form); s.both(() => boot(s, leather('#6a5a4c'), { shaft: 0.15 })); skirt(s, rc, ivory, { ...robe, folds: 1.2, foldN: 7, nu: 24, nv: 6, hem: ash, bulge: 0.02 });
  s.both(() => { sleeve(s, ivory, { r0: 0.068, r1: 0.062, bell: 0.17, cuff: ash, cuffLen: 0.05 }); fist(s, limbPaint(face), { size: 0.88, open: 1 }); });
  sash(s, 'stole', ash, { pts: st, w0: 0.05, w1: 0.085, hem: gold, edge: gold, nu: 5, nv: 6, point: 0.12 }); wrap(s, under, core, { t0: 0.12, t1: 0.36, grow: 0.016, nu: 14, nv: 3, hatch: 1.4 }); girdle(s, h + 0.13, [0.142, 0.122], 0.014, gold, ['hips', 'spine']);
  // Chormantel mit Schulterkragen und runder Schließe
  mantleCloth(s, cc, ash, { ...cope, hem: gold, edge: ivory, folds: 1.1, foldN: 4, nu: 20, nv: 9 }); cowl(s, ivory, { w: 1.22, drop: 0.2, h: 0.055, edge: gold });
  s.at([0, 1.265, 0.158], [0.15, 0, 0], 1, () => { hoop(s, [0, 0, 0], 0.036, 0.009, gold, 'chest', { n: 10 }); s.gem([0, 0, 0], 0.018, 0.02, FIRE, { skin: 'chest', noOcc: true }); });
  // Kopf mit Schleier
  visage(s, face); hairCap(s, cloth('#5f4738', '#48362b'), { r: 1.05, front: 0.04 }); hood(s, ash, { r: 0.99, brim: -0.05, peak: 0.1, face: null, collar: false, edge: gold });
  // Kerzenkrone: ungleich lange Kerzen auf einem Reif, Wachs läuft herab
  s.at([0, c[1] + H * 0.76, c[2] - H * 0.1], [-0.16, 0, 0.05], 1, () => {
    girdle(s, 0, [H * 0.61, H * 0.68], 0.0155, gold, 'head'); girdle(s, 0.032, [H * 0.61, H * 0.68], 0.006, bronze, 'head');
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 2 * PI + 0.45, x = Math.sin(a) * H * 0.62, z = Math.cos(a) * H * 0.68, l = [0.08, 0.045, 0.095, 0.06, 0.1, 0.05, 0.075][i]!;
      lathe(s, [x, 0.018, z], [[0.02, -0.012], [0.03, 0], [0.024, 0.008]], gold, 'head', { seg: 6 }); lathe(s, [x, 0.026, z], [[0.021, 0], [0.019, l * 0.6], [0.02, l], [0.01, l - 0.004]], WAX, 'head', { seg: 6 }); s.horn([[x * 1.12, 0.024 + l * 0.8, z * 1.12], [x * 1.16, 0.02 + l * 0.35, z * 1.16], [x * 1.15, -0.005, z * 1.15]], 0.011, WAX, { skin: 'head', seg: 4, steps: 3, noOcc: true, line: false });
      s.horn([[x, 0.02 + l, z], [x * 1.02, 0.05 + l, z * 1.02], [x + 0.006, 0.088 + l, z]], 0.017, FLAME, { skin: 'head', seg: 5, steps: 4, taper: 1.5, noOcc: true, line: false }); }
  });
  // Flammenschale
  s.held('L', (k) => s.at([-0.1, 0.015, 0.05], [0, 0, 0], 1.12, () => { lathe(s, [0, 0, 0], [[0.03, -0.045], [0.022, -0.028], [0.05, -0.012], [0.098, 0.03], [0.112, 0.055], [0.1, 0.056], [0.08, 0.036]], bronze, k, { seg: 12, caps: 'start' }); lathe(s, [0, 0.042, 0], [[0.092, 0], [0.05, 0.012]], FIRE, k, { seg: 10, caps: 'end', line: false }); }));
  s.at(rig.at('x_flame'), [0, 0, 0], 1.1, () => { for (const [x, z, l, r] of [[0, 0, 0.21, 0.052], [0.045, 0.02, 0.12, 0.034], [-0.04, 0.015, 0.145, 0.036]] as const) s.horn([[x, -0.04, z], [x * 1.5 + 0.012, l * 0.4, z * 1.4], [x * 0.7, l, z * 0.7]], r, r > 0.04 ? FLAME : FIRE, { skin: 'x_flame', seg: 6, steps: 5, taper: 1.5, noOcc: true, line: false }); });
  const fl = rig.id('x_flame');
  return { key: 'npc_maera', geometry: s.finish(), rig, style: 'focus', height: 1.98, tip: [0, 0, 0.15], gait: { sway: 0.5, bob: 0.5, swing: 0.05, swingR: 0.05, stride: 0.55, lift: 0.5 }, opts: { handL: 'up', handR: 'up' }, extra: (x) => { x.S.s[fl] = 1 + 0.09 * Math.sin(x.t * 9) + 0.05 * Math.sin(x.t * 15.7); },
    ...poised({ hip: [0, 0, 0], hipR: [0, 0.06, 0.02], spine: [0, 0, 0], chest: [-0.02, 0, 0.02], head: [0.1, 0.06, 0.04], R: [0.2, -0.5, 0.56], dR: [0, 0, 1], L: [-0.16, -0.44, 0.58], dL: [0, 0, 1], fR: [0, 0, 0], fL: [0, 0, 0.04] }, { L: [-0.14, -0.14, 0.66], R: [0.18, -0.2, 0.64], head: [-0.1, 0.02, 0], chest: [-0.06, 0, 0] }, 4, { L: [-0.14, -0.2, 0.68], R: [0.18, -0.26, 0.66], head: [0.16, 0, 0], spine: [0.1, 0, 0] }) };
};

/** Händler: schlank, Fuchslächeln, ausladender Schlapphut mit Feder, Mantel mit Halbumhang über der linken Schulter; wirft eine Münze. */
const corvin: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.19, hipW: 0.098, spine: 0.13, chest: 0.175, neckH: 0.235, neck: 0.095, head: 0.232, armU: 0.29, armL: 0.275, legU: 0.47, legL: 0.46 })), h = rig.body.hipH, c = rig.at('head'), H = rig.body.head;
  const coat = { name: 'coat', y0: h + 0.06, y1: 0.32, r0: [0.142, 0.118] as [number, number], r1: [0.29, 0.29] as [number, number], n: 7, segs: 3, az: [0.42, 2 * PI - 0.42] as [number, number] }, cc = skirtChains(rig, coat), half: MantleShape = { name: 'half', az: [0.75, PI + 0.75], y1: 0.66, cols: 4, segs: 3, flare: 1.3, cut: (u) => 0.16 * u - 0.1 * Math.sin(u * PI) }, hc = mantleChains(rig, half);
  rig.bone('x_coin', 'handR', add(rig.at('handR'), [0.02, 0.05, 0.06]));
  const s = new Sculpt(rig, detail), form = { chest: 0.96, waist: 0.88, depth: 0.92 }, core = trunk(s, form), sk0: Paint = cloth('#8f6238', '#6a4526', { noise: 0.3 });
  const face: FaceOpt = { tone: '#d0a888', deep: '#957058', iris: '#4a5a24', jaw: 0.72, cheek: 1.5, gaunt: 0.8, browRidge: 0.9, long: 1.05, nose: [1.35, 0.8, 0.3], brow: sk0, browW: 0.9, browTilt: 1.1, smile: 1.5, lids: 0.45, lips: '#ab7966', lit: 1.36 };
  const skin = facePaint(face), plum = cloth('#625362', '#483b49', { noise: 0.24 }), ochre = cloth('#a88a50', '#80673a'), dusk = cloth('#4d4350', '#3a323e', { noise: 0.24 }), moss = cloth('#6f7a58', '#525c42'), lth = leather('#4a4038', '#352d28'), linen = cloth('#dccfb4', '#b9aa88');
  torso(s, linen, form); s.both(() => { trouser(s, cloth('#5d5a58', '#454241'), { r: 0.86 }); boot(s, lth, { shaft: 0.78, size: 1.04, cuff: leather('#8a7050'), sole: SOLE, toe: 0.35 }); });
  wrap(s, ochre, core, { t0: -0.16, t1: 0.92, az: [-1.2, 1.2], grow: 0.012, nu: 9, nv: 5, edge: gold, edgeW: 0.03, rise: (a) => -0.1 * Math.exp(-((a / 0.3) ** 2)) }); for (let i = 0; i < 4; i++) s.gem(core(0, 0.22 + i * 0.16, 0.026), 0.014, 0.014, gold, { skin: ['chest', 'spine'], noOcc: true });
  // Mantel: Leib, Schöße, Aufschläge, hoher Kragen
  wrap(s, plum, core, { t0: 0.0, t1: 1.02, az: [0.5, 2 * PI - 0.5], grow: 0.028, nu: 16, nv: 6, edge: gold, edgeW: 0.025, folds: 0.4 }); skirt(s, cc, plum, { ...coat, hem: ochre, edge: gold, folds: 1.05, foldN: 7, nu: 24, nv: 7, bulge: 0.12, wear: 0.03 });
  s.both(() => { sleeve(s, plum, { r0: 0.076, r1: 0.06, puff: 0.1, to: 0.86, cuff: ochre, cuffLen: 0.13, cuffR: 0.022, lining: linen }); fist(s, limbPaint(face), { size: 0.96, open: 1 }); s.plate((u, v) => core(lerp(0.52, 1.0 - 0.25 * v, u), lerp(1.0, 0.34, v), 0.05 + 0.02 * u), moss, { skin: ['chest', 'spine'], trimPaint: gold, nu: 2, nv: 5, trim: 0.12, from: [0, 1.2, 0], thick: 0.006 }); });
  belt(s, lth, { y: h + 0.075, r: [0.148, 0.126], h: 0.024, buckle: gold });
  mantleCloth(s, hc, dusk, { ...half, hem: gold, edge: ochre, folds: 1.0, foldN: 3, nu: 16, nv: 9 }); s.tube([core(0.72, 0.98, 0.06), core(0.0, 0.9, 0.045), core(-0.9, 1.0, 0.05)], 0.011, gold, { skin: 'chest', seg: 5, steps: 6, noOcc: true });
  const cy = rig.at('neck')[1], collar = (r0: number, r1: number, k: number) => (u: number, v: number): V3 => { const a = lerp(0.62, 2 * PI - 0.62, u), b = 0.5 - 0.5 * Math.cos(a), r = lerp(r0, r1, v); return [Math.sin(a) * r * 1.12, cy + (0.02 + k * b) * Math.sin(v * PI * 0.8) - 0.055 * v * v, Math.cos(a) * r - 0.014]; };
  s.cloth(collar(0.078, 0.135, 0.1), plum, { skin: ['chest', 'neck'], nu: 12, nv: 4, from: [0, 1.4, 0], thick: 0.012, hem: gold, hemW: 0.12, crease: 50 }); s.cloth((u, v) => { const a = u * 2 * PI, r = lerp(0.062, 0.12, v); return [Math.sin(a) * r, cy + 0.035 - 0.035 * v + Math.sin(a * 7) * 0.016 * v, Math.cos(a) * r * 0.95 - 0.01]; }, linen, { skin: ['neck', 'chest'], nu: 21, nv: 2, side: -1, thick: 0.008, noOcc: true });
  // Kopf: Haar, Schnurr- und Kinnbart
  visage(s, face); hairCap(s, sk0, { r: 1.07, front: -0.03, back: 1.05 }); const at = onHead(s, shapeOf(face), 0.003);
  s.both(() => { strands(s, sk0, [0, 1, 2].map((i) => { const q = at(1.5 + i * 0.5, 0.1); return { pts: [q, [q[0] * 1.14, q[1] - 0.07, q[2] * 1.1 - 0.005], [q[0] * 1.24, q[1] - 0.14, q[2] * 1.2 + 0.012]] as V3[], r: 0.026 }; })); const q = at(0.05, -0.41); s.horn([[q[0], q[1], q[2] + 0.008], [q[0] + 0.03, q[1] - 0.002, q[2] + 0.004], [q[0] + 0.062, q[1] + 0.012, q[2] - 0.022], [q[0] + 0.074, q[1] + 0.034, q[2] - 0.036]], 0.01, sk0, { skin: 'head', seg: 5, steps: 5, noOcc: true, line: false }); });
  { const q = at(0, -0.8); s.horn([[0, q[1] + 0.014, q[2] - 0.01], [0, q[1] - 0.03, q[2] + 0.012], [0.006, q[1] - 0.075, q[2] + 0.022]], 0.024, sk0, { skin: 'head', seg: 5, steps: 4, noOcc: true }); }
  // Schlapphut: links hochgeschlagen, rechts tief
  hat(s, plum, { r: 0.105, y: 0.74, rot: [-0.2, 0.2, -0.12], nu: 22, edge: ochre, brim: (a) => [0.285 + 0.035 * Math.cos(a), 0.03 + 0.085 * Math.sin(a - 0.5) - 0.02 * Math.cos(a * 2)], crown: [{ p: [0, -0.01, 0], r: [0.1, 0.108] }, { p: [0, 0.06, 0], r: [0.096, 0.102] }, { p: [0.004, 0.12, -0.004], r: [0.086, 0.092] }, { p: [0.006, 0.138, -0.004], r: [0.068, 0.072] }, { p: [0.006, 0.12, -0.004], r: [0.03, 0.04] }], band: gold, bandY: [0.024, 0.02, 0.11] });
  feather(s, [[0.1, c[1] + H * 0.95, 0.02], [0.2, c[1] + H * 1.32, -0.12], [0.2, c[1] + H * 1.46, -0.32], [0.1, c[1] + H * 1.2, -0.5]], 0.07, cloth('#ddd2b0', '#7f9c94'), 'head', { side: [0.8, 0.4, 0.2], n: 12 });
  // Beutel, Ohrring, Münze
  for (const [x, z, k] of [[0.175, 0.05, 1.3], [-0.17, 0.08, 1.1]] as const) lathe(s, [x, h - 0.02, z], [[0.012, -0.075], [0.036, -0.06], [0.044, -0.03], [0.026, 0.0], [0.016, 0.012], [0.028, 0.03]], k > 1.2 ? ochre : lth, 'hips', { seg: 8, k });
  hoop(s, [H * 0.4, c[1] + H * 0.27, c[2] - H * 0.02], 0.017, 0.005, gold, 'head', { rot: [0, 0.9, 0], n: 7 }); s.at(rig.at('x_coin'), [0, 0, 0], 1.35, () => lathe(s, [0, 0, 0], [[0.026, -0.005], [0.03, -0.003], [0.03, 0.003], [0.026, 0.005]], glow('#ffd58a', 0.6), 'x_coin', { seg: 9 }));
  const coin = rig.id('x_coin');
  return { key: 'npc_corvin', geometry: s.finish(), rig, style: 'sword', height: 2.0, tip: [0, 0, 0.12], gait: { sway: 1.3, bob: 0.9, swing: 0.7, swingR: 0.2 }, opts: { handR: 'up', handL: 'grip' },
    extra: (x) => { const u = (x.t % 2.6) / 0.8, y = u < 1 ? 4 * u * (1 - u) * 0.34 : 0; x.S.p[coin]!.y += y; if (u < 1) x.S.q[coin]!.setFromAxisAngle(X_AXIS, u * 25); },
    ...poised({ hip: [0.045, -0.02, 0], hipR: [0, 0.12, -0.08], spine: [-0.04, -0.05, 0.05], chest: [-0.02, -0.08, 0.06], head: [0.02, -0.1, 0.1], R: [-0.52, -0.28, 0.5], dR: [0, 0, 1], L: [0.1, -0.62, 0.02], dL: [0.3, -0.3, 1], fR: [-0.06, 0, 0.1, 0, 0.1], fL: [0.03, 0, -0.03] }, { R: [-0.8, -0.2, 0.32], hipR: [0.12, 0.12, -0.08], spine: [0.22, -0.1, 0.04], head: [-0.16, 0.06, 0.12] }, 3.2, { R: [-0.86, -0.34, 0.3], spine: [0.28, -0.14, 0.04], head: [0.02, 0.06, 0.16] }) };
};
const X_AXIS = new Vector3(1, 0, 0);
export const FAITH_TRADE: Record<string, Builder> = { npc_maera: maera, npc_corvin: corvin };

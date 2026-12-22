/** Heimatbasis I: Brannoc der Schmied, Ysolde die Archivarin, Maera die Priesterin, Corvin der Händler. */
import { Vector3 } from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint } from '../core/sculpt';
import type { HeadOpt } from '../parts/body';
import { arm, boot, cloth, fist, foreFrame, glow, hairCap, head, leather, metal, neck, skin, strands, torso } from '../parts/body';
import { belt, cape, capeChains, cowl, hood, sash, skirt, skirtChains, vambrace } from '../parts/gear';
import type { Builder } from './index';
import { PI, armBand, band, beard, book, box, bronze, faceLine, feather, hat, hoop, iris, iron, lathe, lerp, links, onHead, openBook, scroll, sleeve, trouser, trunk, wood, wrap } from './npcs_parts';

const EMBER = glow('#ffb347', 0.85), GOLD: Paint = metal('#c09040', '#8a6428', { noise: 0.15 }), LINEN = cloth('#a89a80', '#7f725c');

/** Schmied: Fass von einem Mann, Glatze mit Haarkranz, Vollbart, Schürze an Ketten, linker Arm aus Eisen. */
const brannoc: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.262, hipW: 0.13, spine: 0.14, chest: 0.18, neckH: 0.215, neck: 0.075, head: 0.252, armU: 0.3, armL: 0.28, legU: 0.41, legL: 0.4 })), h = rig.body.hipH;
  const apron = { name: 'apron', y0: h + 0.1, y1: 0.36, r0: [0.2, 0.2] as [number, number], r1: [0.25, 0.27] as [number, number], n: 3, segs: 3, az: [-0.95, 0.95] as [number, number] }, ap = skirtChains(rig, { ...apron, stiff: 0.14 });
  const s = new Sculpt(rig, detail), sh = { chest: 1.02, waist: 1.42, hip: 1.12, depth: 1.18, belly: 0.55 }, sk = skin('#a3705a', '#8a5844'), lth = leather('#6f5240', '#43322a', { noise: 0.45 }), dk = leather('#352c2a', '#241e1e'), hair = cloth('#a85a34', '#d0b89a', { noise: 0.3 }), face: HeadOpt = { jaw: 1.35, nose: 1.4, browRidge: 1.5, cheek: 1.2, age: 0.8, brow: hair, eyes: iris('#23303c') };
  const core = trunk(s, sh); torso(s, LINEN, sh);
  s.both(() => { trouser(s, cloth('#4c505a', '#3a3c46'), { r: 1.18, baggy: 0.1, patch: cloth('#6b6a66') }); boot(s, dk, { sole: leather('#1d1614'), shaft: 0.5, size: 1.24, cuff: leather('#5a4a40') }); });
  // rechter Arm: nackt, muskulös, Hemd aufgekrempelt
  s.right(() => { arm(s, sk, { r: 1.34, muscle: 1.32, from: 0.2 }); sleeve(s, LINEN, { to: 0.4, r0: 0.098, r1: 0.094, puff: 0.1 }); armBand(s, LINEN, 0.4, 0.103, 0.03); fist(s, sk, { size: 1.32 }); armBand(s, dk, 0.88, 0.062, 0.045); });
  // linker Arm: eiserne Prothese mit Glutkern
  arm(s, iron, { r: 1.05, muscle: 1.1, from: 0.1 }); sleeve(s, LINEN, { to: 0.16, r0: 0.1, r1: 0.1 }); armBand(s, dk, 0.17, 0.106, 0.028);
  for (const [t, r] of [[0.27, 0.088], [0.37, 0.08]] as const) armBand(s, metal('#8b8a88', '#55545a'), t, r, 0.026);
  vambrace(s, metal('#8b8a88', '#55545a'), { k: 1.42, trim: bronze, elbow: true }); fist(s, metal('#77767a', '#4b4a50'), { size: 1.4 });
  foreFrame(s, () => { s.gem([0.088, -0.1, 0], 0.024, 0.05, EMBER, { skin: 'foreL', noOcc: true }); for (const z of [0.05, -0.05]) s.tube([[0.05, 0.12, z * 1.3], [0.078, 0.02, z * 1.5], [0.078, -0.1, z * 1.35]], 0.011, bronze, { skin: ['armL', 'foreL'], seg: 5, steps: 4, noOcc: true }); });
  // Schürze: Latz, Bahn, Tasche mit Werkzeug, Brandlöcher
  const bib = wrap(s, lth, core, { t0: 0.1, t1: 0.86, az: [-0.95, 0.95], grow: 0.026, edge: dk, edgeW: 0.05, nu: 9, nv: 5, hatch: 1.3, drop: () => 0, rise: (a) => -0.16 * Math.abs(a) ** 2 });
  skirt(s, ap, lth, { ...apron, hem: dk, edge: dk, wear: 0.05, folds: 0.4, foldN: 5, nu: 9, nv: 6, bulge: 0.05 });
  belt(s, dk, { y: h + 0.13, r: [0.197, 0.208], h: 0.032, buckle: bronze });
  for (const [x, y, r] of [[-0.09, 1.02, 0.028], [0.07, 1.2, 0.022], [0.1, 0.99, 0.018]] as const) { const u = 0.5 + x * 2, v = (1.3 - y) / 0.42; band(s, bib, [[u - r * 2, v], [u, v + 0.03], [u + r * 2, v - 0.01]], r, { c: '#241a17', noise: 0.3 }, ['chest', 'spine'], [0, 1.1, 0], 0.006); }
  s.at([-0.12, h - 0.1, 0.245], [0.05, -0.45, 0], 1, () => { box(s, [0, 0, 0], [0.062, 0.062, 0.014], dk, ap[0]! + '0', { hatch: 1.2 }); s.tube([[-0.03, 0.02, 0.0], [-0.034, 0.15, 0.012]], 0.009, iron, { skin: ap[0]! + '0', seg: 5, steps: 2 }); s.tube([[0.004, 0.02, 0.0], [0.012, 0.13, 0.016], [0.034, 0.17, 0.016]], 0.008, iron, { skin: ap[0]! + '0', seg: 5, steps: 4 }); });
  // Kette vom Latz über den Nacken
  s.both(() => { const a = core(0.62, 0.8, 0.045); links(s, [a, core(0.52, 0.97, 0.062), [0.125, rig.at('neck')[1] + 0.05, 0.0], [0.02, rig.at('neck')[1] + 0.055, -0.125]], 8, 0.017, metal('#8d8b88', '#5c5a5e'), 'chest'); s.gem(a, 0.02, 0.02, bronze, { skin: 'chest', noOcc: true }); });
  for (const sg of [1, -1]) s.tube([core(sg * 1.0, 0.2, 0.035), core(sg * 1.6, 0.35, 0.03), core(sg * 2.4, 0.62, 0.028), core(sg * 2.9, 0.86, 0.03), core(sg * -2.7, 0.95, 0.02)], 0.016, dk, { skin: ['chest', 'spine'], seg: 5, steps: 9, flat: 2.0 });
  s.at([0.19, h + 0.06, -0.06], [0.2, 0.4, 0.12], 1, () => { for (const x of [0.012, -0.012]) s.tube([[x * 2, 0.06, 0], [x, -0.08, 0], [-x * 1.4, -0.16, 0], [-x * 2.6, -0.27, 0]], 0.0085, iron, { skin: 'hips', seg: 5, steps: 5, noOcc: true }); }); // Zange
  neck(s, sk, 1.42); wrap(s, LINEN, core, { t0: -0.3, t1: 0.16, grow: 0.022, flare: 0.05, nu: 18, nv: 4, folds: 1, foldN: 9, wear: 0.1, skin: ['hips', 'legL', 'legR'] });
  s.both(() => s.cloth((u, v) => { const a = lerp(0.25, 2.9, u), q = core(a, lerp(1.13, 0.98 - 0.2 * (1 - u) ** 2, v), lerp(0.012, 0.03, v)); return q; }, cloth('#c4b799', '#a09274'), { skin: ['chest', 'neck'], nu: 8, nv: 2, from: [0, 1.36, 0], thick: 0.012 })); // offener Kragen
  head(s, sk, face); beard(s, hair, face, { len: 0.27, n: 9, rows: 3, r: 0.036, moustache: 1.25 });
  // Haarkranz: kurze Büschel um den Hinterkopf
  const at = onHead(s, face, 0.004); for (let i = 0; i < 13; i++) { const a = 1.62 + (i / 12) * (2 * PI - 3.24), q = at(a, 0.0 + 0.07 * (i % 2)), w = Math.sin(a), z = Math.cos(a); s.horn([[q[0] * 0.95, q[1] + 0.035, q[2] * 0.95], [q[0] + w * 0.03, q[1] + 0.004, q[2] + z * 0.03], [q[0] + w * 0.018, q[1] - 0.075, q[2] + z * 0.022]], 0.032, hair, { skin: 'head', seg: 5, steps: 3, flat: 0.7, taper: 1.8, noOcc: true }); }
  const soot: Paint = { c: '#4a3a36', noise: 0.4 }; for (const [y, a] of [[0.68, 0.1], [0.6, 0.0], [0.52, 0.08]] as const) faceLine(s, face, [[a - 0.75, y - 0.03], [a - 0.55, y], [a - 0.35, y + 0.01], [a - 0.15, y - 0.02]], 0.006, soot);
  s.both(() => { const q = [at(0.12, 0.22), at(0.36, 0.33), at(0.68, 0.2)]; s.horn(q.map((e): V3 => [e[0], e[1], e[2] + 0.004]), 0.017, hair, { skin: 'head', seg: 5, steps: 4, taper: 2.2, noOcc: true }); });
  // Schmiedehammer über der Schulter
  s.weapon('R', (k) => { s.tube([[0, -0.2, 0], [0, 0.52, 0]], (t) => 0.018 + 0.003 * Math.sin(t * 9), wood('#8a6844', '#5f4630'), { skin: k, seg: 6, steps: 6, noOcc: true }); lathe(s, [0, -0.02, 0], [[0.024, -0.09], [0.025, 0.09]], dk, k, { seg: 6 });
    const st = metal('#7d7c80', '#4a494f'), ed = metal('#b9b6ae', '#8a8888'); box(s, [0, 0.52, 0], [0.075, 0.055, 0.052], st, k, { hatch: 1.4 }); box(s, [0.1, 0.52, 0], [0.032, 0.07, 0.066], ed, k, { hatch: 0.3 }); s.horn([[-0.06, 0.52, 0], [-0.13, 0.52, 0], [-0.2, 0.505, 0]], 0.062, st, { skin: k, seg: 6, steps: 3, flat: 0.8, taper: 1.6, noOcc: true }); box(s, [0, 0.58, 0], [0.02, 0.012, 0.03], ed, k); });
  return { key: 'npc_brannoc', geometry: s.finish(), rig, style: 'sword', height: 1.78, tip: [0, 0, 0.58], gait: { sway: 1.5, bob: 1.3, swing: 0.3, swingR: 0.1 }, opts: { wide: 0.03, toeOut: 0.32 },
    stance: { hip: [0, -0.03, 0], hipR: [-0.03, -0.08, 0.03], spine: [-0.03, 0.02, 0], chest: [0.02, 0.05, -0.03], head: [0.03, 0.08, 0.03], R: [-0.2, -0.5, 0.36], dR: [-0.16, 0.86, -0.48], L: [0.02, -0.64, 0.12], dL: [0.2, -0.25, 1], fR: [-0.03, 0, -0.02], fL: [0.03, 0, 0.09] } };
};

/** Archivarin: ältere Gelehrte, Dutt mit Schreibfeder, Brille, Büchergurt, offenes Buch. */
const ysolde: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.172, hipW: 0.1, spine: 0.125, chest: 0.16, neckH: 0.225, neck: 0.085, head: 0.24, armU: 0.265, armL: 0.25, legU: 0.41, legL: 0.41 })), h = rig.body.hipH;
  const robe = { y0: h + 0.05, y1: 0.04, r0: [0.135, 0.115] as [number, number], r1: [0.27, 0.27] as [number, number], n: 8, segs: 3 }, rc = skirtChains(rig, robe), stolePts: V3[] = [[0, h + 0.02, 0.15], [0, h - 0.24, 0.215], [0, h - 0.5, 0.255]]; rig.chain('stole', 'hips', stolePts, { stiff: 0.09, gravity: 6, drag: 4, pad: 0.09 });
  const s = new Sculpt(rig, detail), sh = { chest: 0.98, waist: 0.98, depth: 0.95, bust: 0.35 }, core = trunk(s, sh), sk = skin('#c09a84', '#a57d68'), dress = cloth('#4f5a74', '#38415a'), shawl = cloth('#8d8570', '#6b6353'), grey = cloth('#c8c4ba', '#a09b92', { noise: 0.25 }), lth = leather('#5c4a40', '#3c302b'), cream = cloth('#d6c8a4', '#b5a37c');
  const face: HeadOpt = { jaw: 0.8, nose: 1.25, cheek: 1.1, age: 1, gaunt: 0.6, brow: { c: '#a8a49a' }, lips: '#8c5a50', eyes: iris('#26405a') };
  torso(s, dress, sh); s.both(() => { boot(s, lth, { shaft: 0.2, sole: leather('#1d1614') }); });
  skirt(s, rc, dress, { ...robe, folds: 1.0, foldN: 8, nu: 28, nv: 7, hem: cream, bulge: 0.1 });
  s.both(() => { sleeve(s, dress, { r0: 0.076, r1: 0.058, bell: 0.1, puff: 0.12, cuff: cream, cuffLen: 0.07 }); fist(s, sk, { size: 0.9 }); });
  sash(s, 'stole', cream, { pts: stolePts, w0: 0.05, w1: 0.075, hem: bronze, edge: { c: '#8a3f3a', noise: 0.1 }, nu: 5, nv: 6 });
  // Schultertuch in zwei Lagen mit Fransenzacken
  const sw = (y0: number, d: number, w: number, r: number) => s.cloth((u, v) => { const a = lerp(0.32, 2 * PI - 0.32, u), f = 0.5 + 0.5 * Math.cos(a), q = lerp(0.082, w, v ** 0.72); return [Math.sin(a) * q * 1.12, y0 - d * v * (1.02 + 0.5 * (1 - f) ** 2) - f * 0.05 * v, Math.cos(a) * q * (0.8 + f * 0.02) - 0.008 + f * 0.05 * v]; }, shawl, { skin: ['chest', 'armL', 'armR', 'spine'], nu: 20, nv: 4, from: [0, y0 - d, 0], thick: 0.012, hem: grey, hemW: 0.12, wear: r, shade: (u) => 1 + 0.14 * Math.sin(u * 46) });
  sw(1.395, 0.29, 0.262, 0.16); sw(1.43, 0.14, 0.205, 0.12); s.gem([0, 1.335, 0.115], 0.022, 0.026, bronze, { skin: 'chest', noOcc: true });
  // Gürtel mit Büchern, Schriftrollen, Lupe
  belt(s, lth, { y: h + 0.06, r: [0.146, 0.126], h: 0.024, buckle: bronze });
  const bk = (p: V3, a: number, k: V3, c: Paint) => { book(s, p, k, c, 'hips', { rot: [0.08, a, 0.1], clasp: bronze }); };
  bk([0.2, h - 0.09, 0.07], 1.25, [0.062, 0.088, 0.032], leather('#7a3b34', '#552823')); bk([0.205, h - 0.06, -0.07], 1.85, [0.05, 0.07, 0.028], leather('#4d5f4c', '#36463a')); for (const z of [0.05, -0.06]) s.tube([[0.15, h + 0.06, z], [0.2, h + 0.02, z]], 0.008, lth, { skin: 'hips', seg: 4, steps: 2 });
  for (const [x, z, r] of [[-0.19, 0.06, 0.3], [-0.215, 0.0, 0.05], [-0.185, -0.06, -0.25]] as const) scroll(s, [x, h - 0.04, z], 0.022, 0.13, 'hips', { rot: [r, 0, -0.16], tie: { c: '#8a3f3a' } });
  // Rollenköcher auf dem Rücken
  s.at([0.03, 1.2, -0.19], [0.12, 0, 0.62], 1, () => { lathe(s, [0, 0, 0], [[0.05, -0.22], [0.062, -0.21], [0.062, -0.16], [0.056, -0.15], [0.058, 0.13], [0.066, 0.14], [0.066, 0.18], [0.056, 0.185]], lth, 'chest', { seg: 9 }); for (const [x, z, l] of [[0.02, 0.012, 0.1], [-0.022, 0.014, 0.07], [0.0, -0.022, 0.12]] as const) scroll(s, [x, 0.13 + l, z], 0.019, 0.1, 'chest', { rot: [z * 4, 0, -x * 4] }); });
  // Kopf: Dutt mit Schreibfeder und Nadel, Brille
  cowl(s, dress, { w: 0.5, drop: 0.09, h: 0.075 }); head(s, sk, face); hairCap(s, grey, { r: 1.09, front: -0.06, back: 0.72 }); const c = rig.at('head'), H = rig.body.head;
  s.at([0, c[1] + H * 0.96, c[2] - H * 0.33], [-0.75, 0, 0], 1.12, () => { s.ball([0, 0.028, 0], [0.066, 0.05, 0.062], grey, { skin: 'head', seg: 10, rows: 6 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI; s.horn([[Math.sin(a) * 0.066, -0.006, Math.cos(a) * 0.064], [Math.sin(a + 0.6) * 0.066, 0.042, Math.cos(a + 0.6) * 0.062], [Math.sin(a + 1.5) * 0.02, 0.082, Math.cos(a + 1.5) * 0.02]], 0.021, grey, { skin: 'head', seg: 5, steps: 4, flat: 0.8, taper: 3, noOcc: true }); } hoop(s, [0, -0.012, 0], 0.062, 0.011, { c: '#8a3f3a' }, 'head', { rot: [PI / 2, 0, 0], n: 10 }); });
  strands(s, grey, [{ pts: [[0.075, c[1] + H * 0.72, 0.075], [0.098, c[1] + H * 0.45, 0.07], [0.09, c[1] + H * 0.1, 0.075]], r: 0.012 }, { pts: [[-0.078, c[1] + H * 0.72, 0.07], [-0.1, c[1] + H * 0.5, 0.05], [-0.094, c[1] + H * 0.22, 0.066]], r: 0.012 }]);
  feather(s, [[-0.03, c[1] + H * 1.02, -0.07], [-0.1, c[1] + H * 1.26, -0.12], [-0.2, c[1] + H * 1.48, -0.16], [-0.3, c[1] + H * 1.5, -0.16]], 0.042, cloth('#e6dec8', '#7c89a4'), 'head', { side: [0.3, 0.75, 0.6] }); s.tube([[0.13, c[1] + H * 1.16, -0.03], [-0.1, c[1] + H * 0.98, -0.1]], 0.006, bronze, { skin: 'head', seg: 4, steps: 1 });
  const ey = c[1] + H * 0.47, ez = c[2] + H * 0.45; s.both(() => { hoop(s, [H * 0.13, ey, ez], H * 0.1, H * 0.013, GOLD, 'head', { rot: [0, 0.18, 0], n: 12 }); s.tube([[H * 0.23, ey + H * 0.02, ez - H * 0.03], [H * 0.36, ey + H * 0.04, ez - H * 0.36]], H * 0.011, GOLD, { skin: 'head', seg: 4, steps: 1, noOcc: true }); }); hoop(s, [0, ey - H * 0.01, ez + H * 0.03], [H * 0.035, H * 0.03], H * 0.011, GOLD, 'head', { arc: [-PI / 2, PI / 2], n: 4 });
  s.held('L', (k) => s.at([-0.05, 0.035, 0.05], [0.32, 0.25, 0.05], 1.12, () => openBook(s, 1, leather('#7a3b34', '#552823'), k, { c: '#4a4238', noise: 0 })));
  s.weapon('R', (k) => feather(s, [[0, -0.06, 0], [0, 0.06, 0], [0.02, 0.18, 0], [0.07, 0.28, 0]], 0.03, cloth('#d9d0ba', '#9a6a4a'), k, { side: [0, 0, 1] }));
  return { key: 'npc_ysolde', geometry: s.finish(), rig, style: 'focus', height: 1.72, tip: [0, 0, 0.2], gait: { sway: 0.7, bob: 0.7, swing: 0.1, swingR: 0.2, stride: 0.75 }, opts: { handL: 'up' },
    stance: { hip: [0, -0.02, 0], hipR: [0.03, 0.06, 0], spine: [0.12, 0, 0], chest: [0.1, 0.06, 0.02], head: [0.12, 0.12, 0.05], R: [0.04, -0.4, 0.54], dR: [-0.1, 0.9, -0.3], L: [-0.08, -0.56, 0.56], dL: [0, 0, 1], fR: [-0.01, 0, -0.03], fL: [0.01, 0, 0.05] } };
};

/** Priesterin: helles Gewand, Schleier, bronzener Strahlenkranz, Flammenschale in beiden Händen. */
const maera: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.178, hipW: 0.103, spine: 0.13, chest: 0.17, neckH: 0.235, neck: 0.095, head: 0.228, armU: 0.28, armL: 0.262, legU: 0.45, legL: 0.44 })), h = rig.body.hipH;
  const robe = { y0: h + 0.1, y1: 0.035, r0: [0.122, 0.105] as [number, number], r1: [0.3, 0.3] as [number, number], n: 8, segs: 4 }, rc = skirtChains(rig, robe), veil = { name: 'veil', y0: 1.5, y1: 0.62, w0: 0.12, w1: 0.27, z0: -0.13, z1: -0.27, cols: 3, segs: 3 }, vc = capeChains(rig, veil), st: V3[] = [[0, h + 0.09, 0.13], [0, h - 0.2, 0.21], [0, h - 0.45, 0.255], [0, h - 0.68, 0.28]]; rig.chain('stole', 'hips', st, { stiff: 0.09, gravity: 6, drag: 4, pad: 0.1 }); rig.bone('x_flame', 'wpnL', add3(rig.at('wpnL'), [-0.1, 0.09, 0.05]));
  const s = new Sculpt(rig, detail), sh = { chest: 0.98, waist: 0.9, depth: 0.95, bust: 0.7 }, core = trunk(s, sh), sk = skin('#b98a70', '#9d6f58', { ao: false }), white = cloth('#e4dcc6', '#c3b698'), under = cloth('#b8a98c', '#94866c'), red = cloth('#a35a44', '#7d4234'), face: HeadOpt = { jaw: 0.72, nose: 0.85, cheek: 1.1, browRidge: 0.6, lips: '#96564c', brow: { c: '#4a3428' }, eyes: iris('#3a2a1c') };
  torso(s, white, sh); s.both(() => { boot(s, leather('#6a5a4c'), { shaft: 0.15 }); });
  skirt(s, rc, white, { ...robe, folds: 1.15, foldN: 7, nu: 28, nv: 8, hem: bronze, bulge: 0.04 });
  s.both(() => { sleeve(s, white, { r0: 0.072, r1: 0.066, bell: 0.2, cuff: red, cuffLen: 0.06 }); fist(s, sk, { size: 0.88, open: 1 }); });
  sash(s, 'stole', red, { pts: st, w0: 0.045, w1: 0.08, hem: GOLD, edge: GOLD, nu: 5, nv: 7 }); wrap(s, under, core, { t0: 0.12, t1: 0.36, grow: 0.016, nu: 14, nv: 3, hatch: 1.4 }); hoop(s, [0, h + 0.13, 0], [0.142, 0.122], 0.013, bronze, ['hips', 'spine'], { rot: [PI / 2, 0, 0], n: 14 });
  // Schultergoller mit Bronzeborte, Amulett
  cowl(s, white, { w: 1.3, drop: 0.24, h: 0.05, edge: bronze }); s.both(() => s.tube([[0.07, 1.42, 0.09], [0.05, 1.32, 0.142], [0.0, 1.26, 0.158]], 0.006, GOLD, { skin: 'chest', seg: 4, steps: 5, noOcc: true })); s.at([0, 1.235, 0.162], [0.1, 0, 0], 1, () => { hoop(s, [0, 0, 0], 0.03, 0.007, GOLD, 'chest', { n: 10 }); s.gem([0, 0, 0], 0.014, 0.018, EMBER, { skin: 'chest', noOcc: true }); });
  // Kopf mit Schleier und Strahlenkranz
  head(s, sk, face); hairCap(s, cloth('#6a4a38', '#4c3428'), { r: 1.06, front: 0.02 }); hood(s, white, { r: 0.98, brim: -0.04, peak: 0.12, face: null, collar: false, edge: bronze }); cape(s, vc, white, { ...veil, folds: 1.1, nu: 12, nv: 8, hem: bronze, wrap: 0.1 });
  const c = rig.at('head'), H = rig.body.head; s.at([0, c[1] + H * 0.72, c[2] - H * 0.42], [-0.3, 0, 0], 1, () => { hoop(s, [0, 0, 0], 0.2, 0.012, bronze, 'head', { n: 20 }); hoop(s, [0, 0, 0], 0.165, 0.006, GOLD, 'head', { n: 16 }); for (let i = 0; i < 13; i++) { const a = ((i - 6) / 6) * 2.2, l = i % 2 ? 0.05 : 0.1; s.horn([[Math.sin(a) * 0.2, Math.cos(a) * 0.2, 0], [Math.sin(a) * (0.2 + l * 0.6), Math.cos(a) * (0.2 + l * 0.6), 0], [Math.sin(a) * (0.2 + l), Math.cos(a) * (0.2 + l), 0]], 0.013, i % 2 ? GOLD : bronze, { skin: 'head', seg: 4, steps: 2, flat: 0.5, noOcc: true }); } });
  // Flammenschale
  s.held('L', (k) => s.at([-0.1, 0.015, 0.05], [0, 0, 0], 1, () => { lathe(s, [0, 0, 0], [[0.03, -0.045], [0.022, -0.028], [0.05, -0.012], [0.098, 0.03], [0.112, 0.055], [0.1, 0.056], [0.08, 0.036]], bronze, k, { seg: 12, caps: 'start' }); lathe(s, [0, 0.042, 0], [[0.092, 0], [0.05, 0.012]], glow('#ff9a3c', 0.6), k, { seg: 10, caps: 'end', line: false }); }));
  const f = rig.at('x_flame'); s.at(f, [0, 0, 0], 1, () => { for (const [x, z, l, r] of [[0, 0, 0.2, 0.05], [0.04, 0.02, 0.12, 0.032], [-0.04, 0.015, 0.14, 0.034], [0.005, -0.04, 0.12, 0.03]] as const) s.horn([[x, -0.04, z], [x * 1.5 + 0.012, l * 0.4, z * 1.4], [x * 0.7, l, z * 0.7]], r, r > 0.04 ? glow('#ffd27a', 0.95) : glow('#ff9a3c', 0.8), { skin: 'x_flame', seg: 6, steps: 5, taper: 1.5, noOcc: true, line: false }); });
  const fl = rig.id('x_flame');
  return { key: 'npc_maera', geometry: s.finish(), rig, style: 'focus', height: 1.95, tip: [0, 0, 0.15], gait: { sway: 0.5, bob: 0.5, swing: 0.05, swingR: 0.05, stride: 0.75 }, opts: { handL: 'up', handR: 'up' }, extra: (x) => { x.S.s[fl] = 1 + 0.09 * Math.sin(x.t * 9) + 0.05 * Math.sin(x.t * 15.7); },
    stance: { hip: [0, 0, 0], hipR: [0, 0, 0], spine: [0, 0, 0], chest: [-0.02, 0, 0], head: [0.14, 0, 0.03], R: [0.24, -0.5, 0.56], dR: [0, 0, 1], L: [-0.18, -0.5, 0.56], dL: [0, 0, 1], fR: [0, 0, 0], fL: [0, 0, 0.02] } };
};
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** Händler: schlank, Fuchslächeln, breiter Hut mit Feder, geflickter Prachtmantel, wirft eine Münze. */
const corvin: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.19, hipW: 0.098, spine: 0.13, chest: 0.175, neckH: 0.235, neck: 0.1, head: 0.232, armU: 0.29, armL: 0.275, legU: 0.47, legL: 0.46 })), h = rig.body.hipH;
  const coat = { name: 'coat', y0: h + 0.06, y1: 0.3, r0: [0.142, 0.118] as [number, number], r1: [0.3, 0.3] as [number, number], n: 7, segs: 3, az: [0.42, 2 * PI - 0.42] as [number, number] }, cc = skirtChains(rig, coat); rig.bone('x_coin', 'handR', [0, 0, 0].map((_, i) => rig.at('handR')[i]! + [0.02, 0.05, 0.06][i]!) as V3);
  const s = new Sculpt(rig, detail), sh = { chest: 0.96, waist: 0.88, depth: 0.92 }, core = trunk(s, sh), sk = skin('#cfa688', '#b98c70', { ao: false }), plum = cloth('#76485a', '#533244', { noise: 0.25 }), ochre = cloth('#b08a48', '#8c6a34'), moss = cloth('#6f7a58', '#525c42'), lth = leather('#443a3a', '#2e2728'), hair = cloth('#a35c30', '#7a4022', { noise: 0.3 }), white = cloth('#e2dac6', '#c2b79c');
  const face: HeadOpt = { jaw: 0.72, nose: 1.4, cheek: 1.5, gaunt: 0.9, browRidge: 0.9, brow: hair, eyes: iris('#3c4a14'), long: 1.06 };
  torso(s, white, sh); s.both(() => { trouser(s, cloth('#5f6068', '#45454f'), { r: 0.86 }); boot(s, lth, { shaft: 0.78, size: 1.04, cuff: leather('#8a7050'), sole: leather('#1d1614'), toe: 0.35 }); });
  wrap(s, ochre, core, { t0: 0.04, t1: 0.92, az: [-1.2, 1.2], grow: 0.012, nu: 9, nv: 5, edge: GOLD, edgeW: 0.03, rise: (a) => -0.1 * Math.exp(-((a / 0.3) ** 2)) }); for (let i = 0; i < 5; i++) { const q = core(0, 0.2 + i * 0.13, 0.026); s.gem(q, 0.011, 0.012, GOLD, { skin: ['chest', 'spine'], noOcc: true }); }
  // Mantel: Leib, Schöße, Revers, Flicken
  wrap(s, plum, core, { t0: 0.0, t1: 1.02, az: [0.5, 2 * PI - 0.5], grow: 0.028, nu: 16, nv: 6, edge: GOLD, edgeW: 0.025, folds: 0.4 }); skirt(s, cc, plum, { ...coat, hem: GOLD, edge: GOLD, folds: 0.95, foldN: 8, nu: 24, nv: 7, bulge: 0.12, wear: 0.03 });
  s.both(() => { sleeve(s, plum, { r0: 0.078, r1: 0.06, puff: 0.1, to: 0.86, cuff: ochre, cuffLen: 0.13, cuffR: 0.022 }); fist(s, sk, { size: 0.94, open: 1 }); s.plate((u, v) => { const a = lerp(0.52, 1.0 - 0.25 * v, u), q = core(a, lerp(1.0, 0.34, v), 0.05 + 0.02 * u); return q; }, moss, { skin: ['chest', 'spine'], trimPaint: GOLD, nu: 2, nv: 5, trim: 0.12, from: [0, 1.2, 0], thick: 0.006 }); });
  belt(s, lth, { y: h + 0.075, r: [0.148, 0.126], h: 0.022, buckle: GOLD });
  // hoher Umschlagkragen, Flicken, Taschenpatten, Rückenspange
  s.cloth((u, v) => { const a = lerp(0.62, 2 * PI - 0.62, u), b = 0.5 - 0.5 * Math.cos(a), r = lerp(0.078, 0.128, v), y = rig.at('neck')[1]; return [Math.sin(a) * r * 1.12, y + (0.02 + 0.085 * b) * Math.sin(v * PI * 0.8) - 0.055 * v * v, Math.cos(a) * r - 0.014]; }, plum, { skin: ['chest', 'neck'], nu: 12, nv: 4, from: [0, 1.4, 0], thick: 0.012, hem: GOLD, hemW: 0.12, crease: 50 });
  const patch = (a0: number, t: number, w: number, l: number, p: Paint) => { const f = (u: number, v: number): V3 => core(lerp(a0 - w, a0 + w, u) + 0.05 * Math.sin(v * 5), t - v * l + 0.03 * Math.sin(u * 7), 0.036); s.cloth(f, p, { skin: ['chest', 'spine'], nu: 3, nv: 3, from: [0, 1.2, 0], thick: 0.004, hatch: 1.3 }); for (const v of [0.02, 0.98]) for (let i = 0; i < 4; i++) band(s, f, [[0.1 + i * 0.26, v - 0.12], [0.12 + i * 0.26, v + 0.12]], 0.004, white, ['chest', 'spine'], [0, 1.2, 0], 0.004); };
  patch(PI - 0.45, 0.88, 0.34, 0.26, ochre); patch(PI + 0.5, 0.52, 0.3, 0.24, moss); patch(PI + 0.62, 0.95, 0.2, 0.16, cloth('#6f8590'));
  const cy = rig.at('neck')[1]; s.cloth((u, v) => { const a = u * 2 * PI, r = lerp(0.062, 0.12, v), z = Math.sin(u * 2 * PI * 9) * 0.016 * v; return [Math.sin(a) * r, cy + 0.035 - 0.035 * v + z, Math.cos(a) * r * 0.95 - 0.01]; }, white, { skin: ['neck', 'chest'], nu: 30, nv: 2, side: -1, thick: 0.008, noOcc: true }); // Halskrause
  head(s, sk, face); hairCap(s, hair, { r: 1.07, front: -0.03, back: 1.05 });
  const c = rig.at('head'), H = rig.body.head, at = onHead(s, face, 0.003); s.both(() => strands(s, hair, [0, 1, 2].map((i) => { const a = 1.5 + i * 0.5, q = at(a, 0.1); return { pts: [q, [q[0] * 1.14, q[1] - 0.07, q[2] * 1.1 - 0.005], [q[0] * 1.24, q[1] - 0.14, q[2] * 1.2 + 0.012]] as V3[], r: 0.024 }; })));
  // Fuchslächeln, Kinnbart, Schnurrbart
  const grin: [number, number][] = [[-0.62, -0.36], [-0.36, -0.49], [0, -0.525], [0.36, -0.47], [0.68, -0.29]]; s.tube(grin.map(([a, y]) => at(a, y)), (t) => 0.0048 * Math.sin(t * PI) + 0.0016, { c: '#4a2420', noise: 0 }, { skin: 'head', seg: 4, steps: 8, noOcc: true });
  s.both(() => { const q = at(0.06, -0.38); s.horn([q, [q[0] + 0.034, q[1] - 0.002, q[2] - 0.004], [q[0] + 0.066, q[1] + 0.014, q[2] - 0.028], [q[0] + 0.074, q[1] + 0.034, q[2] - 0.04]], 0.009, hair, { skin: 'head', seg: 5, steps: 5, noOcc: true }); }); { const q = at(0, -0.78); s.horn([[0, q[1] + 0.012, q[2] - 0.01], [0, q[1] - 0.03, q[2] + 0.012], [0.004, q[1] - 0.072, q[2] + 0.02]], 0.02, hair, { skin: 'head', seg: 5, steps: 4, noOcc: true }); }
  hat(s, plum, { r: 0.105, y: 0.72, rot: [-0.12, 0.2, -0.13], nu: 24, edge: ochre, brim: (a) => [0.245 + 0.03 * Math.cos(a), 0.03 + 0.055 * Math.sin(a - 0.6) - 0.02 * Math.cos(a * 2)], crown: [{ p: [0, -0.01, 0], r: [0.1, 0.108] }, { p: [0, 0.06, 0], r: [0.094, 0.1] }, { p: [0.004, 0.115, -0.004], r: [0.082, 0.088] }, { p: [0.006, 0.13, -0.004], r: [0.066, 0.07] }, { p: [0.006, 0.118, -0.004], r: [0.03, 0.04] }], band: GOLD, bandY: [0.022, 0.016, 0.11] });
  feather(s, [[0.1, c[1] + H * 0.92, 0.0], [0.17, c[1] + H * 1.24, -0.1], [0.16, c[1] + H * 1.38, -0.26], [0.08, c[1] + H * 1.18, -0.42]], 0.055, cloth('#d8cfae', '#6f9a94'), 'head', { side: [0.8, 0.4, 0.2], n: 12 });
  // Beutel, Ringe, Ohrring
  for (const [x, z, k] of [[0.17, 0.05, 1.1], [0.15, 0.11, 0.8], [-0.165, 0.07, 0.95]] as const) { lathe(s, [x, h - 0.02, z], [[0.012, -0.075], [0.036, -0.06], [0.044, -0.03], [0.026, 0.0], [0.016, 0.012], [0.028, 0.03]], k > 1 ? ochre : lth, 'hips', { seg: 8, k }); }
  s.at(rig.at('handL'), [0, 0, 0.32], 1, () => { for (const z of [0.03, -0.012]) hoop(s, [0, -0.1, z], 0.016, 0.005, GOLD, 'handL', { rot: [PI / 2, 0, 0], n: 6 }); }); hoop(s, [H * 0.39, c[1] + H * 0.28, c[2] - H * 0.02], 0.014, 0.004, GOLD, 'head', { rot: [0, 0.9, 0], n: 7 });
  { const q = rig.at('x_coin'); s.at(q, [0, 0, 0], 1, () => lathe(s, [0, 0, 0], [[0.026, -0.005], [0.03, -0.003], [0.03, 0.003], [0.026, 0.005]], glow('#ffcf6a', 0.45), 'x_coin', { seg: 9 })); }
  const coin = rig.id('x_coin');
  return { key: 'npc_corvin', geometry: s.finish(), rig, style: 'sword', height: 1.98, tip: [0, 0, 0.12], gait: { sway: 1.3, bob: 0.9, swing: 0.7, swingR: 0.2 }, opts: { handR: 'up', handL: 'grip' },
    extra: (x) => { const u = (x.t % 2.6) / 0.8, y = u < 1 ? 4 * u * (1 - u) * 0.34 : 0; x.S.p[coin]!.y += y; if (u < 1) x.S.q[coin]!.setFromAxisAngle(X_AXIS, u * 25); },
    stance: { hip: [0.045, -0.02, 0], hipR: [0, 0.12, -0.08], spine: [-0.04, -0.05, 0.05], chest: [-0.02, -0.08, 0.06], head: [0.05, -0.12, 0.1], R: [-0.28, -0.42, 0.58], dR: [0, 0, 1], L: [0.06, -0.62, 0.05], dL: [0.3, -0.3, 1], fR: [-0.06, 0, 0.1, 0, 0.1], fL: [0.03, 0, -0.03] } };
};
const X_AXIS = new Vector3(1, 0, 0);
export const VILLAGERS: Record<string, Builder> = { npc_brannoc: brannoc, npc_ysolde: ysolde, npc_maera: maera, npc_corvin: corvin };

/** Heimatbasis I: Brannoc der Schmied und Ysolde die Archivarin. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint } from '../core/sculpt';
import { arm, armFrame, boot, cloth, fist, foreFrame, glow, hairCap, leather, metal, strands, torso } from '../parts/body';
import { belt, cowl, pauldron, skirt, skirtChains } from '../parts/gear';
import type { Builder } from './index';
import { type FaceOpt, facePaint, limbPaint, shapeOf, throat, visage } from '../parts/face';
import { robeSkirt } from './npcs_robe';
import { PI, armBand, band, beard, book, box, bronze, faceLine, feather, gold, hoop, iron, lathe, lerp, onHead, openBook, scroll, sleeve, trouser, trunk, wood, wrap, writ, poised } from './npcs_parts';

const EMBER = glow('#ff9a3c', 0.85), SOLE = leather('#2a211d');

/** Schmied: Fass von einem Mann mit Glatze und Rauschebart. Links trägt er einen übergroßen Arm aus Eisen mit Glutkammer, rechts den Hammer auf der Schulter. */
const brannoc: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.262, hipW: 0.13, spine: 0.14, chest: 0.18, neckH: 0.2, neck: 0.07, head: 0.25, armU: 0.3, armL: 0.29, legU: 0.4, legL: 0.39 })), h = rig.body.hipH;
  const apron = { name: 'apron', y0: h + 0.1, y1: 0.33, r0: [0.2, 0.2] as [number, number], r1: [0.27, 0.28] as [number, number], n: 3, segs: 3, az: [-1.0, 1.0] as [number, number] }, ap = skirtChains(rig, { ...apron, stiff: 0.14 });
  const s = new Sculpt(rig, detail), form = { chest: 1.02, waist: 1.42, hip: 1.12, depth: 1.18, belly: 0.55 }, core = trunk(s, form);
  const face: FaceOpt = { tone: '#b98a6a', deep: '#7c5846', iris: '#2c3a44', jaw: 1.35, browRidge: 1.5, cheek: 1.2, age: 0.9, nose: [1.35, 1.5, 0.4], brow: cloth('#4a4038'), browW: 1.6, browTilt: 0.5, lids: 0.35, lit: 1.3 };
  const sk = facePaint(face), linen = cloth('#b3a487', '#8a7c63'), hide = leather('#615141', '#43382e', { noise: 0.4 }), dark = leather('#40352e', '#2c2521'), hair = cloth('#564a42', '#a39a8c', { noise: 0.3 }), plate = metal('#8f8c86', '#5b5856'), pants = cloth('#55534f', '#403e3d');

  torso(s, linen, form); throat(s, sk, 1.45);
  s.both(() => { trouser(s, pants, { r: 1.18, baggy: 0.1 }); boot(s, dark, { sole: SOLE, shaft: 0.5, size: 1.24, cuff: leather('#5d4f43') }); });
  // rechter Arm: nackt, Hemd hochgekrempelt, Lederband
  s.right(() => { arm(s, limbPaint(face), { r: 1.36, muscle: 1.32, from: 0.2 }); sleeve(s, linen, { to: 0.4, r0: 0.1, r1: 0.096, puff: 0.1 }); armBand(s, linen, 0.4, 0.104, 0.03); fist(s, limbPaint(face), { size: 1.32 }); armBand(s, dark, 0.86, 0.064, 0.05); });
  // linker Arm aus Eisen: Schulterkalotte, Oberarmringe, trommelförmiger Unterarm mit Glutschlitzen
  arm(s, iron, { r: 1.2, muscle: 1.1, from: 0.05 }); pauldron(s, plate, { trim: bronze, size: 1.32, layers: 2, flare: 0.16 }); for (const [t, r] of [[0.3, 0.09], [0.4, 0.084]] as const) armBand(s, plate, t, r, 0.024);
  const L = rig.body.armL; foreFrame(s, () => {
    s.loft([[0.045, 0.05], [0.03, 0.085], [-0.04, 0.108], [-L * 0.5, 0.112], [-L * 0.86, 0.09], [-L * 0.98, 0.066]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: [r!, r! * 1.04] as [number, number], n: 2.6 })), plate, { skin: 'foreL', seg: 12, crease: 32, flat: true, caps: true });
    for (const y of [-0.025, -L * 0.72]) s.loft([-0.017, -0.012, 0.012, 0.017].map((d) => ({ p: [0, y + d, 0] as V3, r: Math.abs(d) > 0.015 ? 0.1 : 0.121 })), bronze, { skin: 'foreL', seg: 12, crease: 30, flat: true, noOcc: true });
    for (const a of [-0.5, 0, 0.5]) s.at([Math.cos(a) * 0.114, -L * 0.4, Math.sin(a) * 0.118], [0, -a, 0], 1, () => box(s, [0, 0, 0], [0.008, 0.055, 0.02], EMBER, 'foreL'));
    s.tube([[0.03, 0.14, -0.08], [0.02, 0.05, -0.135], [0.01, -0.06, -0.135], [0.0, -0.1, -0.1]], 0.017, bronze, { skin: ['armL', 'foreL'], seg: 6, steps: 7, noOcc: true });
  }); fist(s, plate, { size: 1.75 }); armFrame(s, () => s.ball([-0.02, -0.02, -0.005], [0.125, 0.125, 0.145], dark, { skin: ['shL', 'armL'], seg: 9, rows: 5 }));
  // Schürze: Latz mit Trägern, Bahn, Tasche mit Werkzeug, Brandflecken
  const bib = wrap(s, hide, core, { t0: 0.1, t1: 0.86, az: [-0.95, 0.95], grow: 0.026, edge: dark, edgeW: 0.05, nu: 9, nv: 5, hatch: 1.3, rise: (a) => -0.16 * a * a });
  skirt(s, ap, hide, { ...apron, hem: dark, edge: dark, wear: 0.05, folds: 0.4, foldN: 5, nu: 9, nv: 6, bulge: 0.05 }); belt(s, dark, { y: h + 0.13, r: [0.197, 0.208], h: 0.036, buckle: bronze });
  for (const [u, v, r] of [[0.34, 0.6, 0.03], [0.62, 0.34, 0.022]] as const) band(s, bib, [[u - r * 2, v], [u, v + 0.03], [u + r * 2, v - 0.01]], r, { c: '#4a3a2e', noise: 0.3 }, ['chest', 'spine'], [0, 1.1, 0], 0.006);
  for (const g of [1, -1]) { s.tube([core(g * 0.62, 0.8, 0.035), core(g * 0.55, 0.98, 0.045), core(g * 1.6, 1.12, 0.05), core(g * 2.75, 0.98, 0.04), core(g * -2.7, 0.55, 0.03), core(g * -1.9, 0.22, 0.03)], 0.019, dark, { skin: ['chest', 'spine'], seg: 5, steps: 13, flat: 1.9 }); s.gem(core(g * 0.62, 0.8, 0.055), 0.024, 0.024, bronze, { skin: 'chest', noOcc: true }); }
  const pk = ap[0]! + '0'; s.at([-0.13, h - 0.1, 0.25], [0.05, -0.45, 0], 1, () => { box(s, [0, 0, 0], [0.066, 0.066, 0.016], dark, pk, { hatch: 1.2 }); s.tube([[-0.03, 0.02, 0], [-0.034, 0.16, 0.012]], 0.013, iron, { skin: pk, seg: 5, steps: 2 }); s.tube([[0.012, 0.02, 0], [0.02, 0.13, 0.016], [0.05, 0.17, 0.016]], 0.012, iron, { skin: pk, seg: 5, steps: 4 }); });
  wrap(s, linen, core, { t0: -0.13, t1: 0.16, az: [1.0, 2 * PI - 1.0], grow: 0.03, flare: 0.035, nu: 12, nv: 3, skin: 'hips' });
  s.both(() => s.cloth((u, v) => core(lerp(0.25, 2.9, u), lerp(1.13, 0.98 - 0.2 * (1 - u) ** 2, v), lerp(0.012, 0.03, v)), cloth('#c9bc9d', '#a5987a'), { skin: ['chest', 'neck'], nu: 8, nv: 2, from: [0, 1.32, 0], thick: 0.012 }));
  // Kopf: Glatze, eng anliegender Haarkranz, breiter Bart, Ruß auf der Stirn
  visage(s, face); const fs = shapeOf(face); beard(s, hair, fs, { len: 0.29, n: 9, rows: 3, r: 0.04, moustache: 1.35, wide: 1.35 });
  const at = onHead(s, fs, 0.002); for (let i = 0; i < 12; i++) { const a = 1.85 + (i / 11) * (2 * PI - 3.7), q = at(a, 0.02 + 0.06 * (i % 2)), w = Math.sin(a), z = Math.cos(a); s.horn([[q[0] * 0.97, q[1] + 0.03, q[2] * 0.97], [q[0] + w * 0.014, q[1] - 0.01, q[2] + z * 0.014], [q[0] + w * 0.006, q[1] - 0.075, q[2] + z * 0.01]], 0.026, hair, { skin: 'head', seg: 5, steps: 3, flat: 0.8, taper: 1.8, noOcc: true }); }
  faceLine(s, fs, [[-0.62, 0.6], [-0.42, 0.66], [-0.16, 0.62], [0.04, 0.68]], 0.011, { c: '#6b5346', noise: 0.4 }); faceLine(s, fs, [[0.5, -0.02], [0.62, 0.02], [0.8, -0.04]], 0.012, { c: '#6b5346', noise: 0.4 });
  // Schmiedehammer, liegt auf der rechten Schulter
  s.weapon('R', (k) => { const st = metal('#7f7c78', '#54514f'), ed = metal('#b5b0a4', '#8d887e');
    s.tube([[0, -0.22, 0], [0, 0.6, 0]], (t) => 0.021 + 0.003 * Math.sin(t * 9), wood('#8a6844', '#5f4630'), { skin: k, seg: 6, steps: 6, noOcc: true }); lathe(s, [0, -0.02, 0], [[0.027, -0.1], [0.028, 0.1]], dark, k, { seg: 6 });
    box(s, [0, 0.6, 0], [0.09, 0.075, 0.07], st, k, { hatch: 1.4 }); box(s, [0.125, 0.6, 0], [0.042, 0.092, 0.086], ed, k, { hatch: 0.3 }); s.horn([[-0.07, 0.6, 0], [-0.16, 0.6, 0], [-0.25, 0.575, 0]], 0.082, st, { skin: k, seg: 6, steps: 3, flat: 0.8, taper: 1.6, noOcc: true }); box(s, [0, 0.685, 0], [0.024, 0.014, 0.036], ed, k); });
  return { key: 'npc_brannoc', geometry: s.finish(), rig, style: 'sword', height: 1.78, tip: [0, 0, 0.66], gait: { sway: 1.5, bob: 1.3, swing: 0.35, swingR: 0.1 }, opts: { wide: 0.04, toeOut: 0.34 },
    ...poised({ hip: [-0.02, -0.04, 0], hipR: [-0.03, -0.1, 0.03], spine: [-0.03, 0.03, 0], chest: [0.03, 0.06, -0.05], head: [0.04, 0.08, 0.03], R: [-0.3, -0.5, 0.36], dR: [-0.14, 0.86, -0.5], L: [0.24, -0.86, 0.2], dL: [0.1, -0.3, 1], fR: [-0.04, 0, -0.04], fL: [0.04, 0, 0.11] }, { L: [0.12, -0.3, 0.62], dL: [-0.2, 0.7, 0.7], chest: [0.0, 0.16, -0.04], head: [-0.04, 0.02, -0.04] }, 3, { L: [0.12, -0.42, 0.62], head: [0.1, 0.02, -0.04] }) };
};

/** Archivarin: alte Gelehrte im Tuch aus Tintenblau. Beschriebene Papierbahnen liegen ihr wie eine Stola um, hinter der Schulter ragt der Rollenköcher auf. */
const ysolde: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.172, hipW: 0.1, spine: 0.125, chest: 0.16, neckH: 0.225, neck: 0.085, head: 0.24, armU: 0.265, armL: 0.25, legU: 0.41, legL: 0.41 })), h = rig.body.hipH, c = rig.at('head'), H = rig.body.head;
  const robe = { y0: h + 0.05, y1: 0.03, r0: [0.135, 0.115] as [number, number], r1: [0.31, 0.32] as [number, number], n: 8, segs: 3 }, rc = skirtChains(rig, robe);
  const long: V3[] = [[0.08, 1.425, 0.085], [0.108, 1.26, 0.19], [0.12, 1.06, 0.215], [0.128, 0.84, 0.24], [0.135, 0.6, 0.265], [0.145, 0.36, 0.3]], short: V3[] = [[-0.08, 1.425, 0.085], [-0.104, 1.26, 0.19], [-0.112, 1.06, 0.212], [-0.122, 0.85, 0.235]];
  rig.chain('writl', 'chest', long, { stiff: 0.09, gravity: 6, drag: 4, pad: 0.1 }); rig.chain('writs', 'chest', short, { stiff: 0.09, gravity: 6, drag: 4, pad: 0.1 });
  const s = new Sculpt(rig, detail), form = { chest: 0.98, waist: 0.98, depth: 0.95, bust: 0.35 }, core = trunk(s, form);
  const face: FaceOpt = { tone: '#cfae94', deep: '#93705f', iris: '#33506a', jaw: 0.82, cheek: 1.15, age: 1, gaunt: 0.5, nose: [1.2, 0.95, 0.7], brow: cloth('#c9c4b8'), browW: 0.9, browTilt: -0.4, lips: '#a87868', smile: 0.4, lids: 0.3, lit: 1.36 };
  const sk = facePaint(face), gown = cloth('#6e6350', '#4f4739'), shawl = cloth('#47587a', '#33425f', { noise: 0.22 }), grey = cloth('#c9c5ba', '#a39e94', { noise: 0.25 }), lth = leather('#5f4e41', '#41352d'), cream = cloth('#d9ccaa', '#b9a985'), ochre: Paint = { c: '#a8823e', noise: 0.1 }, ink: Paint = { c: '#3d3750', noise: 0, raw: true };
  torso(s, gown, form); s.both(() => boot(s, lth, { shaft: 0.2, sole: SOLE }));
  // Oberrock mit tiefen Falten, rechts vorn aufgeschlagen über dem tintenblauen Unterrock; hinten schleppt der Saum
  robeSkirt(s, rc, cloth('#4a5674', '#2f3a55', { noise: 0.2 }), { ...robe, part: [-1.5, 0.1], folds: 7, depth: 0.12, nu: 9, nv: 4 });
  robeSkirt(s, rc, gown, { ...robe, part: [-0.35, 2 * PI - 1.05], folds: 5, depth: 0.26, nu: 28, nv: 6, hem: cream, edge: cream, lap: (t) => 0.02 + 0.02 * t ** 8, rise: (a) => 0.2 * Math.exp(-(((a + 0.35) / 0.5) ** 2)) + 0.16 * Math.exp(-(((a - 2 * PI + 1.05) / 0.45) ** 2)) + 0.022 * Math.sin(a * 3 + 1) + 0.02 });
  s.both(() => { sleeve(s, gown, { r0: 0.074, r1: 0.06, bell: 0.12, puff: 0.1, cuff: cream, cuffLen: 0.07 }); fist(s, limbPaint(face), { size: 0.9 }); });
  // Schultertuch, links tiefer hängend, in zwei Lagen
  const drape = (y0: number, d: number, w: number, wear: number, hem: Paint) => s.cloth((u, v) => { const a = lerp(0.3, 2 * PI - 0.3, u), f = 0.5 + 0.5 * Math.cos(a), sd = Math.sin(a), q = lerp(0.085, w, v ** 0.7); return [sd * q * 1.14, y0 - d * v * (1 + 0.45 * (1 - f) ** 2 + 0.3 * Math.max(0, sd)) - f * 0.05 * v, Math.cos(a) * q * (0.82 + f * 0.04) - 0.01 + f * 0.045 * v]; }, shawl, { skin: ['chest', 'armL', 'armR', 'spine'], nu: 22, nv: 4, from: [0, y0 - d, 0], thick: 0.013, hem, hemW: 0.11, wear, shade: (u) => 1 + 0.16 * Math.sin(u * 44) });
  drape(1.4, 0.33, 0.275, 0.14, grey); drape(1.44, 0.15, 0.205, 0.08, ochre);
  // beschriebene Bahnen: links bis zum Knie, rechts kurz und eingerissen
  writ(s, 'writl', long, 0.056, ink, { lines: 9, hem: ochre }); writ(s, 'writs', short, 0.054, ink, { lines: 5, wear: 0.22 });
  s.cloth((u, v) => { const a = lerp(0.5, 2 * PI - 0.5, u), r = lerp(0.075, 0.12, v), f = 0.5 + 0.5 * Math.cos(a); return [Math.sin(a) * r * 1.1, 1.462 - 0.075 * v - 0.05 * f * v, Math.cos(a) * r - 0.014 + 0.03 * f * v]; }, cream, { skin: ['chest', 'neck'], nu: 14, nv: 2, from: [0, 1.36, 0], thick: 0.01 }); s.gem([0, 1.33, 0.13], 0.024, 0.028, gold, { skin: 'chest', noOcc: true });
  // Gürtel mit Buch und Tintenfass
  belt(s, lth, { y: h + 0.06, r: [0.146, 0.126], h: 0.024, buckle: bronze }); book(s, [0.21, h - 0.1, 0.05], [0.066, 0.094, 0.036], leather('#6d5a3c', '#4d3f2b'), 'hips', { rot: [0.08, 1.3, 0.1], clasp: bronze }); s.tube([[0.15, h + 0.06, 0.05], [0.205, h, 0.05]], 0.01, lth, { skin: 'hips', seg: 4, steps: 2 });
  lathe(s, [-0.19, h - 0.05, 0.06], [[0.02, -0.05], [0.036, -0.04], [0.036, -0.005], [0.016, 0.01], [0.022, 0.026]], shawl, 'hips', { seg: 8 });
  // Rollenköcher quer über dem Rücken
  s.at([0.04, 1.19, -0.215], [0.14, 0, 0.58], 1.12, () => { lathe(s, [0, 0, 0], [[0.05, -0.25], [0.066, -0.24], [0.066, -0.18], [0.06, -0.17], [0.064, 0.13], [0.074, 0.14], [0.074, 0.18], [0.06, 0.185]], lth, 'chest', { seg: 9 }); for (const [x, z, l, r] of [[0.028, 0.012, 0.15, 0.027], [-0.026, 0.02, 0.1, 0.025], [-0.004, -0.028, 0.19, 0.028]] as const) scroll(s, [x, 0.13 + l, z], r, 0.12, 'chest', { rot: [z * 5, 0, -x * 5], tie: ochre }); });
  // Kopf: Dutt mit großer Schreibfeder, Strähnen, Brille
  cowl(s, gown, { w: 0.5, drop: 0.08, h: 0.075 }); visage(s, face); hairCap(s, grey, { r: 1.07, front: -0.02, back: 0.72 });
  s.at([0, c[1] + H * 0.93, c[2] - H * 0.34], [-0.75, 0, 0], 1.22, () => { s.ball([0, 0.028, 0], [0.064, 0.05, 0.06], grey, { skin: 'head', seg: 10, rows: 6 }); for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * PI; s.horn([[Math.sin(a) * 0.064, -0.004, Math.cos(a) * 0.062], [Math.sin(a + 0.6) * 0.066, 0.042, Math.cos(a + 0.6) * 0.062], [Math.sin(a + 1.5) * 0.02, 0.08, Math.cos(a + 1.5) * 0.02]], 0.025, grey, { skin: 'head', seg: 5, steps: 4, flat: 0.8, taper: 3, noOcc: true }); } hoop(s, [0, -0.01, 0], 0.062, 0.012, shawl, 'head', { rot: [PI / 2, 0, 0], n: 10 }); });
  strands(s, grey, [1, -1].map((g) => ({ pts: [[g * 0.078, c[1] + H * 0.74, 0.072], [g * 0.1, c[1] + H * 0.48, 0.062], [g * 0.092, c[1] + H * (g > 0 ? 0.12 : 0.24), 0.07]] as V3[], r: 0.014 })));
  feather(s, [[-0.03, c[1] + H * 0.98, -0.08], [-0.1, c[1] + H * 1.24, -0.14], [-0.2, c[1] + H * 1.44, -0.2], [-0.33, c[1] + H * 1.42, -0.23]], 0.055, cloth('#e2d9c2', '#8b97ae'), 'head', { side: [0.35, 0.75, 0.55] });
  const ey = c[1] + H * 0.475, ez = c[2] + H * 0.475; s.both(() => { hoop(s, [H * 0.135, ey, ez], H * 0.098, H * 0.012, gold, 'head', { rot: [0, 0.2, 0], n: 12 }); s.tube([[H * 0.228, ey + H * 0.02, ez - H * 0.03], [H * 0.37, ey + H * 0.04, ez - H * 0.42]], H * 0.011, gold, { skin: 'head', seg: 4, steps: 1, noOcc: true }); }); hoop(s, [0, ey - H * 0.005, ez + H * 0.035], [H * 0.04, H * 0.03], H * 0.011, gold, 'head', { arc: [-PI / 2, PI / 2], n: 4 });
  s.held('L', (k) => s.at([-0.05, 0.035, 0.05], [0.32, 0.25, 0.05], 1.35, () => openBook(s, 1, leather('#5b4a34', '#42362a'), k, ink)));
  s.weapon('R', (k) => feather(s, [[0, -0.06, 0], [0, 0.06, 0], [0.02, 0.2, 0], [0.08, 0.32, 0]], 0.036, cloth('#e2d9c2', '#8b97ae'), k, { side: [0, 0, 1] }));
  return { key: 'npc_ysolde', geometry: s.finish(), rig, style: 'focus', height: 1.76, tip: [0, 0, 0.2], gait: { sway: 0.7, bob: 0.7, swing: 0.1, swingR: 0.2, stride: 0.55, lift: 0.5 }, opts: { handL: 'up' },
    ...poised({ hip: [0, -0.02, 0], hipR: [0.03, 0.06, 0.02], spine: [0.12, 0, 0], chest: [0.12, 0.06, 0.03], head: [0.04, 0.14, 0.05], R: [-0.1, -0.42, 0.5], dR: [-0.2, 0.9, -0.3], L: [-0.02, -0.5, 0.6], dL: [0, 0, 1], fR: [-0.01, 0, -0.03], fL: [0.01, 0, 0.05] }, { R: [-0.3, -0.12, 0.62], dR: [-0.15, 0.98, 0.1], head: [-0.12, 0.02, -0.05], spine: [0.06, 0, 0] }, 3.6, { R: [-0.42, -0.18, 0.58], head: [-0.06, -0.1, -0.02] }) };
};
export const SMITH_SCHOLAR: Record<string, Builder> = { npc_brannoc: brannoc, npc_ysolde: ysolde };

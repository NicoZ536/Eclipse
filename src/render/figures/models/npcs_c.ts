/** Heimatbasis III: Talla die Ausbilderin und Reesa die Portalwächterin. */
import { Euler, Quaternion } from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint } from '../core/sculpt';
import { arm, armFrame, boot, cloth, fist, glow, hairCap, leather, metal, strands, torso } from '../parts/body';
import { belt, cape, capeChains, cuirass, greave, pauldron, skirt, skirtChains, vambrace } from '../parts/gear';
import { gorget } from '../parts/helms';
import type { Builder } from './index';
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

/** Portalwächterin: hochgewachsen, dunkelbraune Haut mit feinen Sternlinien, mondheller Sichelkragen, schwebende Schlüsselringe. */
const veyra: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.192, hipW: 0.1, spine: 0.14, chest: 0.18, neckH: 0.24, neck: 0.11, head: 0.23, armU: 0.3, armL: 0.29, legU: 0.47, legL: 0.47 })), h = rig.body.hipH, c = rig.at('head'), n = rig.at('neck');
  const robe = { y0: h + 0.1, y1: 0.03, r0: [0.122, 0.105] as [number, number], r1: [0.26, 0.26] as [number, number], n: 7, segs: 3 }, rc = skirtChains(rig, robe), train = { y0: n[1] - 0.02, y1: 0.05, w0: 0.16, w1: 0.42, z0: -0.15, z1: -0.44, cols: 3, segs: 4 }, tc = capeChains(rig, train);
  // Bund hängt an kurzer Kette unter der rechten Hand, zwei große Schlüssel unter schwebenden Sternen; jeder Schlüssel ist ein eigenes Pendel aus dem Kettensystem. Ringschlüssel groß und weit gespreizt, da lotrechte Teile von oben verkürzt erscheinen
  const grip = rig.at('wpnR'), RR = 0.165, mid = add(grip, [0, -0.115 - RR, 0]), starAt: V3 = [0.6, 1.5, 0], hang = { stiff: 0.004, gravity: 14, drag: 2.4 };
  const bunch = [[PI - 0.85, 1.4, 0.35], [PI + 0.04, 1.8, -0.2], [PI + 0.9, 1.45, -0.45]].map(([a, z, yaw]) => ({ p: add(mid, [Math.sin(a!) * RR, Math.cos(a!) * RR, 0]), z: z!, yaw: yaw! })), big = [2.5, 2.1];
  rig.bone('x_ring', 'wpnR', grip); for (let i = 0; i < 2; i++) rig.bone('x_star' + i, 'chest', starAt);
  bunch.forEach(({ p, z }, i) => rig.chain('ringkey' + i, 'x_ring', [p, add(p, [0, -0.17 * z, 0])], { ...hang, pad: 0.12 })); big.forEach((z, i) => rig.chain('starkey' + i, 'x_star' + i, [starAt, add(starAt, [0, -0.09 - 0.17 * z, 0])], { ...hang, pad: 0.1 }));
  const s = new Sculpt(rig, detail), form = { chest: 0.97, waist: 0.86, depth: 0.93, bust: 0.5 }, core = trunk(s, form), STAR = glow('#bfe0ee', 0.7), KEY = glow('#8fc6e0', 0.6);
  const face: FaceOpt = { tone: '#6b5547', deep: '#44352e', warm: '#775847', raw: true, iris: '#a9d6e6', irisGlow: 0.5, jaw: 0.85, cheek: 1.4, gaunt: 0.6, browRidge: 0.8, long: 1.06, nose: [0.9, 1.25, 0.1], brow: { c: '#2e2220', raw: true, noise: 0, ao: false }, browW: 0.8, browTilt: 0.5, lips: '#8a5a4a', smile: 0.2, lids: 0.4, lit: 1.4 }, sk = facePaint(face);
  const night = cloth('#434a68', '#303650', { noise: 0.2 }), inner = cloth('#aab4c0', '#8290a4'), slate = cloth('#76809a', '#5a6480', { noise: 0.2 }), pale = cloth('#cfcdc6', '#a5a5a6'), silver = metal('#b4b6b8', '#80848c');
  torso(s, night, form); s.both(() => boot(s, night, { shaft: 0.15 })); 
  // Rock in drei Lagen: mondheller Unterrock im Schlitz vorn, nachtblauer Faltenrock, darüber schräg eine schiefergraue Bahn nur rechts
  robeSkirt(s, rc, inner, { ...robe, part: [-0.55, 0.95], folds: 7, depth: 0.12, nu: 8, nv: 4 });
  robeSkirt(s, rc, night, { ...robe, part: [0.6, 2 * PI - 0.15], folds: 5, depth: 0.3, nu: 28, nv: 6, hem: silver, edge: silver, lap: () => 0.02, rise: (a) => 0.26 * Math.exp(-(((a - 0.6) / 0.5) ** 2)) + 0.2 * Math.exp(-(((a - 2 * PI + 0.15) / 0.4) ** 2)) + 0.025 * Math.sin(a * 3) + 0.02 });
  robeSkirt(s, rc, slate, { ...robe, part: [-1.7, -0.62], folds: 7, depth: 0.2, nu: 7, nv: 5, hem: silver, hemW: 0.07, lap: () => 0.045, rise: (a) => 0.24 + 0.24 * ((a + 1.7) / 1.08) ** 1.6 });
  wrap(s, pale, core, { t0: 0.16, t1: 0.42, grow: 0.014, nu: 16, nv: 3, hatch: 1.4, rise: (a) => 0.14 * Math.exp(-((a / 0.5) ** 2)), drop: (a) => -0.16 * Math.exp(-((a / 0.4) ** 2)) }); girdle(s, h + 0.13, [0.142, 0.122], 0.013, silver, ['hips', 'spine']);
  cape(s, tc, night, { ...train, hem: silver, folds: 1.1, nu: 14, nv: 9, wrap: 0.12 });
  s.both(() => s.plate((u, v) => { const a = lerp(0.3, 1.5, u), q = core(a, lerp(1.04, 0.72 - 0.14 * u, v), 0.02 + 0.03 * u); return [q[0] * (1 + 0.2 * u * (1 - v)), q[1], q[2]]; }, inner, { skin: ['chest', 'shL'], trimPaint: silver, nu: 4, nv: 3, trim: 0.1, from: [0, 1.4, 0], thick: 0.008 }));
  // Sichelkragen: links höher als rechts, innen hell
  for (const [k, p, side] of [[1.0, inner, -1], [1.06, night, 1]] as const) s.plate((u, v) => { const a = lerp(0.85, 2 * PI - 0.85, u), b = Math.max(0, -Math.cos(a) + 0.35) / 1.35, r = lerp(0.085, 0.185 + 0.06 * b, v) * k, tilt = 0.05 * Math.sin(a) * v; return [Math.sin(a) * r * 1.18, n[1] - 0.015 + v * (0.06 + 0.27 * b ** 1.3) + tilt, Math.cos(a) * r - 0.02]; }, p, { skin: 'chest', trimPaint: silver, nu: 14, nv: 4, trim: 0.05, side, thick: 0.004 });
  // nackte Arme mit Sternlinien und Reifen
  s.both((side) => { arm(s, limbPaint(face, '#665044'), { r: 0.95, muscle: 0.95 }); fist(s, limbPaint(face), { size: 0.92, open: side > 0 ? 1 : 0 }); armBand(s, silver, 0.25, 0.062, 0.024); armBand(s, silver, 0.86, 0.048, 0.034); const L = rig.body.armU + rig.body.armL; armFrame(s, () => { const f = (u: number, v: number): V3 => { const a = u * 2 * PI, r = [0.066, 0.063, 0.054, 0.045, 0.049, 0.043, 0.036][Math.min(6, Math.floor(v * 6.99))]! * 0.97; return [Math.cos(a) * r, -v * L, Math.sin(a) * r]; }; s.crack(f, [[0.04, 0.33], [0.12, 0.42], [0.0, 0.52], [0.08, 0.66], [0.02, 0.8]], 0.0032, STAR, { skin: ['armL', 'foreL'], from: [0, -L / 2, 0], lift: 0.006 }); for (const [u, v] of [[0.12, 0.42], [0.08, 0.66]] as const) { const q = f(u, v); s.gem([q[0] * 1.08, q[1], q[2] * 1.08], 0.009, 0.009, STAR, { skin: ['armL', 'foreL'], noOcc: true, line: false }); } }); });
  // Kopf: kahl, feine Sternlinien über Schädel und Wangen, Stirnreif
  visage(s, face); throat(s, sk, 1.02); const fs = shapeOf(face), sky: [number, number][][] = [[[0, 0.5], [0, 0.74], [0.4, 0.92], [2.8, 0.9], [PI, 0.6], [PI, 0.2]], [[0.28, 0.52], [0.6, 0.7], [1.2, 0.72], [1.9, 0.6], [2.4, 0.3]], [[0.5, -0.1], [0.66, -0.28], [0.8, -0.52]]];
  for (const l of sky) for (const g of l[0]![0] ? [1, -1] : [1]) faceLine(s, fs, l.map(([a, y]) => [a * g, y]), 0.0028, STAR, 0.004); const at = onHead(s, fs, 0.004); for (const [a, y] of [[0, 0.5], [0.6, 0.7], [-0.6, 0.7], [1.9, 0.6], [-1.9, 0.6]] as const) s.gem(at(a, y), 0.0065, 0.0065, STAR, { skin: 'head', noOcc: true, line: false });
  s.both(() => { s.tube([at(0.02, 0.41), at(0.6, 0.43), at(1.3, 0.38), at(2.2, 0.28), at(3.1, 0.24)], 0.008, silver, { skin: 'head', seg: 5, steps: 9, noOcc: true }); links(s, [at(1.5, -0.3), add(at(1.5, -0.3), [0.012, -0.09, 0])], 2, 0.009, silver, 'head'); });
  // Schlüssel matt und ohne Kontur, damit sie im Spielbild hell bleiben; Ursprung = Aufhängung innen oben im Griff
  const bright: Paint = { c: '#d6d6cf', c2: '#b9bcc2', noise: 0.08, ao: false }, ochre: Paint = { c: '#c8a45a', c2: '#a8843e', noise: 0.08, ao: false };
  const key = (k: string, p: V3, yaw: number, z: number, pa: Paint) => s.at(p, [0, yaw, 0], z, () => s.at([0, -0.058, 0], [0, 0, 0], 1, () => { hoop(s, [0, 0.036, 0], [0.035, 0.033], z > 2 ? 0.0135 : 0.012, pa, k, { n: z > 2 ? 10 : 8, line: false }); s.tube([[0, 0.006, 0], [0, -0.125, 0]], 0.0115, pa, { skin: k, seg: 5, steps: 1, noOcc: true, line: false }); for (const [y, l] of [[-0.078, 0.036], [-0.115, 0.048]] as const) box(s, [l * 0.5, y, 0], [l * 0.5, 0.0125, 0.01], pa, k, { line: false }); }));
  hoop(s, mid, RR, 0.015, bright, 'x_ring', { n: 20, seg: 4, line: false }); hoop(s, add(grip, [0, -0.018, 0]), [0.03, 0.036], 0.008, silver, 'x_ring', { n: 8 }); links(s, [add(grip, [0, -0.045, 0]), add(grip, [0, -0.12, 0])], 2, 0.014, silver, 'x_ring');
  bunch.forEach(({ p, z, yaw }, i) => key('ringkey' + i + '0', p, yaw, z, i === 1 ? ochre : bright));
  big.forEach((z, i) => { const k = 'starkey' + i + '0'; s.gem(starAt, 0.026, 0.042, STAR, { skin: 'x_star' + i, seg: 4, noOcc: true, line: false }); hoop(s, add(starAt, [0, -0.065, 0]), [0.017, 0.044], 0.0065, silver, k, { n: 6, line: false }); key(k, add(starAt, [0, -0.09, 0]), i ? -0.3 : 0.25, z, i ? bright : KEY); });
  const ring = rig.id('x_ring'), k0 = rig.id('x_star0'), ch = rig.id('chest');
  return { key: 'npc_veyra', geometry: s.finish(), rig, style: 'focus', height: 2.02, tip: [0, 0.17, 0], gait: { sway: 0.6, bob: 0.5, swing: 0.1, swingR: 0.05, stride: 0.6, lift: 0.5 }, opts: { handL: 'up', handR: 'up' },
    extra: ({ S, t, view, speed }) => { // Bund hängt lotrecht, dreht sich nur um die Hochachse zur Kamera (sonst sieht man ihn von der Kante) und bleibt beim Gehen leicht zurück
      const yaw = Math.atan2(view.x, view.z); S.q[ring]!.setFromEuler(E.set(0, yaw + 0.25 * Math.sin(t * 0.7), 0.05 * Math.sin(t * 1.9), 'YXZ')).premultiply(LAG.setFromEuler(E.set(0.35 * speed + 0.035 * Math.sin(t * 2.3), 0, 0)));
      for (let i = 0; i < 2; i++) { const a = 1.32 + i * 0.6 + 0.18 * Math.sin(t * 0.5 + i), p = S.p[ch]!, r = 0.75 + 0.02 * i; S.p[k0 + i]!.set(p.x + Math.sin(a) * r, p.y + 0.28 + 0.24 * i + 0.05 * Math.sin(t * 1.1 + i * 2), p.z + Math.cos(a) * r); S.q[k0 + i]!.setFromEuler(E.set(0, yaw + 0.3 * Math.sin(t * 0.6 + i * 2), 0, 'YXZ')); } },
    ...poised({ hip: [0, 0, 0], hipR: [0, 0.08, 0], spine: [-0.02, 0, 0], chest: [-0.03, 0.04, 0], head: [0.05, -0.06, 0.03], R: [-0.6, -0.26, 0.46], dR: [0, 0, 1], L: [0.4, -0.74, 0.26], dL: [0, 0, 1], fR: [0, 0, 0], fL: [0.01, 0, 0.05] }, { R: [-0.7, 0.18, 0.4], L: [0.52, -0.5, 0.44], head: [-0.12, -0.12, 0], chest: [-0.06, -0.06, 0] }, 4.2, { R: [-0.76, 0.24, 0.3], L: [0.56, -0.44, 0.4], head: [0.02, 0.06, 0] }) };
};
const E = new Euler(), LAG = new Quaternion();
export const GUARD_GATE: Record<string, Builder> = { npc_talla: talla, npc_veyra: veyra };

/** Corvin, Händler: schlank, schlagfertig, will immer verdienen. Flaschengrüner Gehrock mit goldenen Tressen, über der linken Schulter ein Halbmantel mit Kragen aus Rabenfedern, ausladender Schlapphut mit Rabenschwinge; im Mantelfutter hängt seine Ware, in der Hand springt eine Münze. */
import { Quaternion, Vector3 } from 'three';
import type { BoneState } from '../anim/biped';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Skin } from '../core/sculpt';
import { boot, fist, glow, torso } from '../parts/body';
import { dye, eased, facePoint, fleshOf, hairOf, hairShell, live, moustache, person, plateOf, tress, type Person } from '../parts/character';
import { faceBones } from '../parts/fineface';
import { belt, skirtChains } from '../parts/gear';
import type { Builder } from './index';
import { PI, add, box, feather, hat, hoop, lathe, lerp, links, mantleChains, mantleCloth, poised, sleeve, trouser, trunk, wrap, type MantleShape } from './npcs_parts';
import { robeSkirt } from './npcs_robe';

const FACE: Person = { tone: '#ddb08c', deep: '#8f5e48', warm: '#cf7a62', iris: '#a8842e', rim: '#3d2c12', brow: '#2b2126', lips: '#a8685a', lipLow: '#b87a6a', scalp: '#241d24', own: 0.52, stubble: 0.35, age: 0.35,
  build: { wide: -0.07, jaw: -0.14, chin: 0.9, nose: [1.5, 0.82, 0.8], cheek: 1.2, gaunt: 0.8, open: 0.84, browW: 0.95, browTilt: 0.75, browUp: 0.008 } };

export const corvin: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.19, hipW: 0.098, spine: 0.13, chest: 0.175, neckH: 0.235, neck: 0.1, head: 0.24, armU: 0.29, armL: 0.275, legU: 0.47, legL: 0.46 })), h = rig.body.hipH, c = rig.at('head'), H = rig.body.head, n = rig.at('neck');
  const coat = { name: 'coat', y0: h + 0.06, y1: 0.3, r0: [0.142, 0.118] as [number, number], r1: [0.3, 0.3] as [number, number], n: 7, segs: 3 }, cc = skirtChains(rig, coat), half: MantleShape = { name: 'half', az: [0.75, PI + 0.75], y1: 0.62, cols: 4, segs: 3, flare: 1.32, grow: 0.035, lift: 0.1, up: 0.04, cut: (u) => 0.16 * u - 0.1 * Math.sin(u * PI) }, hc = mantleChains(rig, half);
  rig.bone('x_coin', 'handR', add(rig.at('handR'), [0.012, -0.1, 0.008])); /* liegt flach in der offenen Hand */ faceBones(rig);
  const s = new Sculpt(rig, eased(detail, 0.92)), form = { chest: 0.96, waist: 0.88, depth: 0.92 }, core = trunk(s, form), green = dye('#417a68', '#2b574b', { noise: 0.2 }), sateen = dye('#c99a44', '#94692a', { noise: 0.14 }), raven = dye('#5a5878', '#8486ac', { noise: 0.18 }), mantle = dye('#5b9079', '#3c6a59', { noise: 0.2 }), night = dye('#4d4a6a', '#343150', { noise: 0.2 }), linen = dye('#f0e5ca', '#c8b78f'), lth = dye('#4a342a', '#33231d', { noise: 0.24 }), tan = dye('#9c6d42', '#6d4a2c', { noise: 0.24 }), trous = dye('#6d6470', '#4c4653'), gold = plateOf('#e0b252', '#a37730'), silver = plateOf('#b9c0c8', '#80868f'), hair = hairOf('#2c232b', '#4f3d44'), glass = glow('#58d6b4', 0.5);
  torso(s, linen, form); s.both(() => { trouser(s, trous, { r: 0.86 }); boot(s, lth, { shaft: 0.8, size: 1.04, cuff: tan, sole: dye('#1e1614'), toe: 0.4 }); s.fine(() => { const a = rig.at('shinL'); s.at([a[0] + 0.083, a[1] - 0.09, -0.01], [0, PI / 2, 0], 1, () => { hoop(s, [0, 0, 0], [0.013, 0.017], 0.0035, gold, 'shinL', { n: 8 }); }); }); });
  // Weste aus Goldsatin mit Rautenstich, Uhrkette
  const vest = wrap(s, sateen, core, { t0: -0.16, t1: 0.94, az: [-1.2, 1.2], grow: 0.014, nu: 11, nv: 7, edge: gold, edgeW: 0.03, rise: (a) => -0.1 * Math.exp(-((a / 0.3) ** 2)) }); s.fine(() => { for (let i = 0; i < 5; i++) for (const m of [1, -1]) s.seam(vest, [[0.5 + m * 0.08, 0.12 + i * 0.17], [0.5 + m * 0.3, 0.2 + i * 0.17]], 0.0022, { skin: ['chest', 'spine', 'hips'], from: [0, 1.2, 0], lift: 0.004 }); }); for (let i = 0; i < 5; i++) s.ball(core(0, 0.2 + i * 0.14, 0.024), [0.012, 0.012, 0.008], gold, { skin: ['chest', 'spine'], seg: 7, rows: 4, noOcc: true });
  s.tube([core(0.06, 0.46, 0.028), core(0.35, 0.34, 0.036), core(0.72, 0.4, 0.03)], 0.0052, gold, { skin: ['chest', 'spine'], seg: 4, steps: 6, noOcc: true });
  // Gehrock: Leib, lange Schöße, breite Aufschläge, Taschenklappen
  wrap(s, green, core, { t0: 0.0, t1: 1.02, az: [0.5, 2 * PI - 0.5], grow: 0.03, nu: 18, nv: 7, edge: gold, edgeW: 0.022, folds: 0.35 });
  const tails = robeSkirt(s, cc, green, { ...coat, part: [0.42, 2 * PI - 0.42], folds: 5, depth: 0.26, nu: 28, nv: 7, hem: sateen, hemW: 0.045, edge: gold, edgeW: 0.018, bulge: 0.08, rise: (a) => 0.12 * Math.exp(-(((a - 0.42) / 0.4) ** 2)) + 0.12 * Math.exp(-(((a - 2 * PI + 0.42) / 0.4) ** 2)) });
  s.both(() => { const f = (u: number, v: number): V3 => tails.fn(0.115 + u * 0.13, 0.16 + v * 0.16); s.cloth((u, v) => { const q = f(u, v); return [q[0] * 1.03, q[1], q[2] * 1.03]; }, green, { skin: (x, y, z, u, v) => (tails.skin as (a: number, b: number, c: number, d: number, e: number) => (string | number)[])(x, y, z, 0.115 + u * 0.13, 0.16 + v * 0.16).map((k) => k), nu: 3, nv: 1, from: [0, h - 0.1, 0], thick: 0.008, hem: gold, hemW: 0.18, noOcc: true }); });
  s.both(() => { sleeve(s, green, { r0: 0.076, r1: 0.06, puff: 0.12, to: 0.86, cuff: sateen, cuffLen: 0.15, cuffR: 0.026, lining: linen, folds: 1.3 }); fist(s, fleshOf(FACE), { size: 0.96, open: 1 }); s.plate((u, v) => core(lerp(0.5, 1.06 - 0.36 * v, u), lerp(1.02, 0.3, v) + 0.05 * u * (1 - v), 0.055 + 0.02 * u), night, { skin: ['chest', 'spine'], trimPaint: gold, nu: 3, nv: 5, trim: 0.1, from: [0, 1.2, 0], thick: 0.006 });
    s.fine(() => { const L = rig.body.armU + rig.body.armL, a = rig.at('foreL'); for (let i = 0; i < 3; i++) s.ball([a[0] + 0.09 + i * 0.012, a[1] - L * 0.36 - i * 0.03 + 0.05, 0.02], 0.008, gold, { skin: 'foreL', seg: 6, rows: 4, noOcc: true, line: false }); }); });
  // Ware am rechten Futter: Fläschchen, Taschenuhr, Schlüssel, Löffel an kurzen Ketten
  { const sk: Skin = ['chest', 'spine'], at = (t: number): V3 => core(-0.98, t, 0.085); [0.74, 0.56, 0.4, 0.24].forEach((t, i) => { const p = at(t), q = add(p, [0, -0.045, 0.006]); s.tube([p, q], 0.0035, gold, { skin: sk, seg: 4, steps: 1, noOcc: true, line: false }); if (i === 0) { lathe(s, q, [[0.007, 0], [0.007, -0.012], [0.019, -0.026], [0.019, -0.052], [0.012, -0.058]], glass, sk, { seg: 8 }); lathe(s, q, [[0.009, 0.006], [0.009, -0.004]], tan, sk, { seg: 6 }); } else if (i === 1) s.at(add(q, [0, -0.024, 0]), [PI / 2, 0, 0.4], 1, () => { lathe(s, [0, 0, 0], [[0.02, -0.006], [0.024, 0], [0.02, 0.006]], gold, sk, { seg: 10 }); lathe(s, [0, 0.006, 0], [[0.018, 0], [0.017, 0.002]], linen, sk, { seg: 10, line: false }); }); else if (i === 2) { hoop(s, add(q, [0, -0.012, 0]), 0.012, 0.004, silver, sk, { n: 7, rot: [0, 0.7, 0] }); box(s, add(q, [0, -0.05, 0]), [0.004, 0.03, 0.004], silver, sk); box(s, add(q, [0.008, -0.072, 0]), [0.009, 0.004, 0.004], silver, sk); } else s.gem(add(q, [0, -0.02, 0]), 0.014, 0.024, glow('#ffb45a', 0.5), { skin: sk, noOcc: true, seg: 6 }); }); }
  belt(s, lth, { y: h + 0.075, r: [0.15, 0.128], h: 0.027, buckle: gold }); for (const [x, z, k, p] of [[0.18, 0.05, 1.4, tan], [-0.175, 0.08, 1.15, night]] as const) { lathe(s, [x, h - 0.02, z], [[0.012, -0.078], [0.038, -0.062], [0.046, -0.03], [0.026, 0.0], [0.016, 0.012], [0.03, 0.032]], p, 'hips', { seg: 9, k }); hoop(s, [x, h - 0.02 + 0.006 * k, z], 0.019 * k, 0.005, gold, 'hips', { rot: [PI / 2, 0, 0], n: 8 }); }
  // Halbmantel mit Rabenfedern: drei Reihen über Schulter und Kragen
  s.keep(() => {
    const { fn: cloak, skin: hang } = mantleCloth(s, hc, mantle, { ...half, hem: gold, edge: sateen, folds: 1.05, foldN: 3, nu: 17, nv: 9 }), on = hang as (x: number, y: number, z: number, u: number, v: number) => (string | number)[];
    // Jede Feder liegt auf dem Tuch und hängt mit ihm: `out` hebt sie über die Reihe darunter
    const quill = (u0: number, v0: number, long: number, w: number, out: number, p: typeof raven) => {
      const at = (u: number, v: number): [number, number] => { const x = (u - 0.5) * 2; return [Math.min(0.985, Math.max(0.015, u0 + x * w * Math.sin(Math.min(1, v * 0.9 + 0.22) * PI) ** 0.6)), v0 + v * long]; };
      s.cloth((u, v) => { const [cu, cv] = at(u, v), q = cloak(cu, cv), a = lerp(half.az[0], half.az[1], cu), x = (u - 0.5) * 2, r = out + 0.016 * (1 - x * x) + 0.012 * v; return [q[0] + Math.sin(a) * r, q[1] + (1 - v) * 0.01, q[2] + Math.cos(a) * r]; }, p, { skin: (x, y, z, u, v) => { const [cu, cv] = at(u, v); return on(x, y, z, cu, cv) as never; }, nu: 2, nv: 4, from: [0, rig.at('armL')[1] - 0.3, 0], thick: 0.004, crease: 50, hatch: 0.9 });
    };
    for (const [row, m, v0, long, out] of [[0, 11, 0.24, 0.2, 0.012], [1, 10, 0.17, 0.18, 0.022], [2, 9, 0.1, 0.16, 0.032]] as const) for (let i = 0; i < m; i++) quill((i + 0.5) / m, v0 + 0.012 * Math.sin(i * 4.7 + row), long, 0.62 / m, out, (i + row) % 3 ? raven : { ...raven, c: '#73749a', c2: '#a6a9c8' });
    links(s, [[0.155, 1.462, 0.172], [0.1, 1.415, 0.192], [0.03, 1.4, 0.2], [-0.035, 1.415, 0.203], [-0.078, 1.448, 0.206]], s.close ? 8 : 5, 0.011, gold, 'chest'); s.gem([0.16, 1.47, 0.178], 0.024, 0.026, glow('#ffb45a', 0.5), { skin: 'chest', noOcc: true });
  });
  // hoher Kragen, Halstuch mit Nadel
  const cy = n[1], collar = (r0: number, r1: number, k: number) => (u: number, v: number): V3 => { const a = lerp(0.62, 2 * PI - 0.62, u), b = 0.5 - 0.5 * Math.cos(a), r = lerp(r0, r1, v); return [Math.sin(a) * r * 1.12, cy + (0.02 + k * b) * Math.sin(v * PI * 0.8) - 0.055 * v * v, Math.cos(a) * r - 0.014]; };
  s.cloth(collar(0.078, 0.142, 0.13), green, { skin: ['chest', 'neck'], nu: 14, nv: 4, from: [0, 1.4, 0], thick: 0.012, hem: gold, hemW: 0.12, crease: 50 }); s.cloth((u, v) => { const a = u * 2 * PI, r = lerp(0.06, 0.112, v); return [Math.sin(a) * r, cy + 0.04 - 0.035 * v + Math.sin(a * 6) * 0.014 * v, Math.cos(a) * r * 0.95 - 0.01]; }, linen, { skin: ['neck', 'chest'], nu: 20, nv: 2, side: -1, thick: 0.008, noOcc: true });
  for (const [x, l] of [[-0.02, 0.13], [0.022, 0.1]] as const) s.cloth((u, v) => [x + (u - 0.5) * (0.04 + 0.03 * v), cy - 0.01 - v * l, 0.108 + 0.045 * Math.sin(v * 2) + 0.006 * Math.sin(u * 9)], linen, { skin: 'chest', nu: 3, nv: 3, side: -1, thick: 0.006, noOcc: true, shade: (u) => 1 + 0.25 * Math.sin(u * 10) }); s.gem([0, cy - 0.018, 0.128], 0.014, 0.018, glass, { skin: 'chest', noOcc: true });
  // Kopf: schwarzes Haar im Zopf, gezwirbelter Schnurrbart, Kinnspitze
  person(s, FACE); hairShell(s, FACE, hair, { line: (a) => lerp(0.82, 0.36, Math.min(1, a / 1.4) ** 1.5) - 0.16 * Math.max(0, a - 1.6), grow: 0.05, n: 11, rib: 0.016, nu: 24, nv: 6 }); s.both((g) => { tress(s, FACE, hair, [[1.0, 0.66, 0.05], [1.2, 0.46, 0.085], [1.3, 0.2, 0.11], [1.2 + 0.1 * g, -0.02, 0.15]], 0.085); tress(s, FACE, hair, [[1.7, 0.6, 0.06], [1.8, 0.34, 0.1], [1.9, 0.08, 0.13], [1.8, -0.1, 0.2]], 0.1); tress(s, FACE, hair, [[2.5, 0.55, 0.06], [2.5, 0.28, 0.1], [2.55, 0.02, 0.12]], 0.11); });
  moustache(s, FACE, hair, { len: 1.25, r: 0.034, droop: -1.0 }); { const f = facePoint(s, FACE), q = f(0, 0.1, 0.006); s.horn([q, [0, q[1] - 0.03, q[2] + 0.014], [0.006, q[1] - 0.078, q[2] + 0.024]], 0.021, hair, { skin: 'x_jaw', seg: 6, steps: 4, taper: 1.6, noOcc: true }); }
  hoop(s, [c[0] + H * 0.345, c[1] + H * 0.27, c[2] - H * 0.02], 0.018, 0.0045, gold, 'head', { rot: [0, 0.9, 0], n: 9 });
  // Schlapphut: links hochgeschlagen, rechts tief, Rabenschwinge
  s.keep(() => {
    hat(s, night, { r: 0.112, y: 0.76, rot: [-0.24, 0.2, -0.12], nu: 26, edge: gold, brim: (a) => [0.305 - 0.025 * Math.cos(a), 0.035 + 0.1 * Math.sin(a - 0.5) - 0.022 * Math.cos(a * 2) + 0.03 * Math.max(0, Math.cos(a))], crown: [{ p: [0, -0.01, 0], r: [0.108, 0.116] }, { p: [0, 0.06, 0], r: [0.102, 0.108] }, { p: [0.004, 0.125, -0.004], r: [0.092, 0.098] }, { p: [0.006, 0.146, -0.004], r: [0.072, 0.076] }, { p: [0.006, 0.128, -0.004], r: [0.03, 0.04] }], band: sateen, bandY: [0.03, 0.024, 0.117] });
    feather(s, [[0.1, c[1] + H * 0.98, 0.02], [0.2, c[1] + H * 1.36, -0.12], [0.21, c[1] + H * 1.52, -0.33], [0.1, c[1] + H * 1.24, -0.53]], 0.075, dye('#3d3c5a', '#77799c'), 'head', { side: [0.8, 0.4, 0.2], n: 12, quill: gold }); feather(s, [[0.1, c[1] + H * 0.98, 0.0], [0.16, c[1] + H * 1.2, -0.14], [0.15, c[1] + H * 1.22, -0.3]], 0.045, sateen, 'head', { side: [0.8, 0.4, 0.2], n: 7 }); s.gem([0.112, c[1] + H * 0.96, 0.03], 0.02, 0.024, glass, { skin: 'head', noOcc: true });
  });
  s.keep(() => {
    s.at(rig.at('x_coin'), [0, 0, PI / 2], 1.45, () => { lathe(s, [0, 0, 0], [[0.026, -0.005], [0.031, -0.003], [0.031, 0.003], [0.026, 0.005]], glow('#ffd58a', 0.6), 'x_coin', { seg: 11 }); });
  });
  const coin = rig.id('x_coin');
  /** Er wendet die Wurfhand: Unterarm und Handgelenk teilen sich die Drehung, bis die Handfläche oben liegt */
  const openPalm = (S: BoneState) => { S.q[B.foreR]!.multiply(TURN.setFromAxisAngle(ALONG, OPEN * FORE)); S.q[B.handR]!.multiply(TURN.setFromAxisAngle(ALONG, OPEN)); S.follow(coin); };
  rig.lidLean = 0.75; // Lidweg folgt der vorspringenden Wange der Modelldatei
  return { key: 'npc_corvin', geometry: s.finish({ ao: 0.85 }), rig, style: 'sword', height: 2.0, tip: [0, 0, 0.12], gait: { sway: 1.3, bob: 0.9, swing: 0.7, swingR: 0.2 }, opts: { handR: 'up', handL: 'grip' },
    extra: (x) => { const u = (x.t % 2.6) / 0.8, y = u < 1 ? 4 * u * (1 - u) * 0.34 : 0; openPalm(x.S); x.S.p[coin]!.y += y; if (u < 1) x.S.q[coin]!.multiply(TURN.setFromAxisAngle(X_AXIS, u * 25)); live(x, { seed: 6.3, smile: 0.5, beam: 0.8, lids: 0.2, brows: 0.2, gaze: 1.2 }); },
    ...poised({ hip: [0.045, -0.02, 0], hipR: [0, 0.12, -0.08], spine: [-0.04, -0.05, 0.05], chest: [-0.02, -0.08, 0.06], head: [0.02, -0.1, 0.1], R: [-0.52, -0.28, 0.5], dR: [0, 0, 1], L: [0.2, -0.54, 0.26], dL: [0.3, -0.3, 1], fR: [-0.06, 0, 0.1, 0, 0.1], fL: [0.03, 0, -0.03] }, { R: [-0.8, -0.2, 0.32], hipR: [0.12, 0.12, -0.08], spine: [0.22, -0.1, 0.04], head: [-0.16, 0.06, 0.12] }, 3.2, { R: [-0.86, -0.34, 0.3], spine: [0.28, -0.14, 0.04], head: [0.02, 0.06, 0.16] }) };
};
const X_AXIS = new Vector3(1, 0, 0), TURN = new Quaternion(), ALONG = new Vector3(0, 1, 0);
const OPEN = -2, FORE = 0.45;

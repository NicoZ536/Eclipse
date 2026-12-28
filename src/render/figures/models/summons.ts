/** Beschworene Verbündete: Geisterwächter, kleine Seele, Schattenbild. Alle durchscheinend, siehe summons_parts.ts. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint } from '../core/sculpt';
import { arm, boot, fist, glow, leg, torso } from '../parts/body';
import { chainSkin, cowl, cuirass, gauntlet, hood, pauldron, skirt, skirtChains, vambrace } from '../parts/gear';
import type { Builder } from './index';
import { lathe, lerp, mantleChains, mantleCloth, type MantleShape } from './npcs_parts';
import { EDGE, PALE, PI, PLATE, VEIL, ghostMask, lineMask, wisp } from './summons_parts';

const SOUL = glow('#e6fff6', 0.95);

/** Geisterwächter: Ahnenrüstung ohne Leib, Knochenmaske unter zerbrochener Hörnerkrone, mannshoher Schild; unterhalb der Hüfte nur noch Nebel. */
const spiritGuard: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.235, hipW: 0.115, neckH: 0.225, neck: 0.075, head: 0.25, armU: 0.3, armL: 0.28 })), h = rig.body.hipH, c = rig.at('head'), H = rig.body.head;
  const fog = { name: 'fog', y0: h + 0.06, y1: 0.06, r0: [0.17, 0.14] as [number, number], r1: [0.3, 0.32] as [number, number], n: 7, segs: 4 }, fc = skirtChains(rig, { ...fog, gravity: 1.5, stiff: 0.05, drag: 3 }), cloak: MantleShape = { name: 'cloak', az: [PI - 1.35, PI + 1.15], y1: 0.2, cols: 4, segs: 4, flare: 1.35, deep: [0.17, 0.22], cut: (u) => 0.3 * Math.abs(u - 0.4) }, cc = mantleChains(rig, cloak);
  const s = new Sculpt(rig, detail), dark: Paint = { ...EDGE, c: '#807e88' };
  // Maske zuerst (verdeckt alles dahinter), dann Helm mit ungleichen Hörnern
  ghostMask(s, [c[0], c[1] + H * 0.4, c[2] + H * 0.1], PALE, { w: H * 0.38, h: H * 0.5, d: H * 0.42, jaw: 0.5, cheek: 0.12, gaunt: 0.08, nu: 14, nv: 14, holes: [{ x: -0.36, y: 0.02, rx: 0.2, ry: 0.12, rot: -0.3 }, { x: 0.36, y: 0.02, rx: 0.2, ry: 0.12, rot: 0.3 }, { x: 0, y: -0.3, rx: 0.08, ry: 0.1 }] });
  s.both(() => s.gem([H * 0.125, c[1] + H * 0.41, c[2] + H * 0.4], 0.012, 0.014, SOUL, { skin: 'head', noOcc: true, line: false }));
  const dome = (u: number, v: number): V3 => { const a = lerp(-2.55, 2.55, u) + PI, e = lerp(-0.45, 1.5, v), k = Math.cos(e); return [Math.sin(a) * k * H * 0.47, c[1] + H * (0.5 + 0.56 * Math.sin(e)), c[2] + Math.cos(a) * k * H * 0.54]; };
  s.plate(dome, PLATE, { skin: 'head', trimPaint: EDGE, nu: 12, nv: 4, trim: 0.08, from: [0, c[1] + H * 0.4, 0], thick: 0.012 });
  s.plate((u, v) => { const a = lerp(-1.15, 1.15, u), q = 1 + 0.06 * v; return [Math.sin(a) * H * 0.49 * q, c[1] + H * (0.78 - 0.2 * v + 0.05 * Math.cos(a * 2)), c[2] + Math.cos(a) * H * 0.55 * q]; }, EDGE, { skin: 'head', nu: 8, nv: 1, trim: 0.2, from: [0, c[1] + H * 0.6, 0], thick: 0.012 });
  s.horn([[H * 0.4, c[1] + H * 0.72, 0], [H * 0.86, c[1] + H * 0.86, -0.03], [H * 1.08, c[1] + H * 1.28, -0.04], [H * 0.84, c[1] + H * 1.74, 0.02]], 0.05, dark, { skin: 'head', seg: 7, steps: 9, ribs: 0.06, noOcc: true }); s.horn([[-H * 0.4, c[1] + H * 0.72, 0], [-H * 0.76, c[1] + H * 0.82, -0.03], [-H * 0.92, c[1] + H * 1.02, -0.03]], 0.05, dark, { skin: 'head', seg: 7, steps: 4, tip: 0.45, ribs: 0.06, noOcc: true });
  // hohler Harnisch, links die große Schulter
  cuirass(s, PLATE, { trim: EDGE, k: 1.05, depth: 1.06, belly: true, hollow: true }); s.gem([0, h + 0.34, 0.165], 0.036, 0.055, SOUL, { skin: 'chest', noOcc: true }); lathe(s, [0, rig.at('neck')[1] - 0.03, -0.01], [[0.16, -0.03], [0.125, 0.02], [0.11, 0.075]], dark, ['chest', 'neck'], { seg: 12, caps: false, inner: true });
  arm(s, VEIL, { r: 0.95 }); pauldron(s, PLATE, { trim: EDGE, size: 1.5, layers: 3, flare: 0.36, spike: 0.7 }); s.right(() => { arm(s, VEIL, { r: 0.95 }); pauldron(s, PLATE, { trim: EDGE, size: 1.18, layers: 2, flare: 0.26 }); }); s.both(() => { vambrace(s, PLATE, { trim: EDGE, k: 1.18, elbow: false }); fist(s, dark, { size: 1.12 }); });
  // Umhang und Nebelleib
  mantleCloth(s, cc, VEIL, { ...cloak, edge: EDGE, folds: 1.2, foldN: 3, nu: 14, nv: 9, wear: 0.4 }); skirt(s, fc, VEIL, { ...fog, folds: 1.4, foldN: 6, nu: 21, nv: 8, wear: 0.45, bulge: 0.05 });
  for (const [i, x] of [[0, 0.0], [2, 0.13], [5, -0.14]] as const) wisp(s, [[x, h - 0.05, 0.15], [x * 1.3, h - 0.35, 0.2], [x * 1.9 + 0.03, h - 0.62, 0.21], [x * 1.6 - 0.05, h - 0.86, 0.25]], 0.055, dark, fc.length ? [fc[i]! + '0', fc[i]! + '1', fc[i]! + '2'] : 'hips', { flat: 0.3 });
  // Ahnenschwert mit gebrochener Parierstange
  let tip = 1.0; s.weapon('R', (k) => { s.tube([[0, -0.13, 0], [0, 0.08, 0]], 0.02, dark, { skin: k, seg: 6, steps: 2, noOcc: true }); s.gem([0, -0.16, 0], 0.034, 0.04, dark, { skin: k, noOcc: true }); s.horn([[0, 0.09, 0], [0.1, 0.1, 0], [0.2, 0.15, 0]], 0.032, dark, { skin: k, seg: 5, steps: 4, tip: 0.2, noOcc: true }); s.horn([[0, 0.09, 0], [-0.06, 0.095, 0], [-0.11, 0.1, 0]], 0.032, dark, { skin: k, seg: 5, steps: 2, tip: 0.6, noOcc: true });
    s.blade([{ y: 0.1, w: 0.056, t: 0.018 }, { y: 0.45, w: 0.05, t: 0.017 }, { y: 0.52, w: 0.062, t: 0.017 }, { y: 0.9, w: 0.052, t: 0.013 }, { y: 1.08, w: 0.002, t: 0.004 }], PALE, SOUL, { skin: k, noOcc: true, fuller: dark }); tip = 1.08; });
  // Turmschild: oben ausgeschnitten, Seelenflamme als Zeichen, untere Ecke fehlt
  s.held('L', (k) => { const f = (u: number, v: number): V3 => { const x = u * 2 - 1, w = 0.29 * (1 - 0.32 * v ** 2.2), top = 0.42 - 0.07 * Math.exp(-((x / 0.35) ** 2)) - 0.05 * x * x, bot = -0.62 + 0.2 * Math.abs(x) + (x > 0 ? 0.14 * x : 0); return [x * w, lerp(top, bot, v), 0.09 - 0.09 * x * x - 0.03 * (v - 0.4) ** 2]; };
    s.plate(f, PLATE, { skin: k, trimPaint: EDGE, nu: 8, nv: 8, trim: 0.085, side: -1, thick: 0.014, raise: 0.014, noOcc: true, inner: true, ridge: (u) => 0.018 * Math.exp(-(((u - 0.5) / 0.05) ** 2)) });
    for (const [x, y, l, r, b] of [[0, -0.1, 0.34, 0.075, 0.05], [0.07, -0.1, 0.2, 0.05, 0.05], [-0.075, -0.1, 0.24, 0.052, -0.04]] as const) s.horn([[x * 0.6, y - 0.06, 0.12], [x * 1.3 - b * 0.4, y + l * 0.35, 0.125], [x + b, y + l * 0.8, 0.115]], r, r > 0.07 ? SOUL : PALE, { skin: k, seg: 5, steps: 5, flat: 0.3, taper: 1.5, noOcc: true }); });
  return { key: 'spirit_guard', geometry: s.finish(), rig, style: 'shield', height: 2.15, ghost: true, spirit: '#5aa89c', rim: '#1d5254', dissolve: '#44e6cf', tip: [0, 0, tip], opts: { hover: 0.1, handL: 'up' }, wind: 1.5, bound: 2.6,
    stance: { hip: [0, -0.04, 0], hipR: [0.02, -0.22, 0], spine: [0.06, 0.06, 0], chest: [0.06, 0.1, 0.02], head: [-0.02, 0.1, 0.03] } };
};

/** Kleine Seele: Schädel mit Flammenmähne, darunter nur zwei Handfetzen und ein langer Schweif. */
const lostSoul: Builder = (_l, detail) => {
  const rig = bipedRig(body({ hipH: 0.42, shW: 0.1, hipW: 0.04, spine: 0.06, chest: 0.08, neckH: 0.09, neck: 0.03, shH: 0.05, head: 0.33, armU: 0.13, armL: 0.12, legU: 0.16, legL: 0.15, ankle: 0.05, foot: 0.06 })), h = rig.body.hipH, c = rig.at('head'), H = rig.body.head, m: V3 = [0, c[1] + H * 0.42, c[2] + H * 0.04];
  const tail: V3[] = [[0, h + 0.14, -0.05], [0.02, h - 0.02, -0.16], [-0.03, h - 0.14, -0.32], [0.03, h - 0.2, -0.5], [-0.01, h - 0.2, -0.68]]; rig.chain('tail', 'chest', tail, { stiff: 0.03, gravity: 0.4, drag: 3.2, collide: false });
  const mane: V3[] = [[0, m[1] + H * 0.38, m[2] - H * 0.24], [0.02, m[1] + H * 0.72, m[2] - H * 0.6], [-0.03, m[1] + H * 0.98, m[2] - H * 1.0], [0.04, m[1] + H * 1.2, m[2] - H * 1.3]]; rig.chain('mane', 'head', mane, { hair: true, stiff: 0.07, gravity: -1.2, drag: 3, collide: false });
  const s = new Sculpt(rig, detail), flame: Paint = { ...EDGE, c: '#5a5a60' }, tails = ['tail0', 'tail1', 'tail2', 'tail3'], manes = ['head', 'mane0', 'mane1', 'mane2'];
  ghostMask(s, m, PALE, { w: H * 0.44, h: H * 0.5, d: H * 0.44, jaw: 0.46, cheek: 0.14, gaunt: 0.1, nu: 16, nv: 16, holes: [{ x: -0.38, y: 0.0, rx: 0.23, ry: 0.2, rot: 0.3 }, { x: 0.38, y: 0.0, rx: 0.23, ry: 0.2, rot: -0.3 }, { x: 0, y: -0.36, rx: 0.08, ry: 0.11 }] });
  s.both((g) => s.gem([H * 0.165, m[1] - H * 0.01, m[2] + H * 0.27], g > 0 ? 0.024 : 0.017, g > 0 ? 0.026 : 0.018, SOUL, { skin: 'head', noOcc: true, line: false }));
  // Zahnreihe, oben und unten
  for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.2; s.horn([[Math.sin(a) * H * 0.3, m[1] - H * 0.4, m[2] + Math.cos(a) * H * 0.34], [Math.sin(a) * H * 0.3, m[1] - H * (i % 2 ? 0.6 : 0.56), m[2] + Math.cos(a) * H * 0.35]], 0.021, PALE, { skin: 'head', seg: 4, steps: 1, taper: 3, noOcc: true }); }
  // Flammenmähne: eine große Zunge, kürzere daneben, ungleich
  wisp(s, mane, H * 0.36, VEIL, manes, { flat: 0.8, seg: 8, steps: 8, taper: 1.3 });
  for (const [a, l, r] of [[1.2, 1.0, 0.17], [-1.0, 0.74, 0.15], [0.35, 0.8, 0.14], [-2.2, 0.62, 0.15], [2.3, 0.85, 0.14]] as const) { const x = Math.sin(a), y = Math.cos(a) * 0.5 + 0.3; wisp(s, [[x * H * 0.36, m[1] + H * y * 0.5, m[2] - H * 0.1], [x * H * 0.56, m[1] + H * (y * 0.6 + 0.12), m[2] - H * 0.42 * l], [x * H * 0.4, m[1] + H * (y * 0.7 + 0.42 * l), m[2] - H * 0.95 * l]], H * r, flame, ['head', 'mane0'], { steps: 5 }); }
  // Schweif und Handfetzen
  s.horn([[0, m[1] - H * 0.16, m[2] - H * 0.12], ...tail], H * 0.3, VEIL, { skin: ['head', ...tails], seg: 8, steps: 10, flat: 0.85, taper: 1.1, noOcc: true });
  for (const g of [1, -1]) wisp(s, tail.map((p, i): V3 => [p[0] + g * (0.05 + 0.02 * i), p[1] - 0.02 + 0.03 * g * i * 0.6, p[2] + 0.04 * g]), 0.034, flame, tails, { steps: 7 });
  s.both((g) => { const w = rig.at('handL'), e = rig.at('armL'); wisp(s, [[w[0] + 0.012, w[1] + 0.02, 0.02], [(w[0] + e[0]) / 2 + 0.02, (w[1] + e[1]) / 2, -0.03], [e[0] * 0.5, e[1] + 0.01, -0.06]], 0.028, flame, ['foreL', 'armL'], { steps: 4 }); s.ball([w[0], w[1], 0], [0.026, 0.034, 0.05], PALE, { skin: 'handL', seg: 6, rows: 4, noOcc: true }); for (let i = 0; i < (g > 0 ? 3 : 2); i++) s.horn([[w[0], w[1], 0.03 * (i - 1)], [w[0] + 0.02, w[1] - 0.05, 0.038 * (i - 1)], [w[0] - 0.012, w[1] - 0.095, 0.04 * (i - 1)]], 0.015, PALE, { skin: 'handL', seg: 4, steps: 3, noOcc: true }); });
  return { key: 'lost_soul', geometry: s.finish(), rig, style: 'float', height: 1.25, ghost: true, spirit: '#5aa89c', rim: '#1d5254', dissolve: '#44e6cf', tip: [0, 0, 0.1], opts: { hover: 0.42 }, wind: 2.2,
    stance: { hip: [0, 0, 0], hipR: [0.1, 0, 0], head: [-0.06, 0, 0.08], R: [-0.5, -0.5, 0.6], L: [0.45, -0.3, 0.7] }, extra: ({ P, S, t, rig: r }) => { void P; const i = r.id('head'); S.p[i]!.y += 0.018 * Math.sin(t * 2.3); } };
};

/** Schattenbild: der Schattenläufer als dunkler Umriss – Schnabelkapuze, zwei lange Klingen, zwei Schalenden, zerrissener Umhang nur links. */
const shadowClone: Builder = (_l, detail) => {
  const rig = bipedRig(body({ shW: 0.188, hipW: 0.098, neckH: 0.212, neck: 0.085, head: 0.232, armU: 0.285, armL: 0.265 })), c = rig.at('head'), H = rig.body.head, n = rig.at('neck');
  const torn: MantleShape = { name: 'torn', az: [1.0, PI + 0.7], y1: 0.42, cols: 4, segs: 3, flare: 1.5, deep: [0.15, 0.2], cut: (u) => 0.28 * u ** 2 }, tc = mantleChains(rig, torn), flaps = { name: 'flap', y0: rig.body.hipH + 0.06, y1: 0.6, r0: [0.145, 0.12] as [number, number], r1: [0.23, 0.21] as [number, number], n: 7, segs: 2 }, pc = skirtChains(rig, { ...flaps, stiff: 0.12 }), ends: V3[][] = [[[0.06, n[1] + 0.01, -0.1], [0.12, n[1] - 0.16, -0.26], [0.2, n[1] - 0.34, -0.4], [0.24, n[1] - 0.56, -0.5], [0.3, n[1] - 0.8, -0.58]], [[-0.05, n[1] + 0.01, -0.11], [-0.12, n[1] - 0.14, -0.25], [-0.15, n[1] - 0.3, -0.36], [-0.22, n[1] - 0.46, -0.44]]];
  ends.forEach((e, i) => rig.chain('end' + (i ? 'b' : 'a'), 'chest', e, { stiff: 0.03, gravity: 3, drag: 2, pad: 0.06, radial: [0, 0, -1] }));
  const s = new Sculpt(rig, detail), shade: Paint = { c: '#9b98a4', c2: '#7a7784', noise: 0.15, raw: true }, solid: Paint = { c: '#6e6a78', noise: 0.12, raw: true }, line: Paint = { ...EDGE, c: '#2e2a38' }, eye = glow('#e6d2ff', 1), edge = glow('#c79aff', 0.85);
  // Maske sitzt weit vorn in der Kapuze, deren Rand zurückgezogen ist: so bleiben Augen und Linien auch von oben sichtbar
  s.ball([0, c[1] + H * 0.42, c[2] + H * 0.02], [H * 0.36, H * 0.46, H * 0.4], shade, { skin: 'head', seg: 6, rows: 4, noOcc: true, line: false }); s.at([0, c[1] + H * 0.4, c[2] + H * 0.08], [-0.24, 0, 0], 1, () => lineMask(s, [0, 0, 0], H * 0.41, H * 0.52, H * 0.48, { c: '#6d49b8', glow: 0.22, noise: 0.1 }, glow('#a272ea', 0.68), eye));
  hood(s, shade, { r: 1.06, peak: 0.5, brim: -0.07, face: null, collar: false, edge: line }); wisp(s, [[0, c[1] + H * 0.8, c[2] - H * 0.55], [0, c[1] + H * 0.78, c[2] - H * 0.95], [0.02, c[1] + H * 0.55, c[2] - H * 1.3]], H * 0.16, shade, 'head', { flat: 0.8 });
  torso(s, solid, { chest: 0.97, waist: 0.9, depth: 0.96 }); s.both(() => { arm(s, solid, { r: 1.04 }); leg(s, solid, { r: 1.02, muscle: 1.05 }); boot(s, line, { shaft: 0.6, size: 1.0, toe: 0.2 }); fist(s, line, { size: 1.0 }); vambrace(s, solid, { trim: line, k: 1.02, elbow: false }); }); gauntlet(s, solid, { trim: line, k: 1 });
  pauldron(s, solid, { trim: line, size: 1.12, layers: 2, flare: 0.42, spike: 0.8 }); cowl(s, shade, { w: 1.0, drop: 0.17, h: 0.07, edge: line });
  s.tube(Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * 2 * PI; return [Math.sin(a) * 0.115, n[1] + 0.02 + 0.02 * Math.cos(a * 2 + 1), Math.cos(a) * 0.11 - 0.01]; }), 0.034, line, { skin: ['chest', 'neck'], seg: 6, steps: 12, caps: false });
  ends.forEach((e, i) => { const k = 'end' + (i ? 'b' : 'a'), m = e.length - 1; s.cloth((u, v) => { const f = Math.min(m - 1e-4, v * m), j = Math.floor(f), t = f - j, a = e[j]!, b = e[j + 1]!, x = (u * 2 - 1) * lerp(0.045, 0.085, v); return [lerp(a[0], b[0], t) + x, lerp(a[1], b[1], t) + 0.02 * Math.sin(v * 9 + i), lerp(a[2], b[2], t) - 0.02 * Math.sin(v * 7 + i * 2)]; }, solid, { skin: chainSkin(rig, [k]), nu: 4, nv: 8, side: 1, wear: 0.3, thick: 0.012, hem: line, hemW: 0.1 }); });
  mantleCloth(s, tc, shade, { ...torn, edge: line, folds: 1.2, foldN: 3, nu: 14, nv: 8, wear: 0.4 }); skirt(s, pc, solid, { ...flaps, folds: 0.6, foldN: 5, nu: 16, nv: 4, wear: 0.45, hem: line });
  // zwei lange, geschwungene Klingen
  const L = 0.62; for (const w of ['R', 'L'] as const) s.weapon(w, (k) => { s.tube([[0, -0.08, 0], [0, 0.07, 0]], 0.018, line, { skin: k, seg: 5, steps: 2, noOcc: true }); s.horn([[-0.02, 0.075, 0], [0.05, 0.08, 0], [0.1, 0.05, 0]], 0.022, line, { skin: k, seg: 4, steps: 3, noOcc: true }); s.blade([0, 0.12, 0.4, 0.7, 0.9, 1].map((v) => ({ y: 0.08 + v * L * (w === 'R' ? 1 : 0.86), w: [0.034, 0.042, 0.044, 0.036, 0.02, 0.002][Math.round(v * 5)] ?? 0.03, x: -0.11 * v * v, t: 0.013 * (1 - v * 0.6) })), solid, edge, { skin: k, noOcc: true }); });
  return { key: 'shadow_clone', geometry: s.finish(), rig, style: 'dual', height: 1.75, ghost: true, spirit: '#2c2142', rim: '#8450cc', dissolve: '#a35cff', tip: [0, 0, L + 0.08], gait: { lean: 1.3, swing: 0.5, swingR: 0.5, stride: 1.1 }, wind: 1.6,
    stance: { hip: [0, -0.15, 0], spine: [0.19, 0.1, 0], head: [-0.6, 0.06, 0] } };
};
export const SUMMONS: Record<string, Builder> = { spirit_guard: spiritGuard, lost_soul: lostSoul, shadow_clone: shadowClone };

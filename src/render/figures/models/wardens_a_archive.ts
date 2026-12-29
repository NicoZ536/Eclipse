/** Sigmar, der Verdunkler: schmale schwarze Säule. Der Kopf steckt unter einem Kerzenlöscher aus Eisen, quer über den Schultern trägt er ein Joch voller ausgelöschter Kerzen, in der Hand den langen Löschstab mit pendelndem Hütchen. Hinter den Schlitzen des Löschers brennt die letzte Flamme, die er keinem gönnt (sein einziges Licht). Phase 2: Das Licht darin schlägt in kaltes Violett um, und aus allen Kerzen steigt schwarzer Rauch. Im Tod fällt der Löscher ab, darunter ist ein müder alter Mann. */
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { cloth, fist, glow } from '../parts/body';
import { visage, type FaceOpt } from '../parts/face';
import { capeChains, cape, sash, skirt, skirtChains } from '../parts/gear';
import { gesture } from './bosses_gesture';
import { PI, hash, lerp, phases, pose, tuck } from './bosses_b_parts';
import { icicle, sway } from './enemies_d_glacier';
import { book, sleeve } from './npcs_parts';
import { BRASS, FROST, HIDE, HIDED, IRON, STEELD, band, crownMark, hull, ramp, raw, trunkOf } from './wardens_a_kit';
import { SIGMAR, ARCHIVE_CLIPS, ARCHIVE_MOVES, STAFF_TIP, heldCandle } from './wardens_a_archive_clips';
import { gowned } from './force_kit';

const NIGHT = cloth('#51515c', '#3a3a45', raw), NIGHTL = cloth('#6f6f7c', '#53535f', raw), LINING = cloth('#a19a94', '#827b78', raw), EDGE = cloth('#bdb6b0', undefined, { raw: true, noise: 0.15 }), HAT = { ...IRON, c: '#6a6c78', c2: '#4b4d59' } as Paint, HATL = { ...STEELD, c: '#9296a3', c2: '#747986' } as Paint, WAX: Paint = { c: '#e9dfc2', c2: '#cdbf9c', raw: true, noise: 0.08, glow: 0.2, ao: false }, WICK: Paint = { c: '#1c1822', raw: true, noise: 0, ao: false }, SMOKE: Paint = { c: '#3b3552', c2: '#7a7099', raw: true, noise: 0.1, ao: false, glow: 0.12 };
const WARM = glow('#ffc766', 1, '#ffe7ad'), CHILL = glow('#a98bff', 1, '#dccfff'), GLOVE = cloth('#8b8597', '#6c677a', raw);
const FACE: FaceOpt = { tone: '#d2bba6', deep: '#7f6a6c', warm: '#c79e8a', iris: '#59606e', nose: [1.4, 0.9, 0.7], brow: cloth('#d9d4cc', undefined, { raw: true }), browW: 1.3, browTilt: -0.8, lids: 0.95, age: 1, jaw: 0.8, cheek: 1.3, gaunt: 0.9, long: 1.05, smile: -0.1, lit: 1.42 };
/** Platz der Kerzen auf dem Joch (halbe Seite): seitlich, Höhe, Länge */ const SIDE: [number, number, number][] = [[0.29, 0.07, 0.13], [0.46, 0.1, 0.2], [0.64, 0.17, 0.15]];

/** Löschstab im Waffenrahmen: +Y zur Krümme; das Hütchen hängt an einer eigenen Kette */
function snufferStaff(s: Sculpt, k: string) {
  const o = { skin: k, noOcc: true } as const, y1 = STAFF_TIP; s.tube([[0, -0.78, 0], [0.006, 0, 0], [0, y1 - 0.42, 0]], (t) => 0.026 * (1 - 0.15 * t), HIDED, { ...o, seg: 7, steps: 6, hatch: 0 });
  s.tube([[0, y1 - 0.46, 0], [-0.02, y1 - 0.2, 0], [0.03, y1 - 0.03, 0], [0.16, y1 - 0.0, 0], [0.24, y1 - 0.12, 0], [0.22, y1 - 0.2, 0]], (t) => 0.026 * (1 - 0.35 * t), HATL, { ...o, seg: 6, steps: 14 });
  s.horn([[-0.012, y1 - 0.18, 0], [-0.09, y1 - 0.06, 0], [-0.1, y1 + 0.08, 0]], 0.022, HATL, { ...o, seg: 5, steps: 4 }); // Dochtschere
  for (const y of [-0.77, -0.12, 0.1, 0.55, y1 - 0.44]) band(s, [0, y, 0], [[-0.026, 0.026, 0.026], [-0.018, 0.041, 0.041], [0.018, 0.041, 0.041], [0.026, 0.026, 0.026]], y === -0.12 || y === 0.1 ? BRASS : HATL, k, 7, true);
}

const SKIRTED_CLIPS = gowned(ARCHIVE_CLIPS), SKIRTED = gowned(ARCHIVE_MOVES);
export function archiveWarden(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.46, legL: 0.46, ankle: 0.1, foot: 0.17, hipW: 0.09, spine: 0.19, chest: 0.22, shW: 0.2, shH: 0.2, neckH: 0.25, neck: 0.1, armU: 0.37, armL: 0.36, head: 0.25 })); rig.pos[3 * 3 + 2] = 0.02; rig.pos[4 * 3 + 2] = 0.06;
  const H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), h = rig.body.head, Y = (t: number) => H + (sh - H) * t, mid: V3 = [0, Y(0.5), 0];
  const robe = { y0: Y(0.12), y1: 0.03, r0: [0.165, 0.145] as [number, number], r1: [0.33, 0.35] as [number, number], n: 8, segs: 3 }, rc = skirtChains(rig, robe), cl = { w0: 0.25, w1: 0.44, y0: sh + 0.05, y1: 0.05, z0: -0.15, z1: -0.5, cols: 4, segs: 4 }, cc = capeChains(rig, { ...cl, stiff: 0.04, gravity: 6, drag: 2.4 });
  const ST: V3[] = [[0, Y(0.9), 0.15], [0, Y(0.4), 0.18], [0, Y(-0.3), 0.24], [0, 0.42, 0.34]]; rig.chain('stola', 'chest', ST, { stiff: 0.08, gravity: 6, drag: 3.4, pad: 0.1, radial: [0, 0, 1] });
  const yoke = rig.bone('x_joch', 'chest', [0, sh + 0.05, -0.05]), CAN: { p: V3; l: number }[] = [1, -1].flatMap((g) => SIDE.map(([x, y, l], i) => ({ p: [g * x, sh + y + 0.055, -0.07 + 0.03 * i] as V3, l: l * (g > 0 ? 1 : [1.35, 0.65, 1.25][i]!) }))), puffs = CAN.map((c, i) => rig.bone('x_rauch' + i, 'x_joch', [c.p[0], c.p[1] + c.l + 0.03, c.p[2]]));
  const base: V3 = [0, hd[1] + h * 0.32, hd[2]], cone = rig.bone('x_loescher', 'head', base), warm = rig.bone('x_warm', 'x_loescher', base), cold = rig.bone('x_kalt', 'x_loescher', base), wl = rig.at('wpnL'), stub = rig.bone('x_kerze', 'wpnL', wl);
  const w0 = rig.at('wpnR'), hook: V3 = [w0[0], w0[1] - 0.22, w0[2] + STAFF_TIP - 0.2]; rig.chain('huetchen', 'wpnR', [hook, [hook[0], hook[1] - 0.1, hook[2]], [hook[0], hook[1] - 0.42, hook[2]]], { stiff: 0.0, gravity: 13, drag: 1.4, pad: 0.03, collide: false });
  const s = new Sculpt(rig, detail), sk: Skin = ['hips', 'spine', 'chest'];

  // ---- Leib und Robe: eine Säule mit scharfen Falten, vorn eine helle Stola mit dem Dienstzeichen
  const T = [[-0.1, 0.15, 0.13, 0.135], [0.15, 0.155, 0.135, 0.13], [0.45, 0.165, 0.135, 0.13], [0.75, 0.2, 0.15, 0.15], [0.94, 0.19, 0.12, 0.135], [1.06, 0.12, 0.09, 0.1], [1.2, 0.07, 0.07, 0.07]] as const, trunk = trunkOf(Y, T); hull(s, Y, T, NIGHT, sk, { seg: 16, folds: 0.3 });
  skirt(s, rc, NIGHT, { ...robe, folds: 0.8, foldN: 11, nu: 40, nv: 9, hem: EDGE });
  band(s, [0, Y(0.14), 0], [[-0.045, 0.15, 0.13], [-0.035, 0.185, 0.165], [0.035, 0.185, 0.165], [0.045, 0.15, 0.13]], HIDED, ['hips', 'spine'], 14);
  sash(s, 'stola', LINING, { pts: ST, w0: 0.07, w1: 0.105, nu: 4, nv: 10, wear: 0.08, hem: EDGE, edge: EDGE, emblem: (f, q) => { crownMark(s, f, [0.5, 0.84], [0.3, 0.075], BRASS, q, [0, 0.8, 0], 0.016); for (const v of [0.34, 0.44, 0.54, 0.64]) s.crack((a, b) => f(1 - a, b), [[0.22, v], [0.5, v + 0.008], [v > 0.5 ? 0.6 : 0.78, v]], 0.008, WICK, { skin: q, side: 1, lift: 0.012 }); } });
  s.plate((u, v) => { const a = lerp(-0.5, 0.5, u); return trunk(a, lerp(0.98, 0.76, v), 0.03); }, HATL, { skin: 'chest', trimPaint: BRASS, nu: 4, nv: 2, trim: 0.16, from: mid, thick: 0.02 }); crownMark(s, (u, v) => trunk(lerp(-0.42, 0.42, u), lerp(0.98, 0.76, v), 0.055), [0.5, 0.62], [0.34, 0.5], BRASS, 'chest', mid, 0.014);
  // Schlüsselbund und das Buch, das er selbst nie gelesen hat
  book(s, [0.2, H - 0.14, 0.13], [0.08, 0.12, 0.036], HIDE, 'hips', { rot: [0, 0.95, -0.08], clasp: BRASS }); s.tube([[0.18, H + 0.04, 0.12], [0.21, H - 0.03, 0.15]], 0.01, HIDED, { skin: 'hips', seg: 4, steps: 1 });
  s.tube(Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * 2 * PI; return [-0.2 + Math.sin(a) * 0.045, H - 0.03 + Math.cos(a) * 0.045, 0.13]; }), 0.009, HATL, { skin: 'hips', seg: 4, steps: 8, caps: false, noOcc: true }); for (const [x, l] of [[-0.03, 0.15], [0, 0.19], [0.03, 0.13]] as const) { s.tube([[-0.2 + x, H - 0.07, 0.13], [-0.2 + x * 1.7, H - 0.07 - l, 0.135]], 0.01, HATL, { skin: 'hips', seg: 4, steps: 1, noOcc: true }); s.tube([[-0.2 + x * 1.7, H - 0.06 - l, 0.135], [-0.17 + x * 1.7, H - 0.06 - l, 0.135]], 0.012, HATL, { skin: 'hips', seg: 4, steps: 1, noOcc: true }); }
  cape(s, cc, NIGHTL, { ...cl, hem: EDGE, wear: 0.13, folds: 1.5, nu: 20, nv: 12, wrap: 0.16 });
  s.cloth((u, v) => { const a = lerp(-2.75, 2.75, u), c = Math.cos(a), r = lerp(0.11, 0.31, v ** 0.8); return [Math.sin(a) * r, sh + 0.15 - 0.17 * v - 0.03 * v * Math.max(0, c), -0.01 - (c - 0.05) * r * -0.66]; }, NIGHT, { skin: ['chest', 'neck'], nu: 18, nv: 4, from: [0, sh - 0.2, 0], thick: 0.016, hem: EDGE, hemW: 0.1, shade: (u) => 0.95 + 0.14 * Math.sin(u * 40) });
  s.both(() => { sleeve(s, NIGHT, { r0: 0.088, r1: 0.075, to: 0.93, bell: 0.5, folds: 1.3, cuff: EDGE, cuffLen: 0.05, cuffR: 0.004, lining: LINING }); fist(s, GLOVE, { size: 1.55 }); });

  // Dunkel zwischen Kapuze und Löschhut: Von hinten sähe man sonst durch den Spalt
  s.plug(() => s.ball([hd[0], hd[1] + h * 0.22, hd[2]], [0.15, 0.2, 0.14], NIGHT, { skin: 'head', seg: 10, rows: 7 }));

  // ---- Joch: geschwungener Eisenbalken, sechs Kerzen, keine brennt
  s.keep(() => {
    const J: Skin = 'x_joch'; s.tube([-0.7, -0.46, -0.24, 0, 0.24, 0.46, 0.7].map((x): V3 => [x, sh + 0.035 + 0.27 * Math.abs(x) ** 2.2, -0.1 + 0.08 * Math.abs(x)]), (t) => 0.036 - 0.01 * Math.abs(t - 0.5), HAT, { skin: J, seg: 7, steps: 16 }); s.both(() => { s.tube([[0.69, sh + 0.155, -0.045], [0.78, sh + 0.2, -0.04], [0.8, sh + 0.28, -0.04], [0.74, sh + 0.3, -0.04]], (t) => 0.024 * (1 - 0.5 * t), HATL, { skin: 'x_joch', seg: 5, steps: 7 }); s.tube([[0.2, sh + 0.05, -0.07], [0.17, sh - 0.12, 0.08], [0.13, Y(0.62), 0.14]], 0.02, HAT, { skin: ['x_joch', 'chest'], seg: 5, steps: 5 }); });
    CAN.forEach(({ p, l }, i) => { const r = 0.05 + 0.012 * hash(i + 2), [x, y, z] = p; s.loft([[-0.055, 0.025], [-0.03, 0.045], [0, 0.088], [0.012, 0.09], [0.012, 0.05]].map(([d, q]) => ({ p: [x, y + d!, z] as V3, r: q! })), HATL, { skin: J, seg: 9, flat: true, crease: 35, noOcc: true });
      s.loft([[0, 1.12], [0.3, 1], [0.86, 0.98], [1, 1.1], [1.02, 0.7], [0.96, 0.3]].map(([t, q]) => ({ p: [x + 0.012 * Math.sin(i * 2) * t!, y + l * t!, z] as V3, r: r * q! })), WAX, { skin: J, seg: 8, flat: true, caps: 'end', crease: 45, hatch: 0, noOcc: true });
      for (let k = 0; k < 3; k++) { const a = k * 2.2 + i, q = r * 1.06, d = l * (0.45 + 0.75 * hash(k + i * 3)); s.horn([[x + Math.sin(a) * q * 0.8, y + l, z + Math.cos(a) * q * 0.8], [x + Math.sin(a) * q, y + l - d * 0.5, z + Math.cos(a) * q], [x + Math.sin(a) * q * 1.12, y + l - d, z + Math.cos(a) * q * 1.12]], 0.02, WAX, { skin: J, seg: 5, steps: 3, taper: 3.2, noOcc: true }); }
      s.tube([[x, y + l * 0.95, z], [x + 0.008, y + l + 0.035, z], [x + 0.022, y + l + 0.055, z]], 0.008, WICK, { skin: J, seg: 4, steps: 2, noOcc: true });
      if (i % 2) icicle(s, [x + 0.02, y - 0.02, z + 0.05], [x + 0.03, y - 0.2 - 0.06 * hash(i), z + 0.06], 0.024, FROST, J); });
  });

  // ---- Kopf: müdes Gesicht mit geschlossenen Augen, darüber der Kerzenlöscher
  visage(s, FACE); s.ball([0, hd[1] + h * 0.6, hd[2] - 0.02], [h * 0.38, h * 0.44, h * 0.44], cloth('#cfc9c0', '#b1aaa4', { raw: true, noise: 0.15 }), { skin: 'head', seg: 10, rows: 6 });
  for (let i = 0; i < 9; i++) { const a = 1.3 + (i / 8) * (2 * PI - 2.6), x = Math.sin(a), z = Math.cos(a), q = h * 0.38; s.horn([[x * q, hd[1] + h * 0.6, hd[2] + z * q], [x * (q + 0.02), hd[1] + h * 0.35, hd[2] + z * (q + 0.02)], [x * q * 1.02, hd[1] + h * (0.08 - 0.12 * hash(i)), hd[2] + z * q * 1.02]], 0.028, cloth('#d6d1c8', undefined, { raw: true }), { skin: 'head', seg: 4, steps: 3, flat: 0.6, taper: 1.8, noOcc: true }); }
  s.keep(() => {
    s.at([0, hd[1] - h * 0.04, hd[2] + 0.01], [0.04, 0, -0.05], 1, () => { const L = 'x_loescher', prof: [number, number][] = [[0, 0.33], [0.018, 0.35], [0.045, 0.342], [0.07, 0.3], [0.2, 0.24], [0.36, 0.165], [0.5, 0.105], [0.6, 0.07], [0.63, 0.05]];
      s.loft(prof.map(([y, r]) => ({ p: [0.02 * (y / 0.6) ** 2, y, -0.03 * (y / 0.6) ** 2] as V3, r })), HAT, { skin: L, seg: 18, flat: true, crease: 30, hatch: 1.3, caps: 'end', inner: true }); s.loft([[0.002, 0.325], [0.1, 0.27], [0.3, 0.18]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), WICK, { inner: 'only', skin: L, seg: 14, flat: true, noOcc: true, line: false });
      for (const [y, r] of [[0.075, 0.302], [0.355, 0.17], [0.585, 0.078]] as const) band(s, [0.02 * (y / 0.6) ** 2, y, -0.03 * (y / 0.6) ** 2], [[-0.016, r, r], [-0.01, r + 0.018, r + 0.018], [0.012, r + 0.012, r + 0.012], [0.018, r - 0.006, r - 0.006]], y > 0.5 ? BRASS : HATL, L, 16);
      s.tube(Array.from({ length: 11 }, (_, i): V3 => { const a = (i / 10) * 2 * PI; return [0.022 + Math.sin(a) * 0.07, 0.7 - Math.cos(a) * 0.07, -0.032]; }), 0.017, HATL, { skin: L, seg: 5, steps: 12, caps: false, noOcc: true });
      // Schlitze: vorn zwei breite wie Augen, ringsum schmale
      for (const [k, p] of [['x_warm', WARM], ['x_kalt', CHILL]] as const) for (const [a, w, y0, y1] of [[0.3, 0.09, 0.13, 0.27], [-0.3, 0.09, 0.13, 0.27], [0.95, 0.045, 0.14, 0.3], [-0.95, 0.045, 0.14, 0.3], [0, 0.03, 0.16, 0.33], [1.75, 0.04, 0.14, 0.3], [-1.75, 0.04, 0.14, 0.3], [2.6, 0.04, 0.14, 0.3], [-2.6, 0.04, 0.14, 0.3]] as const) s.crack((u, v) => { const y = lerp(y0, y1, v), r = lerp(0.268, 0.19, (y - 0.13) / 0.17), b = a + (u - 0.5) * 0.5; return [Math.sin(b) * r + 0.006, y, Math.cos(b) * r]; }, [[0.5, 0], [0.5, 0.35], [0.5, 0.7], [0.5, 1]], w * 0.36, p, { skin: k, from: [0, 0.2, 0], lift: 0.012, even: true });
      for (const [a, l] of [[0.7, 0.1], [-0.15, 0.14], [-1.1, 0.09], [2.2, 0.12]] as const) icicle(s, [Math.sin(a) * 0.335, 0.01, Math.cos(a) * 0.335], [Math.sin(a) * 0.34, 0.0 - l, Math.cos(a) * 0.34], 0.022, FROST, L); });
  });

  // ---- Löschstab, Hütchen, Kerze in der Linken, Rauch
  s.weapon('R', (k) => snufferStaff(s, k)); s.keep(() => s.tube([hook, [hook[0], hook[1] - 0.1, hook[2]]], 0.012, HATL, { skin: 'huetchen0', seg: 4, steps: 1, noOcc: true }));
  s.keep(() => {
    s.at([hook[0], hook[1] - 0.09, hook[2]], [0, 0, 0], 1, () => { const k = 'huetchen1'; s.loft([[0, 0.02], [-0.02, 0.04], [-0.12, 0.075], [-0.25, 0.135], [-0.27, 0.155], [-0.285, 0.15]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), HATL, { skin: k, seg: 12, flat: true, caps: 'start', crease: 30, noOcc: true }); s.loft([[-0.284, 0.148], [-0.06, 0.03]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), WICK, { skin: k, seg: 10, flat: true, noOcc: true, line: false, inner: 'only', caps: 'end' }); band(s, [0, -0.14, 0], [[-0.012, 0.083, 0.083], [0, 0.1, 0.1], [0.012, 0.08, 0.08]], BRASS, k, 10); });
    s.at(wl, [PI / 2, 0, 0], 1, () => { s.loft([[-0.12, 1.1], [0.1, 1], [0.13, 1.12], [0.135, 0.6]].map(([y, q]) => ({ p: [0, y!, 0] as V3, r: 0.055 * q! })), WAX, { skin: 'x_kerze', seg: 8, flat: true, caps: true, noOcc: true, hatch: 0 }); s.horn([[0.05, 0.12, 0], [0.065, 0.04, 0], [0.06, -0.08, 0]], 0.02, WAX, { skin: 'x_kerze', seg: 5, steps: 3, noOcc: true }); });
    CAN.forEach(({ p, l }, i) => { const g = i % 2 ? -1 : 1, y0 = p[1] + l + 0.03, big = 0.75 + 0.5 * hash(i + 5), w = (t: number): V3 => [p[0] + 0.12 * g * Math.sin(t * 6.2 + i) * (0.15 + t) + 0.1 * Math.sign(p[0]) * t, y0 + t * 0.95 * big, p[2] - 0.32 * t * t + 0.06 * Math.cos(t * 5 + i) * t]; s.loft(Array.from({ length: 11 }, (_, j) => { const t = j / 10, r = 0.105 * Math.sin(PI * (0.05 + 0.93 * t ** 0.75)) ** 0.9 * (1 + 0.25 * Math.sin(t * 15 + i)); return { p: w(t), r: [r, r * 0.6] as [number, number] }; }), SMOKE, { skin: 'x_rauch' + i, seg: 6, caps: true, crease: 75, noOcc: true, hatch: 0 }); });
  });

  const lag = sway(30, 3.2, 0.16), yq = new THREE.Quaternion(), ye = new THREE.Euler(), yokeB = rig.id('x_joch');
  const extra = (c: ExtraCtx) => {
    const S = c.S, p = phases(c), w = lag(c), fresh = c.act === 'phase', t = c.t; pose(S, yoke, 0, 0, 0, w.x * 0.5, w.y * 0.5, w.z * 0.7);
    // Löscher: sitzt leicht wackelnd auf dem Kopf; im Taumeln verrutscht er, im Tod kippt er herunter
    const slip = c.clip === 'stagger' ? ramp(c.u, 0.05, 0.3) : 0, fall = c.clip === 'death' ? ramp(c.u, 0.46, 0.62) : 0;
    S.follow(cone); if (fall > 0) { const f = c.u < 0.46 ? 0 : (c.u - 0.46) / 0.3, x = Math.min(1, f); S.p[cone]!.x -= 0.5 * x; S.p[cone]!.z += 0.24 * x; S.p[cone]!.y = Math.max(0.2, S.p[cone]!.y + 0.25 * x - 1.9 * x * x); S.q[cone]!.multiply(yq.setFromEuler(ye.set(0.5 * x, 0, 1.75 * x))); } else pose(S, cone, 0.03 * slip, -0.02 * slip, 0.03 * slip, w.x * 0.8 + 0.2 * slip, 0, w.z * 0.9 - 0.34 * slip + 0.012 * Math.sin(t * 1.4));
    const cool = c.phase < 2 ? 0 : fresh ? ramp(c.at, 1.4, 1.6) : 1, out = c.clip === 'death' ? 1 - ramp(c.u, 0.3, 0.5) : 1; for (const [b, k] of [[warm, 1 - cool], [cold, cool]] as const) { S.follow(b); if (k * out < 0.5) tuck(S, b, cone); else S.s[b] = 1; }
    // Rauch: quillt aus den Dochten, jeder Schwaden im eigenen Takt
    const hot = c.phase < 2 ? 0 : (fresh ? ramp(c.at, 1.45, 2.3) * 1.2 : p.a) * out; for (let i = 0; i < puffs.length; i++) { const f = 0.82 + 0.18 * Math.sin(t * (1.3 + 0.13 * i) + i * 1.9), k = hot * f; if (k < 0.05) { tuck(S, puffs[i]!, yokeB); continue; } S.follow(puffs[i]!); pose(S, puffs[i]!, 0, 0, 0, -c.P[C.chest]! * 0.6 - 0.14 * Math.sin(t * 0.9 + i) - 0.35 * c.speed, 0.5 * Math.sin(t * 0.7 + i * 2), 0.12 * Math.sin(t * 1.1 + i), k); }
    if (heldCandle(c.act, c.u)) { S.follow(stub); S.s[stub] = 1; } else tuck(S, stub, B.wpnL);
  };
  // Ruhe: steht fast reglos; dann dreht sich der Löscher langsam zur Seite, oder er drückt mit zwei Fingern einen Docht auf dem Joch aus
  const life = (c: ExtraCtx) => {
    const P = c.P, t = c.t; if (c.clip) return; const w = Math.min(1, c.speed * 3), b = Math.sin(t * 1.1); P[C.chest]! += -0.02 * b + 0.05 * w; P[C.hip + 1]! += 0.012 * b; P[C.hip]! += 0.015 * Math.sin(t * 0.5) * (1 - w); P[C.head]! += 0.02 * Math.sin(t * 1.1 - 0.8); P[C.L + 1]! += 0.02 * b; P[C.hipR]! += 0.08 * w; P[C.R + 1]! += 0.015 * b;
    if (c.phase > 1) { const k = 1 - 0.6 * w, a = t * 3.1, z = Math.sin(t * 0.8), n = Math.tanh(z * 6); P[C.hip + 1]! -= 0.05 * k; P[C.spine]! += 0.12 * k; P[C.chest]! += 0.1 * k + 0.03 * Math.sin(a); P[C.chest + 1]! += 0.12 * n * k; P[C.head]! -= 0.1 * k; P[C.head + 1]! += 0.4 * n * k; P[C.head + 2]! += 0.1 * Math.sin(t * 1.7) * k; P[C.L]! -= 0.1 * k; P[C.L + 1]! += (0.3 + 0.06 * Math.sin(a * 1.6)) * k; P[C.L + 2]! += 0.3 * k; } // tastet mit der freien Hand voraus und fährt bei jedem Lichtschein herum
    const g = gesture(c, 6.5, 3), q = g.k; if (g.n % 2) { P[C.head + 1]! += 0.9 * Math.sin(g.u * PI * 1.5) * q; P[C.chest + 1]! += 0.2 * Math.sin(g.u * PI * 1.5) * q; P[C.head + 2]! += 0.16 * q; }
    else { P[C.L]! += 0.26 * q; P[C.L + 1]! += (0.98 + 0.03 * Math.sin(g.u * 40)) * q; P[C.L + 2]! -= 0.28 * q; P[C.head + 1]! += 0.5 * q; P[C.head + 2]! += 0.1 * q; P[C.head]! -= 0.1 * q; }
  };
  return {
    key: 'archive_warden', geometry: s.finish(), rig, style: 'staff', height: 2.35, size: 1.02, bound: 3.2, tip: [0, 0, STAFF_TIP], extra, life, clips: SKIRTED_CLIPS, moves: SKIRTED, dissolve: '#8f7fd0', wind: 1.5, opts: { grip2: 0.4, wide: 0.02, toeOut: 0.1, reach: STAFF_TIP },
    veil: (act, u) => (act === 'sm_glide' ? (u < 1 ? 1 - ramp(u, 0.55, 0.96) : ramp(u, 1.05, 2.3)) : 1),
    stance: SIGMAR,
    gait: { swing: 0.06, swingR: 0.03, sway: 0.25, bob: 0.15, stride: 0.55, lean: 1.4, lift: 0.3 },
  };
}

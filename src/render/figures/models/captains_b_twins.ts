/** Hanno, der Doppelgänger: schlank und elegant, links hell wie ein Spiegel, rechts nachtblau, mit Dreispitz, großer Feder und langen Frackschößen. Die linke Gesichtshälfte ist eine Spiegelmaske. Das Kettenglied hat er in zwei Hälften gebogen: Eine schützt am Degen die Hand, die andere fasst die Spiegelscherbe in der Linken. In der zweiten Phase springt die Maske, und Scherben kreisen hinter seinen Schultern. */
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, curve, type Paint } from '../core/sculpt';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { boot, cloth, fist, foreFrame, hairCap, leather, lock, metal } from '../parts/body';
import { limbPaint, visage, type FaceOpt } from '../parts/face';
import { chainSkin, skirtChains } from '../parts/gear';
import { gripHand } from '../parts/grip';
import { gesture } from './bosses_gesture';
import { PI, lerp, pose, tuck, type Fn } from './bosses_b_parts';
import { sleeve, trouser } from './npcs_parts';
import { shard } from './enemies_d_glacier';
import { DUTY, DUTYL, change, drawTrunk, duty, halfLink, hanging, ramp, raw, ring, rollWeapon, size, trunkOf, type Row } from './captains_b_kit';
import { TWINS_CLIPS, TWINS_MOVES, shardsAt } from './captains_b_twins_clips';

const NIGHT = cloth('#66649a', '#4c4b78', raw), NIGHTD = cloth('#434168', '#353352', raw), PALE = cloth('#c3cbdc', '#9aa4bc', { ...raw, noise: 0.16 }), PALED = cloth('#8b94ad', '#727b96', raw), IVORY = cloth('#efe8d6', '#d3cab4', { raw: true, noise: 0.1 }), LILA = cloth('#a68fc4', '#8571a4', raw), HIDE = leather('#3d3a4c', '#302d3d', raw), STEEL = metal('#c5d0dc', '#98a5b5', { ...raw, metal: 0.5 }), SILVER = metal('#b9c0cc', '#8f97a6', { ...raw, metal: 0.5 });
/** Spiegelglas: kühl, mit eigenem Schein */ const GLASS: Paint = { c: '#dcecf5', c2: '#8ea9cc', raw: true, noise: 0.05, glow: 0.4, ao: false, metal: 0.4 }, GLASSD: Paint = { c: '#8fa8cc', c2: '#c6dced', raw: true, noise: 0.05, glow: 0.25, ao: false, metal: 0.4 }, CRACK: Paint = { c: '#2a2744', noise: 0, ao: false, raw: true };
const HAIR = cloth('#5c4a4e', '#46383e', { raw: true, noise: 0.12 });
const FACE: FaceOpt = { tone: '#dbb49a', deep: '#86605a', warm: '#cf8c78', iris: '#6a5c94', nose: [1.15, 0.8, 0.2], brow: HAIR, browW: 1.0, browTilt: 1.1, lids: 0.35, age: 0.3, jaw: 0.9, cheek: 1.4, gaunt: 0.4, long: 1.08, smile: 0.7, lips: '#a8635f', lit: 1.42 };
/** Degenspitze */ const TIP = 1.24; /** Scherben im Kranz */ const N = 7;

/** Spiegelbild: dasselbe Modell samt Netz und Bewegungen, aber ohne Schatten; die Phase liest es bei seinem Vorbild ab */

export function capTwins(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.51, legL: 0.52, ankle: 0.09, foot: 0.19, hipW: 0.105, spine: 0.17, chest: 0.21, shW: 0.21, shH: 0.205, neckH: 0.255, neck: 0.1, armU: 0.33, armL: 0.33, head: 0.265 })); rig.pos[3 * 3 + 2] = -0.01; rig.pos[4 * 3 + 2] = 0.02;
  const H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), h = rig.body.head, Y = (t: number) => H + (sh - H) * t, HC: V3 = [0, hd[1] + h * 0.5, hd[2]];
  // Zwei Schöße, jeder mit eigenen Ketten; hinten lang und spitz, zur Seite hin kurz
  const back = { y0: Y(0.14), y1: 0.2, r0: [0.18, 0.16] as [number, number], r1: [0.44, 0.66] as [number, number], n: 4, segs: 3, stiff: 0.05, gravity: 6.5, drag: 3, pad: 0.05 }, sl = { ...back, az: [1.05, PI - 0.06] as [number, number], name: 'schossl' }, sr = { ...back, az: [PI + 0.06, 2 * PI - 1.05] as [number, number], name: 'schossr' }, nl = skirtChains(rig, sl), nr = skirtChains(rig, sr);
  const FP: V3[] = [[0.12, HC[1] + h * 0.52, HC[2] + 0.02], [0.16, HC[1] + h * 1.12, HC[2] - 0.16], [0.13, HC[1] + h * 1.18, HC[2] - 0.42], [0.08, HC[1] + h * 0.66, HC[2] - 0.66]]; rig.chain('feder', 'head', FP, { stiff: 0.16, gravity: 2, drag: 3, collide: false });
  const WL = rig.at('wpnL'), spiegel = rig.bone('x_spiegel', 'wpnL', WL), riss = rig.bone('x_riss', 'head', [0.05, HC[1], HC[2] + h * 0.4]), hinten: V3 = [0, sh + 0.02, -0.34], kranz = Array.from({ length: N }, (_, i) => rig.bone('x_scherbe' + i, 'chest', hinten)), fahne = rig.bone('x_kragen', 'chest', [0, sh + 0.06, -0.06]);
  const s = new Sculpt(rig, detail), mid: V3 = [0, Y(0.5), 0], half = (fn: (a0: number, a1: number, p: Paint, d: Paint, sd: 1 | -1) => void) => { fn(0, PI, PALE, PALED, 1); fn(PI, 2 * PI, NIGHT, NIGHTD, -1); };

  // ---- Leib: Weste mit Knopfreihe, Spitzenjabot
  const T: Row[] = [[-0.2, 0.15, 0.135, 0.145], [0, 0.178, 0.148, 0.165], [0.24, 0.142, 0.122, 0.122], [0.45, 0.158, 0.146, 0.138], [0.68, 0.196, 0.176, 0.165], [0.88, 0.216, 0.142, 0.16], [1.0, 0.168, 0.102, 0.13], [1.1, 0.098, 0.086, 0.094]], trunk = trunkOf(Y, T); drawTrunk(s, Y, T, LILA, 0.12);
  for (let i = 0; i < 5; i++) s.ball(trunk(0.02, 0.2 + i * 0.12, 0.012), [0.017, 0.017, 0.012], SILVER, { skin: ['chest', 'spine'], seg: 6, rows: 3, noOcc: true });
  for (let i = 0; i < 3; i++) s.cloth((u, v) => { const x = u * 2 - 1, q = trunk(x * (0.24 + 0.07 * i), lerp(1.04 - i * 0.1, 0.84 - i * 0.12, v), 0.03 + 0.03 * v + 0.012 * Math.sin(u * 19)); return [q[0], q[1] - 0.02 * Math.cos(u * 19) * v, q[2]]; }, IVORY, { skin: ['chest', 'neck'], nu: 9, nv: 2, from: mid, thick: 0.012, crease: 60, hatch: 0.05 });
  // Frack: jede Hälfte in ihrer Farbe, vorn weit ausgeschnitten
  half((a0, a1, p, d, sd) => { const open = (v: number) => lerp(0.42, 1.15, v ** 1.6), f: Fn = (u, v) => { const o = open(v), x = sd > 0 ? lerp(o, PI - 0.004, u) : lerp(PI + 0.004, 2 * PI - o, u); return trunk(x, lerp(1.05, 0.12, v), 0.026); }; void a0; void a1;
    s.cloth(f, p, { skin: ['chest', 'spine', 'hips'], nu: 12, nv: 7, from: mid, thick: 0.022, crease: 55, hatch: 0.1, shade: (u, v) => 1 + 0.1 * Math.sin(u * 20) * v });
    s.cloth((u, v) => { const w = 0.34 * Math.sin(Math.min(1, v * 1.2 + 0.12) * PI) ** 0.7, a = open(v * 0.7) - 0.04 + u * w, q = trunk(sd > 0 ? a : 2 * PI - a, lerp(1.06, 0.36, v), 0.045 + 0.028 * u); return q; }, sd > 0 ? SILVER : NIGHTD, { skin: ['chest', 'spine'], nu: 3, nv: 7, from: mid, thick: 0.018, crease: 50, hatch: 0.3 });
    const sh1 = sd > 0 ? sl : sr, sk = chainSkin(rig, sd > 0 ? nl : nr) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[], tail: Fn = (u, v) => { const a = lerp(sh1.az[0], sh1.az[1], u), b = sd > 0 ? u : 1 - u, l = v * (0.36 + 0.62 * b ** 1.2 - 0.16 * Math.max(0, b - 0.86) / 0.14), k = l ** 0.85, f1 = 1 + 0.06 * v * Math.sin(b * 11); return [Math.sin(a) * lerp(sh1.r0[0], sh1.r1[0], k) * f1 + sd * 0.09 * v * b, lerp(sh1.y0, sh1.y1, l), Math.cos(a) * lerp(sh1.r0[1], sh1.r1[1], k) * f1]; };
    s.cloth(tail, p, { skin: (x, y, z, u, v) => { const b = sd > 0 ? u : 1 - u; return sk(x, y, z, u, v * (0.36 + 0.62 * b ** 1.2)); }, nu: 12, nv: 9, from: [0, 0.8, 0], thick: 0.022, crease: 60, edge: d, edgeW: 0.06, hem: sd > 0 ? SILVER : LILA, hemW: 0.05, hatch: 0.05, shade: (u, v) => 1 + 0.18 * v * Math.sin(u * 11) }); });
  ring(s, [0, Y(0.16), 0], [[-0.03, 0.155], [-0.024, 0.186], [0.024, 0.184], [0.03, 0.155]], HIDE, ['hips', 'spine'], { seg: 14, k: 0.88 });
  // hoher Fächerkragen, hinter dem Kopf aufgestellt
  half((_a, _b, p, _d, sd) => s.cloth((u, v) => { const a = sd > 0 ? lerp(0.95, PI, u) : lerp(PI, 2 * PI - 0.95, u), b = 0.5 - 0.5 * Math.cos(a), r = lerp(0.1, 0.25, v ** 0.9); return [Math.sin(a) * r * 1.2, sh + 0.06 + v * (0.05 + 0.27 * b ** 1.5) - 0.02 * Math.cos(a * 9) * v, -0.01 + Math.cos(a) * r - 0.05 * b * v]; }, p, { skin: 'x_kragen', nu: 9, nv: 4, from: [0, sh + 0.1, 0.02], thick: 0.02, crease: 50, hem: sd > 0 ? SILVER : LILA, hemW: 0.12, inner: 0.7 }));
  // Rest des Dienstpanzers: Brustkragen und eine einzelne Schulterkachel rechts
  s.right(() => { const a = rig.at('armL'), k = (g: number, y: number): Fn => (u, v) => { const x = u * 2 - 1, e = lerp(1.3, -0.28, v), r = 0.13 + g; return [a[0] - 0.02 + Math.cos(e) * r * (1.08 - 0.24 * x * x), a[1] + y + Math.sin(e) * 0.11, x * 0.14 * (1 - 0.12 * Math.abs(e))]; }; duty(s, k(0.01, 0.015), () => ['shL', 0.7, 'armL', 0.3], [a[0] - 0.05, a[1] - 0.06, 0], { nu: 5, nv: 4, inner: true, c: [0.5, 0.5], r: [0.17, 0.2] }); for (let i = 0; i < 9; i++) { const q = k(0.02, 0.0)((i + 0.5) / 9, 1); s.tube([q, [q[0] + 0.012, q[1] - 0.09, q[2]]], 0.0125, SILVER, { skin: 'armL', seg: 4, steps: 1, noOcc: true }); } });
  s.both((sd) => { if (sd < 0) return; const a = rig.at('armL'); s.ball([a[0] + 0.0, a[1] + 0.04, 0], [0.125, 0.085, 0.13], SILVER, { skin: ['shL', 'armL'], seg: 10, rows: 5 }); for (let i = 0; i < 13; i++) { const b = (i / 13) * 2 * PI, x = a[0] + 0.02 + Math.sin(b) * 0.12, z = Math.cos(b) * 0.13; s.tube([[x, a[1] + 0.03, z], [x + 0.02 * Math.sin(b), a[1] - 0.09, z * 1.06]], 0.0135, IVORY, { skin: 'armL', seg: 4, steps: 1, noOcc: true }); } });

  // ---- Beine: links hell, rechts dunkel, hohe Stulpenstiefel
  s.both((sd) => { trouser(s, sd > 0 ? PALED : NIGHTD, { r: 0.94, baggy: 0, to: 0.62 }); boot(s, HIDE, { size: 1.36, shaft: 0.9, sole: DUTYL, toe: 0.06, heel: 1 }); const k = rig.at('shinL'); ring(s, [k[0], k[1] - 0.02, -0.006], [[-0.09, 0.09], [-0.08, 0.104], [0.05, 0.142], [0.06, 0.118]], sd > 0 ? SILVER : LILA, 'shinL', { seg: 10, k: 1.05 }); });
  // ---- Arme: enge Ärmel mit weitem Aufschlag und Spitze; nur links ein weißer Handschuh
  s.both((sd) => { sleeve(s, sd > 0 ? PALE : NIGHT, { r0: 0.085, r1: 0.064, to: 0.84, puff: 0.08, folds: 1.1, lining: NIGHTD }); fist(s, sd > 0 ? IVORY : limbPaint(FACE), { size: 1.45 }); foreFrame(s, () => { const L = rig.body.armL; s.loft([[-0.42, 0.066], [-0.45, 0.108], [-0.68, 0.088], [-0.7, 0.066]].map(([t, r]) => ({ p: [0, L * t!, 0] as V3, r: r! })), sd > 0 ? SILVER : LILA, { skin: 'foreL', seg: 10, crease: 40, noOcc: true }); s.loft([[-0.66, 0.05], [-0.74, 0.09], [-0.86, 0.112], [-0.85, 0.06]].map(([t, r]) => ({ p: [0, L * t!, 0] as V3, r: r!, f: (a: number) => 1 + 0.12 * Math.sin(a * 7) })), IVORY, { skin: 'foreL', seg: 14, crease: 60, noOcc: true }); }); });

  // ---- Kopf: spitzes Gesicht, Bärtchen, Spiegelmaske über der linken Hälfte
  visage(s, FACE); hairCap(s, HAIR, { r: 1.07, front: 0.08, back: 0.92 });
  for (const m of [1, -1]) lock(s, HAIR, [[m * 0.06 * h, HC[1] - h * 0.2, HC[2] + h * 0.53], [m * 0.2 * h, HC[1] - h * 0.2, HC[2] + h * 0.52], [m * 0.34 * h, HC[1] - h * 0.08, HC[2] + h * 0.48]], 0.018, { steps: 4, root: 0.8 }); s.horn([[0, HC[1] - h * 0.4, HC[2] + h * 0.46], [0, HC[1] - h * 0.56, HC[2] + h * 0.5], [0, HC[1] - h * 0.72, HC[2] + h * 0.5]], 0.026, HAIR, { skin: 'head', seg: 5, steps: 3, noOcc: true });
  { const pts: V3[] = [[0, HC[1] - h * 0.3, HC[2] - h * 0.46], [0.015, sh + 0.1, -0.15], [-0.01, sh - 0.14, -0.2]]; for (const x of [-0.02, 0.02]) lock(s, HAIR, pts.map((q, i) => [q[0] + x * (1 + i), q[1], q[2]] as V3), 0.034, { steps: 5, skin: ['head', 'chest'] }); for (const m of [1, -1]) s.horn([[0, sh + 0.13, -0.16], [m * 0.06, sh + 0.16, -0.2], [m * 0.1, sh + 0.08, -0.2]], 0.036, LILA, { skin: ['head', 'chest'], seg: 5, steps: 4, taper: 3, flat: 0.5 }); }
  s.keep(() => {
    const mask: Fn = (u, v) => { const x = lerp(-0.03, 1, u), y = lerp(0.46, -0.44, v), w = v > 0.55 ? 1 - 0.5 * ((v - 0.55) / 0.45) ** 1.5 : 1, a = x * 1.28 * w; return [Math.sin(a) * h * 0.415, HC[1] + y * h, HC[2] + Math.cos(a) * h * (0.45 + 0.08 * Math.exp(-((x / 0.18) ** 2)) * Math.sin(v * PI)) + 0.014]; };
    s.plate(mask, GLASS, { skin: 'head', trimPaint: SILVER, nu: 6, nv: 7, trim: 0.08, from: HC, thick: 0.02, noOcc: true, inner: true, crease: 24 }); s.tube([0.36, 0.5, 0.64, 0.78].map((u, i): V3 => { const q = mask(u, 0.43 + 0.02 * Math.sin(i * PI / 3) * -1); return [q[0] * 1.02, q[1], q[2] + 0.018]; }), 0.0155, CRACK, { skin: 'head', seg: 5, steps: 5, noOcc: true, line: false });
    for (const l of [[[0.1, 0.1], [0.32, 0.22], [0.4, 0.4], [0.62, 0.55], [0.7, 0.92]], [[0.4, 0.4], [0.2, 0.56], [0.24, 0.8]], [[0.32, 0.22], [0.62, 0.2], [0.94, 0.3]]] as [number, number][][]) s.crack(mask, l, 0.013, CRACK, { skin: 'x_riss', from: HC, lift: 0.03, even: true });
  });
  // Dreispitz, leicht schief; Feder schwingt nach hinten
  s.keep(() => {
    s.at([0, HC[1] + h * 0.3, HC[2] - 0.01], [-0.1, 0, -0.12], 1, () => { const o = { skin: 'head' } as const, brim: Fn = (u, v) => { const a = u * 2 * PI, c3 = Math.cos(a * 1.5) ** 2, r = lerp(h * 0.44, h * (0.72 + 0.36 * c3), v); return [Math.sin(a) * r * 1.02, h * (0.02 + 0.52 * (1 - c3) ** 1.1 * v ** 1.2 + 0.1 * v), Math.cos(a) * r * 1.1]; };
      s.cloth(brim, NIGHT, { ...o, nu: 30, nv: 4, side: -1, thick: 0.02, crease: 60, hem: SILVER, hemW: 0.16, inner: 0.75, hatch: 0.15 }); s.loft([[-0.05, 0.47], [0.1, 0.47], [0.3, 0.42], [0.4, 0.28], [0.43, 0.03]].map(([y, r]) => ({ p: [0, y! * h, 0] as V3, r: [r! * h, r! * h * 1.12] as [number, number] })), NIGHT, { ...o, seg: 13, flat: true, caps: 'end', crease: 50, hatch: 1.3 }); s.loft([[-0.02, 0.475], [0, 0.505], [0.1, 0.505], [0.12, 0.475]].map(([y, r]) => ({ p: [0, y! * h, 0] as V3, r: [r! * h, r! * h * 1.12] as [number, number] })), LILA, { ...o, seg: 13, flat: true, crease: 30, noOcc: true }); });
    { const fk = chainSkin(rig, ['feder']) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[]; s.cloth((u, v) => { const q = curve(FP, v), x = u * 2 - 1, w = 0.105 * Math.sin(Math.min(1, v * 0.95 + 0.06) * PI) ** 0.6 * (1 + 0.18 * Math.sin(v * 46)); return [q[0] + x * w, q[1] - 0.05 * x * x - Math.abs(x) * 0.02, q[2]]; }, IVORY, { skin: (_x, _y, _z, _u, v) => fk(0, 0, 0, 0.5, v), nu: 4, nv: 14, from: [0, HC[1], HC[2] - 0.3], thick: 0.02, crease: 70, hem: LILA, hemW: 0.16, inner: 0.7, noOcc: true, hatch: 1.0 }); s.tube(FP, (t) => 0.016 * (1.1 - t), SILVER, { skin: (_x, _y, z) => fk(0, 0, 0, 0.5, Math.min(1, Math.max(0, (FP[0]![2] - z) / (FP[0]![2] - FP[3]![2])))), seg: 4, steps: 8, noOcc: true }); }
  });

  // ---- Degen: lange, schmale Klinge; die Gliedhälfte ist der Handbügel
  s.weapon('R', (k) => { const o = { skin: k, noOcc: true } as const; s.loft([[-0.11, 0.022], [-0.09, 0.032], [0.06, 0.03], [0.07, 0.024]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), HIDE, { ...o, seg: 7, caps: true, crease: 32, hatch: 1.4 }); s.ball([0, -0.135, 0], 0.042, SILVER, { ...o, seg: 8, rows: 5 }); s.loft([[0.065, 0.03], [0.075, 0.1], [0.095, 0.106], [0.12, 0.04]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), SILVER, { ...o, seg: 11, flat: true, caps: true, crease: 28 }); s.at([0.035, -0.03, 0], [0, 0, 0], 1, () => halfLink(s, 0.1, 0.125, 0.021, k));
    s.tube([[0, 0.09, -0.17], [0, 0.1, 0], [0, 0.09, 0.17]], (t) => 0.014 + 0.008 * Math.abs(t * 2 - 1), SILVER, { ...o, seg: 5, steps: 6 }); s.blade([{ y: 0.12, w: 0.036, t: 0.022 }, { y: 0.5, w: 0.031, t: 0.018 }, { y: 1.0, w: 0.023, t: 0.013 }, { y: TIP, w: 0.002, t: 0.004 }], STEEL, SILVER, o); });
  // ---- Spiegelscherbe: Fläche zeigt nach vorn, die andere Gliedhälfte umfasst sie
  s.keep(() => {
    s.at([WL[0], WL[1], WL[2]], [0, 0, 0], 1, () => { const o = { skin: 'x_spiegel', noOcc: true } as const, poly: [number, number][] = [[-0.02, 0.34], [0.1, 0.26], [0.17, 0.1], [0.15, -0.1], [0.05, -0.27], [-0.07, -0.18], [-0.12, 0.0], [-0.1, 0.2]]; const slab = (z: number, g: number, p: Paint, side: 1 | -1, edge = false) => s.later(() => { const part = s.begin({ ...o, crease: 12 }), c = s.vert([0.02, 0.02, z + side * 0.022], p, 'x_spiegel', 0.5, 0.5, 1.15), r = poly.map(([x, y], i) => s.vert([x * g, y * g, z], p, 'x_spiegel', i % 2, i / 8, i % 3 ? 1 : 0.8)); r.forEach((a, i) => { const b = r[(i + 1) % r.length]!; if (side > 0) s.tri(c, b, a); else s.tri(c, a, b); }); void edge; s.end(part); }); slab(0.075, 0.94, GLASS, 1); slab(0.03, 1.0, SILVER, -1);
      s.later(() => { const part = s.begin({ ...o, crease: 15 }), a = poly.map(([x, y]) => s.vert([x * 0.94, y * 0.94, 0.075], SILVER, 'x_spiegel')), b = poly.map(([x, y]) => s.vert([x * 1.04, y * 1.03, 0.045], SILVER, 'x_spiegel')), d = poly.map(([x, y]) => s.vert([x, y, 0.03], SILVER, 'x_spiegel')); for (let i = 0; i < poly.length; i++) { const j = (i + 1) % poly.length; s.quad(a[i]!, a[j]!, b[j]!, b[i]!); s.quad(b[i]!, b[j]!, d[j]!, d[i]!); } s.end(part); });
      s.at([0.055, 0.0, 0.055], [0, 0, 0.1], 1, () => halfLink(s, 0.14, 0.27, 0.027, 'x_spiegel', 0.07)); s.tube([[0, 0.1, 0.03], [0, 0.06, -0.03], [0, -0.06, -0.03], [0, -0.1, 0.03]], 0.018, HIDE, { ...o, seg: 5, steps: 6 }); });
  });
  // ---- Scherbenkranz der zweiten Phase, jede Scherbe um ihren eigenen Knochen gezeichnet
  s.keep(() => {
    kranz.forEach((_, i) => { const p = rig.at('x_scherbe' + i), l = 0.36 + 0.1 * (i % 3); shard(s, [p[0], p[1] - l * 0.4, p[2]], [0.06 * (i % 2 ? 1 : -1), 1, 0], l, [0.075, 0.028], i % 2 ? GLASSD : GLASS, 'x_scherbe' + i, { seed: i * 3 + 1, sides: 5, tip: 0.35 }); });
  });

  const roll = rollWeapon(), hang = hanging(120, 9), at = new THREE.Vector3(), up = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'); void hang;
  const extra = (c: ExtraCtx) => {
    const S = c.S, image = Number.isFinite(c.sig), two = image ? c.sig === 2 : c.phase > 1, ch = (a: number, l: number) => (image ? +two : change(c, a, l)); roll(c, [-0.5, 0.9, 0.1]);
    S.follow(spiegel); // Scherbe steht aufrecht vor der Faust, zeigt dorthin, wohin die Hand weist
    { const q = S.q[B.wpnL]!; at.set(0, 0, 1).applyQuaternion(q); const yaw = Math.atan2(at.x, at.z), pitch = -Math.asin(Math.max(-1, Math.min(1, at.y))); up.setFromEuler(e.set(pitch * 0.8, yaw, 0.12)); S.q[spiegel]!.slerp(up, 0.85); }
    size(S, riss, ch(1.0, 0.1), B.head);
    // Kranz: steigt aus den Schultern auf und kreist; beim Wurf fliegen die Scherben fort und kehren zurück
    const g = ch(1.25, 0.55), dead = c.clip === 'death' ? ramp(c.u, 0.25, 0.6) : 0, out = shardsAt(c.clip, c.act, c.u); for (let i = 0; i < N; i++) { const id = kranz[i]!, a = (i / N) * 2 * PI + c.clock * 0.5, r = (0.5 + 0.04 * Math.sin(c.clock * 2 + i)) * g; if (g < 0.03 || out > 0.94) { tuck(S, id, B.chest); continue; }
      S.follow(id); pose(S, id, Math.sin(a) * r, Math.cos(a) * r * 0.95 + 0.12 * g, -0.02, 0.15, 0.3 * Math.sin(c.clock + i), -a, g * (1 - out)); if (out > 0) { S.p[id]!.x += Math.sin(a) * out * 0.9; S.p[id]!.z += out * 1.8; } if (dead > 0) { S.p[id]!.y = lerp(S.p[id]!.y, 0.04, dead * dead); S.p[id]!.x += Math.sin(a) * 0.4 * dead; S.p[id]!.z += Math.cos(a) * 0.3 * dead; S.q[id]!.slerp(up.setFromEuler(e.set(PI / 2, a, 0)), dead); } }
    S.follow(fahne);
  };
  const life = (c: ExtraCtx) => {
    const P = c.P, t = c.clock; if (c.clip) return; const w = Math.min(1, c.speed * 3), b = Math.sin(t * 1.8); P[C.chest]! += -0.02 * b; P[C.R + 1]! += 0.015 * b; P[C.hip + 1]! += 0.012 * Math.sin(t * 3.6) * (1 - w); P[C.dR]! += 0.06 * Math.sin(t * 1.4); P[C.dR + 1]! += 0.05 * Math.sin(t * 2.1); P[C.hipR + 2]! += 0.02 * b * (1 - w);
    if (Number.isFinite(c.sig)) return; const g = gesture(c, 5.6, 2.2), q = g.k; if (g.n % 3 === 0) { P[C.L]! -= 0.2 * q; P[C.L + 1]! += 0.4 * q; P[C.L + 2]! += 0.02 * q; P[C.dL]! -= 0.3 * q; P[C.dL + 2]! -= 1.6 * q; P[C.head + 1]! += 0.3 * q; P[C.head + 2]! += 0.22 * Math.sin(g.u * PI * 2) * q; } // bewundert sich in der Scherbe
    else if (g.n % 3 === 1) { const a = g.u * PI * 4; P[C.dR]! += 0.5 * Math.sin(a) * q; P[C.dR + 1]! += 0.5 * Math.cos(a) * q; P[C.R + 1]! += 0.14 * q; } // malt mit der Degenspitze zwei Kreise
    else { P[C.L]! -= 0.02 * q; P[C.L + 1]! += 0.86 * q; P[C.L + 2]! -= 0.1 * q; P[C.head]! += 0.24 * q; P[C.spine]! += 0.12 * q; P[C.chest]! += 0.08 * q; } // tippt an den Hut
  };
  gripHand(s, 'R', { c: '#5d5b94', noise: 0.05 }, 1.21); gripHand(s, 'L', { c: '#aab2c8', noise: 0.05 }, 1.21); // Töne der Modelldatei
  return {
    key: 'cap_twins', geometry: s.finish(), rig, style: 'sword', height: 2.2, size: 1.04, bound: 3, tip: [0, 0, TIP], extra, life, clips: TWINS_CLIPS, moves: TWINS_MOVES, dissolve: '#cfe0f2', wind: 1.1, opts: { grip2: -0.2, wide: 0.02, toeOut: 0.3 },
    stance: { hip: [0, -0.05, -0.02], hipR: [0.0, 0.26, 0], spine: [-0.02, 0.08, 0.02], chest: [-0.05, 0.05, 0.02], head: [0.04, -0.28, -0.05], R: [0.02, -0.4, 0.66], dR: [-0.26, 0.24, 0.92], L: [0.6, -0.34, 0.0], dL: [0.1, 0.35, 0.93], two: 0, fR: [0.0, 0, 0.2, 0, 0.35], fL: [0.0, 0, -0.16, 0, 0.85] },
    gait: { swing: 0.14, swingR: 0.05, sway: 0.9, bob: 0.8, stride: 1.05, lean: 0.8, lift: 1.05 },
  };
}
void DUTY; void size;

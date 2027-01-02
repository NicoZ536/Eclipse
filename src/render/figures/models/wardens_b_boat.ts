/** Hakon, der Harpunier: sehniger alter Seemann im ockergelben Ölzeug, Südwester mit langem Nackenschirm, dicke Taue quer über der Brust, auf dem Rücken ein Netz mit gläsernen Schwimmern. Die Harpune hängt an der Leine, die er in der Linken aufgeschossen hält. In der zweiten Phase reißt es ihm den Hut weg, und die Gischt friert an ihm und an der Harpune fest. */
import { turning } from '../anim/turning';
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, curve, type Skin } from '../core/sculpt';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { boot, cloth, fist, glow, hairCap, leather, lock, metal } from '../parts/body';
import { shapeOf, visage, type FaceOpt } from '../parts/face';
import { chainSkin, skirtChains } from '../parts/gear';
import { coatCaps } from './bosses_d_kit';
import { gesture } from './bosses_gesture';
import { PI, lerp, pose, tuck, type Fn } from './bosses_b_parts';
import { beard, sleeve, trouser } from './npcs_parts';
import { icicle, shard, sway } from './enemies_d_glacier';
import { ICE, Strand, change, coil, cord, drawTrunk, hanging, ramp, raw, ring, size, trunkOf, type Row } from './wardens_b_kit';
import { HAKON, BOAT_CLIPS, BOAT_MOVES, SUNK, away, netHeld, slideOf } from './wardens_b_boat_clips';
const angle = turning();

const OIL = cloth('#b8964a', '#9a7a3e', { ...raw, noise: 0.2 }), OILD = cloth('#87693a', '#6d5534', raw), OILL = cloth('#d6bd7a', undefined, raw), WOOL = cloth('#50737c', '#3d5a65', raw), WOOLL = cloth('#8fabae', undefined, raw), HIDE = leather('#6b5648', '#4e4039', raw), ROPE = leather('#c3aa7c', '#a08558', { ...raw, noise: 0.35 }), WOOD = leather('#9a7a58', '#755a42', { ...raw, noise: 0.35 }), STEEL = metal('#9fb0bb', '#74848f', { ...raw, metal: 0.45 }), STEELD = metal('#5f707c', '#475560', { ...raw, metal: 0.35 }), BRASS = metal('#a88f5c', '#806a44', { ...raw, metal: 0.45 });
const HAIR = cloth('#c4c1b4', '#a19f98', { raw: true, noise: 0.14 }), GLASS = glow('#58cfd0', 0.8, '#b4f0ea'), GLASSD = glow('#3f8f94', 0.35, '#79c4c2'), NET = leather('#8a8f7a', '#6d7364', raw);
const FACE: FaceOpt = { tone: '#c0927a', deep: '#74504a', warm: '#c88068', iris: '#5d8b98', nose: [1.35, 1.0, 0.9], brow: HAIR, browW: 1.6, browTilt: 0.5, lids: 0.55, age: 1, jaw: 1.05, cheek: 1.5, gaunt: 1, long: 1.06, smile: -0.4, lit: 1.42 };
/** Harpunenspitze und Ring am Schaftende */ const TIP = 1.42, BUTT = -0.86, LINE = 11;

/** Harpune im Waffenrahmen */
function harpoon(s: Sculpt, k: string) {
  const o = { skin: k, noOcc: true } as const;
  s.tube([[0, BUTT, 0], [0.01, -0.2, 0.004], [-0.006, 0.4, 0], [0, 0.72, 0]], (t) => 0.034 * (1 - 0.12 * t) * (1 + 0.05 * Math.sin(t * 23)), WOOD, { ...o, seg: 7, steps: 9, hatch: 0 });
  s.tube([[0, 0.6, 0], [0, 0.9, 0], [0, 1.14, 0]], (t) => 0.03 - 0.01 * t, STEELD, { ...o, seg: 6, steps: 3 });
  for (const [a, b, r, p] of [[0.56, 0.72, 0.048, STEELD], [-0.14, 0.14, 0.044, ROPE], [0.3, 0.4, 0.044, ROPE], [BUTT, BUTT + 0.07, 0.046, STEELD]] as const) s.loft([[a - 0.01, r * 0.7], [a, r], [b, r], [b + 0.01, r * 0.7]].map(([y, q]) => ({ p: [0, y!, 0] as V3, r: q! })), p, { ...o, seg: 7, crease: 30, caps: true, hatch: 1.3 });
  s.tube(Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * 2 * PI; return [Math.sin(a) * 0.05, BUTT - 0.05 + Math.cos(a) * 0.05, 0]; }), 0.014, STEEL, { ...o, seg: 5, steps: 9, caps: false });
  // Blatt: breite Spitze, zwei lange Widerhaken in der Fläche, ein kurzer quer dazu
  s.blade([{ y: 1.04, w: 0.03, t: 0.026 }, { y: 1.12, w: 0.1, t: 0.03 }, { y: 1.24, w: 0.075, t: 0.024 }, { y: TIP, w: 0.003, t: 0.006 }], STEELD, STEEL, o);
  for (const m of [1, -1]) s.horn([[m * 0.05, 1.17, 0], [m * 0.13, 1.08, 0], [m * 0.17, 0.96, 0], [m * 0.2, 0.82, 0]], 0.036, STEEL, { ...o, seg: 5, steps: 5, flat: 0.55, taper: 1.7 });
  s.horn([[0, 1.1, 0.02], [0, 1.02, 0.09], [0, 0.93, 0.12]], 0.024, STEEL, { ...o, seg: 5, steps: 3 });
  for (const y of [0.62, 0.66, 0.7]) s.tube(Array.from({ length: 7 }, (_, i): V3 => { const a = (i / 6) * 2 * PI; return [Math.sin(a) * 0.05, y + 0.012 * Math.sin(a), Math.cos(a) * 0.05]; }), 0.012, ROPE, { ...o, seg: 4, steps: 7, caps: false });
}

export function boatWarden(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.47, legL: 0.46, ankle: 0.1, foot: 0.2, hipW: 0.125, spine: 0.18, chest: 0.24, shW: 0.265, shH: 0.22, neckH: 0.26, neck: 0.09, armU: 0.4, armL: 0.41, head: 0.28 })); rig.pos[3 * 3 + 2] = 0.03; rig.pos[4 * 3 + 2] = 0.08;
  const H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), h = rig.body.head, Y = (t: number) => H + (sh - H) * t, HC: V3 = [0, hd[1] + h * 0.5, hd[2]];
  const coat = { y0: Y(0.12), y1: 0.42, r0: [0.285, 0.25] as [number, number], r1: [0.51, 0.5] as [number, number], az: [0.5, 2 * PI - 0.5] as [number, number], n: 7, segs: 2, name: 'schoss' }, cn = skirtChains(rig, { ...coat, stiff: 0.07, gravity: 7, drag: 3, pad: 0.17 });
  const NT: V3[][] = [0, 1].map((i) => [[0.3 - i * 0.24, sh + 0.02, -0.24], [0.36 - i * 0.3, sh - 0.36, -0.36], [0.38 - i * 0.32, sh - 0.76, -0.36]] as V3[]); NT.forEach((p, i) => rig.chain('netz' + i, 'chest', p, { stiff: 0.07, gravity: 12, drag: 5.5, pad: 0.1, radial: [0.2, 0, -1], ...(i ? { side: 'netz0' } : {}) }));
  rig.chain('bart', 'head', [0.1, -0.35, -0.8, -1.25].map((y, i): V3 => [0, hd[1] + h * y, hd[2] + h * (0.62 + 0.06 * i)]), { hair: true, stiff: 0.12, gravity: 7, drag: 3, pad: 0.03, radial: [0, 0, 1], onto: 'chest' }); // hängt nur im Netz der Modelldatei
  const W = rig.at('wpnR'), harp = rig.bone('x_harpune', 'wpnR', W), WL = rig.at('wpnL'), bund = rig.bone('x_bund', 'wpnL', WL), haar = rig.bone('x_haar', 'head', [0, hd[1] + h * 0.5, hd[2]]), hut = rig.bone('x_hut', 'head', [0, hd[1] + h * 0.75, hd[2]]), wurf = rig.bone('x_wurfnetz', 'wpnL', WL), LG = 0.13, L0: V3 = [0, 1.2, 0.8], leine = Array.from({ length: LINE }, (_, i) => rig.bone('x_leine' + i, 'chest', [L0[0], L0[1], L0[2] + i * LG]));
  const HOSTS: [string, V3][] = [['chest', [-0.26, sh + 0.12, 0]], ['chest', [0.26, sh + 0.12, 0]], ['x_harpune', [W[0], W[1], W[2] + 1.0]], ['head', [0, hd[1] - 0.02, hd[2] + 0.12]], ['shinL', rig.at('shinL')], ['shinR', rig.at('shinR')], ['chest', [0, Y(0.6), -0.24]]], eis = HOSTS.map(([k, p], i) => rig.bone('x_eis' + i, k, p));
  const s = new Sculpt(rig, detail), mid: V3 = [0, Y(0.5), 0];

  // ---- Leib: hagerer Mann im Wollpullover
  const T: Row[] = [[-0.2, 0.19, 0.16, 0.18], [0, 0.23, 0.19, 0.2], [0.22, 0.205, 0.17, 0.17], [0.45, 0.225, 0.19, 0.185], [0.7, 0.275, 0.215, 0.215], [0.88, 0.28, 0.18, 0.2], [1.0, 0.21, 0.13, 0.16], [1.1, 0.12, 0.105, 0.115]], trunk = trunkOf(Y, T);
  drawTrunk(s, Y, T, WOOL, 0.26); s.loft([[1.0, 0.15, 0.125], [1.08, 0.125, 0.125], [1.24, 0.1, 0.105], [1.27, 0.085, 0.09]].map(([t, x, z]) => ({ p: [0, Y(t!), 0.02 + (t! - 1) * 0.12] as V3, r: [x!, z!] as [number, number], f: (a: number) => 1 + 0.03 * Math.sin(a * 14) })), WOOLL, { skin: ['chest', 'neck'], seg: 12, flat: true, crease: 50, hatch: 0 });
  for (const t of [0.62, 0.5]) s.cloth((u, v) => trunk(lerp(-0.62, 0.62, u), t + 0.05 * (0.5 - v) + 0.018 * (Math.abs(((u * 7) % 1) * 2 - 1) - 0.5), 0.012), WOOLL, { skin: ['chest', 'spine'], nu: 12, nv: 1, from: mid, thick: 0.004, noOcc: true, line: false });

  // ---- Ölmantel: vorn offen, breiter Kragenlatz auf den Schultern, Schöße mit geflicktem Saum
  const open = (v: number) => lerp(0.42, 0.66, v), shell: Fn = (u, v) => trunk(lerp(open(v), 2 * PI - open(v), u), lerp(1.04, 0.08, v), 0.035 + 0.012 * v);
  s.cloth(shell, OIL, { skin: ['chest', 'spine', 'hips'], nu: 20, nv: 6, from: mid, thick: 0.026, crease: 55, edge: OILD, edgeW: 0.035, hatch: 0.1, shade: (u, v) => 1 + 0.12 * Math.sin(u * 30) * v });
  const ck = chainSkin(rig, cn) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[], tail: Fn = (u, v) => { const a = lerp(coat.az[0], coat.az[1], u), f = 1 + 0.06 * v * (Math.sin(a * 8) * 0.6 + Math.sin(a * 5 + 1) * 0.4); return [Math.sin(a) * lerp(coat.r0[0], coat.r1[0], v ** 0.8) * f, lerp(coat.y0, coat.y1, v) + 0.03 * Math.sin(a * 2 + 0.6) * v, Math.cos(a) * lerp(coat.r0[1], coat.r1[1], v ** 0.8) * f]; };
  s.cloth(tail, OIL, { skin: ck, nu: 24, nv: 6, from: [0, 0.7, 0], thick: 0.024, crease: 60, edge: OILD, edgeW: 0.03, hem: OILD, hemW: 0.1, hatch: 0.05, shade: (u, v) => 1 + 0.22 * v * Math.sin(lerp(coat.az[0], coat.az[1], u) * 8) });
  s.cloth((u, v) => { const q = tail(lerp(0.72, 0.86, u), lerp(0.42, 0.74, v)); return [q[0] * 1.03, q[1], q[2] * 1.03]; }, OILL, { skin: (_x, _y, _z, u, v) => ck(0, 0, 0, lerp(0.72, 0.86, u), lerp(0.42, 0.74, v)), nu: 3, nv: 2, from: [0, 0.7, 0], thick: 0.01, hatch: 1.2, noOcc: true });
  const yoke: Fn = (u, v) => { const a = lerp(0.36, 2 * PI - 0.36, u), sa = Math.sin(a), ca = Math.cos(a), k = Math.sin(v * PI * 0.5), back = 0.5 - 0.5 * ca; return [sa * lerp(0.13, 0.385, k), lerp(sh + 0.13, sh - 0.12 - 0.16 * back, v ** 1.9) + 0.015 * Math.sin(a * 7) * v, 0.015 + ca * lerp(0.13, 0.25, k) - 0.03 * back * v]; };
  s.cloth(yoke, OIL, { skin: ['chest', 'shL', 'shR'], nu: 22, nv: 5, from: [0, sh - 0.25, 0], thick: 0.028, crease: 55, hem: OILD, hemW: 0.09, edge: OILD, edgeW: 0.03, hatch: 0.1, shade: (u, v) => 1.04 + 0.12 * v * Math.sin(u * 40) });
  s.cloth((u, v) => { const a = lerp(0.5, 2 * PI - 0.5, u), b = 0.5 - 0.5 * Math.cos(a), r = lerp(0.125, 0.19, v); return [Math.sin(a) * r, sh + 0.1 + v * (0.1 + 0.05 * b), 0.02 + Math.cos(a) * r - 0.02 * b]; }, OILD, { skin: ['chest', 'neck'], nu: 14, nv: 2, from: [0, sh + 0.1, 0.02], thick: 0.022, hem: OIL, hemW: 0.3, crease: 50 });
  for (const t of [0.86, 0.6, 0.34]) { const a = open(1 - t) + 0.02, p = trunk(a, t, 0.06), q = trunk(-a, t, 0.06); s.tube([[p[0] * 0.9, p[1] - 0.012, p[2]], [p[0] + 0.05, p[1], p[2] - 0.02]], 0.017, WOOD, { skin: ['chest', 'spine'], seg: 5, steps: 2, noOcc: true }); s.tube([[q[0] - 0.05, q[1], q[2] - 0.01], [q[0] * 0.75, q[1] - 0.02, q[2] + 0.02]], 0.01, ROPE, { skin: ['chest', 'spine'], seg: 4, steps: 2, noOcc: true }); } // Knebel
  ring(s, [0, Y(0.13), 0.0], [[-0.04, 0.255], [-0.03, 0.285], [0.03, 0.285], [0.04, 0.255]], HIDE, ['hips', 'spine'], { seg: 16, k: 0.88 }); s.plate((u, v) => [(u - 0.5) * 0.12, Y(0.13) + (0.5 - v) * 0.1, 0.268], BRASS, { skin: ['hips', 'spine'], nu: 2, nv: 2, trim: 0.22, from: [0, H, 0], thick: 0.02 });

  // ---- Taue über der Brust: drei Windungen von der rechten Schulter zur linken Hüfte
  for (let i = 0; i < 3; i++) { const n = 18; s.tube(Array.from({ length: n + 1 }, (_, j): V3 => { const a = (j / n) * 2 * PI, sa = Math.sin(a), t = 0.56 - 0.47 * sa + 0.02 * Math.sin(a * 3 + i), g = 0.085 + 0.012 * (i % 2), q = trunk(a, Math.min(1.04, t), g), sx = sa < -0.75 ? 0.055 * (-sa - 0.75) * 4 : 0; return [q[0] + (i - 1) * 0.055 * (sa < 0 ? 0.9 : 0.3) + sx * 0.5, q[1] + (i - 1) * -0.05 * Math.max(0, 1 - Math.abs(sa)) - (i - 1) * 0.045 * Math.max(0, sa) + Math.max(0, -sa) ** 3 * 0.09, q[2] * 1.02]; }), (t) => 0.037 * (1 + 0.1 * Math.sin(t * 74)), ROPE, { skin: ['chest', 'spine', 'hips'], seg: 6, steps: 34, caps: false, hatch: 0.9, crease: 60 }); }

  // ---- Beine: hohe Seestiefel mit umgeschlagenem Schaft
  s.both((sd) => { trouser(s, WOOL, { r: 1.2, baggy: 0.04, to: 0.72 }); boot(s, HIDE, { size: 1.72, shaft: 0.92, sole: STEELD, toe: 0.06 }); const a = rig.at('shinL'); ring(s, [a[0], a[1], -0.008], sd > 0 ? [[-0.15, 0.1], [-0.14, 0.13], [0.0, 0.145], [0.012, 0.115]] : [[-0.06, 0.1], [-0.05, 0.128], [0.02, 0.138], [0.03, 0.11]], OILD, 'shinL', { seg: 9, k: 1.05 }); });

  // ---- Arme: Ölärmel mit Stulpe, Fäustlinge aus Wolle
  s.both((sd) => { sleeve(s, OIL, { r0: 0.115, r1: 0.088, to: 0.88, puff: 0.1, folds: 1.4, cuff: OILD, cuffLen: 0.12, cuffR: 0.02, lining: OILD }); fist(s, sd > 0 ? WOOLL : HIDE, { size: 1.75 }); });

  // ---- Kopf: hageres Gesicht, Bart vom Wind verfilzt
  visage(s, FACE); hairCap(s, HAIR, { r: 1.08, back: 0.95 }); beard(s, HAIR, shapeOf(FACE), { len: h * 0.95, n: 7, rows: 3, w: 0.8, r: 0.042, wide: 1.4, fork: 0.5, moustache: 1.15 });
  for (const [a, l, u] of [[1.9, 0.26, -0.2], [2.5, 0.3, -0.25], [3.1, 0.34, -0.22], [3.8, 0.3, -0.25], [4.4, 0.26, -0.2], [2.2, 0.3, 0.3], [3.5, 0.32, 0.32], [1.3, 0.24, 0.4], [4.9, 0.26, 0.4], [2.9, 0.3, 0.5], [0.4, 0.2, 0.55], [5.9, 0.18, 0.5]] as const) { const x = Math.sin(a), z = Math.cos(a); lock(s, HAIR, [[x * h * 0.34, HC[1] + u * h, HC[2] + z * h * 0.4], [x * h * 0.62, HC[1] + (u + 0.02) * h, HC[2] + z * h * 0.7], [x * (h * 0.6 + l * 0.4), HC[1] + u * h - l * 0.45, HC[2] + z * (h * 0.7 + l * 0.35)]], 0.042, { skin: u > 0 ? 'x_haar' : 'head', steps: 4, flat: 0.55 }); }
  // Südwester: vorn schmal aufgebogen, hinten lang über den Nacken
  s.at([0, hd[1] + h * 0.7, hd[2]], [-0.16, 0, 0.05], 1, () => { const o = { skin: 'x_hut' } as const, r0 = h * 0.47, brim: Fn = (u, v) => { const a = u * 2 * PI, b = 0.5 - 0.5 * Math.cos(a), f = Math.max(0, Math.cos(a)) ** 2, r = lerp(r0, h * (0.76 + 0.78 * b ** 1.5) * (1 + 0.03 * Math.sin(a * 5)), v); return [Math.sin(a) * r * 0.96, h * (0.03 + 0.14 * f - 0.42 * b ** 1.2) * v ** 1.5, Math.cos(a) * r]; };
    s.cloth(brim, OIL, { ...o, nu: 24, nv: 4, side: -1, thick: 0.02, crease: 60, hatch: 0.15, hem: OILD, hemW: 0.12, shade: (u, v) => 0.92 + 0.14 * v + 0.05 * Math.sin(u * 38) });
    s.loft([[-0.14, 0.5], [0.14, 0.5], [0.32, 0.43], [0.46, 0.28], [0.52, 0.1], [0.53, 0.02]].map(([y, r]) => ({ p: [0, y! * h, -0.01] as V3, r: [r! * h, r! * h * 1.06] as [number, number], f: (a: number) => 1 + 0.035 * Math.abs(Math.sin(a * 3)) })), OIL, { ...o, seg: 14, caps: 'end', crease: 50, hatch: 1.3 }); s.loft([[-0.12, 0.5], [-0.11, 0.53], [0.12, 0.525], [0.13, 0.49]].map(([y, r]) => ({ p: [0, y! * h, -0.01] as V3, r: [r! * h, r! * h * 1.06] as [number, number] })), OILD, { ...o, seg: 14, crease: 30, noOcc: true });
    for (let k = 0; k < 6; k++) { const a = (k / 6) * 2 * PI; s.tube([0.2, 0.36, 0.48, 0.54].map((y, i): V3 => { const r = [0.5, 0.42, 0.26, 0.02][i]! * h; return [Math.sin(a) * r, y * h, Math.cos(a) * r * 1.06 - 0.01]; }), 0.009, OILL, { ...o, seg: 4, steps: 4, noOcc: true, line: false }); } });

  // ---- Netz über der linken Schulter, gläserne Schwimmer darin: einer groß und hell
  s.keep(() => {
    { const nk = chainSkin(rig, ['netz0', 'netz1']) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[], web: Fn = (u, v) => { const a = curve(NT[0]!, v), b = curve(NT[1]!, v), x = u * 1.7 - 0.35, bulge = Math.sin(v * PI * 0.9 + 0.2) * 0.1 * Math.sin(Math.min(1, Math.max(0, u)) * PI); return [lerp(a[0], b[0], x), a[1] - 0.05 * Math.sin(u * PI) * v, lerp(a[2], b[2], x) - bulge + 0.12 * (1 - Math.sin(u * PI)) * v]; };
      const strand = (f: (t: number) => [number, number], r: number) => s.loft(Array.from({ length: 7 }, (_, i) => { const [u, v] = f(i / 6); return { p: web(u, v), r, v }; }), NET, { skin: (_x, _y, _z, _u, v) => nk(0, 0, 0, f(v)[0], v), seg: 4, caps: true, noOcc: true });
      for (let i = 0; i < 6; i++) { strand((t) => [Math.min(1, 0.02 + i * 0.16 + t * 0.34), t], 0.0115); strand((t) => [Math.max(0, 0.98 - i * 0.16 - t * 0.34), t], 0.0115); }
      s.tube([[0.3, sh + 0.02, -0.26], [0.27, sh + 0.17, -0.12], [0.25, sh + 0.17, 0.08], [0.24, sh - 0.06, 0.27], [0.21, sh - 0.28, 0.29]], (t) => 0.05 * (1 - 0.5 * t) * (1 + 0.1 * Math.sin(t * 40)), NET, { skin: ['chest', 'shL'], seg: 6, steps: 12, hatch: 0.7 });
      for (const [u, v, r, big] of [[0.45, 0.86, 0.155, 1], [0.98, 0.72, 0.085, 0], [0.1, 0.62, 0.095, 0]] as const) { const q = web(u, v), sk: Skin = () => nk(0, 0, 0, Math.min(1, u), v), c: V3 = [q[0], q[1] - r * 0.4, q[2] - r * 0.7]; s.ball(c, r, big ? GLASS : GLASSD, { skin: sk, seg: 11, rows: 7, noOcc: true, line: false }); for (const t of [0, 1]) s.tube(Array.from({ length: 11 }, (_, i): V3 => { const a = (i / 10) * 2 * PI, x = Math.sin(a) * r * 1.05, y = Math.cos(a) * r * 1.05; return t ? [c[0] + x, c[1] + y, c[2]] : [c[0] + x * 0.1, c[1] + y, c[2] + x]; }), 0.011, NET, { skin: sk, seg: 4, steps: 11, caps: false, noOcc: true }); s.ball([c[0], c[1] + r, c[2]], [0.03, 0.028, 0.03], ROPE, { skin: sk, seg: 6, rows: 3, noOcc: true }); } }
  });

  // ---- Harpune, Leine, aufgeschossener Rest in der Linken, Wurfnetz
  s.keep(() => {
    s.weapon('R', () => harpoon(s, 'x_harpune')); cord(s, leine.map((_, i) => 'x_leine' + i), L0, LG, 0.017, ROPE);
    s.at([WL[0], WL[1] - 0.17, WL[2]], [0, 0.3, 0], 1, () => coil(s, [0.13, 0.19], 0.021, 5, ROPE, 'x_bund', { depth: 0.13, loose: 0.08 })); s.at([WL[0], WL[1] - 0.0, WL[2]], [0, 0.3, 0], 1, () => s.loft([[-0.03, 0.03], [-0.025, 0.05], [0.025, 0.05], [0.03, 0.03]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: [r!, 0.085] as [number, number] })), ROPE, { skin: 'x_bund', seg: 7, flat: true, caps: true, noOcc: true }));
    s.at([WL[0], WL[1] - 0.05, WL[2] + 0.04], [0, 0, 0], 1, () => { for (let i = 0; i < 7; i++) { const a = i * 0.9; s.tube([[0, 0.02, 0], [Math.sin(a) * 0.12, -0.12, Math.cos(a) * 0.12], [Math.sin(a + 0.6) * 0.2, -0.36, Math.cos(a + 0.6) * 0.2], [Math.sin(a + 1.4) * 0.1, -0.56, Math.cos(a + 1.4) * 0.1]], (t) => 0.026 * (1 + 0.2 * Math.sin(t * 22)), NET, { skin: 'x_wurfnetz', seg: 5, steps: 7, noOcc: true }); s.ball([Math.sin(a + 0.6) * 0.21, -0.4, Math.cos(a + 0.6) * 0.21], 0.036, STEELD, { skin: 'x_wurfnetz', seg: 5, rows: 4, noOcc: true }); } });
  });

  // ---- Eis der zweiten Phase
  s.keep(() => {
    s.both((sd) => { const k = 'x_eis' + (sd > 0 ? 1 : 0); for (const [x, z, dx, dz, l, r] of [[0.3, 0.02, 0.8, 0.1, 0.34, 0.085], [0.26, 0.13, 0.5, 0.7, 0.25, 0.07], [0.27, -0.13, 0.55, -0.7, 0.3, 0.075], [0.2, -0.02, 0.1, -0.2, 0.2, 0.06]] as const) shard(s, [x, sh + 0.04, z], [dx, 0.9, dz], l * (sd > 0 ? 0.75 : 1.15), [r, r * 0.8], ICE, k, { seed: x * 40 + z * 11 + sd, sides: 5, tip: 0.5 }); });
    s.weapon('R', () => { for (const [m, y, l] of [[1, 1.0, 0.26], [-1, 1.04, 0.32], [1, 0.84, 0.2], [-1, 0.8, 0.22]] as const) shard(s, [m * 0.03, y - 0.06, 0], [m * 0.9, 0.75, 0.1 * m], l, [0.05, 0.04], ICE, 'x_eis2', { seed: y * 9 + m, sides: 5, tip: 0.5 }); s.loft([[0.74, 0.04], [0.8, 0.066], [1.0, 0.075], [1.1, 0.045]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r!, f: (a: number) => 0.9 + 0.2 * Math.sin(a * 3 + y! * 9) })), ICE, { skin: 'x_eis2', seg: 7, caps: true, crease: 14, noOcc: true }); for (const [z, l] of [[0.05, 0.16], [-0.05, 0.12]] as const) icicle(s, [0.02, 0.9, z], [0.07 + l, 0.86, z * 1.2], 0.03, ICE, 'x_eis2'); });
    for (const [x, l] of [[-0.09, 0.16], [-0.04, 0.24], [0.02, 0.3], [0.075, 0.2], [0.11, 0.13]] as const) icicle(s, [x, hd[1] - 0.03, hd[2] + 0.15 - Math.abs(x) * 0.4], [x * 1.1, hd[1] - 0.05 - l, hd[2] + 0.2 - Math.abs(x) * 0.3], 0.03, ICE, 'x_eis3');
    s.both((sd) => { const a = rig.at('shinL'); for (let i = 0; i < 5; i++) { const b = i * 1.26 + 0.4, x = Math.sin(b), z = Math.cos(b); shard(s, [a[0] + x * 0.08, 0.1 + 0.05 * (i % 2), z * 0.09], [x, 0.9, z], 0.2 + 0.06 * (i % 3), [0.05, 0.04], ICE, sd > 0 ? 'x_eis4' : 'x_eis5', { seed: i + 2, sides: 5, tip: 0.5 }); } });
    for (const [x, y, l] of [[-0.16, 0.82, 0.3], [-0.06, 0.6, 0.34], [-0.2, 0.44, 0.24]] as const) shard(s, [x, Y(y), -0.2], [x * 1.5, 0.7, -1], l, [0.08, 0.065], ICE, 'x_eis6', { seed: x * 20 + y * 7, sides: 5, tip: 0.5 });
  });

  const hang = hanging(60, 4), line = new Strand(leine, LG, 0.03), bend = sway(40, 4, 0.12), a = new THREE.Vector3(), z = new THREE.Vector3(), turned = new THREE.Quaternion(), hosts = HOSTS.map(([k]) => rig.id(k));
  /** im eigenen Loch eingebrochen: 0..1 */ const under = (c: ExtraCtx) => (c.clip === 'stagger' && c.sig === 1 ? ramp(c.at, 0, 0.35) * (1 - ramp(c.at, 3.55, 3.95)) : 0);
  const extra = (c: ExtraCtx) => {
    const sunk = under(c); if (sunk > 0) for (const p of c.S.p) p.y -= (1.02 + 0.03 * Math.sin(c.t * 5)) * sunk;
    const S = c.S, wp = S.p[B.wpnR]!, wq = S.q[B.wpnR]!, wl = S.p[B.wpnL]!, P = line.P; z.set(0, 0, 1).applyQuaternion(wq);
    // Harpune: gleitet durch die Faust; beim Wurf fliegt sie an der Leine davon und kommt Hand über Hand zurück
    const far = away(c.act, c.clip, c.u), h0 = S.p[harp]!; S.q[harp]!.copy(wq); if (far > 0.01) { a.set(0, -0.03, 1).normalize(); S.q[harp]!.premultiply(turned.setFromUnitVectors(z, a)); z.copy(a); } /* fliegt geradeaus, auch wenn der Arm nachschwingt */ h0.copy(wp).addScaledVector(z, slideOf(c.clip, c.act, c.u) + far * 5.5); /* und biegt aus der Faust in die angekündigte Bahn ein, in der das Geschoss weiterfliegt */ if (far > 0.01) h0.x *= Math.max(0, 1 - far / 0.45); if (z.y > 0.5) h0.addScaledVector(z, Math.max(0, (0.05 - h0.y - z.y * (BUTT - 0.1)) / z.y)); if (far > 0.55) tuck(S, harp, B.chest); /* im Leib versteckt, draußen bliebe ihr Umriss als schwarzer Punkt stehen */ else S.s[harp] = 1;
    // Bund in der Linken, pendelt; Leine läuft vom Schaftende durch die Faust in den Bund
    a.copy(wl); hang(c, bund, a, 0.5); P[0]!.copy(h0).addScaledVector(z, BUTT - 0.06); if (far > 0) P[0]!.copy(wp).addScaledVector(z, Math.min(0.9, far * 5.5 + BUTT) /* den Rest zeichnet das Geschoss */); P[3]!.copy(wl); P[3]!.y -= 0.03; const d = P[0]!.distanceTo(P[3]!), sag = (far > 0 ? 0.06 : Math.max(0.12, 0.62 - 0.35 * d)) + 0.03 * Math.sin(c.t * 2.1); P[1]!.copy(P[0]!).lerp(P[3]!, 0.3); P[1]!.y -= sag; P[1]!.addScaledVector(z, far > 0 ? 0 : -0.24); P[2]!.copy(P[0]!).lerp(P[3]!, 0.75); P[2]!.y -= sag * 0.9; line.lay(S, true);
    const nk = netHeld(c.act, c.u); if (nk < 0.05) tuck(S, wurf, B.wpnL); else { hang(c, wurf, a, angle(c, 'netz', nk > 0.9 ? 0.6 : 0)); S.s[wurf] = nk; tuck(S, bund, B.wpnL); }
    size(S, haar, c.phase < 2 || (c.act === 'phase' && c.at < 1.3) ? 0 : 1, B.head);
    // Hut: der Wind nimmt ihn mit
    const t = c.phase < 2 ? 0 : (c.act === 'phase' ? c.at : c.pt) - 1.3; if (t > 1) tuck(S, hut, B.head); else if (t > 0) { pose(S, hut, 1.1 * t + 0.3 * Math.sin(t * 7), 1.7 * t - 0.5 * t * t, -2.8 * t, -5 * t, 3 * t, 4 * t, 1 - 0.8 * t * t); } else { const w = bend(c); pose(S, hut, 0, 0, 0, w.x * 0.4, 0, w.z * 0.4); }
    for (let i = 0; i < eis.length; i++) { const g = change(c, 1.35 + i * 0.08, 0.3); size(S, eis[i]!, g * (1 + 0.18 * Math.sin(g * PI)) * (i === 2 && far > 0.55 ? 0 : 1), hosts[i]!); }
  };
  // Ruhe: federt in den Knien wie auf Deck, prüft die Leine oder späht unter dem Hutrand übers Eis
  const life = (c: ExtraCtx) => {
    const P = c.P, t = c.t, sunk = under(c); if (sunk > 0) for (const [i, v] of SUNK) P[i]! += (v + (i === C.R + 1 || i === C.L + 1 ? 0.035 * Math.sin(t * 7 + i) : 0) - (i === C.L + 1 ? 0.17 : 0) - P[i]!) * sunk; if (c.clip) return; const w = Math.min(1, c.speed * 3), b = Math.sin(t * 1.6), r = Math.sin(t * 0.9) * (1 - w); P[C.chest]! += -0.035 * b; P[C.R + 1]! += 0.015 * b; P[C.hip]! += 0.035 * r; P[C.hipR + 2]! += 0.035 * r; P[C.chest + 2]! -= 0.05 * r; P[C.head + 2]! -= 0.03 * r; P[C.dR + 1]! += 0.12 * w; P[C.spine]! += 0.05 * w;
    if (c.phase > 1) { const k = 1 - 0.6 * w, a = t * 2.2, s = Math.sin(a), up = Math.max(0, s) ** 3; P[C.hip + 1]! -= 0.09 * k; P[C.hip]! += 0.07 * s * k; P[C.hipR + 2]! += 0.05 * s * k; P[C.fL + 1]! += 0.05 * up * k; P[C.fR + 1]! += 0.05 * Math.max(0, -s) ** 3 * k; P[C.head]! += 0.12 * (0.5 + 0.5 * Math.sin(t * 0.8)) * k; P[C.L]! += 0.2 * k; P[C.L + 1]! += 0.12 * k; } // verlagert das Gewicht von Fuß zu Fuß und schielt aufs Eis unter sich
    const g = gesture(c, 5, 2.4), q = g.k; if (g.n % 2) { P[C.L]! -= 0.28 * q; P[C.L + 1]! += (0.24 + 0.09 * Math.sin(g.u * 22)) * q; P[C.L + 2]! += (0.1 - 0.08 * Math.sin(g.u * 22)) * q; P[C.head]! += 0.2 * q; P[C.head + 1]! += 0.3 * q; } // holt die Leine ein Stück ein
    else { P[C.head + 1]! += 0.75 * Math.sin(g.u * PI * 2) * q; P[C.head]! -= 0.12 * q; P[C.hip + 1]! -= 0.05 * q; P[C.chest + 1]! += 0.2 * Math.sin(g.u * PI * 2) * q; }
  };
  return {
    key: 'boat_warden', geometry: s.finish(), rig, capsules: coatCaps(rig, 0.25), style: 'maul', height: 2.2, size: 1.1, bound: 3, tip: [0, 0, TIP], extra, life, sense: (a, w) => (w.state.zones.some((q) => q.look === 'warden_sunk' && q.ownerId === a.id) ? 1 : 0), clips: BOAT_CLIPS, moves: BOAT_MOVES, dissolve: '#a8e0e0', wind: 1.2, opts: { grip2: -0.42, wide: 0.06, toeOut: 0.22 },
    stance: HAKON,
    gait: { swing: 0.18, swingR: 0.06, sway: 1.2, bob: 1.1, stride: 1.05, lean: 1.1 },
  };
}

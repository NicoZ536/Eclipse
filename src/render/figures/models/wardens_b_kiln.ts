/** Egil, der Rußmann: krumm unter dem eisernen Rauchkessel, den er auf dem Rücken trägt, schwarz von Ruß, vor dem Gesicht die knochenhelle Schnabelmaske. In den Fäusten der lange Schürhaken. In der zweiten Phase fliegt der Deckel davon, die Glut schlägt offen heraus, und Risse laufen über den Kessel. */
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, curve } from '../core/sculpt';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { bone, boot, cloth, fist, foreFrame, glow, leather, metal } from '../parts/body';
import { shapeOf, visage, type FaceOpt } from '../parts/face';
import { chainSkin, hood, skirtChains } from '../parts/gear';
import { gesture } from './bosses_gesture';
import { PI, lerp, pose, tuck, type Fn } from './bosses_b_parts';
import { beard, sleeve, trouser } from './npcs_parts';
import { shard, sway } from './enemies_d_glacier';
import { change, drawTrunk, ramp, raw, ring, rollWeapon, size, store, trunkOf, wisp, type Row } from './wardens_b_kit';
import { EGIL, KILN_CLIPS, KILN_MOVES, flare, kettleOff, lidUp, maskOff, pour } from './wardens_b_kiln_clips';

const SOOT = cloth('#5a525f', '#443e4b', { ...raw, noise: 0.35 }), SOOTL = cloth('#8b7d80', undefined, raw), SOOTD = cloth('#38323e', undefined, raw), HIDE = leather('#7c5c48', '#5c443a', raw), HIDEL = leather('#a98562', '#84664c', raw), IRON = metal('#737784', '#525663', { ...raw, metal: 0.4 }), IROND = metal('#4d505d', '#393b47', { ...raw, metal: 0.3 }), IRONL = metal('#9a9eaa', '#777b88', { ...raw, metal: 0.45 }), BRASS = metal('#a98552', '#80633e', { ...raw, metal: 0.45 }), MASK = bone('#ece1c4', '#cdbf9c', { raw: true, noise: 0.08, stipple: true, glow: 0.24, ao: false }), MASKD = leather('#8c7657', '#6c5a44', raw), SACK = cloth('#a4906e', '#857454', { ...raw, noise: 0.3 });
const EMBER = glow('#ff8a2e', 0.9, '#ffbe62'), CORE = glow('#ffdd9a', 0.95), DEEP = glow('#d8601e', 0.6, '#ff9638'), VOID = { c: '#15111a', noise: 0, ao: false }, SMOKE = { c: '#7f7985', c2: '#aaa4ab', raw: true, noise: 0.05, ao: false, glow: 0.1 }, COAL = cloth('#3a3640', '#29262e', raw), HAIR = cloth('#8d8687', '#6e686c', { raw: true, noise: 0.2 });
const FACE: FaceOpt = { tone: '#b98f78', deep: '#5c423f', warm: '#b57a62', iris: '#5b5a4c', nose: [1.4, 1.3, 0.4], brow: HAIR, browW: 1.7, browTilt: -0.8, lids: 0.6, age: 1, jaw: 0.95, cheek: 1.2, gaunt: 0.7, smile: -0.3, stubble: 0.8, lit: 1.35 };
/** Spitze des Schürhakens */ const TIP = 1.44, PUFFS = 8, COALS = 5;

/** Schürhaken im Waffenrahmen: gerade Spitze, darunter der Haken nach +X */
function poker(s: Sculpt, k: string) {
  const o = { skin: k, noOcc: true } as const;
  s.tube([[0, -0.52, 0], [0.008, 0, 0], [-0.006, 0.6, 0], [0, 1.12, 0]], (t) => 0.03 - 0.004 * t, IROND, { ...o, seg: 6, steps: 8, crease: 30 });
  for (const [a, b, r, p] of [[-0.14, 0.14, 0.044, HIDE], [-0.44, -0.3, 0.042, HIDE], [0.96, 1.03, 0.046, IRONL]] as const) s.loft([[a - 0.01, r * 0.7], [a, r], [b, r], [b + 0.01, r * 0.7]].map(([y, q]) => ({ p: [0, y!, 0] as V3, r: q! })), p, { ...o, seg: 7, crease: 30, caps: true, hatch: 1.3 });
  s.tube(Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * 2 * PI; return [Math.sin(a) * 0.075, -0.58 + Math.cos(a) * 0.075, 0]; }), 0.018, IRON, { ...o, seg: 5, steps: 9, caps: false });
  s.horn([[0, 1.06, 0], [0, 1.22, 0], [0, TIP, 0]], 0.042, IRON, { ...o, seg: 5, steps: 3, taper: 2.2 }); s.horn([[0.0, 1.08, 0], [0.14, 1.12, 0], [0.24, 1.05, 0], [0.26, 0.9, 0], [0.2, 0.8, 0]], 0.04, IRON, { ...o, seg: 5, steps: 6, taper: 2.4 });
  s.horn([[0, 1.3, 0], [0, 1.4, 0], [0, TIP + 0.03, 0]], 0.03, EMBER, { ...o, seg: 5, steps: 2, line: false }); s.horn([[0.262, 0.95, 0], [0.24, 0.85, 0], [0.19, 0.775, 0]], 0.034, EMBER, { ...o, seg: 5, steps: 3, line: false });
}
/** Kesselprofil: Höhe, Halbmesser */
const POT: [number, number][] = [[-0.38, 0.14], [-0.34, 0.24], [-0.2, 0.345], [-0.02, 0.385], [0.14, 0.355], [0.26, 0.275], [0.3, 0.25]];
const potR = (y: number) => { let i = 0; while (i < POT.length - 2 && y > POT[i + 1]![0]) i++; const a = POT[i]!, b = POT[i + 1]!, t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))); return lerp(a[1], b[1], t); };
function kettle(s: Sculpt) {
  const o = { skin: 'x_kessel' } as const, at = (a: number, y: number, g = 0): V3 => { const r = potR(y) + g; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
  s.loft(POT.map(([y, r]) => ({ p: [0, y, 0] as V3, r, f: (a: number) => 1 + 0.012 * Math.sin(a * 3 + y * 7) })), IRON, { ...o, seg: 18, flat: true, caps: 'start', crease: 40, hatch: 1.3, shade: (a, v) => 0.9 + 0.12 * v + 0.05 * Math.sin(a * 5) });
  for (const [y, h, g] of [[-0.2, 0.026, 0.016], [0.12, 0.026, 0.016]] as const) { s.loft([[-h, 0], [-h * 0.8, g], [h * 0.8, g], [h, 0]].map(([d, q]) => ({ p: [0, y + d!, 0] as V3, r: potR(y + d!) + q! })), IROND, { ...o, seg: 18, flat: true, crease: 30, noOcc: true }); for (let i = 0; i < 9; i++) s.ball(at(i * 0.698 + 0.2, y, 0.02), 0.019, IRONL, { ...o, seg: 5, rows: 3, noOcc: true }); }
  s.tube(Array.from({ length: 19 }, (_, i): V3 => { const a = (i / 18) * 2 * PI; return [Math.sin(a) * 0.262, 0.3, Math.cos(a) * 0.262]; }), 0.03, IRONL, { ...o, seg: 5, steps: 18, caps: false, noOcc: true });
  // Glutfläche im Hals und Feuerklappe hinten mit drei Stäben
  s.loft([[0.2, 0.25], [0.24, 0.2], [0.26, 0.02]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), DEEP, { ...o, seg: 14, flat: true, caps: 'end', noOcc: true, line: false }); for (let i = 0; i < 7; i++) { const a = i * 0.9, r = i ? 0.13 : 0; shard(s, [Math.sin(a) * r, 0.2, Math.cos(a) * r], [Math.sin(a) * 0.4, 1, Math.cos(a) * 0.4], 0.13, [0.075, 0.06], i % 3 ? EMBER : CORE, 'x_kessel', { seed: i + 2, sides: 5, tip: 0.3 }); }
  const door: Fn = (u, v) => { const x = (u - 0.5) * 2, y = lerp(0.08, -0.16, v), w = 0.42 * (v < 0.5 ? Math.sqrt(Math.max(0.06, 1 - ((0.5 - v) / 0.52) ** 2)) : 1); return at(PI + x * w, y, 0.012); };
  s.plate(door, DEEP, { ...o, trimPaint: IROND, nu: 6, nv: 4, trim: 0.13, from: [0, 0, 0], thick: 0.014, raise: 0.02, noOcc: true, line: false }); for (const u of [0.28, 0.5, 0.72]) s.tube([door(u, 0.06), door(u, 0.5), door(u, 0.96)].map((q): V3 => [q[0] * 1.08, q[1], q[2] * 1.08]), 0.017, IROND, { ...o, seg: 5, steps: 3, noOcc: true });
  // Schlot, seitlich herausgeführt, geknickt, mit Kappe
  s.tube([[-0.22, 0.12, 0.12], [-0.36, 0.2, 0.16], [-0.4, 0.36, 0.16], [-0.4, 0.62, 0.14], [-0.43, 0.78, 0.12]], 0.075, IROND, { ...o, seg: 9, steps: 9, crease: 34, hatch: 1.4 }); for (const y of [0.4, 0.6]) s.loft([[-0.025, 0.07], [-0.02, 0.094], [0.02, 0.094], [0.025, 0.07]].map(([d, r]) => ({ p: [-0.4, y + d!, 0.145] as V3, r: r! })), IRON, { ...o, seg: 9, flat: true, crease: 30, noOcc: true });
  s.loft([[0.8, 0.13], [0.82, 0.14], [0.88, 0.07], [0.92, 0.01]].map(([y, r]) => ({ p: [-0.435, y!, 0.115] as V3, r: r! })), IRON, { ...o, seg: 9, flat: true, caps: true, crease: 30, noOcc: true });
  s.both2(() => s.tube([[0.33, 0.06, 0.16], [0.44, 0.12, 0.16], [0.46, 0.0, 0.17], [0.35, -0.06, 0.16]], 0.022, IRONL, { ...o, seg: 5, steps: 7, noOcc: true })); for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.4; s.horn([[Math.sin(a) * 0.17, -0.34, Math.cos(a) * 0.17], [Math.sin(a) * 0.23, -0.42, Math.cos(a) * 0.23], [Math.sin(a) * 0.25, -0.5, Math.cos(a) * 0.25]], 0.05, IROND, { ...o, seg: 6, steps: 3, taper: 4 }); }
  // Deckel mit drei Glutschlitzen und Griff
  const d = { skin: 'x_deckel', noOcc: true } as const, lid: Fn = (u, v) => { const a = u * 2 * PI, r = lerp(0.03, 0.29, v); return [Math.sin(a) * r, 0.45 - 0.13 * v ** 2.2, Math.cos(a) * r]; }; s.loft([[0.31, 0.27], [0.325, 0.295], [0.35, 0.285], [0.4, 0.21], [0.44, 0.1], [0.45, 0.02]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), IRON, { ...d, seg: 16, flat: true, caps: true, crease: 34, hatch: 1.2 });
  for (let i = 0; i < 5; i++) for (const v of [0.56, 0.78]) { const u = i / 5 + 0.09, d = 0.072; s.crack((a, b) => lid(1 - a, b), [-1, -0.5, 0, 0.5, 1].map((k): [number, number] => [1 - u + k * d, v]), 0.0135, v > 0.6 ? EMBER : CORE, { skin: 'x_deckel', from: [0, 0, 0], lift: 0.012, even: true }); }
  s.tube([[-0.07, 0.42, 0], [-0.06, 0.52, 0], [0.06, 0.52, 0], [0.07, 0.42, 0]], 0.02, IRONL, { ...d, seg: 5, steps: 6 });
  // Risse der zweiten Phase
  for (const [a, y0, y1, w] of [[0.5, 0.24, -0.16, 0.03], [1.5, 0.2, -0.26, 0.034], [2.3, 0.26, -0.05, 0.026], [-1.2, 0.05, -0.3, 0.03], [-2.3, 0.24, -0.2, 0.034], [-0.4, 0.1, -0.24, 0.024]] as const) s.crack((u, v) => at(-u, v, 0), Array.from({ length: 6 }, (_, i): [number, number] => { const t = i / 5; return [-a + 0.16 * Math.sin(i * 2.4 + a * 5), lerp(y0, y1, t)]; }), w, EMBER, { skin: 'x_riss', from: [0, 0, 0], lift: 0.02 });
}

export function kilnWarden(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.43, legL: 0.42, ankle: 0.1, foot: 0.2, hipW: 0.14, spine: 0.2, chest: 0.25, shW: 0.28, shH: 0.21, neckH: 0.2, neck: 0.1, armU: 0.41, armL: 0.42, head: 0.28 })); rig.pos[3 * 3 + 2] = 0.07; rig.pos[4 * 3 + 2] = 0.17;
  const H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), h = rig.body.head, Y = (t: number) => H + (sh - H) * t, HC: V3 = [0, hd[1] + h * 0.5, hd[2]];
  const coat = { y0: Y(0.1), y1: 0.34, r0: [0.29, 0.25] as [number, number], r1: [0.52, 0.52] as [number, number], az: [0.32, 2 * PI - 0.32] as [number, number], n: 7, segs: 2, name: 'kittel' }, cn = skirtChains(rig, { ...coat, stiff: 0.07, gravity: 8, drag: 3.5, pad: 0.11 });
  const K: V3 = [0.02, sh - 0.02, -0.55], TILT = -0.42, kessel = rig.bone('x_kessel', 'chest', K), deckel = rig.bone('x_deckel', 'x_kessel', [K[0], K[1] + 0.3, K[2] - 0.13]), riss = rig.bone('x_riss', 'x_kessel', K), W = rig.at('wpnR'), haken = rig.bone('x_haken', 'wpnR', W), maske = rig.bone('x_maske', 'head', [0, HC[1], hd[2] + 0.1]);
  const zungen = [0, 1, 2, 3].map((i) => rig.bone('x_zunge' + i, 'x_kessel', [K[0] + (i - 1.5) * 0.1, K[1] + 0.2, K[2] - 0.1 + 0.06 * (i % 2)])), rauch = Array.from({ length: PUFFS }, (_, i) => rig.bone('x_rauch' + i, 'chest', [0, sh + 0.6, -0.5])), kohle = Array.from({ length: COALS }, (_, i) => rig.bone('x_kohle' + i, 'chest', [0, sh + 0.4, -0.3]));
  const s = new Sculpt(rig, detail), mid: V3 = [0, Y(0.5), 0];

  // ---- Leib im verrußten Kittel
  const T: Row[] = [[-0.2, 0.22, 0.19, 0.21], [0, 0.27, 0.23, 0.24], [0.22, 0.26, 0.24, 0.22], [0.45, 0.265, 0.25, 0.23], [0.7, 0.3, 0.25, 0.25], [0.88, 0.3, 0.2, 0.24], [1.0, 0.23, 0.15, 0.2], [1.1, 0.14, 0.14, 0.14]], trunk = trunkOf(Y, T);
  drawTrunk(s, Y, T, SOOT, 0.24);
  const ck = chainSkin(rig, cn) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[], tail: Fn = (u, v) => { const a = lerp(coat.az[0], coat.az[1], u), f = 1 + 0.08 * v * (Math.sin(a * 9) * 0.6 + Math.sin(a * 5 + 1) * 0.4), k = v ** 0.8; return [Math.sin(a) * lerp(coat.r0[0], coat.r1[0], k) * f, lerp(coat.y0, coat.y1, v) + 0.05 * Math.sin(a * 2.2) * v, Math.cos(a) * lerp(coat.r0[1], coat.r1[1], k) * f]; };
  s.cloth(tail, SOOT, { skin: ck, nu: 30, nv: 6, from: [0, 0.7, 0], thick: 0.022, crease: 60, wear: 0.2, edge: SOOTL, edgeW: 0.025, hem: SOOTL, hemW: 0.05, hatch: 0.05, shade: (u, v) => 1 + 0.22 * v * Math.sin(lerp(coat.az[0], coat.az[1], u) * 9) });
  // Lederschurz, von Funken durchlöchert
  const apron: Fn = (u, v) => { const x = u * 2 - 1, w = lerp(0.2, 0.27, v); return [x * w, lerp(Y(0.2), 0.42, v), lerp(0.27, 0.41, v ** 0.8) - x * x * 0.08 + 0.02 * Math.sin(v * 8)]; }, ak = (_x: number, _y: number, _z: number, u: number, v: number): (string | number)[] => { const t = Math.min(1, v * 1.4), l = Math.min(1, Math.max(0, u)); return ['hips', 1 - 0.75 * t, 'legL', 0.75 * t * l, 'legR', 0.75 * t * (1 - l)]; };
  s.cloth(apron, HIDE, { skin: ak, nu: 8, nv: 6, from: [0, 0.7, -0.2], thick: 0.022, wear: 0.12, edge: HIDEL, edgeW: 0.07, crease: 55, hatch: 0.1 }); s.plate((u, v) => trunk(lerp(-0.62, 0.62, u), lerp(0.84, 0.16, v), 0.02), HIDE, { skin: ['chest', 'spine'], trimPaint: HIDEL, nu: 7, nv: 5, trim: 0.06, from: mid, thick: 0.018 });
  for (const [u, v] of [[0.3, 0.5], [0.66, 0.7], [0.5, 0.3]] as const) { const q = apron(u, v); s.ball([q[0], q[1], q[2] + 0.02], [0.034, 0.04, 0.007], VOID, { skin: () => ak(0, 0, 0, u, v), seg: 7, rows: 3, noOcc: true, line: false }); }
  ring(s, [0, Y(0.16), 0.004], [[-0.05, 0.27], [-0.04, 0.3], [0.04, 0.3], [0.05, 0.27]], HIDEL, ['hips', 'spine'], { seg: 16, k: 0.92 }); s.plate((u, v) => [(u - 0.5) * 0.13, Y(0.16) + (0.5 - v) * 0.12, 0.295], IRONL, { skin: ['hips', 'spine'], nu: 2, nv: 2, trim: 0.24, from: [0, H, 0], thick: 0.02 });
  // Tragegurte: über beide Schultern, vorn quer verbunden
  s.both(() => { const st: V3[] = [[0.17, sh - 0.12, -0.28], [0.19, sh + 0.1, -0.16], [0.19, sh + 0.13, 0.04], [0.18, sh - 0.06, 0.22], [0.2, sh - 0.3, 0.27], [0.27, Y(0.24), 0.14]]; s.cloth((u, v) => { const q = curve(st, v), x = (u - 0.5) * 0.095; return [q[0] + x, q[1] - 0.1 * x, q[2]]; }, HIDEL, { skin: ['chest', 'spine'], nu: 2, nv: 14, from: [0.1, sh - 0.15, 0], thick: 0.026, crease: 50 }); s.at([0.185, sh - 0.14, 0.262], [0.3, 0.1, 0], 1, () => s.tube([[-0.05, -0.05, 0], [0.05, -0.05, 0], [0.05, 0.05, 0], [-0.05, 0.05, 0], [-0.05, -0.05, 0]], 0.012, BRASS, { skin: 'chest', seg: 4, steps: 8, noOcc: true, caps: false })); }); s.tube([[-0.19, sh - 0.2, 0.285], [0, sh - 0.21, 0.31], [0.19, sh - 0.2, 0.285]], 0.024, HIDEL, { skin: 'chest', seg: 5, steps: 5, flat: 1.8, noOcc: true });

  // ---- Kohlensack links, Zange rechts am Gürtel
  s.at([0.36, Y(-0.02), 0.06], [0.1, 0.9, -0.15], 1, () => { s.loft([[-0.26, 0.07], [-0.24, 0.13], [-0.1, 0.165], [0.04, 0.125], [0.1, 0.09], [0.15, 0.12], [0.17, 0.1]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: [r!, r! * 0.8] as [number, number], f: (a: number) => 1 + 0.06 * Math.sin(a * 4 + y! * 14) })), SACK, { skin: 'hips', seg: 11, flat: true, caps: true, crease: 55 }); s.tube(Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * 2 * PI; return [Math.sin(a) * 0.1, 0.1, Math.cos(a) * 0.08]; }), 0.016, HIDE, { skin: 'hips', seg: 5, steps: 9, caps: false, noOcc: true }); for (let i = 0; i < 5; i++) shard(s, [Math.sin(i * 1.3) * 0.06, 0.12, Math.cos(i * 1.3) * 0.05], [Math.sin(i * 1.3), 1, Math.cos(i * 1.3)], 0.11, [0.05, 0.04], COAL, 'hips', { seed: i + 4, sides: 5, tip: 0.3 }); });

  // ---- Beine: Filzstiefel, umwickelt
  s.both((sd) => { trouser(s, SOOTD, { r: 1.36, baggy: 0.12, to: 0.76 }); boot(s, HIDE, { size: 1.85, shaft: 0.5, sole: IROND, toe: 0.1 }); const a = rig.at('shinL'); for (const y of sd > 0 ? [-0.06, -0.18] : [-0.12]) ring(s, [a[0], a[1] + y, -0.008], [[-0.03, 0.095], [-0.02, 0.122], [0.024, 0.126], [0.034, 0.098]], SACK, 'shinL', { seg: 8, k: 1.05 }); });
  // ---- Arme: weite Ärmel, dicke Handschuhe
  s.both((sd) => { sleeve(s, SOOT, { r0: 0.13, r1: 0.1, to: 0.84, puff: 0.16, folds: 1.5, lining: SOOTD }); fist(s, HIDEL, { size: 1.95 }); foreFrame(s, () => { const L = rig.body.armL; s.loft([[-0.5, 0.085], [-0.52, 0.122], [-0.9, 0.082], [-0.98, 0.07]].map(([t, r]) => ({ p: [0, L * t!, 0] as V3, r: r! })), HIDEL, { skin: 'foreL', seg: 9, crease: 45 }); if (sd > 0) s.loft([[-0.6, 0.09], [-0.61, 0.122], [-0.7, 0.116], [-0.71, 0.08]].map(([t, r]) => ({ p: [0, L * t!, 0] as V3, r: r! })), IRON, { skin: 'foreL', seg: 9, crease: 30, noOcc: true }); }); });
  // Schulterlatz aus Leder gegen die Hitze, dahinter der Rußkragen
  s.cloth((u, v) => { const a = lerp(0.9, 2 * PI - 0.9, u), b = 0.5 - 0.5 * Math.cos(a), k = Math.sin(v * PI * 0.5); return [Math.sin(a) * lerp(0.15, 0.4, k) * (1 + 0.04 * Math.sin(a * 6) * v), lerp(sh + 0.13, sh - 0.1 - 0.1 * b, v ** 1.8) + 0.02 * Math.sin(a * 5) * v, 0.03 + Math.cos(a) * lerp(0.14, 0.25, k)]; }, HIDE, { skin: ['chest', 'shL', 'shR'], nu: 20, nv: 4, from: [0, sh - 0.25, 0], thick: 0.026, crease: 55, hem: HIDEL, hemW: 0.1, wear: 0.12, hatch: 0.1 });

  // ---- Kopf: müdes Gesicht, das erst am Ende zu sehen ist; Lederkapuze; Schnabelmaske
  visage(s, FACE); beard(s, HAIR, shapeOf(FACE), { len: h * 0.5, n: 6, rows: 2, w: 0.7, r: 0.036, wide: 1.2, moustache: 1 }); hood(s, SOOTD, { r: 1.08, peak: 0.28, brim: -0.06, face: null, collar: false, edge: SOOTL });
  const mk = { skin: 'x_maske', noOcc: true } as const, mz = hd[2], shell: Fn = (u, v) => { const x = u * 2 - 1, y = lerp(0.5, -0.5, v), a = x * 1.18 * (1 - 0.3 * Math.max(0, v - 0.55) / 0.45), n = Math.exp(-((x / 0.36) ** 2) - ((v - 0.56) / 0.2) ** 2); return [Math.sin(a) * h * 0.47, HC[1] + y * h, mz + h * (0.12 + Math.cos(a) * 0.47 + 0.1 * n - 0.16 * Math.max(0, Math.abs(y) - 0.3))]; };
  s.plate(shell, MASK, { ...mk, trimPaint: MASKD, nu: 12, nv: 9, trim: 0.06, from: [0, HC[1], mz - 0.1], thick: 0.018, raise: 0.006, inner: true, hatch: 0.2 });
  const bk: V3[] = [[0, HC[1] - 0.02 * h, mz + h * 0.5], [0, HC[1] - 0.02 * h, mz + h * 0.95], [0, HC[1] - 0.12 * h, mz + h * 1.4], [0, HC[1] - 0.4 * h, mz + h * 1.72]]; s.loft(Array.from({ length: 9 }, (_, i) => { const t = i / 8, p = curve(bk, t), r = h * lerp(0.27, 0.02, t ** 0.85); return { p, r: [r * 0.82, r] as [number, number], n: 2.2 }; }), MASK, { ...mk, seg: 10, caps: true, crease: 48, hatch: 0, shade: (a) => 1.02 + 0.14 * Math.sin(a) });
  for (const t of [0.12, 0.4]) { const p = curve(bk, t), p2 = curve(bk, t + 0.05), r = h * lerp(0.27, 0.02, t ** 0.85); s.loft([[p, 0.98], [p, 1.12], [p2, 1.08], [p2, 0.92]].map(([q, k]) => ({ p: q as V3, r: [r * 0.82 * (k as number), r * (k as number)] as [number, number] })), MASKD, { ...mk, seg: 10, crease: 30 }); }
  s.both((sd) => { const e = shell(0.735, 0.4); s.at([e[0], e[1], e[2] + 0.012], [0, 0.46, 0], 1, () => { s.tube(Array.from({ length: 11 }, (_, i): V3 => { const a = (i / 10) * 2 * PI; return [Math.sin(a) * 0.05, Math.cos(a) * 0.05, 0.01]; }), 0.016, BRASS, { ...mk, seg: 5, steps: 11, caps: false }); s.ball([0, 0, 0.004], [0.046, 0.046, 0.022], EMBER, { ...mk, seg: 9, rows: 4, line: false }); s.ball([-0.012, 0.012, 0.02], [0.016, 0.016, 0.01], CORE, { ...mk, seg: 6, rows: 3, line: false }); }); for (let i = 0; i < 3; i++) { const q = curve(bk, 0.28 + i * 0.13), r = h * lerp(0.27, 0.02, (0.28 + i * 0.13) ** 0.85); s.ball([q[0] + r * 0.8, q[1] - r * 0.1, q[2]], [0.008, 0.02, 0.013], VOID, { ...mk, seg: 5, rows: 3, line: false }); } if (sd > 0) for (const p of [[0.62, 0.16], [0.7, 0.8]] as const) { const q = shell(p[0], p[1]); s.ball([q[0], q[1], q[2] + 0.016], [0.018, 0.018, 0.008], BRASS, { ...mk, seg: 5, rows: 3 }); } });
  s.crack((u, v) => shell(1 - u, v), [[0.66, 0.02], [0.7, 0.14], [0.65, 0.22], [0.69, 0.32]], 0.008, VOID, { skin: 'x_maske', from: [0, HC[1], mz - 0.1], lift: 0.022 });

  // ---- Kessel und Gerät
  s.keep(() => s.weapon('R', () => poker(s, 'x_haken')));
  // Der neue Körper hat einen flacheren Rücken: Kessel samt Flammen und Rauch sitzen etwas tiefer und weiter vorn
  s.keep(() => s.at([0, -0.1, 0.09], [0, 0, 0], 1, () => {
    s.at(K, [TILT, 0, 0.05], 1, () => { kettle(s); });
    zungen.forEach((_, i) => { const p = rig.at('x_zunge' + i), l = [0.42, 0.6, 0.5, 0.36][i]!, g = i % 2 ? 1 : -1; for (const [k, pt] of [[1, EMBER], [0.55, CORE]] as const) s.horn([[p[0], p[1] - 0.05, p[2] + (k < 1 ? 0.03 : 0)], [p[0] + 0.05 * g, p[1] + l * 0.3 * k, p[2]], [p[0] - 0.04 * g, p[1] + l * 0.65 * k, p[2] - 0.02], [p[0] + 0.03 * g, p[1] + l * k, p[2] - 0.03]], 0.085 * k, pt, { skin: 'x_zunge' + i, seg: 6, steps: 6, taper: 1.5, flat: 0.7, noOcc: true, line: k < 1 ? false : true }); });
    rauch.forEach((_, i) => wisp(s, rig.at('x_rauch' + i), 0.62 + 0.12 * (i % 3), 0.105, SMOKE, 'x_rauch' + i, i % 2 ? -1 : 1));
    kohle.forEach((_, i) => { const p = rig.at('x_kohle' + i); shard(s, [p[0], p[1] - 0.07, p[2]], [0.2, 1, 0.1], 0.17, [0.09, 0.075], i % 2 ? EMBER : COAL, 'x_kohle' + i, { seed: i + 3, sides: 6, tip: 0.25 }); s.ball(p, [0.06, 0.06, 0.06], EMBER, { skin: 'x_kohle' + i, seg: 6, rows: 4, noOcc: true, line: false }); s.horn([[p[0], p[1], p[2]], [p[0] - 0.02, p[1] + 0.02, p[2] - 0.14], [p[0] + 0.02, p[1], p[2] - 0.3]], 0.055, EMBER, { skin: 'x_kohle' + i, seg: 5, steps: 3, noOcc: true, line: false }); });
  }));

  const roll = rollWeapon(), bend = sway(36, 3.2, 0.14), fire = store(() => ({ k: 0, tx: Array.from({ length: PUFFS }, () => new THREE.Vector3()), f: Array.from({ length: PUFFS }, () => -1) })), a = new THREE.Vector3(), b = new THREE.Vector3(), top = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), MOUTH = new THREE.Vector3(-0.42, 0.95, 0.1).applyEuler(new THREE.Euler(TILT, 0, 0.05, 'YXZ')), NECK = new THREE.Vector3(0, 0.3, 0).applyEuler(new THREE.Euler(TILT, 0, 0.05, 'YXZ'));
  const extra = (c: ExtraCtx) => {
    const S = c.S, m = fire(S), t = c.t, dead = c.clip === 'death'; roll(c, [0, 1, 0.3], c.clip === 'sweep' || c.clip === 'attack2' ? -1.4 * ramp(c.u, 0.3, 0.8) * (1 - ramp(c.u, 1.8, 2.5)) : 0); S.follow(haken);
    // Kessel: schaukelt am Rücken nach; beim Aufstoßen wuchtet er ihn über den Kopf nach vorn auf den Boden
    const w = bend(c), off = kettleOff(c.clip, c.u), tilt = pour(c.clip, c.u); pose(S, kessel, 0, 0.03 * tilt, 0.05 * tilt, w.x * 0.9 + 0.5 * tilt, w.y * 0.6, w.z * 1.1);
    if (off > 0) { a.copy(S.p[B.wpnL]!).add(S.p[B.wpnR]!).multiplyScalar(0.5); a.y -= 0.12; a.y = Math.max(a.y, 0.5); a.z += 0.08; S.p[kessel]!.lerp(a, off); S.p[kessel]!.y += 0.75 * Math.sin(off * PI); S.q[kessel]!.slerp(q.setFromEuler(e.set(-TILT + 0.12, 0, 0)), off); S.p[haken]!.lerp(b.set(-0.36, 0.3, -0.1).add(S.p[0]!), off); S.q[haken]!.slerp(q.setFromEuler(e.set(-2.6, 0.3, 0)), off); }
    S.follow(deckel); S.follow(riss);
    // Deckel: klappert, hebt sich beim Auskippen, fliegt im Phasenwechsel davon
    const T = c.phase < 2 ? -1 : (c.act === 'phase' ? c.at : c.pt) - 1.55, up = lidUp(c.clip, c.u); if (T > 1.1) tuck(S, deckel, kessel); else if (T > 0) { pose(S, deckel, -0.9 * T, 3.4 * T - 2.9 * T * T, -1.6 * T, -9 * T, 2 * T, 5 * T, 1 - 0.55 * T * T); } else pose(S, deckel, 0, 0.012 * Math.max(0, Math.sin(t * 11)) * Math.max(0, Math.sin(t * 1.3)) + 0.05 * up, 0, -1.1 * up, 0, 0.04 * Math.sin(t * 9) * Math.max(0, Math.sin(t * 1.3)));
    size(S, riss, dead ? change(c, 1.2) * (1 - ramp(c.u, 0.5, 0.8)) : change(c, 1.2, 0.3), kessel);
    // Flammen aus dem offenen Hals
    const open = T > 0 ? 1 : up, want = dead ? Math.max(0, 0.6 - c.u) : open * (0.55 + 0.1 * Math.sin(t * 3) + flare(c.clip, c.act, c.u)) + (c.phase > 1 ? 0.2 : 0) * open + (T > 0 && T < 0.6 ? 0.7 : 0); m.k += (want - m.k) * (1 - Math.exp(-14 * c.dt)); for (let i = 0; i < 4; i++) { S.follow(zungen[i]!); const f = m.k * (1 + 0.22 * Math.sin(t * (8 + i) + i * 2)); if (f < 0.08) { tuck(S, zungen[i]!, kessel); continue; } S.s[zungen[i]!] = Math.min(1.6, f); S.q[zungen[i]!]!.setFromEuler(e.set(-0.9 * c.speed + 0.12 * Math.sin(t * 5 + i), 0.5 * Math.sin(t * 3 + i * 2), 0.14 * Math.sin(t * 7 + i * 1.7))); }
    // Rauch: löst sich an Schlot und Hals, steigt im Raum auf und bleibt beim Laufen zurück
    const thick = dead ? 0.5 * (1 - c.u) : c.phase > 1 ? 1 : 0.6, busy = c.clip === 'dash' || c.clip === 'roar' || c.clip === 'channel' ? 1.35 : 1; for (let i = 0; i < PUFFS; i++) { const f = (t * (0.4 + 0.03 * (i % 4)) + i * 0.377) % 1, id = rauch[i]!; if (f < m.f[i]! || m.f[i]! < 0) { const pipe = i % 2 === 0 || c.phase < 2; m.tx[i]!.copy(pipe ? MOUTH : NECK).applyQuaternion(S.q[kessel]!).add(S.p[kessel]!); } m.f[i] = f; if (i / PUFFS >= thick * busy && f < 0.1) { m.f[i] = -1; }
      const k = Math.sin(Math.min(1, f * 1.05) * PI) ** 0.6 * Math.min(1.35, thick * busy) * (i / PUFFS < thick * busy ? 1 : 0); if (k < 0.06) { tuck(S, id, kessel); continue; } m.tx[i]!.z -= c.speed * 5 * c.dt * 0.55; S.p[id]!.copy(m.tx[i]!); S.p[id]!.y += f * 0.95; S.p[id]!.x += 0.1 * Math.sin(f * 5 + i); S.q[id]!.setFromEuler(e.set(-0.5 * c.speed, f * 2 + i, 0.15 * Math.sin(f * 4 + i))); S.s[id] = k * (0.65 + 0.75 * f); }
    // Glutbrocken fliegen beim Auskippen über den Kopf nach vorn
    top.copy(NECK).applyQuaternion(S.q[kessel]!).add(S.p[kessel]!); for (let i = 0; i < COALS; i++) { const f = c.clip === 'throw' ? (c.u - 1.0 - i * 0.035) / 0.42 : -1, id = kohle[i]!; if (f <= 0 || f >= 1) { tuck(S, id, kessel); continue; } S.p[id]!.copy(top); S.p[id]!.x += (i - 2) * 0.5 * f; S.p[id]!.z += (2.2 + 0.3 * (i % 2)) * f; S.p[id]!.y += 1.0 * f - 1.7 * f * f; S.q[id]!.setFromEuler(e.set(1.5 * f - 0.4, 0.25 * (i - 2), f * 5)); S.s[id] = 1.05 - 0.3 * f; }
    // Maske: nimmt er erst im Tod ab
    const mo = dead ? maskOff(c.u) : 0; if (mo > 0) { a.copy(S.p[B.wpnL]!); a.y = Math.max(0.12, a.y); S.p[maske]!.lerp(a, mo); S.q[maske]!.slerp(q.setFromEuler(e.set(-0.9, 0.5, 0.2)), mo); }
  };
  // Ruhe: keucht unter der Last, rückt die Gurte zurecht oder stochert am Boden; in klarer Luft hustet er
  const life = (c: ExtraCtx) => {
    const P = c.P, t = c.t, ill = c.sig === 1 && c.clip !== 'death' ? Math.max(0, Math.sin(t * 2.1)) ** 2 : 0; if (ill) { P[C.chest]! += (0.16 + 0.09 * Math.sin(t * 19)) * ill; P[C.head]! += (0.12 + 0.12 * Math.sin(t * 19 + 1)) * ill; }
    if (c.clip) return; const w = Math.min(1, c.speed * 3), b = Math.sin(t * 2) * (c.phase > 1 ? 1.4 : 1); P[C.chest]! += -0.05 * b; P[C.spine]! += 0.02 * b + 0.05 * w; P[C.R + 1]! += 0.02 * b; P[C.head]! += 0.04 * Math.sin(t * 2 - 0.8); P[C.head + 1]! += 0.14 * Math.sin(t * 0.7) * (1 - w);
    if (c.phase > 1) { const n = 1 - 0.6 * w, a = Math.sin(t * 3.1), h = Math.max(0, Math.sin(t * 0.9)) ** 6; P[C.hip + 1]! -= 0.05 * n; P[C.hipR]! += 0.07; P[C.spine]! += 0.07; P[C.hip]! += 0.05 * Math.sin(t * 1.55) * n; P[C.chest + 1]! += 0.08 * Math.sin(t * 1.55 - 0.5) * n; P[C.chest + 2]! += (0.04 * a + 0.12 * h) * n; P[C.head]! -= 0.1; P[C.head + 1]! += 0.3 * h; P[C.L]! += 0.1 * n; P[C.L + 1]! += 0.05 * a * n; } // der brennende Kessel treibt ihn von einem Bein aufs andere, er wirft die Schultern herum
    const g = gesture(c, 5, 2.2), k = g.k; if (g.n % 2) { P[C.L]! -= 0.18 * k; P[C.L + 1]! += 0.62 * k; P[C.L + 2]! -= 0.16 * k; P[C.hip + 1]! += (0.05 * Math.abs(Math.sin(g.u * 9)) - 0.03) * k; P[C.chest]! -= 0.1 * k; P[C.chest + 2]! += 0.1 * Math.sin(g.u * 9) * k; } // schultert den Kessel neu
    else { P[C.dR + 1]! -= 0.35 * k; P[C.R + 2]! += (0.1 + 0.09 * Math.sin(g.u * 18)) * k; P[C.dR]! += 0.2 * Math.sin(g.u * 12) * k; P[C.head]! += 0.16 * k; }
  };
  return {
    key: 'kiln_warden', geometry: s.finish(), rig, style: 'maul', height: 2.05, size: 1.08, bound: 3.2, tip: [0, 0, TIP], extra, life, sense: (x) => (x.statuses.some((y) => y.id === 'vulnerable') ? 1 : 0), clips: KILN_CLIPS, moves: KILN_MOVES, dissolve: '#ffb060', wind: 0.8, opts: { grip2: -0.4, wide: 0.1, toeOut: 0.28 },
    stance: EGIL,
    gait: { swing: 0.16, swingR: 0.05, sway: 1.5, bob: 1.3, stride: 0.82, lean: 0.7, lift: 0.9 },
  };
}

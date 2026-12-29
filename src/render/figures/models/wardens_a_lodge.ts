/** Ulf, der Fallensteller: hager und krumm unter einem Mantel aus zusammengenähten Fellen. Auf dem Kopf ein bleicher Wolfsschädelpelz mit Ohren, auf dem Rücken ein Tragegestell voller Bärenfallen, daran biegt sich eine Rute mit der Köderlampe über ihn (sein einziges Licht). In den Händen die lange Fangstange mit Schlinge. Phase 2: Er wirft die Wolfshaube zurück, und alle Fallen auf dem Gestell schnappen auf. */
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, curve, type Paint, type Skin } from '../core/sculpt';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { armFrame, boot, cloth, fist, foreFrame, glow, hairCap, lock, metal, strands } from '../parts/body';
import { visage, type FaceOpt } from '../parts/face';
import { chainSkin, skirtChains, strap } from '../parts/gear';
import { gesture } from './bosses_gesture';
import { PI, hash, lerp, pelt, phases, pose, tuck, type Fn } from './bosses_b_parts';
import { icicle, sway } from './enemies_d_glacier';
import { lantern, sleeve, trouser } from './npcs_parts';
import { BRASS, FROST, HIDE, HIDED, IRON, STEEL, STEELD, WOOD, band, crownMark, hull, ramp, raw, trunkOf } from './wardens_a_kit';
import { ULF, LODGE_CLIPS, LODGE_MOVES, POLE_TIP, heldTrap, noose } from './wardens_a_lodge_clips';

const fur = (c: string, c2: string, g = 0.1): Paint => cloth(c, c2, { raw: true, noise: 0.3, stipple: true, glow: g });
const WOLF = fur('#c4bdae', '#e8e2d4', 0.3), WOLFD = fur('#a29b8d', '#cfc8b8', 0.16), BROWN = fur('#95734f', '#c2a077'), DARK = fur('#6f5a49', '#94795f'), HARE = fur('#c9c0ad', '#e6dfcf'), COAT = cloth('#7d674f', '#614f3e', raw), PANTS = cloth('#575a45', '#444737', raw), RUST = metal('#a08b76', '#7a6554', { ...raw, metal: 0.4 }), ROPE = cloth('#cbb583', '#a8915f', { raw: true, noise: 0.2 }), BAIT = glow('#ffb347', 1, '#ffe0a0'), GREY = cloth('#8f8a82', '#c4beb2', { raw: true, noise: 0.15 }), TOOTH: Paint = { c: '#e6dcc2', raw: true, noise: 0.05, ao: false, glow: 0.15 }, VOID: Paint = { c: '#171216', raw: true, noise: 0, ao: false };
const FACE: FaceOpt = { tone: '#c6a084', deep: '#76544a', warm: '#c08268', iris: '#6d6a34', nose: [1.5, 0.9, 0.9], brow: GREY, browW: 1.5, browTilt: 0.5, lids: 0.35, age: 0.8, jaw: 0.85, cheek: 1.5, gaunt: 1, long: 1.1, stubble: 0.7, smile: 0.35, lit: 1.42 };

/** Bärenfalle in der x-y-Ebene um den lokalen Ursprung, Scharnier längs X: zwei Zahnbügel an eigenen Knochen, dazu Grundplatte und Federn */
function trap(s: Sculpt, r: number, base: Skin, jaws: readonly [string, string], paint: Paint = STEEL) {
  const o = { noOcc: true } as const; s.tube([[-r * 1.3, 0, 0], [0, -r * 0.08, 0], [r * 1.3, 0, 0]], r * 0.12, IRON, { skin: base, seg: 5, steps: 4, ...o, flat: 1.5 }); s.loft([[-0.03, 0.3], [0.03, 0.34]].map(([z, q]) => ({ p: [0, 0, z! * r * 3] as V3, r: r * q! })), STEELD, { skin: base, seg: 6, caps: true, crease: 30, ...o });
  for (const g of [1, -1]) s.ball([g * r * 1.22, 0, 0], [r * 0.2, r * 0.17, r * 0.17], STEELD, { skin: base, seg: 6, rows: 4, ...o });
  jaws.forEach((k, j) => { const z = (j ? -1 : 1) * r * 0.07, at = (a: number, q: number): V3 => [Math.cos(a) * r * q, Math.sin(a) * r * q * 1.06, z]; s.tube(Array.from({ length: 9 }, (_, i) => at((i / 8) * PI, 1)), r * 0.085, paint, { skin: k, seg: 5, steps: 8, ...o });
    for (let i = 0; i < 6; i++) { const a = ((i + 0.6 + j * 0.3) / 6.6) * PI, p = at(a, 0.97); s.horn([p, [p[0] * 0.86, p[1] * 0.86, z * -0.5], [p[0] * 0.66, p[1] * 0.66, z * -2.4]], r * 0.09, TOOTH, { skin: k, seg: 4, steps: 1, ...o }); } });
}
/** Fangstange im Waffenrahmen: +Y zur Schlinge. Die Schlinge samt Seil steckt im Rohr und fährt am eigenen Knochen aus */
function pole(s: Sculpt, k: string, loop: string) {
  const o = { skin: k, noOcc: true } as const, end = POLE_TIP - 0.42; s.tube([[0, -0.72, 0.01], [0.01, -0.2, -0.008], [-0.008, 0.5, 0.008], [0, end, 0]], (t) => 0.031 * (1 - 0.12 * t) * (1 + 0.05 * Math.sin(t * 34)), WOOD, { ...o, seg: 6, steps: 9, hatch: 0 });
  for (const [y, p] of [[-0.71, IRON], [-0.06, HIDE], [0.0, HIDE], [0.42, HIDED], [end - 0.2, IRON], [end, IRON]] as const) band(s, [0, y, 0], [[-0.035, 0.03, 0.03], [-0.028, 0.045, 0.045], [0.028, 0.045, 0.045], [0.035, 0.03, 0.03]], p, k, 7, true);
  for (const g of [1, -1]) s.horn([[0, end - 0.1, g * 0.02], [0, end + 0.02, g * 0.1], [0, end + 0.15, g * 0.12], [0, end + 0.26, g * 0.085]], 0.026, STEEL, { ...o, seg: 5, steps: 5, taper: 1.6 }); // Gabel
  s.horn([[0.02, end - 0.02, 0], [0.12, end + 0.02, 0], [0.16, end - 0.08, 0]], 0.024, STEEL, { ...o, seg: 5, steps: 4 });
  const L = { skin: loop, noOcc: true } as const, c = end + 0.24; s.tube([[0, end - 1.3, 0], [0, end, 0]], 0.014, ROPE, { ...L, seg: 5, steps: 2 });
  s.tube(Array.from({ length: 13 }, (_, i): V3 => { const a = (i / 12) * 2 * PI + PI; return [0.02 * Math.sin(a * 2), c + Math.cos(a) * 0.23, Math.sin(a) * 0.2]; }), (t) => 0.026 * (1 + 0.12 * Math.sin(t * 60)), ROPE, { ...L, seg: 5, steps: 16, caps: false }); s.ball([0, end + 0.02, 0], [0.04, 0.05, 0.04], ROPE, { ...L, seg: 6, rows: 4 });
}

export function lodgeWarden(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.47, legL: 0.46, ankle: 0.1, foot: 0.2, hipW: 0.12, spine: 0.17, chest: 0.2, shW: 0.235, shH: 0.2, neckH: 0.2, neck: 0.1, armU: 0.37, armL: 0.36, head: 0.27 })); rig.pos[3 * 3 + 2] = 0.07; rig.pos[4 * 3 + 2] = 0.16;
  const H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), h = rig.body.head, Y = (t: number) => H + (sh - H) * t, mid: V3 = [0, Y(0.5), 0];
  const coat = { y0: Y(0.05), y1: 0.3, r0: [0.19, 0.17] as [number, number], r1: [0.36, 0.37] as [number, number], az: [0.36, 2 * PI - 0.36] as [number, number], n: 6, segs: 3, name: 'mantel' }, cn = skirtChains(rig, { ...coat, stiff: 0.07, gravity: 7, drag: 3.4, pad: 0.04 });
  rig.chain('bart', 'head', [0.1, -0.35, -0.8, -1.25].map((y, i): V3 => [0, hd[1] + h * y, hd[2] + h * (0.62 + 0.06 * i)]), { hair: true, stiff: 0.12, gravity: 7, drag: 3, pad: 0.03, radial: [0, 0, 1], onto: 'chest' }); // hängt nur im Netz der Modelldatei
  // Tragegestell mit fünf Fallen; jede hat ihre eigene Lage und zwei Bügel
  const back = rig.bone('x_gestell', 'chest', [0, Y(0.5), -0.24]), TRAPS: { p: V3; rot: V3; r: number }[] = [{ p: [-0.06, sh + 0.12, -0.56], rot: [-0.75, 0, 0.14], r: 0.25 }, { p: [0.42, sh - 0.1, -0.42], rot: [-0.35, 0.75, -0.5], r: 0.23 }, { p: [-0.42, sh - 0.2, -0.4], rot: [-0.35, -0.75, 0.55], r: 0.22 }, { p: [0.12, Y(0.45), -0.53], rot: [-0.3, PI, 0.2], r: 0.19 }, { p: [-0.16, Y(0.02), -0.5], rot: [-0.3, PI, -0.3], r: 0.17 }];
  const falls = TRAPS.map((t, i) => { const p = rig.bone('x_falle' + i, 'x_gestell', t.p); return [p, rig.bone('x_zahn' + i + 'a', 'x_falle' + i, t.p), rig.bone('x_zahn' + i + 'b', 'x_falle' + i, t.p)] as const; });
  const wl = rig.at('wpnL'), throwT = rig.bone('x_wurf', 'wpnL', wl), throwJ = [rig.bone('x_wurfa', 'x_wurf', wl), rig.bone('x_wurfb', 'x_wurf', wl)], loop = rig.bone('x_schlinge', 'wpnR', rig.at('wpnR'));
  const nape: V3 = [0, hd[1] + 0.03, hd[2] - h * 0.42], cowl = rig.bone('x_haube', 'head', nape);
  const ROD: V3[] = [[0.17, Y(0.7), -0.36], [0.3, sh + 0.4, -0.44], [0.46, sh + 0.78, -0.3], [0.6, sh + 0.8, -0.02], [0.66, sh + 0.62, 0.2]], RE = ROD[4]!; const rod = rig.bone('x_rute', 'x_gestell', ROD[0]!); rig.chain('koeder', 'x_rute', [RE, [RE[0], RE[1] - 0.1, RE[2]], [RE[0], RE[1] - 0.44, RE[2]]], { stiff: 0.03, gravity: 11, drag: 1.8, pad: 0.05, collide: false });
  const TAIL: V3[] = [[0.13, H + 0.02, -0.17], [0.19, H - 0.18, -0.27], [0.22, H - 0.44, -0.33]]; rig.chain('schweif', 'hips', TAIL, { hair: true, stiff: 0.06, gravity: 6, drag: 2.6, pad: 0.08 });
  const s = new Sculpt(rig, detail), sk: Skin = ['hips', 'spine', 'chest'];

  // ---- Leib: schmal, gegürtet; darüber der Mantel aus verschiedenen Fellen
  const T = [[-0.26, 0.15, 0.13, 0.13], [-0.08, 0.185, 0.145, 0.155], [0.1, 0.18, 0.145, 0.15], [0.32, 0.165, 0.135, 0.135], [0.6, 0.215, 0.17, 0.165], [0.84, 0.245, 0.165, 0.18], [0.98, 0.2, 0.12, 0.15], [1.08, 0.12, 0.09, 0.11], [1.18, 0.07, 0.07, 0.07]] as const, trunk = trunkOf(Y, T); hull(s, Y, T, COAT, sk, { seg: 16 });
  const rk = chainSkin(rig, cn), skirtF: Fn = (u, v) => { const a = lerp(coat.az[0], coat.az[1], u), k = 1 + 0.05 * Math.sin(u * 40) * (0.3 + v); return [Math.sin(a) * lerp(coat.r0[0], coat.r1[0], v) * k, lerp(coat.y0, coat.y1, v), Math.cos(a) * lerp(coat.r0[1], coat.r1[1], v) * k]; };
  s.cloth(skirtF, COAT, { skin: rk, nu: 21, nv: 6, from: [0, 0.7, 0], thick: 0.02, crease: 60, edge: HIDED, edgeW: 0.03, shade: (u) => 1 + 0.2 * Math.sin(u * 40) });
  // aufgenähte Felle: je Bahn eine andere Farbe, unten zottig
  for (let i = 0; i < 21; i++) for (const row of [0, 1]) { const u = (i + 0.5 + row * 0.5) / 21.6, v = row ? 0.98 : 0.6, q = skirtF(u, v), a = lerp(coat.az[0], coat.az[1], u), l = (row ? 0.17 : 0.15) + 0.07 * hash(i + row * 9), x = Math.sin(a), z = Math.cos(a), p = [WOLFD, BROWN, HARE, DARK, BROWN, WOLFD, DARK][Math.floor(u * 7)]!; if (!row && i % 2 && hash(i) > 0.55) continue; s.horn([[q[0], q[1] + 0.07, q[2]], [q[0] + x * 0.05, q[1] - l * 0.25, q[2] + z * 0.05], [q[0] + x * 0.03, q[1] - l, q[2] + z * 0.03]], 0.074, p, { skin: ((_x: number, _y: number, _z: number) => (rk as (x: number, y: number, z: number, u: number, v: number) => (string | number)[])(0, 0, 0, u, v)), seg: 5, steps: 3, flat: 0.55, taper: 1.9, crease: 62, noOcc: !row }); }
  for (const [u, p] of [[0.29, HARE], [0.57, WOLFD], [0.86, HARE]] as const) s.crack(skirtF, [[u, 0.04], [u + 0.005, 0.3], [u - 0.006, 0.62], [u, 0.92]], 0.012, p, { skin: rk, from: [0, 0.7, 0], lift: 0.012, even: true });
  band(s, [0, Y(0.04), 0.004], [[-0.04, 0.18, 0.16], [-0.034, 0.215, 0.19], [0.034, 0.21, 0.185], [0.04, 0.18, 0.16]], HIDED, ['hips', 'spine'], 14); crownMark(s, (u, v) => [(u - 0.5) * 0.3, Y(0.04) + (0.5 - v) * 0.2, 0.2], [0.5, 0.55], [0.22, 0.42], BRASS, ['hips', 'spine'], [0, H, 0], 0.016);
  strap(s, HIDE, [-0.16, Y(0.98), 0.16], [0.15, Y(0.1), 0.19], { w: 0.026, bulge: 0.05, buckle: BRASS });
  // Fuchsschwanz am Gürtel, Messer, erbeutete Pfoten
  for (let i = 0; i < 3; i++) lock(s, i ? BROWN : HARE, TAIL.map((q, j): V3 => [q[0] + (i - 1) * 0.02 * j, q[1] - (i ? 0 : 0.06) * j, q[2] - 0.015 * i]), 0.07 - i * 0.008, { skin: ['schweif0', 'schweif1'], steps: 6, flat: 0.8, root: 0.3 });
  s.at([-0.2, H - 0.06, 0.1], [0.1, 0.5, 0.16], 1, () => { s.loft([[-0.26, 0.012, 0.01], [-0.2, 0.03, 0.018], [0, 0.04, 0.024], [0.01, 0.03, 0.016]].map(([y, x, z]) => ({ p: [0, y!, 0] as V3, r: [z!, x!] as [number, number] })), HIDED, { skin: 'hips', seg: 7, caps: true, crease: 35 }); s.tube([[0, 0.0, 0], [0, 0.07, 0], [0.005, 0.14, 0.01]], 0.02, TOOTH, { skin: 'hips', seg: 6, steps: 3 }); });
  s.both((g) => { trouser(s, PANTS, { r: 1.15, baggy: 0.08, to: 0.68 }); boot(s, HIDED, { size: 1.5, shaft: 0.7, sole: IRON, toe: 0.1 }); const l = rig.at('shinL'); // Beinwickel aus Fell, über Kreuz verschnürt
    for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * PI + r * 0.5, x = Math.sin(a), z = Math.cos(a), q = 0.088, y = l[1] - 0.02 - r * 0.15; s.horn([[l[0] + x * q * 0.7, y + 0.05, z * q * 0.7 - 0.012], [l[0] + x * (q + 0.035), y - 0.02, z * (q + 0.035) - 0.012], [l[0] + x * (q + 0.02), y - 0.17, z * (q + 0.02) - 0.012]], 0.06, g > 0 ? (i % 2 ? WOLFD : WOLF) : i % 2 ? DARK : BROWN, { skin: 'shinL', seg: 5, steps: 2, flat: 0.6, taper: 1.8, crease: 62 }); }
    for (const y of [-0.1, -0.24]) band(s, [l[0], l[1] + y, -0.012], [[-0.012, 0.09, 0.095], [-0.006, 0.115, 0.12], [0.006, 0.115, 0.12], [0.012, 0.09, 0.095]], HIDE, 'shinL', 8); });

  // ---- Arme und Schulterfelle: links Wolf, rechts brauner Bär
  s.both((g) => { sleeve(s, COAT, { r0: 0.098, r1: 0.07, to: 0.86, puff: 0.1, folds: 1.2 }); fist(s, HIDE, { size: 1.75 }); foreFrame(s, () => { const L = rig.body.armL; for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * PI + r * 0.5, c = Math.cos(a), d = Math.sin(a), y = -L * (0.34 + r * 0.26); s.horn([[c * 0.05, y + 0.04, d * 0.05], [c * 0.115, y - 0.05, d * 0.115], [c * 0.09, y - 0.18, d * 0.09]], 0.054, g > 0 ? (i % 2 ? WOLF : WOLFD) : i % 2 ? BROWN : DARK, { skin: 'foreL', seg: 5, steps: 2, flat: 0.6, taper: 1.8, crease: 62 }); } }); });
  const drape = (a: Paint, b: Paint, n: number) => armFrame(s, () => { for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const w = -1.7 + (i / (n - 1)) * 3.4 + r * 0.2, c = Math.cos(w), d = Math.sin(w), y = 0.09 - r * 0.1, l = 0.19 + 0.08 * hash(i + r * 7), q = 0.085 + r * 0.03; s.horn([[c * q, y + 0.05, d * q], [c * (q + 0.07), y - l * 0.25, d * (q + 0.07)], [c * (q + 0.05), y - l, d * (q + 0.05)]], 0.072, (i + r) % 3 ? a : b, { skin: ['armL', 'shL'], seg: 5, steps: 3, flat: 0.55, taper: 1.9, crease: 62, noOcc: r > 0 }); } });
  drape(WOLFD, WOLF, 5); s.right(() => drape(DARK, BROWN, 5));
  s.loft([[0.72, 0.22, 0.15, 0.18], [0.84, 0.29, 0.17, 0.22], [1.0, 0.27, 0.15, 0.21], [1.14, 0.17, 0.12, 0.17], [1.24, 0.09, 0.09, 0.1]].map(([t, x, z, b]) => ({ p: [0, Y(t!), 0.0] as V3, r: [x!, z!] as [number, number], back: b!, n: 2.2 })), BROWN, { skin: ['chest', 'shR', 'shL'], seg: 14, flat: true, crease: 60, hatch: 0 });
  pelt(s, BROWN, HARE, { a0: 0.5, a1: 2 * PI - 0.5, r: [0.15, 0.13], y: sh + 0.11, z: 0.02, rows: 3, n: 13, len: 0.16, w: 0.06, skin: 'chest', step: [0.06, 0.075], rise: 0.02 });

  // ---- Kopf: hageres Gesicht, darüber der Wolf
  visage(s, FACE); hairCap(s, GREY, { r: 1.05, front: 0.14 }); strands(s, GREY, Array.from({ length: 11 }, (_, i) => { const a = 1.15 + (i / 10) * (2 * PI - 2.3), x = Math.sin(a), z = Math.cos(a), l = 0.16 + 0.12 * hash(i), q = h * 0.4; return { pts: [[x * q * 0.8, hd[1] + h * 0.86, hd[2] + z * q * 0.8], [x * (q + 0.05), hd[1] + h * 0.6, hd[2] + z * (q + 0.05)], [x * (q + 0.05), hd[1] + h * 0.6 - l, hd[2] + z * (q + 0.06)]] as V3[], r: 0.03 }; }));
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.03; s.horn([[x, hd[1] + h * 0.07, hd[2] + h * 0.4 - Math.abs(x) * 0.4], [x * 1.1, hd[1] - h * 0.12, hd[2] + h * 0.46], [x * 0.7, hd[1] - h * (0.38 - Math.abs(x) * 2), hd[2] + h * 0.44]], 0.02, GREY, { skin: 'head', seg: 4, steps: 3, taper: 1.7, noOcc: true }); } // Ziegenbart
  { const W = 'x_haube', cx: V3 = [0, hd[1] + h * 0.55, hd[2]], P = (x: number, y: number, z: number): V3 => [cx[0] + x * h * 1.14, cx[1] + y * h * 1.1, cx[2] + z * h * 1.08], cap: Fn = (u, v) => { const a = lerp(-2.5, 2.5, u) + PI, e = lerp(1.5, -0.55 - 0.25 * Math.max(0, -Math.cos(a - PI)), v), c = Math.cos(e), f = 1 + 0.03 * Math.sin(u * 40); return P(Math.sin(a) * c * 0.53 * f, 0.04 + Math.sin(e) * 0.56, Math.cos(a) * c * 0.58 * f - 0.03); };
    s.cloth(cap, WOLFD, { skin: W, nu: 14, nv: 6, from: cx, thick: 0.03, crease: 60, hatch: 0 });
    s.loft([{ p: P(0, 0.34, -0.3), r: [h * 0.4, h * 0.26] }, { p: P(0, 0.46, 0.06), r: [h * 0.4, h * 0.26] }, { p: P(0, 0.42, 0.42), r: [h * 0.36, h * 0.22] }, { p: P(0, 0.31, 0.66), r: [h * 0.24, h * 0.16] }, { p: P(0, 0.25, 0.92), r: [h * 0.16, h * 0.12] }, { p: P(0, 0.22, 1.08), r: [h * 0.1, h * 0.085] }], WOLF, { skin: W, seg: 9, caps: true, crease: 55, hatch: 0.2, shade: (a) => 0.9 + 0.2 * Math.max(0, -Math.sin(a)) });
    s.ball(P(0, 0.27, 1.12), [h * 0.09, h * 0.07, h * 0.06], VOID, { skin: W, seg: 6, rows: 4, noOcc: true });
    s.both(() => { s.horn([P(0.27, 0.6, -0.04), P(0.42, 0.86, -0.1), P(0.4, 1.16, -0.06)], h * 0.18, WOLF, { skin: W, seg: 5, steps: 3, flat: 0.5, taper: 1.5 }); s.horn([P(0.29, 0.64, 0.03), P(0.42, 0.84, 0.0), P(0.4, 1.02, 0.01)], h * 0.1, DARK, { skin: W, seg: 4, steps: 2, flat: 0.4, taper: 1.4, noOcc: true }); s.ball(P(0.2, 0.51, 0.52), [h * 0.09, h * 0.05, h * 0.07], VOID, { skin: W, seg: 6, rows: 4, noOcc: true });
      for (const [z, l] of [[0.95, 0.2], [0.8, 0.13], [0.66, 0.1]] as const) s.horn([P(0.13 + (0.95 - z) * 0.25, 0.17, z), P(0.135 + (0.95 - z) * 0.25, 0.17 - l * 0.5, z), P(0.12 + (0.95 - z) * 0.25, 0.17 - l, z - 0.02)], h * 0.035, TOOTH, { skin: W, seg: 4, steps: 2, noOcc: true });
      for (let i = 0; i < 4; i++) { const p = P(0.47 - i * 0.02, 0.02 - i * 0.13, 0.14 - i * 0.17); s.horn([p, [p[0] + 0.03, p[1] - 0.05, p[2] - 0.01], [p[0] + 0.012, p[1] - 0.14, p[2] - 0.02]], 0.04, i % 2 ? WOLF : WOLFD, { skin: W, seg: 5, steps: 2, flat: 0.6, taper: 1.8, crease: 62 }); } }); for (const [x, l] of [[0.06, 0.11], [-0.1, 0.15], [0.17, 0.08]] as const) icicle(s, P(x, 0.17, 0.78 - Math.abs(x)), P(x, 0.17 - l * 3, 0.8 - Math.abs(x)), 0.018, FROST, W); }

  // ---- Tragegestell: Leiterrahmen, Bündel, Fallen, Rute mit Köderlampe
  s.keep(() => {
    const G = 'x_gestell'; for (const g of [1, -1]) s.tube([[g * 0.17, Y(-0.12), -0.3], [g * 0.18, Y(0.6), -0.3], [g * 0.2, sh + 0.34, -0.36]], 0.024, WOOD, { skin: G, seg: 6, steps: 4, hatch: 0 }); for (const y of [Y(0.0), Y(0.5), sh + 0.14, sh + 0.28]) s.tube([[-0.22, y, -0.31], [0.22, y + 0.01, -0.31]], 0.021, WOOD, { skin: G, seg: 6, steps: 1, hatch: 0 });
    s.at([0, Y(0.62), -0.39], [0, 0, PI / 2], 1, () => s.loft([[-0.24, 0.07], [-0.22, 0.11], [0, 0.125], [0.22, 0.11], [0.24, 0.07]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), HARE, { skin: G, seg: 9, caps: true, crease: 45, hatch: 1.3 })); for (const x of [-0.12, 0.12]) s.at([x, Y(0.62), -0.39], [0, 0, PI / 2], 1, () => band(s, [0, 0, 0], [[-0.018, 0.11, 0.11], [-0.01, 0.134, 0.134], [0.01, 0.134, 0.134], [0.018, 0.11, 0.11]], HIDED, G, 9));
    s.both(() => s.tube([[0.15, Y(0.2), -0.28], [0.22, Y(0.6), -0.1], [0.19, sh + 0.12, 0.0], [0.15, Y(0.94), 0.17], [0.19, Y(0.55), 0.17], [0.2, Y(0.2), -0.02]], 0.022, HIDE, { skin: ['chest', 'spine'], seg: 5, steps: 10, flat: 1.6 }));
    TRAPS.forEach((t, i) => s.at(t.p, t.rot, 1, () => trap(s, t.r, 'x_falle' + i, ['x_zahn' + i + 'a', 'x_zahn' + i + 'b'], i % 2 ? STEEL : RUST)));
    s.at(wl, [PI / 2, 0, PI / 2], 1, () => trap(s, 0.24, 'x_wurf', ['x_wurfa', 'x_wurfb']));
    s.tube(ROD, (t) => 0.028 * (1 - 0.6 * t), WOOD, { skin: 'x_rute', seg: 6, steps: 11, hatch: 0 }); for (const t of [0.3, 0.62]) { const q = curve(ROD, t); s.ball(q, 0.03, ROPE, { skin: 'x_rute', seg: 6, rows: 4, noOcc: true }); } s.tube([RE, [RE[0], RE[1] - 0.1, RE[2]]], 0.01, ROPE, { skin: 'koeder0', seg: 4, steps: 1, noOcc: true }); lantern(s, [RE[0], RE[1] - 0.09, RE[2]], 1.95, BRASS, BAIT, 'koeder1');
    s.at([RE[0], RE[1] - 0.09, RE[2]], [0, 0, 0], 1.95, () => s.loft([[-0.158, 0.044], [-0.135, 0.058], [-0.1, 0.058], [-0.074, 0.044]].map(([y, q]) => ({ p: [0, y!, 0] as V3, r: q! })), BAIT, { skin: 'koeder1', seg: 8, flat: true, caps: true, noOcc: true, line: false }));
  });
  s.weapon('R', (k) => pole(s, k, 'x_schlinge'));

  // ---- Fallen, Haube, Schlinge
  const bend = sway(40, 3.2, 0.2), axes = TRAPS.map((t) => new THREE.Quaternion().setFromEuler(new THREE.Euler(...t.rot, 'YXZ'))), hinge = new THREE.Quaternion(), inv = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
  const extra = (c: ExtraCtx) => {
    const S = c.S, p = phases(c), w = bend(c), fresh = c.act === 'phase'; pose(S, back, 0, 0, 0, w.x * 0.5, w.y * 0.4, w.z * 0.6); S.follow(rod); pose(S, rod, 0, 0, 0, w.x * 1.1 + 0.02 * Math.sin(c.t * 1.3), w.y * 0.8, w.z * 1.2 + 0.03 * Math.sin(c.t * 0.9));
    falls.forEach(([t, a, b], i) => { // Bügel: zu = beide stehen aufrecht aneinander, auf = flach auseinandergeklappt
      const go = fresh ? c.at - 1.42 - i * 0.07 : 9, hot = c.phase < 2 ? 0 : fresh ? (go <= 0 ? 0 : 1 + 0.35 * Math.exp(-go * 6) * Math.cos(go * 30)) : 1, open = hot * 1.25 + (i ? 0.1 : 0.16) + 0.02 * Math.sin(c.t * 2 + i); S.follow(t); const out = i === 1 && heldTrap(c.act, c.u); if (out) { tuck(S, t, back); tuck(S, a, back); tuck(S, b, back); return; } S.s[t] = 1 + 0.16 * hot; for (const [q, g] of [[a, 1], [b, -1]] as const) { S.follow(q); S.s[q] = S.s[t]!; S.q[q]!.multiply(axes[i]!).multiply(hinge.setFromAxisAngle(X, g * open)).multiply(inv.copy(axes[i]!).invert()); } });
    const held = heldTrap(c.act, c.u); if (!held) { tuck(S, throwT, B.wpnL); for (const j of throwJ) tuck(S, j, B.wpnL); } else { S.s[throwT] = 1; for (const [i, g] of [[0, 1], [1, -1]] as const) { const j = throwJ[i]!; S.follow(j); pose(S, j, 0, 0, 0, 0, 0, g * 1.1); } }
    const off = c.phase < 2 ? 0 : fresh ? ramp(c.at, 0.62, 0.86) : p.a; if (c.clip === 'death') pose(S, cowl, 0, 0, 0, -1.75 * off * (1 - ramp(c.u, 0.6, 0.85)) + 0.16 * ramp(c.u, 0.6, 0.85), 0, 0); else pose(S, cowl, 0, -0.02 * off, -0.02 * off, -1.75 * off, 0, 0);
    pose(S, loop, 0, 0, noose(c.act, c.u));
  };
  // Ruhe: lauert auf die Stange gestützt, wittert und dreht den Kopf ruckartig; oder er prüft mit dem Daumen einen Fallenzahn
  const life = (c: ExtraCtx) => {
    const P = c.P, t = c.t; if (c.clip) return; const w = Math.min(1, c.speed * 3), b = Math.sin(t * 1.9) * (c.phase > 1 ? 1.4 : 1); P[C.chest]! += -0.035 * b; P[C.spine]! += 0.015 * b + 0.1 * w; P[C.head]! += 0.03 * Math.sin(t * 1.9 - 0.8) - 0.1 * w; P[C.L + 1]! += 0.02 * b; P[C.dR + 2]! += 1 * w; P[C.dR + 1]! -= 0.4 * w; P[C.R + 1]! -= 0.12 * w;
    if (c.phase > 1) { const n = 1 - 0.4 * w, a = t * 2.6, s = Math.sin(a); P[C.hip]! += 0.06 * s * n; P[C.hip + 1]! -= (0.09 + 0.03 * Math.cos(a * 2)) * n; P[C.hipR]! += 0.08; P[C.hipR + 1]! += 0.1 * s * n; P[C.spine]! += 0.08; P[C.chest + 1]! += 0.1 * Math.sin(a - 0.5) * n; P[C.head]! -= 0.18; P[C.head + 1]! -= 0.14 * Math.sin(a - 0.7) * n; P[C.L]! += 0.16 * n; P[C.L + 1]! += 0.14 * n; } // wiegt sich geduckt von Bein zu Bein wie ein Wolf vor dem Sprung
    const g = gesture(c, 5, 2.2), q = g.k, snap = (x: number) => Math.tanh(Math.sin(x) * 5); if (g.n % 2) { P[C.head]! -= 0.22 * q; P[C.head + 1]! += (0.5 * snap(g.u * 9)) * q; P[C.head + 2]! += 0.12 * snap(g.u * 9 + 1) * q; P[C.hip + 1]! -= 0.05 * q; P[C.chest + 1]! += 0.12 * snap(g.u * 9) * q; }
    else { P[C.L]! += -0.34 * q; P[C.L + 1]! += (0.36 + 0.03 * Math.sin(g.u * 30)) * q; P[C.L + 2]! += 0.1 * q; P[C.head]! += 0.2 * q; P[C.head + 1]! += 0.2 * q; P[C.head + 2]! += 0.2 * q; P[C.spine]! += 0.06 * q; }
  };
  return {
    key: 'lodge_warden', geometry: s.finish(), rig, style: 'staff', height: 2.15, size: 1.06, bound: 3.4, tip: [0, 0, POLE_TIP], extra, life, clips: LODGE_CLIPS, moves: LODGE_MOVES, dissolve: '#d9c8a4', wind: 1.2, opts: { grip2: 0.42, wide: 0.07, toeOut: 0.24, reach: POLE_TIP },
    stance: ULF,
    gait: { swing: 0.35, swingR: 0.05, sway: 0.7, bob: 0.7, stride: 1.1, lean: 1.2, lift: 1.1 },
  };
}

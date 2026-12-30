/** Gunnar, der Eintreiber: fassrunder Steuermann des Fürsten. Weißer Mühlsteinkragen, Dienstpanzer unter Mehlstaub, am Gürtel prall gefüllte Geldsäcke. Er schwingt einen Mühlstein an der Kette; in dessen Furchen sitzt das Eis (sein einziges Licht). Phase 2: Der zu enge Panzer springt ab, darunter trägt er das unterschlagene Geld als Münzweste, und am Stein wachsen Eiszacken. */
import * as THREE from 'three';
import type { Actor } from '../../../contracts/sim';
import type { GameSession } from '../../../contracts/app';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Skin } from '../core/sculpt';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { armFrame, boot, cloth, fist, foreFrame, stone } from '../parts/body';
import { visage, type FaceOpt } from '../parts/face';
import { pauldron, skirt, skirtChains } from '../parts/gear';
import { gesture } from './bosses_gesture';
import { PI, hash, lerp, phases, soft, tuck } from './bosses_b_parts';
import { surface } from './enemies_a_util';
import { icicle, snowPad } from './enemies_d_glacier';
import { book, feather, sleeve, trouser } from './npcs_parts';
import { BRASS, COLD, FLOUR, FROST, GOLD, HIDE, HIDED, IRON, STEEL, STEELD, WOOD, aimQ, band, crownMark, fling, hull, link, ramp, raw, trunkOf } from './wardens_a_kit';
import { GUNNAR, MILL_CLIPS, MILL_MOVES, stoneGone, stoneReach } from './wardens_a_mill_clips';

const COAT = cloth('#747850', '#5b5f40', raw), COATL = cloth('#a9a57c', undefined, raw), PANTS = cloth('#5b5348', '#453f38', raw), SACK = cloth('#b79f74', '#94805b', raw), GRIT = stone('#b9ae9b', '#d2c8b5', { raw: true, noise: 0.22 }), GRITD = stone('#857b6e', '#6d655b', raw), RUFF = cloth('#efe8d8', '#d9cfba', { raw: true, noise: 0.06, glow: 0.34, ao: false }), HAIR = cloth('#6b5a4a', '#cfc6b4', { raw: true, noise: 0.15 });
const FACE: FaceOpt = { tone: '#d0a184', deep: '#8a5a50', warm: '#cc7f66', iris: '#4a5a3c', nose: [1.2, 1.7, 0.2], brow: HAIR, browW: 1.7, browTilt: 0.9, lids: 0.55, age: 0.4, jaw: 1.5, cheek: 1.75, smile: -0.2, lit: 1.42 };
/** Abstand Faust – Steinmitte, Halbmesser, halbe Dicke */ const REACH = 1.02, R = 0.41, TH = 0.09;

/** Mühlstein um den lokalen Ursprung, Achse +Y, Kette bei −Z */
function millstone(s: Sculpt, k: string, spikes: string) {
  const o = { skin: k, noOcc: true } as const, cut = (a: number, r: number) => 0.5 + 0.5 * Math.sin(a * 24 + r * 3.4);
  for (const g of [1, -1]) {
    surface(s, (u, v) => { const a = u * 2 * PI, r = lerp(0.075, R * 0.985, v); return [Math.sin(a) * r, g * (TH + 0.004 - 0.02 * (cut(a, v) > 0.6 ? 1 : 0) * (v > 0.1 && v < 0.95 ? 1 : 0)), Math.cos(a) * r]; }, GRIT, { ...o, nu: 72, nv: 3, from: [0, 0, 0], crease: 28, hatch: 1.5, shade: (u, v) => (cut(u * 2 * PI, v) > 0.6 ? 0.62 : 1.08) });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI + 0.1; s.crack((u, v) => { const r = 0.12 + v * (R - 0.15), b = a + (u - 0.5) * 0.4 - v * 0.32; return [Math.sin(b) * r, g * (TH + 0.004), Math.cos(b) * r]; }, [[0.5, 0.02], [0.52, 0.34], [0.47, 0.68], [0.5, 1]], 0.017, COLD, { skin: k, from: [0, 0, 0], lift: 0.007 }); }
    band(s, [0, g * TH, 0], [[-0.01, 0.15, 0.15], [0.02, 0.145, 0.145], [0.028, 0.12, 0.12], [0.028, 0.07, 0.07], [0.02, 0.002, 0.002]].map(([y, x, z]) => [g * y!, x!, z!] as const), IRON, k, 8);
  }
  s.loft([[-TH - 0.004, 0.985], [-TH * 0.8, 1], [TH * 0.8, 1], [TH + 0.004, 0.985]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: R * r! })), GRITD, { ...o, seg: 24, crease: 30, flat: true });
  for (const y of [-0.045, 0.045]) band(s, [0, y, 0], [[-0.02, R, R], [-0.016, R + 0.018, R + 0.018], [0.016, R + 0.018, R + 0.018], [0.02, R, R]], IRON, k, 24); // Eisenreifen
  s.tube([[-0.07, 0, -R], [-0.06, 0, -R - 0.07], [0, 0, -R - 0.11], [0.06, 0, -R - 0.07], [0.07, 0, -R]], 0.024, IRON, { ...o, seg: 5, steps: 6 });
  for (let i = 0; i < 11; i++) { const a = PI + ((i + 1) / 12) * 2 * PI, l = 0.15 + 0.11 * hash(i), q = (r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r]; icicle(s, q(R - 0.02, 0), q(R + l, i % 2 ? 0.03 : -0.03), 0.062, FROST, spikes); }
}
/** Geldsack: praller Boden, abgebundener Hals, oben quellen Münzen heraus */
function purse(s: Sculpt, c: V3, r: number, skin: Skin, coins = 5) {
  s.loft([[-0.95, 0.3], [-0.8, 0.72], [-0.35, 1], [0.1, 0.95], [0.5, 0.62], [0.72, 0.34], [0.8, 0.32], [1.05, 0.5]].map(([y, k]) => ({ p: [c[0], c[1] + y! * r, c[2]] as V3, r: r * k!, f: (a: number) => 1 + 0.05 * Math.sin(a * 6) * (y! > 0 ? 1 : 0.3) })), SACK, { skin, seg: 10, flat: true, caps: 'start', crease: 55, hatch: 0.2, shade: (a, v) => 0.95 + 0.16 * Math.sin(a * 6) * v });
  band(s, [c[0], c[1] + 0.76 * r, c[2]], [[-0.02, 0.33 * r, 0.33 * r], [0, 0.42 * r, 0.42 * r], [0.02, 0.33 * r, 0.33 * r]], HIDED, skin, 8);
  for (let i = 0; i < coins; i++) { const a = i * 2.4, q = i ? 0.3 * r : 0; coin(s, [c[0] + Math.sin(a) * q, c[1] + r * (1.02 + 0.05 * (i % 3)), c[2] + Math.cos(a) * q], [0.5 * Math.cos(a), 0, 0.5 * Math.sin(a)], r * 0.24, skin); }
}
const coin = (s: Sculpt, p: V3, rot: V3, r: number, skin: Skin) => s.at(p, rot, 1, () => s.loft([[-0.012, 1], [0.012, 1], [0.014, 0.74]].map(([y, k]) => ({ p: [0, y!, 0] as V3, r: r * k! })), GOLD, { skin, seg: 7, caps: 'end', flat: true, crease: 30, noOcc: true }));

export function millWarden(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.36, legL: 0.34, ankle: 0.12, foot: 0.2, hipW: 0.2, spine: 0.22, chest: 0.27, shW: 0.4, shH: 0.2, neckH: 0.24, neck: 0.06, armU: 0.38, armL: 0.36, head: 0.31 })); rig.pos[3 * 3 + 2] = 0.04; rig.pos[4 * 3 + 2] = 0.07;
  const H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), h = rig.body.head, Y = (t: number) => H + (sh - H) * t, mid: V3 = [0, Y(0.4), 0];
  const coat = { y0: Y(0.02), y1: 0.27, r0: [0.44, 0.42] as [number, number], r1: [0.56, 0.54] as [number, number], az: [0.62, 2 * PI - 0.62] as [number, number], n: 6, segs: 2, name: 'schoss' }, cn = skirtChains(rig, { ...coat, stiff: 0.09, gravity: 8, drag: 4, pad: 0.12 });
  const hang = (n: string, p: V3) => rig.chain(n, 'hips', [p, [p[0] * 1.03, p[1] - 0.1, p[2] * 1.03], [p[0] * 1.05, p[1] - 0.42, p[2] * 1.05]], { stiff: 0.06, gravity: 12, drag: 2.4, pad: 0.12 }), S1: V3 = [0.46, H + 0.06, 0.24], S2: V3 = [-0.42, H + 0.04, 0.3]; hang('sack', S1); hang('geld', S2);
  // Vorderpanzer in drei Stücken: springt beim Phasenwechsel ab
  const BITS: { at: V3; d: V3 }[] = [{ at: [0.2, Y(0.55), 0.45], d: [0.9, 0.7, 1] }, { at: [-0.2, Y(0.55), 0.45], d: [-0.9, 0.8, 1] }, { at: [0, Y(0.1), 0.5], d: [0.1, 0.4, 1.3] }], bits = BITS.map((b, i) => rig.bone('x_platte' + i, 'chest', b.at));
  const w0 = rig.at('wpnR'), at = (z: number): V3 => [w0[0], w0[1], w0[2] + z], block = rig.bone('x_stein', 'wpnR', at(REACH)), teeth = rig.bone('x_zacken', 'x_stein', at(REACH)), LINKS = 6, chain = Array.from({ length: LINKS }, (_, i) => rig.bone('x_glied' + i, 'wpnR', at(0.2 + i * 0.08)));
  const s = new Sculpt(rig, detail), sk: Skin = ['hips', 'spine', 'chest'];

  // ---- Leib: ein Fass, vorn am weitesten; darüber der Dienstrock
  const T = [[-0.32, 0.29, 0.27, 0.26], [-0.12, 0.42, 0.42, 0.33], [0.14, 0.475, 0.51, 0.36], [0.4, 0.475, 0.49, 0.37], [0.66, 0.45, 0.41, 0.36], [0.88, 0.41, 0.3, 0.32], [1.0, 0.32, 0.22, 0.27], [1.12, 0.17, 0.15, 0.18]] as const, trunk = trunkOf(Y, T);
  hull(s, Y, T, COAT, sk, { seg: 20 });
  // Münzweste: Reihe über Reihe aufgenäht, vom Panzer verdeckt
  for (let j = 0; j < 7; j++) { const n = j < 1 || j > 5 ? 8 : 10; for (let i = 0; i < n; i++) { const a = lerp(-0.98, 0.98, (i + (j % 2) * 0.5) / (n - 0.5)), t = 0.86 - j * 0.125, q = trunk(a, t, 0.012), q2 = trunk(a, t - 0.08, 0.012); s.at(q, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.sin(a), -(Math.hypot(q2[0], q2[2]) - Math.hypot(q[0], q[2])) / Math.max(0.02, q2[1] - q[1]) * -0.6 + 0.12, Math.cos(a)).normalize()), 1, () => s.loft([[-0.02, 1], [0.013, 1], [0.017, 0.7]].map(([y, k]) => ({ p: [0, y!, 0] as V3, r: 0.054 * k! })), GOLD, { skin: ['spine', 'chest'], seg: 7, caps: 'end', flat: true, crease: 30, noOcc: true })); } }
  // Dienstpanzer: zwei Bruststücke und das Bauchblech, von Riemen zusammengehalten
  const chestF = (g: number) => (u: number, v: number): V3 => { const a = g * lerp(0.03, 1.2, u); return trunk(a, lerp(0.95 - 0.06 * (1 - u) ** 3, 0.36 - 0.05 * (1 - u), v), 0.045); };
  for (const [i, g] of [[0, 1], [1, -1]] as const) { const f = chestF(g); s.plate(f, STEEL, { skin: 'x_platte' + i, trimPaint: STEELD, nu: 7, nv: 5, trim: 0.08, from: mid, thick: 0.03, studs: 5, studPaint: BRASS, hatch: 0.9 }); for (const v of [0.3, 0.72]) s.cloth((u, w) => trunk(g * lerp(-0.1, 0.42, u), 0.95 - 0.58 * v + (0.5 - w) * 0.07, 0.085), HIDE, { skin: 'x_platte' + i, nu: 3, nv: 1, from: mid, thick: 0.012 }); }
  crownMark(s, (u, v) => chestF(1)(u, v), [0.5, 0.52], [0.2, 0.26], BRASS, 'x_platte0', mid, 0.052);
  s.plate((u, v) => { const a = lerp(-1.12, 1.12, u); return trunk(a, lerp(0.36, -0.02 - 0.05 * Math.cos(a), v), 0.05); }, STEELD, { skin: 'x_platte2', trimPaint: STEEL, nu: 9, nv: 3, trim: 0.09, from: mid, thick: 0.028, studs: 7, studPaint: BRASS });
  s.plate((u, v) => trunk(PI + lerp(-1.05, 1.05, u), lerp(0.94, 0.18, v), 0.025), STEEL, { skin: ['chest', 'spine'], trimPaint: STEELD, nu: 8, nv: 4, trim: 0.07, from: mid, thick: 0.026 });
  s.both(() => { for (const t of [0.72, 0.4]) s.cloth((u, v) => trunk(lerp(1.0, 2.25, u), t + (0.5 - v) * 0.09, 0.03), HIDE, { skin: ['chest', 'spine'], nu: 4, nv: 1, from: mid, thick: 0.012 }); });

  // ---- Rockschöße, Gürtel mit den Geldsäcken, Dienstbuch
  skirt(s, cn, COAT, { ...coat, nu: 24, nv: 5, folds: 0.6, foldN: 8, hem: COATL, edge: COATL });
  band(s, [0, H + 0.0, 0.01], [[-0.06, 0.42, 0.42], [-0.05, 0.46, 0.46], [0.05, 0.48, 0.49], [0.06, 0.45, 0.46]], HIDED, ['hips', 'spine'], 18);
  s.plate((u, v) => [(u - 0.5) * 0.2, H + 0.0 + (0.5 - v) * 0.16, 0.5 - (u - 0.5) ** 2 * 0.1], BRASS, { skin: ['hips', 'spine'], trimPaint: GOLD, nu: 2, nv: 2, trim: 0.22, from: [0, H, 0], thick: 0.024 });
  purse(s, [S1[0] * 1.06, S1[1] - 0.2, S1[2] * 1.1], 0.19, 'sack1', 6); purse(s, [S2[0] * 1.06, S2[1] - 0.16, S2[2] * 1.06], 0.135, 'geld1', 4); purse(s, [0.33, H - 0.09, -0.35], 0.12, 'hips', 3);
  for (const [p, n] of [[S1, 'sack0'], [S2, 'geld0']] as const) s.tube([p, [p[0] * 1.05, p[1] - 0.08, p[2] * 1.05]], 0.02, HIDED, { skin: n, seg: 5, steps: 1, noOcc: true });
  book(s, [-0.36, H - 0.12, -0.3], [0.1, 0.14, 0.04], HIDE, 'hips', { rot: [0, -0.7, 0.12], clasp: BRASS });
  s.both(() => { trouser(s, PANTS, { r: 1.75, baggy: 0.12, to: 0.72 }); boot(s, HIDED, { size: 2.1, shaft: 0.6, sole: IRON, cuff: HIDE, toe: 0.12 }); });

  // ---- Arme: weite Ärmel, helle Umschläge, Lederhandschuhe, kleine Dienstkacheln
  s.both((g) => { sleeve(s, COAT, { r0: 0.15, r1: 0.105, to: 0.86, puff: 0.22, folds: 1.3, cuff: COATL, cuffLen: 0.13, cuffR: 0.03 }); fist(s, HIDE, { size: 2.1 }); pauldron(s, STEEL, { trim: g > 0 ? BRASS : STEELD, size: g > 0 ? 1.75 : 1.5, layers: 3, flare: 0.14 }); });
  armFrame(s, () => snowPad(s, [0.02, 0.17, 0], [0.19, 0.2], [0, 0, -0.35], ['shL', 'armL'], FLOUR, { seed: 6, h: 0.045 })); s.right(() => armFrame(s, () => snowPad(s, [0.0, 0.145, 0.02], [0.15, 0.16], [0, 0, -0.35], ['shL', 'armL'], FLOUR, { seed: 9, h: 0.04 })));
  foreFrame(s, () => { for (const y of [0.72, 0.8]) band(s, [0, -rig.body.armL * y, 0], [[-0.012, 0.13, 0.13], [0, 0.15, 0.15], [0.012, 0.13, 0.13]], GOLD, 'foreL', 9); }); // Armreife, auch nicht seine

  // ---- Mühlsteinkragen: zwei Lagen steifer Falten, voll Mehl
  const ruff = (r1: number, y: number, ph: number, n: number) => s.cloth((u, v) => { const a = u * 2 * PI, r = lerp(0.15, r1, v), c = Math.cos(a); return [Math.sin(a) * r, y + 0.05 * Math.sin(a * n + ph) * v ** 0.7 - 0.035 * v - 0.06 * v * Math.max(0, c), 0.045 + c * r * (c > 0 ? 0.98 : 0.86)]; }, RUFF, { skin: ['chest', 'neck'], nu: n * 4, nv: 2, side: -1, thick: 0.02, crease: 40, hatch: 0, shade: (u) => 0.94 + 0.16 * Math.sin(u * 2 * PI * n + ph) });
  ruff(0.43, sh + 0.085, 0, 15); ruff(0.36, sh + 0.15, 1.6, 13);

  // ---- Kopf: rotes, feistes Gesicht, gezwirbelter Schnurrbart, Dienstkappe mit Schreibfeder
  visage(s, FACE); const top = hd[1] + h;
  s.both(() => { s.horn([[0.008, hd[1] + h * 0.235, hd[2] + h * 0.475], [h * 0.2, hd[1] + h * 0.2, hd[2] + h * 0.47], [h * 0.45, hd[1] + h * 0.2, hd[2] + h * 0.36], [h * 0.6, hd[1] + h * 0.42, hd[2] + h * 0.3], [h * 0.5, hd[1] + h * 0.52, hd[2] + h * 0.33]], h * 0.1, HAIR, { skin: 'head', seg: 6, steps: 8, taper: 1.9, flat: 0.8, noOcc: true }); s.ball([h * 0.17, hd[1] - h * 0.02, hd[2] + h * 0.2], [h * 0.24, h * 0.16, h * 0.22], { c: '#c8957a', raw: true, noise: 0.05, stipple: true, ao: false, glow: 0.3 }, { skin: 'head', seg: 8, rows: 5, noOcc: true }); });
  for (let i = 0; i < 11; i++) { const a = 1.5 + (i / 10) * (2 * PI - 3.0), x = Math.sin(a), z = Math.cos(a), q = h * 0.4; s.horn([[x * q * 0.92, hd[1] + h * 0.66, hd[2] + z * q], [x * (q + 0.03), hd[1] + h * 0.5, hd[2] + z * (q + 0.03)], [x * (q + 0.015), hd[1] + h * 0.28, hd[2] + z * (q + 0.02)]], 0.034, HAIR, { skin: 'head', seg: 5, steps: 3, taper: 1.8, flat: 0.7, noOcc: true }); }
  s.at([0.015, top - h * 0.2, hd[2] - 0.015], [-0.12, 0, -0.13], 1, () => { band(s, [0, 0, 0], [[-0.03, h * 0.41, h * 0.45], [-0.02, h * 0.46, h * 0.5], [0.05, h * 0.47, h * 0.51], [0.06, h * 0.43, h * 0.47]], HIDED, 'head', 14); s.loft([[0.05, 0.44], [0.09, 0.56], [0.13, 0.55], [0.16, 0.36], [0.17, 0.03]].map(([y, r]) => ({ p: [0, y!, -0.01] as V3, r: [r! * h, r! * h * 1.06] as [number, number] })), COAT, { skin: 'head', seg: 14, caps: 'end', crease: 40, hatch: 1.2 }); crownMark(s, (u, v) => [(u - 0.5) * 0.3, 0.09 - v * 0.12, h * 0.52], [0.5, 0.55], [0.26, 0.42], GOLD, 'head', [0, 0, 0], 0.014);
    feather(s, [[h * 0.42, 0.02, 0.02], [h * 0.62, 0.18, -0.07], [h * 0.6, 0.38, -0.22], [h * 0.36, 0.5, -0.42]], 0.06, cloth('#efe6cc', '#cbbd98', { raw: true, glow: 0.2, ao: false }), 'head', { side: [0.2, 0.55, 0.8], n: 8 }); snowPad(s, [-0.02, 0.155, -0.02], [0.13, 0.14], [0.05, 0, 0.06], 'head', FLOUR, { seed: 3, h: 0.03 }); });
  snowPad(s, [-0.05, sh + 0.035, -0.26], [0.2, 0.1], [-0.6, 0, 0.1], 'chest', FLOUR, { seed: 5, h: 0.04 });

  // ---- Kette mit Mühlstein
  s.weapon('R', (k) => { const o = { skin: k, noOcc: true } as const; s.tube([[0, -0.36, 0], [0, 0.11, 0]], (t) => 0.032 + 0.004 * Math.sin(t * 30), WOOD, { ...o, seg: 7, steps: 7, hatch: 0 }); for (const y of [-0.36, -0.13, 0.11]) s.loft([[-0.02, 0.03], [-0.013, 0.045], [0.013, 0.045], [0.02, 0.03]].map(([d, r]) => ({ p: [0, y + d!, 0] as V3, r: r! })), IRON, { ...o, seg: 7, crease: 30, caps: true }); });
  s.keep(() => {
    chain.forEach((_, i) => s.at(rig.at('x_glied' + i), [0, 0, 0], 1, () => link(s, 0.052, 0.085, 0.019, STEELD, 'x_glied' + i, (i % 2) * PI * 0.5 + 0.3)));
    s.at(at(REACH), [0, 0, 0], 1, () => millstone(s, 'x_stein', 'x_zacken'));
  });

  // ---- Stein und Kette bewegen
  interface Swing { up: THREE.Vector3; k: number } const mem = new WeakMap<object, Swing>(), dir = new THREE.Vector3(), want = new THREE.Vector3(), pos = new THREE.Vector3(), seg = new THREE.Vector3(), side = new THREE.Vector3(), chestB = rig.id('chest'), K = soft();
  const extra = (c: ExtraCtx) => {
    const S = c.S, p = phases(c), hand = S.p[B.wpnR]!, wq = S.q[B.wpnR]!; let m = mem.get(S); if (!m) mem.set(S, (m = { up: new THREE.Vector3(0, 1, 0), k: 1 }));
    // Panzerstücke: fest, beim Wechsel fliegen sie nach außen davon
    const late = c.act === 'phase' ? c.at - 1.36 : c.pt - 0.05, off = c.phase < 2 ? 0 : c.pt > 9 && c.act !== 'phase' ? 9 : Math.max(0, late); bits.forEach((b, i) => { if (!fling(S, b, BITS[i]!.d, off * (1 + 0.12 * i))) tuck(S, b, chestB); });
    const gone = c.sig === 1 || stoneGone(c.clip, c.u), was = m.k; m.k = gone ? 0 : c.dt > 0.5 ? 1 : Math.min(1, m.k + c.dt * 3.5); if (gone) { tuck(S, block, B.wpnR); tuck(S, teeth, B.wpnR); } if (!was && m.k) m.up.set(0, 1, 0);
    // Scheibe: in der Luft liegt sie flach, hängend steht sie auf der Kante; die Seite wechselt sie nie
    dir.set(0, 0, 1).applyQuaternion(wq); side.set(1, 0, 0).applyQuaternion(S.q[chestB]!); want.set(0, 0.8, 0.35).addScaledVector(side.cross(dir).negate(), 0.8); want.addScaledVector(dir, -want.dot(dir)); if (want.lengthSq() < 0.02) want.copy(m.up).addScaledVector(dir, -m.up.dot(dir)); want.normalize(); if (want.dot(m.up) < 0) want.negate(); m.up.lerp(want, 1 - Math.exp(-14 * c.dt)); if (m.up.lengthSq() < 0.05) m.up.copy(want); m.up.normalize();
    pos.copy(hand).addScaledVector(dir, REACH * lerp(0.6, 1, m.k) * stoneReach(c.act, c.u)); const flat = Math.abs(m.up.y), low = R * Math.sqrt(Math.max(0, 1 - flat * flat)) + TH * flat + 0.01; if (pos.y < low) pos.y = low;
    if (!gone) { S.p[block]!.copy(pos); seg.copy(pos).sub(hand); aimQ(seg, m.up, S.q[block]!); S.s[block] = m.k; const z = p.a * (c.act === 'phase' ? ramp(c.at, 1.3, 2.1) : 1); S.p[teeth]!.copy(pos); S.q[teeth]!.copy(S.q[block]!); if (z < 0.04) tuck(S, teeth, block); else S.s[teeth] = m.k * (0.72 + 0.28 * z); }
    // Glieder: gespannt eine Gerade, sonst hängen sie durch; ohne Stein baumelt nur der Rest
    const pull = K(c, 'pull', gone && c.act ? 1 : 0, 26, 9); /* eben geworfen fliegt der Rest der Kette noch nach vorn */ const back = gone ? 0 : ramp(m.k, 0, 0.6), full = seg.length(), loose = gone ? 0 : Math.max(0.12, full - R - 0.1); if (!gone) seg.multiplyScalar(loose / Math.max(1e-6, full)); if (back < 1) { want.set(0, -0.62, 0).multiplyScalar(lerp(1, 0.15, pull)).addScaledVector(dir, lerp(0.16, 0.8, pull)); if (gone) seg.copy(want); else seg.lerp(want, 1 - back); } /* kommt der Stein zurück, zieht er die Kette erst straff */ const dist = Math.max(0.12, seg.length()), sag = Math.sqrt(Math.max(0, 0.27 - dist * dist)) * 0.32 * back; seg.normalize();
    for (let i = 0; i < LINKS; i++) { const t = (i + 0.9) / (LINKS + 0.4), b = chain[i]!; S.p[b]!.copy(hand).addScaledVector(dir, 0.1 * (1 - t)).addScaledVector(seg, dist * t); S.p[b]!.y = Math.max(0.03, S.p[b]!.y - sag * 4 * t * (1 - t)); want.copy(seg); want.y += sag * 4 * (t * 2 - 1); aimQ(want, side.set(0.2, 1, 0.3), S.q[b]!); S.s[b] = Math.min(1.7, Math.max(1, dist * 1.35)); /* weit ausgefahren ziehen sich die Glieder lang, sonst klafften Lücken */ }
  };
  // Ruhe: Bauch vor, Daumen am Gürtel. Er wiegt den Geldsack in der Hand oder zwirbelt den Bart
  const life = (c: ExtraCtx) => {
    const P = c.P, t = c.t; if (c.clip) return; const w = Math.min(1, c.speed * 3), b = Math.sin(t * 1.7) * (c.phase > 1 ? 1.5 : 1); P[C.chest]! += -0.05 * b; P[C.spine]! += -0.02 * b + 0.05 * w; P[C.R + 1]! += 0.02 * b + 0.1 * w; P[C.head]! += 0.04 * Math.sin(t * 1.7 - 0.8); P[C.hip]! += 0.02 * Math.sin(t * 0.6) * (1 - w); P[C.hipR + 2]! += 0.02 * Math.sin(t * 0.6) * (1 - w);
    if (c.phase > 1) { const a = t * 1.25, k = 1 - 0.5 * w; P[C.hip]! += 0.07 * Math.sin(a) * k; P[C.hipR + 2]! += 0.05 * Math.sin(a) * k; P[C.hipR]! -= 0.05; P[C.chest + 2]! += 0.06 * Math.sin(a - 0.5) * k; P[C.head + 2]! += 0.1 * Math.sin(a - 1) * k; P[C.head + 1]! += 0.12 * Math.cos(a - 1) * k; P[C.L]! += 0.14 * k; P[C.L + 1]! += 0.05 * Math.sin(a * 2) * k; } // nach dem vielen Drehen schwankt der Boden unter ihm
    const g = gesture(c, 6, 2.6), q = g.k; if (g.n % 2) { P[C.L]! += -0.05 * q; P[C.L + 1]! += (0.2 + 0.09 * Math.sin(g.u * 26)) * q; P[C.L + 2]! += 0.42 * q; P[C.dL + 1]! += 0.8 * q; P[C.head]! += 0.3 * q; P[C.head + 1]! += 0.42 * q; P[C.chest + 1]! += 0.1 * q; }
    else { P[C.L]! += -0.42 * q; P[C.L + 1]! += (0.86 + 0.02 * Math.sin(g.u * 34)) * q; P[C.L + 2]! += 0.44 * q; P[C.head]! -= 0.12 * q; P[C.head + 1]! -= 0.2 * q; P[C.head + 2]! += 0.1 * q; }
  };
  return {
    key: 'mill_warden', geometry: s.finish(), rig, style: 'maul', height: 2, size: 1.08, bound: 3.2, tip: [0, 0, REACH + 0.12], extra, life, clips: MILL_CLIPS, moves: MILL_MOVES, sense: stoneAway, dissolve: '#efe6cf', wind: 1, opts: { grip2: -0.24, wide: 0.12, toeOut: 0.42 },
    stance: GUNNAR,
    gait: { swing: 0.16, swingR: 0.06, sway: 1.9, bob: 1.4, stride: 0.74, lean: 0.5, lift: 0.9 },
  };
}
/** 1, solange der geworfene Stein auf dem Boden liegt */
const stoneAway = (a: Actor, s: GameSession): number => (s.state?.zones?.some((z) => z.ownerId === a.id && (z.look === 'millstone' || z.look === 'millstone_drop')) ? 1 : 0);

/**
 * Sönke, der Netzmeister: breiter toter Fischer im schiefergrünen Ölzeug, Strickmütze, Bart voller Tang. Über der linken Schulter liegt sein Stellnetz mit schweren Bleigewichten, in der Rechten der lange Bootshaken.
 * Am Rücken brennt an einem Eisenhaken die Laterne, die er seinen beiden Söhnen hinausgehängt hat. Phase 2: Er wirft sich alle Netze über, das Licht schlägt hoch, Tang und Salz wachsen an ihm.
 */
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, curve, type Skin } from '../core/sculpt';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { boot, cloth, fist, hairCap } from '../parts/body';
import { shapeOf, visage, type FaceOpt } from '../parts/face';
import { chainSkin, skirtChains } from '../parts/gear';
import { gripHand } from '../parts/grip';
import { gesture } from './bosses_gesture';
import { PI, lerp, type Fn } from './bosses_b_parts';
import { beard, sleeve, trouser } from './npcs_parts';
import { sway } from './enemies_d_glacier';
import { change, drawTrunk, hanging, ring, size, trunkOf, type Row } from './wardens_b_kit';
import { BRASS, GAZE, HIDE, HIDED, IRON, KELP, KELPD, LINEN, ROPE, ROPED, SLATE, SLATED, STEEL, STEELD, WOOD, WOOL, barnacle, coatTails, cork, gaze, kelp, lead, lit, mesh, netRoll, raw, rope, salt, shipLamp, tongue, type Tails } from './bosses_d_kit';
import { NET_CLIPS, NET_MOVES, slideOf, swungNet, thrownNet } from './bosses_d_net_clips';

const HAIR = cloth('#cfd0bb', '#a3a88c', { raw: true, noise: 0.2 }), NET = cloth('#c9ba8b', '#a39468', { raw: true, noise: 0.35 }), PATCH = cloth('#7d9488', '#64786e', raw);
const FACE: FaceOpt = { tone: '#bcb7a0', deep: '#6b7266', warm: '#b3a48c', iris: '#d8d3ae', irisGlow: 0.5, nose: [1.2, 1.7, 0.6], brow: HAIR, browW: 2.1, browTilt: -0.5, lids: 0.6, age: 1, jaw: 1.5, cheek: 1.3, gaunt: 0.5, smile: -0.7, lit: 1.42 };
const TIP = 1.4, BUTT = -0.82;

/** Bootshaken im Waffenrahmen: gerade Spitze und ein starker, zurückgebogener Haken */
function gaff(s: Sculpt, k: string) {
  const o = { skin: k, noOcc: true } as const; s.tube([[0, BUTT, 0], [0.012, -0.3, 0.004], [-0.008, 0.4, 0], [0, 1.0, 0]], (t) => 0.036 * (1 + 0.05 * Math.sin(t * 21)), WOOD, { ...o, seg: 7, steps: 9, hatch: 0 });
  s.loft([[0.86, 0.036], [0.88, 0.056], [1.02, 0.052], [1.1, 0.036]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), STEELD, { ...o, seg: 7, caps: true, crease: 30 });
  s.at([0, 0, 0], [0, 1.15, 0], 1, () => { s.blade([{ y: 1.06, w: 0.03, t: 0.026 }, { y: 1.16, w: 0.058, t: 0.028 }, { y: TIP - 0.04, w: 0.004, t: 0.008 }], STEELD, STEEL, o); // Spitze und Haken stehen quer zur Hand, so sieht man sie von vorn und von oben
    s.horn([[0.02, 0.98, 0], [0.17, 1.17, 0], [0.38, 1.12, 0], [0.43, 0.9, 0], [0.34, 0.72, 0], [0.25, 0.7, 0]], 0.056, STEEL, { ...o, seg: 6, steps: 12, flat: 0.75, taper: 2.6 }); });
  for (const [a, b] of [[-0.16, 0.12], [0.34, 0.42], [BUTT + 0.02, BUTT + 0.1]] as const) s.loft([[a - 0.01, 0.03], [a, 0.048], [b, 0.048], [b + 0.01, 0.03]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), b < -0.5 ? STEELD : ROPE, { ...o, seg: 7, caps: true, crease: 30, hatch: 1.3 });
  kelp(s, [[0.06, 1.09, 0.02], [0.1, 0.98, 0.05], [0.07, 0.82, 0.05], [0.1, 0.68, 0.06]], 0.03, KELP, k);
}

export function netMaster(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.41, legL: 0.39, ankle: 0.12, foot: 0.22, hipW: 0.17, spine: 0.19, chest: 0.27, shW: 0.37, shH: 0.22, neckH: 0.25, neck: 0.06, armU: 0.4, armL: 0.39, head: 0.32 })); rig.pos[3 * 3 + 2] = 0.05; rig.pos[4 * 3 + 2] = 0.11;
  const H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), h = rig.body.head, Y = (t: number) => H + (sh - H) * t, mid: V3 = [0, Y(0.5), 0];
  const coat: Tails = { y0: Y(0.1), y1: 0.5, r0: [0.37, 0.33], r1: [0.53, 0.5], az: [0.42, 2 * PI - 0.42], n: 7, deep: 0.05 }, cn = skirtChains(rig, { y0: coat.y0, y1: coat.y1, r0: coat.r0, r1: coat.r1, az: coat.az, n: 7, segs: 2, name: 'schoss', stiff: 0.08, gravity: 8, drag: 3, pad: 0.07 });
  // Netzbahn hinten (drei Ketten) und kurzes Ende vorn
  const BACK: V3[][] = [0, 1, 2].map((i) => { const x = 0.42 - i * 0.29; return [[x * 0.95, sh + 0.05, -0.3], [x, sh - 0.42, -0.45], [x * 1.05, 0.52, -0.52]] as V3[]; }), bn = BACK.map((p, i) => { const n = 'netz' + 'abc'[i]; rig.chain(n, 'chest', p, { stiff: 0.07, gravity: 11, drag: 4, lift: 1.1, pad: 0.12, radial: [0.1, 0, -1], ...(i ? { side: 'netz' + 'abc'[i - 1] } : {}) }); return n; });
  const FRONT: V3[] = [[0.27, sh - 0.12, 0.33], [0.29, sh - 0.4, 0.4], [0.28, sh - 0.74, 0.42]]; rig.chain('zipfel', 'chest', FRONT, { stiff: 0.06, gravity: 11, drag: 4, pad: 0.12, radial: [0.2, 0, 1] });
  const W = rig.at('wpnR'), WL = rig.at('wpnL'), haken = rig.bone('x_haken', 'wpnR', W), wurf = rig.bone('x_wurf', 'wpnL', WL), leine = rig.bone('x_schwung', 'wpnL', WL), blei = rig.bone('x_blei', 'x_schwung', [WL[0], WL[1], WL[2] + 0.62]);
  const HOOK: V3 = [-0.36, sh + 0.5, -0.3], galgen = rig.bone('x_galgen', 'chest', [-0.16, Y(0.6), -0.3]), lampe = rig.bone('x_lampe', 'x_galgen', HOOK), glut = rig.bone('x_glut', 'x_lampe', [HOOK[0], HOOK[1] - 0.36, HOOK[2]]), flammen = [0, 1, 2].map((i) => rig.bone('x_flamme' + i, 'x_lampe', [HOOK[0], HOOK[1] - 0.12, HOOK[2]])), blick = rig.bone('x_blick', 'head', [0, hd[1] + h * 0.49, hd[2] + h * 0.42]);
  const GROW: [string, V3][] = [['chest', [-0.3, sh + 0.06, -0.06]], ['chest', [-0.2, sh, -0.34]], ['chest', [0.34, sh + 0.12, 0]], ['head', [0, hd[1] - 0.02, hd[2] + 0.1]], ['hips', [0, Y(0.1), 0.34]]], neu = GROW.map(([k, p], i) => rig.bone('x_neu' + i, k, p));
  const s = new Sculpt(rig, detail);

  // ---- Leib: Fass in grober Wolle, darüber das Ölhemd
  const T: Row[] = [[-0.22, 0.25, 0.22, 0.22], [0, 0.32, 0.3, 0.27], [0.22, 0.335, 0.32, 0.28], [0.45, 0.35, 0.3, 0.29], [0.7, 0.39, 0.285, 0.3], [0.9, 0.38, 0.23, 0.28], [1.02, 0.3, 0.17, 0.23], [1.14, 0.16, 0.13, 0.15]], trunk = trunkOf(Y, T);
  drawTrunk(s, Y, T, WOOL, 0.28); for (const t of [0.3, 0.44, 0.58]) s.cloth((u, v) => trunk(lerp(-0.6, 0.6, u), t + 0.045 * (0.5 - v) + 0.02 * (Math.abs(((u * 6) % 1) * 2 - 1) - 0.5), 0.012), LINEN, { skin: ['chest', 'spine'], nu: 12, nv: 1, from: mid, thick: 0.004, noOcc: true, line: false });
  const open = (v: number) => lerp(0.3, 0.52, v); s.cloth((u, v) => trunk(lerp(open(v), 2 * PI - open(v), u), lerp(1.06, 0.06, v), 0.035 + 0.012 * v), SLATE, { skin: ['chest', 'spine', 'hips'], nu: 20, nv: 6, from: mid, thick: 0.026, crease: 55, edge: SLATED, edgeW: 0.035, hatch: 0.1, shade: (u, v) => 1 + 0.12 * Math.sin(u * 30) * v });
  const tail = coatTails(s, rig, cn, coat, SLATE, { edge: SLATED, hem: SLATED, hemW: 0.1, nu: 22, nv: 5 }); s.patch(tail.fn, [0.3, 0.5], [[0.24, 0.3], [0.37, 0.34], [0.36, 0.72], [0.25, 0.68]], PATCH, { skin: tail.skin, from: [0, 0.7, 0], lift: 0.014 });
  s.cloth((u, v) => { const a = lerp(0.42, 2 * PI - 0.42, u), b = 0.5 - 0.5 * Math.cos(a), r = lerp(0.16, 0.25, v); return [Math.sin(a) * r * 1.1, sh + 0.09 + v * (0.08 + 0.07 * b), 0.03 + Math.cos(a) * r - 0.03 * b]; }, SLATED, { skin: ['chest', 'neck'], nu: 14, nv: 2, from: [0, sh + 0.1, 0.03], thick: 0.026, hem: SLATE, hemW: 0.3, crease: 50 });
  ring(s, [0, Y(0.12), 0], [[-0.05, 0.36], [-0.04, 0.39], [0.04, 0.39], [0.05, 0.36]], HIDED, ['hips', 'spine'], { seg: 16, k: 0.92 }); rope(s, Array.from({ length: 13 }, (_, i): V3 => { const a = (i / 12) * 2 * PI; return [Math.sin(a) * 0.405, Y(0.12) + 0.03 * Math.sin(a * 2), Math.cos(a) * 0.375]; }), 0.026, ['hips', 'spine'], ROPE, 24); s.plate((u, v) => [(u - 0.5) * 0.15, Y(0.12) + (0.5 - v) * 0.12, 0.385], BRASS, { skin: ['hips', 'spine'], nu: 2, nv: 2, trim: 0.22, from: [0, H, 0], thick: 0.02 });
  // am Gürtel zwei Korkschwimmer, je einer für jeden Sohn
  s.keep(() => {
    for (const [x, y, k] of [[-0.24, -0.1, 1.5], [-0.33, -0.16, 1.25]] as const) { s.tube([[x, Y(0.1), 0.3], [x, Y(0.1) + y + 0.03, 0.34]], 0.01, ROPE, { skin: 'hips', seg: 4, steps: 2, noOcc: true }); cork(s, [x, Y(0.1) + y - 0.04, 0.345], k, 'hips'); }
  });

  // ---- Beine: Watstiefel bis über das Knie
  s.both((g) => { trouser(s, SLATED, { r: 1.72, baggy: 0.06, to: 0.62 }); boot(s, HIDE, { size: 2.05, shaft: 0.96, sole: HIDED, toe: 0.05 }); const a = rig.at('shinL'); ring(s, [a[0], a[1], -0.008], g > 0 ? [[-0.09, 0.14], [-0.08, 0.175], [0.03, 0.19], [0.045, 0.15]] : [[-0.02, 0.14], [-0.01, 0.17], [0.09, 0.185], [0.1, 0.15]], HIDED, 'shinL', { seg: 10, k: 1.05 }); if (g > 0) for (const [b, y, r] of [[0.4, -0.2, 0.026], [0.9, -0.26, 0.02], [0.1, -0.28, 0.018]] as const) barnacle(s, [a[0] + Math.sin(b) * 0.125, a[1] + y, Math.cos(b) * 0.13], [PI / 2, b, 0], r, 'shinL'); });

  // ---- Arme
  s.both((g) => { sleeve(s, SLATE, { r0: 0.15, r1: 0.112, to: g > 0 ? 0.86 : 0.72, puff: 0.1, folds: 1.4, cuff: SLATED, cuffLen: 0.13, cuffR: 0.022, lining: SLATED }); if (g < 0) sleeve(s, WOOL, { from: 0.6, to: 0.95, r0: 0.1, r1: 0.085, folds: 1 }); fist(s, HIDE, { size: 2.1 }); });

  // ---- Kopf: Mütze, Bart mit Tang, müde helle Augen
  visage(s, FACE); hairCap(s, HAIR, { r: 1.07, back: 1 }); beard(s, HAIR, shapeOf(FACE), { len: h * 1.15, n: 6, rows: 2, w: 0.95, r: 0.056, wide: 1.4, moustache: 1.35 });
  for (const [x, l, w] of [[0.09, 0.34, 0.035], [-0.06, 0.42, 0.04], [-0.14, 0.26, 0.03]] as const) kelp(s, [[x, hd[1] + h * 0.02, hd[2] + h * 0.42], [x * 1.1, hd[1] - l * 0.4, hd[2] + h * 0.52], [x * 0.9, hd[1] - l, hd[2] + h * 0.44]], w, x > 0 ? KELPD : KELP, 'head');
  s.at([0, hd[1] + h * 0.66, hd[2] - 0.01], [-0.14, 0, 0.08], 1, () => { const o = { skin: 'head' } as const, k = h; s.loft([[-0.06, 0.49], [0.06, 0.5], [0.26, 0.46], [0.42, 0.33], [0.5, 0.16], [0.52, 0.03]].map(([y, r]) => ({ p: [0, y! * k, -0.06 * k * Math.max(0, y! - 0.1)] as V3, r: [r! * k, r! * k * 1.12] as [number, number], f: (a: number) => 1 + 0.03 * Math.sin(a * 13) })), SLATED, { ...o, seg: 20, caps: 'end', crease: 60, hatch: 0, shade: (a) => 1 + 0.2 * Math.sin(a * 13) }); s.loft([[-0.15, 0.49], [-0.13, 0.545], [0.03, 0.55], [0.06, 0.5]].map(([y, r]) => ({ p: [0, y! * k, 0] as V3, r: [r! * k, r! * k * 1.12] as [number, number], f: (a: number) => 1 + 0.025 * Math.sin(a * 16) })), WOOL, { ...o, seg: 18, crease: 40, hatch: 0, shade: (a) => 1 + 0.18 * Math.sin(a * 16) }); s.ball([0, 0.55 * k, -0.03], 0.05, WOOL, { ...o, seg: 7, rows: 5, noOcc: true }); });
  gaze(s, [h * 0.125, hd[1] + h * 0.49, hd[2] + h * 0.42], [0.03, 0.016, 0.02], 'x_blick', GAZE);

  // ---- Netz über der linken Schulter: dicker Wulst, hinten die lange Bahn mit Bleigewichten
  s.keep(() => {
    { const nk = chainSkin(rig, bn) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[], web: Fn = (u, v) => { const f = Math.min(1.999, Math.max(0, u * 2)), i = Math.floor(f), a = curve(BACK[i]!, v), b = curve(BACK[i + 1]!, v), k = f - i; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - 0.05 * Math.sin(u * PI * 3) * v, lerp(a[2], b[2], k) - 0.07 * Math.sin(v * PI) - 0.02 * Math.sin(u * 9)]; };
      const roll: V3[] = [BACK[1]![0]!, [0.26, sh + 0.13, -0.24], [0.31, sh + 0.21, -0.04], [0.31, sh + 0.12, 0.2], [0.27, sh - 0.12, 0.33]], sk: Skin = ['chest', 'shL'];
      for (const [d, r] of [[0, 0.115], [0.14, 0.09], [-0.1, 0.075]] as const) netRoll(s, roll.map(([x, y, z], i): V3 => [x + d, y - Math.abs(d) * 0.35 + 0.012 * Math.sin(i * 3 + d * 20), z]), r, sk, { net: NET, ph: d * 9 });
      for (const [i, x] of [[1.2, 0.16], [2, -0.12], [2.7, 0.17], [3.3, -0.1]] as const) cork(s, add(curve(roll, i / 4), [x, 0.07, 0]), 1.5, sk);
      mesh(s, web, 6, 0.017, NET, nk, 0.42, 6); rope(s, [0, 0.25, 0.5, 0.75, 1].map((u) => web(u, 1)), 0.024, ((x: number, y: number, z: number, u: number) => { void u; return nk(x, y, z, Math.min(1, Math.max(0, (web(0, 1)[0] - x) / (web(0, 1)[0] - web(1, 1)[0]))), 1); }) as Skin, ROPE, 9); for (let i = 0; i < 5; i++) { const u = 0.04 + i * 0.23, q = web(u, 1); lead(s, [q[0], q[1] - 0.01, q[2]], 1.05 + 0.15 * (i % 2), () => nk(0, 0, 0, u, 1)); }
      const fk: Skin = ((_x: number, y: number) => { const v = Math.min(1, Math.max(0, (FRONT[0]![1] - y) / (FRONT[0]![1] - FRONT[2]![1]))); return v < 0.5 ? ['zipfel0', 1] : ['zipfel0', 2 - v * 2, 'zipfel1', v * 2 - 1]; }) as Skin; for (const d of [-0.06, 0.07]) netRoll(s, FRONT.map(([x, y, z], i): V3 => [x + d * (1 + i * 0.35), y + Math.abs(d) * i * 0.6, z]), 0.06, fk, { net: NET, turns: 1, ph: d * 20, cord: 0.01 }); for (const d of [-0.1, 0.02, 0.14]) lead(s, [FRONT[2]![0] + d, FRONT[2]![1] + Math.abs(d) * 1.1, FRONT[2]![2] + 0.02], 1.0, 'zipfel1'); }

    // ---- Eisenhaken mit der Laterne
    s.tube([[-0.12, Y(0.1), -0.32], [-0.17, Y(0.7), -0.36], [-0.24, sh + 0.34, -0.38], [-0.3, sh + 0.56, -0.34], [HOOK[0], HOOK[1] + 0.03, HOOK[2]]], (t) => 0.03 - 0.008 * t, IRON, { skin: 'x_galgen', seg: 6, steps: 12 }); for (const t of [0.35, 0.8]) s.tube([[-0.36, Y(t), -0.24], [-0.16, Y(t) + 0.02, -0.39], [0.06, Y(t), -0.33]], 0.022, HIDED, { skin: ['chest', 'x_galgen'], seg: 5, steps: 6, flat: 1.8 });
    s.at(HOOK, [0, 0.3, 0], 1, () => { shipLamp(s, 1.12, 'x_lampe', 'x_glut'); for (let i = 0; i < 3; i++) tongue(s, [Math.sin(i * 2.1) * 0.05, -0.16, Math.cos(i * 2.1) * 0.05], 0.42 - i * 0.09, 0.075, 'x_flamme' + i, 0.16 * (i - 1)); });
  });

  // ---- Bootshaken, Schleuder aus Netz und Blei, Wurfnetz
  s.weapon('R', () => gaff(s, 'x_haken'));
  s.keep(() => {
    s.at(WL, [0, 0, 0], 1, () => { const R = 'x_schwung', Q = 'x_blei'; for (const d of [-0.03, 0.03]) s.tube([[d, 0, -0.1], [d * 1.6, d, 0.25], [d * 0.8, 0, 0.62]], (t) => 0.036 * (1 + 0.16 * Math.sin(t * 20)), NET, { skin: R, seg: 6, steps: 8, noOcc: true, hatch: 0.8 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI, x = Math.sin(a), y = Math.cos(a), l = 0.42 + 0.07 * (i % 3); s.tube([[0, 0, 0.6], [x * 0.09, y * 0.09, 0.6 + l * 0.5], [x * 0.16, y * 0.16, 0.6 + l]], 0.017, NET, { skin: Q, seg: 4, steps: 4, noOcc: true }); s.at([x * 0.16, y * 0.16, 0.6 + l], [-PI / 2, 0, 0], 1, () => lead(s, [0, 0, 0], 1.0, Q)); } });
    s.at([WL[0], WL[1] - 0.03, WL[2] + 0.03], [0, 0, 0], 1, () => { for (let i = 0; i < 6; i++) { const a = i * 1.05; s.tube([[0, 0.02, 0], [Math.sin(a) * 0.15, -0.14, Math.cos(a) * 0.15], [Math.sin(a + 0.6) * 0.23, -0.4, Math.cos(a + 0.6) * 0.23], [Math.sin(a + 1.4) * 0.12, -0.62, Math.cos(a + 1.4) * 0.12]], (t) => 0.03 * (1 + 0.2 * Math.sin(t * 22)), NET, { skin: 'x_wurf', seg: 4, steps: 6, noOcc: true }); if (i % 3 === 1) lead(s, [Math.sin(a + 0.8) * 0.21, -0.44, Math.cos(a + 0.8) * 0.21], 0.8, 'x_wurf'); } });
  });

  // ---- Phase 2: zweites Netz über der rechten Schulter, Tang und Salz
  s.keep(() => {
    for (const [d, r] of [[0.1, 0.105], [-0.07, 0.1]] as const) netRoll(s, [[-0.27 - d, sh - 0.3, 0.36], [-0.31 - d, sh - 0.04, 0.29], [-0.32 - d, sh + 0.17, 0.02], [-0.3 - d, sh + 0.05, -0.27], [-0.26 - d, sh - 0.42, -0.42]], r * 1.05, 'x_neu0', { net: NET, ph: d * 11 }); for (let i = 0; i < 3; i++) { cork(s, [-0.2 - i * 0.1, sh + 0.17 - i * 0.03, 0.16 - i * 0.1], 1.5, 'x_neu0'); lead(s, [-0.17 - i * 0.12, sh - 0.34 + 0.03 * (i % 2), 0.4 - i * 0.02], 1.05, 'x_neu0'); }
    for (const [x, z, d, k] of [[-0.12, -0.36, 1, 0.3], [0.02, -0.38, -1, 0.24], [-0.3, -0.3, 1, 0.2]] as const) salt(s, [x, sh - 0.06, z], [x * 0.8, 0.9, -0.5], k, 'x_neu1', 3, 3 + d + x); for (const [x, z, k] of [[0.44, 0.02, 0.32], [0.3, 0.14, 0.22], [0.38, -0.18, 0.26]] as const) salt(s, [x, sh + 0.16, z], [x, 0.8, z], k, 'x_neu2', 3, 7 + z * 9);
    for (const [x, l] of [[0.03, 0.5], [0.13, 0.4], [-0.1, 0.58], [-0.17, 0.42]] as const) kelp(s, [[x, hd[1] + h * 0.04, hd[2] + h * 0.42], [x * 1.3, hd[1] - l * 0.4, hd[2] + h * 0.66], [x * 1.1, hd[1] - l, hd[2] + h * 0.6]], 0.048, Math.abs(x) > 0.12 ? KELPD : KELP, 'x_neu3'); for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4, l = 0.3 + 0.12 * ((i * 5) % 3); kelp(s, [[Math.sin(a) * 0.4, Y(0.13), Math.cos(a) * 0.38], [Math.sin(a) * 0.47, Y(0.1) - l * 0.5, Math.cos(a) * 0.47], [Math.sin(a) * 0.46, Y(0.1) - l, Math.cos(a) * 0.48]], 0.045, i % 2 ? KELPD : KELP, 'x_neu4', [Math.cos(a), 0, -Math.sin(a)]); }
  });

  const hang = hanging(70, 4.5), hang2 = hanging(60, 4), bend = sway(34, 3.2, 0.22), p = new THREE.Vector3(), z = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), hosts = GROW.map(([k]) => rig.id(k)), lag = { v: new WeakMap<object, THREE.Vector3>() };
  const extra = (c: ExtraCtx) => {
    const S = c.S, wq = S.q[B.wpnR]!, h0 = S.p[haken]!, w = bend(c); z.set(0, 0, 1).applyQuaternion(wq); h0.addScaledVector(z, slideOf(c.clip, c.u)); if (z.y > 0.5) h0.addScaledVector(z, Math.max(0, (0.03 - h0.y - z.y * BUTT) / z.y));
    // Schleuder: Netzende mit Blei hängt der Hand nach
    const sw = swungNet(c.clip, c.u), th = thrownNet(c.clip, c.u); size(S, leine, sw, B.wpnL); S.follow(blei); z.set(0, 0, 1).applyQuaternion(S.q[leine]!); let old = lag.v.get(S); if (!old) lag.v.set(S, (old = z.clone())); old.lerp(z, 1 - Math.exp(-30 * c.dt)); if (sw > 0.03) { p.copy(old).normalize(); S.q[blei]!.premultiply(q.setFromUnitVectors(z, p)); } else { S.s[blei] = 0.001; S.p[blei]!.copy(S.p[B.wpnL]!); }
    if (th < 0.05) size(S, wurf, 0, B.wpnL); else { p.copy(S.p[B.wpnL]!); hang2(c, wurf, p, th > 0.9 ? c.t * 0.5 : 0); S.s[wurf] = th; }
    // Laterne pendelt am Haken, in Phase 2 schlägt das Licht oben heraus
    S.q[galgen]!.multiply(q.setFromEuler(e.set(w.x * 0.25, 0, w.z * 0.3))); S.follow(lampe); p.copy(S.p[lampe]!); hang(c, lampe, p, 0.2 * Math.sin(c.t * 0.6)); S.follow(glut); const up = change(c, 1.5, 0.5), beat = 1 + 0.05 * Math.sin(c.t * 7.1) + 0.04 * Math.sin(c.t * 11.3); S.s[glut] = beat * (c.clip === 'stagger' ? 0.75 + 0.2 * Math.sin(c.t * 24) : 1); flammen.forEach((f, i) => { S.follow(f); size(S, f, up * (0.85 + 0.22 * Math.sin(c.t * (8.3 + i) + i * 2)) * (c.clip === 'death' ? 1 - 0.7 * Math.min(1, c.u * 1.4) : 1), lampe); });
    const g = lit(c.clip, c.u, c.t, 0.75 + 0.45 * up); size(S, blick, g, B.head);
    neu.forEach((b, i) => { const k = change(c, 1.3 + i * 0.09, 0.32); size(S, b, k * (1 + 0.16 * Math.sin(k * PI)), hosts[i]!); });
  };
  // Ruhe: schwerer Atem, das Netz zieht ihn nach links; er rückt den Wulst zurecht oder schaut aufs Wasser hinaus
  const life = (c: ExtraCtx) => {
    const P = c.P, t = c.t; if (c.clip) return; const w = Math.min(1, c.speed * 3), b = Math.sin(t * 1.4); P[C.chest]! += -0.045 * b; P[C.spine]! += 0.012 * b + 0.07 * w; P[C.R + 1]! += 0.014 * b; P[C.head]! += 0.025 * Math.sin(t * 1.4 - 0.8); P[C.hip]! += 0.02 * Math.sin(t * 0.7) * (1 - w);
    const g = gesture(c, 5.5, 2.6), k = g.k; if (g.n % 2) { P[C.L]! -= 0.34 * k; P[C.L + 1]! += (0.62 + 0.05 * Math.sin(g.u * 30)) * k; P[C.L + 2]! += 0.02 * k; P[C.head + 2]! -= 0.12 * k; P[C.hip + 1]! -= 0.05 * k; P[C.chest + 2]! += 0.06 * Math.sin(g.u * 30) * k; } else { P[C.head]! -= 0.24 * k; P[C.head + 1]! += 0.75 * k; P[C.chest + 1]! += 0.18 * k; P[C.L]! -= 0.1 * k; P[C.L + 1]! += 0.95 * k; P[C.L + 2]! += 0.12 * k; } // Hand über die Augen
  };
  gripHand(s, 'R', { c: '#80604a', noise: 0.05 }, 1.52); // Töne der Modelldatei
  return {
    key: 'net_master', geometry: s.finish(), rig, style: 'maul', height: 2.2, size: 1.06, bound: 3.2, tip: [0, 0, TIP], extra, life, clips: NET_CLIPS, moves: NET_MOVES, dissolve: '#ffd89a', wind: 1, opts: { handL: 'up', grip2: -0.4, wide: 0.09, toeOut: 0.26 },
    stance: { hip: [0, -0.09, 0], hipR: [0.05, -0.16, 0.03], spine: [0.13, 0.03, 0.02], chest: [0.1, 0.06, 0.04], head: [-0.16, 0.06, -0.05], R: [-0.5, -0.3, 0.46], dR: [-0.34, 0.92, 0.2], L: [0.3, -0.62, 0.42], dL: [-0.1, 0.1, 1], two: 0, fR: [-0.05, 0, -0.14], fL: [0.06, 0, 0.16] },
    gait: { swing: 0.12, swingR: 0.05, sway: 1.6, bob: 1.3, stride: 0.9, lean: 0.9, lift: 0.95 },
  };
}
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

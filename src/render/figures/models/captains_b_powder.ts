/** Alma, die Sprengmeisterin: kleine Frau mit versengtem Haarschopf und Messingbrille, auf dem Rücken drei Pulverfässer mit langen Lunten. Rechts der Luntenstock, links am Finger das Kettenglied als Zündring. In der zweiten Phase klappt sie die Brille herunter und zündet die eigenen Fässer an. */
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, curve } from '../core/sculpt';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { boot, cloth, fist, foreFrame, glow, handFrame, hairCap, leather, lock, metal } from '../parts/body';
import { visage, type FaceOpt } from '../parts/face';
import { chainSkin, skirtChains } from '../parts/gear';
import { gripHand } from '../parts/grip';
import { gesture } from './bosses_gesture';
import { PI, lerp, pose, tuck, type Fn } from './bosses_b_parts';
import { hoop, sleeve, trouser } from './npcs_parts';
import { change, drawTrunk, duty, hanging, keg, ramp, raw, ring, size, store, sunLink, trunkOf, wisp, type Row } from './captains_b_kit';
import { POWDER_CLIPS, POWDER_MOVES, kegHeld, sparkOf } from './captains_b_powder_clips';

const COAT = cloth('#8496a0', '#65777f', { ...raw, noise: 0.18 }), COATL = cloth('#b9c4c4', undefined, raw), COATD = cloth('#525f69', '#444f59', raw), HIDE = leather('#b07c4c', '#8a5f3e', raw), HIDED = leather('#654838', '#4f3a30', raw), WOOD = leather('#a9774a', '#805637', { ...raw, noise: 0.35 }), WOODD = leather('#6e4e3a', '#573e31', { ...raw, noise: 0.3 }), IRON = metal('#5b5a62', '#43424c', { ...raw, metal: 0.35 }), BRASS = metal('#cfa357', '#a07c40', { ...raw, metal: 0.5 }), YELLOW = cloth('#e3c04e', '#c9a542', { raw: true, noise: 0.14 }), ROPE = leather('#d2bd8e', '#ad9566', { ...raw, noise: 0.3 });
const HAIR = cloth('#d8c79c', '#b59f74', { raw: true, noise: 0.14 }), SOOT = cloth('#4a4348', '#3a343c', raw), LENS = glow('#ffb04a', 0.8, '#ffe0a0'), LENSD = glow('#8b6a42', 0.2, '#c79c5e'), FIRE = glow('#ff9a34', 0.9, '#ffd884'), CORE = glow('#fff0c0', 1), SMOKE = { c: '#8d8792', c2: '#b6b0b4', raw: true, noise: 0.05, ao: false, glow: 0.12 };
const FACE: FaceOpt = { tone: '#d6a686', deep: '#87584e', warm: '#cf8066', iris: '#5b6a3c', nose: [0.9, 1.15, -0.2], brow: SOOT, browW: 1.3, browTilt: 0.7, lids: 0.12, age: 0.55, jaw: 0.95, cheek: 1.35, smile: 0.9, lips: '#a5655a', stubble: 0.25, lit: 1.4 };
/** glimmendes Ende des Luntenstocks */ const TIP = 0.98;

export function capPowder(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.31, legL: 0.3, ankle: 0.1, foot: 0.18, hipW: 0.12, spine: 0.16, chest: 0.21, shW: 0.225, shH: 0.2, neckH: 0.225, neck: 0.06, armU: 0.29, armL: 0.29, head: 0.34 })); rig.pos[3 * 3 + 2] = 0.02; rig.pos[4 * 3 + 2] = 0.06;
  const H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), h = rig.body.head, Y = (t: number) => H + (sh - H) * t, HC: V3 = [0, hd[1] + h * 0.5, hd[2]];
  const coat = { y0: Y(0.14), y1: 0.3, r0: [0.25, 0.225] as [number, number], r1: [0.43, 0.41] as [number, number], n: 8, segs: 2, name: 'schoss' }, cn = skirtChains(rig, { ...coat, stiff: 0.11, gravity: 7, drag: 4, pad: 0.05 });
  const KP: V3 = [0, sh - 0.05, -0.2], kiepe = rig.bone('x_kiepe', 'chest', KP), PIV: V3 = [0, HC[1] + h * 0.2, HC[2]], brille = rig.bone('x_brille', 'head', PIV), blick = rig.bone('x_blick', 'x_brille', PIV), WL = rig.at('wpnL'), fass = rig.bone('x_fass', 'wpnL', WL), fassF = rig.bone('x_fassglut', 'x_fass', WL), W = rig.at('wpnR'), glut = rig.bone('x_glut', 'wpnR', [W[0], W[1], W[2] + TIP]);
  // Fässer: zwei stehen, eins liegt quer obenauf; jede Lunte endet in einem Funkenknochen
  const KEGS: { p: V3; rot: V3; r: number; h: number; tip: V3; mid: V3 }[] = [
    { p: [0.185, sh - 0.13, -0.42], rot: [-0.06, 0, -0.1], r: 0.2, h: 0.52, tip: [0.44, sh + 0.24, -0.5], mid: [0.3, sh + 0.26, -0.45] }, { p: [-0.2, sh - 0.17, -0.41], rot: [-0.06, 0, 0.12], r: 0.19, h: 0.5, tip: [-0.5, sh + 0.12, -0.46], mid: [-0.36, sh + 0.22, -0.43] },
    { p: [0.02, sh + 0.32, -0.36], rot: [0.05, 0.12, PI / 2 - 0.07], r: 0.185, h: 0.6, tip: [0.16, sh + 0.84, -0.42], mid: [-0.08, sh + 0.66, -0.4] } ], funke = KEGS.map((k, i) => rig.bone('x_funke' + i, 'x_kiepe', k.tip)), qualm = [0, 1].map((i) => rig.bone('x_qualm' + i, 'chest', [0, sh + 0.5, -0.4]));
  const s = new Sculpt(rig, detail), mid: V3 = [0, Y(0.5), 0];

  // ---- Leib: gesteppter Sprengrock, darüber Lederschurz mit Eisenlatz
  const T: Row[] = [[-0.2, 0.2, 0.18, 0.18], [0, 0.245, 0.215, 0.215], [0.24, 0.225, 0.2, 0.19], [0.45, 0.235, 0.21, 0.195], [0.68, 0.255, 0.225, 0.205], [0.88, 0.25, 0.18, 0.19], [1.0, 0.19, 0.135, 0.155], [1.1, 0.125, 0.11, 0.115]], trunk = trunkOf(Y, T);
  drawTrunk(s, Y, T, COAT, 0.1);
  for (const t of [0.34, 0.52, 0.7, 0.86]) s.cloth((u, v) => trunk(u * 2 * PI, t + 0.013 * (0.5 - v) * 2, 0.012), COATD, { skin: ['chest', 'spine'], nu: 20, nv: 1, from: mid, thick: 0.004, noOcc: true, line: false }); // Steppnähte
  const rk = chainSkin(rig, cn, true) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[], tail = (g: number, y1: number): Fn => (u, v) => { const a = u * 2 * PI, f = (1 + 0.05 * v * Math.sin(a * 8)) * g, k = v ** 0.75; return [Math.sin(a) * lerp(coat.r0[0], coat.r1[0], k) * f, lerp(coat.y0, y1, v) + 0.02 * Math.sin(a * 3) * v, Math.cos(a) * lerp(coat.r0[1], coat.r1[1], k) * f]; }, over = tail(1, coat.y1);
  s.cloth(over, COAT, { skin: rk, nu: 26, nv: 5, from: [0, 0.5, 0], thick: 0.03, crease: 60, hem: COATD, hemW: 0.13, hatch: 0.05, shade: (u, v) => 1 + 0.18 * v * Math.sin(u * 2 * PI * 8) });
  const wrapU = (u: number, a: number) => (lerp(-a, a, u) / (2 * PI) + 1) % 1, apron: Fn = (u, v) => { const q = over(wrapU(u, 0.72), v * 0.96); return [q[0] * 1.07, q[1] - 0.03 * v, q[2] * 1.07 + 0.014]; };
  s.cloth(apron, HIDE, { skin: (x, y, z, u, v) => rk(x, y, z, wrapU(u, 0.72), v), nu: 9, nv: 5, from: [0, 0.5, 0], thick: 0.026, crease: 60, edge: HIDED, edgeW: 0.07, hem: HIDED, hemW: 0.12, hatch: 0.1 });
  for (const m of [1, -1]) s.cloth((u, v) => { const q = apron(0.5 + m * lerp(0.12, 0.36, u), lerp(0.3, 0.68, v)); return [q[0] * 1.03, q[1], q[2] * 1.04 + 0.012]; }, HIDED, { skin: (x, y, z, u, v) => rk(x, y, z, wrapU(0.5 + m * lerp(0.12, 0.36, u), 0.72), lerp(0.3, 0.68, v)), nu: 3, nv: 2, from: [0, 0.5, 0], thick: 0.02, noOcc: true });
  duty(s, (u, v) => { const x = u * 2 - 1, k = v < 0.25 ? 0.7 + v * 1.2 : 1 - 0.16 * v; const q = trunk(x * 0.72 * k, lerp(1.0, 0.2, v), 0.04); return [q[0], q[1], q[2] + 0.022 * (1 - Math.abs(x))]; }, ['chest', 'spine'], mid, { nu: 6, nv: 5, trim: 0.08, c: [0.5, 0.5], r: [0.2, 0.17], thick: 0.026 });
  ring(s, [0, Y(0.17), 0], [[-0.045, 0.225], [-0.036, 0.262], [0.036, 0.262], [0.045, 0.23]], HIDED, ['hips', 'spine'], { seg: 16, k: 0.92 }); s.plate((u, v) => [(u - 0.5) * 0.12, Y(0.17) + (0.5 - v) * 0.11, 0.252], BRASS, { skin: ['hips', 'spine'], nu: 2, nv: 2, trim: 0.22, from: [0, H, 0], thick: 0.02 });
  s.keep(() => {
    for (let i = 0; i < 5; i++) { const a = 1.15 + i * 0.27, q = trunk(a, 0.14, 0.05); s.loft([[-0.1, 0.028], [-0.09, 0.036], [0.05, 0.036], [0.06, 0.02], [0.1, 0.012]].map(([y, r]) => ({ p: [q[0] * 1.04, q[1] + y!, q[2] * 1.04] as V3, r: r! })), i % 2 ? YELLOW : HIDE, { skin: 'hips', seg: 7, caps: true, crease: 32, noOcc: true }); } // Zündpatronen links am Gurt
    { const q = trunk(-1.25, 0.1, 0.06); coilAt(s, [q[0] * 1.02, q[1] - 0.02, q[2]], ROPE); }
  });
  // Halstuch, schwefelgelb
  s.cloth((u, v) => { const a = u * 2 * PI, f = 0.5 + 0.5 * Math.cos(a), r = lerp(0.11, 0.225, v ** 0.8); return [Math.sin(a) * r * 1.12, sh + 0.115 - v * (0.05 + 0.13 * f ** 2) + 0.045 * Math.sin(v * PI), 0.03 + Math.cos(a) * r * 1.04]; }, YELLOW, { skin: ['chest', 'neck'], nu: 18, nv: 4, from: [0, sh - 0.12, 0], thick: 0.024, crease: 55, hatch: 0.1, shade: (u, v) => 1 + 0.12 * Math.sin(u * 44) * v });

  // ---- Beine und Arme
  s.both(() => { trouser(s, COATD, { r: 1.12, baggy: 0.16, to: 0.7 }); boot(s, HIDED, { size: 1.75, shaft: 0.62, sole: IRON, toe: 0.3, cuff: HIDE }); });
  s.both((sd) => { sleeve(s, COAT, { r0: 0.1, r1: 0.082, to: 0.78, puff: 0.22, folds: 1.3, lining: COATD }); fist(s, HIDE, { size: 1.75 }); foreFrame(s, () => { const L = rig.body.armL; s.loft([[-0.22, 0.066], [-0.25, 0.108], [-0.6, 0.082], [-0.96, 0.066], [-1.0, 0.05]].map(([t, r]) => ({ p: [0, L * t!, 0] as V3, r: r! })), HIDE, { skin: 'foreL', seg: 10, crease: 45 }); s.loft([[-0.21, 0.07], [-0.22, 0.114], [-0.3, 0.112], [-0.31, 0.07]].map(([t, r]) => ({ p: [0, L * t!, 0] as V3, r: r! })), sd > 0 ? YELLOW : HIDED, { skin: 'foreL', seg: 10, crease: 30, noOcc: true }); }); });
  // eckige Dienstkachel auf der rechten Schulter
  s.right(() => { const a = rig.at('armL'), k = (u: number, v: number): V3 => { const x = u * 2 - 1, r = 0.15 + 0.03 * v, e = lerp(1.35, -0.25, v), ax = Math.round(x * 2.4) / 2.4 * 0.35 + x * 0.65; return [a[0] - 0.02 + Math.cos(e) * r * (1 - 0.2 * ax * ax), a[1] + 0.02 + Math.sin(e) * 0.13, ax * r * 1.12]; }; duty(s, k, () => ['shL', 0.7, 'armL', 0.3], [a[0] - 0.06, a[1] - 0.05, 0], { nu: 5, nv: 3, inner: true, mark: false }); });
  // Zündring: das Glied steckt über dem linken Handrücken
  s.keep(() => {
    handFrame(s, () => sunLink(s, [0.05, -0.075, 0.01], [0.15, PI / 2, 0], 0.07, 0.1, 0.0185, 'handL'));
  });

  // ---- Kopf: versengter Schopf, steht in alle Richtungen; Ruß im Gesicht
  visage(s, FACE); hairCap(s, HAIR, { r: 1.1, front: 0.12, back: 0.92 });
  for (let i = 0; i < 24; i++) { const g = (i * 0.618) % 1, a = (i / 24) * 2 * PI * 3 + 0.2, el = [0.95, 0.42, -0.12][i % 3]!, f = Math.cos(a) * Math.cos(el); if (f > 0.62 && el < 0.9) continue; const x = Math.sin(a) * Math.cos(el), y = Math.sin(el), z = Math.cos(a) * Math.cos(el), l = 0.17 + 0.1 * g, at = (k: number, up = 0): V3 => [x * (h * 0.36 + k), HC[1] + h * 0.08 + y * (h * 0.46 + k) + up, HC[2] - 0.02 + z * (h * 0.42 + k)]; lock(s, HAIR, [at(-0.02), at(l * 0.5, 0.03), at(l * 0.95, 0.045 + 0.06 * g)], 0.062, { steps: 4, flat: 0.6 }); s.horn([at(l * 0.72, 0.04), at(l * 1.12, 0.06 + 0.08 * g)], 0.026, SOOT, { skin: 'head', seg: 5, steps: 2, noOcc: true }); }
  // Brille, gezeichnet vor den Augen; in der ersten Phase sitzt sie auf der Stirn
  s.keep(() => {
    { const o = { skin: 'x_brille', noOcc: true } as const, y = HC[1] + h * 0.03, z = HC[2] + h * 0.5; for (const m of [1, -1]) { const x = m * h * 0.205; s.at([x, y, z], [PI / 2, 0, m * -0.16], 1, () => { s.loft([[-0.05, 0.07], [-0.02, 0.078], [0.045, 0.082], [0.06, 0.09], [0.075, 0.086], [0.075, 0.064]].map(([d, r]) => ({ p: [0, d!, 0] as V3, r: r! })), BRASS, { ...o, seg: 12, flat: true, crease: 30 }); s.loft([[0.05, 0.068], [0.068, 0.058], [0.08, 0.03], [0.084, 0.004]].map(([d, r]) => ({ p: [0, d!, 0] as V3, r: r! })), LENSD, { ...o, seg: 11, flat: true, line: false }); s.loft([[0.054, 0.069], [0.072, 0.059], [0.085, 0.031], [0.089, 0.004]].map(([d, r]) => ({ p: [0, d!, 0] as V3, r: r! })), LENS, { skin: 'x_blick', noOcc: true, seg: 11, flat: true, line: false }); }); }
      s.tube([[-0.03, y + 0.01, z + 0.03], [0, y + 0.02, z + 0.045], [0.03, y + 0.01, z + 0.03]], 0.018, BRASS, { ...o, seg: 5, steps: 3 }); s.tube(Array.from({ length: 13 }, (_, i): V3 => { const a = lerp(0.62, 2 * PI - 0.62, i / 12); return [Math.sin(a) * h * 0.45, y + 0.03 * (0.5 - 0.5 * Math.cos(a)), HC[2] + Math.cos(a) * h * 0.52]; }), 0.024, HIDED, { ...o, seg: 5, steps: 14, flat: 1.6 }); }

    // ---- Kraxe mit den Fässern
    { const o = { skin: 'x_kiepe', noOcc: true } as const; for (const x of [-0.14, 0.14]) s.tube([[x, sh + 0.2, -0.24], [x * 1.1, sh - 0.15, -0.22], [x * 1.3, sh - 0.5, -0.26]], 0.024, WOODD, { ...o, seg: 6, steps: 4 }); for (const y of [0.12, -0.36]) s.tube([[-0.34, sh + y, -0.22], [0.34, sh + y + 0.03, -0.22]], 0.026, WOODD, { ...o, seg: 6, steps: 2 }); s.tube([[-0.36, sh - 0.42, -0.24], [-0.38, sh - 0.44, -0.6], [0.36, sh - 0.42, -0.6], [0.36, sh - 0.4, -0.24]], 0.024, WOODD, { ...o, seg: 5, steps: 10 });
      KEGS.forEach((k, i) => { keg(s, k.p, k.rot, k.r, k.h, 'x_kiepe', { wood: WOOD, hoop: IRON, lid: WOODD, mark: YELLOW }); const root: V3 = i === 2 ? [k.p[0] - 0.12, k.p[1] + k.r * 0.9, k.p[2]] : [k.p[0], k.p[1] + k.h * 0.46, k.p[2]]; s.ball(root, [0.034, 0.03, 0.034], IRON, { ...o, seg: 7, rows: 3 }); s.tube([root, [root[0] + (k.mid[0] - root[0]) * 0.4, root[1] + 0.09, root[2] - 0.02], k.mid, k.tip], (t) => 0.021 * (1 + 0.12 * Math.sin(t * 40)), ROPE, { ...o, seg: 5, steps: 10 }); spark(s, k.tip, 'x_funke' + i, 1); });
      for (const x of [-0.17, 0.19]) s.tube([[x * 1.1, sh - 0.4, -0.63], [x * 1.05, sh + 0.12, -0.63], [x, sh + 0.46, -0.52], [x * 0.9, sh + 0.52, -0.32], [x * 0.8, sh + 0.2, -0.2]], 0.017, ROPE, { ...o, seg: 5, steps: 12 }); }
    s.both(() => s.cloth((u, v) => { const q = curve([[0.13, sh - 0.42, -0.21], [0.15, sh - 0.1, -0.225], [0.155, sh + 0.075, -0.05], [0.165, sh - 0.02, 0.17], [0.19, sh - 0.22, 0.2], [0.215, sh - 0.36, 0.1]], v); return [q[0] + (u - 0.5) * 0.07, q[1], q[2]]; }, HIDED, { skin: ['chest', 'spine'], nu: 2, nv: 11, from: [0.15, sh - 0.2, 0], thick: 0.018, crease: 50, noOcc: true }));
  });

  // ---- Luntenstock: Eschenstiel mit eiserner Gabel, die Lunte windet sich hinauf, das Ende glimmt
  s.weapon('R', (k) => { const o = { skin: k, noOcc: true } as const; s.tube([[0, -0.5, 0], [0.012, -0.1, 0.004], [-0.008, 0.35, 0], [0, 0.74, 0]], (t) => 0.034 - 0.004 * t, WOOD, { ...o, seg: 7, steps: 8, hatch: 0 }); for (const [a, b, r, p] of [[-0.56, -0.44, 0.062, IRON], [-0.1, 0.12, 0.045, HIDED], [0.68, 0.78, 0.05, IRON]] as const) s.loft([[a - 0.012, r * 0.6], [a, r], [b, r], [b + 0.012, r * 0.6]].map(([y, q]) => ({ p: [0, y!, 0] as V3, r: q! })), p, { ...o, seg: 8, caps: true, crease: 30 });
    for (const m of [1, -1]) s.horn([[0, 0.74, m * 0.02], [0, 0.84, m * 0.12], [0, 0.96, m * 0.13], [0, 1.06, m * 0.07]], 0.03, IRON, { ...o, seg: 6, steps: 5, taper: 2.4 }); s.tube(Array.from({ length: 21 }, (_, i): V3 => { const t = i / 20, a = t * 5 * 2 * PI; return [Math.sin(a) * 0.047, lerp(0.2, 0.8, t), Math.cos(a) * 0.047]; }), 0.017, ROPE, { ...o, seg: 5, steps: 34 }); s.tube([[0.04, 0.8, 0], [0.01, 0.88, 0], [0, TIP - 0.04, 0]], 0.028, ROPE, { ...o, seg: 6, steps: 4 }); });
  s.keep(() => {
    spark(s, [W[0], W[1], W[2] + TIP], 'x_glut', 1.15, true);
  });
  // Fass in den Händen: Mitte vor der linken Faust, Lunte brennt
  s.keep(() => {
    { const p: V3 = [WL[0] - 0.02, WL[1] - 0.02, WL[2] + 0.16]; keg(s, p, [0, 0.4, 0], 0.17, 0.4, 'x_fass', { wood: WOOD, hoop: IRON, lid: WOODD, mark: YELLOW }, 11); s.tube([[p[0], p[1] + 0.19, p[2]], [p[0] + 0.03, p[1] + 0.29, p[2]], [p[0] + 0.1, p[1] + 0.33, p[2] + 0.02]], 0.018, ROPE, { skin: 'x_fass', seg: 5, steps: 5, noOcc: true }); spark(s, [p[0] + 0.1, p[1] + 0.34, p[2] + 0.02], 'x_fassglut', 0.9); }
    qualm.forEach((_, i) => wisp(s, rig.at('x_qualm' + i), 0.5, 0.06, SMOKE, 'x_qualm' + i, i ? -1 : 1));
  });

  const wob = hanging(90, 7), mem = store(() => ({ down: 0, lit: 0 })), at = new THREE.Vector3(), base = new THREE.Quaternion();
  const extra = (c: ExtraCtx) => {
    const S = c.S, m = mem(S), dead = c.clip === 'death', intro = c.act === 'intro';
    // Kraxe schwankt nach: Pendel nur als kleiner Zusatz zur Lage am Rücken
    base.copy(S.q[kiepe]!); at.copy(S.p[kiepe]!); wob(c, kiepe, at); const lean = S.q[kiepe]!; lean.slerp(I, 0.82); lean.multiply(base);
    // Brille: Stirn → Augen
    // Die Augen der Modelldatei sitzen höher als am gezeichneten Kopf: heruntergeklappt liegt die Brille auf ihnen
    const down = change(c, 0.55, 0.22) + 0; m.down += (down - m.down) * (1 - Math.exp(-14 * c.dt)); const d = c.act === 'phase' ? down : m.down; pose(S, brille, 0, h * (0.02 * (1 - d) + 0.5 * d), h * 0.06 * d,  -0.86 * (1 - d) + 0.12 * Math.sin(Math.min(1, d * 1.2) * PI) * (d < 1 ? 1 : 0)); S.follow(blick); size(S, blick, dead ? 1 - ramp(c.u, 0.2, 0.4) : ramp(d, 0.8, 1), B.head);
    // Lunten: in der zweiten Phase brennen alle drei, der Reihe nach entzündet
    const fz = (i: number, k: number) => k * (0.85 + 0.2 * Math.sin(c.t * 23 + i * 2) + 0.12 * Math.sin(c.t * 41 + i));
    for (let i = 0; i < 3; i++) { S.follow(funke[i]!); const lit = c.phase < 2 ? 0 : change(c, 1.35 + i * 0.28, 0.12) * (dead ? 1 - ramp(c.u, 0.12 + 0.1 * i, 0.3 + 0.1 * i) : 1); size(S, funke[i]!, fz(i, lit * 1.25), kiepe); if (lit > 0.03) S.q[funke[i]!]!.identity(); }
    S.follow(glut); const g = sparkOf(c.clip, c.act, c.u, c.at) * (dead ? 1 - ramp(c.u, 0.6, 0.75) : 1); size(S, glut, fz(4, intro ? g * ramp(c.at, 0.7, 0.8) : g), B.wpnR);
    // Fass: wächst aus dem Griff nach hinten, verschwindet beim Absetzen
    const kf = kegHeld(c.clip, c.act, c.u); size(S, fass, kf, B.wpnL); if (kf > 0.03) { S.q[fass]!.slerp(I, 0.7); const set = c.clip === 'heavy' ? ramp(c.u, 0.55, 0.7) : 0; if (set > 0) { S.p[fass]!.lerp(at.set(0.05, 0.225, 0.5), set); S.q[fass]!.slerp(I, set); } } // Rollfass steht am Boden, bevor sie zutritt
    S.follow(fassF); size(S, fassF, kf > 0.6 ? fz(6, 1) : 0, fass);
    for (let i = 0; i < 2; i++) { const id = qualm[i]!, t = (c.t * 0.55 + i * 0.5) % 1, k = Math.sin(t * PI) ** 0.7 * (dead ? 0.7 : 1); at.copy(i || c.phase < 2 ? S.p[glut]! : S.p[funke[2]!]!); if ((!i && c.phase < 2) || S.s[glut]! < 0.05) { tuck(S, id, B.chest); continue; } S.q[id]!.identity(); S.p[id]!.copy(at); S.p[id]!.y += 0.05 + 0.34 * t; S.p[id]!.x += 0.05 * Math.sin(c.t * 2 + i); S.s[id] = 0.75 * k; }
  };
  const life = (c: ExtraCtx) => {
    const P = c.P, t = c.t; if (c.clip) return; const w = Math.min(1, c.speed * 3), f = c.phase > 1 ? 2.9 : 2.1, b = Math.sin(t * f); P[C.chest]! += -0.035 * b; P[C.hip + 1]! += 0.012 * Math.abs(Math.sin(t * f * 0.5)) * (1 - w); P[C.head]! += 0.03 * Math.sin(t * f - 0.7); P[C.head + 2]! += 0.05 * Math.sin(t * 0.9) * (1 - w);
    const g = gesture(c, 4.6, 2.1), q = g.k; if (g.n % 3 === 0) { P[C.R]! += 0.1 * q; P[C.R + 1]! += 0.24 * q; P[C.R + 2]! += 0.05 * q; P[C.dR]! += 0.35 * q; P[C.dR + 1]! += 0.5 * q; P[C.dR + 2]! -= 0.4 * q; P[C.head]! += 0.14 * q; P[C.chest]! += 0.06 * Math.sin(g.u * 30) * q * 0.4; } // pustet die Glut an
    else if (g.n % 3 === 1) { P[C.head + 1]! += 0.95 * q; P[C.chest + 1]! += 0.4 * q; P[C.spine + 1]! += 0.16 * q; P[C.head]! -= 0.2 * q; P[C.hipR + 2]! += 0.05 * Math.sin(g.u * 19) * q; } // schielt über die Schulter nach den Fässern und rüttelt daran
    else { P[C.L]! -= 0.14 * q; P[C.L + 1]! += 0.42 * q; P[C.L + 2]! += 0.1 * q; P[C.head]! += 0.1 * q; P[C.head + 1]! += 0.25 * q; P[C.head + 2]! += 0.2 * Math.sin(g.u * 14) * q; } // hält den Ring ans Licht
  };
  gripHand(s, 'R', { c: '#4a4044', noise: 0.05 }, 1.27); // Töne der Modelldatei
  return {
    key: 'cap_powder', geometry: s.finish(), rig, style: 'staff', height: 1.75, size: 1.05, bound: 2.6, tip: [0, 0, TIP], extra, life, clips: POWDER_CLIPS, moves: POWDER_MOVES, dissolve: '#ffb04a', wind: 0.7, opts: { handL: 'up', grip2: -0.3, wide: 0.08, toeOut: 0.3 },
    stance: { hip: [0, -0.07, 0.01], hipR: [0.06, -0.08, 0.02], spine: [0.14, 0.02, 0], chest: [0.08, 0.04, -0.02], head: [-0.16, 0.04, 0.05], R: [-0.4, -0.42, 0.5], dR: [-0.16, 0.72, 0.68], L: [0.36, -0.62, 0.42], dL: [0, 0.2, 1], two: 0, fR: [-0.05, 0, -0.1], fL: [0.05, 0, 0.14] },
    gait: { swing: 0.22, swingR: 0.1, sway: 1.2, bob: 1.2, stride: 0.8, lean: 1, lift: 1.05 },
  };
}
const I = new THREE.Quaternion();
/** Funkenstern am Luntenende: heller Kern, kurze Zacken, eigener Knochen */
function spark(s: Sculpt, p: V3, sk: string, k: number, long = false) { s.ball(p, 0.045 * k, CORE, { skin: sk, seg: 7, rows: 4, noOcc: true, line: false }); for (let i = 0; i < 9; i++) { const y = 1 - (2 * (i + 0.5)) / 9, r = Math.sqrt(1 - y * y), a = i * 2.4, l = (i % 2 ? 0.15 : 0.1) * k * (long ? 1.1 : 1), d: V3 = [Math.sin(a) * r, y, Math.cos(a) * r]; s.horn([[p[0] + d[0] * 0.02, p[1] + d[1] * 0.02, p[2] + d[2] * 0.02], [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l]], 0.03 * k, FIRE, { skin: sk, seg: 4, steps: 1, taper: 1, noOcc: true, line: false }); } }
/** aufgerollte Zündschnur am Gurt */
function coilAt(s: Sculpt, p: V3, paint: typeof ROPE) { s.at(p, [0, PI / 2 + 0.25, 0.1], 1, () => { for (let k = 0; k < 3; k++) hoop(s, [0, -0.02 * k, (k - 1) * 0.03], [0.075 + 0.008 * k, 0.1], 0.017, paint, 'hips', { n: 10, seg: 5 }); }); }

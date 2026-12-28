/** Wüstengänger: auf dem Weg zum Leuchtturm verdurstet und noch immer unterwegs. Gedörrter Leib in Leinenbinden, schiefer Überwurf, breiter Strohhut mit ausgerissenem Rand, am Seil ein gesprungener Wasserkrug, aus dem nur noch Sand rinnt. Im Licht hält er sich die Hände vor die Augen. */
import * as THREE from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Skin } from '../core/sculpt';
import type { ClipSet } from '../anim/clips';
import { C } from '../anim/pose';
import { smash } from '../anim/strikes';
import { family } from '../anim/weight';
import type { ExtraCtx, FigureModel } from '../model';
import { arm, leg } from '../parts/body';
import { chainSkin, skirtChains } from '../parts/gear';
import { hand } from './enemies_b_bits';
import { profile, surface, tatter } from './enemies_a_util';
import { hat, lathe } from './npcs_parts';
import { hanging } from './wardens_b_kit';
import { LAST, PI, VOID, W, armWraps, bind, blendTo, blow, bump, dryFace, has, legWraps, lerp, scene, soft, tail, type Surf } from './desert_kit';

/** Stab vor und hinter der Faust */ const TOP = 0.98, BUTT = -0.82;
/** Waagerechter Hieb mit beiden Händen; g = −1: Rückhand */
const swipe = (g: 1 | -1) => blow([
  { u: 0.5, R: g > 0 ? [-0.5, -0.1, 0.1] : [0.3, -0.12, 0.42], dR: [-0.55 * g, 0.5, -0.5], two: 0.7, hip: [-0.03 * g, -0.12, -0.08], hipR: [0.12, -0.3 * g, 0], spine: [0.2, -0.2 * g, 0], chest: [0.12, -0.24 * g, 0], head: [-0.26, 0.4 * g, 0], fR: [-0.05, 0, -0.2], fL: [0.05, 0, 0.12] },
  { u: 0.86, R: g > 0 ? [-0.6, 0.06, -0.12] : [0.4, 0, 0.32], dR: [-0.5 * g, 0.42, -0.78], hip: [-0.05 * g, -0.16, -0.12], hipR: [0.12, -0.5 * g, 0], spine: [0.18, -0.3 * g, 0], chest: [0.1, -0.4 * g, 0.05 * g], head: [-0.2, 0.7 * g, 0], fL: [0.05, 0.07, 0.1, -0.2] },
  { u: 1.06, R: [-0.02, -0.3, 0.88], dR: [-0.14 * g, -0.06, 1], two: 0.7, hip: [0.02 * g, -0.18, 0.2], hipR: [0.18, 0.14 * g, 0], spine: [0.24, 0.1 * g, 0], chest: [0.16, 0.16 * g, 0], head: [-0.36, -0.2 * g, 0], fR: [-0.06, 0, -0.26, 0.4], fL: [0.06, 0, 0.36] },
  { u: 1.36, R: g > 0 ? [0.36, -0.36, 0.56] : [-0.5, -0.34, 0.44], dR: [0.86 * g, -0.12, 0.3], hip: [0.05 * g, -0.2, 0.15], hipR: [0.18, 0.4 * g, 0], spine: [0.26, 0.3 * g, 0], chest: [0.18, 0.4 * g, -0.06 * g], head: [-0.3, -0.5 * g, 0] },
  { u: 2.1, R: [-0.2, -0.5, 0.5], dR: [0.5 * g, 0.4, 0.6], two: 0, hip: [0.02 * g, -0.13, 0.06], hipR: [0.12, 0.1 * g, 0], spine: [0.24, 0.1 * g, 0], fR: [-0.05, 0, -0.2, 0.2], fL: [0.05, 0, 0.26] },
], 0.55);
const over = smash({ R: [0.02, -0.46, 0.8], dR: [0, -0.42, 0.9], two: 1, hop: 0.04 }), down = { ...over, o: { ...over.o, swing: 0.14 } }; // der lange Stab käme sonst erst nach dem Treffer unten an
/** Unterarm vor den Augen, die andere Hand gegen das Licht gestreckt: auch von oben neben der Krempe zu sehen */
const HIDE_EYES = { R: [0.16, 0.3, 0.5] as V3, dR: [-0.85, -0.3, 0.3] as V3, L: [0.16, 0.44, 0.8] as V3, dL: [-0.5, 0.8, 0.3] as V3, head: [0.16, 0.5, 0.2] as V3, chest: [-0.06, 0.26, 0.05] as V3, spine: [0.02, 0.16, 0] as V3 };
const CLIPS: ClipSet = {
  attack1: family([swipe(1), swipe(-1)]), attack2: down, heavy: down, slam: down,
  guard: { o: { phased: false, dur: 1.6, loop: true, blend: 0.14, add: (p, t) => { p[C.chest + 1]! += 0.05 * Math.sin(t * 5.3); p[C.head]! += 0.04 * Math.sin(t * 7.1); } }, k: [0, 1].map((u) => ({ u, ...HIDE_EYES, hip: [0, -0.16, -0.06], fR: [-0.06, 0, -0.22], fL: [0.05, 0, 0.12] })) },
  // Er sinkt auf die Knie, trinkt aus dem leeren Krug und fällt vornüber
  death: scene(1.5, [{ u: 0.16, hip: [0, -0.06, -0.12], hipR: [-0.1, 0.1, 0], spine: [-0.06, 0, 0], chest: [-0.16, 0, 0.08], head: [-0.3, 0.2, 0.1], R: [-0.6, -0.1, 0.4], dR: [-0.4, 0.8, 0.4], L: [0.6, 0, 0.4], fR: [-0.05, 0, -0.26, 0.2] },
    { u: 0.55, hip: [0, -0.52, -0.06], hipR: [0.1, 0, 0], spine: [0.24, 0, 0], chest: [0.2, 0, 0], head: [0.3, 0, 0.1], R: [-0.4, -0.7, 0.4], dR: [-0.5, 0.3, 0.8], L: [0.16, -0.3, 0.5], fR: [-0.06, 0.02, -0.5, 1.3], fL: [0.08, 0.02, -0.44, 1.3] },
    { u: 0.86, hip: [0, -0.54, -0.05], spine: [0.2, 0, 0], chest: [0.1, 0, 0], head: [-0.2, 0, 0.1], R: [-0.4, -0.74, 0.4], L: [0.02, -0.1, 0.52] },
    { u: 1.24, hip: [0, -0.6, 0.02], hipR: [0.72, 0, 0.1], spine: [0.42, 0.1, 0.08], chest: [0.3, 0.1, 0.1], head: [0.3, 0.3, 0.2], R: [-0.5, -0.5, 0.6], dR: [-0.6, 0, 0.8], L: [0.2, -0.6, 0.66], fR: [-0.06, 0.02, -0.56, 1.5], fL: [0.08, 0.02, -0.5, 1.5] }, { u: 1.5, hip: [0, -0.62, 0.03], hipR: [0.8, 0, 0.12], spine: [0.46, 0.1, 0.1], chest: [0.34, 0.12, 0.1], head: [0.34, 0.34, 0.24] }], LAST),
  // Auftritt: richtet sich aus dem Sand auf und schüttelt ihn ab
  spawn: { o: { phased: false, dur: 0.9, fullBody: true, blend: 0.01, add: (p, _t, u) => { const k = bump(u, 0.62, 0.16); p[C.chest + 1]! += 0.3 * Math.sin(u * 46) * k; p[C.head + 1]! += 0.4 * Math.sin(u * 46 - 1) * k; } }, k: [{ u: 0, hip: [0, -0.6, 0], hipR: [0.7, 0, 0], spine: [0.5, 0, 0], chest: [0.4, 0, 0], head: [0.4, 0, 0], R: [-0.3, -0.8, 0.4], dR: [-0.6, 0.1, 0.8], L: [0.3, -0.8, 0.4], fR: [-0.06, 0, -0.4, 1.2], fL: [0.08, 0, 0.1] }, { u: 0.45, hip: [0, -0.3, 0], hipR: [0.3, 0, 0], spine: [0.4, 0, 0], chest: [0.2, 0, 0], R: [-0.3, -0.5, 0.6], dR: [0, 0.96, 0.2], fR: [-0.05, 0, -0.2, 0.3] }, { u: 0.8, hip: [0, -0.04, 0], hipR: [0, 0, 0], spine: [0.06, 0, 0], chest: [-0.06, 0, 0], head: [-0.2, 0, 0] }] },
};

export function duneWalker(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.45, legL: 0.44, hipW: 0.092, shW: 0.185, armU: 0.32, armL: 0.31, head: 0.25, neckH: 0.225, neck: 0.075 })); rig.pos[3 * 3 + 2] = 0.03; rig.pos[4 * 3 + 2] = 0.07;
  const H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), Y = (t: number) => H + (sh - H) * t, coat = { y0: H + 0.05, y1: 0.34, r0: [0.15, 0.125] as [number, number], r1: [0.29, 0.29] as [number, number], n: 6, segs: 2, name: 'rock' }, cn = skirtChains(rig, { ...coat, stiff: 0.07, gravity: 7, drag: 3.2, pad: 0.05 });
  const KP: V3 = [0.2, H - 0.02, 0.03], krug = rig.bone('x_krug', 'hips', KP), sand = rig.bone('x_rinnsal', 'x_krug', [KP[0], KP[1] - 0.24, KP[2]]);
  const s = new Sculpt(rig, detail), T: Skin = ['hips', 'spine', 'chest'], mid: V3 = [0, Y(0.5), 0];
  // Leib: eingefallen, Rippen zeichnen sich ab, darüber Binden
  const P = profile([[Y(-0.2), 0.1, 0.085, 0.09, 0], [Y(0), 0.13, 0.1, 0.105, 0], [Y(0.28), 0.1, 0.078, 0.085, 0], [Y(0.55), 0.145, 0.118, 0.12, 0], [Y(0.82), 0.168, 0.12, 0.13, 0], [Y(1), 0.15, 0.09, 0.11, -0.01], [Y(1.14), 0.07, 0.06, 0.068, 0.005]]);
  surface(s, (u, v) => P(u * 2 * PI + PI, lerp(Y(-0.2), Y(1.14), v)), W.dry, { skin: T, nu: 12, nv: 9, from: mid, hatch: 1.3, shade: (_u, v) => 0.9 + 0.3 * Math.sin(v * 44) * bump(v, 0.6, 0.18) });
  for (const [t, h, a, b] of [[0.16, 0.05, 0.1, -0.12], [0.34, 0.045, -0.12, 0.16], [0.52, 0.05, 0.16, 0.1]] as const) { const q = P(PI / 2, Y(t)), f = P(0, Y(t)), r = P(PI, Y(t)); bind(s, [0, Y(t), (f[2] + r[2]) / 2], [q[0] + 0.012, (f[2] - r[2]) / 2 + 0.012], h, [a, b], t === 0.34 ? W.linenD : W.linen, T, 10); }
  // zerrissener Rock und Überwurf: rechts kurz, links lang bis zur Hüfte
  const ck = chainSkin(rig, cn, true), rock: Surf = (u, v) => { const a = u * 2 * PI, k = 1 + 0.06 * v * Math.sin(a * 5); return [Math.sin(a) * lerp(coat.r0[0], coat.r1[0], v) * k, lerp(coat.y0, coat.y1, v), Math.cos(a) * lerp(coat.r0[1], coat.r1[1], v) * k]; };
  tatter(s, W.umberL, rock, { skin: ck, n: 7, nv: 4, from: [0, 0.7, 0], seed: 3, min: 0.62, lift: 0.05, tip: 0.24, p2: W.linenD });
  s.loft([[-0.03, 0.13], [-0.024, 0.155], [0.024, 0.15], [0.03, 0.126]].map(([d, r]) => ({ p: [0, H + 0.055 + d!, 0] as V3, r: [r!, r! * 0.86] as [number, number] })), W.strap, { skin: ['hips', 'spine'], seg: 11, flat: true, crease: 32 });
  const shawl: Surf = (u, v) => { const a = lerp(0, 2 * PI, u), sd = Math.sin(a), len = 0.27 + 0.2 * Math.max(0, sd) + 0.1 * bump(Math.cos(a), -1, 0.6), q = lerp(0.075, 0.255, Math.sin(Math.min(1, v * 1.35) * PI / 2)), f = 0.012 * v * Math.sin(a * 7); return [sd * (q * 1.03 + f), sh + 0.1 - 0.03 * v - len * v ** 1.6 + 0.02 * sd * sd * bump(v, 0.4, 0.3), Math.cos(a) * (q * 0.8 + f) + 0.012]; };
  s.cloth(shawl, W.linen, { skin: (_x, _y, _z, u, v) => { const g = Math.sin(u * 2 * PI), k = Math.min(0.55, Math.abs(g) * v * 0.7); return ['chest', 1 - k, g > 0 ? 'armL' : 'armR', k]; }, nu: 20, nv: 5, from: [0, sh - 0.2, 0], thick: 0.014, crease: 65, hem: W.dye, hemW: 0.15, wear: 0.1, hatch: 0.06, shade: (u, v) => 1 + 0.2 * v * Math.sin(u * 2 * PI * 7) });
  s.loft([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const a = (i / 8) * 2 * PI; return { p: [Math.sin(a) * 0.098, sh + 0.1 + 0.015 * Math.sin(a * 2), 0.02 + Math.cos(a) * 0.09] as V3, r: 0.034 + 0.006 * Math.sin(a * 3) }; }), W.dye, { skin: ['chest', 'neck'], seg: 6, crease: 60, hatch: 0.1 });
  tail(s, [[-0.05, sh + 0.09, -0.09], [-0.08, sh - 0.08, -0.17], [-0.07, sh - 0.27, -0.2], [-0.1, sh - 0.4, -0.2]], 0.045, W.dye, 'chest');
  s.both((g) => {
    arm(s, W.dry, { r: 0.76, muscle: 0.8 }); armWraps(s, g > 0 ? [0.24, 0.62, 0.71, 0.8, 0.9] : [0.36, 0.45, 0.66, 0.9], (t) => (t < 0.5 ? 0.05 : lerp(0.047, 0.035, (t - 0.5) * 2)), 0.03); hand(s, W.dry, { k: 1.15 });
    leg(s, W.dry, { r: 0.74, muscle: 0.85, from: 0.05 }); legWraps(s, g > 0 ? [0.56, 0.64, 0.73, 0.82, 0.91] : [0.42, 0.68, 0.77, 0.9], (t) => lerp(0.056, 0.041, Math.max(0, t - 0.4) / 0.6), 0.034);
    const f = rig.at('footL'); s.loft([{ p: [f[0], 0.05, -0.05], r: [0.03, 0.035] }, { p: [f[0], 0.06, 0.02], r: [0.036, 0.045] }, { p: [f[0], 0.036, 0.1], r: [0.042, 0.03] }, { p: [f[0], 0.024, 0.165], r: [0.034, 0.018] }], W.dry, { skin: ['footL', 'toeL'], seg: 7, caps: true, crease: 50 }); s.loft([{ p: [f[0], 0.012, -0.075], r: [0.036, 0.012], n: 4 }, { p: [f[0], 0.012, 0.06], r: [0.05, 0.012], n: 4 }, { p: [f[0], 0.012, 0.19], r: [0.036, 0.012], n: 4 }], W.strapD, { skin: ['footL', 'toeL'], seg: 7, caps: true }); bind(s, [f[0], 0.05, 0.09], [0.047, 0.026], 0.018, [PI / 2, 0], W.strap, ['footL', 'toeL'], 6);
  });
  // Kopf: Knochengesicht, Kinn und Hals umwickelt, darüber der Hut
  s.loft([{ p: [0, sh + 0.05, 0.01], r: 0.06 }, { p: [0, hd[1] + 0.03, hd[2] - 0.005], r: 0.052 }], W.linenD, { skin: ['neck', 'head', 'chest'], seg: 8 });
  s.at([0, hd[1] * -0.14, hd[2] * -0.14], [0, 0, 0], 1.14, () => { dryFace(s, { eye: W.sun, cover: 0.55 });
    hat(s, W.straw, { r: 0.128, y: 0.84, rot: [-0.5, 0.2, 0.13], nu: 24, band: W.dye, bandY: [0.03, 0.022, 0.134], edge: W.strawD, brim: (a) => [0.37 - 0.12 * bump(a, 4.1, 0.22) + 0.012 * Math.sin(a * 6), -0.05 + 0.035 * Math.sin(a * 2 + 0.6) - 0.03 * bump(a, 1.2, 0.6)], crown: [{ p: [0, -0.05, 0], r: [0.124, 0.13] }, { p: [0, 0.06, 0], r: [0.113, 0.118] }, { p: [0.004, 0.135, -0.006], r: [0.07, 0.074] }, { p: [0.012, 0.2, -0.018], r: [0.016, 0.018] }] });
    const q = rig.at('head'); for (const [a, l] of [[3.95, 0.1], [4.2, 0.13], [4.45, 0.08]] as const) s.horn([[Math.sin(a) * 0.23, q[1] + 0.12, q[2] + Math.cos(a) * 0.23], [Math.sin(a) * (0.25 + l), q[1] + 0.1, q[2] + Math.cos(a) * (0.25 + l)], [Math.sin(a) * (0.25 + l * 1.3), q[1] + 0.05, q[2] + Math.cos(a) * (0.25 + l * 1.3)]], 0.012, W.strawD, { skin: 'head', seg: 3, steps: 2, noOcc: true }); });
  // Krug am Seil: Riss an der Seite, daraus rinnt Sand
  s.tube([[-0.13, sh + 0.08, 0.02], [-0.06, Y(0.86), 0.175], [0.08, Y(0.4), 0.155], [0.19, H + 0.03, 0.06]], 0.013, W.rope, { skin: T, seg: 5, steps: 8, noOcc: true }); s.tube([[-0.13, sh + 0.08, 0.02], [-0.1, Y(0.86), -0.15], [0.06, Y(0.4), -0.14], [0.19, H + 0.03, 0.02]], 0.013, W.rope, { skin: T, seg: 5, steps: 8, noOcc: true });
  s.at(KP, [0, 0, 0], 1, () => { const o = { skin: 'x_krug', noOcc: true } as const; s.tube([[0, 0, 0], [0, -0.05, 0]], 0.012, W.rope, { ...o, seg: 5, steps: 1 }); lathe(s, [0.03, -0.27, 0], [[0.03, -0.01], [0.055, 0], [0.105, 0.06], [0.118, 0.12], [0.09, 0.175], [0.045, 0.205], [0.04, 0.23], [0.06, 0.245]], W.clay, 'x_krug', { seg: 10, crease: 45 }); lathe(s, [0.03, -0.27, 0], [[0.12, 0.1], [0.123, 0.115], [0.12, 0.13]], W.linenL, 'x_krug', { seg: 10, caps: false }); lathe(s, [0.03, -0.27, 0], [[0.046, 0.238], [0.044, 0.247]], VOID, 'x_krug', { seg: 8, line: false }); s.tube([[0.07, -0.05, 0], [0.13, -0.09, 0], [0.12, -0.15, 0]], 0.013, W.clayD, { ...o, seg: 5, steps: 4 });
    s.crack((u, v) => { const a = lerp(-0.9, 0.9, u), y = lerp(-0.08, -0.26, v); return [0.03 + Math.sin(a) * 0.112, y, Math.cos(a) * 0.112]; }, [[0.3, 0.1], [0.42, 0.34], [0.36, 0.55], [0.52, 0.8]], 0.011, VOID, { ...o, from: [0.03, -0.17, 0], lift: 0.006 });
    s.loft([{ p: [0.03, -0.24, 0.1], r: 0.008 }, { p: [0.03, -0.3, 0.125], r: 0.012 }, { p: [0.03, -0.5, 0.13], r: 0.007 }], W.sand, { skin: 'x_rinnsal', seg: 4, caps: true, noOcc: true, line: false }); });
  // Stab: krumm, oben gegabelt, mit Stofffetzen und Schelle
  s.weapon('R', (k) => { const o = { skin: k, noOcc: true } as const; s.tube([[0.01, BUTT, 0], [-0.02, -0.4, 0.012], [0.015, 0, 0], [-0.01, 0.44, -0.012], [0.02, 0.74, 0]], (t) => 0.029 + 0.004 * Math.sin(t * 17), W.wood, { ...o, seg: 6, steps: 9, hatch: 0 }); s.horn([[0.02, 0.72, 0], [0.09, 0.84, 0.01], [0.075, TOP, 0]], 0.03, W.wood, { ...o, seg: 5, steps: 4, taper: 2, tip: 0.35 }); s.horn([[0.015, 0.72, 0], [-0.07, 0.8, 0], [-0.13, 0.86, 0.01]], 0.026, W.wood, { ...o, seg: 5, steps: 3, taper: 2, tip: 0.3 });
    for (const y of [-0.05, 0.05, 0.63]) s.loft([[-0.03, 0.028], [-0.02, 0.04], [0.02, 0.04], [0.03, 0.028]].map(([d, r]) => ({ p: [0.006, y + d!, 0] as V3, r: r! })), y > 0.5 ? W.dye : W.linenD, { ...o, seg: 6, crease: 30 }); tail(s, [[0.01, 0.64, 0.03], [0.05, 0.55, 0.07], [0.06, 0.42, 0.06]], 0.04, W.dye, k); lathe(s, [-0.12, 0.78, 0.01], [[0.008, 0.07], [0.02, 0.05], [0.032, 0.012], [0.04, 0]], W.brassL, k, { seg: 7 }); });
  const swing = hanging(70, 3), at = new THREE.Vector3(), rel = new THREE.Vector3(...KP).sub(new THREE.Vector3(...rig.at('hips'))), k = soft();
  return {
    key: 'dune_walker', geometry: s.finish(), rig, style: 'staff', height: 1.95, bound: 2.3, tip: [0, 0, TOP], clips: CLIPS, dissolve: '#e6c88a', wind: 0.8, opts: { grip2: -0.34 },
    stance: { hip: [0, -0.06, 0], hipR: [0.08, -0.06, 0.02], spine: [0.2, 0.02, 0.02], chest: [0.12, 0.04, 0.03], head: [-0.3, 0.02, -0.04], R: [-0.4, -0.46, 0.5], dR: [0.02, 0.9, -0.36], L: [0.24, -0.78, 0.22], dL: [0, -0.1, 1], fR: [-0.03, 0, -0.1], fL: [0.03, 0, 0.12] }, gait: { swing: 0.45, swingR: 0.1, sway: 1.4, limp: 0.35, stride: 0.95 },
    life: (c: ExtraCtx) => { const d = k(c, 'cover', has(c, 'dazzled') && c.clip !== 'death' ? (c.clip && c.u > 0.75 && c.u < 2 ? 0.2 : c.clip ? 0.75 : 1) : 0, 11, 5); if (d < 0.01) return; blendTo(c.P, d * 0.92, HIDE_EYES); c.P[C.hip + 1]! -= 0.05 * d; c.P[C.chest + 1]! += 0.05 * d * Math.sin(c.t * 5.1); }, // im Licht: beide Hände vor den Augen
    extra: (c) => { at.copy(rel).applyQuaternion(c.S.q[0]!).add(c.S.p[0]!); swing(c, krug, at, 0.4, 0, 0.1); c.S.follow(sand); c.S.s[sand] = c.clip === 'death' ? 0.001 : 0.8 + 0.2 * Math.sin(c.t * 13); },
  };
}

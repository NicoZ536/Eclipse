/** Gerlind, die Fahnenträgerin: hochgewachsen und aufrecht, schwarzer Brustpanzer über einem verblichenen violetten Waffenrock, auf dem Helm ein halber, zerbrochener Strahlenkranz. Sie trägt eine Fahne von doppelter Mannshöhe; das Glied der Kette ist die Spitze der Stange. Steht die Fahne im Boden, zieht sie den Säbel. Auf dem Rücken steckt ein Bündel Wimpel. In der zweiten Phase fliegt der Helm davon, ihr heller Zopf löst sich, und die Fahne hängt in Fetzen. */
import * as THREE from 'three';
import type { Actor } from '../../../contracts/sim';
import type { GameSession } from '../../../contracts/app';
import { B, bipedRig, body, type Rig, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { boot, cloth, fist, hairCap, lock } from '../parts/body';
import { visage, type FaceOpt } from '../parts/face';
import { chainSkin, skirtChains, sunMark } from '../parts/gear';
import { gripHand } from '../parts/grip';
import { gesture } from './bosses_gesture';
import { PI, lerp, tatters, tuck, type Fn } from './bosses_b_parts';
import { braid, sleeve, trouser } from './npcs_parts';
import { change, drawTrunk, ring, rollWeapon, store, trunkOf, type Row } from './wardens_b_kit';
import { BLACK, BLACKL, BONE, HIDE, HIDED, IRON, OLDGOLD, STEEL, WOOD, bracer, raw, scratched, shed, shinPlate, shoulder, sunLink } from './captains_a_kit';
import { BANNER_CLIPS, BANNER_MOVES, planted, pennantHeld, drawn } from './captains_a_banner_clips';

const ROCK = cloth('#746a86', '#5a516c', raw), ROCKL = cloth('#aca3b6', undefined, raw), FLAG = cloth('#857899', '#665a7a', { ...raw, noise: 0.3 }), INKED: Paint = { c: '#262230', raw: true, noise: 0.15, ao: false }, HAIR = cloth('#d8c79c', '#b79f6c', { raw: true, noise: 0.14 });
const FACE: FaceOpt = { tone: '#d6ab90', deep: '#8a5b55', warm: '#cf8271', iris: '#566b86', nose: [1.15, 0.85, 0.5], brow: cloth('#8a7448'), browW: 1.1, browTilt: 1.1, lids: 0.4, age: 0.35, jaw: 1.15, cheek: 1.35, long: 1.06, smile: -0.35, lips: '#a5605a', lit: 1.42 };
/** Stange: Fuß, Querholz, Spitze (Mitte des Glieds bei TOP) */ export const FOOT = -1.2, BAR = 1.62, TOP = 1.98, TIP = 2.2;

/** Hakenlose Fahnenstange im Waffenrahmen (+Y Schaft, ±Z Querholz) samt Glied an der Spitze */
export function flagPole(s: Sculpt, k: string) {
  const o = { skin: k, noOcc: true } as const;
  s.tube([[0, FOOT + 0.12, 0], [0.006, -0.3, 0.004], [-0.006, 0.7, 0], [0, BAR + 0.12, 0]], (t) => 0.04 * (1 - 0.14 * t) * (1 + 0.04 * Math.sin(t * 27)), WOOD, { ...o, seg: 7, steps: 12, hatch: 0 }); s.loft([[FOOT, 0.006], [FOOT + 0.16, 0.05], [FOOT + 0.24, 0.054], [FOOT + 0.26, 0.036]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), IRON, { ...o, seg: 6, caps: true, crease: 20 });
  for (const [a, b, r] of [[-0.16, 0.16, 0.05], [-0.72, -0.5, 0.05], [BAR - 0.1, BAR + 0.1, 0.058]] as const) s.loft([[a - 0.01, r * 0.8], [a, r], [b, r], [b + 0.01, r * 0.8]].map(([y, q]) => ({ p: [0, y!, 0] as V3, r: q! })), b > 1 ? BLACK : HIDE, { ...o, seg: 7, caps: true, crease: 30, hatch: 1.3 });
  s.tube([[0.01, BAR, -0.64], [0, BAR + 0.01, 0], [0.01, BAR, 0.64]], 0.03, WOOD, { ...o, seg: 6, steps: 4 }); for (const m of [1, -1]) { s.ball([0.01, BAR, m * 0.66], [0.044, 0.044, 0.05], BLACKL, { ...o, seg: 6, rows: 4 }); }
  s.loft([[BAR + 0.1, 0.05], [BAR + 0.14, 0.07], [BAR + 0.19, 0.05]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), BLACK, { ...o, seg: 6, crease: 20, caps: true });
  s.at([0, TOP, 0], [0, PI / 2, 0], 1, () => sunLink(s, 0.12, 0.25, 0.04, k));
}
export const flagChains = (rig: Rig, parent: string, at: V3, upright = false) => { const out: string[] = []; for (let i = 0; i < 4; i++) { const x = lerp(-0.56, 0.56, i / 3), pts: V3[] = [0, 1, 2, 3, 4].map((k) => { const q = x * (1 + 0.04 * k), y = BAR - 0.02 - k * 0.34, d = 0.05 + 0.02 * k; return upright ? [at[0] + q, at[1] + y, at[2] - d] : [at[0] + q, at[1] + d, at[2] + y]; }), name = 'tuch'; rig.chain(name + i, parent, pts, { stiff: 0.012, gravity: 9, drag: 3, pad: 0.02, collide: false, ...(i ? { side: out[i - 1]! } : {}) }); out.push(name + i); } return out; };
/** Tuch am Querholz: sechs Bahnen verschiedener Länge, darauf die schwarze Sonne mit beinernen Strahlen, von beiden Seiten */
export function flagCloth(s: Sculpt, names: string[], at: V3, rot: V3 = [PI / 2, 0, 0], tint: Paint = FLAG) {
  s.at(at, rot, 1, () => {
    const o = { w0: 0.6, w1: 0.66, y0: BAR - 0.02, y1: BAR - 1.4, z0: -0.045, z1: -0.09, wrap: 0 }, strips: [number, number, number][] = [[0, 0.17, 0.8], [0.17, 0.36, 1], [0.36, 0.55, 0.92], [0.55, 0.7, 0.98], [0.7, 0.86, 0.74], [0.86, 1, 0.96]];
    // oben ein ganzes Tuch, darunter zerfetzte Bahnen
    tatters(s, names, tint, { ...o, strips, gap: 0.045, folds: 0.55, hem: INKED, hemW: 0.05, wear: 0.2, nv: 12, lift: 0 });
    const sk = chainSkin(s.rig, names, false, 0.02) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[], sheet: Fn = (u, v) => { const x = u * 2 - 1; return [x * lerp(o.w0, o.w1, v), lerp(o.y0, o.y1, v) + (1 - v) * 0.02 * (1 - x * x), lerp(o.z0, o.z1, Math.max(0, v) ** 0.8)]; }, circle = (r: number, n: number) => Array.from({ length: n }, (_, i): [number, number] => [0.5 + Math.sin((i / n) * 2 * PI) * r * 1.12, 0.38 - Math.cos((i / n) * 2 * PI) * r]);
    for (const m of [1, -1] as const) { sunMark(s, { fn: sheet, skin: sk }, [0.5, 0.38], [0.21, 0.185], BONE, { star: true, n: 12, ray: 1.55, side: m, lift: 0.05 }); s.patch(sheet, [0.5, 0.38], circle(0.15, 14), INKED, { skin: sk, side: m, lift: 0.062 }); }
    for (const x of [-0.5, -0.3, -0.1, 0.1, 0.3, 0.5]) s.loft([[-0.022, 0.034], [-0.016, 0.044], [0.016, 0.044], [0.022, 0.034]].map(([d, r]) => ({ p: [x + d!, BAR, 0] as V3, r: r! })), INKED, { skin: (_x, _y, _z) => sk(0, 0, 0, 0.5 + x / 1.2, 0), seg: 6, noOcc: true });
  });
}
/** Wurfwimpel entlang +Y: kurzer Speer mit dreieckigem Fähnchen */
function pennant(s: Sculpt, l: number, k: Skin, p: Paint, flip = 1) { const o = { skin: k, noOcc: true } as const; s.tube([[0, -l * 0.5, 0], [0, l * 0.42, 0]], 0.017, WOOD, { ...o, seg: 5, steps: 2 }); s.loft([[l * 0.4, 0.018], [l * 0.44, 0.04], [l * 0.6, 0.004]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), STEEL, { ...o, seg: 4, caps: true, crease: 10 }); s.cloth((u, v) => [flip * (0.015 + v * 0.44), l * 0.37 - (0.02 + 0.34 * u) * (1 - v) - 0.17 * v, 0.03 * Math.sin(v * 7)], p, { ...o, nu: 3, nv: 4, side: 1, thick: 0.012 }); }

export function bannerBearer(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.53, legL: 0.51, ankle: 0.1, foot: 0.2, hipW: 0.13, spine: 0.18, chest: 0.24, shW: 0.255, shH: 0.22, neckH: 0.27, neck: 0.1, armU: 0.41, armL: 0.4, head: 0.27 })); rig.pos[4 * 3 + 2] = 0.03;
  const H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), h = rig.body.head, Y = (t: number) => H + (sh - H) * t, mid: V3 = [0, Y(0.5), 0], sk: Skin = ['chest', 'spine', 'hips'];
  const coat = { y0: Y(0.12), y1: 0.3, r0: [0.21, 0.19] as [number, number], r1: [0.47, 0.48] as [number, number], az: [0.32, 2 * PI - 0.32] as [number, number], n: 8, segs: 3, name: 'rock' }, cn = skirtChains(rig, { ...coat, stiff: 0.06, gravity: 7, drag: 3.2, pad: 0.05 });
  const ZP: V3[] = [[0, hd[1] + 0.03, -0.15], [0, hd[1] - 0.2, -0.23], [0, hd[1] - 0.46, -0.26], [0.02, hd[1] - 0.74, -0.27], [0.03, hd[1] - 0.98, -0.28]]; rig.chain('zopf', 'head', ZP, { hair: true, stiff: 0.03, gravity: 9, drag: 3, pad: 0.07, radial: [0, 0, -1] });
  const W = rig.at('wpnR'), pole = rig.bone('x_fahne', 'wpnR', W), blade = rig.bone('x_saebel', 'wpnR', W), helm = rig.bone('x_helm', 'head', [0, hd[1] + h * 0.5, hd[2]]), sheath = rig.bone('x_griff', 'hips', [0.2, H + 0.05, 0.1]), WL = rig.at('wpnL'), wimpel = rig.bone('x_wimpel', 'wpnL', WL), names = flagChains(rig, 'x_fahne', W);
  const s = new Sculpt(rig, detail);

  // ---- Leib: Gambeson, darüber der kantige schwarze Brustpanzer
  const T: Row[] = [[-0.2, 0.18, 0.14, 0.17], [0, 0.21, 0.16, 0.185], [0.2, 0.165, 0.135, 0.145], [0.36, 0.165, 0.14, 0.14], [0.6, 0.215, 0.195, 0.17], [0.76, 0.245, 0.205, 0.18], [0.9, 0.25, 0.15, 0.17], [1.0, 0.19, 0.11, 0.14], [1.1, 0.1, 0.09, 0.1]], trunk = trunkOf(Y, T); drawTrunk(s, Y, T, ROCK, 0.24);
  const front: Fn = (u, v) => { const a = lerp(-1.35, 1.35, u), q = Math.abs(a) / 1.35, p = trunk(a, lerp(0.97 - 0.1 * (1 - q) - 0.1 * q ** 4, 0.27 - 0.07 * (1 - q), v), 0.035); return [p[0], p[1], p[2] + 0.05 * Math.max(0, 1 - q * 2.6) * Math.sin(Math.min(1, v * 1.3) * PI)]; };
  s.plate(front, BLACK, { skin: sk, trimPaint: BLACKL, nu: 8, nv: 4, trim: 0.075, from: mid, thick: 0.026, crease: 22, studs: 6 }); scratched(s, front, [0.5, 0.42], [0.155, 0.2], sk, mid, 0.04);
  s.plate((u, v) => trunk(PI + lerp(-1.3, 1.3, u), lerp(0.97, 0.3, v), 0.03), BLACK, { skin: sk, trimPaint: BLACKL, nu: 6, nv: 3, trim: 0.08, from: mid, thick: 0.02, crease: 22 });
  s.plate((u, v) => { const a = lerp(0, 2 * PI, u), r = lerp(0.1, 0.165, v); return [Math.sin(a) * r * 1.05, sh + 0.14 - 0.12 * v, 0.0 + Math.cos(a) * r]; }, BLACK, { skin: ['chest', 'neck'], trimPaint: BLACKL, nu: 10, nv: 1, trim: 0.18, closedU: true, from: [0, sh, 0], thick: 0.016, crease: 22 });
  ring(s, [0, Y(0.17), 0], [[-0.045, 0.175], [-0.036, 0.205], [0.036, 0.205], [0.045, 0.175]], HIDE, ['hips', 'spine'], { seg: 16, k: 0.86 }); s.plate((u, v) => [(u - 0.5) * 0.12, Y(0.17) + (0.5 - v) * 0.11, 0.185], OLDGOLD, { skin: ['hips', 'spine'], nu: 2, nv: 2, trim: 0.24, from: [0, H, 0], thick: 0.02 });
  // Waffenrock, vorn geschlitzt, heller Besatz; darüber zwei kantige Hüftplatten
  const ck = chainSkin(rig, cn), tail: Fn = (u, v) => { const a = lerp(coat.az[0], coat.az[1], u), f = 1 + 0.07 * v * (Math.sin(a * 9) * 0.6 + Math.sin(a * 5 + 1) * 0.4); return [Math.sin(a) * lerp(coat.r0[0], coat.r1[0], v ** 0.85) * f, lerp(coat.y0, coat.y1, v), Math.cos(a) * lerp(coat.r0[1], coat.r1[1], v ** 0.85) * f]; };
  s.cloth(tail, ROCK, { skin: ck, nu: 28, nv: 7, from: [0, 0.8, 0], thick: 0.022, crease: 60, edge: ROCKL, edgeW: 0.03, hem: ROCKL, hemW: 0.09, wear: 0.06, hatch: 0.05, shade: (u, v) => 1 + 0.24 * v * Math.sin(lerp(coat.az[0], coat.az[1], u) * 9) });
  s.both(() => { for (let i = 1; i >= 0; i--) s.plate((u, v) => { const a = lerp(0.75, 2.15, u), g = 1 + (v + i * 0.9) * 0.16; return [Math.sin(a) * 0.235 * g, Y(0.12) - i * 0.13 - v * 0.15, Math.cos(a) * 0.21 * g]; }, BLACK, { skin: ['hips', 'legL'], trimPaint: BLACKL, nu: 4, nv: 1, trim: 0.14, from: [0, H, 0], thick: 0.018, crease: 22 }); });

  // ---- Arme, Beine
  s.both((sd) => { sleeve(s, ROCK, { r0: 0.1, r1: 0.075, to: 0.92, puff: 0.12, folds: 1.3 }); shoulder(s, { k: sd > 0 ? 1.02 : 0.88, lames: sd > 0 ? 3 : 2 }); bracer(s, { k: 1.18 }); fist(s, HIDED, { size: 1.6 }); trouser(s, cloth('#4c4654', undefined, raw), { r: 1.05, to: 0.7 }); boot(s, HIDED, { size: 1.42, shaft: 0.6, sole: IRON }); shinPlate(s, { k: 1.05 }); });

  // ---- Kopf: strenges Gesicht, straff zurückgenommenes Haar, dicker Zopf
  visage(s, FACE); hairCap(s, HAIR, { r: 1.09, front: 0.05 }); braid(s, HAIR, ZP, 0.075, ['head', 'zopf0', 'zopf1', 'zopf2', 'zopf3'], { n: 11, tie: HIDED, tail: 0.1 });
  for (const m of [1, -1]) lock(s, HAIR, [[m * h * 0.3, hd[1] + h * 0.78, hd[2] + h * 0.3], [m * h * 0.44, hd[1] + h * 0.5, hd[2] + h * 0.3], [m * h * 0.42, hd[1] + h * 0.08, hd[2] + h * 0.26]], 0.03, { steps: 4 });
  s.keep(() => {
    // Helm: kantige Glocke mit Wangenstücken, davor der halbe Strahlenkranz, rechts abgebrochen
    s.at([0, hd[1] + h * 0.5, hd[2]], [-0.06, 0, 0], 1, () => { const o = { skin: 'x_helm' } as const;
      s.loft([[-0.08, 0.5, 0.56], [0.12, 0.52, 0.59], [0.34, 0.47, 0.54], [0.54, 0.32, 0.38], [0.66, 0.1, 0.12]].map(([y, x, z]) => ({ p: [0, y! * h, -0.02 * h] as V3, r: [x! * h, z! * h] as [number, number], n: 2.6 })), BLACK, { ...o, seg: 10, flat: true, caps: 'end', crease: 18 });
      s.plate((u, v) => { const a = lerp(1.2, 2 * PI - 1.2, u), r = 1 + 0.35 * v; return [Math.sin(a) * 0.51 * h * r, (-0.06 - 0.42 * v) * h, Math.cos(a) * 0.56 * h * r - 0.02 * h]; }, BLACK, { ...o, trimPaint: BLACKL, nu: 8, nv: 2, trim: 0.1, from: [0, 0, 0], thick: 0.016, crease: 22 });
      s.both(() => s.plate((u, v) => { const a = lerp(0.72, 1.3, u); return [Math.sin(a) * 0.53 * h * (1 - 0.12 * v), (-0.02 - 0.5 * v * (1 - 0.3 * (1 - u))) * h, Math.cos(a) * 0.6 * h]; }, BLACK, { ...o, trimPaint: BLACKL, nu: 2, nv: 2, trim: 0.16, from: [0, 0, 0], thick: 0.014, crease: 22 }));
      s.plate((u, v) => { const a = lerp(-1.4, 1.4, u); return [Math.sin(a) * 0.55 * h, (0.14 - 0.17 * v - 0.05 * Math.cos(a * 1.1)) * h, Math.cos(a) * 0.63 * h - 0.02 * h]; }, OLDGOLD, { ...o, nu: 7, nv: 1, trim: 0.2, from: [0, 0, 0], thick: 0.02 });
      for (let i = 0; i < 9; i++) { const a = lerp(-1.45, 1.45, i / 8), broken = i < 3, l = h * (i % 2 ? 0.62 : 0.95) * (broken ? [0.28, 0.5, 0.36][i]! : 1) * (1 - 0.12 * Math.abs(a)), x = Math.sin(a), y = Math.cos(a), r0 = 0.5 * h, c: V3 = [0, 0.16 * h, 0.12 * h - 0.05 * Math.abs(x)], w = 0.044;
        s.at([c[0] + x * r0, c[1] + y * r0 * 0.86, c[2]], [0, 0, -a], 1, () => s.loft([[-0.03, w * 0.8], [l * 0.35, w * 1.15], [l * 0.8, w * 0.6], [l, broken ? w * 0.5 : 0.004]].map(([q, k]) => ({ p: [0, q!, -0.02 * (q! / l)] as V3, r: [k!, k! * 0.42] as [number, number] })), i % 2 ? BLACKL : OLDGOLD, { ...o, seg: 4, caps: true, crease: 10, noOcc: true })); } });

  });
  // ---- Bündel Wimpel auf dem Rücken, Säbelscheide
  s.keep(() => {
    s.at([0.02, Y(0.66), -0.2], [0, 0, 0.2], 1, () => { s.loft([[-0.26, 0.05], [-0.24, 0.085], [0.2, 0.095], [0.24, 0.075]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: [r!, r! * 0.8] as [number, number] })), HIDE, { skin: 'chest', seg: 8, caps: true, crease: 35, hatch: 1.2 }); for (const [i, a] of [[0, 0.5], [1, 0.1], [2, -0.32]] as const) s.at([i * 0.03 - 0.03, 0.28, -0.02 * i], [-0.12, 0.25, a], 1, () => pennant(s, 1.05, 'chest', i % 2 ? BONE : FLAG, i > 1 ? 1 : -1)); });
    s.tube([[0.2, H + 0.06, 0.12], [0.235, H - 0.14, 0.02], [0.27, H - 0.34, -0.1], [0.305, H - 0.55, -0.24]], (t) => 0.034 - 0.01 * t, HIDED, { skin: 'hips', seg: 6, steps: 7, flat: 1.5, caps: true }); s.at([0.2, H + 0.09, 0.15], [0.9, 0, 0.1], 1, () => { hilt(s, 'x_griff'); });
  });
  // ---- Fahne, Säbel, Wurfwimpel
  s.weapon('R', () => flagPole(s, 'x_fahne')); s.keep(() => flagCloth(s, names, W));
  s.weapon('R', () => { hilt(s, 'x_saebel'); s.blade([[0.1, 0.045, 0], [0.4, 0.05, 0.012], [0.75, 0.052, 0.0], [1.05, 0.046, -0.05], [1.26, 0.03, -0.12], [1.38, 0.003, -0.18]].map(([y, w, x]) => ({ y: y!, w: w!, x: x!, t: 0.016 })), BLACKL, STEEL, { skin: 'x_saebel', noOcc: true }); });
  s.keep(() => {
    s.at([WL[0], WL[1], WL[2] + 0.1], [PI / 2, 0, 0], 1, () => pennant(s, 1.0, 'x_wimpel', BONE));
  });
  function hilt(k: Sculpt, bone: string) { const o = { skin: bone, noOcc: true } as const; k.tube([[0, -0.1, 0], [0, 0.08, 0]], 0.026, HIDED, { ...o, seg: 6, steps: 2, hatch: 1.3 }); k.ball([0, -0.13, 0], 0.036, OLDGOLD, { ...o, seg: 6, rows: 4 }); k.loft([[0.07, 0.05], [0.08, 0.085], [0.1, 0.085], [0.11, 0.05]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: [r! * 1.25, r! * 0.7] as [number, number] })), OLDGOLD, { ...o, seg: 7, caps: true, crease: 25 }); k.tube([[0.1, 0.09, 0], [0.115, 0, 0], [0.03, -0.12, 0]], 0.014, OLDGOLD, { ...o, seg: 4, steps: 5 }); }

  const roll = rollWeapon(), was = store(() => ({ stands: 0 })), low = new THREE.Vector3();
  const extra = (c: ExtraCtx) => {
    const S = c.S, m = was(S), stands = c.clip === 'stagger' && m.stands ? 1 : c.act === 'gl_plant' ? planted(c.u) : c.act === 'gl_vault' || c.act === 'intro' || c.act === 'phase' ? 0 : c.sig === 1 ? 1 : 0; m.stands = stands; roll(c, [0, 1, -0.7]); S.q[pole]!.copy(S.q[B.wpnR]!); S.p[pole]!.copy(S.p[B.wpnR]!);
    // Der Fuß der Stange steht höchstens auf, er sinkt nicht ein
    low.set(0, 0, 1).applyQuaternion(S.q[pole]!); if (low.y > 0.3) { const y = S.p[pole]!.y + FOOT * low.y; if (y < 0) S.p[pole]!.addScaledVector(low, -y / low.y); }
    if (stands > 0.5) tuck(S, pole, B.wpnR); else S.s[pole] = 1; const sabre = stands > 0.5 && drawn(c.act, c.u) > 0.5; if (sabre) { S.s[blade] = 1; tuck(S, sheath, B.hips); } else { tuck(S, blade, B.wpnR); S.s[sheath] = 1; }
    const w = pennantHeld(c.act, c.u); if (w < 0.05) tuck(S, wimpel, B.wpnL); else S.s[wimpel] = w; const t = c.act === 'phase' ? c.at : c.pt; shed(S, helm, B.head, c.phase, t, 1.15, [-0.7, 1.5, -0.8], 6);
  };
  // Ruhe: steht wie bei der Parade, stößt die Stange auf oder wirft den Zopf zurück
  const life = (c: ExtraCtx) => { if (c.clip) return; const p = c.P, t = c.t, w = Math.min(1, c.speed * 3), b = Math.sin(t * 1.5), up = change(c, 1.4, 0.5); p[C.chest]! -= 0.025 * b; p[C.R + 1]! += 0.012 * b; p[C.head]! -= 0.02 * b; p[C.spine]! += 0.06 * w + 0.05 * up; p[C.dR + 2]! += 0.16 * w; const g = gesture(c, 5.2, 1.8), k = g.k; if (!k) return; if (g.n % 2) { const a = Math.max(0, Math.sin(g.u * PI * 4)); p[C.R + 1]! += 0.16 * a * k; p[C.head]! -= 0.12 * k; p[C.chest]! -= 0.08 * k; } else { p[C.head + 1]! += 0.8 * Math.sin(g.u * PI * 2) * k; p[C.head + 2]! += 0.12 * k; p[C.L]! += 0.1 * k; p[C.L + 1]! += 0.12 * k; } };
  gripHand(s, 'R', { c: '#3a3444', noise: 0.05 }, 1.15); // Töne der Modelldatei
  return {
    key: 'cap_banner', geometry: s.finish(), rig, style: 'staff', height: 2.35, size: 1.08, bound: 3.6, tip: [0, 0, TIP], extra, life, sense: (a: Actor, w: GameSession) => (w.state.actors.some((b) => b.defId === 'war_banner' && b.ownerId === a.id && !b.dead) ? 1 : 0), clips: BANNER_CLIPS, moves: BANNER_MOVES, dissolve: '#ffd58a', wind: 1.5, opts: { grip2: -0.55, reach: 0, wide: 0.04, toeOut: 0.18 },
    stance: { hip: [0, -0.05, 0], hipR: [0, -0.2, 0], spine: [0.0, 0.04, 0], chest: [-0.05, 0.1, 0], head: [-0.02, 0.06, 0], R: [-0.68, -0.34, 0.24], dR: [-0.2, 0.97, -0.1], L: [0.3, -0.66, 0.34], dL: [0.05, 0.7, 0.7], fR: [-0.04, 0, -0.16], fL: [0.04, 0, 0.18] },
    gait: { swing: 0.35, swingR: 0.05, stride: 1.08, bob: 0.8, lean: 0.6 },
  };
}

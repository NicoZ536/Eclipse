/** Der Oberpriester: hohe Gestalt unter Doppelmitra und Muschelkranz, das Gesicht hinter nassem Schleier; in der Krümme seines Hirtenstabs schwingt eine Taufschale voll Meerlicht. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint } from '../core/sculpt';
import type { ExtraCtx, FigureModel } from '../model';
import { arm, bone, cloth, glow, leather, metal, stone, torso } from '../parts/body';
import { skirtChains } from '../parts/gear';
import { gripHand } from '../parts/grip';
import { weighted } from '../anim/weight';
import { gesture } from './bosses_gesture';
import { pose } from './bosses_b_parts';
import { C } from '../anim/pose';
import { about, hand, links, ribbon, robePanel, scallop, sleeve } from './enemies_b_bits';
import { DECAY, PI, blow, clamp01, death, lerp, shake, state, wide, type Mv, reel } from './midbosses_kit';

const raw = { raw: true, noise: 0.26 };
const LIME = cloth('#efe0c4', '#cbb694', raw), SEA = cloth('#5b8ba0', '#3e6478', raw), DEEP = cloth('#41657a', '#2f4a5e', raw), VERD = metal('#83c4a8', '#4f8f7c', { raw: true, metal: 0.4 }), GOLD = metal('#dcbc70', '#a5864a', { raw: true, metal: 0.5 }), SHELL = stone('#fbeed8', '#d9bfa6', { ...raw, stipple: false }), CORAL = stone('#e2a08a', '#f4d0ba', raw), FLESH = leather('#a4bcb4', '#77968e', raw), WOOD = bone('#d8caa6', '#a4936c', raw), KELP = cloth('#6f8464', '#54684e', raw), LIGHT = glow('#48c0ee', 0.95, '#b8ecff'), DARK: Paint = { c: '#0c161d', noise: 0, ao: false };

const up: V3 = [0.02, 0.98, 0.16];
const MOVES: Mv = {
  intro: state(2.6, [ // betet, hebt den Kopf, breitet die Arme wie zum Segen
    { u: 0, hip: [0, -0.12, 0], hipR: [0.1, 0, 0], spine: [0.28, 0, 0], chest: [0.26, 0, 0], head: [0.42, 0, 0], R: [-0.1, -0.24, 0.6], dR: up, L: [0.1, -0.2, 0.62], dL: [-0.3, 0.8, 0.4], two: 0 }, { u: 0.34, hip: [0, -0.12, 0], spine: [0.28, 0, 0], chest: [0.26, 0, 0], head: [0.36, 0, 0], R: [-0.1, -0.24, 0.6], dR: up, L: [0.1, -0.2, 0.62], dL: [-0.3, 0.8, 0.4] }, { u: 0.5, head: [-0.2, 0, 0] },
    { u: 0.7, hip: [0, 0, 0], hipR: [0, 0, 0], spine: [-0.06, 0, 0], chest: [-0.2, 0, 0], head: [-0.16, 0, 0], R: [-0.74, 0.3, 0.44], dR: [-0.14, 0.96, 0.1], L: [0.8, 0.34, 0.4], dL: [0.6, 0.6, 0.5] }, { u: 0.86, R: [-0.74, 0.26, 0.44], dR: [-0.14, 0.96, 0.1], L: [0.8, 0.3, 0.4], chest: [-0.18, 0, 0] }, { u: 1, hip: [0, -0.04, 0] }]),
  turn: state(2.2, [ // stößt den Stab ins Wasser, die Schale läuft über, die Wache steht auf
    { u: 0.26, hip: [0, 0.02, -0.04], spine: [-0.12, 0, 0], chest: [-0.22, 0, 0], head: [-0.3, 0, 0], R: [-0.2, 0.62, 0.5], dR: up, L: [0, 0.4, 0.56], dL: [-0.6, 0.6, 0.3] }, { u: 0.36, hip: [0, -0.3, 0.04], hipR: [0.2, 0, 0], spine: [0.24, 0, 0], chest: [0.2, 0, 0], head: [0.1, 0, 0], R: [-0.16, -0.3, 0.68], dR: up, L: [0.04, -0.36, 0.62], fR: [-0.1, 0, -0.24, 0.3], fL: [0.1, 0, 0.18] }, { u: 0.56, hip: [0, -0.28, 0.04], hipR: [0.2, 0, 0], spine: [0.24, 0, 0], chest: [0.2, 0, 0], head: [-0.16, 0, 0], R: [-0.16, -0.3, 0.68], dR: up, L: [0.04, -0.36, 0.62] }, { u: 0.8, hip: [0, -0.02, 0], hipR: [0, 0, 0], spine: [-0.08, 0, 0], chest: [-0.2, 0, 0], head: [-0.2, 0, 0], R: [-0.4, 0.2, 0.6], dR: up, L: [0.6, 0.7, 0.3], dL: [0.3, 0.9, 0.2] }, { u: 1, hip: [0, -0.04, 0] }], { add: shake(0.03, 0.78, 1.3) }),
  stagger: state(2, [{ u: 0.12, hip: [0.02, -0.06, -0.2], hipR: [-0.16, 0.2, 0], spine: [-0.24, 0.1, 0], chest: [-0.3, 0.14, 0], head: [-0.36, 0.1, 0.16], R: [-0.7, 0.1, 0.3], dR: [-0.4, 0.9, 0.1], L: [0.7, 0.3, 0.3], dL: [0.5, 0.7, 0.3], two: 0 }, { u: 0.42, hip: [0, -0.34, 0.02], hipR: [0.2, 0, 0], spine: [0.36, 0, 0.04], chest: [0.34, 0, 0.06], head: [0.4, 0, 0.1], R: [-0.24, -0.1, 0.66], dR: [0.02, 0.97, 0.2], L: [-0.06, 0.02, 0.66], dL: [-0.7, 0.6, 0.2], fR: [-0.08, 0.02, -0.4, 1], fL: [0.1, 0, 0.24] }, { u: 0.86, hip: [0, -0.34, 0.02], hipR: [0.2, 0, 0], spine: [0.34, 0, 0.04], chest: [0.3, 0, 0.06], head: [0.16, 0, 0.1], R: [-0.24, -0.1, 0.66], dR: [0.02, 0.97, 0.2], L: [-0.06, 0.02, 0.66], dL: [-0.7, 0.6, 0.2], fR: [-0.08, 0.02, -0.4, 1], fL: [0.1, 0, 0.24] }, { u: 1 }], { hold: true, blend: 0.06, add: reel() }),
  // drei Lanzen aus der offenen Hand
  hp_lances: blow(wide(0.08), [{ u: 0.3, L: [-0.1, -0.3, 0.5], dL: [-0.6, 0.5, 0.5], chest: [0.1, -0.2, 0], spine: [0.1, -0.1, 0] }, { u: 0.62, R: [-0.6, 0.2, 0.4], dR: [-0.2, 0.96, 0.1], L: [0.66, 0.56, -0.3], dL: [0.6, 0.76, -0.3], hipR: [-0.04, 0.46, 0], spine: [-0.1, 0.3, 0], chest: [-0.18, 0.5, 0.05], head: [-0.05, -0.5, 0] }, { u: 0.92, L: [0.7, 0.62, -0.44], hip: [0, -0.02, -0.14], chest: [-0.2, 0.6, 0.06] }, // holt die Lanze aus der Höhe und schleudert sie mit der flachen Hand
    { u: 1.05, L: [-0.16, 0.06, 0.98], dL: [-0.1, 0.1, 1], R: [-0.66, -0.1, 0.1], dR: [-0.3, 0.94, -0.1], hip: [0.02, -0.18, 0.18], hipR: [0.14, -0.26, 0], spine: [0.22, -0.18, 0], chest: [0.18, -0.34, 0], head: [-0.24, 0.34, 0], fL: [0.08, 0, 0.36] }, { u: 1.6, L: [-0.5, -0.24, 0.72], dL: [-0.6, -0.2, 0.7], hip: [0.02, -0.18, 0.18], chest: [0.18, -0.46, 0] }, { u: 2.4, R: [-0.44, -0.26, 0.5], dR: up, L: [0.1, -0.4, 0.6], hip: [0, -0.08, 0.06] }]),
  hp_staff: blow(wide(0.1), [{ u: 0.6, R: [-0.66, 0.1, -0.1], dR: [-0.7, 0.6, -0.4], two: 0, L: [0.4, -0.3, 0.4], hipR: [0.02, -0.44, 0], spine: [0, -0.3, 0], chest: [-0.04, -0.46, 0] }, { u: 0.92, R: [-0.68, 0.14, -0.2], dR: [-0.68, 0.56, -0.5], chest: [-0.04, -0.54, 0] }, { u: 1.06, R: [0.02, -0.2, 0.88], dR: [-0.1, 0.16, 1], hipR: [0.08, 0.06, 0], spine: [0.12, 0.08, 0], chest: [0.1, 0.08, 0] }, { u: 1.5, R: [0.5, -0.16, 0.54], dR: [0.86, 0.3, 0.4], hipR: [0.06, 0.4, 0], spine: [0.1, 0.28, 0], chest: [0.06, 0.46, 0] }, { u: 2.4, R: [-0.1, -0.24, 0.6], dR: up }]),
  // gießt die Schale aus
  hp_basins: blow(wide(0.08), [{ u: 0.55, R: [-0.3, 0.7, 0.4], dR: [0, 0.96, 0.24], L: [0.3, 0.5, 0.5], dL: [0, 0.9, 0.3], spine: [-0.1, 0, 0], chest: [-0.2, 0, 0], head: [-0.3, 0, 0] }, { u: 0.92, R: [-0.3, 0.76, 0.3], dR: [0, 0.98, 0.1], chest: [-0.24, 0, 0] }, { u: 1.06, R: [-0.14, 0.0, 0.92], dR: [0.02, 0.2, 0.98], L: [0.3, -0.16, 0.84], dL: [0, -0.5, 0.86], hip: [0, -0.16, 0.08], hipR: [0.14, 0, 0], spine: [0.2, 0, 0], chest: [0.18, 0, 0], head: [-0.1, 0, 0] }, { u: 1.8, R: [-0.14, -0.06, 0.92], dR: [0.02, 0.1, 0.99], L: [0.36, -0.3, 0.8], hip: [0, -0.16, 0.08], chest: [0.18, 0, 0] }, { u: 2.5, R: [-0.4, -0.24, 0.5], dR: up }]),
  // beide Hände am Stab, der Stoß geht in alle Becken zugleich
  hp_surge: blow(wide(0.12), [{ u: 0.5, two: 1, R: [-0.14, 0.44, 0.56], dR: up, spine: [-0.12, 0, 0], chest: [-0.2, 0, 0], head: [-0.2, 0, 0] }, { u: 0.92, two: 1, R: [-0.14, 0.56, 0.5], dR: up, hip: [0, 0.03, -0.04], chest: [-0.26, 0, 0] }, { u: 1.05, two: 1, R: [-0.12, -0.3, 0.68], dR: up, hip: [0, -0.32, 0.06], hipR: [0.22, 0, 0], spine: [0.28, 0, 0], chest: [0.22, 0, 0], head: [-0.36, 0, 0] }, { u: 2.1, two: 1, R: [-0.12, -0.28, 0.68], dR: up, hip: [0, -0.28, 0.06], hipR: [0.2, 0, 0], spine: [0.26, 0, 0], chest: [0.2, 0, 0], head: [-0.32, 0, 0] }, { u: 2.8, two: 0 }]),
  // hebt das Wasser mit beiden Armen und stößt es von sich
  hp_tide: blow(wide(0.1), [{ u: 0.5, R: [-0.34, -0.5, 0.5], dR: [0, 0.98, 0.1], L: [0.4, -0.7, 0.4], dL: [0, -0.4, 0.9], hip: [0, -0.24, 0], spine: [0.2, 0, 0], chest: [0.16, 0, 0], head: [0.1, 0, 0] }, { u: 0.92, R: [-0.5, 0.64, 0.3], dR: [-0.1, 0.98, 0], L: [0.5, 0.74, 0.3], dL: [0.2, 0.95, 0.1], hip: [0, 0.03, 0], spine: [-0.14, 0, 0], chest: [-0.28, 0, 0], head: [-0.36, 0, 0] }, { u: 1.08, R: [-0.86, 0.1, 0.36], dR: [-0.3, 0.92, 0.1], L: [0.92, 0.06, 0.36], dL: [0.9, 0, 0.3], hip: [0, -0.16, 0.04], spine: [0.06, 0, 0], chest: [0.04, 0, 0], head: [-0.16, 0, 0] }, { u: 2, R: [-0.84, -0.06, 0.36], dR: [-0.3, 0.92, 0.1], L: [0.9, -0.1, 0.36], dL: [0.9, -0.2, 0.3] }, { u: 2.7, R: [-0.44, -0.24, 0.5], dR: up }]),
  hp_guard: blow(wide(0.06), [{ u: 0.5, hip: [0, -0.34, 0.02], hipR: [0.2, 0, 0], R: [-0.2, 0.1, 0.66], dR: up, L: [0.24, -0.84, 0.5], dL: [0, -0.3, 0.95], spine: [0.26, 0, 0], chest: [0.22, 0, 0], head: [0.24, 0, 0] }, { u: 0.92, hip: [0, -0.4, 0.02], L: [0.24, -0.88, 0.48], dL: [0, 0, 1], chest: [0.28, 0, 0] }, // schöpft tief aus dem Boden und hebt das Wasser zur Kuppel
    { u: 1.3, hip: [0, 0.02, 0], hipR: [-0.04, 0, 0], L: [0.5, 0.8, 0.4], dL: [0.1, 0.96, 0.2], spine: [-0.12, 0, 0], chest: [-0.26, 0, 0], head: [-0.34, 0, 0], R: [-0.34, 0.24, 0.56], dR: up }, { u: 2, hip: [0, 0, 0], L: [0.66, 0.6, 0.4], dL: [0.3, 0.9, 0.2], chest: [-0.2, 0, 0], head: [-0.24, 0, 0] }]),
};
const CLIPS = { death: death(2.8, [ // das Licht der Schale erlischt, er legt sie ab und verneigt sich zum letzten Mal
  { u: 0.06, hip: [0.02, -0.06, -0.14], spine: [-0.22, 0, 0], chest: [-0.3, 0, 0], head: [-0.36, 0, 0.1], R: [-0.66, 0.2, 0.3], dR: [-0.3, 0.95, 0.1], L: [0.7, 0.3, 0.3], two: 0 }, { u: 0.3, hip: [0, -0.4, 0.02], hipR: [0.16, 0, 0], spine: [0.2, 0, 0], chest: [0.16, 0, 0], head: [-0.1, 0, 0], R: [-0.2, 0.14, 0.66], dR: [0.02, 0.98, 0.2], L: [0, 0.2, 0.66], dL: [-0.5, 0.7, 0.4], fR: [-0.08, 0.02, -0.42, 1.1], fL: [0.1, 0, 0.1, 0.4] },
  { u: 0.55, hip: [0, -0.6, 0], hipR: [0.2, 0, 0], spine: [0.24, 0, 0], chest: [0.2, 0, 0], head: [-0.2, 0, 0], R: [-0.2, 0.2, 0.66], dR: [0.02, 0.98, 0.2], L: [0.02, 0.1, 0.7], fR: [-0.08, 0.02, -0.48, 1.35], fL: [0.08, 0.02, -0.4, 1.3] }, { u: 0.8, hip: [0, -0.64, -0.02], hipR: [0.3, 0, 0], spine: [0.56, 0, 0], chest: [0.5, 0, 0], head: [0.5, 0, 0], R: [-0.34, -0.3, 0.82], dR: [-0.2, 0.4, 0.9], L: [0.16, -0.5, 0.8], dL: [0, -0.4, 0.9] },
  { u: 1, hip: [0, -0.66, -0.02], hipR: [0.34, 0, 0], spine: [0.64, 0, 0], chest: [0.58, 0, 0], head: [0.62, 0, 0], R: [-0.38, -0.4, 0.8], dR: [-0.3, 0.1, 0.95], L: [0.16, -0.56, 0.78], dL: [0, -0.5, 0.86], two: 0, fR: [-0.08, 0.02, -0.48, 1.35], fL: [0.08, 0.02, -0.42, 1.35] }], [0.84, 2.24]) };

export function highPriest(detail: number): FigureModel {
  const rig = bipedRig(body({ shW: 0.215, hipW: 0.1, head: 0.25, neckH: 0.25, legU: 0.5, legL: 0.48, spine: 0.15, chest: 0.19 })), hip = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head');
  const R = { y0: hip + 0.08, y1: 0.02, r0: [0.15, 0.125] as [number, number], r1: [0.42, 0.44] as [number, number], n: 9, segs: 3 }, rn = skirtChains(rig, { ...R, stiff: 0.06 });
  const g = rig.at('wpnR'), top: V3 = [g[0] - 0.24, g[1], g[2] + 1.18], bowl = rig.bone('x_schale', 'wpnR', top), water = rig.bone('x_wasser', 'x_schale', [top[0], top[1], top[2] + 0.2]), s = new Sculpt(rig, detail);
  torso(s, SEA, { waist: 0.94 });
  s.both((sd) => { arm(s, DEEP, { r: 1.04, to: 0.7 }); sleeve(s, LIME, { r0: 0.08, r1: 0.19, drop: 0.38, len: 0.27, nu: 14, nv: 5, hem: VERD, wear: 0.15 }); hand(s, FLESH, { k: 1.2, fat: 1, open: sd > 0 }); });
  // ---- Gewand: helles Messgewand über dunklem Grund, unten vom Wasser gedunkelt, Stola mit Wellen
  robePanel(s, rn, R, DEEP, { a0: 0, a1: 2 * PI, nu: 24, nv: 5, foldN: 10, folds: 1.6, wear: 0.1, hem: KELP });
  robePanel(s, rn, R, LIME, { a0: 0.36, a1: 2 * PI - 0.36, v1: 0.78, off: 0.08, nu: 22, nv: 5, foldN: 8, folds: 1.4, hem: VERD, wear: 0.2 });
  for (const m of [1, -1]) robePanel(s, rn, R, SEA, { a0: m * 0.1, a1: m * 0.46, v1: 0.94, off: 0.14, nu: 3, nv: 6, folds: 0.4, point: 0.1, edge: GOLD });
  s.loft([{ p: [0, hip + 0.04, 0], r: [0.15, 0.125] }, { p: [0, hip + 0.08, 0], r: [0.17, 0.145] }, { p: [0, hip + 0.12, 0], r: [0.15, 0.125] }], GOLD, { skin: ['hips', 'spine'], seg: 14, flat: true });
  // Schulterkragen: drei Lagen Muschelschalen, vorn offen
  for (let row = 1; row >= 0; row--) for (let i = 0; i < 9; i++) { const a = lerp(0.5, 2 * PI - 0.5, i / 8), r = 0.13 + row * 0.09; s.at([Math.sin(a) * r * 1.35, sh + 0.1 - row * 0.07, -0.02 + Math.cos(a) * r], [0, a, 0], 1, () => s.at([0, 0, 0], [-1.3 + row * 0.25, 0, PI], 1, () => scallop(s, i % 3 ? SHELL : CORAL, VERD, ['chest', a < PI ? 'shL' : 'shR'], { r: 0.2, span: 0.62, ribs: 3, nu: 6, nv: 2 }))); }
  // ---- Muschelkranz hinter dem Haupt: rechts ein Stück ausgebrochen
  for (let i = 0; i < 9; i++) { if (i === 6) continue; const a = lerp(-1.75, 1.75, i / 8), L = 0.4 + 0.12 * Math.cos(a) - (i === 7 ? 0.1 : 0); s.at([Math.sin(a) * 0.17, hd[1] + 0.13 + Math.cos(a) * 0.17, hd[2] - 0.16], [0, 0, -a], 1, () => scallop(s, i % 2 ? SHELL : LIME, GOLD, 'head', { r: L, span: 0.24, ribs: 2, depth: 0.12, nu: 4, nv: 3, inner: true })); }
  // ---- Kopf: Doppelmitra, Schleier statt Gesicht, dahinter zwei Lichter
  about(s, [0, hd[1] - 0.04, 0], 1.3, () => {
    const H = rig.body.head, Q = (x: number, y: number, z: number): V3 => [x * H, hd[1] + y * H, hd[2] + z * H], k = { skin: 'head' };
    s.loft([{ p: Q(0, -0.1, 0), r: [0.26 * H, 0.26 * H] }, { p: Q(0, 0.2, 0), r: [0.36 * H, 0.38 * H] }, { p: Q(0, 0.55, -0.02), r: [0.4 * H, 0.42 * H] }, { p: Q(0, 0.8, -0.04), r: [0.34 * H, 0.38 * H] }], DARK, { ...k, seg: 10, flat: true, caps: true, noOcc: true });
    for (const m of [1, -1]) s.plate((u, v) => { const a = lerp(-1.35, 1.35, u), e = 1 - (Math.abs(u * 2 - 1)) ** 1.7, y = lerp(0.62, 0.78 + 0.86 * e, v), r = 0.46 - 0.05 * v; return Q(Math.sin(a) * r * (1 - 0.25 * v * v), y, m * (Math.cos(a) * r * 1.02 * (1 - 0.45 * v) + 0.02)); }, LIME, { ...k, trimPaint: GOLD, nu: 8, nv: 5, trim: 0.09, from: Q(0, 0.7, 0), thick: 0.022, inner: true });
    s.plate((u, v) => { const x = (u - 0.5) * 0.16, y = lerp(0.74, 1.44, v); return Q(x * (1 - 0.4 * v), y, 0.5 - 0.23 * v + 0.01); }, VERD, { ...k, nu: 2, nv: 4, from: Q(0, 0.7, 0), thick: 0.02 }); s.gem(Q(0, 0.98, 0.47), 0.026, 0.06, LIGHT, { ...k, noOcc: true });
    // Schleier: gefaltetes Tuch, das unter der Mitra hervorfällt; links klafft es
    s.cloth((u, v) => { const a = lerp(-1.25, 1.25, u), f = 0.03 * Math.sin(u * 22) * (0.4 + v); return Q(Math.sin(a) * (0.44 + f + 0.06 * v), 0.64 - 1.05 * v - 0.12 * v * Math.cos(a), Math.cos(a) * (0.46 + f) + 0.03 * v); }, SEA, { ...k, skin: ['head', 'neck'], nu: 14, nv: 5, from: Q(0, 0.2, 0), thick: 0.012, wear: 0.35, edge: VERD });
    s.both(() => { s.ball(Q(0.16, 0.42, 0.485), [0.034, 0.02, 0.014], LIGHT, { ...k, seg: 7, rows: 4, noOcc: true }); });
    for (const m of [1, -1]) ribbon(s, [Q(m * 0.3, 0.6, -0.36), Q(m * 0.36, 0.0, -0.5), Q(m * 0.42, -0.9, -0.6), Q(m * 0.4, -1.5, -0.66)], 0.05, LIME, { skin: ['head', 'chest'], nv: 5, wear: 0.2, wave: 0.1 });
  });
  // ---- Hirtenstab: Krümme aus Walrippe, darin die Taufschale
  s.weapon('R', (k) => { s.tube([[0, -0.95, 0], [0, 0.86, 0]], 0.026, WOOD, { skin: k, seg: 6, steps: 2 }); s.tube([[0, 0.84, 0], [0.02, 1.12, 0], [-0.04, 1.36, 0], [-0.2, 1.42, 0], [-0.3, 1.3, 0], [-0.25, 1.2, 0]], (t) => 0.034 - 0.014 * t, WOOD, { skin: k, seg: 7, steps: 12 }); for (const y of [0.2, 0.6, 0.84]) s.tube([[0, y - 0.03, 0], [0, y + 0.03, 0]], 0.036, VERD, { skin: k, seg: 7, steps: 1 }); });
  s.keep(() => s.at(top, [0, 0, 0], 1, () => { // im Ruhesystem zeigt +Z den Stab hinauf: die Schale öffnet sich dorthin
    const o = { skin: 'x_schale' }; links(s, [[0, 0, 0.02], [0, 0, -0.08]], 2, 0.034, GOLD, 'x_schale', { thick: 0.011 });
    s.at([0, 0, -0.08], [-PI / 2, 0, 0], 1, () => { s.loft([{ p: [0, 0, 0], r: 0.03 }, { p: [0, -0.02, 0], r: 0.075 }, { p: [0, -0.12, 0], r: 0.1 }, { p: [0, -0.22, 0], r: 0.135 }, { p: [0, -0.27, 0], r: 0.18 }, { p: [0, -0.29, 0], r: 0.165 }], VERD, { ...o, seg: 12, caps: 'start', crease: 34, flat: true }); s.tube(Array.from({ length: 13 }, (_, i): V3 => [Math.sin((i / 12) * 2 * PI) * 0.176, -0.275, Math.cos((i / 12) * 2 * PI) * 0.176]), 0.014, GOLD, { ...o, seg: 5, steps: 12, caps: false }); s.ball([0, -0.3, 0], [0.14, 0.06, 0.14], LIGHT, { skin: 'x_wasser', seg: 9, rows: 5, noOcc: true }); s.horn([[0, -0.32, 0], [0.02, -0.42, 0], [0, -0.5, 0.01]], 0.05, LIGHT, { skin: 'x_wasser', seg: 6, noOcc: true }); });
  }));

  let swing = 0, speed = 0; const extra = (c: ExtraCtx) => { // die Schale pendelt mit eigener Trägheit und bleibt dabei aufrecht
    const S = c.S, i = bowl; speed += (-swing * 34 - speed * 2.6 + (c.clip && c.u > 0.98 && c.u < 1.12 ? 26 : 0) + c.speed * 5 * Math.sin(c.t * 7)) * c.dt; swing = Math.max(-0.9, Math.min(0.9, swing + speed * c.dt)); S.q[i]!.set(0, 0, 0, 1); pose(S, i, 0, 0, 0, -PI / 2 + swing + 0.05 * Math.sin(c.t * 1.7), 0, swing * 0.4); S.follow(water);
    const hot = c.clip === 'death' ? Math.max(0.02, 1 - c.u * 1.9) : 1 + 0.08 * Math.sin(c.t * 3) + (c.phase > 1 ? 0.12 : 0) + (c.act.startsWith('hp_') ? 0.2 * clamp01(c.u) * clamp01(3 - c.u) : 0); S.s[water] = hot;
  };
  const life = (c: ExtraCtx) => { if (c.clip) return; const P = c.P, g = gesture(c, 5.5, 2); P[C.chest]! += 0.02 * Math.sin(c.t * 1.4); P[C.L + 1]! += 0.03 * Math.sin(c.t * 1.4 + 1); if (g.n % 2) { P[C.L]! -= 0.3 * g.k; P[C.L + 1]! += 0.5 * g.k; P[C.head]! += 0.2 * g.k; } else P[C.head + 2]! += 0.2 * Math.sin(g.u * PI * 2) * g.k; };
  gripHand(s, 'R', { c: '#365a68', noise: 0.05 }, 1.33); // Töne der Modelldatei
  return {
    key: 'high_priest', geometry: s.finish(), rig, style: 'staff', height: 2.35, size: 1.0, bound: 2.4, dissolve: '#4fb0cc', tip: [-0.24, 0, 0.98], extra, life, wind: 0.8, decay: DECAY, clips: CLIPS, opts: { handL: 'up', wide: 0.02, grip2: -0.3 }, gait: { swing: 0.2, swingR: 0.1, sway: 0.6, bob: 0.4, stride: 0.74, lift: 0.55 },
    stance: { hip: [0, -0.04, 0], hipR: [0.02, -0.1, 0], spine: [0.04, 0.03, 0], chest: [0.02, 0.05, 0], head: [-0.06, 0, 0], R: [-0.44, -0.26, 0.5], dR: up, L: [0.22, -0.34, 0.56], dL: [-0.2, 0.3, 0.9] },
    moves: weighted(MOVES, { hp_lances: { heft: 0.4 }, hp_staff: { heft: 0.7 }, hp_basins: { heft: 0.4 }, hp_surge: { heft: 0.8 }, hp_tide: { heft: 0.5, hit: 1.08 }, hp_guard: { even: true } }),
  };
}

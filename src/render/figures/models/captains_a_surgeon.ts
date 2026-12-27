/** Doktor Veit, der Feldscher: lang, dürr und gebeugt, heller Kittel unter einer dunklen Lederschürze, runde Brille, darüber der Stirnspiegel. Auf dem Rücken trägt er ein Holzgestell voller großer Glasflaschen mit leuchtender Medizin. Rechts hält er die Knochensäge, links ein langes Skalpell; an der Hüfte hängt seine Arzttasche, verschlossen mit dem Glied der Kette. In der zweiten Phase hat er selbst davon genommen: Spritzen stecken in Nacken und Schultern, die Brillengläser leuchten, die Hälfte der Flaschen ist leer. */
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { boot, cloth, fist, glow, leather, lock } from '../parts/body';
import { visage, type FaceOpt } from '../parts/face';
import { chainSkin, skirtChains } from '../parts/gear';
import { gripHand } from '../parts/grip';
import { gesture } from './bosses_gesture';
import { PI, lerp, tuck, type Fn } from './bosses_b_parts';
import { box, sleeve, trouser } from './npcs_parts';
import { change, drawTrunk, hanging, ring, size, trunkOf, type Row } from './wardens_b_kit';
import { BLACKL, HIDE, HIDED, HIDEL, IRON, LINEN, OLDGOLD, STEEL, WOOD, raw, shoulder, sunLink } from './captains_a_kit';
import { SURGEON_CLIPS, SURGEON_MOVES, lancet, needles, vial } from './captains_a_surgeon_clips';

const KITTEL = cloth('#d3cbb2', '#b8af97', { raw: true, noise: 0.22 }), KITTELD = cloth('#a39b88', undefined, raw), APRON = leather('#5d4336', '#46332b', raw), APRONL = leather('#84624a', undefined, raw), RUBBER = cloth('#454250', '#34323e', raw), TROUSER = cloth('#4a4a52', '#3a3a42', raw), HAIR = cloth('#b9b5ab', '#94908a', { raw: true, noise: 0.14 });
/** Medizin: das einzige Leuchten außer dem Glied */ export const TONIC = glow('#7ed069', 0.72, '#c5f0a0'), GLASS = cloth('#9fb7aa', '#7d978c', { raw: true, noise: 0.08 });
const MIRROR: Paint = { c: '#dfe6ea', c2: '#aab6c0', raw: true, metal: 0.6, noise: 0.05, ao: false }, LENS: Paint = { c: '#26302a', raw: true, noise: 0, ao: false }, STAIN: Paint = { c: '#6f8f55', raw: true, noise: 0.3, ao: false };
const FACE: FaceOpt = { tone: '#d9b89c', deep: '#7c5a55', warm: '#c98f7c', iris: '#39523f', nose: [1.75, 0.8, 0.8], brow: HAIR, browW: 1.2, browTilt: -0.3, lids: 0.3, age: 1, jaw: 0.8, cheek: 1.5, gaunt: 1.4, long: 1.16, smile: 0.5, lit: 1.42 };
/** Sägeblatt: Anfang und Ende */ const S0 = 0.14, S1 = 1.12;

/** Bauchige Flasche entlang +Y, Boden bei 0: grünes Inneres, Glas, Kork, Etikett. `full` = Knochen des Inhalts */
export function flask(s: Sculpt, r: number, l: number, k: Skin, full: Skin, o: { label?: boolean; seg?: number } = {}) {
  const at = (rows: readonly (readonly [number, number])[], p: Paint, skin: Skin, caps: boolean | 'start' | 'end', seg = o.seg ?? 9) => s.loft(rows.map(([y, q]) => ({ p: [0, y * l, 0] as V3, r: r * q })), p, { skin, seg, flat: true, caps, crease: 40, noOcc: true, hatch: 1.3 });
  at([[0, 0.7], [0.03, 0.98], [0.1, 1.04], [0.48, 1.02], [0.6, 0.72]], TONIC, full, true); at([[0, 0.66], [0.04, 0.9], [0.44, 0.94], [0.6, 0.7], [0.7, 0.4], [0.88, 0.36], [0.9, 0.5], [0.95, 0.5], [0.96, 0.34]], GLASS, k, 'start'); at([[0.92, 0.36], [1.02, 0.42], [1.04, 0.38]], HIDEL, k, true, 6);
  if (o.label) s.cloth((u, v) => { const a = lerp(-0.75, 0.75, u); return [Math.sin(a) * r * 1.09, l * lerp(0.4, 0.16, v), Math.cos(a) * r * 1.09]; }, LINEN, { skin: k, nu: 3, nv: 1, from: [0, l * 0.3, 0], thick: 0.006, noOcc: true });
}
/** Spritze entlang +Y: Nadel, Glaskolben, Stempel */
function syringe(s: Sculpt, l: number, k: Skin) {
  const o = { skin: k, noOcc: true } as const, rod = (rows: readonly (readonly [number, number])[], p: Paint, seg = 6, crease = 20) => s.loft(rows.map(([y, r]) => ({ p: [0, y * l, 0] as V3, r: r * l })), p, { ...o, seg, caps: true, crease });
  rod([[0.36, 0.05], [0.6, 0.015]], STEEL, 4); rod([[-0.12, 0.08], [-0.1, 0.1], [0.28, 0.1], [0.32, 0.05], [0.38, 0.035]], TONIC, 6, 30); for (const y of [-0.15, 0.27]) rod([[y, 0.125], [y + 0.04, 0.125]], OLDGOLD); s.tube([[0, -0.14 * l, 0], [0, -0.36 * l, 0]], 0.032 * l, STEEL, { ...o, seg: 4, steps: 1 }); rod([[-0.38, 0.1], [-0.35, 0.1]], OLDGOLD);
}

export function surgeon(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.54, legL: 0.53, ankle: 0.1, foot: 0.21, hipW: 0.105, spine: 0.2, chest: 0.27, shW: 0.225, shH: 0.23, neckH: 0.3, neck: 0.12, armU: 0.45, armL: 0.45, head: 0.29 })); rig.pos[3 * 3 + 2] = 0.07; rig.pos[4 * 3 + 2] = 0.18;
  const H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), h = rig.body.head, Y = (t: number) => H + (sh - H) * t, mid: V3 = [0, Y(0.5), 0], sk: Skin = ['chest', 'spine', 'hips'];
  const coat = { y0: Y(0.14), y1: 0.34, r0: [0.175, 0.16] as [number, number], r1: [0.36, 0.4] as [number, number], az: [0.55, 2 * PI - 0.55] as [number, number], n: 7, segs: 3, name: 'kittel' }, cn = skirtChains(rig, { ...coat, stiff: 0.05, gravity: 7, drag: 3, pad: 0.05 });
  const AP: V3[] = [[0, Y(0.14), 0.185], [0, H - 0.18, 0.25], [0, H - 0.42, 0.29], [0, 0.42, 0.32]]; rig.chain('schurz', 'hips', AP, { stiff: 0.07, gravity: 9, drag: 4, pad: 0.07, radial: [0, 0, 1] });
  const RK: V3 = [0, Y(0.62), -0.24], rack = rig.bone('x_gestell', 'chest', RK), BG: V3 = [0.3, H, 0.02], bag = rig.bone('x_tasche', 'hips', BG), WL = rig.at('wpnL'), knife = rig.bone('x_skalpell', 'wpnL', WL), pot = rig.bone('x_flasche', 'wpnL', WL), pins = rig.bone('x_spritzen', 'wpnL', WL), lens = rig.bone('x_glas', 'head', [0, hd[1] + h * 0.49, hd[2]]);
  // Flaschen im Gestell: [x, Höhe, Halbmesser, Länge]; Inhalt an eigenen Knochen, damit er schwinden kann
  const FL = [[-0.25, 0.02, 0.105, 0.42], [0.0, 0.02, 0.12, 0.48], [0.26, 0.02, 0.1, 0.4], [-0.13, 0.42, 0.1, 0.4], [0.15, 0.42, 0.11, 0.44]] as const, fill = FL.map(([x, y], i) => rig.bone('x_inhalt' + i, 'x_gestell', [RK[0] + x, RK[1] + y - 0.2, RK[2] - 0.17]));
  const STICK: { p: V3; r: V3; bone: string }[] = [{ p: [0.1, sh + 0.16, -0.02], r: [-0.5, 0, 2.3], bone: 'chest' }, { p: [-0.12, sh + 0.15, 0.02], r: [0.2, 0, -2.2], bone: 'chest' }, { p: [0.02, sh + 0.18, -0.12], r: [-1.0, 0, 2.9], bone: 'chest' }, { p: [0.33, sh - 0.12, 0.05], r: [0.4, 0, 1.6], bone: 'armL' }], stick = STICK.map((q, i) => rig.bone('x_nadel' + i, q.bone, q.p));
  const s = new Sculpt(rig, detail);

  // ---- Leib: schmal und krumm, Kittel mit hohem Kragen, darüber die Schürze
  const T: Row[] = [[-0.2, 0.14, 0.12, 0.14], [0, 0.165, 0.135, 0.15], [0.22, 0.145, 0.125, 0.13], [0.45, 0.165, 0.14, 0.145], [0.7, 0.205, 0.165, 0.18], [0.88, 0.22, 0.14, 0.185], [1.0, 0.17, 0.105, 0.15], [1.1, 0.1, 0.09, 0.11]], trunk = trunkOf(Y, T); drawTrunk(s, Y, T, KITTEL, 0.22);
  s.plate((u, v) => { const a = lerp(0.35, 2 * PI - 0.35, u), r = lerp(0.105, 0.135, v); return [Math.sin(a) * r, sh + 0.2 - 0.2 * v - 0.03 * Math.cos(a), 0.035 + Math.cos(a) * r]; }, KITTEL, { skin: ['chest', 'neck'], trimPaint: KITTELD, nu: 10, nv: 2, trim: 0.12, from: [0, sh, 0.03], thick: 0.02, inner: true });
  const ck = chainSkin(rig, cn), tail: Fn = (u, v) => { const a = lerp(coat.az[0], coat.az[1], u), f = 1 + 0.07 * v * (Math.sin(a * 8) * 0.6 + Math.sin(a * 5 + 1) * 0.4); return [Math.sin(a) * lerp(coat.r0[0], coat.r1[0], v ** 0.85) * f, lerp(coat.y0, coat.y1, v), Math.cos(a) * lerp(coat.r0[1], coat.r1[1], v ** 0.85) * f]; };
  s.cloth(tail, KITTEL, { skin: ck, nu: 24, nv: 7, from: [0, 0.8, 0], thick: 0.02, crease: 60, edge: KITTELD, edgeW: 0.025, hem: KITTELD, hemW: 0.08, wear: 0.08, hatch: 0.05, shade: (u, v) => 1 + 0.22 * v * Math.sin(lerp(coat.az[0], coat.az[1], u) * 8) });
  for (const [u, v, r] of [[0.2, 0.86, 0.06], [0.27, 0.72, 0.035], [0.74, 0.9, 0.05], [0.8, 0.78, 0.028], [0.5, 0.93, 0.045]] as const) s.patch(tail, [u, v], Array.from({ length: 9 }, (_, i): [number, number] => { const a = (i / 9) * 2 * PI, q = r * (0.8 + 0.35 * Math.sin(i * 2.3)); return [u + Math.sin(a) * q * 0.5, Math.min(0.99, v - Math.cos(a) * q)]; }), STAIN, { skin: ck, from: [0, 0.8, 0], lift: 0.008 });
  const bib: Fn = (u, v) => trunk(lerp(-1.0, 1.0, u) * lerp(0.62, 1.05, v), lerp(0.9, 0.12, v), 0.026); s.cloth(bib, APRON, { skin: sk, nu: 8, nv: 6, from: mid, thick: 0.018, edge: APRONL, edgeW: 0.06, crease: 55, hatch: 0.1 });
  { const ak = chainSkin(rig, ['schurz']) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[], f: Fn = (u, v) => { const x = (u - 0.5) * 2, z = lerp(0.18, 0.35, v ** 0.9); return [x * lerp(0.17, 0.25, v), lerp(Y(0.15), 0.42, v) + 0.03 * x * x * v, z - 0.085 * x * x + 0.012 * Math.sin(u * 14) * v]; };
    s.cloth(f, APRON, { skin: ak, nu: 9, nv: 7, from: [0, 0.8, 0], thick: 0.02, edge: APRONL, edgeW: 0.06, hem: APRONL, hemW: 0.05, wear: 0.04, crease: 55, hatch: 0.1 }); s.cloth((u, v) => { const q = f(lerp(0.2, 0.8, u), lerp(0.16, 0.42, v)); return [q[0], q[1], q[2] + 0.02]; }, APRONL, { skin: (_x, _y, _z, _u, v) => ak(0, 0, 0, 0.5, lerp(0.16, 0.42, v)), nu: 5, nv: 2, from: [0, 0.8, 0], thick: 0.012 });
    for (const [x, l] of [[-0.09, 0.13], [-0.03, 0.17], [0.04, 0.12], [0.1, 0.15]] as const) { const q = f(0.5 + x * 2, 0.16); s.tube([[q[0], q[1] - 0.05, q[2] + 0.035], [q[0], q[1] + l * 0.6, q[2] + 0.03]], 0.014, x > 0 ? STEEL : OLDGOLD, { skin: 'schurz0', seg: 5, steps: 1, noOcc: true }); } }
  for (const m of [1, -1]) s.tube([trunk(m * 0.6, 0.9, 0.04), [m * 0.12, sh + 0.09, 0.06], [m * 0.08, sh + 0.12, -0.05]], 0.02, HIDED, { skin: ['chest', 'neck'], seg: 5, steps: 5 });
  ring(s, [0, Y(0.16), 0], [[-0.035, 0.155], [-0.028, 0.18], [0.028, 0.178], [0.035, 0.15]], HIDE, ['hips', 'spine'], { seg: 14, k: 0.95 });
  // Bandelier mit Spritzen
  const belt = (v: number) => lerp(-1.1, 1.0, v); s.cloth((u, v) => trunk(belt(v), 0.86 - 0.62 * v + (u - 0.5) * 0.11, 0.055), HIDE, { skin: sk, nu: 2, nv: 7, from: mid, thick: 0.016, crease: 50, hatch: 1.4 }); for (let i = 0; i < 4; i++) { const v = 0.16 + i * 0.2; s.at(trunk(belt(v), 0.86 - 0.62 * v, 0.095), [0, belt(v), 0.62], 1, () => syringe(s, 0.2, sk)); }

  // ---- Arme: weite Ärmel, aufgekrempelt, lange dunkle Handschuhe; links ein Rest vom Dienstpanzer
  s.both((sd) => { sleeve(s, KITTEL, { r0: 0.085, r1: 0.078, to: 0.58, puff: 0.2, folds: 1.4, cuff: KITTELD, cuffLen: 0.08, cuffR: 0.02 }); sleeve(s, RUBBER, { from: 0.5, r0: 0.056, r1: 0.044, to: 0.96, folds: 0.5, cuff: HIDED, cuffLen: 0.03, cuffR: 0.006 }); fist(s, RUBBER, { size: 1.55 }); if (sd > 0) shoulder(s, { k: 0.92, lames: 2, mark: true }); trouser(s, TROUSER, { r: 0.86, to: 0.8 }); boot(s, HIDED, { size: 1.35, shaft: 0.45, sole: IRON, toe: 0.05 }); });

  // ---- Kopf: hohe Stirn, Haarkranz, Brille, Stirnspiegel, Mundtuch unter dem Kinn
  visage(s, FACE); const cy = hd[1] + h * 0.46, disc = (rows: readonly (readonly [number, number])[], p: Paint, k: string, seg: number, caps: boolean | 'end' = false) => s.loft(rows.map(([z, r]) => ({ p: [0, 0, z] as V3, r })), p, { skin: k, seg, crease: 25, noOcc: true, caps });
  for (let i = 0; i < 9; i++) { const a = lerp(1.35, 2 * PI - 1.35, i / 8), x = Math.sin(a), z = Math.cos(a), l = 0.13 + 0.05 * Math.sin(i * 2.6); lock(s, HAIR, [[x * h * 0.33, cy + h * 0.12, hd[2] + z * h * 0.4], [x * h * 0.52, cy + h * 0.02, hd[2] + z * h * 0.6], [x * (h * 0.52 + l * 0.6), cy - h * 0.05 - l * 0.4, hd[2] + z * (h * 0.6 + l * 0.6)]], 0.045, { steps: 4, flat: 0.55 }); }
  s.both(() => { s.at([h * 0.165, hd[1] + h * 0.49, hd[2] + h * 0.44], [0, 0.25, 0], 1, () => { disc([[-0.03, 0.05], [0.0, 0.062], [0.02, 0.06], [0.026, 0.05]], OLDGOLD, 'head', 9); disc([[0.012, 0.051], [0.022, 0.03], [0.025, 0.004]], LENS, 'head', 9, 'end'); disc([[0.02, 0.05], [0.034, 0.03], [0.038, 0.004]], TONIC, 'x_glas', 9, 'end'); }); s.tube([[h * 0.36, hd[1] + h * 0.5, hd[2] + h * 0.34], [h * 0.42, hd[1] + h * 0.52, hd[2]]], 0.014, OLDGOLD, { skin: 'head', seg: 4, steps: 2, noOcc: true }); });
  s.at([0, hd[1] + h * 0.8, hd[2]], [-0.1, 0, 0], 1, () => { ring(s, [0, 0, 0], [[-0.02, h * 0.42], [-0.015, h * 0.46], [0.015, h * 0.455], [0.02, h * 0.41]], HIDED, 'head', { seg: 14, k: 1.18 }); s.at([-0.035, 0.05, h * 0.56], [-0.62, -0.12, 0], 1, () => { disc([[-0.02, 0.06], [-0.01, 0.112], [0.012, 0.12], [0.02, 0.112], [0.008, 0.06], [0.002, 0.014]], MIRROR, 'head', 14, true); disc([[0.0, 0.026], [0.012, 0.022]], LENS, 'head', 7, 'end'); }); });
  s.cloth((u, v) => { const a = lerp(-1.7, 1.7, u), r = lerp(0.4, 0.3, v) * h; return [Math.sin(a) * r * 1.05, hd[1] + h * (0.12 - 0.26 * v) + 0.02 * Math.cos(a), hd[2] + 0.02 + Math.cos(a) * r * 1.24]; }, LINEN, { skin: ['head', 'neck'], nu: 9, nv: 2, from: [0, hd[1], hd[2]], thick: 0.014, crease: 60, hatch: 0.8 });

  // ---- Gestell mit Flaschen
  s.keep(() => {
    s.at(RK, [0, 0, 0], 1, () => { const k = 'x_gestell'; for (const y of [-0.22, 0.2]) { box(s, [0, y, -0.17], [0.4, 0.022, 0.15], WOOD, k, { hatch: 0 }); s.tube([[-0.4, y + 0.13, -0.33], [0.4, y + 0.13, -0.33]], 0.02, HIDE, { skin: k, seg: 5, steps: 1 }); } for (const m of [1, -1]) { for (const z of [-0.04, -0.31]) box(s, [m * 0.39, 0.06, z], [0.024, 0.4, 0.024], WOOD, k, { hatch: 0 }); s.tube([[m * 0.39, 0.46, -0.04], [m * 0.4, 0.5, -0.18], [m * 0.39, 0.46, -0.31]], 0.02, WOOD, { skin: k, seg: 5, steps: 4 }); box(s, [0, 0, -0.33], [0.42, 0.018, 0.012], WOOD, k, { rot: [0, 0, m * 0.72], hatch: 0 }); } });
    FL.forEach(([x, y, r, l], i) => s.at([RK[0] + x, RK[1] + y - 0.2, RK[2] - 0.17], [0, i * 1.9 + PI, 0.05 * Math.sin(i * 2)], 1, () => flask(s, r, l, 'x_gestell', 'x_inhalt' + i, { label: i % 2 === 0 })));
  });

  // ---- Arzttasche: bauchiges Leder, Bügel, das Glied als Schließe
  s.keep(() => {
    s.at(BG, [0, PI / 2 - 0.25, 0], 1, () => { const k = 'x_tasche'; s.loft([[-0.42, 0.2, 0.1], [-0.4, 0.225, 0.125], [-0.2, 0.22, 0.13], [-0.08, 0.19, 0.075], [-0.04, 0.19, 0.045]].map(([y, x, z]) => ({ p: [0, y!, 0.13] as V3, r: [x!, z!] as [number, number], n: 3.2 })), HIDE, { skin: k, seg: 14, flat: true, caps: true, crease: 40, hatch: 0.2 }); s.tube([[-0.2, -0.05, 0.13], [0, -0.035, 0.13], [0.2, -0.05, 0.13]], 0.03, OLDGOLD, { skin: k, seg: 6, steps: 3, noOcc: true, crease: 25 }); s.tube([[-0.09, -0.04, 0.13], [-0.07, 0.07, 0.13], [0.07, 0.07, 0.13], [0.09, -0.04, 0.13]], 0.02, HIDED, { skin: k, seg: 5, steps: 6 }); s.at([0, -0.13, 0.27], [0.12, 0, 0], 1, () => sunLink(s, 0.075, 0.135, 0.028, k)); });
  });
  s.tube([[0.28, H - 0.02, 0.08], [0.2, Y(0.5), 0.17], [0.0, Y(0.86), 0.2], [-0.16, Y(1.04), 0.04], [-0.12, Y(0.8), -0.2], [0.14, Y(0.3), -0.18], [0.28, H - 0.02, -0.06]], 0.02, HIDED, { skin: sk, seg: 5, steps: 16 });

  // ---- Knochensäge: schwerer Rücken, breites Blatt, grobe Zähne; Skalpell und Spritzen in der Linken
  s.weapon('R', (k) => { const o = { skin: k, noOcc: true } as const, leaf: Fn = (u, v) => [lerp(-0.05 + 0.03 * u, 0.15 - 0.05 * u, v), lerp(S0, S1, u), 0]; s.tube([[-0.02, -0.17, 0], [0, -0.05, 0], [0, 0.1, 0]], 0.034, WOOD, { ...o, seg: 7, steps: 4, hatch: 0 }); s.ball([-0.03, -0.18, 0], [0.05, 0.045, 0.04], WOOD, { ...o, seg: 7, rows: 4 }); s.tube([[-0.01, -0.12, 0], [0.12, -0.08, 0], [0.13, 0.06, 0], [0.02, 0.11, 0]], 0.018, OLDGOLD, { ...o, seg: 5, steps: 7 });
    for (const side of [1, -1] as const) s.plate(leaf, STEEL, { ...o, side, nu: 5, nv: 1, trim: 0.08, thick: 0.016, raise: 0.001, crease: 20 });
    s.tube([[-0.055, 0.08, 0], [-0.05, S0, 0], [-0.02, S1, 0], [0.05, S1 + 0.05, 0]], 0.03, BLACKL, { ...o, seg: 5, steps: 8, crease: 20 }); for (let i = 0; i < 11; i++) { const t = (i + 0.5) / 11, y = lerp(S0 + 0.02, S1 - 0.02, t), x = 0.14 - 0.05 * t; s.loft([[0, 0.042], [0.062, 0.003]].map(([d, r]) => ({ p: [x + d!, y + d! * 0.4, 0] as V3, r: [r!, r! * 0.4] as [number, number] })), STEEL, { ...o, seg: 4, caps: true, crease: 10 }); } });
  s.weapon('L', () => { const o = { skin: 'x_skalpell', noOcc: true } as const; s.tube([[0, -0.14, 0], [0, 0.18, 0]], 0.022, STEEL, { ...o, seg: 6, steps: 2, crease: 25 }); s.blade([{ y: 0.17, w: 0.02, t: 0.014 }, { y: 0.26, w: 0.046, x: 0.012, t: 0.014 }, { y: 0.4, w: 0.045, x: 0.016, t: 0.01 }, { y: 0.52, w: 0.003, x: -0.02, t: 0.006 }], STEEL, MIRROR, o); for (const a of [-0.34, 0, 0.34]) s.at([Math.sin(a) * 0.1, 0.12, a * 0.03], [0, 0, -a], 1, () => syringe(s, 0.34, 'x_spritzen')); });
  s.keep(() => {
    s.at([WL[0], WL[1] - 0.05, WL[2] + 0.02], [0, 0, 0], 1, () => flask(s, 0.1, 0.36, 'x_flasche', 'x_flasche'));
    // ---- Spritzen der zweiten Phase, tief in Nacken und Schulter
    STICK.forEach((q, i) => s.at(q.p, q.r, 1, () => s.at([0, -0.16, 0], [0, 0, 0], 1, () => syringe(s, 0.36, 'x_nadel' + i))));
  });

  const hang = hanging(70, 5), v = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);
  const extra = (c: ExtraCtx) => {
    const S = c.S; v.copy(S.p[bag]!); hang(c, bag, v, Math.atan2(S.q[0]!.y, S.q[0]!.w) * 2); const pour = vial(c.act, c.u);
    size(S, knife, lancet(c.act, c.u), B.wpnL); size(S, pot, pour, B.wpnL); size(S, pins, needles(c.act, c.u), B.wpnL); if (pour > 0.03) S.q[pot]!.setFromAxisAngle(X, 0.25 * Math.sin(c.t * 6));
    // Er trinkt sich leer: drei Flaschen verlieren ihren Inhalt, die Spritzen sitzen, die Gläser glühen
    for (let i = 0; i < fill.length; i += 2) { const e = change(c, 1.3 + i * 0.12, 0.4); if (e > 0.97) tuck(S, fill[i]!, rack); else S.s[fill[i]!] = 1 - e * 0.98; }
    for (let i = 0; i < stick.length; i++) size(S, stick[i]!, change(c, i < 2 ? 0.62 : 1.05, 0.06), B.chest); size(S, lens, change(c, 1.5, 0.4), B.head);
  };
  // Ruhe: wiegt sich vor und zurück, rückt die Brille zurecht oder prüft die Säge mit dem Daumen; nach der Medizin zuckt er
  const life = (c: ExtraCtx) => { if (c.clip) return; const p = c.P, t = c.t, w = Math.min(1, c.speed * 3), mad = change(c, 1.6, 0.6), b = Math.sin(t * 1.4); p[C.spine]! += 0.03 * b + 0.05 * w; p[C.chest]! -= 0.02 * b; p[C.R + 1]! += 0.02 * b; p[C.head + 2]! += 0.07 * Math.sin(t * 0.8); p[C.head + 1]! += 0.1 * Math.sin(t * 9) * Math.max(0, Math.sin(t * 1.3) - 0.8) * 5 * mad; p[C.chest + 2]! += 0.05 * Math.sin(t * 13) * mad * Math.max(0, Math.sin(t * 0.9)) ** 6; const g = gesture(c, 4.8, 1.9), k = g.k; if (!k) return;
    if (g.n % 2) { p[C.L]! -= 0.3 * k; p[C.L + 1]! += 0.56 * k; p[C.L + 2]! -= 0.12 * k; p[C.dL + 1]! += 0.8 * k; p[C.head]! += (0.16 - 0.2 * Math.max(0, 1 - Math.abs(g.u - 0.5) * 8)) * k; } else { p[C.R]! += 0.26 * k; p[C.R + 1]! += 0.2 * k; p[C.dR]! += 0.7 * k; p[C.dR + 1]! += 0.5 * k; p[C.head]! += 0.12 * k; p[C.head + 1]! -= 0.15 * k; p[C.L]! -= 0.24 * k; p[C.L + 1]! += 0.14 * k; p[C.L + 2]! += 0.12 * Math.sin(g.u * 20) * k; } };
  gripHand(s, 'R', { c: '#4a3e5a', noise: 0.05 }, 1.27); gripHand(s, 'L', { c: '#4a3e5a', noise: 0.05 }, 1.27); // Töne der Modelldatei
  return {
    key: 'cap_surgeon', geometry: s.finish(), rig, style: 'dual', height: 2.4, size: 1.06, bound: 3, tip: [0, 0, S1], extra, life, clips: SURGEON_CLIPS, moves: SURGEON_MOVES, dissolve: '#ffd58a', wind: 0.9, opts: { grip2: -0.14, wide: 0.03, toeOut: 0.2 },
    stance: { hip: [0, -0.1, 0], hipR: [0.08, -0.18, 0], spine: [0.24, 0.04, 0], chest: [0.22, 0.06, 0], head: [-0.4, 0.06, 0.06], R: [-0.4, -0.66, 0.34], dR: [0.2, -0.3, 0.94], L: [0.2, -0.36, 0.58], dL: [-0.5, 0.5, 0.7], fR: [-0.03, 0, -0.2], fL: [0.03, 0, 0.2] },
    gait: { swing: 0.25, swingR: 0.2, stride: 1.15, bob: 0.8, lean: 1.2 },
  };
}

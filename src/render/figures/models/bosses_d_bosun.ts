/**
 * Harm, der Bootsmann: Hüne mit bloßen Armen und Lederschurz, geteerter Seemannszopf, Backenbart. Auf den Schultern trägt er die Planken der Boote, die er zerlegt hat, übereinandergenagelt wie eine Bordwand; an der Hüfte brennt eine Bordlaterne.
 * Waffe ist das breite Beil der Schiffszimmerleute. Phase 2: Die Spanten eines ganzen Wracks brechen ihm aus dem Rücken, das Licht der Laterne schlägt hoch.
 */
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, curve, mix3, type Paint, type Skin } from '../core/sculpt';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { arm, boot, cloth, fist, leather } from '../parts/body';
import { limbPaint, visage, type FaceOpt } from '../parts/face';
import { skirt, skirtChains } from '../parts/gear';
import { gripHand } from '../parts/grip';
import { gesture } from './bosses_gesture';
import { PI, hash, lerp, restHead, type Fn } from './bosses_b_parts';
import { armBand, box, sleeve, trouser } from './npcs_parts';
import { sway } from './enemies_d_glacier';
import { kerchief } from './guests_kit';
import { change, drawTrunk, hanging, ring, rollWeapon, size, trunkOf, type Row } from './wardens_b_kit';
import { BRASS, GAZE, HIDE, HIDED, IRON, LINEN, ROPE, SEA, SLATE, SLATED, STEEL, STEELD, WOOD, WOODD, WOODW, backOf, barnacle, gaze, lit, raw, rope, shipLamp, tongue } from './bosses_d_kit';
import { BOSUN_CLIPS, BOSUN_MOVES, tossed } from './bosses_d_bosun_clips';

const APRON = leather('#7d6249', '#5c4736', { raw: true, noise: 0.35 }), HULLP = cloth('#6f9189', '#54736c', { raw: true, noise: 0.45 }), HAIR = cloth('#6b655a', '#4e4a43', { raw: true, noise: 0.2 }), EDGE: Paint = { c: '#d5dcd9', c2: '#aab6b6', raw: true, noise: 0.1, metal: 0.4 }, SPLIT = leather('#d3bf96', '#b39c74', { raw: true, noise: 0.3 });
const FACE: FaceOpt = { tone: '#bfae94', deep: '#6f6355', warm: '#b3947a', iris: '#d8d3ae', irisGlow: 0.5, nose: [1.2, 1.8, 0.8], brow: HAIR, browW: 2.2, browTilt: 0.7, lids: 0.45, age: 0.7, jaw: 1.9, cheek: 1.3, gaunt: 0.3, stubble: 0.5, smile: -0.5, lit: 1.42 };
/** Mitte des Blatts und Länge des Stiels im Waffenrahmen */ const HEAD = 1.12, BUTT = -0.5;

/** Schiffszimmermannsbeil: langer geschwungener Stiel, Blatt mit weit herabgezogener Schneide */
function broadaxe(s: Sculpt, k: string) {
  const o = { skin: k, noOcc: true } as const; s.tube([[-0.03, BUTT, 0], [0.012, BUTT + 0.14, 0], [0.004, 0.0, 0], [-0.016, 0.5, 0], [0.0, HEAD + 0.18, 0]], (t) => 0.036 + (t < 0.08 ? 0.016 * (1 - t / 0.08) : 0), WOOD, { ...o, seg: 8, steps: 14, flat: 1.25, hatch: 0 });
  for (const [a, b, p] of [[-0.2, 0.06, ROPE], [0.36, 0.46, HIDED]] as const) s.loft([[a - 0.008, 0.032], [a, 0.052], [b, 0.052], [b + 0.008, 0.032]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: [r! * 0.9, r!] as [number, number] })), p, { ...o, seg: 8, caps: true, crease: 30, hatch: 1.3 });
  box(s, [-0.005, HEAD + 0.02, 0], [0.075, 0.12, 0.066], STEELD, k, { hatch: 1.3 }); box(s, [-0.1, HEAD + 0.02, 0], [0.035, 0.075, 0.05], STEEL, k, { hatch: 0.4 });
  // Blatt: oben gerade, unten als Bart herabgezogen; die Schneide ist ein eigener heller Streifen
  const top = (x: number) => HEAD + 0.09 + 0.1 * x ** 1.5, low = (x: number) => HEAD - 0.06 - 0.54 * x ** 1.35, bow = (y: number) => 0.52 + 0.06 * Math.cos(y * PI * 0.9 - 1.1), th = (x: number) => 0.05 * (1 - x) ** 1.2 + 0.006;
  for (const g of [1, -1]) { const face = (x0: number, x1: number): Fn => (u, v) => { const x = lerp(x0, x1, u), y = v * 2 - 1, X = 0.06 + bow(y) * x; return [X, lerp(top(x), low(x), v), g * th(x)]; }; s.cloth(face(0, 0.78), STEELD, { ...o, nu: 5, nv: 6, side: g > 0 ? -1 : 1, thick: 0.004, crease: 30, hatch: 0.9 }); s.cloth(face(0.78, 1), EDGE, { ...o, nu: 2, nv: 8, side: g > 0 ? -1 : 1, thick: 0.004, crease: 30, hatch: 0.2 });
    s.crack(face(0, 0.78), [[0.4, 0.2], [0.55, 0.5], [0.42, 0.8]], 0.012, IRON, { skin: k, side: g > 0 ? -1 : 1, lift: 0.004 }); }
}
interface Board { /** Mitte, Länge längs Z, Breite, Neigung nach außen, Schwenk */ p: V3; l: number; w: number; tilt: number; yaw: number; paint: Paint; seed: number }
/** Planke mit Bruchkanten, Nägeln und Farbresten, leicht gewölbt; Länge längs Z */
function board(s: Sculpt, b: Board, skin: Skin) {
  s.at(b.p, [0, b.yaw, b.tilt], 1, () => { const jagA = (v: number) => 0.09 * hash(b.seed + Math.round(v * 5)) , jagB = (v: number) => 0.12 * hash(b.seed + 9 + Math.round(v * 5)), f: Fn = (u, v) => { const z = lerp(-0.5 + jagA(v), 0.5 - jagB(v), u) * b.l; return [(v - 0.5) * b.w, -0.55 * (z / b.l) ** 2 * b.l * 0.32 - 0.25 * (v - 0.5) ** 2 * b.w, z]; };
    s.plate(f, b.paint, { skin, nu: 7, nv: 4, trim: 0.05, trimPaint: b.paint === HULLP ? WOODW : WOODD, from: [0, -0.5, 0], thick: 0.036, inner: true, hatch: 0, crease: 26, raise: 0.002 });
    for (const [u, v] of [[0.14, 0.28], [0.16, 0.72], [0.5, 0.5], [0.84, 0.3], [0.82, 0.74]] as const) { const q = f(u, v); s.ball([q[0], q[1] + 0.04, q[2]], [0.017, 0.012, 0.017], IRON, { skin, seg: 5, rows: 3, noOcc: true, line: false }); }
    s.crack(f, [[0.3 + 0.1 * hash(b.seed), 0.42], [0.5, 0.36], [0.72, 0.4]], 0.012, WOODD, { skin, from: [0, -0.5, 0], lift: 0.04 }); });
}

export function wreckBosun(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.44, legL: 0.42, ankle: 0.13, foot: 0.23, hipW: 0.17, spine: 0.2, chest: 0.28, shW: 0.42, shH: 0.24, neckH: 0.27, neck: 0.06, armU: 0.43, armL: 0.42, head: 0.3 })); rig.pos[3 * 3 + 2] = 0.05; rig.pos[4 * 3 + 2] = 0.1;
  const H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), h = rig.body.head, Y = (t: number) => H + (sh - H) * t, mid: V3 = [0, Y(0.5), 0];
  const apron = { name: 'schurz', y0: H + 0.06, y1: 0.4, r0: [0.32, 0.3] as [number, number], r1: [0.42, 0.43] as [number, number], n: 4, segs: 3, az: [-1.15, 1.15] as [number, number] }, ac = skirtChains(rig, { ...apron, stiff: 0.12, gravity: 8 }), PIG: V3[] = [[0, hd[1] + h * 0.35, hd[2] - h * 0.5], [0.02, hd[1] - 0.12, hd[2] - h * 0.78], [0.04, hd[1] - 0.36, hd[2] - h * 0.82]]; rig.chain('zopf', 'head', PIG, { hair: true, stiff: 0.06, gravity: 9, drag: 3, pad: 0.1, radial: [0, 0, -1] });
  const HOOK: V3 = [0.43, H + 0.03, 0.2], lampe = rig.bone('x_lampe', 'hips', HOOK), glut = rig.bone('x_glut', 'x_lampe', [HOOK[0], HOOK[1] - 0.3, HOOK[2]]), flammen = [0, 1].map((i) => rig.bone('x_flamme' + i, 'x_lampe', [HOOK[0], HOOK[1] - 0.1, HOOK[2]])), blick = rig.bone('x_blick', 'head', [0, hd[1] + h * 0.49, hd[2] + h * 0.42]);
  const PL: V3 = [0.42, sh + 0.12, 0], PR: V3 = [-0.42, sh + 0.12, 0], wandL = rig.bone('x_plankeL', 'shL', PL), wandR = rig.bone('x_plankeR', 'shR', PR), holz = rig.bone('x_holz', 'chest', [0, sh, 0.8]);
  const RIBS: V3[] = [[0.12, sh - 0.12, -0.26], [0.13, Y(0.62), -0.3], [0.12, Y(0.3), -0.29]], spant = RIBS.flatMap((p, i) => (['L', 'R'] as const).map((S, j) => rig.bone(`x_spant${i}${S}`, 'chest', [p[0] * (j ? -1 : 1), p[1], p[2]]))), kiel = rig.bone('x_kiel', 'chest', [0, Y(0.5), -0.3]);
  const s = new Sculpt(rig, detail), skin = limbPaint(FACE, '#b9a68b'), sk: Skin = ['hips', 'spine', 'chest'];

  // ---- Leib: Keil im ärmellosen Hemd, darüber der Latz des Schurzes
  const T: Row[] = [[-0.22, 0.25, 0.2, 0.21], [0, 0.29, 0.25, 0.25], [0.22, 0.29, 0.25, 0.24], [0.45, 0.34, 0.26, 0.27], [0.7, 0.42, 0.29, 0.31], [0.9, 0.42, 0.23, 0.29], [1.02, 0.33, 0.17, 0.24], [1.14, 0.17, 0.14, 0.16]], trunk = trunkOf(Y, T, 0.86); drawTrunk(s, Y, T, LINEN, 0.24, sk);
  s.cloth((u, v) => { const a = lerp(-0.75, 0.75, u); return trunk(a, lerp(1.08 - 0.02 * Math.cos(a), 0.9 + 0.1 * Math.abs(a), v), 0.012); }, skin, { skin: ['chest', 'neck'], nu: 8, nv: 3, from: mid, thick: 0.004, line: false }); // offener Halsausschnitt
  const bib: Fn = (u, v) => { const a = lerp(-0.95, 0.95, u); return trunk(a, lerp(0.86 - 0.1 * a * a, 0.02, v), 0.035); }; s.cloth(bib, APRON, { skin: sk, nu: 12, nv: 7, from: mid, thick: 0.024, crease: 55, edge: HIDED, edgeW: 0.05, hatch: 1.2 });
  const sf = skirt(s, ac, APRON, { ...apron, hem: HIDED, edge: HIDED, folds: 0.4, foldN: 5, nu: 13, nv: 6, bulge: 0.05, wear: 0.1 }); s.patch(sf.fn, [0.7, 0.45], [[0.6, 0.32], [0.8, 0.34], [0.79, 0.58], [0.61, 0.56]], HIDE, { skin: sf.skin, from: [0, 0.7, 0], lift: 0.014 });
  for (const g of [1, -1]) s.tube([trunk(g * 0.68, 0.82, 0.05), trunk(g * 0.6, 1.0, 0.055), trunk(g * 1.5, 1.12, 0.05), trunk(g * 2.7, 0.96, 0.04), trunk(g * -2.7, 0.45, 0.03), trunk(g * -1.9, 0.2, 0.04)], 0.03, HIDED, { skin: ['chest', 'spine'], seg: 5, steps: 13, flat: 1.9 });
  s.cloth((u, v) => { const a = u * 2 * PI; return trunk(a, lerp(-0.24, 0.1, 1 - v), 0.03 + 0.02 * v); }, SLATED, { skin: 'hips', nu: 18, nv: 2, from: [0, H, 0], thick: 0.014, wear: 0.1 });
  ring(s, [0, H + 0.06, 0], [[-0.06, 0.3], [-0.045, 0.345], [0.045, 0.345], [0.06, 0.3]], HIDED, ['hips', 'spine'], { seg: 18, k: 0.9 }); s.plate((u, v) => [(u - 0.5) * 0.16, H + 0.06 + (0.5 - v) * 0.13, 0.33], BRASS, { skin: ['hips', 'spine'], nu: 2, nv: 2, trim: 0.22, from: [0, H, 0], thick: 0.022 });
  // Werkzeug am Gürtel: Dechsel und Stemmeisen; Bootsmannspfeife an der Schnur
  s.keep(() => {
    s.at([-0.3, H + 0.02, 0.18], [0.1, -0.7, -0.12], 1, () => { box(s, [0, -0.02, 0], [0.09, 0.1, 0.022], HIDE, 'hips', { hatch: 1.2 }); for (const [x, l, p] of [[-0.05, 0.16, WOODW], [0.0, 0.12, WOOD], [0.05, 0.19, WOODW]] as const) { s.tube([[x, 0.03, 0], [x * 1.15, l, 0.01]], 0.019, p, { skin: 'hips', seg: 6, steps: 2, noOcc: true }); } });
  });
  s.tube([[0.16, sh + 0.05, 0.14], [0.1, sh - 0.12, 0.27], [0.03, sh - 0.24, 0.31], [-0.07, sh - 0.12, 0.27], [-0.15, sh + 0.05, 0.14]], 0.011, ROPE, { skin: 'chest', seg: 4, steps: 9, noOcc: true }); s.at([0.03, sh - 0.27, 0.335], [0, 0, 1.2], 1, () => { s.tube([[0, -0.07, 0], [0, 0.04, 0], [0.03, 0.08, 0]], 0.014, BRASS, { skin: 'chest', seg: 6, steps: 4, noOcc: true }); s.ball([0.0, -0.075, 0], 0.03, BRASS, { skin: 'chest', seg: 7, rows: 4, noOcc: true }); });

  // ---- Beine
  s.both((g) => { trouser(s, SLATE, { r: 1.75, baggy: 0.1, to: 0.78 }); boot(s, HIDE, { size: 2.15, shaft: 0.62, sole: HIDED, toe: 0.05, cuff: HIDED }); if (g > 0) { const a = rig.at('legL'); rope(s, Array.from({ length: 9 }, (_, i): V3 => { const q = (i / 8) * 2 * PI; return [a[0] + Math.sin(q) * 0.165, a[1] - 0.24 + 0.03 * Math.sin(q + 1), Math.cos(q) * 0.175]; }), 0.018, 'legL', ROPE, 14); } });
  // ---- Arme: bloß, mit Tau umwickelt; links eine verblasste Tätowierung aus zwei Ankern
  s.both((g) => { arm(s, skin, { r: 1.85, muscle: 1.3, from: 0.02 }); sleeve(s, LINEN, { to: 0.12, r0: 0.145, r1: 0.15, folds: 0.6, lining: LINEN }); if (g > 0) for (let i = 0; i < 5; i++) armBand(s, i % 2 ? ROPE : LINEN, 0.68 + i * 0.05, 0.095 - i * 0.004, 0.03); else { armBand(s, HIDED, 0.82, 0.088, 0.09); armBand(s, BRASS, 0.76, 0.092, 0.012); } fist(s, skin, { size: 2.2 }); });

  // ---- Kopf: kahl bis auf Zopf und Backenbart, Tuch um die Stirn
  visage(s, FACE); const P = (x: number, y: number, z: number): V3 => [hd[0] + x * h, hd[1] + y * h, hd[2] + z * h]; s.cloth((u, v) => { const a = lerp(1.5, 2 * PI - 1.5, u), e = lerp(0.62, -0.62, v); return P(Math.sin(a) * Math.cos(e) * 0.41, 0.5 + Math.sin(e) * 0.54, Math.cos(a) * Math.cos(e) * 0.5); }, HAIR, { skin: 'head', nu: 12, nv: 4, from: P(0, 0.5, 0), thick: 0.012, crease: 60, hatch: 0.1 });
  kerchief(s, SEA, SLATE); for (const [dx, l] of [[0.05, 0.16], [-0.03, 0.12]] as const) s.cloth((u, v) => P(-0.24 + dx + (u - 0.5) * 0.16 - v * 0.16, 0.36 - v * l / h, -0.44 - v * 0.22), SEA, { skin: 'head', nu: 2, nv: 3, from: P(0, 0.5, 0), thick: 0.01, noOcc: true });
  s.both(() => { for (const [y, z, l] of [[0.5, 0.1, 0.2], [0.36, 0.2, 0.24], [0.24, 0.3, 0.26], [0.2, 0.14, 0.22]] as const) s.horn([P(0.33, y, z), P(0.44, y - l * 0.5, z + 0.05), P(0.36, y - l * 1.3, z + 0.12)], h * 0.095, HAIR, { skin: 'head', seg: 5, steps: 4, flat: 0.6, taper: 2, noOcc: true }); s.horn([P(0.02, 0.27, 0.5), P(0.16, 0.25, 0.49), P(0.29, 0.13, 0.38), P(0.4, -0.06, 0.28)], h * 0.07, HAIR, { skin: 'head', seg: 5, steps: 6, flat: 0.8, taper: 2, noOcc: true }); });
  { const pk: Skin = (_x, y) => { const v = Math.min(1, Math.max(0, (PIG[0]![1] - y) / (PIG[0]![1] - PIG[2]![1]))); return v < 0.5 ? ['zopf0', 1] : ['zopf0', 2 - v * 2, 'zopf1', v * 2 - 1]; }; s.tube([PIG[0]!, PIG[1]!, PIG[2]!, [0.05, hd[1] - 0.46, hd[2] - h * 0.8]], (t) => 0.05 * (1 - 0.35 * t) * (1 + 0.16 * Math.sin(t * 44)), HAIR, { skin: pk, seg: 7, steps: 16, hatch: 1.1 }); for (const y of [0, 0.24]) ring(s, [0.015 + y * 0.1, hd[1] + 0.0 - y, hd[2] - h * 0.71 - y * 0.05], [[-0.03, 0.045], [-0.02, 0.06], [0.02, 0.06], [0.03, 0.045]], ROPE, y ? 'zopf1' : 'zopf0', { seg: 7 }); }
  gaze(s, [h * 0.125, hd[1] + h * 0.49, hd[2] + h * 0.42], [0.028, 0.013, 0.018], 'x_blick', GAZE); s.both((g) => { if (g > 0) s.tube(Array.from({ length: 8 }, (_, i) => { const a = (i / 7) * 2 * PI; return P(0.42, 0.27 + Math.cos(a) * 0.07, 0.0 + Math.sin(a) * 0.07); }), 0.008, BRASS, { skin: 'head', seg: 4, steps: 8, caps: false, noOcc: true }); });

  // ---- Planken: links vier übereinander wie eine Bordwand, rechts zwei, alle verschieden lang
  s.keep(() => {
    for (const b of [{ p: [0.52, sh - 0.1, 0.0], l: 0.78, w: 0.24, tilt: -1.12, yaw: 0.06, paint: WOODW, seed: 1 }, { p: [0.47, sh + 0.06, -0.05], l: 0.98, w: 0.25, tilt: -0.72, yaw: -0.05, paint: HULLP, seed: 4 }, { p: [0.35, sh + 0.18, 0.01], l: 0.84, w: 0.25, tilt: -0.34, yaw: 0.07, paint: WOODW, seed: 8 }, { p: [0.22, sh + 0.235, -0.1], l: 0.66, w: 0.2, tilt: 0.0, yaw: -0.1, paint: WOOD, seed: 12 }] as Board[]) board(s, b, 'x_plankeL');
    for (const b of [{ p: [-0.5, sh + 0.0, 0.0], l: 0.66, w: 0.25, tilt: 0.92, yaw: -0.08, paint: HULLP, seed: 21 }, { p: [-0.38, sh + 0.15, -0.03], l: 0.8, w: 0.24, tilt: 0.42, yaw: 0.06, paint: WOODW, seed: 25 }] as Board[]) board(s, b, 'x_plankeR');
    for (const [x, y, z, r, k] of [[0.5, 0.15, 0.2, 0.035, 'x_plankeL'], [0.55, 0.09, 0.13, 0.026, 'x_plankeL'], [-0.46, 0.12, -0.2, 0.032, 'x_plankeR']] as const) barnacle(s, [x, sh + y, z], [0, 0, x > 0 ? -0.6 : 0.6], r, k);
    rope(s, [[0.44, sh - 0.12, 0.3], [0.24, sh + 0.02, 0.29], [0.0, Y(0.8), 0.33], [-0.26, Y(0.5), 0.3], [-0.36, Y(0.28), 0.08]], 0.032, ['chest', 'spine'], ROPE, 18); rope(s, [[0.42, sh - 0.08, -0.32], [0.1, Y(0.76), -0.36], [-0.24, Y(0.46), -0.31], [-0.35, Y(0.28), -0.04]], 0.032, ['chest', 'spine'], ROPE, 14);
  });

  // ---- Bordlaterne, Beil, Stück Bordwand für den Splitterhagel
  s.keep(() => {
    s.at(HOOK, [0, 0.4, 0], 1, () => { shipLamp(s, 1.0, 'x_lampe', 'x_glut'); for (let i = 0; i < 2; i++) tongue(s, [(i - 0.5) * 0.06, -0.14, 0.02], 0.36 - i * 0.08, 0.06, 'x_flamme' + i, 0.2 * (i ? -1 : 1)); }); s.weapon('R', () => broadaxe(s, 'wpnR'));
    s.at([0, sh, 0.8], [0, 0, 0], 1, () => { board(s, { p: [0, 0.06, 0], l: 0.62, w: 0.2, tilt: 0.2, yaw: 1.5, paint: SPLIT, seed: 31 }, 'x_holz'); board(s, { p: [0.06, -0.05, 0.03], l: 0.5, w: 0.18, tilt: -0.3, yaw: 1.2, paint: HULLP, seed: 35 }, 'x_holz'); board(s, { p: [-0.05, 0.0, -0.06], l: 0.42, w: 0.16, tilt: 1.1, yaw: 1.7, paint: SPLIT, seed: 39 }, 'x_holz'); });
  });

  // ---- Phase 2: Wrackspanten aus dem Rücken, an zwei von ihnen hängen noch Planken
  s.keep(() => {
    const curveR = (g: number, i: number): V3[] => { const y = RIBS[i]![1], k = [1, 1.12, 0.95][i]!, z = RIBS[i]![2]; return [[g * 0.02, y - 0.06, z + 0.02], [g * 0.34 * k, y - 0.04, z - 0.14], [g * 0.66 * k, y + 0.2 * k, z - 0.17], [g * 0.8 * k, y + 0.52 * k, z - 0.1], [g * 0.72 * k, y + 0.84 * k, z + 0.04]]; };
    RIBS.forEach((_, i) => { for (const [S, g] of [['L', 1], ['R', -1]] as const) { const pts = curveR(g, i); if (g < 0 && i === 1) pts.pop(); s.tube(pts, (t) => 0.072 * (1 - 0.5 * t) * (1 + 0.05 * Math.sin(t * 19 + i)), i === 2 ? WOODD : WOODW, { skin: `x_spant${i}${S}`, seg: 6, steps: 12, flat: 1.3, hatch: 0, crease: 40 }); } });
    for (const [y, w, pt] of [[0.42, 0.17, HULLP], [0.62, 0.14, WOODW]] as const) s.plate((u, v) => { const t = 0.9 * u, a = curve(curveR(1, 0), 0.5 + y * 0.4), b = curve(curveR(1, 1), 0.45 + y * 0.35), c = curve(curveR(1, 2), 0.6 + y * 0.35), q = t < 0.45 ? mix3(c, b, t / 0.45) : mix3(b, a, (t - 0.45) / 0.45); return [q[0] + 0.07, q[1] + (v - 0.5) * w, q[2] - 0.03]; }, pt, { skin: 'x_spant1L', nu: 6, nv: 2, trim: 0.08, trimPaint: WOODD, from: [0, 1.4, -0.4], thick: 0.03, inner: true, hatch: 0 }); s.tube([[0, Y(0.1), -0.33], [0, Y(0.6), -0.42], [0, sh + 0.12, -0.44], [0, sh + 0.5, -0.36]], (t) => 0.075 * (1 - 0.4 * t), WOODD, { skin: 'x_kiel', seg: 6, steps: 9, hatch: 0, crease: 40 });
  });

  const hang = hanging(80, 5), roll = rollWeapon(), bend = sway(46, 4, 0.16), p = new THREE.Vector3(), z = new THREE.Vector3(), up: V3 = [0, 1, 0], q = new THREE.Quaternion(), e = new THREE.Euler(), chestB = rig.id('chest'), TOUCH: V3[] = [[0, 0, HEAD + 0.18], [0, -0.6, HEAD + 0.12], [0, -0.58, HEAD - 0.44], [0, 0.13, HEAD]];
  const extra = (c: ExtraCtx) => {
    const S = c.S, w = bend(c), swing = c.clip === 'sweep' || c.clip === 'attack1' || c.clip === 'attack2', u = c.u; z.set(0, 0, 1).applyQuaternion(S.q[B.wpnR]!);
    // Schneide voran: beim Rundschlag zeigt der Rücken des Beils gegen die Schwungrichtung, sonst nach oben
    if (c.clip === 'dash') { up[0] = 0; up[1] = 1; up[2] = 0; } else backOf(z, swing || (c.clip === 'throw' && u > 0.9), up); roll(c, up, 0, c.clip === 'death' && u > 0.3); restHead(c, TOUCH);
    for (const [b, g] of [[wandL, 1], [wandR, -1]] as const) S.q[b]!.multiply(q.setFromEuler(e.set(w.x * 0.4, w.y * 0.3, w.z * 0.5 + 0.02 * g * Math.sin(c.t * 1.4))));
    S.follow(lampe); p.copy(S.p[lampe]!); hang(c, lampe, p, 0.4); S.follow(glut); const on = change(c, 1.5, 0.5); S.s[glut] = 1 + 0.05 * Math.sin(c.t * 7.7) + 0.04 * Math.sin(c.t * 12.1); flammen.forEach((f, i) => { S.follow(f); size(S, f, on * (0.9 + 0.2 * Math.sin(c.t * (9 + i) + i * 2)) * (c.clip === 'death' ? 1 - 0.7 * Math.min(1, c.u * 1.4) : 1), lampe); });
    size(S, blick, lit(c.clip, c.u, c.t, 0.75 + 0.45 * on), B.head);
    spant.forEach((b, i) => { const k = change(c, 1.15 + (i >> 1) * 0.16 + (i % 2) * 0.07, 0.3); if (k > 0.03) S.q[b]!.multiply(q.setFromEuler(e.set(w.x * 0.5, (i % 2 ? -1 : 1) * (0.05 * Math.sin(c.t * 1.4 - i) + w.y * 0.4), w.z * 0.5))); size(S, b, k * (1 + 0.16 * Math.sin(k * PI)), chestB); }); size(S, kiel, change(c, 1.1, 0.3), chestB);
    // Holz: aus der Linken hochgeworfen, im Bild des Treffers zerspringt es
    const [k, f] = tossed(c.clip, u); if (k < 0.03) size(S, holz, 0, chestB); else { p.copy(S.p[B.wpnL]!); z.set(-0.05, sh - 0.25, 1.15); S.p[holz]!.copy(p).lerp(z, f); S.p[holz]!.y += 0.55 * Math.sin(PI * f); S.q[holz]!.setFromEuler(e.set(f * 5, 0.3, f * 2)); S.s[holz] = k; }
  };
  // Ruhe: wiegt das Beil, prüft mit dem Daumen die Schneide oder mustert das Holz um sich her
  const life = (c: ExtraCtx) => {
    const P = c.P, t = c.t; if (c.clip) return; const w = Math.min(1, c.speed * 3), b = Math.sin(t * 1.5); P[C.chest]! += -0.045 * b; P[C.spine]! += 0.014 * b + 0.06 * w; P[C.R + 1]! += 0.016 * b; P[C.L + 1]! += 0.012 * b; P[C.head]! += 0.025 * Math.sin(t * 1.5 - 0.8);
    const g = gesture(c, 5.5, 2.6), k = g.k; if (g.n % 2) { P[C.R]! += 0.18 * k; P[C.R + 1]! += 0.22 * k; P[C.R + 2]! += 0.14 * k; P[C.dR]! += 0.5 * k; P[C.dR + 1]! += 0.9 * k; P[C.L]! -= 0.3 * k; P[C.L + 1]! += (0.5 + 0.05 * Math.sin(g.u * 24)) * k; P[C.L + 2]! += 0.18 * k; P[C.head]! += 0.24 * k; } else { P[C.head + 1]! += 0.8 * Math.sin(g.u * PI * 2) * k; P[C.chest + 1]! += 0.2 * Math.sin(g.u * PI * 2) * k; P[C.head]! += 0.1 * k; }
  };
  gripHand(s, 'R', { c: '#e2c4ac', stipple: true, noise: 0.05 }, 1.4); gripHand(s, 'L', { c: '#e2c4ac', stipple: true, noise: 0.05 }, 1.4); // Töne der Modelldatei
  return {
    key: 'wreck_bosun', geometry: s.finish(), rig, style: 'maul', height: 2.25, size: 1.06, bound: 3.4, tip: [0, -0.4, HEAD], extra, life, clips: BOSUN_CLIPS, moves: BOSUN_MOVES, dissolve: '#ffd89a', wind: 0.9, opts: { grip2: -0.28, wide: 0.1, toeOut: 0.3 },
    stance: { hip: [0, -0.09, 0], hipR: [0.03, -0.14, 0.02], spine: [0.1, 0.03, 0], chest: [0.08, 0.06, 0.02], head: [-0.12, 0.06, 0], R: [-0.5, -0.6, 0.4], dR: [0.2, -0.3, 0.94], L: [0.44, -0.72, 0.24], dL: [-0.2, 0, 1], two: 0, fR: [-0.05, 0, -0.12], fL: [0.06, 0, 0.16] },
    gait: { swing: 0.18, swingR: 0.06, sway: 1.5, bob: 1.4, stride: 0.92, lean: 0.9, lift: 0.95 },
  };
}

/**
 * Gesche, die Glöcknerin: hagere, gebeugte Alte, weißes Haar vom Wind, ein Umhang steif von Salz. Sie schleppt den Klöppel der Nebelglocke, der größer ist als ihr Leib; in seinen Rissen steht noch der Klang als bleiches Licht.
 * Am Strick um die Hüfte hängt die kleine Handglocke. Phase 2: Der Klang bricht aus dem Klöppel und läuft in Ringen um ihn, das Salz wächst ihr in hohen Kristallen aus Schultern und Rücken.
 */
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, noise3, type Skin } from '../core/sculpt';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { boot, cloth, fist, glow, lock, metal, torso } from '../parts/body';
import { dye, fleshOf, hairOf, hairShell, live, person, tress, type Person } from '../parts/character';
import { faceBones } from '../parts/fineface';
import { skirtChains } from '../parts/gear';
import { gripHand } from '../parts/grip';
import { gesture } from './bosses_gesture';
import { PI, lerp, phases, restHead, type Fn } from './bosses_b_parts';
import { surface } from './enemies_a_util';
import { mantleChains, mantleCloth, sleeve, trunk, wrap, type MantleShape } from './npcs_parts';
import { robeSkirt } from './npcs_robe';
import { change, coil, hanging, ring, rollWeapon, size } from './wardens_b_kit';
import { BRASS, HIDED, IRON, ROPE, SALT, SLATED, WOOL, gaze, lit, raw, rope, salt } from './bosses_d_kit';
import { CLAPPER, RINGER_CLIPS, RINGER_MOVES, handBell, pealed } from './bosses_d_ringer_clips';

const CLOAK = cloth('#83968c', '#667a72', { raw: true, noise: 0.35 }), DRESS = cloth('#62736c', '#48574f', raw), SHAWL = cloth('#a3a894', '#828874', raw), BRONZE = metal('#8f9d86', '#5d7168', { ...raw, metal: 0.35, noise: 0.4 }), TONE = glow('#c4ece4', 0.95, '#e8f8f2'), PALE = glow('#d9efe6', 1);
const FACE: Person = { tone: '#cdc4b2', deep: '#7d7a70', warm: '#b9a08c', iris: '#c9d8cc', rim: '#5d6d66', brow: '#e4e2d8', lips: '#9d8a80', lipLow: '#ab988c', scalp: '#cfcdc2', age: 0.18, own: 0.52, throat: 0.95, build: { wide: -0.05, jaw: -0.1, chin: 0.7, nose: [1.7, 1.05, 0.95], ridge: 0.9, cheek: 1.3, gaunt: 1.3, open: 0.86, browW: 1.3, browTilt: -0.2 } };

/** Klöppel der großen Glocke im Waffenrahmen: Öse mit Strick am Griffende, geschmiedeter Schaft, schwere Birne mit Rissen */
function clapper(s: Sculpt, k: string) {
  const o = { skin: k, noOcc: true } as const, c = CLAPPER; s.loft([[-0.36, 0.034], [-0.26, 0.026], [0.1, 0.028], [0.5, 0.036], [c - 0.26, 0.055], [c - 0.18, 0.1]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), IRON, { ...o, seg: 8, caps: true, crease: 40, hatch: 0 });
  s.tube(Array.from({ length: 11 }, (_, i): V3 => { const a = (i / 10) * 2 * PI; return [Math.sin(a) * 0.075, -0.43 - Math.cos(a) * 0.09, 0]; }), 0.024, IRON, { ...o, seg: 6, steps: 11, caps: false });
  for (const y of [-0.12, 0.08, 0.3]) s.loft([[y - 0.075, 0.03], [y - 0.065, 0.046], [y + 0.065, 0.046], [y + 0.075, 0.03]].map(([q, r]) => ({ p: [0, q!, 0] as V3, r: r! })), y > 0.2 ? HIDED : ROPE, { ...o, seg: 7, crease: 30, hatch: 1.2 });
  const at: Fn = (u, v) => { const a = u * 2 * PI, y = lerp(-0.24, 0.23, v), e = Math.sqrt(Math.max(0.04, 1 - ((v - 0.54) / 0.57) ** 2)); return [Math.sin(a) * 0.215 * e, c + y, Math.cos(a) * 0.215 * e]; };
  surface(s, at, BRONZE, { ...o, nu: 15, nv: 9, from: [0, c, 0], crease: 30, hatch: 0.6 }); for (const [y, r] of [[-0.02, 0.222]] as const) s.loft([[-0.026, r - 0.02], [-0.018, r + 0.006], [0.018, r + 0.006], [0.026, r - 0.02]].map(([q, w]) => ({ p: [0, c + y + q!, 0] as V3, r: w! })), IRON, { ...o, seg: 14, crease: 28 });
  s.loft([[0.2, 0.09], [0.24, 0.07], [0.31, 0.06], [0.34, 0.075], [0.37, 0.03]].map(([y, r]) => ({ p: [0, c + y!, 0] as V3, r: r! })), IRON, { ...o, seg: 8, caps: 'end', crease: 35 });
  for (let i = 0; i < 5; i++) { const u = i / 5 + 0.08; s.crack(at, [[u, 0.55], [u + 0.05, 0.66], [u - 0.02, 0.76], [u + 0.045, 0.94]], 0.03, TONE, { skin: k, from: [0, c, 0], lift: 0.01 }); s.crack(at, [[u + 0.11, 0.1], [u + 0.07, 0.24], [u + 0.12, 0.4]], 0.026, TONE, { skin: k, from: [0, c, 0], lift: 0.01 }); }
}
/** Handglocke, hängt mit dem Griff im Ursprung */
function handbell(s: Sculpt, k: number, skin: Skin) {
  ring(s, [0, 0, 0], [[-0.02 * k, 0.018 * k], [0.02 * k, 0.026 * k], [-0.1 * k, 0.02 * k]].sort((a, b) => a[0]! - b[0]!) as [number, number][], HIDED, skin, { seg: 6, caps: true });
  ring(s, [0, -0.1 * k, 0], [[-0.21 * k, 0.12 * k], [-0.2 * k, 0.135 * k], [-0.15 * k, 0.1 * k], [-0.06 * k, 0.08 * k], [-0.015 * k, 0.055 * k], [0, 0.02 * k]], BRASS, skin, { seg: 10, caps: 'end', crease: 30 }); ring(s, [0, -0.1 * k, 0], [[-0.205 * k, 0.11 * k], [-0.1 * k, 0.07 * k]], { c: '#2b2a24', raw: true, ao: false }, skin, { seg: 8, caps: 'end' }); s.ball([0, -0.31 * k, 0], 0.032 * k, IRON, { skin, seg: 6, rows: 4, noOcc: true });
}

export function fogRinger(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.5, legL: 0.49, ankle: 0.085, foot: 0.17, hipW: 0.1, spine: 0.17, chest: 0.21, shW: 0.2, shH: 0.2, neckH: 0.24, neck: 0.085, armU: 0.39, armL: 0.39, head: 0.29 })); rig.pos[3 * 3 + 2] = 0.02; rig.pos[4 * 3 + 2] = 0.07;
  const H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), h = rig.body.head;
  const robe = { y0: H + 0.08, y1: 0.1, r0: [0.15, 0.13] as [number, number], r1: [0.33, 0.33] as [number, number], n: 7, segs: 3 }, rc = skirtChains(rig, robe), cloak: MantleShape = { name: 'umhang', az: [0.92, 2 * PI - 0.62], y1: 0.24, cols: 6, segs: 3, flare: 1.75, grow: 0.05, deep: [0.17, 0.16], lift: 0.06, cut: (u) => 0.1 * Math.sin(u * 9) ** 2 }, mc = mantleChains(rig, cloak); faceBones(rig);
  const WL = rig.at('wpnL'), BELT: V3 = [0.19, H + 0.02, 0.1], glocke = rig.bone('x_glocke', 'hips', BELT), hand = rig.bone('x_handglocke', 'wpnL', WL), W = rig.at('wpnR'), klang = [0, 1, 2].map((i) => rig.bone('x_klang' + i, 'wpnR', [W[0], W[1], W[2] + CLAPPER])), blick = rig.bone('x_blick', 'head', [0, hd[1] + h * 0.485, hd[2] + h * 0.4]);
  const GROW: V3[] = [[0.24, sh + 0.05, -0.02], [-0.22, sh + 0.04, -0.03], [0.06, sh - 0.02, -0.2], [-0.12, sh - 0.2, -0.24]], neu = GROW.map((p, i) => rig.bone('x_salz' + i, 'chest', p)), gust = [0, 1, 2, 3].map((i) => rig.bone('x_straehne' + i, 'head', [(i - 1.5) * 0.09, hd[1] + h * 0.72, hd[2] - h * 0.2]));
  // Das lange Haar liegt oben auf dem gebeugten Rücken; ab der Hüfte schwingt es an drei Ketten
  const MANE = [-1, 0, 1].map((g): V3[] => [[g * 0.14, H + 0.06, -0.2], [g * 0.15, H - 0.16, -0.24], [g * 0.13, H - 0.36, -0.27], [g * 0.08, H - 0.55 - (g ? 0 : 0.08), -0.26]]);
  MANE.forEach((p, i) => rig.chain('haar' + i, 'hips', p, { hair: true, stiff: 0.06, gravity: 7, drag: 3, pad: 0.05, radial: [0, 0, -1], ...(i ? { side: 'haar' + (i - 1) } : {}) }));
  const s = new Sculpt(rig, detail), form = { chest: 0.98, waist: 0.86, hip: 1.0, depth: 0.95, muscle: 0.3, gaunt: 0.4 }, core = trunk(s, form);

  // ---- Kleid: geflickter Rock, Mieder, darüber ein Wolltuch
  torso(s, DRESS, form); s.both(() => boot(s, HIDED, { shaft: 0.4, size: 1.12, sole: HIDED })); const rock = robeSkirt(s, rc, DRESS, { ...robe, folds: 6, depth: 0.22, nu: 28, nv: 6, hem: SALT, hemW: 0.06, wear: 0.1, rise: (a) => 0.04 * Math.sin(a * 3) }); s.patch(rock.fn, [0.05, 0.6], [[0.01, 0.5], [0.09, 0.52], [0.1, 0.72], [0.02, 0.7]], SHAWL, { skin: rock.skin, from: [0, 0.6, 0], lift: 0.014 });
  s.both((g) => { sleeve(s, DRESS, { r0: 0.076, r1: 0.056, to: g > 0 ? 0.82 : 0.9, bell: 0.03, puff: 0.12, folds: 1.4, cuff: SHAWL, cuffLen: 0.1, cuffR: 0.01 }); if (g > 0) sleeve(s, WOOL, { from: 0.68, to: 0.97, r0: 0.045, r1: 0.04 }); fist(s, fleshOf(FACE), { size: 1.35 }); });
  wrap(s, SHAWL, core, { t0: 0.32, t1: 1.02, az: [-1.3, 1.3], grow: 0.03, nu: 12, nv: 5, folds: 1.2, foldN: 5, hatch: 0.8, edge: WOOL, edgeW: 0.05 });
  // ---- Strick um die Hüfte, aufgeschossenes Ende rechts, Handglocke links
  for (const d of [0, 0.034]) rope(s, Array.from({ length: 13 }, (_, i): V3 => { const a = (i / 12) * 2 * PI; return [Math.sin(a) * (0.178 + d * 0.2), H + 0.07 - d + 0.02 * Math.sin(a + 1), Math.cos(a) * (0.158 + d * 0.2)]; }), 0.019, ['hips', 'spine'], ROPE, 22);
  s.keep(() => {
    s.at([-0.2, H - 0.09, 0.09], [0, PI / 2 + 0.6, 0.1], 1, () => coil(s, [0.085, 0.13], 0.018, 4, ROPE, 'hips', { depth: 0.1, loose: 0.1 })); s.at(BELT, [0, 0, 0], 1, () => handbell(s, 1.0, 'x_glocke')); s.at(WL, [0, 0, 0], 1, () => handbell(s, 1.35, 'x_handglocke'));
  });

  // ---- Umhang: am Saum steif und weiß, Kristalle an den Schultern
  const mt = mantleCloth(s, mc, CLOAK, { ...cloak, hem: SALT, hemW: 0.17, edge: SLATED, folds: 1.5, foldN: 5, nu: 26, nv: 10, wear: 0.16 }), sk = mt.skin as (x: number, y: number, z: number, u: number, v: number) => (string | number)[];
  // Salz ist in Zungen den Stoff hinaufgekrochen
  for (let i = 0; i < 9; i++) { const u = 0.05 + i * 0.112, top = 0.5 + 0.16 * noise3(i * 1.7, 2, 5), w = 0.026 + 0.014 * noise3(i, 7, 1); s.patch(mt.fn, [u, 0.78], [[u - w, 0.86], [u - w * 0.7, 0.72], [u - w * 0.45, lerp(top, 0.7, 0.4)], [u + w * 0.1, top], [u + w * 0.4, lerp(top, 0.7, 0.5)], [u + w, 0.76], [u + w * 0.9, 0.86]], SALT, { skin: sk, from: [0, H, 0], lift: 0.013 }); }
  for (const [u, v, k] of [[0.1, 0.8, 0.1], [0.3, 0.82, 0.14], [0.63, 0.8, 0.15], [0.86, 0.8, 0.11]] as const) { const p = mt.fn(u, v), l = Math.hypot(p[0], p[2]); salt(s, p, [p[0] / l, 0.35, p[2] / l], k, (() => { const w = sk(0, 0, 0, u, v); return () => w; })(), 3, u * 20); }
  s.keep(() => {
    for (const [x, z, k, y] of [[0.19, 0.03, 0.15, 0.035], [0.14, -0.08, 0.12, 0.05], [-0.23, -0.02, 0.1, 0.06]] as const) salt(s, [x, sh + y, z], [x * 1.6, 0.9, z], k, 'chest', 4, x * 30);
  });
  { const n = rig.at('neck'); s.cloth((u, v) => { const a = lerp(0.55, 2 * PI - 0.55, u), b = 0.5 - 0.5 * Math.cos(a), r = lerp(0.105, 0.185, v ** 0.8); return [Math.sin(a) * r * 1.1, n[1] - 0.03 + v * (0.06 + 0.11 * b), 0.02 + Math.cos(a) * r - 0.05 * b * v + 0.012 * Math.sin(a * 9) * v]; }, CLOAK, { skin: ['chest', 'neck'], nu: 18, nv: 3, from: [0, n[1], 0.02], thick: 0.018, hem: SALT, hemW: 0.2, crease: 60, wear: 0.08 }); rope(s, [[-0.17, n[1] - 0.03, 0.11], [-0.05, n[1] - 0.1, 0.17], [0.07, n[1] - 0.1, 0.165], [0.16, n[1] - 0.04, 0.12]], 0.016, 'chest', ROPE, 9); }

  // ---- Kopf: scharfes altes Gesicht, langes weißes Haar in Strähnen
  person(s, FACE); const hair = hairOf('#dcdbd0', '#f3f1e8'), dim = hairOf('#b9bbb0', '#dcdbd0'); hairShell(s, FACE, hair, { line: (a) => lerp(0.83, 0.32, Math.min(1, a / 1.3) ** 1.5) - 0.2 * Math.max(0, a - 1.7), grow: 0.07, n: 10, rib: 0.024, nu: 26, nv: 7 });
  for (const g of [1, -1]) for (const [a, y, l, r] of [[1.0, 0.8, 0.42, 0.085], [1.3, 0.66, 0.5, 0.12], [1.75, 0.6, 0.46, 0.12]] as const) { const L = l * (g > 0 ? 1 : 0.8), x = Math.sin(a) * g; tress(s, FACE, a > 1 ? hair : dim, [[a * 0.55 * g, 0.94, 0.05], [a * g, y, 0.1], [a * 1.05 * g, 0.36, 0.13]], r, { flat: 0.5, steps: 9, end: [[x * h * 0.52, hd[1] - L * 0.35, hd[2] + Math.cos(a) * h * 0.42 + 0.03], [x * h * 0.6 + 0.02 * g, hd[1] - L * 0.7, hd[2] + Math.cos(a) * h * 0.4 + 0.05], [x * h * 0.46, hd[1] - L, hd[2] + Math.cos(a) * h * 0.4 + 0.04]] }); }
  for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.062; tress(s, FACE, i % 2 ? dim : hair, [[PI + (i - 2) * 0.3, 0.9, 0.06], [PI + (i - 2) * 0.38, 0.55, 0.1]], 0.13, { flat: 0.55, steps: 8, end: [[x * 1.5, hd[1] - 0.02, hd[2] - h * 0.72], [x * 2, hd[1] - 0.24 - 0.04 * (i % 2), hd[2] - h * 0.95], [x * 2.2 + 0.03, hd[1] - 0.44 - 0.07 * (i % 3), hd[2] - h * 0.9]] }); }
  MANE.forEach((p, i) => lock(s, i === 1 ? dim : hair, [[p[0]![0] * 0.6, hd[1] + h * 0.1, hd[2] - h * 0.7], [p[0]![0] * 0.9, hd[1] - 0.35, -0.2], ...p], 0.1, { skin: ['head', 'chest', `haar${i}0`, `haar${i}1`, `haar${i}2`], flat: 0.45, steps: 10 }));
  gaze(s, [h * 0.155, hd[1] + h * 0.487, hd[2] + h * 0.41], [0.026, 0.015, 0.016], 'x_blick', PALE);

  // ---- Klöppel und Klang
  s.weapon('R', () => { clapper(s, 'wpnR'); rope(s, [[-0.045, -0.5, 0], [0, -0.53, 0.05], [0.045, -0.5, 0], [0, -0.47, -0.05], [-0.045, -0.5, 0]], 0.02, 'wpnR', ROPE, 9); /* nur ein Knoten: Ein starres loses Ende stand beim Schwung quer in der Luft */ });
  s.keep(() => {
    s.at([W[0], W[1], W[2] + CLAPPER], [0, 0, 0], 1, () => { for (let i = 0; i < 3; i++) { const R = 0.36 + i * 0.13; for (let j = 0; j < 3 - (i % 2); j++) { const a0 = j * (i % 2 ? PI : 2.1) + i, len = i % 2 ? 2.3 : 1.55, n = 9; s.tube(Array.from({ length: n }, (_, m): V3 => { const a = a0 + (len * m) / (n - 1); return [Math.sin(a) * R, Math.cos(a) * R, 0.02 * Math.sin(a * 3)]; }), (t) => 0.021 * Math.sin(PI * (0.06 + 0.88 * t)) + 0.002, TONE, { skin: 'x_klang' + i, seg: 5, steps: 10, noOcc: true, line: false }); } } });
    // ---- Phase 2: Salztürme und auffliegendes Haar
    for (const [i, list] of [[0, [[0, 0, 0.44, 0.5, 0], [0.09, -0.08, 0.3, 0.9, -0.3], [-0.05, 0.08, 0.27, 0.3, 0.6], [0.1, 0.07, 0.22, 1.1, 0.4]]], [1, [[0, 0, 0.32, -0.6, 0], [-0.08, -0.06, 0.24, -1.1, -0.4], [0.03, 0.08, 0.2, -0.2, 0.7]]], [2, [[0, 0, 0.5, 0.15, -0.55], [0.12, 0.01, 0.36, 0.5, -0.7], [-0.13, 0, 0.4, -0.4, -0.7]]], [3, [[0, 0, 0.32, -0.3, -1.0], [0.14, -0.05, 0.26, 0.2, -1.1]]]] as const) for (const [x, z, l, dx, dz] of list) salt(s, [GROW[i]![0] + x, GROW[i]![1], GROW[i]![2] + z], [dx, 1, dz], l, 'x_salz' + i, 2, i * 5 + l * 20);
  });
  for (let i = 0; i < 4; i++) { const g = i - 1.5, b: V3 = [g * 0.09, hd[1] + h * 0.8, hd[2] - h * 0.24], pts: V3[] = [b, [g * 0.17, hd[1] + h * 1.12, hd[2] - h * 0.62], [g * 0.24 + 0.05, hd[1] + h * 1.0, hd[2] - h * 1.15], [g * 0.32 + 0.1, hd[1] + h * 1.2, hd[2] - h * 1.55]]; for (const d of [0, 0.04]) s.tube(pts.map(([x, y, z], j): V3 => [x + d * j * 0.6, y - d * j * 0.5, z]), (t) => 0.036 * (0.45 + 0.55 * Math.sin(Math.min(1, t * 1.4) * PI * 0.6)) * (1 - t ** 2.4) + 0.002, d ? dim : hair, { skin: 'x_straehne' + i, seg: 5, steps: 8, flat: 0.5, noOcc: true, hatch: 0.03 }); }

  const TOUCH: V3[] = [[0, 0, CLAPPER], [0, -0.21, CLAPPER], [0, 0.21, CLAPPER], [0.21, 0, CLAPPER], [-0.21, 0, CLAPPER], [0, 0, CLAPPER + 0.34]], hang = hanging(70, 4), hang2 = hanging(120, 5), roll = rollWeapon(), p = new THREE.Vector3(), e = new THREE.Euler(), q = new THREE.Quaternion();
  const extra = (c: ExtraCtx) => {
    const S = c.S, ph = phases(c); live(c, { seed: 4.3, smile: -0.3, beam: -0.2, lids: 0.24, brows: -0.15, tilt: 0.5, gaze: 0.5 }); restHead(c, TOUCH); roll(c, [0, 1, 0.2]);
    const held = handBell(c.clip, c.act, c.u), shake = pealed(c.clip, c.act, c.u, c.t); p.copy(S.p[glocke]!); hang(c, glocke, p, 0.4, 0.05 * Math.sin(c.t * 1.9)); size(S, glocke, 1 - held, B.hips); p.copy(S.p[B.wpnL]!); if (held > 0.03) { hang2(c, hand, p, 0, shake * 0.35, shake); S.s[hand] = held; } else size(S, hand, 0, B.wpnL);
    // Klang: läuft in Ringen vom Klöppel weg; in der ersten Phase nur beim Schlagen
    const strike = (c.clip === 'channel' || c.clip === 'slam' || c.clip === 'sweep') && c.u > 1.02 ? Math.max(0, 1 - (c.u - 1.02) / 0.9) : 0, calm = change(c, 1.5, 0.5) * (c.clip === 'death' ? 1 - Math.min(1, c.u * 2) : 1); klang.forEach((b, i) => { S.p[b]!.copy(S.p[B.wpnR]!).add(p.set(0, 0, CLAPPER).applyQuaternion(S.q[B.wpnR]!)); S.q[b]!.copy(S.q[B.wpnR]!).multiply(q.setFromEuler(e.set(0.5 * Math.sin(c.t * 0.9 + i * 2), 0.5 * Math.cos(c.t * 0.7 + i * 2), c.t * (i % 2 ? -1.3 : 1)))); size(S, b, Math.max(calm * (0.85 + 0.13 * Math.sin(c.t * 3.1 - i * 1.1)), strike * (0.7 + (c.u - 1) * 0.7)), B.wpnR); });
    size(S, blick, lit(c.clip, c.u, c.t, 0.72 + 0.4 * ph.a), B.head); neu.forEach((b, i) => { const k = change(c, 1.25 + i * 0.13, 0.4); size(S, b, k * (1 + 0.14 * Math.sin(k * PI)), B.chest); }); gust.forEach((b, i) => { const k = change(c, 1.5 + i * 0.05, 0.5) * (c.clip === 'death' ? 1 - 0.7 * Math.min(1, c.u) : 1); if (k > 0.03) S.q[b]!.multiply(q.setFromEuler(e.set(0.16 * Math.sin(c.t * 2.3 + i), 0.24 * Math.sin(c.t * 1.7 + i * 1.4), 0.1 * Math.sin(c.t * 2.9 + i)))); size(S, b, k, B.head); });
  };
  // Ruhe: Der Klöppel zieht sie zur Seite; sie lauscht mit der Hand am Ohr oder stößt die kleine Glocke am Gürtel an
  const life = (c: ExtraCtx) => {
    const P = c.P, t = c.t; if (c.clip) return; const w = Math.min(1, c.speed * 3), b = Math.sin(t * 1.7); P[C.chest]! += -0.03 * b; P[C.R + 1]! += 0.012 * b + 0.08 * w; P[C.head]! += 0.03 * Math.sin(t * 1.7 - 0.9); P[C.head + 1]! += 0.1 * Math.sin(t * 0.5) * (1 - w); P[C.hip]! -= 0.02 * Math.sin(t * 0.8) * (1 - w); P[C.spine]! += 0.05 * w; P[C.dR + 1]! += 0.2 * w;
    const g = gesture(c, 5, 2.8), k = g.k; if (g.n % 2) { P[C.L]! -= 0.06 * k; P[C.L + 1]! += 0.86 * k; P[C.L + 2]! -= 0.06 * k; P[C.dL + 1]! += 0.8 * k; P[C.head + 1]! += 0.45 * k; P[C.head + 2]! += 0.26 * k; P[C.head]! -= 0.1 * k; } else { P[C.L]! -= 0.12 * k; P[C.L + 1]! -= (0.18 + 0.06 * Math.sin(g.u * 26)) * k; P[C.L + 2]! -= 0.2 * k; P[C.head]! += 0.24 * k; P[C.head + 1]! += 0.4 * k; }
  };
  gripHand(s, 'R', { c: '#ecd6c6', stipple: true, noise: 0.05 }, 1.15); // Töne der Modelldatei
  return {
    key: 'fog_ringer', geometry: s.finish(), rig, style: 'maul', height: 2.2, size: 1.1, bound: 3.2, tip: [0, 0, CLAPPER + 0.1], extra, life, clips: RINGER_CLIPS, moves: RINGER_MOVES, dissolve: '#d5efe8', wind: 1.4, opts: { handL: 'up', grip2: 0.26, wide: 0.02, toeOut: 0.2 },
    stance: { hip: [0.03, -0.09, 0], hipR: [0.1, -0.12, 0.05], spine: [0.26, 0.04, 0.02], chest: [0.22, 0.06, -0.06], head: [-0.56, 0.06, 0.04], R: [-0.36, -0.68, 0.42], dR: [-0.24, -0.72, 0.66], L: [0.26, -0.44, 0.46], dL: [-0.4, 0.3, 0.8], two: 0, fR: [-0.03, 0, -0.12], fL: [0.03, 0, 0.14] },
    gait: { swing: 0.12, swingR: 0.04, sway: 1.3, bob: 1, stride: 0.86, lean: 0.9, limp: 0.25 },
  };
}

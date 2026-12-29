/** Sigrun, die Aufseherin: hochgewachsen im langen Ledermantel, die Eisenmaske auf die Stirn geschoben, um Schulter und Brust geschmiedete Glieder. Rechts die Peitsche aus Kettengliedern mit dem glühenden Endstück, links der Taktstock. In der zweiten Phase klappt die Maske herunter, und die ganze Kette wird heiß. */
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt } from '../core/sculpt';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { boot, cloth, fist, foreFrame, glow, hairCap, leather, lock, metal } from '../parts/body';
import { visage, type FaceOpt } from '../parts/face';
import { chainSkin, pauldron, skirtChains } from '../parts/gear';
import { gesture } from './bosses_gesture';
import { PI, lerp, pose, tuck, type Fn } from './bosses_b_parts';
import { braid, sleeve, trouser } from './npcs_parts';
import { Strand, change, drawTrunk, link, ramp, raw, ring, store, trunkOf, wisp, type Row } from './wardens_b_kit';
import { SIGRUN, FORGE_CLIPS, FORGE_MOVES, STILL, whipAt, whipGrip } from './wardens_b_forge_clips';

const COAT = leather('#70594c', '#55443e', { ...raw, noise: 0.28 }), COATL = leather('#a5836a', '#8a6a54', raw), COATD = leather('#46373c', '#382d34', raw), SHIRT = cloth('#b5a68c', '#94866e', raw), PANTS = cloth('#5c5560', '#494350', raw), STEEL = metal('#8d929b', '#666b76', { ...raw, metal: 0.45 }), STEELD = metal('#575a66', '#3f424e', { ...raw, metal: 0.35 }), BRASS = metal('#b38c4e', '#86683c', { ...raw, metal: 0.5 }), HIDE = leather('#8f6440', '#6b4a34', raw);
const HAIR = cloth('#d3c39a', '#b09d76', { raw: true, noise: 0.12 }), HOT = glow('#ff8a2c', 0.9, '#ffc062'), CORE = glow('#ffd08a', 0.95), HEAT = glow('#ff7a22', 0.8), SMOKE = { c: '#8d8792', c2: '#b0abb0', raw: true, noise: 0.05, ao: false, glow: 0.12 };
const FACE: FaceOpt = { tone: '#cf9f84', deep: '#7e554c', warm: '#cf8068', iris: '#5a6a78', nose: [1.2, 0.85, 0.5], brow: cloth('#a58c5c'), browW: 1.2, browTilt: 0.9, lids: 0.45, age: 0.45, jaw: 1.1, cheek: 1.4, gaunt: 0.45, smile: -0.7, lips: '#a0625a', stubble: 0.35, lit: 1.4 };
/** Glieder der Peitsche */ export const LINKS = 17, GAP = 0.155;
const GRIP = 0.36;

export function forgeWarden(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.51, legL: 0.5, ankle: 0.1, foot: 0.18, hipW: 0.12, spine: 0.18, chest: 0.24, shW: 0.255, shH: 0.22, neckH: 0.27, neck: 0.09, armU: 0.39, armL: 0.38, head: 0.27 })); rig.pos[3 * 3 + 2] = 0.01; rig.pos[4 * 3 + 2] = 0.04;
  const H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), h = rig.body.head, Y = (t: number) => H + (sh - H) * t, HC: V3 = [0, hd[1] + h * 0.5, hd[2]];
  const coat = { y0: Y(0.18), y1: 0.17, r0: [0.24, 0.21] as [number, number], r1: [0.58, 0.6] as [number, number], az: [0.42, 2 * PI - 0.42] as [number, number], n: 8, segs: 3, name: 'mantel' }, cn = skirtChains(rig, { ...coat, stiff: 0.06, gravity: 8, drag: 3, pad: 0.14 });
  const ZP: V3[] = [[0.03, HC[1] - 0.02, hd[2] - 0.15], [0.09, sh - 0.02, -0.25], [0.13, sh - 0.3, -0.3], [0.14, sh - 0.58, -0.3]]; rig.chain('zopf', 'head', ZP, { hair: true, stiff: 0.015, gravity: 14, drag: 4, pad: 0.06, radial: [0.2, 0, -1], lift: 0.9 });
  const W = rig.at('wpnR'), C0: V3 = [W[0], W[1], W[2] + GRIP], cold = Array.from({ length: LINKS }, (_, i) => rig.bone('x_glied' + i, 'chest', [C0[0], C0[1], C0[2] + i * GAP])), hot = Array.from({ length: LINKS - 1 }, (_, i) => rig.bone('x_glut' + i, 'chest', [C0[0], C0[1], C0[2] + i * GAP])), PIV: V3 = [0, HC[1] + h * 0.16, HC[2] + h * 0.02], maske = rig.bone('x_maske', 'head', PIV), augen = rig.bone('x_augen', 'x_maske', PIV), dampf = [0, 1, 2].map((i) => rig.bone('x_qualm' + i, 'chest', [[0.24, sh + 0.12, -0.05], [-0.2, sh + 0.1, -0.12], [0.02, sh + 0.05, -0.2]][i] as V3));
  const s = new Sculpt(rig, detail), mid: V3 = [0, Y(0.5), 0];

  // ---- Leib: aufrecht, breite Schultern, Hemd unter dem Mantel
  const T: Row[] = [[-0.2, 0.19, 0.16, 0.18], [0, 0.225, 0.18, 0.2], [0.24, 0.185, 0.155, 0.155], [0.45, 0.205, 0.18, 0.17], [0.66, 0.25, 0.215, 0.2], [0.88, 0.27, 0.165, 0.19], [1.0, 0.2, 0.12, 0.155], [1.1, 0.115, 0.1, 0.11]], trunk = trunkOf(Y, T);
  drawTrunk(s, Y, T, SHIRT, 0.24);
  s.plate((u, v) => trunk(lerp(-0.72, 0.72, u), lerp(0.62, 0.2, v), 0.016), HIDE, { skin: ['chest', 'spine'], trimPaint: COATD, nu: 8, nv: 4, trim: 0.07, from: mid, thick: 0.016, studs: 5, studPaint: BRASS }); // Mieder
  s.seam((u, v) => trunk(lerp(-0.2, 0.2, u), lerp(0.6, 0.22, v), 0.03), [[0.1, 0], [0.9, 0.2], [0.1, 0.4], [0.9, 0.6], [0.1, 0.8], [0.9, 1]], 0.006, { skin: ['chest', 'spine'], from: mid });

  // ---- Mantel: vorn offen, breite helle Aufschläge, bis zu den Knöcheln
  const open = (v: number) => lerp(0.36, 0.7, v), shell: Fn = (u, v) => trunk(lerp(open(v), 2 * PI - open(v), u), lerp(1.04, 0.14, v), 0.032);
  s.cloth(shell, COAT, { skin: ['chest', 'spine', 'hips'], nu: 20, nv: 6, from: mid, thick: 0.026, crease: 55, hatch: 0.1, shade: (u, v) => 1 + 0.1 * Math.sin(u * 26) * v });
  s.both(() => s.cloth((u, v) => { const a = open(v) - 0.05 + u * lerp(0.2, 0.62, Math.sin(Math.min(1, v * 1.25) * PI) ** 0.8), q = trunk(a, lerp(1.04, 0.3, v), 0.055 + 0.03 * u); return [q[0], q[1], q[2] + 0.02 * (1 - u)]; }, COATL, { skin: ['chest', 'spine'], nu: 4, nv: 7, from: mid, thick: 0.02, crease: 50, edge: COATD, edgeW: 0.1, hatch: 0.4 }));
  const ck = chainSkin(rig, cn) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[], tail: Fn = (u, v) => { const a = lerp(coat.az[0] + 0.12 * (1 - v), coat.az[1] - 0.12 * (1 - v), u), f = 1 + 0.08 * v * (Math.sin(a * 7) * 0.6 + Math.sin(a * 4.4 + 1) * 0.4), k = v ** 0.85; return [Math.sin(a) * lerp(coat.r0[0], coat.r1[0], k) * f, lerp(coat.y0, coat.y1, v) + 0.03 * Math.sin(a * 2) * v, Math.cos(a) * lerp(coat.r0[1], coat.r1[1], k) * f - 0.05 * v * v * (0.5 - 0.5 * Math.cos(a))]; };
  s.cloth(tail, COAT, { skin: ck, nu: 26, nv: 8, from: [0, 0.7, 0], thick: 0.026, crease: 60, edge: COATL, edgeW: 0.045, hem: COATD, hemW: 0.07, hatch: 0.05, shade: (u, v) => 1 + 0.24 * v * Math.sin(lerp(coat.az[0], coat.az[1], u) * 7) });
  for (const [v, w] of [[0.8, 0.02], [0.86, 0.012]] as const) s.cloth((u, t) => { const q = tail(lerp(0.05, 0.95, u), v + t * w); return [q[0] * 1.02, q[1], q[2] * 1.02]; }, COATL, { skin: (_x, _y, _z, u, t) => ck(0, 0, 0, lerp(0.05, 0.95, u), v + t * w), nu: 24, nv: 1, from: [0, 0.4, 0], thick: 0.005, noOcc: true, line: false });
  // Stehkragen, hinten hoch
  s.cloth((u, v) => { const a = lerp(0.55, 2 * PI - 0.55, u), b = 0.5 - 0.5 * Math.cos(a), r = lerp(0.12, 0.215, v ** 0.8); return [Math.sin(a) * r * 1.05, sh + 0.08 + v * (0.14 + 0.12 * b), 0.01 + Math.cos(a) * r - 0.03 * b * v]; }, COAT, { skin: ['chest', 'neck'], nu: 14, nv: 3, from: [0, sh + 0.05, 0.02], thick: 0.024, hem: COATL, hemW: 0.18, crease: 50 });
  ring(s, [0, Y(0.2), 0], [[-0.045, 0.22], [-0.035, 0.252], [0.035, 0.25], [0.045, 0.22]], COATD, ['hips', 'spine'], { seg: 16, k: 0.88 }); s.plate((u, v) => [(u - 0.5) * 0.13, Y(0.2) + (0.5 - v) * 0.12, 0.236 - (u - 0.5) ** 2 * 0.1], BRASS, { skin: ['hips', 'spine'], nu: 2, nv: 2, trim: 0.22, from: [0, H, 0], thick: 0.02 });
  s.at([0.25, Y(0.08), 0.12], [0.05, 0.9, -0.1], 1, () => { s.tube(Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * 2 * PI; return [Math.sin(a) * 0.055, Math.cos(a) * 0.055, 0]; }), 0.009, BRASS, { skin: 'hips', seg: 4, steps: 9, caps: false, noOcc: true }); for (const [x, l] of [[-0.03, 0.17], [0.0, 0.21], [0.035, 0.15]] as const) { s.tube([[x * 0.6, -0.05, 0.004], [x, -0.06 - l * 0.8, 0.008]], 0.01, STEEL, { skin: 'hips', seg: 4, steps: 1, noOcc: true }); s.plate((u, v) => [x + (u - 0.3) * 0.045, -0.06 - l * (0.72 + 0.3 * v), 0.008], STEEL, { skin: 'hips', nu: 2, nv: 1, side: 1, thick: 0.01, inner: true, trim: 0.2, noOcc: true }); } }); // Schlüsselbund

  // ---- Schultern: links geschichtete Eisenkachel, rechts liegen Kettenglieder quer über Schulter und Brust
  pauldron(s, STEELD, { trim: STEEL, size: 1.62, layers: 3, flare: 0.3, cap: STEEL });
  { const n = 15; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, at = (b: number): V3 => { const sb = Math.sin(b), t = 0.62 - 0.42 * sb, q = trunk(b, Math.min(1.03, t), 0.09); return [q[0] - 0.05 * Math.max(0, -sb), q[1] + Math.max(0, -sb) ** 3 * 0.13, q[2]]; }, p = at(a), p1 = at(a + 0.1), d: V3 = [p1[0] - p[0], p1[1] - p[1], p1[2] - p[2]];
    s.at(p, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...d).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), (i % 2) * 1.35 + a)), 1, () => link(s, [0, 0, 0], 0.052, 0.088, 0.02, i % 2 ? STEEL : STEELD, ['chest', 'spine'], 0)); } }

  // ---- Beine
  s.both(() => { trouser(s, PANTS, { r: 1.12, baggy: 0.1, to: 0.7 }); boot(s, COATD, { size: 1.5, shaft: 0.86, sole: STEELD, toe: 0.02, cuff: HIDE }); const a = rig.at('shinL'); for (const y of [-0.16, -0.3]) ring(s, [a[0], a[1] + y, -0.008], [[-0.02, 0.085], [-0.014, 0.108], [0.014, 0.108], [0.02, 0.085]], HIDE, 'shinL', { seg: 8, k: 1.05 }); });

  // ---- Arme: Lederärmel, lange Schmiedehandschuhe mit Stulpe
  s.both((sd) => { sleeve(s, COAT, { r0: 0.112, r1: 0.082, to: 0.8, puff: 0.12, folds: 1.3, lining: COATD }); fist(s, HIDE, { size: 1.65 }); foreFrame(s, () => { const L = rig.body.armL; s.loft([[-0.28, 0.062], [-0.3, 0.1], [-0.62, 0.082], [-0.9, 0.062], [-0.98, 0.066], [-1.0, 0.05]].map(([t, r]) => ({ p: [0, L * t!, 0] as V3, r: [r!, r! * 1.05] as [number, number] })), HIDE, { skin: 'foreL', seg: 10, crease: 45, hatch: 0.1 }); s.loft([[-0.27, 0.07], [-0.28, 0.106], [-0.34, 0.106], [-0.35, 0.07]].map(([t, r]) => ({ p: [0, L * t!, 0] as V3, r: r! })), sd > 0 ? COATL : BRASS, { skin: 'foreL', seg: 10, crease: 30, noOcc: true }); }); });

  // ---- Kopf: straff zurückgekämmt, langer heller Zopf
  visage(s, FACE); hairCap(s, HAIR, { r: 1.05, front: 0.12, back: 0.8 }); s.both(() => { for (const [x, y, z] of [[0.3, 0.76, 0.18], [0.36, 0.56, 0.06], [0.36, 0.36, -0.02]] as const) lock(s, HAIR, [[x * h, hd[1] + y * h, HC[2] + z * h], [x * h * 1.12, hd[1] + (y + 0.02) * h, HC[2] + (z - 0.24) * h], [0.05 * h, hd[1] + 0.44 * h, HC[2] - 0.5 * h]], 0.04, { steps: 5, flat: 0.5 }); });
  const zk = chainSkin(rig, ['zopf']) as typeof ck; braid(s, HAIR, ZP, 0.055, (_x, y) => zk(0, 0, 0, 0.5, Math.min(1, Math.max(0, (ZP[0]![1] - y) / (ZP[0]![1] - ZP[3]![1])))), { n: 9, tie: BRASS, tail: 0.12 });
  // Eisenmaske, gezeichnet wie heruntergeklappt; das Gelenk sitzt über den Ohren
  const mk = { skin: 'x_maske', noOcc: true } as const, my = HC[1], mask: Fn = (u, v) => { const x = u * 2 - 1, y = lerp(0.52, -0.62, v), w = v > 0.6 ? 1 - 0.42 * ((v - 0.6) / 0.4) ** 1.4 : 1 - 0.12 * (1 - v / 0.6), a = x * 1.35 * w, k = 0.52 + 0.05 * Math.exp(-((x / 0.22) ** 2)); return [Math.sin(a) * h * 0.5, my + y * h, HC[2] + Math.cos(a) * h * (k + 0.08) + 0.012]; }, mf: V3 = [0, my, HC[2]];
  s.plate(mask, STEEL, { ...mk, trimPaint: STEELD, nu: 12, nv: 9, trim: 0.06, from: mf, thick: 0.024, raise: 0.006, inner: true, studs: 8, studPaint: BRASS, ridge: (u, v) => 0.028 * Math.exp(-(((u - 0.5) / 0.05) ** 2)) * Math.min(1, v * 3) + 0.026 * Math.exp(-(((v - 0.33) / 0.05) ** 2)) });
  s.both(() => { s.tube([0.6, 0.68, 0.76, 0.84].map((u, i): V3 => { const q = mask(u, 0.42 - 0.015 * i); return [q[0], q[1], q[2] + 0.027]; }), 0.018, { c: '#17131c', noise: 0, ao: false }, { ...mk, seg: 5, steps: 5, flat: 0.8, line: false }); s.tube([0.61, 0.68, 0.76, 0.83].map((u, i): V3 => { const q = mask(u, 0.42 - 0.015 * i); return [q[0], q[1], q[2] + 0.036]; }), 0.0145, HOT, { skin: 'x_augen', noOcc: true, seg: 5, steps: 5, line: false }); for (let i = 0; i < 3; i++) { const q = mask(0.6 + i * 0.045, 0.74 + i * 0.0); s.tube([[q[0], q[1] + 0.03, q[2] + 0.03], [q[0], q[1] - 0.03, q[2] + 0.03]], 0.008, { c: '#17131c', noise: 0, ao: false }, { ...mk, seg: 4, steps: 1, line: false }); }
    s.ball([h * 0.49, PIV[1], PIV[2]], [0.022, 0.044, 0.044], BRASS, { ...mk, seg: 8, rows: 4 }); s.tube([[h * 0.47, PIV[1], PIV[2]], [h * 0.47, my + 0.1 * h, HC[2] + h * 0.22]], 0.016, STEELD, { ...mk, seg: 5, steps: 2 }); });
  s.tube(Array.from({ length: 15 }, (_, i): V3 => { const a = (i / 14) * 2 * PI; return [Math.sin(a) * h * 0.46, PIV[1] + 0.02, HC[2] - 0.0 + Math.cos(a) * h * 0.53]; }), 0.016, COATD, { skin: 'head', seg: 5, steps: 16, caps: false, noOcc: true, flat: 1.6 });

  // ---- Peitsche: Griff, siebzehn Glieder, am Ende ein glühendes Gewicht. Die heiße Fassung liegt auf eigenen Knochen
  s.weapon('R', (k) => { const o = { skin: k, noOcc: true } as const; s.loft([[-0.2, 0.03], [-0.19, 0.05], [-0.14, 0.05], [-0.12, 0.034], [0.0, 0.038], [0.13, 0.034], [0.15, 0.052], [0.19, 0.052], [0.22, 0.03], [0.32, 0.026]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), HIDE, { ...o, seg: 8, caps: true, crease: 32, hatch: 1.4 }); for (const y of [0.17, -0.165]) s.loft([[-0.02, 0.05], [-0.015, 0.058], [0.015, 0.058], [0.02, 0.05]].map(([d, r]) => ({ p: [0, y + d!, 0] as V3, r: r! })), BRASS, { ...o, seg: 8, crease: 30 }); });
  s.keep(() => {
    const weight = (p: V3, sk: string) => { s.loft([[-0.1, 0.03], [-0.06, 0.07], [0.05, 0.105], [0.12, 0.09], [0.2, 0.012]].map(([z, r]) => ({ p: [p[0], p[1], p[2] + z!] as V3, r: r! })), HOT, { skin: sk, seg: 7, caps: true, crease: 18, noOcc: true, line: false }); s.loft([[-0.11, 0.032], [-0.1, 0.05], [-0.03, 0.09], [-0.02, 0.07]].map(([z, r]) => ({ p: [p[0], p[1], p[2] + z!] as V3, r: r! })), STEELD, { skin: sk, seg: 7, crease: 20, noOcc: true, caps: 'start' }); for (let i = 0; i < 4; i++) { const a = i * PI * 0.5 + 0.4, x = Math.cos(a), y = Math.sin(a); s.horn([[p[0] + x * 0.07, p[1] + y * 0.07, p[2] + 0.02], [p[0] + x * 0.12, p[1] + y * 0.12, p[2] + 0.07], [p[0] + x * 0.17, p[1] + y * 0.17, p[2] + 0.13]], 0.032, STEELD, { skin: sk, seg: 5, steps: 3, noOcc: true }); } s.ball([p[0], p[1], p[2] + 0.07], [0.06, 0.06, 0.07], CORE, { skin: sk, seg: 6, rows: 4, noOcc: true, line: false }); };
    for (let i = 0; i < LINKS; i++) { const p: V3 = [C0[0], C0[1], C0[2] + i * GAP], w = 1 + 0.25 * (i / LINKS); if (i === LINKS - 1) weight(p, 'x_glied' + i); else { link(s, p, 0.05 * w, 0.098 * w, 0.0205 * w, i % 2 ? STEEL : STEELD, 'x_glied' + i, i % 2 ? PI / 2 : 0); link(s, p, 0.05 * w, 0.098 * w, 0.0225 * w, i % 3 ? HEAT : HOT, 'x_glut' + i, i % 2 ? PI / 2 : 0); } }
  });
  // Taktstock: Eisenstab mit Messinghammer an der Spitze
  s.weapon('L', (k) => { const o = { skin: k, noOcc: true } as const; s.tube([[0, -0.2, 0], [0, 0.2, 0], [0, 0.62, 0]], (t) => 0.026 - 0.008 * t, STEELD, { ...o, seg: 6, steps: 4 }); s.loft([[-0.1, 0.034], [-0.09, 0.04], [0.09, 0.038], [0.1, 0.03]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), HIDE, { ...o, seg: 7, crease: 30, hatch: 1.3 }); s.loft([[-0.11, 0.04], [-0.1, 0.056], [-0.03, 0.05], [0.03, 0.05], [0.1, 0.056], [0.11, 0.04]].map(([x, r]) => ({ p: [x!, 0.62, 0] as V3, r: r! })), BRASS, { ...o, seg: 8, caps: true, crease: 30 }); s.ball([0, -0.22, 0], 0.036, BRASS, { ...o, seg: 6, rows: 4 }); });
  s.keep(() => {
    dampf.forEach((_, i) => wisp(s, rig.at('x_qualm' + i), 0.5, 0.055, SMOKE, 'x_qualm' + i, i % 2 ? -1 : 1));
  });

  const whip = new Strand(cold, GAP, 0.05), mem = store(() => ({ heat: 0, down: 0 })), root = new THREE.Vector3(), z = new THREE.Vector3(), still = new THREE.Vector3(), out = Array.from({ length: 9 }, () => 0);
  const extra = (c: ExtraCtx) => {
    const S = c.S, m = mem(c.S), wp = S.p[B.wpnR]!, dead = c.clip === 'death'; z.set(0, 0, 1).applyQuaternion(S.q[B.wpnR]!); root.copy(wp).addScaledVector(z, GRIP - 0.03);
    // Bahn der Kette: erster Stützpunkt in Griffrichtung, die übrigen aus der Tafel des Clips; ohne Clip schleift sie am Boden nach
    const k = whipAt(c.clip, c.act, c.u, out), P = whip.P, grip = whipGrip(c.clip, c.u); P[0]!.copy(root); P[1]!.copy(root).addScaledVector(z, grip); P[2]!.set(out[0]!, out[1]!, out[2]!); P[3]!.set(out[3]!, out[4]!, out[5]!);
    if (k < 1) { const w = Math.min(1, c.speed * 2.5), sw = 0.05 * Math.sin(c.t * 1.3); still.set(lerp(STILL[0], -0.75, w) + sw, 0.05, lerp(STILL[2], -0.5, w)); P[2]!.lerp(still, 1 - k); still.set(lerp(STILL[3], -0.62, w) + sw, 0.05, lerp(STILL[5], -1.7, w)); P[3]!.lerp(still, 1 - k); P[1]!.y -= 0.3 * (1 - k); }
    // Im Schlag fast ohne Verzug: Die Spitze muss im Bild des Treffers am Ziel sein
    const fast = c.clip === '' ? 0 : c.clip === 'spin' ? 1 : k; whip.lay(S, false, c.t < 0.05 ? undefined : (i) => i < 1 ? 1 : 1 - Math.exp(-c.dt * lerp(240, lerp(9, 240, fast), i / LINKS)));
    // Hitze läuft vom Griff zur Spitze
    const T = c.act === 'phase' ? c.at : c.pt; m.heat = c.phase < 2 ? 0 : dead ? 1 - ramp(c.u, 0.2, 0.7) : ramp(T, 1.7, 2.5); for (let i = 0; i < hot.length; i++) { const on = m.heat * (LINKS + 2) > i + 1.5; S.p[hot[i]!]!.copy(S.p[cold[i]!]!); S.q[hot[i]!]!.copy(S.q[cold[i]!]!); S.s[hot[i]!] = on ? 1.0 + 0.03 * Math.sin(c.t * 9 - i) : 0.001; S.s[cold[i]!] = on ? 0.001 : 1; if (on) S.p[cold[i]!]!.copy(S.p[B.chest]!); else S.p[hot[i]!]!.copy(S.p[B.chest]!); }
    S.s[cold[LINKS - 1]!] = 1 + 0.12 * m.heat + 0.05 * Math.sin(c.t * 5);
    // Maske: auf der Stirn, klappt beim Phasenwechsel herunter und im Tod wieder auf
    const goal = c.phase < 2 ? 0 : dead ? 1 - ramp(c.u, 0.5, 0.62) : change(c, 1.12, 0.13); m.down = goal; const a = lerp(-1.42, 0, goal); pose(S, maske, 0, 0.05 * (1 - goal), 0.02 * (1 - goal), a, 0, 0.06 * (1 - goal)); S.follow(augen); if (goal < 0.9) tuck(S, augen, maske); else S.s[augen] = 1;
    for (let i = 0; i < dampf.length; i++) { const f = (c.t * (0.5 + 0.06 * i) + i * 0.37) % 1, q = Math.sin(f * PI) ** 0.7 * (dead ? 0 : m.heat); if (q < 0.05) { tuck(S, dampf[i]!, B.chest); continue; } pose(S, dampf[i]!, 0.05 * Math.sin(f * 4 + i), f * 0.4, -0.12 * f, -c.P[C.chest]! * 0.8, f * 2.2 + i, 0, q * (0.7 + 0.4 * f)); }
  };
  // Ruhe: Gewicht auf einem Bein, der Taktstock zählt mit
  const life = (c: ExtraCtx) => {
    const P = c.P, t = c.t; if (c.clip) return; const w = Math.min(1, c.speed * 3), b = Math.sin(t * 1.5), f = c.phase > 1 ? 1.7 : 1, beat = Math.max(0, Math.sin(t * PI * 0.8 * f)) ** 6 * (1 - w); P[C.chest]! += -0.03 * b; P[C.L + 1]! -= 0.07 * beat; P[C.dL + 1]! -= 0.5 * beat; P[C.head]! += 0.05 * beat; P[C.R + 1]! += 0.015 * b; P[C.hipR + 2]! += 0.02 * (1 - w);
    if (c.phase > 1) { const k = 1 - w, a = t * PI * 1.36, s = Math.sin(a), up = Math.max(0, s) ** 2; P[C.hip]! += 0.045 * Math.sin(a * 0.5) * k; P[C.hip + 1]! -= 0.05 * (1 - up) * k; P[C.hipR + 1]! += 0.06 * Math.sin(a * 0.5) * k; P[C.fL + 3]! -= 0.22 * up * k; P[C.L + 1]! += 0.16 * up * k; P[C.dL + 1]! += 0.4 * up * k; P[C.spine]! += 0.06; P[C.head]! += 0.07 * (1 - up) * k; P[C.R]! -= 0.08 * k; } // der ganze Leib geht im doppelten Takt mit, der Fuß klopft
    const g = gesture(c, 5.5, 2.4), q = g.k; if (g.n % 2) { P[C.R]! -= 0.12 * q; P[C.R + 1]! += (0.1 + 0.1 * Math.sin(g.u * 12)) * q; P[C.dR + 1]! += 0.5 * Math.sin(g.u * 12) * q; P[C.head + 1]! -= 0.35 * q; } // lässt die Kette über den Boden zucken
    else { P[C.L]! += 0.12 * q; P[C.L + 1]! += 0.42 * q; P[C.dL + 1]! += 0.9 * q; P[C.head + 1]! += 0.7 * Math.sin(g.u * PI * 1.6) * q; P[C.head]! -= 0.1 * q; } // zeigt mit dem Stock und zählt nach
  };
  return {
    key: 'forge_warden', geometry: s.finish(), rig, style: 'sword', height: 2.35, size: 1.05, bound: 3.4, tip: [0, 0, 2.2], extra, life, clips: FORGE_CLIPS, moves: FORGE_MOVES, dissolve: '#ffb060', wind: 1.1, opts: { wide: 0.05, toeOut: 0.2, reach: 0.34 },
    stance: SIGRUN,
    gait: { swing: 0.2, swingR: 0.06, sway: 0.9, bob: 0.8, stride: 1.05, lean: 0.8 },
  };
}

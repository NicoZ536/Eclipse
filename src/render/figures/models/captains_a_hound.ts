/** Rurik, der Hundeführer: hager und sehnig, bloße Arme voller Narben, um den Hals ein dichter Kragen aus schwarzem Hundefell mit hellen Spitzen. Am linken Unterarm trägt er den dicken Beißärmel, aus der Faust hängen drei Leinen mit leeren Halsbändern; rechts die lange Hetzleine am Stiel, mit der er zuschlägt. Am Gürtel baumelt das Halsband seines ersten Hundes, daran das Glied der Kette. In der zweiten Phase wirft er das Rückenfell ab, und der Kragen sträubt sich. */
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Skin } from '../core/sculpt';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { arm, armFrame, boot, cloth, fist, foreFrame, lock } from '../parts/body';
import { limbPaint, shapeOf, visage, type FaceOpt } from '../parts/face';
import { chainSkin, skirtChains } from '../parts/gear';
import { gripHand } from '../parts/grip';
import { gesture } from './bosses_gesture';
import { PI, lerp, pelt, type Fn } from './bosses_b_parts';
import { faceLine, trouser } from './npcs_parts';
import { Strand, change, cord, drawTrunk, ring, store, trunkOf, type Row } from './wardens_b_kit';
import { BONE, HIDE, HIDED, HIDEL, IRON, LINEN, ROPE, STEEL, WOOD, bell, raw, shed, shoulder, sunLink } from './captains_a_kit';
import { HOUND_CLIPS, HOUND_MOVES, crack } from './captains_a_hound_clips';

const VEST = cloth('#59664f', '#465140', raw), VESTL = cloth('#8b9373', undefined, raw), PANTS = cloth('#4d4542', '#3c3635', raw), FURD = cloth('#3d3a44', '#2c2a34', { ...raw, stipple: true }), FURL = cloth('#5a5560', '#ddd3bd', { raw: true, noise: 0.2 }), HAIR = cloth('#4a4650', '#aaa39c', { raw: true, noise: 0.2 }), SCARS = { c: '#e8c0a4', raw: true, noise: 0, ao: false, glow: 0.3 };
const FACE: FaceOpt = { tone: '#b98567', deep: '#6d463f', warm: '#c4745a', iris: '#8a7434', nose: [1.5, 0.9, 1.1], brow: HAIR, browW: 1.3, browTilt: 1, lids: 0.4, age: 0.9, jaw: 1.15, cheek: 1.7, gaunt: 1.2, long: 1.08, smile: -0.5, stubble: 0.7, lit: 1.42 }, SKIN = limbPaint(FACE);
/** Stiel und Glieder der Hetzleine */ const HILT = 0.6, LASH = 16, GAP = 0.145;

/** Leeres Halsband: Lederreif in der x-z-Ebene mit Stacheln */
function collar(s: Sculpt, c: V3, r: number, skin: Skin, spikes = 6) {
  ring(s, c, [[-0.028, r * 0.93], [-0.024, r * 1.08], [0.024, r * 1.08], [0.028, r * 0.93], [0.02, r * 0.9], [-0.02, r * 0.9], [-0.028, r * 0.93]], HIDE, skin, { seg: 12 });
  for (let i = 0; i < spikes; i++) { const a = ((i + 0.5) / spikes) * 2 * PI, x = Math.sin(a), z = Math.cos(a); s.horn([[c[0] + x * r, c[1], c[2] + z * r], [c[0] + x * (r + 0.075), c[1] + 0.004, c[2] + z * (r + 0.075)]], 0.022, STEEL, { skin, seg: 5, steps: 1, taper: 1, crease: 20, noOcc: true }); }
}

export function houndmaster(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.5, legL: 0.49, ankle: 0.1, foot: 0.21, hipW: 0.115, spine: 0.19, chest: 0.25, shW: 0.27, shH: 0.23, neckH: 0.28, neck: 0.09, armU: 0.42, armL: 0.42, head: 0.29 })); rig.pos[3 * 3 + 2] = 0.05; rig.pos[4 * 3 + 2] = 0.12;
  const H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), h = rig.body.head, Y = (t: number) => H + (sh - H) * t, mid: V3 = [0, Y(0.5), 0], sk: Skin = ['chest', 'spine', 'hips'];
  const coat = { y0: Y(0.1), y1: 0.62, r0: [0.215, 0.2] as [number, number], r1: [0.36, 0.38] as [number, number], az: [0.75, 2 * PI - 0.75] as [number, number], n: 6, segs: 2, name: 'schoss' }, cn = skirtChains(rig, { ...coat, stiff: 0.07, gravity: 8, drag: 3.5, pad: 0.05 });
  // Rückenfell: hängt an einem Knochen, der in der zweiten Phase davonfliegt
  const pf = rig.bone('x_fell', 'chest', [0, sh, -0.2]), FL: V3[][] = [-1, 0, 1].map((i) => [[i * 0.24, sh + 0.02, -0.22], [i * 0.27, sh - 0.4, -0.34], [i * 0.24, sh - 0.8, -0.4], [i * 0.15, sh - 1.14, -0.46]] as V3[]); FL.forEach((p, i) => rig.chain('fell' + i, 'x_fell', p, { stiff: 0.05, gravity: 9, drag: 3.4, pad: 0.07, radial: [0, 0, -1], ...(i ? { side: 'fell' + (i - 1) } : {}) }));
  // drei Leinen in der linken Faust
  const WL = rig.at('wpnL'); rig.bone('x_leinen', 'wpnL', WL); const LN: V3[][] = [[0.18, 0.2], [0.02, 0.34], [-0.12, 0.12]].map(([x, z]) => [0, 1, 2, 3, 4].map((k): V3 => [WL[0] + x! * (k / 4) ** 0.8, WL[1] - k * 0.2, WL[2] + z! * (k / 4) ** 0.8])); LN.forEach((p, i) => rig.chain('leine' + i, 'x_leinen', p, { stiff: 0.012, gravity: 11, drag: 2.2, pad: 0.04 }));
  const BD: V3 = [0.24, H + 0.02, 0.13]; rig.chain('band', 'hips', [BD, [BD[0] + 0.03, BD[1] - 0.12, BD[2] + 0.02], [BD[0] + 0.04, BD[1] - 0.42, BD[2] + 0.02]], { stiff: 0.05, gravity: 12, drag: 2.4, pad: 0.12 });
  const W = rig.at('wpnR'), L0: V3 = [0, 1.2, 0.8], lash = Array.from({ length: LASH }, (_, i) => rig.bone('x_schnur' + i, 'chest', [L0[0], L0[1], L0[2] + i * GAP])), mane = rig.bone('x_kragen', 'chest', [0, sh + 0.04, 0]);
  const s = new Sculpt(rig, detail);

  // ---- Leib: schmale Mitte, breite knochige Schultern; Weste aus Loden, vorn offen
  const T: Row[] = [[-0.2, 0.16, 0.13, 0.15], [0, 0.185, 0.15, 0.16], [0.22, 0.155, 0.125, 0.135], [0.45, 0.19, 0.165, 0.155], [0.7, 0.265, 0.205, 0.2], [0.88, 0.285, 0.17, 0.19], [1.0, 0.21, 0.12, 0.15], [1.1, 0.11, 0.1, 0.11]], trunk = trunkOf(Y, T);
  drawTrunk(s, Y, T, SKIN, 0.05); // darunter bloße Haut mit Rippen
  for (const m of [1, -1]) for (const t of [0.6, 0.5, 0.4]) s.crack((u, v) => trunk(u, v), [[m * 0.12, t + 0.05], [m * 0.4, t + 0.02], [m * 0.62, t - 0.03]], 0.013, { c: '#7a4c42', raw: true, noise: 0, ao: false }, { skin: sk, from: mid, lift: 0.006 });
  s.crack((u, v) => trunk(u, v), [[-0.3, 0.86], [-0.05, 0.72], [0.12, 0.56], [0.36, 0.46]], 0.02, SCARS, { skin: sk, from: mid, lift: 0.01 });
  const open = (v: number) => lerp(0.62, 0.5, v), shell: Fn = (u, v) => trunk(lerp(open(v), 2 * PI - open(v), u), lerp(0.99, 0.06, v), 0.03);
  s.cloth(shell, VEST, { skin: sk, nu: 18, nv: 6, from: mid, thick: 0.026, crease: 55, edge: VESTL, edgeW: 0.045, hatch: 0.1, shade: (u, v) => 1 + 0.12 * Math.sin(u * 26) * v });
  const ck = chainSkin(rig, cn), tail: Fn = (u, v) => { const a = lerp(coat.az[0], coat.az[1], u), f = 1 + 0.05 * v * Math.sin(a * 7); return [Math.sin(a) * lerp(coat.r0[0], coat.r1[0], v) * f, lerp(coat.y0, coat.y1, v) - 0.06 * v * Math.abs(Math.sin(a * 2.5)), Math.cos(a) * lerp(coat.r0[1], coat.r1[1], v) * f]; };
  s.cloth(tail, VEST, { skin: ck, nu: 20, nv: 4, from: [0, 0.8, 0], thick: 0.022, crease: 60, edge: VESTL, edgeW: 0.03, hem: HIDED, hemW: 0.14, wear: 0.1, hatch: 0.05, shade: (u, v) => 1 + 0.2 * v * Math.sin(lerp(coat.az[0], coat.az[1], u) * 7) });
  // Gurt mit großer Schnalle, Brustriemen, beinerne Hundepfeife an der Schnur
  ring(s, [0, Y(0.1), 0], [[-0.05, 0.19], [-0.042, 0.222], [0.042, 0.222], [0.05, 0.19]], HIDE, ['hips', 'spine'], { seg: 16, k: 0.86 }); s.plate((u, v) => [(u - 0.5) * 0.15 - 0.03, Y(0.1) + (0.5 - v) * 0.12, 0.2], STEEL, { skin: ['hips', 'spine'], nu: 2, nv: 2, trim: 0.24, from: [0, H, 0], thick: 0.02 });
  s.cloth((u, v) => { const a = lerp(-2.6, 0.95, v), t = 0.62 - 0.42 * Math.sin(a), g = 0.052; return trunk(a, Math.min(1.02, t) + (u - 0.5) * 0.12, g); }, HIDE, { skin: sk, nu: 2, nv: 12, from: mid, thick: 0.014, crease: 50, hatch: 1.4 });
  { const c = trunk(0.02, 0.6, 0.06); s.tube([[-0.12, Y(1.02), 0.13], [-0.08, Y(0.8), 0.2], c, [0.09, Y(0.8), 0.2], [0.12, Y(1.02), 0.13]], 0.012, ROPE, { skin: 'chest', seg: 4, steps: 8, noOcc: true }); s.at([c[0], c[1] - 0.05, c[2] + 0.02], [0.1, 0, 0.5], 1, () => { s.loft([[-0.12, 0.018], [-0.1, 0.032], [0.02, 0.034], [0.05, 0.026], [0.1, 0.02]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), BONE, { skin: 'chest', seg: 7, caps: true, crease: 40, noOcc: true }); ring(s, [0, 0.045, 0], [[-0.012, 0.03], [0, 0.04], [0.012, 0.03]], STEEL, 'chest', { seg: 7 }); }); }

  // ---- Kragen: dichtes Fell, hinten hoch, vorn auf der Brust offen
  s.loft([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => { const a = lerp(0.5, 2 * PI - 0.5, i / 12), b = 0.5 - 0.5 * Math.cos(a); return { p: [Math.sin(a) * 0.25, sh + 0.04 + 0.1 * b, Math.cos(a) * 0.19 - 0.005] as V3, r: 0.085 + 0.03 * b }; }), FURD, { skin: 'x_kragen', seg: 7, caps: true, crease: 70, hatch: 0.1 });
  pelt(s, FURD, FURL, { a0: 0.42, a1: 2 * PI - 0.42, r: [0.24, 0.19], y: sh + 0.11, rows: 3, n: 18, len: 0.26, w: 0.052, skin: 'x_kragen', step: [0.045, 0.07], rise: 0.12 });
  // Rückenfell mit Zotteln am Rand
  s.keep(() => {
    { const fk = chainSkin(rig, ['fell0', 'fell1', 'fell2'], false, 0.02) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[], f: Fn = (u, v) => { const x = u * 2 - 1, w = lerp(0.29, 0.2, v) * (1 + 0.14 * Math.sin(v * 11)), i = v * 3, y = sh + 0.02 - 1.16 * v; return [x * w, y, lerp(-0.22, -0.46, v ** 0.8) + 0.06 * x * x - 0.02 * Math.sin(i * 3)]; };
      s.cloth(f, FURD, { skin: fk, nu: 7, nv: 9, side: 1, thick: 0.03, crease: 70, wear: 0.12, hatch: 0.05, shade: (u) => 0.9 + 0.3 * Math.exp(-(((u - 0.5) / 0.14) ** 2)) });
      for (let j = 0; j < 6; j++) for (const [u, dx] of [[0.02, -1], [0.98, 1], [0.34, -0.3], [0.66, 0.3]] as const) { const v = 0.12 + j * 0.155, q = f(u, v), l = 0.17; lock(s, j % 2 ? FURL : FURD, [q, [q[0] + dx * l * 0.4, q[1] - l * 0.4, q[2] - 0.05], [q[0] + dx * l * 0.5, q[1] - l * 1.2, q[2] - 0.05]], 0.05, { skin: () => fk(0, 0, 0, u, v), steps: 3, flat: 0.5 }); } }
  });

  // ---- Arme: rechts bloß mit Riemen, links der gestopfte Beißärmel
  s.both(() => { arm(s, SKIN, { r: 1.42, muscle: 1.2 }); }); s.both((sd) => fist(s, sd > 0 ? HIDE : SKIN, { size: 1.7 }));
  s.right(() => shoulder(s, { k: 1.02, lames: 2, mark: true })); s.right(() => armFrame(s, () => { for (const t of [0.4, 0.62, 0.9]) s.loft([[-0.022, 0.058], [-0.018, 0.074], [0.018, 0.074], [0.022, 0.058]].map(([y, r]) => ({ p: [0, -t * 0.84 + y!, 0] as V3, r: r! })), HIDE, { skin: ['armL', 'foreL'], seg: 8, crease: 35, noOcc: true }); }));
  foreFrame(s, () => { const L = rig.body.armL; s.loft([[0.1, 0.075], [0.07, 0.118], [-0.04, 0.142], [-0.14, 0.132], [-0.24, 0.128], [-0.33, 0.108], [-0.36, 0.07]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: [r!, r! * 1.05] as [number, number], f: (a: number) => 1 + 0.05 * Math.sin(a * 5 + y! * 20) })), LINEN, { skin: 'foreL', seg: 11, caps: true, crease: 60, hatch: 0.6, shade: (a, v) => 0.95 + 0.12 * Math.sin(a * 5 + v * 9) });
    for (const y of [0.02, -0.09, -0.19, -0.29]) s.loft([[-0.016, 0.12], [-0.012, 0.15], [0.012, 0.15], [0.016, 0.12]].map(([d, r]) => ({ p: [0, y + d!, 0.012 * Math.sin(y * 30)] as V3, r: r! * (y < -0.25 ? 0.86 : y < 0.05 && y > -0.05 ? 1 : 0.97) })), HIDEL, { skin: 'foreL', seg: 10, crease: 30, noOcc: true });
    for (let i = 0; i < 5; i++) { const a = -0.5 + i * 0.34, r = 0.15; s.horn([[Math.cos(a) * r * 0.92, -0.14 - 0.02 * (i % 2), Math.sin(a) * r], [Math.cos(a) * (r + 0.03), -0.18, Math.sin(a) * (r + 0.02)], [Math.cos(a) * r, -0.23, Math.sin(a) * r]], 0.02, HIDED, { skin: 'foreL', seg: 4, steps: 2, noOcc: true }); } void L; });

  // ---- Beine: enge Hose, hohe geschnürte Gamaschen
  s.both(() => { trouser(s, PANTS, { r: 1.02, to: 0.66 }); boot(s, HIDED, { size: 1.45, shaft: 0.86, sole: IRON, cuff: HIDEL }); const a = rig.at('shinL'); for (let i = 0; i < 4; i++) { const y = a[1] - 0.12 - i * 0.085; s.loft([[-0.014, 0.075], [-0.01, 0.096 - i * 0.003], [0.01, 0.097 - i * 0.003], [0.014, 0.075]].map(([d, r]) => ({ p: [a[0], y + d! + 0.0, -0.006] as V3, r: [r!, r! * 1.06] as [number, number] })), ROPE, { skin: 'shinL', seg: 9, flat: true, crease: 35, noOcc: true }); } });

  // ---- Kopf: geschorene Seiten, grauer Kamm bis in den Nacken, zwei Zöpfe, Narbe über das linke Auge
  visage(s, FACE); const cy = hd[1] + h * 0.46;
  s.keep(() => {
    for (let i = 0; i < 9; i++) { const t = i / 8, a = lerp(0.95, -2.2, t), q = (r: number, x = 0): V3 => [x, cy + Math.cos(a) * 0.44 * h * r, hd[2] + Math.sin(a) * 0.4 * h * r], l = 0.17 + 0.07 * Math.sin(t * PI); for (const m of [1, -1]) { const b = q(0.96, m * 0.03), e = q(1); lock(s, i % 3 ? HAIR : FURL, [b, [m * 0.05, e[1] + Math.cos(a) * l * 0.6, e[2] + Math.sin(a) * l * 0.5 - 0.03], [m * 0.035, e[1] + Math.cos(a) * l - 0.03 * t, e[2] + Math.sin(a) * l - 0.1]], 0.05, { steps: 4, flat: 0.7, root: 0.8 }); } }
  });
  for (const m of [1, -1]) lock(s, HAIR, [[m * 0.05, cy - 0.12, hd[2] - 0.14], [m * 0.09, cy - 0.24, hd[2] - 0.24], [m * 0.12, cy - 0.46, hd[2] - 0.22]], 0.045, { steps: 5, flat: 0.8 });
  { const sp = shapeOf(FACE); faceLine(s, sp, [[0.62, 0.62], [0.42, 0.25], [0.36, -0.1], [0.5, -0.42]], 0.016, SCARS, 0.012); for (const x of [-0.3, 0, 0.3]) lock(s, HAIR, [[x * 0.1, hd[1] + h * 0.03, hd[2] + h * 0.42 - Math.abs(x) * 0.05], [x * 0.12, hd[1] - h * 0.18, hd[2] + h * 0.47], [x * 0.05, hd[1] - h * (0.42 - Math.abs(x) * 0.4), hd[2] + h * 0.44]], 0.035, { steps: 4, flat: 0.7 }); }
  s.both(() => ring(s, [h * 0.4, hd[1] + h * 0.34, hd[2] - 0.01], [[-0.018, 0.012], [0, 0.026], [0.018, 0.012]], STEEL, 'head', { seg: 6 }));

  // ---- Am Gürtel: das Halsband seines ersten Hundes und das Glied
  s.keep(() => {
    { const k: Skin = 'band1', c: V3 = [BD[0] + 0.05, BD[1] - 0.2, BD[2] + 0.02]; s.tube([BD, [BD[0] + 0.03, BD[1] - 0.12, BD[2] + 0.02]], 0.02, HIDE, { skin: ['band0', 'band1'], seg: 5, steps: 2 }); s.at(c, [1.45, 0, 0.12], 1, () => collar(s, [0, 0, 0], 0.115, k, 7)); s.at([c[0] + 0.02, c[1] - 0.27, c[2] + 0.03], [0, 0.35, 0.05], 1, () => sunLink(s, 0.09, 0.17, 0.034, k)); }
    // ---- Leinen
    LN.forEach((p, i) => { const k = chainSkin(rig, ['leine' + i], false, 0.02); s.cloth((u, v) => { const f = v * 4, j = Math.min(3, Math.floor(f)), t = f - j, a = p[j]!, b = p[j + 1]!; return [lerp(a[0], b[0], t) + (u - 0.5) * 0.05, lerp(a[1], b[1], t), lerp(a[2], b[2], t) + 0.012 * Math.sin(v * 9)]; }, i === 1 ? HIDEL : HIDE, { skin: k, nu: 3, nv: 9, side: 1, thick: 0.016, crease: 50, hatch: 0.1, noOcc: true }); const e = p[4]!; s.at([e[0], e[1] - 0.1, e[2]], [1.2, i * 1.3, 0.2], 1, () => collar(s, [0, 0, 0], 0.1, `leine${i}3`, 6)); });
    ring(s, [WL[0], WL[1], WL[2]], [[-0.06, 0.04], [-0.05, 0.062], [0.05, 0.062], [0.06, 0.04]], HIDEL, 'x_leinen', { seg: 7 });
  });
  // ---- Peitsche: beschlagener Stiel mit Eisendorn am Ende, schwere geflochtene Schnur
  s.weapon('R', (k) => { const o = { skin: k, noOcc: true } as const; s.tube([[0, -0.3, 0], [0, 0, 0], [0.004, HILT, 0]], (t) => 0.04 - 0.012 * t + 0.003 * Math.sin(t * 60), HIDE, { ...o, seg: 7, steps: 10, hatch: 1.2 }); for (const y of [-0.24, 0.14, 0.34, HILT - 0.03]) ring2(s, y, y < 0 ? 0.056 : 0.048, k); s.horn([[0, -0.28, 0], [0.02, -0.38, 0], [0.09, -0.46, 0]], 0.036, STEEL, { ...o, seg: 5, steps: 4, crease: 20 }); });
  s.keep(() => {
    cord(s, lash.map((_, i) => 'x_schnur' + i), L0, GAP, 0.027, WOOD); s.horn([[L0[0], L0[1], L0[2] + GAP * (LASH - 1)], [0.02, L0[1], L0[2] + GAP * LASH + 0.02]], 0.03, STEEL, { skin: 'x_schnur' + (LASH - 1), seg: 5, steps: 1, taper: 1, crease: 20, noOcc: true });
  });

  const strand = new Strand(lash, GAP, 0.03), z = new THREE.Vector3(), q = new THREE.Vector3(), P = strand.P, late = store(() => ({ on: false, p: [0, 1, 2, 3].map(() => new THREE.Vector3()) }));
  const extra = (c: ExtraCtx) => {
    const S = c.S, t = c.act === 'phase' ? c.at : c.pt; shed(S, pf, B.chest, c.phase, t, 0.95, [-0.6, 1, -1.6], 3);
    const up = change(c, 1.5, 0.4), puff = 1 + 0.12 * up + 0.05 * bell(c.clip === 'roar' ? c.u : 0, 0.8, 1.1, 1.8, 2.4); S.s[mane] = puff;
    // Schnur: hängt vom Stiel und schleift nach; im Schlag streckt sie sich in Stoßrichtung
    z.set(0, 0, 1).applyQuaternion(S.q[B.wpnR]!); P[0]!.copy(S.p[B.wpnR]!).addScaledVector(z, HILT - 0.02); const k = crack(c.act, c.clip, c.u), L = GAP * (LASH - 1); q.copy(z); q.y *= 0.5; q.normalize();
    const h0 = P[0]!, r = 1 - k, side = Math.sin(PI * k); // in Ruhe fällt sie vom Stiel und liegt hinter ihm am Boden; dazwischen schwingt sie außen herum, nie durch den Stiel zurück
    P[1]!.copy(h0).addScaledVector(z, 0.2 * r).addScaledVector(q, L * 0.34 * k); P[1]!.y -= r * 0.45 * h0.y; P[2]!.copy(h0).addScaledVector(q, L * 0.66 * k); P[2]!.y = lerp(0.08, P[2]!.y, k); P[2]!.x -= r * 0.2 + 0.7 * side; P[3]!.copy(h0).addScaledVector(q, L * 0.99 * k); P[3]!.x -= r * 0.45 + 1.1 * side; P[3]!.z -= r * 0.8; P[3]!.y = lerp(0.08, P[3]!.y, k); for (const i of [1, 2, 3]) P[i]!.y = Math.max(0.08, P[i]!.y);
    // Träge folgen nur die Stützpunkte der Kurve, die Glieder liegen stets genau darauf: So knickt am Boden nichts ein
    const l = late(S), f = l.on ? 1 - Math.exp(-c.dt * lerp(13, 55, k)) : 1; l.on = true; for (const i of [1, 2, 3]) { l.p[i]!.lerp(P[i]!, f); P[i]!.copy(l.p[i]!); } strand.lay(S, false);
  };
  // Ruhe: Schultern zucken, er lauscht wie ein Hund; ruckt an den Leinen oder hält die Pfeife an die Lippen
  const life = (c: ExtraCtx) => { if (c.clip) return; const p = c.P, t = c.t, w = Math.min(1, c.speed * 3), b = Math.sin(t * 1.9); p[C.chest]! -= 0.03 * b; p[C.R + 1]! += 0.014 * b; p[C.L + 1]! += 0.02 * b; p[C.spine]! += 0.08 * w; const g = gesture(c, 4.6, 1.9), k = g.k; if (!k) return;
    if (g.n % 2) { const a = Math.sin(g.u * 26) * (1 - g.u); p[C.L + 1]! += (0.2 + 0.1 * a) * k; p[C.L + 2]! += (0.12 - 0.12 * a) * k; p[C.head + 2]! += 0.28 * k; p[C.head + 1]! += 0.4 * k; p[C.chest + 1]! += 0.12 * k; } else { p[C.head]! -= 0.24 * k; p[C.head + 1]! += 0.6 * Math.sin(g.u * PI * 2) * k; p[C.head + 2]! += 0.12 * Math.sin(g.u * 19) * k; p[C.hip + 1]! -= 0.05 * k; } };
  gripHand(s, 'R', { c: '#e2c2a8', stipple: true, noise: 0.05 }, 1.27); gripHand(s, 'L', { c: '#e2c2a8', stipple: true, noise: 0.05 }, 1.27); // Töne der Modelldatei
  return {
    key: 'cap_houndmaster', geometry: s.finish(), rig, style: 'sword', height: 2.25, size: 1.08, bound: 3.4, tip: [0, 0, HILT + GAP * (LASH - 1)], extra, life, clips: HOUND_CLIPS, moves: HOUND_MOVES, dissolve: '#ffd58a', wind: 1, opts: { reach: HILT, wide: 0.05, toeOut: 0.2 },
    stance: { hip: [0, -0.13, 0], hipR: [0.1, -0.26, 0], spine: [0.2, 0.06, 0], chest: [0.12, 0.1, 0], head: [-0.3, 0.1, 0], R: [-0.46, -0.5, 0.36], dR: [-0.16, -0.12, 0.98], L: [0.34, -0.38, 0.56], dL: [0.1, 0.15, 1], fR: [-0.05, 0, -0.24], fL: [0.05, 0, 0.22] },
    gait: { swing: 0.2, swingR: 0.1, stride: 1.12, lean: 1.4, bob: 0.9 },
  };
  function ring2(k: Sculpt, y: number, r: number, bone: string) { k.loft([[-0.022, r * 0.8], [-0.016, r], [0.016, r], [0.022, r * 0.8]].map(([d, q]) => ({ p: [0, y + d!, 0] as V3, r: q! })), STEEL, { skin: bone, seg: 7, caps: true, crease: 30, noOcc: true }); }
}


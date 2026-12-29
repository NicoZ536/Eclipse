/** Selma, die Turmwache: hoch und schmal, auf dem Kopf ein Helm wie eine kleine Turmkrone, über der linken Schulter der lange grünspanfarbene Wachmantel. Ihre schwere Armbrust steht zum Zielen auf einem Dreibein; darauf sitzt das Fernrohr, das Kettenglied fasst seine Linse. In der zweiten Phase klappt das Visier herunter, das Rohr fährt aus, und ein zweites Bogenpaar schwenkt aus dem Schaft. */
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt } from '../core/sculpt';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { boot, cloth, fist, foreFrame, glow, hairCap, leather, lock, metal } from '../parts/body';
import { visage, type FaceOpt } from '../parts/face';
import { chainSkin, sunMark, skirtChains } from '../parts/gear';
import { gesture } from './bosses_gesture';
import { PI, lerp, pose, tuck, type Fn } from './bosses_b_parts';
import { braid, sleeve, trouser } from './npcs_parts';
import { DUTY, DUTYL, WORN, change, drawTrunk, duty, pointAt, ramp, raw, ring, rollWeapon, store, sunLink, trunkOf, type Row } from './captains_b_kit';
import { WATCHER_CLIPS, WATCHER_MOVES, boltOn, legsOut, stringAt } from './captains_b_watcher_clips';

const CLOAK = cloth('#5f9484', '#42705f', { ...raw, noise: 0.18 }), CLOAKL = cloth('#a9c9b6', undefined, raw), CLOAKD = cloth('#3a5f56', '#304f4a', raw), COAT = cloth('#a29cae', '#827d92', raw), COATD = cloth('#6b677c', '#565368', raw), HIDE = leather('#7a5f4c', '#5c483c', raw), HIDED = leather('#4c3e3a', '#3b312f', raw), WOOD = leather('#9b7352', '#77573f', { ...raw, noise: 0.35 }), STEEL = metal('#aab4be', '#828d9a', { ...raw, metal: 0.5 }), STEELD = metal('#6a7280', '#525967', { ...raw, metal: 0.4 }), BRASS = metal('#d0a65c', '#a27f45', { ...raw, metal: 0.5 }), BRASSD = metal('#8a6c42', '#6b5436', { ...raw, metal: 0.4 }), CORD: typeof WOOD = { c: '#e4dac0', raw: true, noise: 0.1, ao: false };
const HAIR = cloth('#bdb4b8', '#968d94', { raw: true, noise: 0.12 }), LENS = glow('#9fe0ff', 0.7, '#e2f7ff'), SLIT = glow('#ffd58a', 0.95), DARK = { c: '#17131c', noise: 0, ao: false };
const FACE: FaceOpt = { tone: '#d8b49c', deep: '#85605a', warm: '#c98a78', iris: '#6f8f9a', nose: [1.15, 0.8, 0.35], brow: cloth('#8a8088'), browW: 1.1, browTilt: 0.85, lids: 0.5, age: 0.55, jaw: 0.95, cheek: 1.45, gaunt: 0.55, long: 1.05, smile: -0.5, lips: '#a06a62', lit: 1.4 };
/** Mündung und Drehpunkt des Dreibeins vor der Faust, Länge der Beine, Weg der Sehne */ const TIP = 0.98, PIVOT = 0.52, LEG = 1.04, DRAW = 0.44;

export function capWatcher(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.53, legL: 0.52, ankle: 0.09, foot: 0.18, hipW: 0.11, spine: 0.17, chest: 0.22, shW: 0.215, shH: 0.21, neckH: 0.26, neck: 0.1, armU: 0.34, armL: 0.34, head: 0.27 })); rig.pos[3 * 3 + 2] = 0.0; rig.pos[4 * 3 + 2] = 0.03;
  const H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), h = rig.body.head, Y = (t: number) => H + (sh - H) * t, HC: V3 = [0, hd[1] + h * 0.5, hd[2]];
  const cloak = { y0: sh + 0.09, y1: 0.34, r0: [0.2, 0.15] as [number, number], r1: [0.6, 0.66] as [number, number], az: [0.62, PI + 0.75] as [number, number], n: 7, segs: 4, name: 'mantel', parent: 'chest' }, cn = skirtChains(rig, { ...cloak, stiff: 0.05, gravity: 7, drag: 3.2, pad: 0.05, lift: 0.9 });
  const rock = { y0: Y(0.12), y1: 0.62, r0: [0.205, 0.175] as [number, number], r1: [0.34, 0.32] as [number, number], az: [0.35, 2 * PI - 0.35] as [number, number], n: 6, segs: 2, name: 'rock' }, rn = skirtChains(rig, { ...rock, stiff: 0.09, gravity: 7, drag: 4, pad: 0.05 });
  const ZP: V3[] = [[0.02, hd[1] + h * 0.42, hd[2] - 0.15], [-0.06, sh - 0.02, -0.2], [-0.1, sh - 0.28, -0.24], [-0.1, sh - 0.54, -0.24]]; rig.chain('zopf', 'head', ZP, { hair: true, stiff: 0.015, gravity: 14, drag: 4, pad: 0.06, radial: [-0.2, 0, -1], lift: 0.9 });
  const W = rig.at('wpnR'), at3 = (y: number, up = 0, side = 0): V3 => [W[0] - side, W[1] + up, W[2] + y], beine = [0, 1, 2].map((i) => rig.bone('x_bein' + i, 'wpnR', at3(PIVOT, -0.08, (i - 1) * -0.03))), sehne = rig.bone('x_sehne', 'wpnR', at3(0.16, 0.05)), bolzen = rig.bone('x_bolzen', 'x_sehne', at3(0.16, 0.05)), tubus = rig.bone('x_tubus', 'wpnR', at3(0.34, 0.2)), flug = [1, -1].map((m, i) => rig.bone('x_flug' + i, 'wpnR', at3(0.72, 0.01, -m * 0.05))), PV: V3 = [0, HC[1] + h * 0.2, HC[2]], visier = rig.bone('x_visier', 'head', PV), kurbel = rig.bone('x_kurbel', 'wpnR', at3(-0.24, 0.0, 0.07));
  const s = new Sculpt(rig, detail), mid: V3 = [0, Y(0.5), 0];

  // ---- Leib: schmaler Waffenrock, Brustplatte des Dienstpanzers
  const T: Row[] = [[-0.2, 0.16, 0.14, 0.15], [0, 0.19, 0.155, 0.17], [0.24, 0.152, 0.13, 0.13], [0.45, 0.165, 0.15, 0.145], [0.68, 0.205, 0.18, 0.17], [0.88, 0.225, 0.145, 0.165], [1.0, 0.175, 0.105, 0.135], [1.1, 0.105, 0.09, 0.1]], trunk = trunkOf(Y, T); drawTrunk(s, Y, T, COAT, 0.24);
  duty(s, (u, v) => { const x = u * 2 - 1, k = v < 0.2 ? 0.66 + 1.7 * v : 1 - 0.38 * Math.max(0, v - 0.55); const q = trunk(x * 0.92 * k, lerp(0.99, 0.36, v), 0.026); return [q[0], q[1], q[2] + 0.03 * (1 - Math.abs(x)) ** 1.5]; }, 'chest', mid, { nu: 6, nv: 6, trim: 0.07, c: [0.5, 0.42], r: [0.17, 0.14] });
  for (const [a, b] of [[0.36, 0.28], [0.26, 0.18]] as const) s.plate((u, v) => { const x = u * 2 - 1, q = trunk(x * 0.95, lerp(a, b - 0.03, v) - 0.03 * (1 - Math.abs(x)), 0.022); return q; }, DUTY, { skin: ['spine', 'hips', 'chest'], trimPaint: DUTYL, nu: 7, nv: 1, trim: 0.16, from: mid, thick: 0.018, crease: 25 });
  const rk = chainSkin(rig, rn) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[], tail: Fn = (u, v) => { const a = lerp(rock.az[0], rock.az[1], u), f = 1 + 0.05 * v * Math.sin(a * 9), k = v ** 0.8; return [Math.sin(a) * lerp(rock.r0[0], rock.r1[0], k) * f, lerp(rock.y0, rock.y1, v), Math.cos(a) * lerp(rock.r0[1], rock.r1[1], k) * f]; };
  s.cloth(tail, COAT, { skin: rk, nu: 22, nv: 5, from: [0, 0.9, 0], thick: 0.02, crease: 60, edge: COATD, edgeW: 0.04, hem: COATD, hemW: 0.12, hatch: 0.05, shade: (u, v) => 1 + 0.18 * v * Math.sin(u * 50) });
  ring(s, [0, Y(0.14), 0], [[-0.035, 0.178], [-0.028, 0.208], [0.028, 0.206], [0.035, 0.178]], HIDED, ['hips', 'spine'], { seg: 14, k: 0.88 }); s.plate((u, v) => [(u - 0.5) * 0.1, Y(0.14) + (0.5 - v) * 0.09, 0.192], BRASS, { skin: ['hips', 'spine'], nu: 2, nv: 2, trim: 0.22, from: [0, H, 0], thick: 0.016 });
  for (const [a, w] of [[-1.05, 0.05], [-1.5, 0.045]] as const) { const q = trunk(a, 0.08, 0.05); s.loft([[-0.09, 0.8], [-0.07, 1], [0.05, 1], [0.06, 0.9], [0.075, 0.9]].map(([y, k]) => ({ p: [q[0], q[1] + y!, q[2]] as V3, r: [w * k!, w * 0.8 * k!] as [number, number], n: 4 })), HIDE, { skin: 'hips', seg: 8, flat: true, caps: true, crease: 30 }); }

  // ---- Köcher am Rücken rechts: fünf schwere Bolzen, grün befiedert
  s.keep(() => {
    s.at([-0.14, sh - 0.2, -0.24], [0.12, 0.1, 0.34], 1, () => { s.loft([[-0.34, 0.055], [-0.32, 0.075], [0.06, 0.09], [0.1, 0.1], [0.11, 0.085]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: [r!, r! * 0.8] as [number, number] })), HIDE, { skin: 'chest', seg: 9, flat: true, caps: true, crease: 35, noOcc: true }); for (const y of [-0.2, 0.0]) s.loft([[y - 0.02, 0.07], [y - 0.015, 0.092], [y + 0.015, 0.094], [y + 0.02, 0.07]].map(([d, r]) => ({ p: [0, d!, 0] as V3, r: [r!, r! * 0.82] as [number, number] })), BRASSD, { skin: 'chest', seg: 9, flat: true, crease: 30, noOcc: true });
      for (let i = 0; i < 5; i++) { const a = i * 1.26, x = Math.sin(a) * 0.045, z = Math.cos(a) * 0.035, l = 0.3 + 0.05 * (i % 2); s.tube([[x, 0.05, z], [x * 1.5, l, z * 1.5]], 0.014, WOOD, { skin: 'chest', seg: 4, steps: 1, noOcc: true }); for (const m of [0, 1]) s.plate((u, v) => { const w = (u - 0.5) * 0.09 * (1 - 0.5 * v); return m ? [x * 1.45 + w, l - 0.13 + v * 0.15, z * 1.45] : [x * 1.45, l - 0.13 + v * 0.15, z * 1.45 + w]; }, CLOAKL, { skin: 'chest', nu: 2, nv: 1, side: 1, thick: 0.007, inner: true, trim: 0.2, noOcc: true }); } });
  });

  // ---- Beine, Arme
  s.both((sd) => { trouser(s, COATD, { r: 0.98, baggy: 0.02, to: 0.6 }); boot(s, HIDED, { size: 1.42, shaft: 0.98, sole: STEELD, toe: 0.02, cuff: sd > 0 ? HIDE : CLOAKL }); const k = rig.at('shinL'); if (sd < 0) duty(s, (u, v) => { const a = (u * 2 - 1) * 1.05; return [k[0] + Math.sin(a) * 0.105, k[1] + 0.11 - v * 0.36, Math.cos(a) * (0.12 - 0.02 * v)]; }, 'shinL', [k[0], k[1], 0], { nu: 4, nv: 3, mark: false }); }); // Knieplatte rechts, auf ihr kniet sie
  s.both((sd) => { sleeve(s, COAT, { r0: 0.088, r1: 0.066, to: 0.82, puff: 0.16, folds: 1.2, lining: COATD }); fist(s, HIDE, { size: 1.5 }); foreFrame(s, () => { const L = rig.body.armL; s.loft([[-0.3, 0.05], [-0.33, 0.084], [-0.9, 0.056], [-0.95, 0.045]].map(([t, r]) => ({ p: [0, L * t!, 0] as V3, r: r! })), sd > 0 ? DUTY : HIDE, { skin: 'foreL', seg: 9, crease: 32 }); s.loft([[-0.29, 0.06], [-0.3, 0.092], [-0.38, 0.088], [-0.39, 0.06]].map(([t, r]) => ({ p: [0, L * t!, 0] as V3, r: r! })), DUTYL, { skin: 'foreL', seg: 9, crease: 28, noOcc: true }); }); });
  s.right(() => { const a = rig.at('armL'), k = (y: number, g: number): Fn => (u, v) => { const x = u * 2 - 1, e = lerp(1.3, -0.3, v), r = 0.135 + g; return [a[0] - 0.02 + Math.cos(e) * r * (1.06 - 0.22 * x * x), a[1] + y + Math.sin(e) * 0.115, x * 0.15 * (1 - 0.12 * Math.abs(e))]; }; duty(s, k(0.015, 0.012), () => ['shL', 0.7, 'armL', 0.3], [a[0] - 0.05, a[1] - 0.06, 0], { nu: 5, nv: 4, inner: true, mark: false }); duty(s, (u, v) => k(-0.075, 0)(u, 0.45 + 0.55 * v), () => ['shL', 0.3, 'armL', 0.7], [a[0] - 0.05, a[1] - 0.12, 0], { nu: 5, nv: 1, inner: true, mark: false }); });

  // ---- Wachmantel: liegt links über der Schulter, reicht hinten bis zu den Waden; heller Umschlag, eingesticktes Turmzeichen
  const ck = chainSkin(rig, cn) as typeof rk, coat: Fn = (u, v) => { const a = lerp(cloak.az[0], cloak.az[1], u), f = 1 + 0.07 * v * (Math.sin(a * 6.5) * 0.6 + Math.sin(a * 4 + 1) * 0.4), k = v ** 0.72, sd = Math.max(0, Math.sin(a)), dome = Math.sin(Math.min(1, v * 4.2) * PI * 0.5); return [Math.sin(a) * (lerp(cloak.r0[0], cloak.r1[0], k) + 0.11 * dome * sd * (1 - 0.5 * v)) * f, lerp(cloak.y0, cloak.y1, v) + 0.05 * dome * (1 - v) * sd + 0.09 * v * Math.cos(a * 1.3), Math.cos(a) * lerp(cloak.r0[1], cloak.r1[1], k) * f]; };
  s.keep(() => {
    s.cloth(coat, CLOAK, { skin: ck, nu: 24, nv: 11, from: [0, 0.9, 0], thick: 0.026, crease: 62, edge: CLOAKL, edgeW: 0.055, hem: CLOAKD, hemW: 0.07, hatch: 0.05, shade: (u, v) => 1 + 0.2 * v * Math.sin(lerp(cloak.az[0], cloak.az[1], u) * 6.5) });
    sunMark(s, { fn: coat, skin: ck }, [0.66, 0.42], [0.085, 0.06], CLOAKL, { n: 8, star: true, ray: 1.7, from: [0, 0.9, 0], lift: 0.03 });
    s.cloth((u, v) => { const a = u * 2 * PI, b = 0.5 - 0.5 * Math.cos(a), r = lerp(0.1, 0.225, v ** 0.8); return [Math.sin(a) * r * 1.12, sh + 0.13 - v * (0.05 + 0.05 * (1 - b)) + 0.05 * Math.sin(v * PI), 0.0 + Math.cos(a) * r * 0.95 - 0.03 * b * v]; }, CLOAKL, { skin: ['chest', 'neck'], nu: 16, nv: 4, from: [0, sh - 0.12, 0], thick: 0.022, crease: 55, hatch: 0.1, shade: (u, v) => 1 + 0.12 * Math.sin(u * 40) * v });
    { const q: V3 = [0.115, sh + 0.04, 0.15]; s.at(q, [PI / 2 - 0.2, 0.3, 0], 1, () => { s.loft([[-0.012, 0.03], [0, 0.056], [0.02, 0.05], [0.03, 0.02]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), BRASS, { skin: 'chest', seg: 10, flat: true, caps: true, crease: 28, noOcc: true }); }); }
  });

  // ---- Kopf: strenges Gesicht, silberner Zopf, Turmhelm mit fünf Zinnen
  visage(s, FACE); hairCap(s, HAIR, { r: 1.06, front: 0.1, back: 0.92 }); s.both(() => lock(s, HAIR, [[h * 0.33, HC[1] + h * 0.16, HC[2] + h * 0.22], [h * 0.42, HC[1] - h * 0.18, HC[2] + h * 0.18], [h * 0.36, HC[1] - h * 0.55, HC[2] + h * 0.16]], 0.03, { steps: 4 }));
  const zk = chainSkin(rig, ['zopf']) as typeof ck; braid(s, HAIR, ZP, 0.05, (_x, y) => zk(0, 0, 0, 0.5, Math.min(1, Math.max(0, (ZP[0]![1] - y) / (ZP[0]![1] - ZP[3]![1])))), { n: 9, tie: BRASS, tail: 0.12 });
  { const y0 = HC[1] + h * 0.2, o = { skin: 'head' } as const, R = (r: number): [number, number] => [h * 0.46 * r, h * 0.55 * r], c = (y: number): V3 => [0, y0 + y, HC[2] - 0.005];
    s.loft([[-0.045, 1.0], [-0.03, 1.12], [0.03, 1.12], [0.045, 1.02], [0.085, 0.97], [0.12, 1.02], [0.14, 1.2], [0.19, 1.26], [0.195, 1.06], [0.13, 0.95]].map(([y, r]) => ({ p: c(y!), r: R(r!), n: 2.6 })), DUTY, { ...o, seg: 14, flat: true, crease: 26, caps: 'end' }); for (const [y, r] of [[-0.0, 1.14], [0.165, 1.27]] as const) s.loft([[y - 0.018, r - 0.06], [y - 0.014, r + 0.02], [y + 0.014, r + 0.02], [y + 0.018, r - 0.06]].map(([d, q]) => ({ p: c(d!), r: R(q!), n: 2.6 })), DUTYL, { ...o, seg: 14, flat: true, crease: 26, noOcc: true });
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 2 * PI + 0.2, tall = i === 3 ? 0.06 : 0; s.at([Math.sin(a) * h * 0.545, y0 + 0.245 + tall / 2, HC[2] - 0.005 + Math.cos(a) * h * 0.65], [-0.05, a, 0], 1, () => { s.loft([[-0.065 - tall / 2, 0.05], [0.035 + tall / 2, 0.052], [0.05 + tall / 2, 0.044]].map(([y, x]) => ({ p: [0, y!, 0] as V3, r: [x!, 0.026] as [number, number], n: 9 })), i === 1 ? DUTYL : DUTY, { ...o, seg: 8, flat: true, caps: 'end', crease: 22 }); s.loft([[0.026 + tall / 2, 0.056], [0.052 + tall / 2, 0.056]].map(([y, x]) => ({ p: [0, y!, 0] as V3, r: [x!, 0.031] as [number, number], n: 9 })), DUTYL, { ...o, seg: 8, flat: true, caps: true, crease: 22, noOcc: true }); }); }
    s.both(() => s.plate((u, v) => { const a = lerp(0.95, 1.75, u), r = 1.06 - 0.1 * v; return [Math.sin(a) * h * 0.47 * r, y0 - 0.02 - v * h * 0.62 * (1 - 0.25 * Math.abs(u - 0.5) * 2), HC[2] + Math.cos(a) * h * 0.53 * r]; }, DUTY, { ...o, trimPaint: DUTYL, nu: 3, nv: 3, trim: 0.12, from: HC, thick: 0.018 }));
    // Visier, gezeichnet geschlossen: schmaler Sehschlitz, rechts vergrößertes Auge
    const vf: Fn = (u, v) => { const x = u * 2 - 1, a = x * 1.12, w = 1 - 0.2 * v; return [Math.sin(a) * h * 0.5 * w, y0 + 0.02 - v * h * 0.5, HC[2] + Math.cos(a) * h * (0.6 + 0.05 * (1 - Math.abs(x))) * (0.94 + 0.06 * Math.sin(v * PI))]; }; s.plate(vf, DUTY, { skin: 'x_visier', trimPaint: DUTYL, nu: 8, nv: 4, trim: 0.08, from: HC, thick: 0.018, inner: true, noOcc: true, crease: 28 });
    s.crack(vf, [[0.16, 0.42], [0.32, 0.4], [0.5, 0.42], [0.68, 0.4], [0.84, 0.42]], 0.02, DARK, { skin: 'x_visier', from: HC, lift: 0.024, even: true }); s.crack(vf, [[0.2, 0.42], [0.35, 0.4], [0.5, 0.42], [0.65, 0.4], [0.8, 0.42]], 0.011, SLIT, { skin: 'x_visier', from: HC, lift: 0.028, even: true }); }

  // ---- Armbrust: Nussbaumschaft, stählerner Bogen, Sehne, Winde; darauf das Messingfernrohr mit dem Kettenglied um die Linse
  s.weapon('R', (k) => { const o = { skin: k, noOcc: true } as const, box4 = (rows: [number, number, number, number][], p: typeof WOOD) => s.loft(rows.map(([y, x, rx, rz]) => ({ p: [x, y, 0] as V3, r: [rz, rx] as [number, number], n: 4 })), p, { ...o, seg: 8, caps: true, crease: 30, hatch: 0.1 });
    box4([[-0.5, 0.05, 0.1, 0.035], [-0.48, 0.05, 0.115, 0.042], [-0.3, 0.02, 0.07, 0.04], [-0.12, 0.0, 0.045, 0.036], [0.1, -0.01, 0.045, 0.042], [0.3, -0.008, 0.055, 0.052], [0.62, -0.005, 0.058, 0.055], [0.86, 0, 0.05, 0.045], [0.9, 0, 0.04, 0.036]], WOOD);
    for (const [y, r] of [[0.32, 0.066], [0.56, 0.07], [0.76, 0.074]] as const) box4([[y - 0.03, -0.004, r * 0.8, r * 0.8], [y - 0.025, -0.004, r, r * 0.95], [y + 0.025, -0.004, r, r * 0.95], [y + 0.03, -0.004, r * 0.8, r * 0.8]], STEELD);
    s.tube([[0.05, -0.02, 0], [0.11, 0.02, 0], [0.1, 0.12, 0], [0.04, 0.14, 0]], 0.013, STEELD, { ...o, seg: 5, steps: 6 });
    s.tube([[-0.02, 0.86, -0.08], [-0.02, 0.98, -0.07], [-0.02, 0.98, 0.07], [-0.02, 0.86, 0.08]], 0.018, STEEL, { ...o, seg: 5, steps: 8 }); // Steigbügel
    for (const m of [1, -1]) { s.tube([[0, 0.78, m * 0.04], [0, 0.79, m * 0.25], [0, 0.7, m * 0.48], [0, 0.56, m * 0.66]], (t) => 0.044 * (1 - 0.5 * t), STEEL, { ...o, seg: 6, steps: 8, flat: 0.62, crease: 30 }); s.ball([0, 0.555, m * 0.665], [0.03, 0.03, 0.024], BRASS, { ...o, seg: 6, rows: 4 });
      const nock: V3 = [-0.05, 0.16, 0], end: V3 = [-0.012, 0.555, m * 0.665]; s.loft(Array.from({ length: 5 }, (_, i) => { const t = i / 4; return { p: [lerp(end[0], nock[0], t), lerp(end[1], nock[1], t), lerp(end[2], nock[2], t)] as V3, r: 0.0125, v: t }; }), CORD, { skin: (_x, _y, _z, _u, v) => ['wpnR', 1 - v, 'x_sehne', v], seg: 4, caps: true, noOcc: true }); }
    s.ball([-0.05, 0.15, 0], [0.022, 0.026, 0.05], STEELD, { skin: 'x_sehne', seg: 6, rows: 4, noOcc: true });
    // Bolzen auf der Bahn
    { const q = { skin: 'x_bolzen', noOcc: true } as const; s.tube([[-0.062, 0.17, 0], [-0.062, 0.92, 0]], 0.018, WOOD, { ...q, seg: 5, steps: 1 }); s.loft([[0.9, 0.02], [0.93, 0.042], [1.0, 0.036], [1.12, 0.003]].map(([y, r]) => ({ p: [-0.062, y!, 0] as V3, r: r! })), STEEL, { ...q, seg: 4, caps: true, crease: 15 }); for (const m of [1, -1]) s.plate((u, v) => [-0.062 - 0.02 * u, 0.19 + v * 0.17, m * (0.015 + 0.05 * u * (1 - 0.6 * v))], CLOAKL, { ...q, nu: 1, nv: 1, side: m as 1 | -1, thick: 0.006, inner: true, trim: 0.2 }); }
    // Winde mit Kurbel
    s.at([-0.0, -0.24, 0], [PI / 2, 0, 0], 1, () => s.loft([[-0.075, 0.03], [-0.07, 0.05], [0.07, 0.05], [0.075, 0.03]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), BRASSD, { ...o, seg: 8, caps: true, crease: 30, flat: true })); s.tube([[0, -0.24, 0.07], [0, -0.24, 0.11], [0.0, -0.13, 0.115], [0.0, -0.12, 0.17]], 0.013, STEEL, { skin: 'x_kurbel', seg: 5, steps: 8, noOcc: true });
    // Fernrohr
    const X = -0.2, tube = (rows: [number, number][], p: typeof WOOD, sk: string, seg = 11) => s.loft(rows.map(([y, r]) => ({ p: [X, y, 0] as V3, r })), p, { skin: sk, seg, caps: true, crease: 28, noOcc: true });
    for (const y of [0.02, 0.26]) s.tube([[-0.03, y, 0], [-0.15, y, 0]], 0.022, STEELD, { ...o, seg: 6, steps: 1 }); tube([[-0.26, 0.05], [-0.25, 0.062], [-0.2, 0.05], [-0.1, 0.05], [0.0, 0.056], [0.3, 0.064], [0.34, 0.064]], BRASS, k); for (const y of [-0.08, 0.1, 0.3]) tube([[y - 0.02, 0.055], [y - 0.016, 0.072], [y + 0.016, 0.072], [y + 0.02, 0.055]], BRASSD, k); s.ball([X, -0.258, 0], [0.036, 0.014, 0.036], LENS, { ...o, seg: 8, rows: 4, line: false });
    tube([[0.1, 0.058], [0.36, 0.06], [0.4, 0.078], [0.52, 0.086], [0.53, 0.07]], BRASS, 'x_tubus'); s.ball([X, 0.535, 0], [0.07, 0.022, 0.07], LENS, { skin: 'x_tubus', seg: 10, rows: 4, noOcc: true, line: false }); s.at([X, 0.485, 0], [PI / 2, 0, 0], 1, () => sunLink(s, [0, 0, 0], [0, 0, PI / 2], 0.105, 0.128, 0.026, 'x_tubus'));
    // zweites Bogenpaar, gezeichnet ausgeklappt
    for (const [i, m] of [[0, -1], [1, 1]] as const) { const q = { skin: 'x_flug' + i, noOcc: true } as const; s.tube([[-0.01, 0.7, m * 0.05], [-0.03, 0.86, m * 0.3], [-0.03, 0.84, m * 0.56], [-0.02, 0.7, m * 0.78]], (t) => 0.036 * (1 - 0.5 * t), STEELD, { ...q, seg: 6, steps: 7, flat: 0.65, crease: 30 }); s.horn([[-0.02, 0.72, m * 0.76], [-0.02, 0.62, m * 0.84], [-0.02, 0.6, m * 0.95]], 0.034, BRASS, { ...q, seg: 5, steps: 3 }); s.tube([[-0.02, 0.69, m * 0.76], [-0.04, 0.58, m * 0.4], [-0.045, 0.55, m * 0.06]], 0.011, CORD, { ...q, seg: 4, steps: 3 }); } });
  // Dreibein: drei Beine hängen in Ruhe gerade vom Drehpunkt, Eisenspitze am Ende
  s.keep(() => {
    beine.forEach((_, i) => { const p = rig.at('x_bein' + i), o = { skin: 'x_bein' + i, noOcc: true } as const; s.tube([[p[0], p[1], p[2]], [p[0], p[1] - LEG * 0.58, p[2]]], 0.028, WOOD, { ...o, seg: 6, steps: 2 }); s.tube([[p[0], p[1] - LEG * 0.5, p[2]], [p[0], p[1] - LEG * 0.92, p[2]]], 0.02, STEELD, { ...o, seg: 5, steps: 1 }); s.loft([[0.54, 0.026], [0.545, 0.04], [0.6, 0.04], [0.605, 0.026]].map(([t, r]) => ({ p: [p[0], p[1] - LEG * t!, p[2]] as V3, r: r! })), BRASS, { ...o, seg: 7, flat: true, crease: 28 }); s.horn([[p[0], p[1] - LEG * 0.88, p[2]], [p[0], p[1] - LEG, p[2]]], 0.032, STEEL, { ...o, seg: 5, steps: 2, taper: 1 }); });
  });

  const roll = rollWeapon(), z = new THREE.Vector3(), a = new THREE.Vector3(), q0 = new THREE.Quaternion(), mem = store(() => ({ legs: 0, str: 0, bolt: 1, crank: 0 }));
  // Feste Listen statt neuer je Bild
  const riding = [...beine, sehne, tubus, ...flug, kurbel], GRIP: V3 = [0, 1, 0.15], SPREAD = [0.0, 2.25, -2.25] as const;
  const extra = (c: ExtraCtx) => {
    const S = c.S, m = mem(S), k = (r: number) => 1 - Math.exp(-r * c.dt), wq = S.q[B.wpnR]!; roll(c, GRIP, 0, false); z.set(0, 0, 1).applyQuaternion(wq);
    for (let i = 0; i < riding.length; i++) S.follow(riding[i]!);
    // Sehne schnellt vor, die Winde zieht sie zurück
    const st = stringAt(c.clip, c.act, c.u, c.at); m.str += (st - m.str) * k(st > m.str ? 90 : 12); pose(S, sehne, 0, 0, DRAW * m.str); S.follow(bolzen); m.bolt = boltOn(c.clip, c.act, c.u, c.at); if (m.bolt < 0.05) tuck(S, bolzen, B.wpnR); else S.s[bolzen] = m.bolt;
    if (c.clip === 'interact') m.crank += c.dt * 7 * ramp(c.at, 0.5, 0.8) * (1 - ramp(c.at, 3.9, 4.2)); pose(S, kurbel, 0, 0, 0, m.crank);
    // Rohr und Bogenpaar der zweiten Phase
    pose(S, tubus, 0, 0, 0.2 * change(c, 0.9, 0.3)); const f = change(c, 1.5, 0.25), over = f < 1 ? 0.2 * Math.sin(f * PI) : 0; for (let i = 0; i < 2; i++) pose(S, flug[i]!, 0, 0, 0, 0, (i ? -1 : 1) * (1.72 * (1 - f) - over), 0, 0.72 + 0.28 * f);
    const vz = change(c, 0.45, 0.16); pose(S, visier, 0, h * 0.03 * (1 - vz), 0, -1.25 * (1 - vz), 0, 0);
    // Dreibein: angelegt am Schaft oder gespreizt auf dem Boden
    const goal = legsOut(c.clip, c.act, c.u, c.at); m.legs += (goal - m.legs) * k(16); const open = m.legs >= 0.01, way = open ? Math.atan2(z.x, z.z) : 0; for (let i = 0; i < 3; i++) { const id = beine[i]!, p = S.p[id]!; a.copy(p).addScaledVector(z, -1); pointAt(S, id, a); if (!open) continue; q0.copy(S.q[id]!); const an = SPREAD[i]! + way, r = Math.sqrt(Math.max(0.1, LEG * LEG - p.y * p.y)); a.set(p.x + Math.sin(an) * r, Math.max(0.01, p.y - LEG * 0.97), p.z + Math.cos(an) * r); pointAt(S, id, a); S.q[id]!.slerp(q0, 1 - m.legs); }
  };
  const life = (c: ExtraCtx) => {
    const P = c.P, t = c.t; if (c.clip) return; const w = Math.min(1, c.speed * 3), b = Math.sin(t * 1.5) * (c.phase > 1 ? 1.4 : 1); P[C.chest]! += -0.025 * b; P[C.R + 1]! += 0.012 * b; P[C.head + 1]! += 0.22 * Math.sin(t * 0.55) * (1 - w); P[C.hipR + 2]! += 0.02 * Math.sin(t * 0.7) * (1 - w);
    const g = gesture(c, 5.4, 2.8), q = g.k; if (g.n % 3 === 0) { P[C.R]! += 0.04 * q; P[C.R + 1]! += 0.36 * q; P[C.R + 2]! += 0.06 * q; P[C.dR]! += (-0.3 + 0.5 * Math.sin(g.u * PI * 2)) * q; P[C.dR + 1]! -= 0.3 * q; P[C.dR + 2]! += 0.3 * q; P[C.head]! += 0.2 * q; P[C.chest + 1]! += 0.25 * Math.sin(g.u * PI * 2) * q; } // sucht den Horizont durchs Fernrohr ab
    else if (g.n % 3 === 1) { P[C.head + 1]! += 0.9 * Math.sin(g.u * PI * 2) * q; P[C.chest + 1]! += 0.2 * Math.sin(g.u * PI * 2) * q; P[C.head]! -= 0.12 * q; } // späht nach beiden Seiten
    else { P[C.dR]! += 0.2 * q; P[C.dR + 1]! += 0.5 * q; P[C.head]! += 0.36 * q; P[C.two]! = Math.max(0, P[C.two]! - 0); P[C.R + 1]! += 0.14 * q; P[C.hipR + 1]! += 0.08 * q; } // prüft Sehne und Bolzen
  };
  return {
    key: 'cap_watcher', geometry: s.finish(), rig, style: 'great', height: 2.15, size: 1.02, bound: 3, tip: [0, 0, TIP], extra, life, clips: WATCHER_CLIPS, moves: WATCHER_MOVES, dissolve: '#9fe0ff', wind: 1.1, opts: { grip2: 0.36, wide: 0.05, toeOut: 0.2 },
    stance: { hip: [0, -0.04, 0], hipR: [0.02, -0.26, 0], spine: [0.04, 0.05, 0], chest: [0.02, 0.07, 0], head: [-0.02, 0.12, 0], R: [-0.14, -0.62, 0.46], dR: [0.42, 0.3, 0.86], L: [0.2, -0.5, 0.5], dL: [0, 0.2, 1], two: 1, fR: [-0.03, 0, -0.14], fL: [0.03, 0, 0.14] },
    gait: { swing: 0.08, swingR: 0.04, sway: 0.8, bob: 0.7, stride: 1.05, lean: 0.9, lift: 0.95 },
  };
}
void WORN;

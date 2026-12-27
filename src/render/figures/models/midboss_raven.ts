/** Der Rabenjäger: gebückter Fallensteller im Federmantel, Rabenschädel als Maske, Saufeder mit Knebel, Fangeisen am Gürtel, zwei Raben als Begleitung. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint } from '../core/sculpt';
import type { ExtraCtx, FigureModel } from '../model';
import { arm, armFrame, bone, boot, cloth, fist, glow, leather, leg, metal, torso } from '../parts/body';
import { belt, cape, capeChains, cowl, skirt, skirtChains, strap, vambrace } from '../parts/gear';
import { weighted } from '../anim/weight';
import { pose } from './bosses_b_parts';
import { gesture } from './bosses_gesture';
import { C } from '../anim/pose';
import { DECAY, PI, blow, clamp01, death, feather, lerp, lunge, shake, state, wide, type Mv, reel } from './midbosses_kit';
import { grip } from './grip';

const raw = { raw: true, noise: 0.28 };
const COAT = cloth('#6f7a5c', '#4c5442', raw), HIDE = leather('#8a6a4a', '#5f4734', raw), PLUME: Paint = { c: '#6c7284', c2: '#a9b0c2', raw: true, noise: 0.2 }, DARKP: Paint = { c: '#474a5e', c2: '#777d94', raw: true, noise: 0.2 }, BONE = bone('#f6ecd0', '#d8c8a0', raw), IRON = metal('#a4a8b4', '#6c707e', { raw: true, metal: 0.5 }), EDGE = metal('#e4e8f0', '#b8bfcc', { raw: true, metal: 0.4 }), WOOD = leather('#7c5c3e', '#5a4330', raw), AMBER = glow('#ffb648', 0.85), VOID: Paint = { c: '#0c0b12', noise: 0, ao: false };

/** Ein Rabe um den Knochen `sk`: gedrungener Leib, schwerer Schnabel; Flügel an eigenen Knochen */
function raven(s: Sculpt, c: V3, sk: string, wl: string, wr: string, k: number) {
  s.loft([{ p: [c[0], c[1] - 0.01 * k, c[2] - 0.2 * k], r: [0.03 * k, 0.012 * k] }, { p: [c[0], c[1], c[2] - 0.08 * k], r: 0.055 * k }, { p: [c[0], c[1] + 0.02 * k, c[2] + 0.03 * k], r: 0.07 * k }, { p: [c[0], c[1] + 0.06 * k, c[2] + 0.11 * k], r: 0.05 * k }, { p: [c[0], c[1] + 0.085 * k, c[2] + 0.17 * k], r: 0.042 * k }], DARKP, { skin: sk, seg: 7, caps: true });
  s.horn([[c[0], c[1] + 0.085 * k, c[2] + 0.19 * k], [c[0], c[1] + 0.082 * k, c[2] + 0.25 * k], [c[0], c[1] + 0.06 * k, c[2] + 0.3 * k]], 0.026 * k, IRON, { skin: sk, seg: 5, steps: 3 });
  for (const m of [1, -1]) { s.ball([c[0] + m * 0.034 * k, c[1] + 0.1 * k, c[2] + 0.19 * k], 0.013 * k, AMBER, { skin: sk, seg: 5, rows: 3, noOcc: true }); const b = m > 0 ? wl : wr; for (let i = 0; i < 4; i++) feather(s, [c[0] + m * 0.05 * k, c[1] + 0.03 * k, c[2] + (0.06 - i * 0.045) * k], [m * (1 - i * 0.08), 0.06, -0.15 - i * 0.22], (0.42 - i * 0.05) * k, 0.045 * k, i % 2 ? PLUME : DARKP, b, 0.12); }
}

const T = (o: Partial<Parameters<typeof blow>[0][0]>, u: number) => ({ u, ...o });
/** Der Mantel bebt immer stärker, bis der Schwarm daraus hervorbricht */
const flutter = (m: Mv[string]): Mv[string] => ({ ...m, o: { ...m.o, add: (p, t, u) => { const w = clamp01((u - 0.15) / 0.7) * clamp01((1.1 - u) * 8); p[C.R + 1]! += 0.16 * Math.sin(t * 31) * w * w; p[C.L + 1]! += 0.16 * Math.sin(t * 31 + 1.4) * w * w; p[C.chest]! += 0.07 * Math.sin(t * 27) * w * w; p[C.head + 2]! += 0.14 * Math.sin(t * 22) * w; p[C.hip + 1]! -= 0.12 * w; } } });
const MOVES: Mv = {
  intro: state(2.6, [ // hockt über der Spur, richtet sich langsam auf, weist mit der Feder auf die Beute
    { u: 0, hip: [0, -0.42, -0.02], hipR: [0.3, 0.2, 0], spine: [0.34, 0, 0], chest: [0.3, 0, 0], head: [0.2, 0, 0], R: [-0.3, -0.2, 0.66], dR: [0.1, 1, 0.05], L: [0.2, -0.9, 0.3], two: 0, fR: [-0.1, 0.02, -0.3, 0.9], fL: [0.1, 0, 0.26] }, { u: 0.3, hip: [0, -0.42, -0.02], hipR: [0.3, 0.2, 0], spine: [0.34, 0, 0], chest: [0.3, 0, 0], head: [-0.1, 0.5, 0.2], R: [-0.3, -0.2, 0.66], dR: [0.1, 1, 0.05], L: [0.2, -0.9, 0.3], fR: [-0.1, 0.02, -0.3, 0.9], fL: [0.1, 0, 0.26] },
    { u: 0.42, head: [-0.2, -0.45, -0.2] }, { u: 0.62, hip: [0, -0.1, 0], hipR: [0.1, -0.2, 0], spine: [0.1, -0.1, 0], chest: [0.02, -0.15, 0], head: [-0.25, 0, 0], R: [-0.4, 0.1, 0.5], dR: [0, 0.95, 0.3], L: [0.8, 0.1, 0.2], dL: [0.8, 0.3, 0.4], fR: [-0.08, 0, -0.2, 0.2], fL: [0.08, 0, 0.2] },
    { u: 0.82, hip: [0, -0.16, 0.1], spine: [0.18, 0.1, 0], chest: [0.12, 0.16, 0], head: [-0.3, 0, 0], R: [-0.05, -0.2, 0.92], dR: [0.05, 0.02, 1], L: [0.5, -0.5, -0.1], fR: [-0.08, 0, -0.3, 0.4], fL: [0.08, 0, 0.3] }, { u: 1, two: 0, hip: [0, -0.12, 0] }], { add: (p, t) => { if (t > 1.5) return; const n = Math.floor(t * 5), j = Math.min(1, (t * 5 - n) * 6), h = (i: number) => Math.sin(i * 12.9) * 0.32, w = clamp01((1.5 - t) * 4); p[C.head + 1]! += (h(n) * j + h(n - 1) * (1 - j)) * w; p[C.head + 2]! += (h(n + 7) * j + h(n + 6) * (1 - j)) * 0.7 * w; } }),
  turn: state(2.2, [ // reißt die Arme hoch, der Schwarm fährt aus dem Mantel
    { u: 0.25, hip: [0, -0.34, 0], hipR: [0.3, 0, 0], spine: [0.4, 0, 0], chest: [0.36, 0, 0], head: [0.3, 0, 0], R: [-0.2, -0.6, 0.5], dR: [0.5, 0.6, 0.4], L: [0.1, -0.6, 0.5], two: 0, fR: [-0.12, 0, -0.18, 0.2], fL: [0.12, 0, 0.18] }, { u: 0.45, hip: [0, -0.04, 0], hipR: [-0.1, 0, 0], spine: [-0.2, 0, 0], chest: [-0.34, 0, 0], head: [-0.4, 0, 0], R: [-0.85, 0.5, 0.1], dR: [-0.5, 0.8, 0.1], L: [0.85, 0.5, 0.1], dL: [0.6, 0.6, 0.3], fR: [-0.14, 0, -0.18, 0.1], fL: [0.14, 0, 0.18] },
    { u: 0.8, hip: [0, -0.06, 0], hipR: [-0.08, 0, 0], spine: [-0.18, 0, 0], chest: [-0.3, 0, 0], head: [-0.34, 0, 0], R: [-0.88, 0.42, 0.06], dR: [-0.5, 0.8, 0.1], L: [0.88, 0.42, 0.06] }, { u: 1, two: 1 }], { add: shake(0.03, 0.8, 1.7) }),
  stagger: state(2, [{ u: 0.12, hip: [0.04, -0.12, -0.2], hipR: [-0.2, 0.2, 0.08], spine: [-0.24, 0.16, 0.06], chest: [-0.3, 0.2, 0.1], head: [-0.3, 0.2, 0.2], R: [-0.8, -0.2, 0.2], dR: [-0.6, 0.7, 0.3], L: [0.8, 0, 0.3], two: 0, fR: [-0.12, 0, -0.36, 0.3], fL: [0.1, 0, 0.05] }, { u: 0.4, hip: [0, -0.36, 0.02], hipR: [0.26, 0, 0], spine: [0.38, 0, 0], chest: [0.32, 0, 0.05], head: [0.3, 0, 0.1], R: [-0.3, -0.3, 0.7], dR: [0.05, 0.95, 0.25], L: [0.1, -0.8, 0.4], fR: [-0.1, 0.02, -0.4, 1], fL: [0.1, 0, 0.28] }, { u: 0.85, hip: [0, -0.34, 0.02], hipR: [0.26, 0, 0], spine: [0.36, 0, 0], chest: [0.3, 0, 0.05], head: [0.1, 0.2, 0.05], R: [-0.3, -0.3, 0.7], dR: [0.05, 0.95, 0.25], L: [0.1, -0.8, 0.4], fR: [-0.1, 0.02, -0.4, 1], fL: [0.1, 0, 0.28] }, { u: 1, two: 0 }], { hold: true, blend: 0.06, add: reel() }),
  rh_thrust: blow(lunge(1), [T({ R: [-0.42, -0.42, -0.2], dR: [0.8, 0.12, 0.6], hipR: [0.06, -0.4, 0], spine: [0.12, -0.24, 0], chest: [0.08, -0.36, 0], head: [-0.2, 0, 0] }, 0.6), T({ R: [-0.42, -0.4, -0.34], dR: [0.86, 0.1, 0.5], hipR: [0.06, -0.48, 0], chest: [0.08, -0.42, 0] }, 0.92), T({ R: [0.06, -0.22, 0.96], dR: [-0.5, 0.26, 0.82], hipR: [0.16, 0.3, 0], spine: [0.2, 0.2, 0], chest: [0.12, 0.3, 0], head: [-0.3, 0, 0] }, 1.05), T({ R: [0.06, -0.24, 0.94], dR: [-0.52, 0.26, 0.8], hipR: [0.16, 0.34, 0], chest: [0.12, 0.34, 0] }, 1.5), T({ R: [-0.1, -0.4, 0.5], dR: [0, 0.2, 1] }, 2.3)]),
  rh_hook: blow(lunge(0.8, 0.04), [T({ R: [-0.66, -0.1, -0.2], dR: [-0.8, 0.25, -0.5], hipR: [0.04, -0.5, 0], spine: [0.08, -0.36, 0], chest: [0, -0.5, 0.05] }, 0.6), T({ R: [-0.68, -0.05, -0.28], dR: [-0.75, 0.25, -0.6], hipR: [0.04, -0.58, 0], chest: [0, -0.6, 0.05] }, 0.92), T({ R: [0.05, -0.36, 0.84], dR: [-0.05, -0.02, 1], hipR: [0.1, 0.1, 0], spine: [0.16, 0.12, 0], chest: [0.12, 0.1, 0] }, 1.06), T({ R: [0.5, -0.34, 0.5], dR: [0.9, 0.05, 0.3], hipR: [0.1, 0.46, 0], spine: [0.14, 0.34, 0], chest: [0.1, 0.5, 0] }, 1.5), T({ R: [0.4, -0.4, 0.5], dR: [0.8, 0.2, 0.4], chest: [0.08, 0.36, 0] }, 2.3)]),
  // duckt sich hinter die Feder, scharrt, rennt los; im Lauf bleibt die Spitze vorn
  rh_rush: { k: [{ u: 0.4, hip: [0, -0.3, -0.1], hipR: [0.3, -0.2, 0], spine: [0.34, -0.1, 0], chest: [0.24, -0.16, 0], head: [-0.55, 0, 0], R: [-0.36, -0.52, -0.1], dR: [0.36, 0.72, 0.6], two: 1, fR: [-0.08, 0, -0.36, 0.4], fL: [0.08, 0, 0.16] }, { u: 0.92, hip: [0, -0.34, -0.16], hipR: [0.34, -0.24, 0], spine: [0.38, -0.1, 0], chest: [0.26, -0.18, 0], head: [-0.6, 0, 0], R: [-0.36, -0.5, -0.2], dR: [0.4, 0.74, 0.54], fR: [-0.08, 0, -0.4, 0.6], fL: [0.08, 0, 0.18] }, { u: 1.08, hip: [0, -0.24, 0.12], hipR: [0.4, 0, 0], spine: [0.3, 0.06, 0], chest: [0.2, 0.08, 0], head: [-0.6, 0, 0], R: [-0.06, -0.42, 0.7], dR: [-0.1, 0.66, 0.74], two: 1 }, { u: 1.95, hip: [0, -0.24, 0.12], hipR: [0.4, 0, 0], spine: [0.3, 0.06, 0], chest: [0.2, 0.08, 0], head: [-0.6, 0, 0], R: [-0.04, -0.4, 0.76], dR: [-0.1, 0.66, 0.74] }, { u: 2.35, hip: [0, -0.26, -0.06], hipR: [0.1, 0.1, 0], spine: [0.1, 0, 0], chest: [0.04, 0, 0], R: [-0.1, -0.5, 0.5], dR: [0, 0.3, 0.9] }], o: { run: true, blend: 0.16, add: (p, t, u) => { // scharrt mit dem Fuß, wippt sich ein; im Lauf stößt die Spitze im Takt der Schritte
    if (u < 0.96) { const w = clamp01((u - 0.2) * 4) * clamp01((0.96 - u) * 12), q = t * 13; p[C.fR + 2]! += 0.13 * Math.sin(q) * w; p[C.fR + 1]! += 0.06 * Math.max(0, Math.cos(q)) * w; p[C.hip + 2]! -= 0.05 * Math.max(0, Math.sin(q)) * w; p[C.head + 1]! += 0.12 * Math.sign(Math.sin(t * 9)) * w * w; p[C.hip + 1]! -= 0.05 * w; return; }
    if (u < 2) { p[C.R + 1]! += 0.05 * Math.sin(t * 24); p[C.chest + 1]! += 0.1 * Math.sin(t * 12); p[C.spine + 2]! += 0.05 * Math.sin(t * 12); } } } },
  // wirft drei Eisen aus der Linken flach über den Boden
  rh_snares: blow(lunge(0.7), [T({ two: 0, R: [-0.4, -0.5, 0.3], dR: [-0.1, 0.9, 0.4], L: [0.5, -0.2, -0.5], dL: [0.6, 0, -0.6], hipR: [0.04, 0.4, 0], spine: [0.1, 0.3, 0], chest: [0.06, 0.44, 0] }, 0.6), T({ L: [0.55, -0.1, -0.6], chest: [0.06, 0.52, 0] }, 0.92), T({ L: [-0.1, -0.24, 0.92], dL: [-0.1, 0, 1], hipR: [0.14, -0.2, 0], spine: [0.24, -0.16, 0], chest: [0.16, -0.3, 0], head: [-0.2, 0.2, 0] }, 1.06), T({ L: [-0.46, -0.3, 0.6], dL: [-0.7, 0, 0.6], chest: [0.16, -0.42, 0] }, 1.5), T({ two: 0, R: [-0.4, -0.5, 0.3] }, 2.4)]),
  // pfeift die Raben herab: die Feder weist in den Himmel und fällt nach vorn
  rh_ravens: blow(wide(0.08), [T({ two: 0, R: [-0.36, 0.8, 0.1], dR: [0, 0.95, -0.2], L: [0.16, 0.05, 0.42], dL: [-0.6, 0.7, 0.2], hipR: [-0.06, 0, 0], spine: [-0.14, 0, 0], chest: [-0.24, 0, 0], head: [-0.4, 0, 0] }, 0.55), T({ R: [-0.34, 0.86, 0.02], dR: [0, 0.9, -0.36], chest: [-0.28, 0, 0], head: [-0.46, 0, 0] }, 0.92), T({ R: [-0.1, -0.06, 0.96], dR: [0.02, 0.05, 1], L: [0.6, -0.3, 0.1], hipR: [0.14, 0.1, 0], spine: [0.2, 0.08, 0], chest: [0.16, 0.12, 0], head: [-0.24, 0, 0] }, 1.06), T({ R: [-0.1, -0.1, 0.94], dR: [0.02, 0.05, 1], chest: [0.14, 0.12, 0] }, 1.6), T({ two: 0 }, 2.5)]),
  // zieht den Mantel um sich und löst sich in Federn auf
  rh_flock: flutter(blow([T({ hip: [0, -0.2, 0], spine: [0.26, 0, 0], chest: [0.3, 0.2, 0], head: [0.35, 0, 0], two: 0, R: [0.1, -0.3, 0.5], dR: [0.4, 0.8, 0.3], L: [-0.2, -0.2, 0.5], root: [0, 0, 0, 0, 0] }, 0.5), T({ hip: [0, -0.1, 0], spine: [0.1, 0, 0], chest: [0.1, 0.5, 0], R: [0.2, -0.2, 0.46], L: [-0.3, -0.1, 0.46], root: [2.6, 0, 0, 0.1, 0] }, 0.98), T({ root: [6.28, 0, 0, 0, 0], hip: [0, -0.2, 0], two: 0 }, 1.6), T({ root: [6.28, 0, 0, 0, 0] }, 3)])),
};
const CLIPS = { death: death(2.4, [
  { u: 0.05, hip: [0.02, -0.06, -0.14], hipR: [-0.2, 0.2, 0], spine: [-0.26, 0.1, 0], chest: [-0.34, 0.1, 0], head: [-0.4, 0, 0], R: [-0.7, 0.1, 0.3], dR: [-0.3, 0.9, 0.2], L: [0.8, 0.3, 0.1], two: 0, fR: [-0.1, 0, -0.3, 0.2], fL: [0.1, 0, 0.1] }, { u: 0.24, hip: [0, -0.3, 0.02], hipR: [0.2, 0, 0], spine: [0.3, 0, 0], chest: [0.2, 0, 0], head: [0.1, 0, 0.1], R: [-0.24, -0.1, 0.72], dR: [0.02, 0.98, 0.1], L: [-0.1, -0.2, 0.7], fR: [-0.1, 0.02, -0.4, 0.9], fL: [0.12, 0, 0.26] },
  { u: 0.46, hip: [0, -0.56, 0], hipR: [0.24, 0, 0], spine: [0.3, 0, 0], chest: [0.24, 0, 0], head: [-0.3, 0.1, 0.1], R: [-0.24, 0, 0.72], dR: [0.02, 0.98, 0.1], L: [-0.14, -0.1, 0.7], fR: [-0.1, 0.02, -0.46, 1.3], fL: [0.12, 0, 0.26] }, { u: 0.68, hip: [0.02, -0.6, 0], spine: [0.44, 0, 0.1], chest: [0.42, 0, 0.14], head: [0.5, 0, 0.2], R: [-0.3, -0.5, 0.6], dR: [-0.2, 0.7, 0.6], L: [0.3, -0.9, 0.3] },
  { u: 1, hip: [0.05, -0.64, 0], hipR: [0.3, 0, 0.12], spine: [0.56, 0, 0.16], chest: [0.54, 0, 0.2], head: [0.7, 0.1, 0.25], R: [-0.4, -0.8, 0.42], dR: [-0.5, 0.1, 0.85], L: [0.36, -0.92, 0.3], two: 0, fR: [-0.1, 0.02, -0.48, 1.35], fL: [0.12, 0, 0.26] }], [0.58, 1.5]) };

export function ravenHunter(detail: number): FigureModel {
  const rig = bipedRig(body({ shW: 0.215, hipW: 0.1, head: 0.25, armU: 0.31, armL: 0.3, legU: 0.46, legL: 0.45, neckH: 0.22 })), hip = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head');
  const R = { y0: hip + 0.05, y1: 0.42, r0: [0.16, 0.13] as [number, number], r1: [0.29, 0.29] as [number, number], n: 7, segs: 2 }, rn = skirtChains(rig, { ...R, stiff: 0.06 });
  const cs = { y0: sh + 0.06, y1: 0.5, w0: 0.23, w1: 0.42, z0: -0.15, z1: -0.33, cols: 3, segs: 3 }, cn = capeChains(rig, { ...cs, stiff: 0.03 });
  // Raben: einer auf der Schulter, einer kreist
  const P0: V3 = [0.27, sh + 0.13, -0.03], P1: V3 = [0, hd[1] + 0.62, -0.1], rav = [P0, P1].map((p, i) => ({ b: rig.bone('x_rabe' + i, i ? 'hips' : 'shL', p), l: rig.bone(`x_rabe${i}L`, 'x_rabe' + i, [p[0] + 0.05, p[1], p[2]]), r: rig.bone(`x_rabe${i}R`, 'x_rabe' + i, [p[0] - 0.05, p[1], p[2]]), p }));
  const s = new Sculpt(rig, detail);
  torso(s, COAT, { chest: 0.98, waist: 0.95 }); s.both(() => { arm(s, COAT, { r: 1.14, to: 0.62 }); leg(s, HIDE, { r: 1.1 }); boot(s, HIDE, { sole: DARKP, shaft: 0.3, cuff: COAT, size: 1.15 }); vambrace(s, HIDE, { trim: IRON, k: 1.1, elbow: false }); fist(s, HIDE, { size: 1.2 }); });
  skirt(s, rn, COAT, { ...R, wear: 0.4, folds: 1.3, hem: HIDE, nu: 22, nv: 4 }); belt(s, HIDE, { buckle: IRON, r: [0.165, 0.135], h: 0.03 }); cowl(s, COAT, { w: 1.05 }); cape(s, cn, DARKP, { ...cs, wear: 0.6, folds: 1.6, nu: 14, nv: 5, wrap: 0.18 });
  // ---- Federmantel: drei Kränze, hinten am längsten; rechts dünner, dort greift der Wurfarm
  for (let ring = 2; ring >= 0; ring--) { const n = 15 - ring * 2; for (let i = 0; i < n; i++) { const a = lerp(0.55, 2 * PI - 0.55, i / (n - 1)), back = 0.5 - 0.5 * Math.cos(a), r = 0.1 + ring * 0.05, L = (0.24 + 0.4 * back ** 2 + ring * 0.1) * (a > PI ? 0.88 : 1) * (1 + 0.12 * Math.sin(i * 7.3 + ring)); feather(s, [Math.sin(a) * r * 1.35, sh + 0.12 - ring * 0.035, -0.02 + Math.cos(a) * r], [Math.sin(a) * (0.95 - 0.35 * back), -0.02 - ring * 0.12, Math.cos(a) * 0.7], L, 0.092, (i + ring) % 3 ? DARKP : PLUME, back > 0.6 ? ['chest', 'spine'] : ['chest', a < PI ? 'shL' : 'shR'], 0.55 + 0.3 * back); } }
  strap(s, HIDE, [-0.17, sh + 0.02, 0.08], [0.14, hip + 0.14, 0.12], { w: 0.022, bulge: 0.1 });
  // ---- Maske: übergroßer Rabenschädel, der Schnabel trägt den Umriss
  s.at([0, hd[1] * -0.34, hd[2] * -0.34], [0, 0, 0], 1.34, () => {
    const Q = (x: number, y: number, z: number): V3 => [x * 0.25, hd[1] + y * 0.25, hd[2] + z * 0.25], k = { skin: 'head' } as const;
    s.loft([{ p: Q(0, 0.02, -0.02), r: [0.07, 0.07] }, { p: Q(0, 0.3, -0.06), r: [0.1, 0.115] }, { p: Q(0, 0.62, -0.08), r: [0.112, 0.125] }, { p: Q(0, 0.88, -0.1), r: [0.085, 0.1] }, { p: Q(0, 1.0, -0.12), r: [0.03, 0.04] }], COAT, { ...k, seg: 10, flat: true, caps: true }); // Haube
    s.loft([{ p: Q(0, 0.5, -0.14), r: [0.108, 0.1] }, { p: Q(0, 0.54, 0.16), r: [0.106, 0.09] }, { p: Q(0, 0.5, 0.4), r: [0.072, 0.066] }, { p: Q(0, 0.42, 0.62), r: [0.044, 0.046] }, { p: Q(0, 0.3, 0.92), r: [0.027, 0.03] }, { p: Q(0, 0.1, 1.16), r: [0.008, 0.01] }], BONE, { ...k, seg: 9, caps: true, crease: 44 });
    s.horn([Q(0, 0.27, 0.36), Q(0, 0.2, 0.66), Q(0, 0.06, 0.98)], 0.03, BONE, { ...k, seg: 5, steps: 4 });
    s.both(() => { s.ball(Q(0.36, 0.56, 0.2), [0.034, 0.042, 0.046], VOID, { ...k, seg: 7, rows: 4, noOcc: true }); s.ball(Q(0.44, 0.56, 0.23), [0.016, 0.022, 0.024], AMBER, { ...k, seg: 6, rows: 4, noOcc: true }); });
    for (let i = 0; i < 5; i++) feather(s, Q((i - 2) * 0.1, 0.86, -0.2), [(i - 2) * 0.28, 0.75, -0.8], 0.2 - Math.abs(i - 2) * 0.02, 0.034, i % 2 ? PLUME : DARKP, 'head', 0.2);
  });
  // ---- Saufeder: Eschenschaft, Knebel, breites Blatt, darunter ein Federbüschel
  grip(s, 'R', '#6e5548', { size: 2.0, wrist: 0.125 });
  grip(s, 'L', '#6e5548', { size: 2.0, wrist: 0.125 });
  let tip = 0; s.weapon('R', (k) => { s.tube([[0, -0.72, 0], [0, 1.05, 0]], 0.024, WOOD, { skin: k, seg: 6, steps: 2 }); s.tube([[0, -0.76, 0], [0, -0.66, 0]], 0.032, IRON, { skin: k, seg: 6, steps: 1 }); s.horn([[-0.02, 1.02, 0], [0.1, 1.03, 0], [0.19, 1.12, 0]], 0.026, IRON, { skin: k, seg: 5 }); s.horn([[0.02, 1.02, 0], [-0.1, 1.03, 0], [-0.19, 1.12, 0]], 0.026, IRON, { skin: k, seg: 5 }); s.blade([{ y: 1.04, w: 0.035 }, { y: 1.16, w: 0.085 }, { y: 1.3, w: 0.075 }, { y: 1.52, w: 0.004 }], IRON, EDGE, { skin: k }); for (const [x, z] of [[0.05, 0.02], [-0.05, 0.02], [0, -0.05]] as const) feather(s, [x * 0.4, 0.96, z * 0.4], [x * 5, -1, z * 5], 0.24, 0.036, PLUME, k, 0.1); tip = 1.52; });
  // ---- Fangeisen am Gürtel, hinten rechts und links
  for (const [x, z] of [[0.19, 0.05], [-0.18, -0.1]] as const) s.at([x, hip - 0.1, z], [0, x > 0 ? 1.3 : -1.9, 0], 1, () => { const o = { skin: ['hips', x > 0 ? 'legL' : 'legR'] }; s.tube(Array.from({ length: 13 }, (_, i): V3 => [Math.sin((i / 12) * 2 * PI) * 0.095, Math.cos((i / 12) * 2 * PI) * 0.095, 0]), 0.014, IRON, { ...o, seg: 5, steps: 12, caps: false }); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; s.horn([[Math.sin(a) * 0.09, Math.cos(a) * 0.09, 0], [Math.sin(a) * 0.07, Math.cos(a) * 0.07, 0.03], [Math.sin(a) * 0.045, Math.cos(a) * 0.045, 0.045]], 0.014, EDGE, { ...o, seg: 4, steps: 2 }); } });
  s.keep(() => rav.forEach((q, i) => raven(s, q.p, 'x_rabe' + i, `x_rabe${i}L`, `x_rabe${i}R`, i ? 0.95 : 0.9)));
  armFrame(s, () => s.plate((u, v) => { const a = lerp(-1.4, 1.4, u), e = lerp(1.1, -0.3, v); return [Math.cos(a) * Math.cos(e) * 0.11 - 0.01, Math.sin(e) * 0.1 + 0.02, Math.sin(a) * Math.cos(e) * 0.115]; }, HIDE, { skin: ['shL', 'armL'], trimPaint: IRON, nu: 5, nv: 2, trim: 0.14, from: [0, -0.03, 0], thick: 0.016 })); // Falknerleder unter dem Raben

  /** Raben: Der eine hockt und schlägt mit den Flügeln, wenn sein Herr ausholt; der andere kreist, nach der Wendung weiter und schneller. */
  const extra = (c: ExtraCtx) => {
    const S = c.S, wild = c.phase > 1 ? 1 : 0, out = c.act === 'rh_ravens' ? clamp01((c.u - 0.5) * 2) * (c.u > 2.2 ? clamp01(3 - c.u) : 1) : c.act === 'turn' ? clamp01(c.at - 0.7) : 0, gone = c.clip === 'death' ? clamp01(c.u * 2.5) : 0;
    rav.forEach((q, i) => {
      const flying = i ? 1 : clamp01(out + gone + (c.act === 'stagger' ? 0.8 : 0)), t = c.t * (i ? 1.25 + 0.35 * wild : 1.6) + i * 2, r = (i ? 0.62 + 0.18 * wild : 0.5) + gone * 1.6 + out * 0.3, flap = Math.sin(c.t * (9 + 3 * i)) * 0.85, idle = -1.15 + 0.1 * Math.sin(c.t * 2.1), up = gone * 1.4 + 0.12 * Math.sin(c.t * 2.3 + i);
      if (flying > 0) { const x = Math.sin(t) * r, z = Math.cos(t) * r - 0.05; S.p[q.b]!.x += (x - (i ? 0 : 0.27)) * flying; S.p[q.b]!.z += (z - q.p[2]) * flying; S.p[q.b]!.y += (up + (i ? 0 : 0.4)) * flying; S.follow(q.l); S.follow(q.r); }
      const yaw = flying > 0.5 ? t + PI / 2 : 0.5 * Math.sin(c.t * 0.9), w = lerp(idle, flap, flying); pose(S, q.b, 0, 0, 0, 0, yaw, 0); S.follow(q.l); S.follow(q.r); pose(S, q.l, 0, 0, 0, 0, 0, w); pose(S, q.r, 0, 0, 0, 0, 0, -w);
    });
  };
  const life = (c: ExtraCtx) => { // lauert: der Kopf ruckt wie bei seinen Vögeln
    if (c.clip) return; const P = c.P, g = gesture(c, 4.2, 1.3), jerk = Math.round(Math.sin(c.t * 1.3) * 2) / 2; P[C.head + 1]! += 0.22 * jerk * (1 - Math.min(1, c.speed * 3)); P[C.head + 2]! += (g.n % 2 ? 0.45 : -0.45) * g.k; P[C.chest]! += 0.02 * Math.sin(c.t * 2.2);
  };
  return {
    key: 'raven_hunter', geometry: s.finish(), rig, style: 'staff', height: 2.0, size: 1.02, bound: 2.3, dissolve: '#7f8cc0', tip: [0, 0, tip], extra, life, wind: 1.2, decay: DECAY, clips: CLIPS, opts: { grip2: 0.4, wide: 0.06 }, gait: { swing: 0.3, swingR: 0.2, lean: 1.3 },
    veil: (act, u) => (act === 'rh_flock' ? 1 - clamp01((u - 0.7) * 3.2) + clamp01((u - 1.9) * 2) : 1),
    stance: { hip: [0, -0.12, 0], hipR: [0.06, -0.2, 0], spine: [0.24, 0.06, 0], chest: [0.18, 0.08, 0], head: [-0.38, 0, 0], R: [0.29, -0.5, 0.28], dR: [0.32, 0.51, 0.79], L: [0.1, -0.4, 0.6], dL: [0, 0.2, 1], two: 1, fR: [-0.04, 0, -0.2], fL: [0.04, 0, 0.2] },
    moves: weighted(MOVES, { rh_thrust: { heft: 0.6, swing: 0.09, alts: [[{ u: 0.6, R: [-0.5, -0.1, -0.2], dR: [0.8, -0.08, 0.6] }, { u: 0.92, R: [-0.5, 0, -0.3], dR: [0.86, -0.1, 0.5] }]] }, rh_hook: { heft: 0.8, mirror: false }, rh_snares: { heft: 0.4 }, rh_ravens: { heft: 0.5 } }),
  };
}

/** Vogelscheuche: Balkenkreuz im Rücken, Strohbündel in einem geflickten Mantel, Sack als Gesicht, breiter Hut, Krähe auf dem Arm. Bis man nah genug ist, hängt sie mit ausgebreiteten Armen still am Kreuz; dann reißt sie die Arme los und schlägt mit den Strohfäusten. */
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import type { ClipSet } from '../anim/clips';
import { C } from '../anim/pose';
import { strike } from '../anim/strikes';
import type { ExtraCtx, FigureModel } from '../model';
import { armFrame, cloth, foreFrame, handFrame } from '../parts/body';
import { skirt, skirtChains } from '../parts/gear';
import { PI, VOID, clamp01, lerp, type Surf } from './enemies_a_util';
import { hash, pose, tuck } from './bosses_b_parts';
import { sway } from './enemies_d_glacier';
import { MORNING as M, ease, slow } from './morning_kit';
import { feather, hat, lathe } from './npcs_parts';


/** Strohbüschel: Halme von `at` in Richtung `dir`, gespreizt */
function tuft(s: Sculpt, at: V3, dir: V3, n: number, len: number, spread: number, r: number, sk: Skin, seed = 1) {
  const l = Math.hypot(...dir) || 1, d: V3 = [dir[0] / l, dir[1] / l, dir[2] / l], a: V3 = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x: V3 = [a[1] * d[2] - a[2] * d[1], a[2] * d[0] - a[0] * d[2], a[0] * d[1] - a[1] * d[0]], q = Math.hypot(...x), X: V3 = [x[0] / q, x[1] / q, x[2] / q], Y: V3 = [d[1] * X[2] - d[2] * X[1], d[2] * X[0] - d[0] * X[2], d[0] * X[1] - d[1] * X[0]];
  for (let i = 0; i < n; i++) { const w = (i / n) * 2 * PI + seed, k = 0.45 + 0.55 * hash(i * 3 + seed), L = len * (0.65 + 0.45 * hash(i + seed * 7)), c = Math.cos(w) * k, e = Math.sin(w) * k, p = (t: number, o: number): V3 => [0, 1, 2].map((j) => at[j]! + d[j]! * L * t + (X[j]! * c + Y[j]! * e) * o) as V3; s.horn([p(-0.12, spread * 0.35), p(0.45, spread * 0.75), p(1, spread * 1.5)], r, [M.straw, M.strawL, M.straw, M.strawD][i % 4]!, { skin: sk, seg: 4, steps: 2, flat: 0.55, taper: 2.2, noOcc: i % 2 > 0, hatch: 0 }); }
}
const hang = { R: [-0.99, 0.0, -0.04] as V3, dR: [-1, 0.05, 0] as V3, L: [0.99, 0.04, -0.04] as V3, dL: [1, 0.05, 0] as V3 };
const big = { follow: 0.18, swing: 0.13 };
const CLIPS: ClipSet = {
  // Sense: beide Arme fahren waagerecht von rechts nach links durchs Feld
  sweep: strike({ load: [[-0.9, 0.12, -0.4], [-0.8, 0.1, -0.6]], via: [[-0.9, -0.1, 0.4], [-0.9, -0.1, 0.4]], hit: [[-0.3, -0.34, 0.94], [-0.3, -0.2, 1]], end: [[0.7, -0.4, 0.6], [0.9, -0.2, 0.4]], off: [[-0.3, -0.1, 0.8], [0.6, -0.2, 0.5], [0.95, 0.0, -0.3]], twist: 1.35, pitch: 0.16, drive: 1.1, sink: 0.08, heft: 0.9, o: big }),
  slam: { o: { strike: true, heft: 1, gaze: 0.4, blend: 0.18, ...big }, k: [
    { u: 0.45, R: [-0.7, -0.4, 0.3], L: [0.7, -0.4, 0.3], hip: [0, -0.2, -0.05], hipR: [0.12, 0, 0], spine: [0.16, 0, 0], chest: [0.12, 0, 0], head: [0.1, 0, 0] },
    { u: 0.86, R: [-0.42, 0.88, -0.05], dR: [-0.1, 1, -0.3], L: [0.42, 0.88, -0.05], dL: [0.1, 1, -0.3], hip: [0, 0.04, -0.12], hipR: [-0.14, 0, 0], spine: [-0.18, 0, 0], chest: [-0.26, 0, 0], head: [0.2, 0, 0.1], fR: [-0.06, 0, -0.2, 0.4], fL: [0.06, 0.1, 0.1] },
    { u: 1.06, R: [-0.22, -0.14, 0.96], dR: [0, -0.38, 1], L: [0.22, -0.14, 0.96], dL: [0, -0.38, 1], hip: [0, -0.3, 0.36], hipR: [0.42, 0, 0], spine: [0.38, 0, 0], chest: [0.3, 0, 0], head: [-0.6, 0, 0], fR: [-0.08, 0, -0.24, 0.7], fL: [0.08, 0, 0.56] }, // kurze Arme: Der ganze Leib fällt mit in den Schlag
    { u: 1.42, R: [-0.24, -0.2, 0.96], dR: [0, -0.6, 1], L: [0.24, -0.2, 0.96], dL: [0, -0.6, 1], hip: [0, -0.36, 0.36], hipR: [0.46, 0, 0], spine: [0.42, 0, 0], chest: [0.32, 0, 0], head: [-0.66, 0, 0.1], fR: [-0.08, 0, -0.26, 0.75], fL: [0.08, 0, 0.56] },
    { u: 2.2, R: [-0.5, -0.5, 0.6], L: [0.5, -0.5, 0.6], hip: [0, -0.2, 0.06], hipR: [0.2, 0, 0], spine: [0.2, 0, 0], chest: [0.16, 0, 0], head: [-0.3, 0, 0], fR: [-0.05, 0, -0.18, 0.3], fL: [0.05, 0, 0.24] } ] },
  // Krähenwurf: holt mit dem linken Arm aus, die Krähe stößt sich ab
  throw: { o: { strike: true, heft: 0.5, gaze: 0.7, blend: 0.18 }, k: [
    { u: 0.5, L: [0.8, 0.3, 0.1], dL: [0.7, 0.7, 0], R: [-0.7, -0.4, 0.3], hip: [0, -0.06, -0.06], hipR: [0, 0.24, 0], chest: [0, 0.2, 0], head: [-0.1, 0.1, -0.2] },
    { u: 0.86, L: [0.72, 0.62, -0.3], dL: [0.4, 0.9, -0.3], R: [-0.4, -0.4, 0.6], hip: [0, -0.08, -0.14], hipR: [-0.04, 0.4, 0], spine: [-0.06, 0.2, 0], chest: [-0.12, 0.32, 0], head: [0, -0.5, 0], fL: [0.05, 0, -0.18], fR: [-0.05, 0.08, 0.08] },
    { u: 1.06, L: [0.24, 0.1, 0.95], dL: [0, 0.2, 1], R: [-0.76, -0.4, -0.1], hip: [0, -0.14, 0.16], hipR: [0.12, -0.2, 0], spine: [0.14, -0.12, 0], chest: [0.12, -0.16, 0], head: [-0.3, 0.3, 0], fR: [-0.05, 0, 0.3], fL: [0.05, 0, -0.26, 0.5] },
    { u: 1.5, L: [0.06, -0.1, 0.94], dL: [-0.2, 0.1, 1], R: [-0.8, -0.3, -0.24], hip: [0, -0.15, 0.18], hipR: [0.14, -0.28, 0], spine: [0.16, -0.16, 0], chest: [0.12, -0.22, 0], head: [-0.32, 0.4, 0], fR: [-0.05, 0, 0.3], fL: [0.05, 0, -0.28, 0.55] },
    { u: 2.3, L: [0.6, -0.3, 0.5], R: [-0.66, -0.5, 0.2], fR: [-0.05, 0, 0.16], fL: [0.05, 0, -0.14, 0.2] } ] },
  // Erwachen: Der Kopf ruckt hoch, die Arme reißen sich vom Balken los
  spawn: { o: { phased: false, dur: 1.1, blend: 0.1, add: (p, t, u) => { const k = ease(u, 0.1, 0.4) * (1 - ease(u, 0.6, 0.8)); p[C.chest + 1]! += 0.09 * Math.sin(t * 37) * k; p[C.head + 2]! += 0.16 * Math.sin(t * 29) * k; } }, k: [
    { u: 0, ...hang, hip: [0, 0.02, 0], hipR: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], head: [0.55, 0, 0.35], fR: [0, 0, 0], fL: [0, 0, 0] }, { u: 0.3, ...hang, head: [0.5, 0, 0.3] }, { u: 0.42, ...hang, head: [-0.3, 0, -0.1], chest: [-0.1, 0, 0] },
    { u: 0.62, R: [-0.86, 0.3, 0.4], dR: [-0.5, 0.6, 0.6], L: [0.86, 0.34, 0.4], dL: [0.5, 0.6, 0.6], hip: [0, 0.03, 0], chest: [-0.24, 0, 0], head: [-0.36, 0, 0] }, { u: 0.78, R: [-0.6, -0.5, 0.6], L: [0.6, -0.5, 0.6], hip: [0, -0.22, 0.05], hipR: [0.2, 0, 0], spine: [0.24, 0, 0], chest: [0.2, 0, 0], head: [-0.5, 0, 0.12], fR: [-0.06, 0, -0.14, 0.3], fL: [0.06, 0, 0.2] } ] },
};
CLIPS.attack1 = CLIPS.sweep!; CLIPS.heavy = CLIPS.slam!; CLIPS.cast = CLIPS.throw!; CLIPS.roar = { ...CLIPS.spawn!, o: { ...CLIPS.spawn!.o, blend: 0.2 } };

export function scarecrow(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.4, legL: 0.4, ankle: 0.07, foot: 0.15, hipW: 0.1, spine: 0.17, chest: 0.22, shW: 0.2, shH: 0.2, neckH: 0.24, neck: 0.03, armU: 0.38, armL: 0.36, head: 0.31 })); rig.pos[4 * 3 + 2] = 0.05;
  const H = rig.body.hipH, sh = rig.at('armL')[1], c = rig.at('head'), h = rig.body.head;
  const coat = { name: 'mantel', y0: H + 0.1, y1: 0.36, r0: [0.215, 0.18] as [number, number], r1: [0.33, 0.32] as [number, number], n: 6, segs: 2, az: [0.4, 2 * PI - 0.4] as [number, number] }, cn = skirtChains(rig, { ...coat, stiff: 0.08 });
  const cross = rig.bone('x_kreuz', 'chest', [0, sh - 0.05, -0.2]), F = rig.at('foreL'), HL = rig.at('handL'), K0: V3 = [lerp(F[0], HL[0], 0.35) + 0.1, lerp(F[1], HL[1], 0.35), 0], bird = rig.bone('x_kraehe', 'foreL', K0), wl = rig.bone('x_kfl_a', 'x_kraehe', [K0[0] + 0.06, K0[1] + 0.17, K0[2]]), wr = rig.bone('x_kfl_b', 'x_kraehe', [K0[0] - 0.06, K0[1] + 0.17, K0[2]]); // Flügel drehen um die Schulter der Krähe
  const s = new Sculpt(rig, detail), T: Skin = ['hips', 'spine', 'chest'], coatP = cloth('#8793a4', '#66718a', { raw: true, noise: 0.24 }), patchA = cloth('#a9824e', undefined, { raw: true, noise: 0.2 }), patchB = M.plum, sack: Paint = cloth('#d8c49a', '#b59d72', { raw: true, noise: 0.18, glow: 0.12 }), felt = cloth('#e2c67e', '#c4a058', { raw: true, noise: 0.25 }), crow: Paint = { c: '#3d3a52', c2: '#2b2839', raw: true, noise: 0.15 };
  // ---- Balkenkreuz: gespaltener Pfosten, Querbalken mit Seilresten
  s.keep(() => {
    const so = { skin: 'x_kreuz', noOcc: true } as const, beam = (a: V3, b: V3, r: number, p: Paint, sd: number) => s.loft([0, 0.02, 0.3, 0.65, 0.98, 1].map((t, i) => ({ p: [lerp(a[0], b[0], t) + 0.012 * Math.sin(t * 7 + sd), lerp(a[1], b[1], t) + 0.012 * Math.sin(t * 5 + sd * 2), lerp(a[2], b[2], t)] as V3, r: r * (i % 5 ? 1 + 0.08 * Math.sin(i * 2 + sd) : 0.72), n: 4 })), p, { ...so, seg: 7, caps: true, crease: 28, hatch: 0.04 });
    beam([0.01, 0.3, -0.215], [-0.02, sh + 0.42, -0.22], 0.046, M.wood, 1); beam([-0.84, sh + 0.0, -0.17], [0.84, sh + 0.05, -0.17], 0.05, M.woodL, 2); s.horn([[-0.02, sh + 0.38, -0.22], [-0.035, sh + 0.52, -0.22], [-0.05, sh + 0.6, -0.225]], 0.034, M.wood, { ...so, seg: 5, steps: 2 });
    for (const [x, l] of [[-0.7, 0.24], [0.7, 0.17], [0.06, 0.1]] as const) { s.loft([-0.035, 0.035].map((d) => ({ p: [x + d, sh + 0.025, -0.17] as V3, r: 0.064 })), M.strawD, { ...so, seg: 7, crease: 30 }); s.horn([[x, sh - 0.03, -0.15], [x + 0.02, sh - 0.03 - l * 0.6, -0.14], [x - 0.01, sh - 0.05 - l, -0.16]], 0.017, M.strawD, { ...so, seg: 4, steps: 3, taper: 3 }); }
  });
  // ---- Leib: ausgestopfter Mantel, vorn klafft er, Stroh quillt heraus
  const rows: [number, number, number][] = [[-0.12, 0.17, 0.14], [0.02, 0.215, 0.18], [0.24, 0.205, 0.19], [0.52, 0.25, 0.215], [0.8, 0.265, 0.19], [0.98, 0.21, 0.14], [1.08, 0.11, 0.1]], Y = (t: number) => H + (sh - H) * t;
  s.loft(rows.map(([t, x, z], i) => ({ p: [0, Y(t), 0] as V3, r: [x, z] as [number, number], n: 2.3, f: (a: number) => 1 + 0.05 * Math.sin(a * 5 + i * 1.7) })), coatP, { skin: T, seg: 14, flat: true, crease: 50, caps: 'end', hatch: 0.12, shade: (a, v) => 1 + 0.2 * Math.sin(a * 5 + v * 6) });
  skirt(s, cn, coatP, { ...coat, wear: 0.3, folds: 1.2, foldN: 6, nu: 18, nv: 4, hem: M.plumD, hemRows: 2 });
  for (const [a, t, w, e, p] of [[0.75, 0.62, 0.3, 0.2, patchA], [-0.9, 0.4, 0.28, 0.22, patchB], [2.6, 0.66, 0.34, 0.24, patchA], [-2.4, 0.4, 0.3, 0.2, M.linenD]] as const) s.cloth((u, v) => { const q = a + (u - 0.5) * w * 2.4, y = t + (0.5 - v) * e * 1.6; let i = 0; while (i < rows.length - 2 && y > rows[i + 1]![0]) i++; const A = rows[i]!, Bq = rows[i + 1]!, k = clamp01((y - A[0]) / (Bq[0] - A[0])), r = 1.09; return [Math.sin(q) * lerp(A[1], Bq[1], k) * r, Y(y), Math.cos(q) * lerp(A[2], Bq[2], k) * r]; }, p, { skin: T, nu: 4, nv: 3, from: [0, Y(0.5), 0], thick: 0.008, noOcc: true, hatch: 0.8 });
  s.loft([-0.03, 0.03].map((d) => ({ p: [0, H + 0.1 + d, 0] as V3, r: [0.228, 0.198] as [number, number] })), M.strawD, { skin: ['hips', 'spine'], seg: 12, flat: true, crease: 30, noOcc: true }); tuft(s, [0.02, Y(0.42), 0.17], [0.1, -0.3, 1], 8, 0.17, 0.09, 0.02, 'spine', 3); tuft(s, [0, sh + 0.1, 0.02], [0, 1, 0.25], 13, 0.13, 0.17, 0.024, 'chest', 5); tuft(s, [-0.03, H - 0.04, 0.12], [0, -1, 0.35], 7, 0.22, 0.09, 0.022, 'hips', 9);
  // ---- Arme: lange Ärmel, an den Enden mächtige Strohfäuste mit Astfingern
  const L1 = rig.body.armU, L2 = rig.body.armL; s.both((sd) => {
    armFrame(s, () => { s.loft([[0.06, 0.05], [0.03, 0.1], [-L1 * 0.3, 0.098], [-L1 * 0.8, 0.09], [-L1 - L2 * 0.3, 0.098], [-L1 - L2 * 0.72, 0.118], [-L1 - L2 * 0.76, 0.08]].map(([y, r], i) => ({ p: [0, y!, 0] as V3, r: r!, f: (a: number) => 1 + 0.06 * Math.sin(a * 4 + i) })), coatP, { skin: ['shL', 'armL', 'foreL'], seg: 9, crease: 50, caps: 'start', hatch: 0.15, shade: (a, v) => 1 + 0.18 * Math.sin(a * 4 + v * 9) }); if (sd < 0) s.loft([-0.06, 0.06].map((d) => ({ p: [0, -L1 * 0.95 + d, 0] as V3, r: 0.106 })), patchA, { skin: ['armL', 'foreL'], seg: 9, crease: 30, noOcc: true }); });
    foreFrame(s, () => { s.loft([-0.018, 0.018].map((d) => ({ p: [0, -L2 * 0.7 + d, 0] as V3, r: 0.108 })), M.strawD, { skin: 'foreL', seg: 8, crease: 30, noOcc: true }); tuft(s, [0, -L2 * 0.74, 0], [0, -1, 0], 12, sd > 0 ? 0.24 : 0.3, 0.13, 0.034, ['foreL', 'handL'], 2 + sd); });
    handFrame(s, () => { for (const [z, x, l] of [[0.06, 0.02, 0.32], [0.0, 0.04, 0.38], [-0.06, 0.02, 0.3], [0.08, -0.06, 0.2]] as const) s.horn([[0, 0.02, z * 0.6], [x + 0.03, -l * 0.45, z * 1.4], [x - 0.02, -l * 0.75, z * 1.9], [x - 0.09, -l, z * 2]], 0.02, M.woodD, { skin: 'handL', seg: 5, steps: 4, taper: 1.6, noOcc: true }); });
  });
  // ---- Beine: links ein gestopftes Hosenbein mit Schuh, rechts nur ein Pfahl
  const l = rig.at('legL'), a = rig.at('footL'); s.loft([[0.06, 0.1], [-0.1, 0.112], [-0.38, 0.09], [-0.42, 0.094], [-0.66, 0.1], [-0.69, 0.08]].map(([y, r]) => ({ p: [l[0], H + y!, 0] as V3, r: r! })), M.plum, { skin: ['legL', 'shinL'], seg: 9, flat: true, crease: 50, hatch: 0.1 }); tuft(s, [l[0], 0.2, 0], [0, -1, 0], 7, 0.12, 0.09, 0.022, 'shinL', 4);
  s.loft([{ p: [a[0], 0.14, -0.01], r: [0.05, 0.055] }, { p: [a[0], 0.08, 0.0], r: [0.062, 0.09] }, { p: [a[0], 0.045, 0.06], r: [0.068, 0.15] }, { p: [a[0], 0.006, 0.065], r: [0.07, 0.165], n: 2.5 }], M.hide, { skin: ['footL', 'toeL'], seg: 8, flat: true, crease: 45, caps: true });
  s.right(() => { s.loft([[0.04, 0.1], [-0.16, 0.11], [-0.26, 0.1], [-0.27, 0.07]].map(([y, r]) => ({ p: [l[0], H + y!, 0] as V3, r: r! })), M.plum, { skin: 'legL', seg: 9, flat: true, crease: 50, hatch: 0.1 }); tuft(s, [l[0], H - 0.25, 0], [0, -1, 0], 7, 0.13, 0.09, 0.022, 'legL', 6); s.loft([[-0.2, 0.05], [-0.4, 0.044]].map(([y, r]) => ({ p: [l[0], H + y!, 0] as V3, r: r!, n: 3.4 })), M.wood, { skin: 'legL', seg: 6, flat: true, crease: 30, hatch: 0.05 }); s.loft([[-0.38, 0.046], [-0.8, 0.042], [-0.87, 0.02]].map(([y, r]) => ({ p: [l[0], H + y!, 0] as V3, r: r!, n: 3.4 })), M.wood, { skin: ['shinL', 'footL'], seg: 6, flat: true, crease: 30, caps: 'end', hatch: 0.05 }); });
  // ---- Kopf: Sack mit schiefen Augenlöchern und Kreuzstichmund
  const cy = c[1] + h * 0.46, S0: Surf = (u, v) => { const q = u * 2 * PI, y = lerp(-0.55, 0.62, v), r = Math.sqrt(Math.max(0.02, 1 - (Math.abs(y) / 0.66) ** 2.6)) * 0.5 * (1 + 0.04 * Math.sin(q * 3 + v * 4)); return [Math.sin(q) * r * h * 0.96, cy + y * h, c[2] + Math.cos(q) * r * h * 1.02 + 0.03 * Math.max(0, Math.cos(q)) ** 2]; }, sk = 'head', from: V3 = [0, cy, c[2]];
  s.cloth(S0, sack, { skin: sk, nu: 16, nv: 8, from, thick: 0.01, crease: 60, hatch: 1.3, shade: (u, v) => 1.02 + 0.12 * Math.sin(u * 6 * PI + v * 3) }); lathe(s, [0, cy - h * 0.52, c[2]], [[h * 0.3, -0.05], [h * 0.22, 0], [h * 0.34, 0.03]], sack, sk, { seg: 9, caps: false }); s.loft([-0.014, 0.014].map((d) => ({ p: [0, cy - h * 0.52 + d, c[2]] as V3, r: h * 0.26 })), M.strawD, { skin: sk, seg: 9, flat: true, crease: 30, noOcc: true });
  for (const g of [1, -1]) { const e = S0((g * 0.095 + 1) % 1, 0.56 + g * 0.015), rr = g > 0 ? 1 : 0.8; s.at([e[0], e[1] - 0.01, e[2] + 0.004], [0, g * 0.5, -g * 0.35], rr, () => { s.ball([0, 0, 0], [0.066, 0.055, 0.028], VOID, { skin: sk, seg: 7, rows: 4, noOcc: true, line: false }); s.ball([0, -0.002, 0.02], [0.03, 0.026, 0.016], M.eye, { skin: sk, seg: 6, rows: 3, noOcc: true, line: false }); }); }
  const mouth: [number, number][] = [[-0.11, 0.36], [-0.06, 0.3], [0, 0.285], [0.06, 0.31], [0.12, 0.38]], M3 = (q: [number, number], o = 0.012): V3 => { const p = S0((q[0] + 1) % 1, q[1]); return [p[0], p[1], p[2] + o]; }; s.tube(mouth.map((q) => M3(q)), 0.011, VOID, { skin: sk, seg: 4, steps: 6, noOcc: true, line: false }); for (const [u, v] of [[-0.09, 0.335], [-0.035, 0.29], [0.03, 0.295], [0.09, 0.345]] as const) s.tube([M3([u, v + 0.055]), M3([u + 0.008, v - 0.055])], 0.009, VOID, { skin: sk, seg: 4, steps: 1, noOcc: true, line: false });
  s.cloth((u, v) => { const p = S0(0.1 + u * 0.09, 0.8 - v * 0.14); return [p[0] * 1.02, p[1], p[2] + 0.008]; }, patchB, { skin: sk, nu: 3, nv: 2, from, thick: 0.004, noOcc: true });
  tuft(s, [0, cy + h * 0.36, c[2] - 0.02], [0, -0.4, -1], 7, 0.2, 0.17, 0.022, sk, 8);
  hat(s, felt, { r: h * 0.52, y: 0.9, rot: [-0.68, 0.1, -0.12], brim: (q) => [h * (1.02 - 0.36 * Math.max(0, Math.cos(q)) + 0.08 * Math.sin(q * 2 + 1) - (Math.abs(q - 4.2) < 0.4 ? 0.22 : 0)), -0.035 + 0.05 * Math.sin(q * 2 + 0.4) - 0.03 * Math.cos(q)], crown: [{ p: [0, -0.02, 0], r: [h * 0.5, h * 0.53] }, { p: [0.0, 0.08, 0], r: [h * 0.46, h * 0.49] }, { p: [0.02, 0.19, -0.02], r: [h * 0.34, h * 0.37] }, { p: [0.05, 0.27, -0.05], r: [h * 0.16, h * 0.18] }, { p: [0.07, 0.29, -0.06], r: 0.01 }], band: M.plumD, bandY: [0.03, 0.024, h * 0.51], nu: 18 });
  feather(s, [[h * 0.42, c[1] + h * 1.0, c[2] + 0.03], [h * 0.62, c[1] + h * 1.35, c[2] - 0.02], [h * 0.58, c[1] + h * 1.72, c[2] - 0.12]], 0.045, crow, sk, { n: 5, quill: crow });
  // ---- Krähe auf dem linken Unterarm; ihr Knochen dreht sie aufrecht
  s.keep(() => {
    s.at(K0, [0, 0, 0], 1.25, () => { const k = 'x_kraehe', q = { skin: k, noOcc: true } as const; s.loft([{ p: [0, 0.06, -0.2], r: [0.045, 0.012] }, { p: [0, 0.08, -0.1], r: [0.045, 0.04] }, { p: [0, 0.105, 0.0], r: [0.066, 0.068] }, { p: [0, 0.16, 0.075], r: [0.055, 0.056] }, { p: [0, 0.205, 0.105], r: [0.043, 0.046] }, { p: [0, 0.225, 0.14], r: [0.03, 0.03] }], crow, { ...q, seg: 7, caps: true, crease: 50 }); s.horn([[0, 0.215, 0.15], [0, 0.21, 0.2], [0, 0.19, 0.245]], 0.022, M.iron, { ...q, seg: 5, steps: 2 }); for (const g of [1, -1]) { s.ball([g * 0.032, 0.225, 0.13], 0.013, M.eye, { ...q, seg: 5, rows: 3, line: false }); s.tube([[g * 0.025, 0.05, 0.0], [g * 0.03, 0.0, 0.01]], 0.009, M.iron, { ...q, seg: 4, steps: 1 }); const w = g > 0 ? 'x_kfl_a' : 'x_kfl_b'; s.cloth((u, v) => [g * (0.05 + 0.3 * v), 0.135 + 0.01 * Math.sin(v * 3), lerp(0.06, -0.13, u) - 0.07 * v * v + 0.02 * Math.sin(u * 16) * v], crow, { skin: w, nu: 5, nv: 3, wear: 0.16, from: [0, 0, 0], thick: 0.012, noOcc: true, hatch: 0 }); } });
  });


  const bend = sway(40, 4, 0.2), wake = slow(5), still = (x: ExtraCtx) => (x.speed > 0.05 || x.clip ? 1 : x.sig === Infinity ? 0 : clamp01(x.sig));
  const life = (x: ExtraCtx) => {
    const P = x.P, k = 1 - wake(x, still(x)); if (x.clip || k < 0.02) return; const to = (i: number, v: number) => { P[i]! += (v - P[i]!) * k; }; hang.R.forEach((v, i) => to(C.R + i, v)); hang.dR.forEach((v, i) => to(C.dR + i, v)); hang.L.forEach((v, i) => to(C.L + i, v)); hang.dL.forEach((v, i) => to(C.dL + i, v));
    for (const [i, v] of [[C.hipR, 0], [C.hipR + 1, 0], [C.spine, 0], [C.chest, 0.02], [C.chest + 1, 0], [C.head, 0.42], [C.head + 1, 0], [C.head + 2, 0.3], [C.fR + 2, 0], [C.fL + 2, 0], [C.hip + 1, 0.0]] as const) to(i, v); P[C.chest + 2]! += 0.02 * Math.sin(x.t * 0.8) * k; // nur der Wind bewegt sie
  };
  const extra = (x: ExtraCtx) => {
    const S = x.S, w = bend(x); pose(S, cross, 0, 0, 0, w.x * 0.5, w.y * 0.5, w.z * 0.6);
    // Krähe: hockt aufrecht, dreht den Kopf ruckweise; beim Wurf fliegt sie davon und kehrt später zurück
    const fly = x.clip === 'throw' || x.clip === 'cast' ? x.u : 0, flap = fly > 0.3 ? Math.sin(x.t * 34) * 0.9 : x.clip && x.clip !== 'throw' ? 0.5 + 0.5 * Math.sin(x.t * 22) : -1.15, p = S.p[bird]!; S.q[bird]!.set(0, Math.sin(0.35 + 0.25 * Math.sign(Math.sin(x.t * 0.7))), 0, Math.cos(0.35 + 0.25 * Math.sign(Math.sin(x.t * 0.7))));
    if (fly > 1.02) { const f = fly - 1.02; if (f > 0.75 && fly < 2.75) { for (const i of [bird, wl, wr]) tuck(S, i, B.foreL); return; } S.q[bird]!.identity(); if (fly < 2.75) { p.z += f * 5; p.y += 0.35 * f; } } S.s[bird] = x.clip === 'death' ? Math.max(0.001, 1 - x.u * 1.5) : 1; if (x.clip === 'death') p.y += x.u * 2.4;
    for (const [i, g] of [[wl, 1], [wr, -1]] as const) { S.follow(i); pose(S, i, g * 0.0, 0, 0, 0, flap < -1 ? g * 0.5 : 0, g * flap * (flap < -1 ? 1 : 0.8), S.s[bird]!); }
  };
  return {
    key: 'scarecrow', geometry: s.finish(), rig, style: 'claw', height: 1.95, extra, life, clips: CLIPS, sense: (q) => (q.action || q.intent?.targetId ? 1 : 0), dissolve: '#e8c878', bound: 2.7, tip: [0, -0.1, 0.32], opts: { wide: 0.05 },
    stance: { hip: [0, -0.06, 0], hipR: [0.06, 0.06, 0.03], spine: [0.1, 0, 0.03], chest: [0.1, 0.02, 0.05], head: [-0.16, 0.03, 0.14], R: [-0.6, -0.52, 0.46], dR: [-0.1, -0.5, 0.9], L: [0.64, -0.34, 0.48], dL: [0.2, -0.3, 0.9], fR: [-0.04, 0, -0.08], fL: [0.04, 0, 0.1] },
    gait: { swing: 0.4, swingR: 0.5, sway: 2, bob: 1.5, stride: 0.8, lift: 0.7, limp: 0.6 },
  };
}

/** Tjark, der Trommler: kugelrund, kahl, mit gewaltigem Schnurrbart, das Wams in Indigo und Leinen gestreift. Vor dem Bauch hängt eine kupferne Kesseltrommel, so breit wie er selbst; von oben sieht man vor allem ihr helles Fell. Das Glied der Kette ist ihr Trommelring. Hinter dem Kopf ragt ein Schellenbaum mit Halbmond auf. In der zweiten Phase reißt das Fell, Licht dringt heraus, und der Schellenbaum bricht ab. */
import * as THREE from 'three';
import type { Actor } from '../../../contracts/sim';
import type { GameSession } from '../../../contracts/app';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { boot, cloth, fist, metal } from '../parts/body';
import { shapeOf, visage, type FaceOpt } from '../parts/face';
import { skirt, skirtChains } from '../parts/gear';
import { gripHand } from '../parts/grip';
import { gesture } from './bosses_gesture';
import { PI, lerp, pose, tuck, type Fn } from './bosses_b_parts';
import { onHead, sleeve, trouser } from './npcs_parts';
import { bell, change, drawTrunk, hanging, ring, size, store, trunkOf, type Row } from './wardens_b_kit';
import { BLACK, BLACKL, HIDE, HIDED, IRON, LINEN, OLDGOLD, SUNHOT, WOOD, bracer, raw, scratched, shed, shinPlate, shoulder, sunLink } from './captains_a_kit';
import { DRUM_CLIPS, DRUM_MOVES, malletGone } from './captains_a_drum_clips';

const INDIGO = cloth('#4f5a7c', '#3d4664', raw), STRIPE = cloth('#d3c4a0', '#b9a982', raw), COPPER = metal('#b97a4c', '#7f8f74', { ...raw, metal: 0.5, noise: 0.35 }), COPPERL = metal('#d79b66', undefined, { ...raw, metal: 0.5 }), HEAD = cloth('#ece0c2', '#d6c7a0', { raw: true, noise: 0.22, glow: 0.16, ao: false }), FELT = cloth('#8c4f3a', '#e0d2b0', raw), HAIR = cloth('#8d5a36', '#6d4329', { raw: true, noise: 0.15 }), INKED: Paint = { c: '#3a3040', raw: true, noise: 0.25, ao: false };
const FACE: FaceOpt = { tone: '#d29f80', deep: '#8c564c', warm: '#cf6f5c', iris: '#4b4a3a', nose: [1.25, 1.75, 0.1], brow: HAIR, browW: 1.8, browTilt: 0.5, lids: 0.5, age: 0.4, jaw: 1.5, cheek: 1.9, long: 0.96, smile: 0.4, lit: 1.42 };
/** Schlägel: Länge bis zur Mitte des Kopfs */ const MAL = 0.56, /** Halbmesser der Trommel, Neigung zum Schläger */ R = 0.5, TILT = -0.2;
/** Abstand zweier Schläge je Phase, wie im Kampf */ const BEAT = [1.1, 0.9] as const;

export function drummer(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.35, legL: 0.33, ankle: 0.12, foot: 0.21, hipW: 0.2, spine: 0.22, chest: 0.27, shW: 0.35, shH: 0.21, neckH: 0.23, neck: 0.06, armU: 0.36, armL: 0.35, head: 0.33 })); rig.pos[3 * 3 + 2] = 0.03; rig.pos[4 * 3 + 2] = 0.06;
  const H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), h = rig.body.head, Y = (t: number) => H + (sh - H) * t, mid: V3 = [0, Y(0.4), 0], sk: Skin = ['chest', 'spine', 'hips'];
  const coat = { y0: Y(0.02), y1: 0.36, r0: [0.42, 0.4] as [number, number], r1: [0.55, 0.52] as [number, number], n: 8, segs: 2, name: 'schoss' }, cn = skirtChains(rig, { ...coat, stiff: 0.09, gravity: 7, drag: 4, pad: 0.05 });
  const DC: V3 = [0, Y(0.62), 0.78], drum = rig.bone('x_trommel', 'spine', DC), skinB = rig.bone('x_trommelfell', 'x_trommel', DC), tear = rig.bone('x_riss', 'x_trommelfell', DC), tree = rig.bone('x_schellen', 'chest', [0, Y(0.8), -0.32]), WR = rig.at('wpnR'), WL = rig.at('wpnL'), malR = rig.bone('x_schlaegel', 'wpnR', WR);
  const TOPY = hd[1] + h * 1.75, BX = [-0.42, -0.21, 0.21, 0.42], bells = BX.map((x, i) => rig.bone('x_glocke' + i, 'x_schellen', [x, TOPY - 0.02 + (Math.abs(x) > 0.3 ? 0.1 : -0.05), -0.36]));
  const s = new Sculpt(rig, detail);

  // ---- Leib: eine Kugel mit Streifen; hinten läuft der Tragriemen über Kreuz
  const T: Row[] = [[-0.3, 0.26, 0.24, 0.25], [-0.1, 0.4, 0.38, 0.35], [0.16, 0.46, 0.45, 0.4], [0.42, 0.455, 0.44, 0.4], [0.68, 0.41, 0.37, 0.36], [0.88, 0.36, 0.27, 0.29], [1.0, 0.27, 0.19, 0.22], [1.12, 0.15, 0.14, 0.16]], trunk = trunkOf(Y, T); drawTrunk(s, Y, T, INDIGO, 0.12);
  for (let i = 0; i < 11; i++) { const a = ((i + 0.5) / 11) * 2 * PI, w = 0.14; s.cloth((u, v) => trunk(a + (u - 0.5) * 2 * w, lerp(1.0, -0.12, v), 0.012 + 0.012 * Math.sin(u * PI)), STRIPE, { skin: sk, nu: 3, nv: 9, from: mid, thick: 0.008, noOcc: true, hatch: 0.05 }); }
  for (const m of [1, -1]) s.cloth((u, v) => { const a = lerp(0.62, PI + 0.35, v) * m, t = v < 0.42 ? lerp(0.6, 1.06, v / 0.42) : lerp(1.06, 0.3, (v - 0.42) / 0.58), q = trunk(a, Math.min(1.04, t) + (u - 0.5) * 0.05, 0.05); return [q[0], q[1] + 0.05 * bell(v, 0.2, 0.42, 0.45, 0.65), q[2] + (u - 0.5) * 0.1 * bell(v, 0.2, 0.42, 0.45, 0.65)]; }, HIDE, { skin: sk, nu: 3, nv: 14, from: mid, thick: 0.016, crease: 50, hatch: 1.4 });
  skirt(s, cn, INDIGO, { ...coat, folds: 0.7, foldN: 11, hem: STRIPE, nu: 28, nv: 4, bulge: 0.2 });
  ring(s, [0, Y(0.06), 0], [[-0.06, 0.42], [-0.05, 0.46], [0.05, 0.465], [0.06, 0.42]], HIDED, ['hips', 'spine'], { seg: 20, k: 0.94 });
  // Rest des Dienstpanzers: Rückenblech, das längst nicht mehr herumreicht
  { const f: Fn = (u, v) => trunk(PI + lerp(-0.85, 0.85, u), lerp(0.9, 0.4, v), 0.05); s.plate(f, BLACK, { skin: sk, trimPaint: BLACKL, nu: 5, nv: 3, trim: 0.09, from: mid, thick: 0.03, crease: 18, studs: 5 }); scratched(s, f, [0.5, 0.52], [0.24, 0.3], sk, mid, 0.045); }

  // ---- Arme, Beine
  s.both((sd) => { sleeve(s, INDIGO, { r0: 0.15, r1: 0.09, to: 0.62, puff: 0.35, folds: 1.6, cuff: STRIPE, cuffLen: 0.1, cuffR: 0.015 }); sleeve(s, LINEN, { from: 0.5, r0: 0.085, r1: 0.075, to: 0.93, folds: 1 }); if (sd > 0) shoulder(s, { k: 1.16, lames: 1, up: 0.03 }); bracer(s, { k: 1.25, p: HIDE, edge: HIDED }); fist(s, { ...cloth(FACE.tone, undefined, raw), stipple: true }, { size: 1.8 });
    trouser(s, LINEN, { r: 1.4, baggy: 0.18, to: 0.62 }); boot(s, HIDED, { size: 1.9, shaft: 0.72, sole: IRON, toe: 0.12 }); shinPlate(s, { k: 1.35 }); });

  // ---- Kopf: kahl, Ohren mit Wolle verstopft, Schnurrbart wie zwei Hörner, dreifaches Kinn
  visage(s, FACE); const sp = shapeOf(FACE), at = onHead(s, sp, 0.006);
  s.both(() => { const q = at(0.06, -0.38); s.horn([[0.0, q[1] + h * 0.02, q[2] + 0.03], [h * 0.2, q[1] - h * 0.06, q[2] + 0.04], [h * 0.46, q[1] - h * 0.02, q[2] - 0.02], [h * 0.68, q[1] + h * 0.2, q[2] - 0.04], [h * 0.62, q[1] + h * 0.38, q[2] - 0.03]], h * 0.13, HAIR, { skin: 'head', seg: 7, steps: 9, flat: 0.8, taper: 1.9, noOcc: true, hatch: 0.1 }); s.ball([h * 0.42, hd[1] + h * 0.45, hd[2]], [0.03, 0.04, 0.035], HEAD, { skin: 'head', seg: 7, rows: 4, noOcc: true });
    s.horn([[h * 0.3, hd[1] + h * 0.72, hd[2] - h * 0.2], [h * 0.42, hd[1] + h * 0.6, hd[2] - h * 0.18], [h * 0.4, hd[1] + h * 0.3, hd[2] - h * 0.12]], 0.05, HAIR, { skin: 'head', seg: 6, steps: 4, flat: 0.6, noOcc: true }); });
  for (const [y, w, z] of [[-0.03, 0.34, 0.24], [-0.13, 0.4, 0.2]] as const) s.ball([0, hd[1] + y * h, hd[2] + z * h], [w * h, 0.1 * h, 0.24 * h], { ...cloth(FACE.tone, FACE.deep, { raw: true, noise: 0.05, glow: 0.2, ao: false }), stipple: true }, { skin: ['head', 'neck'], seg: 10, rows: 4, noOcc: true });
  s.loft([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const a = (i / 8) * 2 * PI; return { p: [Math.sin(a) * 0.19, sh + 0.12 + 0.02 * Math.cos(a), Math.cos(a) * 0.17 + 0.01] as V3, r: 0.055 }; }), STRIPE, { skin: ['chest', 'neck'], seg: 6, crease: 60, hatch: 0.9 }); // Wulstkragen
  s.at([0, hd[1] + h * 0.74, hd[2] - 0.01], [-0.16, 0, 0.1], 1, () => { s.loft([[0, 0.44], [0.06, 0.45], [0.2, 0.36], [0.28, 0.2], [0.3, 0.02]].map(([y, r]) => ({ p: [0, y! * h, 0] as V3, r: [r! * h, r! * h * 1.1] as [number, number], n: 2.4 })), BLACK, { skin: 'head', seg: 10, flat: true, caps: 'end', crease: 18 }); ring(s, [0, 0.03 * h, 0], [[-0.02, 0.43 * h], [-0.014, 0.49 * h], [0.016, 0.49 * h], [0.022, 0.43 * h]], BLACKL, 'head', { seg: 10, k: 1.1 }); });

  // ---- Trommel: Kupferkessel, Spannreif mit Schrauben, Fell mit aufgemalter, zerkratzter Sonne
  s.keep(() => {
    s.at(DC, [TILT, 0, 0], 1, () => {
      const k = 'x_trommel'; s.loft([[-0.62, 0.12], [-0.6, 0.2], [-0.5, 0.34], [-0.34, 0.45], [-0.14, R * 0.985], [0, R]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r!, f: (a: number) => 1 + 0.012 * Math.sin(a * 5 + y! * 20) })), COPPER, { skin: k, seg: 22, flat: true, caps: 'start', crease: 50, hatch: 1.4 });
      for (const [y, r] of [[-0.3, 0.468], [-0.47, 0.375]] as const) ring(s, [0, y, 0], [[-0.018, r * 0.97], [-0.014, r * 1.04], [0.014, r * 1.05], [0.018, r]], COPPERL, k, { seg: 20 });
      ring(s, [0, 0, 0], [[-0.07, R * 0.98], [-0.06, R * 1.08], [0.04, R * 1.08], [0.05, R * 1.0], [0.045, R * 0.96]], BLACK, k, { seg: 24 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI + PI / 8, x = Math.sin(a), z = Math.cos(a); s.tube([[x * R * 1.1, 0.07, z * R * 1.1], [x * R * 1.1, -0.16, z * R * 1.08]], 0.022, BLACKL, { skin: k, seg: 5, steps: 1, noOcc: true }); s.tube([[x * R * 1.1 - z * 0.05, 0.08, z * R * 1.1 + x * 0.05], [x * R * 1.1 + z * 0.05, 0.08, z * R * 1.1 - x * 0.05]], 0.018, OLDGOLD, { skin: k, seg: 5, steps: 1, noOcc: true }); }
      s.loft([[0.026, R * 0.97], [0.034, R * 0.7], [0.038, R * 0.35], [0.04, 0.02]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), HEAD, { skin: 'x_trommelfell', seg: 24, flat: true, caps: 'end', crease: 60, noOcc: true, hatch: 0.6 });
      const face: Fn = (u, v) => [(u - 0.5) * 2 * R, 0.04, (v - 0.5) * 2 * R], fo = { skin: 'x_trommelfell', from: [0, -1, 0] as V3 }; scratched(s, face, [0.5, 0.5], [0.23, 0.23], 'x_trommelfell', [0, -1, 0], 0.008); s.crack(face, Array.from({ length: 21 }, (_, i): [number, number] => [0.5 + 0.41 * Math.sin((i / 20) * 2 * PI), 0.5 + 0.41 * Math.cos((i / 20) * 2 * PI)]), 0.016, INKED, { ...fo, lift: 0.006, even: true });
      // Riss der zweiten Phase: helles Licht zwischen aufgerollten Lappen
      const lines: [number, number][][] = [[[0.5, 0.5], [0.62, 0.42], [0.7, 0.44], [0.86, 0.3]], [[0.5, 0.5], [0.4, 0.6], [0.36, 0.72], [0.22, 0.8]], [[0.5, 0.5], [0.44, 0.36], [0.3, 0.3], [0.2, 0.2]], [[0.5, 0.5], [0.6, 0.62], [0.62, 0.76], [0.74, 0.88]]]; for (const l of lines) s.crack((u, v) => face(u, v), l, 0.045, SUNHOT, { skin: 'x_riss', from: [0, -1, 0], lift: 0.02 });
      for (const [x, z, a] of [[0.07, -0.05, 0.6], [-0.09, 0.08, 3.6], [-0.06, -0.1, 2.2], [0.09, 0.12, 5.2]] as const) s.horn([[x, 0.05, z], [x + Math.sin(a) * 0.05, 0.12, z + Math.cos(a) * 0.05], [x + Math.sin(a) * 0.12, 0.11, z + Math.cos(a) * 0.12]], 0.05, HEAD, { skin: 'x_riss', seg: 5, steps: 3, flat: 0.3, noOcc: true });
      s.at([0, -0.24, R * 0.99], [0.12, 0, 0], 1, () => { s.ball([0, 0.2, -0.01], [0.07, 0.06, 0.06], BLACKL, { skin: k, seg: 7, rows: 4, noOcc: true }); sunLink(s, 0.14, 0.23, 0.042, k); }); });
  });

  // ---- Schellenbaum auf dem Rücken
  s.keep(() => {
    { const k = 'x_schellen', z = -0.37; s.tube([[0, Y(0.3), -0.4], [0.01, Y(0.9), -0.42], [0, TOPY + 0.16, z]], 0.028, WOOD, { skin: k, seg: 6, steps: 5, hatch: 0 }); for (const y of [0.42, 0.82]) s.tube([[-0.13, Y(y), -0.27], [-0.04, Y(y), -0.43], [0.05, Y(y), -0.43], [0.14, Y(y), -0.27]], 0.024, IRON, { skin: ['spine', 'chest'], seg: 5, steps: 6, noOcc: true }); s.tube(Array.from({ length: 9 }, (_, i): V3 => { const t = i / 8 - 0.5; return [t * 1.0, TOPY + 0.55 * t * t * 1.6, z + 0.01]; }), (t) => 0.018 + 0.03 * Math.sin(t * PI), OLDGOLD, { skin: k, seg: 6, steps: 12, flat: 0.6, crease: 30, noOcc: true }); s.ball([0, TOPY + 0.2, z], 0.055, OLDGOLD, { skin: k, seg: 7, rows: 5, noOcc: true });
      BX.forEach((x, i) => { const y = TOPY - 0.02 + (Math.abs(x) > 0.3 ? 0.1 : -0.05), b = 'x_glocke' + i, r = Math.abs(x) > 0.3 ? 0.085 : 0.07; s.tube([[x, y + 0.03, z], [x, y - 0.05, z]], 0.01, IRON, { skin: b, seg: 4, steps: 1, noOcc: true }); s.loft([[-0.04, 0.02], [-0.06, r * 0.6], [-0.13, r * 0.8], [-0.18, r * 1.15], [-0.19, r * 1.0], [-0.17, r * 0.5]].map(([d, q]) => ({ p: [x, y + d!, z] as V3, r: q! })), COPPERL, { skin: b, seg: 8, crease: 35, noOcc: true }); s.ball([x, y - 0.2, z], 0.024, IRON, { skin: b, seg: 5, rows: 3, noOcc: true }); }); }
  });

  // ---- Schlägel: links und rechts gleich, dicke Filzköpfe
  const mallet = (k: string) => { const o = { skin: k, noOcc: true } as const; s.tube([[0, -0.12, 0], [0, MAL, 0]], 0.026, WOOD, { ...o, seg: 6, steps: 3, hatch: 0 }); s.ball([0, -0.13, 0], 0.04, WOOD, { ...o, seg: 6, rows: 4 }); s.loft([[MAL - 0.1, 0.03], [MAL - 0.09, 0.08], [MAL - 0.03, 0.115], [MAL + 0.04, 0.115], [MAL + 0.1, 0.08], [MAL + 0.12, 0.02]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r!, f: (a: number) => 1 + 0.05 * Math.cos(a * 6) })), FELT, { ...o, seg: 10, caps: true, crease: 55, hatch: 0.1 }); ring2(k); }, ring2 = (k: string) => s.loft([[MAL - 0.14, 0.03], [MAL - 0.13, 0.046], [MAL - 0.09, 0.05], [MAL - 0.08, 0.03]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), HIDED, { skin: k, seg: 7, noOcc: true, crease: 30 });
  s.weapon('R', () => mallet('x_schlaegel')); s.weapon('L', (k) => mallet(k)); void WL;

  const hang = BX.map((_, i) => hanging(60 + i * 7, 4)), v = new THREE.Vector3(), q0 = new THREE.Quaternion(), beatOf = store(() => ({ off: 0, hit: 0, last: -1 })), restZ = new THREE.Vector3();
  /** Lage im Takt: k = 0..1 seit dem letzten Schlag, n = dessen Nummer (0 = der vierte, der die Welle löst). Der Zähler der Simulation stellt die Uhr */
  const beat = (c: ExtraCtx) => { const m = beatOf(c.S), T = BEAT[c.phase > 1 ? 1 : 0]; if (Number.isFinite(c.sig) && c.sig !== m.last) { m.last = c.sig; m.off = c.clock - (c.sig % 4) * T; } const x = ((((c.clock - m.off) / T) % 4) + 4) % 4; return { n: Math.floor(x), k: x % 1, T }; };
  const extra = (c: ExtraCtx) => {
    const S = c.S, t = c.act === 'phase' ? c.at : c.pt, m = beatOf(c.S); // Trommel hängt am Riemen: bleibt nahezu im Lot und federt beim Schlag
    q0.copy(S.q[B.spine]!); v.copy(S.p[drum]!); S.q[drum]!.slerp(q0.setFromAxisAngle(restZ.set(0, 1, 0), 2 * Math.atan2(S.q[B.spine]!.y, S.q[B.spine]!.w)), 0.72);
    const b = beat(c), strike = !c.clip && !c.speed ? Math.exp(-b.k * b.T * 9) * (b.n ? 0.5 : 1) : c.clip === 'castGround' && c.u > 0.9 && c.u < 2.4 ? 0.5 + 0.5 * Math.abs(Math.sin(c.t * 24)) : 0; m.hit += (strike - m.hit) * Math.min(1, 40 * c.dt); S.p[drum]!.y -= 0.02 * m.hit; S.follow(skinB); S.follow(tear); S.p[skinB]!.y -= 0.03 * m.hit; S.p[tear]!.y -= 0.03 * m.hit;
    size(S, tear, change(c, 1.2, 0.35), skinB); shed(S, tree, B.chest, c.phase, t, 1.3, [0.9, 1.2, -1.4], 4); BX.forEach((x, i) => { const g = bells[i]!; if (S.s[tree]! < 0.9) { S.follow(g); return; } S.follow(g); v.copy(S.p[g]!); hang[i]!(c, g, v, 0, 0.12 * m.hit * (i % 2 ? 1 : -1), 0.1 * Math.sin(c.t * 5 + i) * c.speed); void x; });
    if (malletGone(c.act, c.u)) tuck(S, malR, B.wpnR); else pose(S, malR, 0, 0, 0);
  };
  // Der Takt hört nie auf: beide Hände wechseln sich ab, jeder vierte Schlag kommt mit beiden zugleich
  const life = (c: ExtraCtx) => {
    if (c.clip) return; const p = c.P, b = beat(c), w = Math.min(1, c.speed * 3), down = (k: number) => bell(k, 0.72, 0.985, 1.02, 1.16), k0 = b.k, near = Math.max(down(k0), down(k0 + 1)), lift = bell(k0, 0.3, 0.7, 0.78, 0.98), next = k0 > 0.2 ? (b.n + 1) % 4 : b.n, big = next === 0, rt = big || next % 2 === 1, lt = big || next % 2 === 0, A = big ? 1.5 : 0.8;
    for (const [on, o, d] of [[rt, C.R, C.dR], [lt, C.L, C.dL]] as const) if (on) { p[o + 1]! += (0.2 * lift * A - 0.13 * near); p[d + 1]! += 0.7 * lift * A - 0.5 * near; } p[C.chest]! += -0.05 * lift * A + 0.05 * near * A; p[C.head]! += 0.07 * near * A - 0.04 * lift; p[C.hip + 1]! -= 0.02 * near * A; p[C.head + 2]! += 0.06 * Math.sin(((b.n + b.k) / 4) * 2 * PI); p[C.spine]! -= 0.05 * w;
    const g = gesture(c, 6, 2), k = g.k; if (!k) return; p[C.head + 1]! += 0.6 * Math.sin(g.u * PI * 2) * k; if (g.n % 2) p[C.head]! -= 0.2 * k; };
  gripHand(s, 'R', { c: '#e7bd9f', stipple: true, noise: 0.05 }, 1.4); gripHand(s, 'L', { c: '#e7bd9f', stipple: true, noise: 0.05 }, 1.4); // Töne der Modelldatei
  return {
    key: 'cap_drummer', geometry: s.finish(), rig, style: 'dual', height: 2.2, size: 1.1, bound: 3, tip: [0, 0, MAL], extra, life, sense: (a: Actor, w: GameSession) => { for (const z of w.state.zones) if (z.look === 'kettle_count' && z.ownerId === a.id) return Math.round((z.progress ?? 0) * 4); return Infinity; }, clips: DRUM_CLIPS, moves: DRUM_MOVES, dissolve: '#ffd58a', wind: 0.6, opts: { wide: 0.09, toeOut: 0.34, reach: 0 },
    stance: { hip: [0, -0.06, -0.04], hipR: [-0.06, 0, 0], spine: [-0.08, 0, 0], chest: [-0.02, 0, 0], head: [0.02, 0, 0], R: [-0.02, -0.2, 0.7], dR: [0.46, -0.14, 0.86], L: [0.02, -0.2, 0.7], dL: [-0.46, -0.14, 0.86], fR: [-0.03, 0, -0.05], fL: [0.03, 0, 0.08] },
    gait: { swing: 0, swingR: 0, stride: 0.85, bob: 1.3, sway: 2, lean: 0.3 },
  };
}

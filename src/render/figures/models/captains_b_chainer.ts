/** Bodo, der Kettenknecht: ein Riese mit blankem Oberkörper, der ganz vorn an der Sonnenkette zog. Quer über den Schultern liegt noch sein eisernes Zugjoch, um beide Arme ist die Kette gewickelt; das Glied auf der Brust hält beide Enden zusammen. In der zweiten Phase bricht er das Joch entzwei und lässt mehr Kette von den Armen. */
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt } from '../core/sculpt';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { arm, armFrame, boot, cloth, fist, leather, metal, neck, torso } from '../parts/body';
import { limbPaint, shapeOf, visage, type FaceOpt } from '../parts/face';
import { chainSkin, skirtChains } from '../parts/gear';
import { gesture } from './bosses_gesture';
import { PI, lerp, tuck, type Fn } from './bosses_b_parts';
import { beard, trouser } from './npcs_parts';
import { DUTY, DUTYL, Strand, duty, link, raw, ring, shed, sunLink, wound } from './captains_b_kit';
import { CHAINER_CLIPS, CHAINER_MOVES, REST_L, REST_R, chainAt } from './captains_b_chainer_clips';

const RUST = metal('#b3693f', '#8a5038', { ...raw, noise: 0.35, metal: 0.25 }), RUSTD = metal('#7c4a38', '#5f3b32', { ...raw, noise: 0.35, metal: 0.25 }), PANTS = cloth('#7d8872', '#616b59', raw), PATCH = cloth('#8b8566', undefined, raw), HIDE = leather('#8d7355', '#6a5743', raw), HIDED = leather('#55493f', '#433a35', raw), IRONL = metal('#a19fa8', '#7d7b87', { ...raw, metal: 0.4 }), HAIR = cloth('#a8a297', '#86827b', { raw: true, noise: 0.14 });
const FACE: FaceOpt = { tone: '#b98a6c', deep: '#6f4a40', warm: '#b86c54', iris: '#4a5a48', nose: [1.0, 1.55, 0.9], brow: HAIR, browW: 1.7, browTilt: 0.5, browRidge: 1.5, lids: 0.35, age: 0.8, jaw: 1.35, cheek: 1.3, smile: -0.7, stubble: 0.3, lit: 1.35 };
/** Glieder der freien Enden rechts und links, Abstand */ export const LINKS_R = 13, LINKS_L = 11, GAP = 0.19;

export function capChainer(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.47, legL: 0.45, ankle: 0.12, foot: 0.24, hipW: 0.18, spine: 0.24, chest: 0.33, shW: 0.47, shH: 0.27, neckH: 0.3, neck: 0.05, armU: 0.5, armL: 0.5, head: 0.31 })); rig.pos[3 * 3 + 2] = 0.09; rig.pos[4 * 3 + 2] = 0.17;
  const H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), h = rig.body.head, Y = (t: number) => H + (sh - H) * t, LA = rig.body.armU + rig.body.armL;
  const kilt = { y0: Y(0.05), y1: 0.5, r0: [0.36, 0.31] as [number, number], r1: [0.5, 0.45] as [number, number], n: 8, segs: 2, name: 'schurz' }, kn = skirtChains(rig, { ...kilt, stiff: 0.12, gravity: 9, drag: 5, pad: 0.05 });
  const JY = sh + 0.2, JZ = -0.27, joch = [1, -1].map((m, i) => rig.bone('x_joch' + i, 'chest', [m * 0.4, JY, JZ])) ; [1, -1].forEach((m) => rig.chain(m > 0 ? 'jl' : 'jr', 'x_joch' + (m > 0 ? 0 : 1), [[m * 0.86, JY - 0.06, JZ], [m * 0.87, JY - 0.24, JZ], [m * 0.875, JY - 0.46, JZ]], { stiff: 0.02, gravity: 14, drag: 3, collide: false }));
  const WR = rig.at('wpnR'), WL = rig.at('wpnL'), CR = Array.from({ length: LINKS_R }, (_, i) => rig.bone('x_kr' + i, 'chest', [WR[0], WR[1], WR[2] + i * GAP])), CL = Array.from({ length: LINKS_L }, (_, i) => rig.bone('x_kl' + i, 'chest', [WL[0], WL[1], WL[2] + i * GAP]));
  const s = new Sculpt(rig, detail), SK = limbPaint(FACE), mid: V3 = [0, Y(0.5), 0];

  // ---- Leib: Brustkasten wie ein Fass, darunter Bauch
  torso(s, SK, { chest: 1.12, waist: 2.75, hip: 1.35, depth: 2.35, belly: 1.0, muscle: 1.15 });
  s.both(() => { s.ball([0.21, Y(0.76), 0.2], [0.21, 0.14, 0.1], SK, { skin: 'chest', seg: 10, rows: 6 }); s.loft([[0.05, 0.2, 0.07], [0.16, 0.14, 0.11], [0.3, 0.05, 0.12], [0.43, -0.08, 0.1]].map(([x, y, r]) => ({ p: [x!, sh + y! * 0.9, -0.03] as V3, r: [r!, r! * 1.2] as [number, number] })), SK, { skin: ['chest', 'shL'], seg: 8, caps: true }); }); neck(s, SK, 2.2);
  // alte Narben vom Gurt
  for (const [a, b, t] of [[2.6, 3.3, 0.8], [2.7, 3.5, 0.68], [3.0, 3.7, 0.56]] as const) s.tube([0, 0.33, 0.66, 1].map((k): V3 => { const x = lerp(a, b, k); return [Math.sin(x) * 0.44, Y(t) + 0.03 * k, Math.cos(x) * 0.275]; }), 0.012, limbPaint(FACE, '#d9ab90'), { skin: ['chest', 'spine'], seg: 4, steps: 5, noOcc: true, line: false });

  // ---- Zuggeschirr: zwei Ketten laufen vom Rücken über die Schultern zum Glied auf der Brust und unter den Armen zurück
  s.keep(() => {
    const G: V3 = [0, Y(0.62), 0.345];
    { const pts = (m: number): V3[] => [[m * 0.07, G[1] + 0.12, G[2] + 0.01], [m * 0.2, Y(0.86), 0.33], [m * 0.29, sh + 0.13, 0.16], [m * 0.3, sh + 0.2, -0.05], [m * 0.24, sh + 0.03, -0.26], [m * 0.1, Y(0.66), -0.33]], low = (m: number): V3[] => [[m * 0.07, G[1] - 0.12, G[2] + 0.01], [m * 0.27, Y(0.44), 0.31], [m * 0.43, Y(0.46), 0.08], [m * 0.4, Y(0.52), -0.16], [m * 0.1, Y(0.6), -0.33]];
      for (const m of [1, -1]) for (const [l, n] of [[pts(m), 10], [low(m), 9]] as const) run(s, l, n, 0.055, 0.021, ['chest', 'spine', m > 0 ? 'shL' : 'shR']); }
    duty(s, (u, v) => { const x = u * 2 - 1, y = v * 2 - 1, k = 1 - 0.3 * Math.abs(y) ** 2; return [x * 0.17 * k, G[1] - y * 0.2, G[2] - 0.035 - 0.05 * x * x]; }, 'chest', mid, { nu: 4, nv: 4, mark: false, thick: 0.03, trim: 0.14, inner: true }); sunLink(s, [G[0], G[1], G[2] + 0.045], [0.02, 0, 0.12], 0.092, 0.15, 0.031, 'chest');

    // ---- Joch: geschmiedeter Balken aus zwei Hälften, in der Mitte vernietet, Kerben für den Nacken, an den Enden Haken mit Kettenresten
    s.both((sd) => { const k = sd > 0 ? 'x_joch0' : 'x_joch1', o = { skin: k, noOcc: false } as const; s.loft([[0.0, 0.15, 0.0], [0.04, 0.155, 0], [0.16, 0.13, 0.01], [0.34, 0.135, 0.03], [0.6, 0.12, 0.02], [0.82, 0.105, -0.01], [0.9, 0.1, -0.02], [0.91, 0.06, -0.02]].map(([x, r, y]) => ({ p: [x!, JY + y!, JZ] as V3, r: [r!, r! * 0.86] as [number, number], n: 5 })), DUTY, { ...o, seg: 12, caps: true, crease: 26, hatch: 1.36 });
      for (const x of [0.07, 0.5, 0.86]) s.loft([[x - 0.035, 0.12], [x - 0.03, 0.155], [x + 0.03, 0.155], [x + 0.035, 0.12]].map(([q, r]) => ({ p: [q!, JY + (x === 0.5 ? 0.024 : -0.004), JZ] as V3, r: [r!, r! * 0.88] as [number, number], n: 5 })), DUTYL, { ...o, seg: 12, crease: 26, inner: true });
      s.tube([[0.86, JY - 0.07, JZ], [0.86, JY - 0.16, JZ + 0.03], [0.88, JY - 0.15, JZ - 0.05], [0.87, JY - 0.08, JZ - 0.04]], 0.026, IRONL, { ...o, seg: 6, steps: 6 });
      s.horn([[0.9, JY, JZ], [1.0, JY + 0.02, JZ], [1.07, JY + 0.12, JZ]], 0.055, DUTYL, { ...o, seg: 6, steps: 4 });
      for (let i = 0; i < 3; i++) s.at([0.868, JY - 0.2 - i * 0.12, JZ], [PI / 2, i % 2 ? PI / 2 : 0, 0], 1, () => link(s, [0, 0, 0], 0.045, 0.08, 0.02, i % 2 ? RUST : RUSTD, (sd > 0 ? 'jl' : 'jr') + (i > 1 ? 1 : 0), 0)); });
    duty(s, (u, v) => [lerp(0.13, 0.46, u), JY + 0.02 + lerp(0.115, -0.115, v), JZ - 0.118], 'x_joch0', [0.3, JY, 0], { nu: 4, nv: 3, thick: 0.02, inner: true, r: [0.2, 0.26] });
  });

  // ---- Hüfte: breiter Gurt, Lederschurz in Streifen, Dienstplatte vorn, Schellen am Gurt
  ring(s, [0, Y(0.1), 0.02], [[-0.085, 0.32], [-0.075, 0.385], [0.075, 0.38], [0.085, 0.32]], HIDED, ['hips', 'spine'], { seg: 18, k: 0.88 }); s.both(() => s.plate((u, v) => { const a = lerp(0.16, 0.6, u); return [Math.sin(a) * 0.39, Y(0.1) + (0.5 - v) * 0.13, 0.02 + Math.cos(a) * 0.345]; }, DUTY, { skin: ['hips', 'spine'], nu: 3, nv: 2, trim: 0.14, trimPaint: IRONL, from: [0, H, 0], thick: 0.02 }));
  const rk = chainSkin(rig, kn, true) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[], strip = (a0: number, a1: number, y1: number): Fn => (u, v) => { const a = lerp(a0, a1, u), k = v ** 0.8; return [Math.sin(a) * lerp(kilt.r0[0], kilt.r1[0], k), lerp(kilt.y0, y1, v), 0.02 + Math.cos(a) * lerp(kilt.r0[1], kilt.r1[1], k)]; };
  for (let i = 0; i < 8; i++) { const a0 = i * PI / 4 + 0.08 + 0.3, a1 = a0 + 0.64, y1 = 0.5 + 0.09 * Math.sin(i * 2.3), f = strip(a0, a1, y1); s.cloth(f, i % 3 === 1 ? HIDE : HIDED, { skin: (x, y, z, u, v) => rk(x, y, z, ((lerp(a0, a1, u) / (2 * PI)) % 1 + 1) % 1, v), nu: 3, nv: 4, from: [0, 0.8, 0], thick: 0.03, crease: 55, hatch: 0.1, hem: DUTYL, hemW: 0.1 }); }
  duty(s, (u, v) => { const q = strip(-0.38, 0.38, 0.5)(u, v * (1 - 0.28 * Math.abs(u * 2 - 1))); return [q[0] * 1.05, q[1], q[2] * 1.06 + 0.02]; }, (x, y, z, u, v) => rk(x, y, z, (lerp(-0.38, 0.38, u) / (2 * PI) + 1) % 1, v), [0, 0.8, 0], { nu: 5, nv: 4, r: [0.24, 0.2], c: [0.5, 0.42], thick: 0.026 });
  s.keep(() => {
    for (const [a, r] of [[1.25, 0.1], [1.75, 0.085], [-1.5, 0.095]] as const) s.at([Math.sin(a) * 0.375, Y(-0.02), Math.cos(a) * 0.3], [PI / 2 - 0.12, a, 0], 1, () => shackle(s, [0, 0, r + 0.03], r, 0.032, IRONL, 'hips')); // Schellen für andere
  });

  // ---- Beine
  s.both((sd) => { trouser(s, PANTS, { r: 1.85, baggy: 0.12, to: 0.76, ...(sd > 0 ? { patch: PATCH } : {}) }); boot(s, HIDED, { size: 2.3, shaft: 0.4, sole: DUTY, toe: 0.12 }); const a = rig.at('shinL'); for (const y of [-0.2, -0.27, -0.34]) ring(s, [a[0], a[1] + y, -0.01], [[-0.022, 0.1], [-0.016, 0.142], [0.016, 0.142], [0.022, 0.1]], HIDE, 'shinL', { seg: 9 }); });

  // ---- Arme: nackt und dick, die Kette von der Schulter bis zum Handgelenk gewickelt; links geschwärzte Dienstkachel
  s.both((sd) => { arm(s, SK, { r: 2.15, muscle: 1.22 }); fist(s, SK, { size: 2.7 });
    s.keep(() => {
      armFrame(s, () => { const R = (t: number) => (t < 0.45 ? lerp(0.168, 0.125, t / 0.45) : t < 0.7 ? 0.137 : lerp(0.137, 0.1, (t - 0.7) / 0.3)); for (const [a, b, n, tn] of [[0.17, 0.46, 12, 2.0], [0.56, 0.93, 15, 3.1]] as const) wound(s, (t) => [0.003, -lerp(a, b, t) * LA, 0], (t) => R(lerp(a, b, t)) + 0.012, tn, n, { r: 0.047, l: 0.078, w: 0.021 }, sd > 0 ? [RUST, RUSTD] : [RUSTD, RUST], (t: number) => (lerp(a, b, t) < 0.46 ? 'armL' : 'foreL'), a * 3); s.loft([[0.95, 0.06], [0.955, 0.108], [1.0, 0.108], [1.005, 0.06]].map(([t, r]) => ({ p: [0, -t! * LA + 0.0, 0] as V3, r: r! })), IRONL, { skin: 'foreL', seg: 10, crease: 28, noOcc: true }); }); }); });
  s.keep(() => {
    { const a = rig.at('armL'), k = (g: number, y: number): Fn => (u, v) => { const x = u * 2 - 1, e = lerp(1.25, -0.35, v), r = 0.235 + g; return [a[0] - 0.04 + Math.cos(e) * r * (1.05 - 0.24 * x * x), a[1] + y + Math.sin(e) * (0.19 + g), x * 0.235 * (1 - 0.12 * Math.abs(e))]; }; duty(s, k(0.02, 0.0), () => ['shL', 0.7, 'armL', 0.3], [a[0] - 0.1, a[1] - 0.1, 0], { nu: 6, nv: 5, inner: true, r: [0.19, 0.2], c: [0.5, 0.55], thick: 0.032 }); duty(s, (u, v) => { const q = k(0.0, -0.12)(u, 0.5 + v * 0.5); return q; }, () => ['shL', 0.35, 'armL', 0.65], [a[0] - 0.1, a[1] - 0.2, 0], { nu: 6, nv: 2, inner: true, mark: false }); }
  });

  // ---- Kopf: kahl, tief zwischen den Schultern, grauer Backenbart, eiserner Halsreif
  visage(s, FACE); beard(s, HAIR, shapeOf(FACE), { len: h * 0.62, n: 7, rows: 3, w: 1.05, r: 0.055, wide: 1.6, fork: 0.7, moustache: 1.3 });
  s.tube([[0.1, hd[1] + h * 0.93, hd[2] + 0.1], [0.05, hd[1] + h * 0.99, hd[2] - 0.02], [0.06, hd[1] + h * 0.9, hd[2] - 0.13]], 0.011, limbPaint(FACE, '#e0b49a'), { skin: 'head', seg: 4, steps: 5, noOcc: true, line: false });
  s.keep(() => {
    s.at([0, sh + 0.17, 0.07], [0.42, 0, 0], 1, () => ring(s, [0, 0, 0], [[-0.05, 0.165], [-0.04, 0.2], [0.04, 0.2], [0.05, 0.165]], IRONL, ['chest', 'neck'], { seg: 14 })); s.tube([[-0.03, sh + 0.1, 0.27], [0, sh + 0.05, 0.31], [0.03, sh + 0.1, 0.27]], 0.018, IRONL, { skin: 'chest', seg: 5, steps: 5 });
  });

  // ---- freie Kettenenden: werden zum Ende hin schwerer, außen je eine gesprengte Schelle
  s.keep(() => {
    for (const [W, n, nm, big] of [[WR, LINKS_R, 'x_kr', 1], [WL, LINKS_L, 'x_kl', 0]] as const) for (let i = 0; i < n; i++) { const p: V3 = [W[0], W[1], W[2] + i * GAP], w = 1 + 0.22 * (i / n); if (i < n - 1) link(s, p, 0.066 * w, 0.122 * w, 0.028 * w, i % 2 ? RUST : RUSTD, nm + i, i % 2 ? PI / 2 : 0); else s.at([p[0], p[1], p[2] + 0.09], [PI / 2, 0, 0], 1, () => { shackle(s, [0, 0, 0], big ? 0.17 : 0.13, big ? 0.075 : 0.055, IRONL, nm + i, true); if (big) for (let k = 0; k < 5; k++) { const a = 0.7 + k * 0.97; s.horn([[Math.sin(a) * 0.18, 0, Math.cos(a) * 0.18], [Math.sin(a) * 0.28, 0, Math.cos(a) * 0.28]], 0.045, DUTYL, { skin: nm + i, seg: 5, steps: 2, noOcc: true, taper: 1 }); } }); }
  });

  const sR = new Strand(CR, GAP, 0.07), sL = new Strand(CL, GAP, 0.07), out = Array.from({ length: 9 }, () => 0), v = new THREE.Vector3(), z = new THREE.Vector3();
  const extra = (c: ExtraCtx) => {
    const S = c.S, walk = Math.min(1, c.speed * 2.5);
    for (const [i, st, w] of [[0, sR, B.wpnR], [1, sL, B.wpnL]] as const) {
      const P = st.P, root = P[0]!.copy(S.p[w]!), k = chainAt(i ? 'L' : 'R', c.clip, c.act, c.u, c.at, out); z.set(0, 0, 1).applyQuaternion(S.q[w]!); root.addScaledVector(z, 0.02);
      const rest = i ? REST_L : REST_R; P[1]!.copy(root); P[1]!.y -= 0.36; P[1]!.z += 0.02 - 0.12 * walk; const sw = 0.05 * Math.sin(c.t * 1.2 + i * 2);
      P[2]!.set(rest[0] + root.x * 0.5 + sw, 0.07, lerp(rest[2], root.z - 0.7, walk)); P[3]!.set(rest[3] + root.x * 0.5 + sw * 1.5, 0.07, lerp(rest[5], root.z - 1.75, walk)); if (k > 0) { P[1]!.lerp(v.set(out[0]!, out[1]!, out[2]!), k); P[2]!.lerp(v.set(out[3]!, out[4]!, out[5]!), k); P[3]!.lerp(v.set(out[6]!, out[7]!, out[8]!), k); }
      const n = st.ids.length, fast = c.clip ? Math.max(0.35, k) : 0; st.lay(S, false, c.t < 0.05 ? undefined : (j) => (j < 1 ? 1 : 1 - Math.exp(-c.dt * lerp(80, lerp(lerp(10, 46, walk), 240, fast), j / n))));
    }
    // Joch: bricht in der Mitte, beide Hälften fliegen zur Seite
    const t = c.phase < 2 ? 0 : (c.act === 'phase' ? c.at : c.pt + 1.05) - 1.05; for (let i = 0; i < 2; i++) { const id = joch[i]!, sg = i ? -1 : 1; if (!shed(S, id, t, [sg * 2.3, 1.7, -1.1], [-1.1, sg * 0.9, -sg * 2.2], 0.14, 1.7)) tuck(S, id, B.chest); }
  };
  const life = (c: ExtraCtx) => {
    const P = c.P, t = c.t; if (c.clip) return; const w = Math.min(1, c.speed * 3), f = c.phase > 1 ? 2.2 : 1.5, b = Math.sin(t * f); P[C.chest]! += -0.05 * b; P[C.spine]! += 0.02 * b; P[C.R + 1]! += 0.02 * b; P[C.L + 1]! += 0.02 * b; P[C.head]! += 0.03 * Math.sin(t * f - 0.8); P[C.hipR + 2]! += 0.025 * Math.sin(t * 0.7) * (1 - w);
    const g = gesture(c, 5.2, 2.4), q = g.k; if (g.n % 3 === 0) { P[C.R]! += 0.34 * q; P[C.R + 1]! += 0.34 * q; P[C.R + 2]! += 0.16 * q; P[C.L]! -= 0.34 * q; P[C.L + 1]! += 0.34 * q; P[C.L + 2]! += 0.16 * q; P[C.chest]! += 0.12 * q; P[C.head]! += 0.12 * q; P[C.R + 2]! += 0.04 * Math.sin(g.u * 24) * q; } // zieht die Kette zwischen den Fäusten stramm
    else if (g.n % 3 === 1) { P[C.head + 2]! += 0.42 * Math.sin(g.u * PI * 2) * q; P[C.chest + 2]! += 0.12 * Math.sin(g.u * PI * 2) * q; P[C.chest]! -= 0.1 * q; } // rollt den Nacken unter dem Joch
    else { P[C.L]! -= 0.5 * q; P[C.L + 1]! += 0.42 * q; P[C.L + 2]! += 0.1 * q; P[C.head]! += 0.3 * q; P[C.head + 1]! += 0.12 * q; } // tastet nach dem Glied
  };
  return {
    key: 'cap_chainer', geometry: s.finish(), rig, style: 'claw', height: 2.35, size: 1.12, bound: 4, extra, life, clips: CHAINER_CLIPS, moves: CHAINER_MOVES, dissolve: '#e0914f', wind: 0.5, opts: { grip2: 0.3, wide: 0.12, toeOut: 0.34 },
    stance: { hip: [0, -0.1, 0], hipR: [0.08, 0, 0], spine: [0.16, 0, 0.02], chest: [0.14, 0.03, 0.02], head: [-0.24, 0, -0.03], R: [-0.34, -0.78, 0.3], dR: [0.05, -0.75, 0.6], L: [0.36, -0.76, 0.26], dL: [-0.05, -0.75, 0.6], two: 0, fR: [-0.08, 0, -0.08], fL: [0.08, 0, 0.1] },
    gait: { swing: 0.12, swingR: 0.12, sway: 1.6, bob: 1.1, stride: 0.85, lean: 0.9, lift: 0.9 },
  };
}
/** Schelle um Y; `broken`: aufgesprengt, die Enden klaffen */
function shackle(s: Sculpt, p: V3, r: number, w: number, paint: typeof DUTY, sk: string, broken = false) { const n = 12, a0 = broken ? 0.32 : 0, a1 = 2 * PI - a0; if (broken) { /* frei am Kettenende: voller Bügel, ein Blechstreifen wäre von der Kante gesehen offen */ s.tube(Array.from({ length: n + 1 }, (_, i): V3 => { const u = i / n, a = lerp(a0, a1, u), g = r * (1 + 0.16 * Math.abs(u * 2 - 1) ** 4); return [p[0] - Math.sin(a) * g, p[1], p[2] - Math.cos(a) * g]; }), w * 0.55, paint, { skin: sk, seg: 6, steps: n, noOcc: true, crease: 35 }); return; } s.cloth((u, v) => { const a = lerp(a0, a1, u), g = r; return [p[0] - Math.sin(a) * g, p[1] + (0.5 - v) * 2 * w, p[2] - Math.cos(a) * g]; }, paint, { skin: sk, nu: n, nv: 2, from: p, thick: r * 0.24, crease: 35, noOcc: true, edge: DUTYL, edgeW: 0.06 }); }
/** Kette entlang einer Kurve auf der Haut */
function run(s: Sculpt, pts: V3[], n: number, r: number, w: number, sk: string[]) { const P = (t: number): V3 => { const f = Math.min(pts.length - 1.0001, Math.max(0, t) * (pts.length - 1)), i = Math.floor(f), k = f - i, a = pts[Math.max(0, i - 1)]!, b = pts[i]!, c = pts[i + 1]!, d = pts[Math.min(pts.length - 1, i + 2)]!; return [0, 1, 2].map((j) => 0.5 * (2 * b[j]! + (c[j]! - a[j]!) * k + (2 * a[j]! - 5 * b[j]! + 4 * c[j]! - d[j]!) * k * k + (3 * b[j]! - a[j]! - 3 * c[j]! + d[j]!) * k * k * k)) as V3; }, z = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, a = P(t - 0.5 / n), b = P(t + 0.5 / n), d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length() * 0.62, q = new THREE.Quaternion().setFromUnitVectors(z, d.normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(z, i % 2 ? 0.7 : -0.7)); s.at(P(t), q, 1, () => s.tube([0, 1, 2, 3, 4, 5, 6].map((k): V3 => { const a = (k / 6) * 2 * PI; return [Math.sin(a) * r, 0, Math.cos(a) * l]; }), w, i % 2 ? RUST : RUSTD, { skin: sk, seg: 4, steps: 7, caps: false, noOcc: true, crease: 32 })); } }

/** Karhaz' Soldaten: tote Menschen in Resten des Dienstpanzers, aufrecht und in Haltung. Der Kriegshund steht in eigener Datei. Bauteile: soldiers_kit.ts, Bewegungen: soldiers_clips.ts. */
import * as THREE from 'three';
import type { V3 } from '../core/rig';
import { Sculpt, type Skin } from '../core/sculpt';
import type { ExtraCtx, FigureModel } from '../model';
import { C } from '../anim/pose';
import { lock } from '../parts/body';
import { strap } from '../parts/gear';
import type { Builder } from './index';
import { links } from './enemies_b_bits';
import { NUT, PULL, SLACK, TOP } from './enemies_c_archer';
import { CAPSULES, PI, SOL, T, UPRIGHT, VOID, cap, deadFace, headed, lerp, scraped, soldierRig, surface, uniform, type Surf } from './soldiers_kit';
import { BOLT, COCK, DRUM, HAMMER, HOOK, MEND, PIKE, PIKE_MOVES, SHIELD } from './soldiers_clips';
import { grip } from './grip';

const FIX = { height: 1.95, bound: 2.3, dissolve: '#b9a0e6', wind: 0.6, capsules: CAPSULES } as const;
/** Zylinder mit Bändern quer zur Achse a → b */
const bands = (s: Sculpt, at: V3[], r: number, w: number, p: (typeof SOL)[keyof typeof SOL], skin: Skin) => { for (const c of at) s.loft([[-w, r * 0.86], [-w * 0.8, r], [w * 0.8, r], [w, r * 0.86]].map(([d, q]) => ({ p: [c[0], c[1] + d!, c[2]] as V3, r: q! })), p, { skin, seg: 6, crease: 30, noOcc: true }); };

// ---------------------------------------------------------------- Pikenier
/** Länge der Pike vor der Hand und dahinter */ const PT = 1.95, PB = -0.8;
function pike(detail: number): FigureModel {
  const f = soldierRig({ legL: 0.47 }), s = new Sculpt(f.rig, detail); uniform(s, f, { pauldrons: [1.14, 0.88], bracers: [true, false] });
  headed(s, 1.2, (P, h) => { deadFace(s);
    // Sturmhaube: spitze Krempe vorn und hinten hochgezogen, hoher Kamm
    cap(s, P, h, [[0.52, 0.47, 0.54, -0.02], [0.74, 0.46, 0.53, -0.03], [0.98, 0.34, 0.42, -0.05], [1.14, 0.12, 0.2, -0.06], [1.16, 0.02, 0.05, -0.06]], SOL.plate);
    s.cloth((u, v) => { const a = u * 2 * PI, c = Math.cos(a), r = 1 + 0.42 * v * (0.55 + 0.75 * c * c); return P(Math.sin(a) * 0.47 * r, 0.56 - 0.05 * v + 0.26 * v * v * c * c * c * c, c * 0.54 * r - 0.02); }, SOL.plate, { skin: 'head', nu: 14, nv: 2, from: P(0, 1.2, 0), side: 1, thick: 0.022, hem: SOL.edge, hemW: 0.28, crease: 30, hatch: 1.2 });
    s.loft([[0.5, 0.76, 0.03], [0.4, 0.98, 0.13], [0.12, 1.16, 0.2], [-0.2, 1.18, 0.21], [-0.48, 0.98, 0.14], [-0.57, 0.76, 0.03]].map(([z, y, q]) => ({ p: P(0, y!, z! - 0.02), r: [0.03 * h, q! * h] as [number, number] })), SOL.edge, { skin: 'head', seg: 4, crease: 20, noOcc: true }); });
  grip(s, 'R', '#6a6280', { size: 1.4, wrist: 0.07 });
  grip(s, 'L', '#6a6280', { size: 1.4, wrist: 0.07 });
  s.weapon('R', (k) => { const o = { skin: k, noOcc: true } as const; s.tube([[0, PB, 0], [0, 0.5, 0], [0, PT - 0.42, 0]], 0.03, SOL.wood, { ...o, seg: 6, steps: 3, hatch: 0 }); bands(s, [[0, -0.02, 0], [0, 0.36, 0]], 0.043, 0.09, SOL.hideD, k); bands(s, [[0, PT - 0.46, 0], [0, PB + 0.05, 0]], 0.05, 0.06, SOL.edge, k);
    s.blade([{ y: PT - 0.42, w: 0.035, t: 0.03 }, { y: PT - 0.27, w: 0.115, t: 0.036 }, { y: PT - 0.04, w: 0.07, t: 0.026 }, { y: PT + 0.12, w: 0.004, t: 0.006 }], SOL.edge, SOL.steel, o); for (const m of [1, -1]) s.horn([[m * 0.02, PT - 0.44, 0], [m * 0.13, PT - 0.42, 0], [m * 0.17, PT - 0.3, 0]], 0.03, SOL.steel, { ...o, seg: 4, steps: 3, flat: 0.6 });
    // Fähnchen der Rotte, ausgeblichen
    s.cloth((u, v) => [0.03 + v * 0.44, PT - 0.6 - u * 0.34 * (1 - v * 0.55) - 0.03 * v, 0.03 * Math.sin(v * 6) + 0.012], SOL.coat, { skin: k, nu: 2, nv: 4, side: 1, thick: 0.012, wear: 0.2, noOcc: true, hem: SOL.coatD, hemW: 0.12 }); });
  return { ...FIX, key: 'sol_pike', geometry: s.finish(), rig: f.rig, style: 'great', bound: 3, tip: [0, 0, PT + 0.1], opts: { grip2: 0.36, reach: PT + 0.1, wide: 0.02 }, clips: PIKE, moves: PIKE_MOVES, stance: { ...UPRIGHT, hipR: [0, -0.3, 0], R: [0.06, -0.52, 0.42], dR: [0.08, 0.94, 0.3], two: 1, fR: [-0.03, 0, -0.15], fL: [0.02, 0, 0.16] }, gait: { swing: 0.12, swingR: 0.12, sway: 0.5, bob: 0.8 } };
}

// ---------------------------------------------------------------- Schildknecht
function shieldman(detail: number): FigureModel {
  const f = soldierRig({ shW: 0.225, hipW: 0.112, neckH: 0.235, neck: 0.075 }, 0.42, 1.12), s = new Sculpt(f.rig, detail); uniform(s, f, { pauldrons: [0, 1.32], arms: 1.1 });
  headed(s, 1.22, (P, h) => { // Topfhelm: flacher Deckel, blasses Visier mit Kreuzschlitz
    cap(s, P, h, [[-0.14, 0.4, 0.44], [0.3, 0.48, 0.55], [0.78, 0.47, 0.54], [0.96, 0.42, 0.48], [0.97, 0.03, 0.03]], SOL.plate, { seg: 8, crease: 12, n: 2.5, caps: 'start' }); const from = P(0, 0.4, -0.3);
    const vis: Surf = (u, v) => { const a = lerp(-1.02, 1.02, u), x = Math.abs(a); return P(Math.sin(a) * 0.56, lerp(0.7 - 0.06 * x, -0.2 + 0.16 * x, v), Math.cos(a) * 0.5 + 0.13 - 0.07 * x); };
    s.plate(vis, SOL.face, { skin: 'head', trimPaint: SOL.edge, nu: 4, nv: 3, trim: 0.07, from, thick: 0.018, crease: 14, hatch: 0.1 });
    s.both(() => { const q = [0.56, 0.7, 0.86].map((u): V3 => { const p = vis(u, 0.36); return [p[0], p[1], p[2] + 0.017]; }); s.tube(q, (t) => 0.021 * (1 - t * 0.35), VOID, { skin: 'head', seg: 4, steps: 3, noOcc: true, line: false }); s.gem([q[1]![0], q[1]![1], q[1]![2] + 0.014], 0.013, 0.02, SOL.eye, { skin: 'head', seg: 5, noOcc: true, waist: 0.3, rot: [0, 0.5, 1.5] }); });
    const n = [0.42, 0.62, 0.86].map((v): V3 => { const p = vis(0.5, v); return [p[0], p[1], p[2] + 0.017]; }); s.tube(n, 0.0125, VOID, { skin: 'head', seg: 4, steps: 2, noOcc: true, line: false }); });
  // Turmschild: vier Bretter breit, eisern gerahmt; die Sonne darauf hat er selbst zerkratzt
  s.held('L', (k) => { const W = 0.37, y0 = 0.66, y1 = -0.74, fn: Surf = (u, v) => { const x = u * 2 - 1; return [x * W, lerp(y0 + 0.07 * (1 - Math.abs(x)), y1, v), 0.13 - 0.12 * x * x]; }, so = { skin: k, noOcc: true };
    s.plate(fn, SOL.plateD, { ...so, trimPaint: SOL.edge, nu: 4, nv: 3, trim: 0.075, side: -1, thick: 0.022, raise: 0.018, crease: 12, hatch: 0.05 }); surface(s, (u, v) => { const q = fn(u, v); return [q[0], q[1], q[2] - 0.004]; }, SOL.wood, { skin: k, nu: 4, nv: 2, from: [0, 0, 1], noOcc: true, hatch: 0 });
    scraped(s, fn, [0.5, 0.42], [0.42, 0.235], { skin: k, lift: 0.03, k: 2.2, side: -1, from: [0, 0, -1] }); for (const y of [0.16, -0.24]) s.tube([[-W * 0.86, y, 0.03], [0, y, 0.09], [W * 0.86, y, 0.03]], 0.022, SOL.hide, { skin: k, seg: 4, steps: 3, caps: false, noOcc: true });
    for (const [u, v] of [[0.12, 0.1], [0.88, 0.1], [0.12, 0.9], [0.88, 0.9]] as const) { const q = fn(u, v); s.ball([q[0], q[1], q[2] + 0.04], 0.026, SOL.brass, { skin: k, seg: 5, rows: 3, noOcc: true }); } });
  grip(s, 'R', '#6e4f3e', { size: 1.8, wrist: 0.1 });
  s.weapon('R', (k) => { const o = { skin: k, noOcc: true } as const; s.tube([[0, -0.12, 0], [0, 0.1, 0]], 0.022, SOL.hide, { ...o, seg: 6, steps: 1 }); s.ball([0, -0.14, 0], 0.036, SOL.brass, { ...o, seg: 6, rows: 3 }); s.loft([{ p: [-0.12, 0.11, 0], r: 0.02 }, { p: [0.12, 0.11, 0], r: 0.02 }], SOL.brass, { ...o, seg: 4, caps: true }); s.blade([{ y: 0.12, w: 0.06, t: 0.02 }, { y: 0.52, w: 0.066, t: 0.018 }, { y: 0.72, w: 0.004, t: 0.006 }], SOL.edge, SOL.steel, o); });
  return { ...FIX, key: 'sol_shield', geometry: s.finish(), rig: f.rig, style: 'shield', tip: [0, 0, 0.72], opts: { handL: 'up', wide: 0.05, reach: 0.72 }, clips: SHIELD, stance: { ...UPRIGHT, hip: [0, -0.08, 0], hipR: [0.03, -0.24, 0], spine: [0.05, 0.08, 0], chest: [0.04, 0.12, 0], head: [-0.06, 0.04, 0], R: [-0.46, -0.6, 0.16], dR: [-0.1, 0.62, 0.78], L: [-0.02, -0.5, 0.66], dL: [0.12, 0.04, 1] }, gait: { swingR: 0.3, swing: 0.1, sway: 0.8, bob: 1.1, lift: 0.8 } };
}

// ---------------------------------------------------------------- Armbrustschütze
function crossbowman(detail: number): FigureModel {
  const f = soldierRig(), { rig } = f, w = rig.at('wpnR'); rig.bone('x_string', 'wpnR', [w[0], w[1] - TOP, w[2] + SLACK]); rig.bone('x_bolt', 'wpnR', [w[0], w[1] - TOP, w[2] + NUT]);
  const s = new Sculpt(rig, detail), { Y } = uniform(s, f, { pauldrons: [0.95, 0], bracers: [false, true], greaves: [true, false] });
  headed(s, 1.16, (P, h) => { deadFace(s);
    // Eisenhut: von oben eine einzige breite Scheibe
    cap(s, P, h, [[0.6, 0.5, 0.56, -0.02], [0.86, 0.46, 0.52, -0.02], [1.08, 0.3, 0.35, -0.02], [1.17, 0.04, 0.05, -0.02]], SOL.plate, { seg: 8, crease: 14 });
    cap(s, P, h, [[0.63, 0.48, 0.54, -0.02], [0.61, 0.7, 0.76, 0], [0.5, 1.04, 1.08, 0], [0.46, 1.05, 1.09, 0]], SOL.plate, { seg: 12, crease: 16, hatch: 0.8 }); cap(s, P, h, [[0.46, 1.05, 1.09], [0.5, 0.7, 0.76], [0.53, 0.42, 0.48]], SOL.plateD, { seg: 12 }); cap(s, P, h, [[0.52, 1.0, 1.04], [0.535, 1.09, 1.13], [0.455, 1.11, 1.15], [0.45, 1.02, 1.06]], SOL.edge, { seg: 12, crease: 30 }); });
  // Köcher am Rücken, Bolzen mit hellen Federn
  strap(s, SOL.hide, [0.17, Y(1.0), 0.13], [-0.16, Y(0.2), 0.15], { w: 0.026, bulge: 0.045 });
  s.at([-0.05, Y(0.62), -0.23], [0.06, 0, -0.42], 1, () => { const o = { skin: 'chest', noOcc: true } as const; s.loft([[-0.27, 0.05], [-0.25, 0.075], [0.16, 0.095], [0.2, 0.1], [0.2, 0.07]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: [r!, r! * 0.75] as [number, number], n: 3 })), SOL.hide, { ...o, seg: 8, crease: 25, caps: 'start' }); bands(s, [[0, -0.16, 0], [0, 0.15, 0]], 0.104, 0.024, SOL.brass, 'chest'); for (const [x, z, l] of [[-0.05, 0.02, 0.16], [0.02, 0.03, 0.22], [0.055, -0.01, 0.15], [-0.015, -0.035, 0.2]] as const) { s.tube([[x, 0.1, z], [x * 1.2, 0.18 + l * 0.6, z]], 0.012, SOL.wood, { ...o, seg: 4, steps: 1 }); s.loft([{ p: [x * 1.2, 0.16 + l * 0.4, z], r: [0.012, 0.012] }, { p: [x * 1.2, 0.2 + l * 0.5, z], r: [0.036, 0.012] }, { p: [x * 1.25, 0.22 + l, z], r: [0.03, 0.01] }], SOL.linen, { ...o, seg: 4, caps: true, crease: 20 }); } });
  grip(s, 'R', '#3f342f', { size: 1.1, wrist: 0.06 });
  grip(s, 'L', '#3f342f', { size: 1.1, wrist: 0.06 });
  s.weapon('R', (k) => { const o = { skin: k, noOcc: true } as const; // Maße wie bei der Zinnenwache, damit Spannen und Schuss passen
    s.loft([[-0.36, 0.05, 0.022, 0.03], [-0.3, 0.056, 0.028, 0.026], [-0.16, 0.03, 0.024, 0.01], [0.0, 0.034, 0.028, 0], [0.1, 0.046, 0.036, -0.006], [0.56, 0.036, 0.03, -0.01], [0.58, 0.02, 0.018, -0.01]].map(([y, x, z, dx]) => ({ p: [dx!, y!, 0] as V3, r: [x!, z!] as [number, number], n: 4 })), SOL.wood, { ...o, seg: 8, flat: true, caps: true, crease: 30, hatch: 0.1 });
    bands(s, [[-0.006, NUT + 0.03, 0], [-0.006, 0.47, 0]], 0.052, 0.024, SOL.edge, k); s.tube([[0.03, 0.05, 0], [0.09, 0.02, 0], [0.1, -0.09, 0]], 0.01, SOL.edge, { ...o, seg: 4, steps: 3 });
    const limb = (t: number, m: number): V3 => [TOP + 0.02, 0.53 + 0.05 * Math.sin(t * PI) - 0.17 * t * t, m * (0.02 + 0.54 * t)]; for (const m of [1, -1]) { s.tube([0, 0.3, 0.6, 0.94].map((t) => limb(t, m)), (t) => 0.042 - 0.02 * t, SOL.edge, { ...o, seg: 5, steps: 4, flat: 0.7 }); s.tube([limb(0.94, m), [TOP, SLACK, 0]], 0.008, SOL.linen, { skin: (_x, _y, _z, _u, v) => [k, 1 - v, 'x_string', v], seg: 3, steps: 1, noOcc: true, caps: false }); }
    s.tube([[-0.01, 0.57, 0.035], [-0.01, 0.66, 0.075], [-0.01, 0.74, 0.04], [-0.01, 0.74, -0.04], [-0.01, 0.66, -0.075], [-0.01, 0.57, -0.035]], 0.014, SOL.edge, { ...o, seg: 4, steps: 6 }); });
  s.at(rig.at('x_bolt'), [0, 0, 0], 1, () => { const o = { skin: 'x_bolt', noOcc: true } as const; s.tube([[0, 0.006, 0], [0, 0.006, 0.46]], 0.014, SOL.pale, { ...o, seg: 4, steps: 1 }); s.at([0, 0.006, 0.52], [PI / 2, 0, 0], 1, () => s.gem([0, 0, 0], 0.032, 0.09, SOL.steel, { ...o, seg: 4 })); s.loft([{ p: [0, 0.01, 0], r: [0.04, 0.006] }, { p: [0, 0.01, 0.12], r: [0.03, 0.006] }], SOL.linen, { ...o, seg: 4, caps: true }); });
  const iS = rig.id('x_string'), iB = rig.id('x_bolt'), iW = rig.id('wpnR'), iL = rig.id('wpnL'), ax = new THREE.Vector3(), d = new THREE.Vector3(), up = new THREE.Vector3(), side = new THREE.Vector3(), turn = new THREE.Matrix4(), gun = new WeakMap<object, { empty: number }>();
  return { ...FIX, key: 'sol_crossbow', geometry: s.finish(), rig, style: 'bow', tip: [0, 0, 0.76], opts: { grip2: 0.3, wide: 0.03, reach: 0.76 }, clips: BOLT, stance: { ...UPRIGHT, hipR: [0.01, -0.3, 0], spine: [0.03, 0.1, 0], chest: [0.02, 0.16, 0], head: [-0.06, 0.04, 0], R: [0.05, -0.49, 0.34], dR: [0.63, 0.24, 0.74], L: [0.2, -0.5, 0.6], two: 1, fR: [-0.05, 0, -0.16], fL: [0.04, 0, 0.16] }, gait: { swing: 0.15, swingR: 0.15, sway: 0.6 },
    // Lauf waagerecht halten; die Sehne schnellt beim Schuss vor und folgt beim Spannen der linken Hand
    extra: (c) => { const S = c.S, q = S.q[iW]!; ax.set(0, 0, 1).applyQuaternion(q); up.set(0, 1, 0).addScaledVector(ax, -ax.y); if (up.lengthSq() > 0.02) { up.normalize(); side.crossVectors(up, ax); q.setFromRotationMatrix(turn.makeBasis(side, up, ax)); S.follow(iS); S.follow(iB); }
      // Nach dem Schuss bleibt die Armbrust leer, bis er sie gespannt hat (spätestens nach einer Weile, falls das niemand zu sehen bekam)
      let g = gun.get(S); if (!g) gun.set(S, (g = { empty: 0 })); const u = c.u, cock = c.clip === 'interact'; if ((c.clip === 'bow' || c.clip === 'attack1') && u >= 1.05 && u < 2) g.empty = 7; else if (cock ? u > COCK[1] : c.clip !== 'bow') g.empty = cock ? 0 : Math.max(0, g.empty - c.dt);
      let k = g.empty > 0 ? 0 : 1; if (cock && g.empty > 0 && u > COCK[0]) k = Math.min(1, Math.max(0, (SLACK - d.copy(S.p[iL]!).sub(S.p[iW]!).dot(ax)) / PULL)) * Math.min(1, (u - COCK[0]) / 0.1); const bolt = !g.empty || (cock && u > 2.1); S.p[iS]!.addScaledVector(ax, -PULL * k); S.s[iB] = bolt ? 1 : 0.001; } };
}

// ---------------------------------------------------------------- Trommlerin
function drummer(detail: number): FigureModel {
  const f = soldierRig({ shW: 0.178, hipW: 0.102, legU: 0.44, legL: 0.44 }, 0.46, 0.92), { rig, H, sh } = f; rig.chain('zopf', 'head', [[0, sh + 0.2, -0.13], [0, sh - 0.04, -0.21], [0, sh - 0.26, -0.23]], { hair: true, stiff: 0.04, gravity: 12, drag: 3, pad: 0.04, radial: [0, 0, -1] });
  const s = new Sculpt(rig, detail), { Y } = uniform(s, f, { pauldrons: [0.88, 0.72], bracers: [false, false], greaves: [false, false], sleeve: SOL.coat, sun: false });
  headed(s, 1.2, (P, h) => { deadFace(s, { slim: 0.94 }); cap(s, P, h, [[0.0, 0.42, 0.42, -0.1], [0.4, 0.45, 0.48, -0.08], [0.7, 0.43, 0.48, -0.06]], SOL.hair, { crease: 60, hatch: 0 });
    // Blechmütze: hohes, spitzes Stirnschild, dahinter der weiche Beutel
    cap(s, P, h, [[0.62, 0.46, 0.51, -0.02], [0.92, 0.41, 0.45, -0.06], [1.3, 0.22, 0.24, -0.14], [1.44, 0.03, 0.04, -0.18]], SOL.coat, { crease: 45, hatch: 0 }); const fn: Surf = (u, v) => { const x = u * 2 - 1, y = 1 - v; return P(x * lerp(0.5, 0.1, y ** 1.7) * (1 + 0.12 * Math.sin(y * PI)), 0.6 + 1.02 * y, 0.56 - 0.2 * x * x - 0.13 * y); };
    s.plate(fn, SOL.plate, { skin: 'head', trimPaint: SOL.brass, nu: 4, nv: 3, trim: 0.1, from: P(0, 0.9, -0.4), thick: 0.02, crease: 14, inner: true }); scraped(s, fn, [0.5, 0.6], [0.36, 0.25], { skin: 'head', from: P(0, 0.9, -0.4), lift: 0.028, k: 0.85 }); cap(s, P, h, [[0.54, 0.48, 0.55], [0.56, 0.52, 0.6], [0.68, 0.51, 0.59], [0.7, 0.47, 0.54]], SOL.linen, { crease: 30 }); });
  lock(s, SOL.hair, [[0, sh + 0.23, -0.12], [0, sh + 0.06, -0.21], [0, sh - 0.12, -0.23], [0, sh - 0.3, -0.24]], 0.052, { skin: (_x, _y, _z, _u, v) => (v < 0.12 ? ['head', 1] : v < 0.6 ? ['zopf0', 1] : ['zopf1', 1]), steps: 6, flat: 0.8, root: 0.8 }); s.ball([0, sh - 0.2, -0.238], [0.04, 0.026, 0.04], SOL.linen, { skin: 'zopf1', seg: 6, rows: 3, noOcc: true });
  // Trommel an der Hüfte, zum Körper gekippt: von oben ein heller Kreis
  const DC: V3 = [0.05, H - 0.02, 0.35], R = 0.25, D = 0.17; s.keep(() => s.at(DC, [0.24, 0, -0.12], 1, () => { const o = { skin: 'hips', noOcc: true } as const, z = (i: number, y: number): V3 => { const a = (i / 12) * 2 * PI; return [Math.sin(a) * R * 1.02, y, Math.cos(a) * R * 1.02]; };
    s.loft([[-D, R * 0.97], [D, R * 0.97]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), SOL.coat, { ...o, seg: 14, flat: true, hatch: 0 }); s.loft([[D - 0.012, R * 0.9], [D + 0.008, R * 0.9]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), SOL.linen, { ...o, seg: 14, flat: true, caps: 'end', hatch: 0.3 }); for (const y of [D - 0.03, -D + 0.02]) s.loft([[-0.034, 0.98], [-0.03, 1.09], [0.03, 1.09], [0.036, 0.92]].map(([d, r]) => ({ p: [0, y + d!, 0] as V3, r: r! * R })), SOL.plate, { ...o, seg: 14, flat: true, crease: 30, hatch: 1.4 });
    for (let i = 0; i < 12; i++) s.tube([z(i, i % 2 ? D - 0.05 : -D + 0.04), z(i + 1, i % 2 ? -D + 0.04 : D - 0.05)], 0.011, SOL.linen, { ...o, seg: 3, steps: 1 }); }));
  strap(s, SOL.hide, [-0.13, Y(1.02), 0.1], [0.12, Y(0.12), 0.17], { w: 0.03, bulge: 0.08 }); strap(s, SOL.hide, [-0.12, Y(1.02), -0.12], [0.14, Y(0.14), -0.12], { w: 0.03, bulge: 0.05 });
  grip(s, 'R', '#524d63', { size: 1.25, wrist: 0.064 });
  grip(s, 'L', '#524d63', { size: 1.25, wrist: 0.064 });
  const stick = (k: string) => { const o = { skin: k, noOcc: true } as const; s.tube([[0, -0.1, 0], [0, 0.36, 0]], (t) => 0.02 - 0.005 * t, SOL.wood, { ...o, seg: 5, steps: 1 }); s.ball([0, 0.4, 0], [0.042, 0.055, 0.042], SOL.linen, { ...o, seg: 6, rows: 4 }); }; s.weapon('R', stick); s.weapon('L', stick);
  /** Wirbel: beide Schlägel im Wechsel, im Stehen leise, beim Antreiben mit dem ganzen Arm */
  const loud = new WeakMap<object, number>(), life = (c: ExtraCtx) => { const P = c.P, busy = c.clip === 'channel' || c.clip === 'shout' || c.clip === 'roar' || c.clip === 'castUp', quiet = !c.clip || c.clip === 'idle', want = busy ? (c.u > 0.4 && c.u < 2.5 ? 1 : 0.3) : quiet ? 0.26 : 0, k = (loud.get(c.S) ?? 0) + (want - (loud.get(c.S) ?? 0)) * Math.min(1, 9 * c.dt); loud.set(c.S, k); if (k < 0.01) return;
    const beat = c.clock * (busy ? 3.1 : 1.55) * PI, up = (x: number) => Math.max(0, Math.sin(x)) ** 0.8, r = up(beat) * k, l = up(beat + PI) * k; P[C.R + 1]! += 0.42 * r; P[C.dR + 1]! += 1.5 * r; P[C.L + 1]! += 0.42 * l; P[C.dL + 1]! += 1.5 * l; P[C.chest + 2]! += 0.05 * (r - l); P[C.head]! += 0.05 * Math.abs(Math.sin(beat)) * k; P[C.hip + 1]! -= 0.012 * Math.abs(Math.cos(beat)) * k; };
  return { ...FIX, key: 'sol_drum', geometry: s.finish(), rig, style: 'dual', height: 1.9, life, tip: [0, 0, 0.42], clips: DRUM, stance: { ...UPRIGHT, R: [0.12, -0.42, 0.52], dR: [0.34, -0.42, 0.84], L: [0.08, -0.42, 0.56], dL: [-0.3, -0.42, 0.86], fR: [-0.02, 0, -0.08], fL: [0.02, 0, 0.1] }, gait: { swing: 0.05, swingR: 0.05, sway: 0.7, bob: 1 } };
}

// ---------------------------------------------------------------- Feldhelfer
function medic(detail: number): FigureModel {
  const f = soldierRig({ shW: 0.185 }, 0.36, 0.98), { rig, H } = f; rig.chain('tasche', 'hips', [[0.25, H + 0.02, 0.02], [0.27, H - 0.22, 0.03]], { stiff: 0.12, gravity: 14, drag: 4, pad: 0.1, radial: [1, 0, 0] });
  const s = new Sculpt(rig, detail), { Y } = uniform(s, f, { coat: SOL.linen, hem: SOL.linenD, pauldrons: [0, 0.92], bracers: [false, true], greaves: [false, true], hands: SOL.linen, sun: false });
  headed(s, 1.18, (P, h) => { deadFace(s, { half: true });
    // Leinenhaube mit Nackentuch, Tuch vor dem Mund; darüber der Rest eines Helms
    cap(s, P, h, [[0.02, 0.44, 0.46, -0.1], [0.34, 0.47, 0.52, -0.06], [0.66, 0.46, 0.53, -0.02], [0.9, 0.36, 0.43, -0.03], [1.04, 0.05, 0.06, -0.04]], SOL.linen, { crease: 50, hatch: 0 }); s.plate((u, v) => { const a = lerp(-1.45, 1.45, u), x = Math.abs(a); return P(Math.sin(a) * (0.47 - 0.1 * v), lerp(0.24 + 0.05 * Math.cos(a), -0.2 + 0.1 * x, v), Math.cos(a) * (0.55 - 0.08 * v)); }, SOL.linenD, { skin: 'head', nu: 5, nv: 2, trim: 0.05, from: P(0, 0.2, -0.3), thick: 0.016, crease: 40, hatch: 0.9 });
    s.cloth((u, v) => { const a = lerp(1.1, 2 * PI - 1.1, u), r = 0.48 + 0.24 * v; return P(Math.sin(a) * r, 0.2 - 0.62 * v, Math.cos(a) * r - 0.08); }, SOL.linen, { skin: ['head', 'neck'], nu: 8, nv: 2, from: P(0, 0, 0), thick: 0.018, hem: SOL.linenD, hemW: 0.14, hatch: 0.05 }); cap(s, P, h, [[0.58, 0.48, 0.55], [0.6, 0.51, 0.58], [0.72, 0.5, 0.57], [0.74, 0.46, 0.52]], SOL.coat, { crease: 30 }); });
  // Schürzenlatz über dem Blech, daran die Klammern
  s.cloth((u, v) => { const x = u * 2 - 1; return [x * lerp(0.095, 0.13, v), Y(lerp(0.86, 0.14, v)), 0.196 + 0.012 * Math.sin(v * PI) - 0.05 * x * x]; }, SOL.linen, { skin: ['chest', 'spine'], nu: 3, nv: 3, from: [0, Y(0.5), 0], thick: 0.014, edge: SOL.linenD, edgeW: 0.1, hatch: 0.05 });
  // Trage auf dem Rücken: zwei Stangen, das Tuch darum gerollt
  s.at([0.0, Y(0.72), -0.27], [0.02, 0, -0.24], 1, () => { const o = { skin: 'chest', noOcc: true } as const; for (const x of [-0.075, 0.075]) { s.tube([[x, -0.98, 0], [x, 1.08, 0]], 0.03, SOL.wood, { ...o, seg: 6, steps: 1, hatch: 0 }); bands(s, [[x, 1.0, 0], [x, -0.9, 0]], 0.042, 0.05, SOL.edge, 'chest'); } s.loft([[-0.72, 0.6], [-0.7, 1], [0, 1.08], [0.76, 1], [0.78, 0.6]].map(([y, k]) => ({ p: [0, y!, 0] as V3, r: [0.155 * k!, 0.092 * k!] as [number, number], f: (a: number) => 1 + 0.05 * Math.sin(a * 3 + y! * 5) })), SOL.linen, { ...o, seg: 9, caps: true, crease: 45, hatch: 0.05 }); for (const y of [-0.5, 0.05, 0.55]) s.loft([[-0.026, 0.92], [-0.02, 1.12], [0.02, 1.12], [0.026, 0.92]].map(([d, k]) => ({ p: [0, y + d!, 0] as V3, r: [0.165 * k!, 0.1 * k!] as [number, number] })), SOL.hide, { ...o, seg: 9, crease: 30 }); });
  strap(s, SOL.hide, [-0.15, Y(1.0), 0.12], [0.18, Y(0.05), 0.12], { w: 0.028, bulge: 0.09 });
  // Tasche: aufgeklappt, Rollen von Verbandszeug
  s.at([0.27, H - 0.1, 0.03], [0, 1.35, 0], 1, () => { const o = { skin: 'tasche0', noOcc: true } as const; s.loft([[-0.14, 0.13, 0.06], [-0.11, 0.155, 0.08], [0.08, 0.15, 0.078], [0.1, 0.13, 0.06]].map(([y, x, z]) => ({ p: [0, y!, 0] as V3, r: [x!, z!] as [number, number], n: 4 })), SOL.hide, { ...o, seg: 8, flat: true, caps: true, crease: 25 }); for (const [x, y, r] of [[-0.07, 0.13, 0.05], [0.06, 0.135, 0.056], [0, 0.17, 0.045]] as const) s.loft([{ p: [x, y, -0.06], r }, { p: [x, y, 0.07], r }], SOL.linen, { ...o, seg: 7, caps: true, crease: 30, hatch: 1.4 }); s.plate((u, v) => [(u - 0.5) * 0.3, 0.06 - v * 0.15, 0.09], SOL.hideD, { ...o, nu: 2, nv: 1, trim: 0.14, trimPaint: SOL.brass, side: -1, thick: 0.014 }); });
  grip(s, 'R', '#3f342f', { size: 1.2, wrist: 0.05 });
  grip(s, 'L', '#3f342f', { size: 1.2, wrist: 0.05 });
  s.weapon('R', (k) => { const o = { skin: k, noOcc: true } as const; s.tube([[0, -0.1, 0], [0, 0.1, 0]], 0.024, SOL.pale, { ...o, seg: 5, steps: 1 }); s.tube([[-0.01, 0.1, 0], [-0.08, 0.16, 0], [-0.09, 0.36, 0], [-0.04, 0.52, 0], [0.03, 0.54, 0]], 0.016, SOL.edge, { ...o, seg: 4, steps: 6 }); s.loft([[0.1, 0.016], [0.13, 0.045], [0.5, 0.04], [0.54, 0.02]].map(([y, r]) => ({ p: [0.03, y!, 0] as V3, r: [r!, 0.006] as [number, number] })), SOL.steel, { ...o, seg: 4, caps: true, crease: 10 }); }); // Knochensäge
  s.held('L', (k) => { const o = { skin: k, noOcc: true } as const; s.loft([{ p: [-0.07, 0, 0], r: 0.05 }, { p: [0.07, 0, 0], r: 0.05 }], SOL.linen, { ...o, seg: 8, caps: true, crease: 30, hatch: 1.4 }); s.cloth((u, v) => [(u - 0.5) * 0.11, -0.02 - v * 0.26, 0.05 + 0.03 * Math.sin(v * 5)], SOL.linen, { ...o, nu: 1, nv: 4, side: 1, thick: 0.008, wear: 0.15 }); });
  return { ...FIX, key: 'sol_medic', geometry: s.finish(), rig, style: 'sword', tip: [0, 0, 0.52], opts: { reach: 0.55 }, clips: MEND, stance: { ...UPRIGHT, R: [-0.3, -0.7, 0.3], dR: [0.05, -0.1, 1], L: [0.12, -0.42, 0.52], dL: [-0.2, 0.3, 0.9] }, gait: { swing: 0.25, sway: 0.7 } };
}

// ---------------------------------------------------------------- Kettenwerfer
const KN = 4, KL = 0.6;
function hooker(detail: number): FigureModel {
  const f = soldierRig({ shW: 0.23, hipW: 0.11, armU: 0.32, armL: 0.31, neckH: 0.23, neck: 0.07 }, 0.5, 1.1), { rig, H } = f, w = rig.at('wpnR'), kp: V3[] = Array.from({ length: KN + 1 }, (_, i) => [w[0], w[1] - (KL * i) / KN, w[2]]); rig.chain('kette', 'wpnR', kp, { stiff: 0.012, gravity: 15, drag: 1.4, pad: 0.05 }); rig.bone('x_hieb', 'wpnR', w);
  const s = new Sculpt(rig, detail), { P: B0, Y } = uniform(s, f, { pauldrons: [1.3, 0], bracers: [true, true], arms: 1.15, greaves: [true, false] });
  headed(s, 1.18, (P, h) => { deadFace(s, { half: true });
    // Kettenhaube, spitze Eisenkappe, Maulkorb aus Eisen
    cap(s, P, h, [[-0.25, 0.56, 0.52, -0.06], [0.1, 0.46, 0.5, -0.08], [0.5, 0.48, 0.54, -0.06], [0.8, 0.44, 0.5, -0.03]], SOL.edge, { crease: 60, hatch: 0.7 }); cap(s, P, h, [[0.6, 0.5, 0.58, -0.01], [0.7, 0.51, 0.59, -0.01], [0.92, 0.38, 0.45, -0.02], [1.1, 0.12, 0.14, -0.03], [1.5, 0.02, 0.02, -0.05]], SOL.plate, { seg: 8, crease: 12 }); const from = P(0, 0.1, -0.4), jaw: Surf = (u, v) => { const a = lerp(-1.3, 1.3, u), g = Math.exp(-((a / 0.4) ** 2)); return P(Math.sin(a) * (0.5 - 0.1 * v), lerp(0.27 + 0.05 * g, -0.24 - 0.05 * g, v), Math.cos(a) * (0.54 - 0.06 * v) + 0.12 * g); };
    s.plate(jaw, SOL.plate, { skin: 'head', trimPaint: SOL.edge, nu: 4, nv: 1, trim: 0.11, from, thick: 0.018, crease: 12 }); for (const u of [0.34, 0.45, 0.55, 0.66]) { const a = jaw(u, 0.3), b = jaw(u, 0.75); s.tube([[a[0], a[1], a[2] + 0.018], [b[0], b[1], b[2] + 0.018]], 0.007, VOID, { skin: 'head', seg: 3, steps: 1, noOcc: true, line: false }); } });
  // Kette quer über Brust und rechte Schulter, zweimal gelegt
  for (const [d, k] of [[0, 1], [-0.085, 0.97]] as const) { const pts: V3[] = Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * 2 * PI, t = 0.52 - 0.46 * -Math.sin(a) * -1, q = B0(a, Y(Math.min(1.02, Math.max(0.02, t))), 0.06); return [q[0] * k, q[1] + d + Math.max(0, -Math.sin(a)) ** 3 * 0.1, q[2]]; }); links(s, pts, 15, 0.072, SOL.edge, ['chest', 'spine', 'hips'], { thick: 0.019 }); }
  /** Kette mit Haken, vom Ursprung nach unten; ein zweites Mal gestreckt für den Hieb */
  const lead = (l: number, n: number, skin: (t: number) => Skin) => { links(s, Array.from({ length: KN + 1 }, (_, i): V3 => [0, (-l * i) / KN, 0]), n, 0.07, SOL.edge, (t: number): Skin => skin(t), { thick: 0.02 }); const o = { skin: skin(0.99), noOcc: true } as const; s.loft([[0.03, 0.03], [-0.04, 0.045], [-0.1, 0.036]].map(([y, r]) => ({ p: [0, y! - l, 0] as V3, r: r! })), SOL.plate, { ...o, seg: 6, caps: true, crease: 20 }); for (const [m, k] of [[1, 1], [-1, 0.62]] as const) s.horn([[0, -l - 0.05, 0], [0, -l - 0.27 * k, m * 0.04], [0, -l - 0.33 * k, m * 0.2 * k], [0, -l - 0.16 * k, m * 0.32 * k], [0, -l + 0.02, m * 0.28 * k]], 0.058, SOL.steel, { ...o, seg: 5, steps: 6, taper: 2 }); };
  s.keep(() => { s.at(w, [0, 0, 0], 1, () => lead(KL, 7, (t) => 'kette' + Math.min(KN - 1, Math.floor(t * KN)))); s.at(w, [-PI / 2, 0, 0], 1, () => lead(1.0, 7, () => 'x_hieb')); });
  grip(s, 'R', '#706889', { size: 1.25, wrist: 0.062 });
  grip(s, 'L', '#706889', { size: 1.25, wrist: 0.062 });
  s.held('L', (k) => { for (const [r, z, y] of [[0.13, 0.03, -0.12], [0.15, -0.01, -0.15]] as const) links(s, Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * 2 * PI; return [Math.sin(a) * r * 0.5, y + Math.cos(a) * r, z + Math.sin(a) * r * 0.8]; }), 8, 0.06, SOL.edge, k, { thick: 0.019 }); }); void H;
  const iW = rig.id('wpnR'), iX = rig.id('x_hieb'), life = (c: ExtraCtx) => { if (c.clip || c.speed > 0.3) return; const t = c.t * 2.3; c.P[C.R]! += 0.045 * Math.sin(t); c.P[C.R + 2]! += 0.05 * Math.cos(t); };
  // Fliegt der Haken, ist die Hand leer
  return { ...FIX, key: 'sol_hook', geometry: s.finish(), rig, style: 'sword', bound: 2.5, life, tip: [0, 0, 0.12], opts: { wide: 0.05, reach: 0.12 }, clips: HOOK, extra: (c) => { const S = c.S, u = c.u, away = (c.clip === 'throw' || c.clip === 'cast') && u > 1.02 && u < 2.35, lash = c.clip === 'sweep' && u > 0.92 && u < 1.6; S.s[iW] = away || lash ? 0.001 : 1; S.s[iX] = lash ? Math.min(1, (u - 0.92) * 9 + 0.3) * Math.min(1, (1.6 - u) * 6 + 0.4) : 0.001; }, stance: { ...UPRIGHT, hip: [0, -0.05, 0], R: [-0.42, -0.56, 0.42], dR: [-0.1, -0.2, 0.98], L: [0.16, -0.5, 0.5], dL: [-0.1, 0.1, 1] }, gait: { swing: 0.12, swingR: 0.12, sway: 0.9, bob: 1.1 } };
}

// ---------------------------------------------------------------- Schanzgräber
/** Hammerstiel vor und hinter der Hand */ const HT = 0.98, HB = -0.42;
function sapper(detail: number): FigureModel {
  const f = soldierRig({ shW: 0.25, hipW: 0.125, legU: 0.43, legL: 0.42, armU: 0.33, armL: 0.32, neckH: 0.2, neck: 0.06, head: 0.255 }, 0.34, 1.28), { rig } = f, s = new Sculpt(rig, detail), { Y } = uniform(s, f, { coat: SOL.hide, hem: SOL.hideD, pauldrons: [1.05, 1.36], bracers: [false, true], arms: 1.3, belly: 0.035, sleeve: SOL.coat, sun: false, greaves: [false, true] });
  headed(s, 1.2, (P, h) => { deadFace(s, { half: true }); // Schaller mit langem Nackenschirm, darunter ein grauer Bart
    cap(s, P, h, [[0.5, 0.5, 0.56, -0.02], [0.72, 0.5, 0.56, -0.02], [0.96, 0.36, 0.42, -0.04], [1.08, 0.05, 0.08, -0.06]], SOL.plate, { seg: 8, crease: 12 }); s.plate((u, v) => { const a = lerp(1.05, 2 * PI - 1.05, u), b = 0.5 - 0.5 * Math.cos(a), r = 0.5 + 0.12 * v + 0.42 * v * b ** 2; return P(Math.sin(a) * (0.5 + 0.1 * v), 0.58 - 0.4 * v - 0.12 * v * b, Math.cos(a) * r * 1.05 - 0.02); }, SOL.plate, { skin: 'head', trimPaint: SOL.edge, nu: 6, nv: 1, trim: 0.13, from: P(0, 0.4, 0), thick: 0.018, crease: 14, inner: true });
    for (const [x, l, w] of [[0, 0.72, 0.17], [-0.2, 0.58, 0.15], [0.21, 0.62, 0.15], [-0.36, 0.4, 0.12], [0.36, 0.42, 0.12]] as const) lock(s, SOL.grey, [P(x * 0.9, 0.24, 0.48 - Math.abs(x) * 0.5), P(x * 1.15, 0.24 - l * 0.4, 0.6 - Math.abs(x) * 0.5), P(x * 0.9, 0.24 - l, 0.56 - Math.abs(x) * 0.5)], w * h, { steps: 4, flat: 0.6, root: 0.8 }); });
  // Latz der Lederschürze
  s.cloth((u, v) => { const x = u * 2 - 1; return [x * lerp(0.12, 0.19, v), Y(lerp(0.9, 0.1, v)), 0.215 + 0.03 * Math.sin(v * PI) - 0.06 * x * x]; }, SOL.hide, { skin: ['chest', 'spine'], nu: 4, nv: 3, from: [0, Y(0.5), 0], thick: 0.018, edge: SOL.hideD, edgeW: 0.09, hatch: 0.05 });
  // Pfahlbündel: fünf angespitzte Pfähle fächern über die Schultern
  s.at([0.02, Y(0.66), -0.28], [0.06, 0, 0.1], 1, () => { const o = { skin: 'chest', noOcc: true } as const; ([[-0.15, 0.86, 0.3], [-0.075, 1.0, 0.14], [0.0, 0.92, 0], [0.08, 1.04, -0.16], [0.155, 0.84, -0.32]] as const).forEach(([x, l, r], i) => s.at([x, 0, i % 2 ? -0.05 : 0.02], [0, 0, r], 1, () => { s.loft([[-0.62, 0.05], [0, 0.056], [l - 0.2, 0.05]].map(([y, q]) => ({ p: [0, y!, 0] as V3, r: q! })), SOL.wood, { ...o, seg: 6, caps: 'start', hatch: 0, crease: 40 }); s.loft([{ p: [0, l - 0.2, 0], r: 0.054 }, { p: [0, l + 0.06, 0], r: 0.004 }], SOL.pale, { ...o, seg: 5, crease: 12, hatch: 0 }); })); for (const y of [-0.3, 0.16]) s.loft([[-0.04, 0.8], [-0.03, 1], [0.03, 1], [0.04, 0.8]].map(([d, k]) => ({ p: [0, y + d!, -0.01] as V3, r: [(y > 0 ? 0.25 : 0.23) * k!, 0.12 * k!] as [number, number], n: 2.8 })), SOL.rope, { ...o, seg: 9, crease: 30, hatch: 1.4 }); });
  s.weapon('R', (k) => { const o = { skin: k, noOcc: true } as const; s.tube([[0, HB, 0], [0, HT, 0]], 0.036, SOL.wood, { ...o, seg: 6, steps: 1, hatch: 0 }); bands(s, [[0, 0, 0], [0, 0.34, 0]], 0.05, 0.1, SOL.hideD, k); s.loft([[-0.25, 0.09], [-0.23, 0.115], [-0.13, 0.115], [-0.11, 0.09], [0.11, 0.09], [0.13, 0.115], [0.23, 0.115], [0.25, 0.09]].map(([x, r]) => ({ p: [x!, HT - 0.02, 0] as V3, r: r!, n: 5 })), SOL.edge, { ...o, seg: 8, caps: true, crease: 20, hatch: 1.3 }); s.loft([[-0.14, 0.06], [-0.13, 0.075], [0.13, 0.075], [0.14, 0.05]].map(([y, r]) => ({ p: [0, HT + y!, 0] as V3, r: r!, n: 4 })), SOL.brass, { ...o, seg: 6, caps: true, crease: 25 }); });
  return { ...FIX, key: 'sol_sapper', geometry: s.finish(), rig, style: 'maul', bound: 2.7, tip: [0, 0, HT], opts: { grip2: -0.28, reach: HT + 0.12, wide: 0.06 }, clips: HAMMER, stance: { ...UPRIGHT, hip: [0, -0.06, 0], hipR: [0.02, -0.12, 0], head: [-0.06, 0.04, 0], R: [0.0, -0.66, 0.42], dR: [0.62, 0.66, 0.42], two: 1, fR: [-0.05, 0, -0.12], fL: [0.05, 0, 0.14] }, gait: { swing: 0.2, swingR: 0.2, sway: 1.1, bob: 1.3, lift: 0.85 } };
}

export const SOLDIERS: Record<string, Builder> = { sol_pike: (_l, d) => pike(d), sol_shield: (_l, d) => shieldman(d), sol_crossbow: (_l, d) => crossbowman(d), sol_drum: (_l, d) => drummer(d), sol_medic: (_l, d) => medic(d), sol_hook: (_l, d) => hooker(d), sol_sapper: (_l, d) => sapper(d) };

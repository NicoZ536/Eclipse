/** Trainingspuppe der Zuflucht: bauchiger, schief gebundener Strohleib auf festem Pfahl, links aufgerissen, hinten geflickt; Zielscheibe in Lapisblau und Altgold, helles Sackgesicht unter schiefem Kesselhut. */
import * as THREE from 'three';
import { euler } from '../anim/biped';
import { C } from '../anim/pose';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import { cloth, leather, metal } from '../parts/body';
import { PI, bump, lerp, links } from './enemies_b_bits';

const q0 = new THREE.Quaternion();
export function trainingDummy(detail: number): FigureModel {
  const rig = bipedRig(body({ hipH: 0.92, spine: 0.15, chest: 0.2, shW: 0.21, head: 0.25 })); rig.bone('x_post', 'hips', [0, 0.92, 0]); rig.bone('x_rope', 'chest', [-0.62, 1.42, 0]);
  const s = new Sculpt(rig, detail), raw = { raw: true, noise: 0.4 }, wood = leather('#7d6a55', '#94805f', raw), end2 = leather('#c4b18c', '#a8946f', raw), straw = cloth('#c0b28c', '#a09273', raw), strawD = cloth('#8f8367', '#b8aa86', raw), rope = leather('#8d7d63', '#6b5e4b', raw), sack = cloth('#e2d8bf', '#cdbf9f', { raw: true, noise: 0.2 }), patch = cloth('#a08a6a', '#8a7557', raw), patchL = cloth('#8b8f9a', '#747886', raw), hollow = cloth('#5a4936', '#463828', raw), iron = metal('#8a8d92', '#62656c', { raw: true, metal: 0.6 }), rust = metal('#8a7a66', '#64584b', { raw: true, metal: 0.5 }), lapis = cloth('#5a6f9c', '#4a5d86', { raw: true }), gold = cloth('#c7a55e', '#a98a4c', { raw: true }), white = cloth('#ddd2b8', undefined, { raw: true }), torsoS: Skin = ['hips', 'spine', 'chest'];
  // Pfahl steht fest, der Strohleib federt darüber
  s.loft([0, 0.12, 0.45, 0.8, 1.0].map((y, i) => ({ p: [0.004 * Math.sin(y * 9), y, 0] as V3, r: [0.066 + (i ? 0 : 0.012), 0.062], n: 2.6, f: (a: number) => 1 + 0.07 * Math.sin(a * 5 + y * 3) })), wood, { skin: 'x_post', seg: 10, flat: true, caps: true, crease: 30, hatch: 0.05 });
  // Vier krumme Stützen, jede anders lang und anders gebogen
  for (const [az, len, top, bow, r] of [[0.75, 0.42, 0.38, 0.05, 0.036], [2.3, 0.34, 0.3, -0.03, 0.032], [3.95, 0.47, 0.42, 0.07, 0.034], [5.5, 0.37, 0.33, -0.05, 0.038]] as const) s.at([0, 0, 0], [0, az, 0], 1, () => s.loft([0, 0.35, 0.7, 0.96, 1].map((k) => ({ p: [lerp(0.04, len, k), lerp(top, 0.025, k) + bow * Math.sin(k * PI), bow * 0.8 * Math.sin(k * 2.4)] as V3, r: [r * (1 + 0.12 * Math.sin(k * 9 + az)), r * 1.15], n: 3 })), wood, { skin: 'x_post', seg: 7, caps: true, crease: 32, hatch: 0.05 }));
  for (const y of [0.3, 0.335, 0.37]) s.loft([{ p: [0, y - 0.016, 0], r: 0.072 }, { p: [0, y, 0], r: 0.088 }, { p: [0, y + 0.016, 0], r: 0.072 }], rope, { skin: 'x_post', seg: 9, flat: true, hatch: 1.0 });
  // Strohleib: Bündel, zwischen den Seilen herausgequollen
  const cx = (y: number) => 0.035 * Math.sin((y - 0.76) * 4.2) - 0.012, belly = (y: number) => 0.16 + 0.062 * bump(y, 0.98, 0.17) + 0.022 * bump(y, 1.3, 0.1), R = (y: number) => belly(y) + 0.028 * (Math.abs(Math.sin((y - 0.82) * PI / 0.19)) - 0.6), GASH = 2.25; // Riss hinten links
  const ys = [0.74, 0.79, 0.85, 0.91, 0.97, 1.03, 1.1, 1.16, 1.22, 1.29, 1.36, 1.43, 1.49, 1.53], end = (i: number) => (i === 0 ? 0.6 : i === 12 ? 0.62 : i === 13 ? 0.34 : 1);
  const gash = (a: number, y: number) => bump(Math.atan2(Math.sin(a - GASH), Math.cos(a - GASH)), 0, 0.3) * bump(y, 1.1, 0.13);
  // Winkel a der Ringe: 0 = +X, π/2 = +Z
  s.loft(ys.map((y, i) => ({ p: [cx(y), y, 0] as V3, r: [R(y) * 1.12 * end(i), R(y) * 0.98 * end(i)], f: (a: number) => 1 + 0.045 * Math.sin(a * 5 + y * 6) + 0.03 * Math.sin(a * 13) - 0.3 * gash(-a + PI / 2, y) })), straw, { skin: torsoS, seg: 18, flat: true, caps: true, crease: 50, hatch: 0.12, shade: (a, v) => 0.92 + 0.24 * Math.sin(a * 5 + 1 + v * 3) - 0.5 * gash(-a + PI / 2, lerp(0.74, 1.53, v)) });
  // Seile sitzen schief und verschieden tief
  for (const [y, tilt] of [[0.83, 0.05], [1.215, -0.07], [1.4, 0.04]] as const) for (const d of [-0.013, 0.013]) s.at([cx(y), y + d, 0], [tilt * 0.6, 0, tilt], 1, () => s.loft([{ p: [0, -0.013, 0], r: [R(y) * 1.12, R(y) * 0.98] }, { p: [0, 0, 0], r: [R(y) * 1.12 + 0.024, R(y) * 0.98 + 0.024] }, { p: [0, 0.013, 0], r: [R(y) * 1.12, R(y) * 0.98] }], rope, { skin: torsoS, seg: 14, flat: true, hatch: 0.9 }));
  // Haut des Leibs: a ab +Z Richtung +X
  const hull = (a: number, y: number, k = 1): V3 => [cx(y) + Math.sin(a) * R(y) * 1.12 * k, y, Math.cos(a) * R(y) * 0.98 * k];
  // Riss: dunkle Höhle, aus der lange Büschel quellen
  s.plate((u, v) => { const x = u * 2 - 1, w = 0.42 * Math.sin((0.1 + v * 0.85) * PI) * (1 + 0.2 * Math.sin(v * 19)); return hull(GASH + x * w, lerp(1.25, 0.95, v) + 0.012 * Math.sin(u * 17), 0.94 + 0.07 * x * x); }, hollow, { skin: torsoS, nu: 4, nv: 4, trim: 0.1, trimPaint: strawD, from: [0, 1.1, 0], thick: 0.012, hatch: 0 });
  for (const [da, y, l, dx] of [[-0.12, 1.16, 0.2, -0.05], [0.14, 1.12, 0.26, 0.06], [0.0, 1.05, 0.3, 0.01], [-0.2, 1.02, 0.18, -0.08], [0.24, 1.02, 0.2, 0.09]] as const) { const p = hull(GASH + da, y, 0.86), n: V3 = [Math.sin(GASH + da), 0, Math.cos(GASH + da)]; s.horn([p, [p[0] + n[0] * l * 0.55 + n[2] * dx, y + 0.01, p[2] + n[2] * l * 0.55 - n[0] * dx], [p[0] + n[0] * l * 0.85 + n[2] * dx * 2, y - l * 0.75, p[2] + n[2] * l * 0.85 - n[0] * dx * 2]], 0.042, dx > 0 ? straw : strawD, { skin: torsoS, seg: 5, steps: 3, flat: 0.5, taper: 1.7 }); }
  // Sackleinenflicken auf dem Rücken, grob vernäht
  const sew = (a0: number, a1: number, y0: number, y1: number, sk: number, p: Paint) => { const f = (u: number, v: number): V3 => hull(lerp(a0, a1, u) + sk * (v - 0.5), lerp(y1, y0, v) + 0.02 * Math.sin(u * 5), 1.045); s.plate(f, p, { skin: torsoS, nu: 4, nv: 3, trim: 0.08, trimPaint: p, from: [0, (y0 + y1) / 2, 0], thick: 0.012, hatch: 0.8, inner: true }); for (const [u, v, h] of [[0.02, 0.25, 0], [0.02, 0.7, 0], [0.98, 0.3, 0], [0.98, 0.75, 0], [0.3, 0.02, 1], [0.7, 0.98, 1]] as const) { const q = f(u, v), b = Math.atan2(q[0] - cx(q[1]), q[2]), d = 0.11; s.tube(h ? [hull(b, q[1] - 0.026, 1.12), hull(b, q[1] + 0.026, 1.12)] : [hull(b - d, q[1] - 0.01, 1.11), hull(b, q[1], 1.15), hull(b + d, q[1] + 0.01, 1.11)], 0.0075, end2, { skin: torsoS, seg: 4, steps: 2, noOcc: true }); } };
  sew(3.05, 4.2, 0.93, 1.16, 0.12, patch); sew(3.0, 3.6, 1.24, 1.37, -0.1, patchL);
  const tuft = (c: V3, n: number, r: number, l: number, dn: number, skin: Skin, az = 0) => { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI + az, q = l * (0.6 + 0.8 * bump(Math.sin(i * 2.7), 1, 0.8)); s.horn([[c[0] + Math.sin(a) * r * 0.7, c[1], c[2] + Math.cos(a) * r * 0.7], [c[0] + Math.sin(a) * r * 1.25, c[1] - dn * q * 0.5, c[2] + Math.cos(a) * r * 1.25], [c[0] + Math.sin(a) * r * 1.6, c[1] - dn * q, c[2] + Math.cos(a) * r * 1.6]], 0.034, i % 2 ? straw : strawD, { skin, seg: 4, steps: 2, flat: 0.5 }); } };
  tuft([cx(0.8), 0.81, 0], 12, 0.13, 0.22, 1, ['hips', 'spine']); tuft([cx(1.47), 1.47, 0], 9, 0.1, 0.14, 0.6, 'chest', 0.3);
  // Querbalken mit Strohmanschetten
  s.loft([-0.7, -0.68, -0.3, 0.2, 0.66, 0.68].map((x, i) => ({ p: [x, 1.36 + x * 0.05, -0.0] as V3, r: i === 0 || i === 5 ? [0.034, 0.034] : [0.044, 0.044], n: 3.2 })), wood, { skin: 'chest', seg: 8, crease: 30, hatch: 0.05 });
  for (const x of [-0.702, 0.682]) s.loft([{ p: [x - 0.003, 1.36 + x * 0.05, 0], r: 0.037, n: 3.2 }, { p: [x + 0.003, 1.36 + x * 0.05, 0], r: 0.037, n: 3.2 }], end2, { skin: 'chest', seg: 8, caps: true });
  s.both((sd) => { const y = (x: number) => 1.36 + sd * x * 0.05; s.loft([{ p: [0.2, y(0.2), 0], r: 0.1 }, { p: [0.3, y(0.3), 0], r: [0.088, 0.09] }, { p: [0.37, y(0.37), 0], r: 0.06 }, { p: [0.43, y(0.43), 0], r: [0.086, 0.09] }, { p: [0.52, y(0.52), 0], r: [0.1, 0.1], f: (a) => 1 + 0.12 * Math.sin(a * 7) }, { p: [0.53, y(0.53), 0], r: 0.05 }], straw, { skin: 'chest', seg: 12, crease: 50, hatch: 0.1, shade: (a) => 0.9 + 0.22 * Math.sin(a * 7) }); for (const x of [0.36, 0.378]) s.loft([{ p: [x - 0.01, y(x), 0], r: 0.062 }, { p: [x, y(x), 0], r: 0.08 }, { p: [x + 0.01, y(x), 0], r: 0.062 }], rope, { skin: 'chest', seg: 9, hatch: 1 }); });
  // Zielscheibe auf der Brust, leicht schief, mit Pfeilstumpf
  s.at([cx(1.14) - 0.01, 1.15, 0.245], [-0.16, 0, 0.12], 1, () => {
    for (const [r, z, p] of [[0.19, 0, white], [0.142, 0.014, lapis], [0.088, 0.028, white], [0.044, 0.042, gold]] as const) s.loft([{ p: [0, 0, z - 0.016], r: r }, { p: [0, 0, z], r }, { p: [0, 0, z + 0.003], r: r * 0.94 }], p, { skin: ['spine', 'chest'], seg: 16, caps: true, crease: 25, hatch: 0.8 });
    s.loft([{ p: [0, 0, -0.024], r: 0.208 }, { p: [0, 0, -0.002], r: 0.208 }, { p: [0, 0, 0.006], r: 0.185 }], wood, { skin: ['spine', 'chest'], seg: 16, crease: 25, caps: 'start' });
    s.at([0.05, 0.045, 0.02], [-0.3, 0.35, 0], 1, () => { s.tube([[0, 0, 0], [0, 0, 0.3]], 0.008, end2, { skin: 'chest', seg: 5, steps: 1 }); for (const r of [0, 2.1, 4.2]) s.at([0, 0, 0.24], [0, 0, r], 1, () => s.cloth((u, v) => [0, 0.006 + u * 0.035, v * 0.075 + u * 0.02], lapis, { skin: 'chest', nu: 2, nv: 1, thick: 0.003 })); });
  });
  s.at(rig.at('head'), [-0.42, 0.06, 0.1], 1, () => dummyHead(s, { sack, rope, iron, rust, straw })); // Kopf hängt zurück: das Gesicht zeigt zur Kamera
  // Übungsschild links, Kettenrest rechts
  s.at([0.6, 1.3, 0.075], [0, 0.25, 0.1], 1, () => { s.plate((u, v) => { const a = u * 2 * PI, r = 0.17 * v + 0.004; return [Math.sin(a) * r, Math.cos(a) * r, 0.03 * (1 - v * v)]; }, wood, { skin: 'chest', trimPaint: rust, nu: 12, nv: 2, trim: 0.14, closedU: true, side: 1, thick: 0.014, hatch: 0, inner: true }); s.ball([0, 0, 0.045], [0.045, 0.045, 0.03], iron, { skin: 'chest', seg: 8, rows: 4 }); });
  links(s, [[-0.6, 1.31, 0.02], [-0.61, 1.2, 0.03], [-0.6, 1.08, 0.02]], 4, 0.034, rust, 'x_rope');
  const hip = 0, spine = 1, chest = 2, head = 4;
  return {
    key: 'training_dummy', geometry: s.finish(), rig, style: 'sword', height: 1.95, bound: 1.6, gait: { swing: 0, swingR: 0, lean: 0, sway: 0, lift: 0, stride: 0, bob: 0, limp: 0 },
    stance: { hip: [0, 0, 0], hipR: [0, 0, 0], spine: [0, 0, 0.02], chest: [0, 0, -0.03], head: [0, 0, 0], fR: [0, 0, 0], fL: [0, 0, 0] },
    // Nur Biegung durch Treffer: Pfahl bleibt am Boden, keine Kopfdrehung
    extra: (c) => {
      const { S, P } = c; S.p[hip]!.copy(S.rest[hip]!); S.q[hip]!.identity(); S.follow(spine); S.q[spine]!.multiply(euler(P, C.spine, q0, 0.8)); S.follow(chest); S.q[chest]!.multiply(euler(P, C.chest, q0, 0.8)); S.follow(3); S.follow(head); S.q[head]!.multiply(euler(P, C.chest, q0, 0.6));
      for (let i = 5; i < S.n; i++) S.follow(i);
    },
  };
}
function dummyHead(s: Sculpt, m: Record<'sack' | 'rope' | 'iron' | 'rust' | 'straw', Paint>) {
  const P = (x: number, y: number, z: number): V3 => [x, y, z], sk = 'head', ink: Paint = { c: '#2a2420', noise: 0 };
  s.loft([{ p: P(0, -0.08, 0), r: [0.05, 0.05] }, { p: P(0, -0.02, 0), r: [0.075, 0.08] }, { p: P(0, 0.06, 0.01), r: [0.108, 0.118] }, { p: P(0, 0.15, 0.0), r: [0.115, 0.125] }, { p: P(0, 0.23, 0), r: [0.09, 0.1] }, { p: P(0, 0.26, 0), r: [0.03, 0.03] }], m.sack, { skin: ['head', 'neck'], seg: 12, flat: true, caps: true, crease: 60, shade: (a, v) => 0.9 + 0.16 * Math.sin(a * 5 + v * 7) });
  s.loft([{ p: P(0, -0.04, 0), r: 0.066 }, { p: P(0, -0.025, 0), r: 0.086 }, { p: P(0, -0.01, 0), r: 0.068 }], m.rope, { skin: sk, seg: 9, flat: true, hatch: 1 });
  // Gesicht: ein Knopfauge, ein Kreuzstich, krumme Naht als Mund
  for (const f of [1, -1]) s.tube([P(-0.07, 0.1 + f * 0.028, 0.121), P(-0.044, 0.1, 0.136), P(-0.018, 0.1 - f * 0.028, 0.135)], 0.0085, ink, { skin: sk, seg: 4, steps: 2, noOcc: true });
  s.ball(P(0.045, 0.104, 0.122), [0.03, 0.031, 0.017], ink, { skin: sk, seg: 8, rows: 3, noOcc: true });
  s.tube([P(-0.062, 0.032, 0.112), P(-0.02, 0.012, 0.128), P(0.03, 0.026, 0.127), P(0.066, 0.054, 0.108)], 0.007, ink, { skin: sk, seg: 4, steps: 6, noOcc: true }); for (let i = 0; i < 4; i++) { const x = -0.042 + i * 0.03, y = 0.022 + 0.14 * Math.max(0, x) ** 0.9; s.tube([P(x, y + 0.02, 0.127), P(x, y - 0.018, 0.127)], 0.0055, ink, { skin: sk, seg: 4, steps: 1, noOcc: true }); }
  // Verbeulter Kesselhut, klein, schief und in den Nacken geschoben: das Gesicht bleibt von oben frei
  s.at(P(0.03, 0.19, -0.06), [-0.5, 0.1, -0.34], 0.84, () => {
    const dome = (u: number, v: number): V3 => { const a = u * 2 * PI, e = lerp(0.02, 1.5, v), k = 1 - 0.2 * bump(a, 1.2, 0.5) * bump(v, 0.45, 0.3); return [Math.sin(a) * Math.cos(e) * 0.135 * k, Math.sin(e) * 0.135, Math.cos(a) * Math.cos(e) * 0.148 * k]; };
    s.plate(dome, m.iron, { skin: sk, trimPaint: m.rust, nu: 12, nv: 3, trim: 0.1, closedU: true, from: [0, 0, 0], thick: 0.008 });
    s.plate((u, v) => { const a = u * 2 * PI, r = lerp(0.13, 0.225, v); return [Math.sin(a) * r, 0.012 - 0.055 * v * v - 0.012 * Math.sin(a * 2) * v, Math.cos(a) * r * 1.06]; }, m.iron, { skin: sk, trimPaint: m.rust, nu: 14, nv: 1, trim: 0.16, closedU: true, side: -1, thick: 0.008, inner: true });
    s.plate((u, v) => { const e = lerp(-0.05, PI + 0.05, u), r = 0.14; return [(v - 0.5) * 0.035, Math.sin(e) * r * 0.99, Math.cos(e) * r * 1.09]; }, m.rust, { skin: sk, nu: 7, nv: 1, trim: 0.25, from: [0, 0, 0], thick: 0.012 });
  });
}

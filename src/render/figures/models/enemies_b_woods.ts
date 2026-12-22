/** Dornenbestie der Verlorenen Wälder und Trainingspuppe der Heimatbasis. */
import * as THREE from 'three';
import { euler } from '../anim/biped';
import { C } from '../anim/pose';
import { quadRig, type QuadSpec } from '../anim/quad';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import { quadBody, quadLeg } from '../parts/beast';
import { bone, cloth, glow, leather, metal } from '../parts/body';
import { PI, bump, lerp, links, ribbon } from './enemies_b_bits';

// ---------------------------------------------------------------- Dornenbestie
const Q: QuadSpec = {
  hipH: 0.84, shH: 1.0, len: 0.92, hipW: 0.17, shW: 0.215, front: [0.36, 0.36, 0.24], back: [0.36, 0.3, 0.2],
  neckAt: [0, 0.97, 0.44], neck: [0, -0.05, 0.26], headOff: [0, -0.045, 0.02],
  tail: [[0, 0.84, -0.52], [0, 0.78, -0.7], [0, 0.68, -0.88], [0, 0.6, -1.04]], tailOpt: { stiff: 0.2, gravity: 4 },
};
/** Rumpfquerschnitte: Lage, halbe Breite, Höhe über und unter der Achse. Schwerer Widerrist, schmale Lende. */
const HULL: [number, number, number, number][] = [[-0.13, 0.07, 0.03, 0.08], [-0.03, 0.15, 0.08, 0.19], [0.16, 0.185, 0.1, 0.24], [0.4, 0.17, 0.1, 0.24], [0.62, 0.225, 0.2, 0.31], [0.82, 0.255, 0.24, 0.34], [1.0, 0.22, 0.17, 0.29], [1.13, 0.13, 0.08, 0.16]];
/** Punkt auf der Rumpfhaut: a = 0 oben, ±π/2 Flanke; t entlang der Achse. */
function hide(a: number, t: number, k = 1): V3 {
  let i = 0; while (i < HULL.length - 2 && t > HULL[i + 1]![0]) i++; const p = HULL[i]!, q = HULL[i + 1]!, f = Math.min(1, Math.max(0, (t - p[0]) / (q[0] - p[0]))), w = lerp(p[1], q[1], f), up = lerp(p[2], q[2], f), dn = lerp(p[3], q[3], f);
  return [Math.sin(a) * w * k, Q.hipH + (Q.shH - Q.hipH) * t + (up - dn) * 0.5 + Math.cos(a) * ((up + dn) / 2) * k, Q.len * (t - 0.5)];
}
export function thornBeast(detail: number): FigureModel {
  const rig = quadRig(Q), s = new Sculpt(rig, detail), trunk: Skin = ['hips', 'spine', 'chest'];
  const meat = leather('#6f6558', '#5b5348', { noise: 0.3 }), bark = leather('#85735a', '#a08c6a', { noise: 0.45 }), rim = leather('#b7a684', undefined, { noise: 0.2 }), dark = leather('#4c4238'), thorn = bone('#7a6852', '#efe2c2'), moss = cloth('#6d7a55', '#8f9a6c', { noise: 0.4 }), tusk = bone('#efe4c6', '#b59a6c'), blight = glow('#9a4dff', 0.85), gum: Paint = { c: '#5a2f33', noise: 0.2 };
  const muscle = (a: number, t: number) => 1 + 0.06 * bump(t, 0.8, 0.2) * Math.sin(a * 5 + 1) - 0.05 * bump(t, 0.42, 0.14) * (0.5 + 0.5 * Math.cos(a * 8));
  quadBody(s, Q, meat, HULL, { seg: 14, f: muscle });
  // Hals: tief getragen, zur Brust hin mächtig
  s.loft([{ p: [0, 0.84, 0.3], r: [0.17, 0.2] }, { p: [0, 0.89, 0.46], r: [0.205, 0.235] }, { p: [0, 0.9, 0.58], r: [0.175, 0.2] }, { p: [0, 0.9, 0.7], r: [0.13, 0.145] }, { p: [0, 0.91, 0.78], r: [0.1, 0.105] }], meat, { skin: ['chest', 'neck', 'neck2', 'head'], seg: 11, crease: 60, caps: true, shade: (a) => 0.86 + 0.14 * Math.cos(a * 6) });
  legs(s, meat, dark, bark, rim, thorn);
  // Rindenpanzer: überlappende Platten vom Widerrist bis zur Kruppe
  s.both(() => {
    for (const [a0, a1, t0, t1, k] of [[1.02, 1.78, 0.98, 0.62, 1.08], [0.52, 1.24, 1.06, 0.6, 1.13], [0.06, 0.66, 1.02, 0.56, 1.17]] as const) barkPlate(s, (u, v) => hide(lerp(a0, a1, u), lerp(t0, t1, v) - 0.05 * Math.sin(u * PI) * v, k + 0.05 * v), bark, rim, trunk);
    for (const [a0, a1, t0, t1, k] of [[0.72, 1.5, 0.56, 0.3, 1.07], [0.1, 0.8, 0.6, 0.28, 1.12], [0.62, 1.42, 0.26, -0.02, 1.08], [0.08, 0.74, 0.3, -0.06, 1.13]] as const) barkPlate(s, (u, v) => hide(lerp(a0, a1, u), lerp(t0, t1, v) - 0.04 * Math.sin(u * PI) * v, k + 0.06 * v), bark, rim, trunk);
    // Verderbnis glimmt zwischen den Platten
    s.crack((u, v) => hide(lerp(0.4, 1.7, u), lerp(1.02, 0.1, v), 1.02), [[0.95, 0.3], [0.8, 0.42], [0.88, 0.52], [0.7, 0.62], [0.82, 0.74]], 0.016, blight, { skin: trunk, side: -1, lift: 0.006 });
  });
  ridge(s, thorn, moss, trunk); headParts(s, { meat, bark, rim, thorn, tusk, blight, gum, dark });
  // Schweif: Rankenstrang mit Dornen
  const tail: V3[] = Q.tail!, tk: Skin = ['tail0', 'tail1', 'tail2'];
  s.tube([[0, 0.86, -0.42], ...tail], (t) => 0.052 * (1 - t * 0.75), bark, { skin: ['hips', ...tk], seg: 6, steps: 7 });
  for (let i = 0; i < 6; i++) { const t = 0.15 + i * 0.15, a = tail[Math.min(2, Math.floor(t * 3))]!, b = tail[Math.min(3, Math.floor(t * 3) + 1)]!, f = t * 3 - Math.floor(t * 3), p: V3 = [0, lerp(a[1], b[1], f), lerp(a[2], b[2], f)], sd = i % 2 ? 1 : -1, l = 0.1 + 0.05 * Math.sin(i * 1.7); s.horn([p, [sd * l * 0.5, p[1] + l * 0.6, p[2] - 0.03], [sd * l * 0.75, p[1] + l, p[2] - 0.1]], 0.02, thorn, { skin: tk, seg: 4, steps: 2 }); }
  return {
    key: 'thorn_beast', geometry: s.finish({ aoReach: 0.35 }), rig, style: 'claw', height: 1.2, bound: 1.7, tip: [0, -0.06, 0.34], quad: { spec: Q, gallop: 1, heavy: 0.7 },
    stance: { hip: [0, -0.07, 0], chest: [0.16, 0, 0], head: [0.08, 0, 0], fR: [-0.03, 0, 0.07], fL: [0.03, 0, -0.06], dR: [-0.03, 0, -0.1], dL: [0.03, 0, 0.06] }, dissolve: '#7d9a4a',
  };
}
/** Rindenplatte mit gezackter Hinterkante und hellem Bruchrand. */
function barkPlate(s: Sculpt, fn: (u: number, v: number) => V3, p: Paint, rim: Paint, skin: Skin) {
  s.plate(fn, p, { skin, trimPaint: rim, nu: 3, nv: 3, trim: 0.09, from: [0, 0.82, 0], thick: 0.018, raise: 0.004, hatch: 0.12, ridge: (u, v) => 0.012 * Math.sin(u * 19) * (0.4 + v) });
}
function legs(s: Sculpt, meat: Paint, dark: Paint, bark: Paint, rim: Paint, thorn: Paint) {
  s.both(() => {
    quadLeg(s, Q, true, meat, [0.115, 0.09, 0.062, 0.056, 0.05, 0.08], { paw: dark, claws: thorn }); quadLeg(s, Q, false, meat, [0.125, 0.1, 0.06, 0.05, 0.044, 0.074], { paw: dark, claws: thorn });
    for (const [n, L, r, thigh] of [['frontL', Q.front, 0.072, 0], ['backL', Q.back, 0.064, 1]] as const) {
      const a = s.rig.at(n + 'U'), y1 = a[1] - L[0], y2 = y1 - L[1];
      s.plate((u, v) => { const q = lerp(-1.35, 1.35, u), k = r * lerp(1.25, 0.98, v); return [a[0] + Math.sin(q) * k, y1 + 0.03 - v * L[1] * 0.92, a[2] + Math.cos(q) * k * 1.15]; }, bark, { skin: n + 'M', trimPaint: rim, nu: 3, nv: 2, trim: 0.11, from: [a[0], y1 - 0.1, a[2]], thick: 0.014, hatch: 0.1 });
      const zz = thigh ? -1 : 1; for (const [y, l] of [[y1 + 0.03, 0.15], [y1 - 0.1, 0.1]] as const) s.horn([[a[0] + 0.03, y, a[2] - zz * 0.05], [a[0] + 0.06, y + 0.02, a[2] - zz * (0.05 + l * 0.6)], [a[0] + 0.07, y + l * 0.5, a[2] - zz * (0.06 + l)]], 0.024, thorn, { skin: n + 'M', seg: 4, steps: 2 }); // Ellenbogendornen
      const vine: V3[] = []; for (let i = 0; i <= 7; i++) { const t = i / 7, q = 0.6 + t * 9, k = lerp(thigh ? 0.115 : 0.1, 0.068, t); vine.push([a[0] + Math.sin(q) * k, a[1] - 0.06 - t * (L[0] + L[1] - 0.12), a[2] + Math.cos(q) * k * 1.25]); } void y2;
      s.tube(vine, 0.013, thorn, { skin: [n + 'U', n + 'M'], seg: 4, steps: 11 });
    }
  });
}
/** Rückenkamm: lange, nach hinten geschwungene Dornen in drei Reihen, Moos im Nacken. */
function ridge(s: Sculpt, thorn: Paint, moss: Paint, trunk: Skin) {
  const sk: Skin = ['hips', 'spine', 'chest', 'neck'];
  for (let i = 0; i < 9; i++) { const t = 1.12 - i * 0.135, l = 0.13 + 0.27 * bump(t, 0.72, 0.34), b = hide(0, t, 0.96), sw = 0.03 * Math.sin(i * 2.3); s.horn([b, [b[0] + sw, b[1] + l * 0.62, b[2] - l * 0.22], [b[0] + sw * 2, b[1] + l, b[2] - l * 0.72]], 0.034 + l * 0.05, thorn, { skin: sk, seg: 5, steps: 4, flat: 1.35, ribs: 0.05 }); }
  s.both((sd) => { for (let i = 0; i < 6; i++) { const t = 1.02 - i * 0.19 + (sd < 0 ? 0.06 : 0), a = 0.5 + 0.12 * Math.sin(i * 1.9 + sd), l = 0.1 + 0.17 * bump(t, 0.76, 0.32), b = hide(a, t, 1.06), o = Math.sin(a + 0.25); s.horn([b, [b[0] + l * o * 0.6, b[1] + l * 0.6, b[2] - l * 0.2], [b[0] + l * o * 0.9, b[1] + l * 0.95, b[2] - l * 0.75]], 0.03, thorn, { skin: trunk, seg: 4, steps: 3 }); } });
  for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.42, b = hide(a, 1.05, 1.02), o = Math.sin(a); ribbon(s, [b, [b[0] + o * 0.05, b[1] + 0.03, b[2] - 0.1], [b[0] + o * 0.09, b[1] - 0.05 - Math.abs(a) * 0.05, b[2] - 0.2 - 0.04 * (i % 2)]], 0.05, moss, { skin: trunk, nv: 3, side: [Math.cos(a), -Math.sin(a), 0], from: [0, 0.8, b[2]], wear: 0.3 }); }
}
function headParts(s: Sculpt, m: Record<'meat' | 'bark' | 'rim' | 'thorn' | 'tusk' | 'blight' | 'gum' | 'dark', Paint>) {
  const h = s.rig.at('head'), P = (x: number, y: number, z: number): V3 => [x, h[1] + y, h[2] + z], sk = 'head';
  s.loft([{ p: P(0, 0.0, -0.05), r: [0.09, 0.09] }, { p: P(0, 0.02, 0.04), r: [0.125, 0.11] }, { p: P(0, 0.015, 0.12), r: [0.12, 0.1] }, { p: P(0, 0.0, 0.2), r: [0.082, 0.078] }, { p: P(0, -0.015, 0.31), r: [0.07, 0.062] }, { p: P(0, -0.02, 0.37), r: [0.062, 0.055], n: 2.8 }, { p: P(0, -0.02, 0.385), r: [0.035, 0.03] }], m.meat, { skin: sk, seg: 9, caps: true, crease: 50 });
  // Unterkiefer am beweglichen Knochen, dunkler Rachen
  const j = s.rig.at('jaw'), J = (x: number, y: number, z: number): V3 => [x, j[1] + y, j[2] + z];
  s.loft([{ p: J(0, -0.02, -0.03), r: [0.075, 0.04] }, { p: J(0, -0.045, 0.08), r: [0.09, 0.042] }, { p: J(0, -0.05, 0.2), r: [0.066, 0.034] }, { p: J(0, -0.04, 0.32), r: [0.056, 0.032] }, { p: J(0, -0.03, 0.345), r: [0.03, 0.018] }], m.bark, { skin: 'jaw', seg: 8, caps: true, crease: 50 });
  s.loft([{ p: J(0, -0.006, 0.0), r: [0.06, 0.014] }, { p: J(0, -0.014, 0.18), r: [0.052, 0.012] }, { p: J(0, -0.008, 0.31), r: [0.036, 0.01] }], m.gum, { skin: 'jaw', seg: 5, caps: true, noOcc: true });
  for (const sg of [1, -1]) { // Schnauzenplatten und Stirnschild
    s.plate((u, v) => { const a = sg * lerp(0.04, 1.2, u), k = lerp(0.128, 0.08, v ** 0.8); return P(Math.sin(a) * k, 0.012 + Math.cos(a) * k * 0.92 - 0.02 * v, lerp(0.0, 0.2, v)); }, m.bark, { skin: sk, trimPaint: m.rim, nu: 3, nv: 2, trim: 0.11, from: P(0, 0, 0.1), thick: 0.014, hatch: 0.1 });
  }
  s.plate((u, v) => { const a = lerp(-0.85, 0.85, u), k = lerp(0.084, 0.064, v); return P(Math.sin(a) * k, -0.01 + Math.cos(a) * k, lerp(0.17, 0.37, v)); }, m.bark, { skin: sk, trimPaint: m.rim, nu: 3, nv: 2, trim: 0.12, from: P(0, -0.02, 0.27), thick: 0.012, hatch: 0.1 });
  s.both(() => {
    s.tube([P(0.05, 0.05, 0.205), P(0.092, 0.045, 0.165), P(0.12, 0.04, 0.115)], (t) => 0.02 * (1 - Math.abs(t - 0.5)), m.blight, { skin: sk, seg: 5, steps: 3, noOcc: true });
    s.horn([P(0.06, 0.07, 0.2), P(0.12, 0.095, 0.12), P(0.2, 0.16, -0.02), P(0.21, 0.25, -0.14)], 0.034, m.thorn, { skin: sk, seg: 5, steps: 5, ribs: 0.06 }); // Brauenhorn
    s.horn([P(0.1, 0.05, 0.03), P(0.19, 0.06, -0.03), P(0.24, 0.05, -0.12)], 0.032, m.bark, { skin: sk, seg: 4, steps: 3, flat: 0.5 }); // Ohr
    s.horn([J(0.055, -0.03, 0.24), J(0.115, -0.015, 0.29), J(0.14, 0.07, 0.31), J(0.115, 0.17, 0.27)], 0.027, m.tusk, { skin: 'jaw', seg: 6, steps: 6 }); // Hauer
    s.horn([J(0.08, -0.05, 0.1), J(0.14, -0.07, 0.08), J(0.18, -0.06, 0.0)], 0.022, m.thorn, { skin: 'jaw', seg: 4, steps: 2 });
    for (let i = 0; i < 4; i++) { const z = 0.35 - i * 0.05, x = 0.045 + i * 0.008; s.horn([P(x, -0.05, z), P(x * 1.08, -0.085, z), P(x * 0.95, -0.115 + (i ? 0.02 : 0), z - 0.01)], i ? 0.012 : 0.017, m.tusk, { skin: sk, seg: 4, steps: 2, noOcc: true }); if (i < 3) s.horn([J(x * 0.9, -0.03, z - 0.05), J(x, 0.0, z - 0.05), J(x, 0.03, z - 0.055)], 0.012, m.tusk, { skin: 'jaw', seg: 4, steps: 2, noOcc: true }); }
    s.ball(P(0.03, -0.0, 0.372), [0.013, 0.011, 0.016], { c: '#101014', noise: 0 }, { skin: sk, seg: 5, rows: 3, noOcc: true });
  });
}

// ---------------------------------------------------------------- Trainingspuppe
const q0 = new THREE.Quaternion();
export function trainingDummy(detail: number): FigureModel {
  const rig = bipedRig(body({ hipH: 0.92, spine: 0.15, chest: 0.2, shW: 0.21, head: 0.25 })); rig.bone('x_post', 'hips', [0, 0.92, 0]); rig.bone('x_rope', 'chest', [-0.62, 1.42, 0]);
  const s = new Sculpt(rig, detail), wood = leather('#8a6f4e', '#a78a62', { noise: 0.4 }), end = leather('#cdb486', '#b99c6c'), straw = cloth('#cbb274', '#a88f56', { noise: 0.5 }), strawD = cloth('#a08a52', '#cdb67a', { noise: 0.4 }), rope = leather('#a88f66', '#80694a'), sack = cloth('#b9a582', '#9c8763', { noise: 0.3 }), iron = metal('#7b7f86', '#565a63'), rust = metal('#8f7862', '#6b5442'), red = cloth('#a83c34', '#8c2f2a', { raw: true }), white = cloth('#e4dac0', undefined, { raw: true }), torsoS: Skin = ['hips', 'spine', 'chest'];
  // Pfahl steht fest, der Strohleib federt darüber
  s.loft([0, 0.12, 0.45, 0.8, 1.0].map((y, i) => ({ p: [0.004 * Math.sin(y * 9), y, 0] as V3, r: [0.066 + (i ? 0 : 0.012), 0.062], n: 2.6, f: (a: number) => 1 + 0.07 * Math.sin(a * 5 + y * 3) })), wood, { skin: 'x_post', seg: 10, flat: true, caps: true, crease: 30, hatch: 0.05 });
  s.both2(() => { for (const z of [1, -1]) s.at([0, 0, 0], [0, z * 0.8, 0], 1, () => { s.loft([{ p: [0.05, 0.36, 0], r: [0.03, 0.036], n: 4 }, { p: [0.36, 0.03, 0], r: [0.034, 0.04], n: 4 }, { p: [0.39, 0.0, 0], r: [0.034, 0.04], n: 4 }], wood, { skin: 'x_post', seg: 8, caps: true, crease: 30, hatch: 0.05 }); }); });
  for (const y of [0.3, 0.335, 0.37]) s.loft([{ p: [0, y - 0.016, 0], r: 0.072 }, { p: [0, y, 0], r: 0.088 }, { p: [0, y + 0.016, 0], r: 0.072 }], rope, { skin: 'x_post', seg: 9, flat: true, hatch: 1.0 });
  // Strohleib: Bündel, zwischen den Seilen herausgequollen
  const R = (y: number) => 0.148 + 0.03 * Math.sin((y - 0.86) * 5) + 0.026 * Math.abs(Math.sin((y - 0.82) * PI / 0.19));
  s.loft([0.76, 0.8, 0.86, 0.92, 0.98, 1.05, 1.11, 1.17, 1.24, 1.3, 1.36, 1.43, 1.48, 1.52].map((y, i, l) => ({ p: [0.008 * Math.sin(y * 13), y, 0] as V3, r: [R(y) * (i === 0 ? 0.75 : i > l.length - 3 ? 0.62 - (i - l.length + 2) * 0.28 : 1) * 1.1, R(y) * (i === 0 ? 0.75 : i > l.length - 3 ? 0.62 - (i - l.length + 2) * 0.28 : 1) * 0.95], f: (a: number) => 1 + 0.035 * Math.sin(a * 9 + y * 4) + 0.02 * Math.sin(a * 17) })), straw, { skin: torsoS, seg: 18, flat: true, caps: true, crease: 50, hatch: 0.12, shade: (a) => 0.9 + 0.2 * Math.sin(a * 9 + 1) });
  for (const y of [0.82, 1.01, 1.2, 1.39]) for (const d of [-0.012, 0.012]) s.loft([{ p: [0, y + d - 0.012, 0], r: [R(y) * 1.1, R(y) * 0.96] }, { p: [0.004, y + d, 0], r: [R(y) * 1.1 + 0.02, R(y) * 0.96 + 0.02] }, { p: [0, y + d + 0.012, 0], r: [R(y) * 1.1, R(y) * 0.96] }], rope, { skin: torsoS, seg: 14, flat: true, hatch: 0.9 });
  const tuft = (c: V3, n: number, r: number, l: number, dn: number, skin: Skin, az = 0) => { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI + az, q = l * (0.75 + 0.5 * bump(Math.sin(i * 2.7), 1, 0.8)); s.horn([[c[0] + Math.sin(a) * r * 0.7, c[1], c[2] + Math.cos(a) * r * 0.7], [c[0] + Math.sin(a) * r * 1.25, c[1] - dn * q * 0.5, c[2] + Math.cos(a) * r * 1.25], [c[0] + Math.sin(a) * r * 1.6, c[1] - dn * q, c[2] + Math.cos(a) * r * 1.6]], 0.03, i % 2 ? straw : strawD, { skin, seg: 4, steps: 2, flat: 0.5 }); } };
  tuft([0, 0.82, 0], 13, 0.13, 0.2, 1, ['hips', 'spine']); tuft([0, 1.47, 0], 10, 0.1, 0.12, 0.6, 'chest', 0.3);
  // Querbalken mit Strohmanschetten
  s.loft([-0.7, -0.68, -0.3, 0.2, 0.66, 0.68].map((x, i) => ({ p: [x, 1.36 + x * 0.05, -0.0] as V3, r: i === 0 || i === 5 ? [0.034, 0.034] : [0.044, 0.044], n: 3.2 })), wood, { skin: 'chest', seg: 8, crease: 30, hatch: 0.05 });
  for (const x of [-0.702, 0.682]) s.loft([{ p: [x - 0.003, 1.36 + x * 0.05, 0], r: 0.037, n: 3.2 }, { p: [x + 0.003, 1.36 + x * 0.05, 0], r: 0.037, n: 3.2 }], end, { skin: 'chest', seg: 8, caps: true });
  s.both((sd) => { const y = (x: number) => 1.36 + sd * x * 0.05; s.loft([{ p: [0.2, y(0.2), 0], r: 0.1 }, { p: [0.3, y(0.3), 0], r: [0.088, 0.09] }, { p: [0.37, y(0.37), 0], r: 0.06 }, { p: [0.43, y(0.43), 0], r: [0.086, 0.09] }, { p: [0.52, y(0.52), 0], r: [0.1, 0.1], f: (a) => 1 + 0.12 * Math.sin(a * 7) }, { p: [0.53, y(0.53), 0], r: 0.05 }], straw, { skin: 'chest', seg: 12, crease: 50, hatch: 0.1, shade: (a) => 0.9 + 0.22 * Math.sin(a * 7) }); for (const x of [0.36, 0.378]) s.loft([{ p: [x - 0.01, y(x), 0], r: 0.062 }, { p: [x, y(x), 0], r: 0.08 }, { p: [x + 0.01, y(x), 0], r: 0.062 }], rope, { skin: 'chest', seg: 9, hatch: 1 }); });
  // Zielscheibe auf der Brust, leicht schief, mit Pfeilstumpf
  s.at([0.012, 1.18, R(1.2) * 0.96 + 0.025], [-0.05, 0, 0.12], 1, () => {
    for (const [r, z, p] of [[0.165, 0, white], [0.115, 0.014, red], [0.068, 0.028, white], [0.028, 0.042, red]] as const) s.loft([{ p: [0, 0, z - 0.016], r: r }, { p: [0, 0, z], r }, { p: [0, 0, z + 0.003], r: r * 0.94 }], p, { skin: ['spine', 'chest'], seg: 16, caps: 'end', crease: 25, hatch: 0.8 });
    s.loft([{ p: [0, 0, -0.024], r: 0.18 }, { p: [0, 0, -0.004], r: 0.18 }, { p: [0, 0, 0.004], r: 0.16 }], wood, { skin: ['spine', 'chest'], seg: 16, crease: 25 });
    s.at([0.05, 0.045, 0.02], [-0.3, 0.35, 0], 1, () => { s.tube([[0, 0, 0], [0, 0, 0.3]], 0.008, end, { skin: 'chest', seg: 5, steps: 1 }); for (const r of [0, 2.1, 4.2]) s.at([0, 0, 0.24], [0, 0, r], 1, () => s.cloth((u, v) => [0, 0.006 + u * 0.035, v * 0.075 + u * 0.02], red, { skin: 'chest', nu: 2, nv: 1, thick: 0.003 })); });
  });
  dummyHead(s, { sack, rope, iron, rust, straw });
  // Übungsschild links, Kettenrest rechts
  s.at([0.6, 1.3, 0.075], [0, 0.25, 0.1], 1, () => { s.plate((u, v) => { const a = u * 2 * PI, r = 0.17 * v + 0.004; return [Math.sin(a) * r, Math.cos(a) * r, 0.03 * (1 - v * v)]; }, wood, { skin: 'chest', trimPaint: rust, nu: 12, nv: 2, trim: 0.14, closedU: true, side: -1, thick: 0.014, hatch: 0 }); s.ball([0, 0, 0.045], [0.045, 0.045, 0.03], iron, { skin: 'chest', seg: 8, rows: 4 }); });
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
  const h = s.rig.at('head'), P = (x: number, y: number, z: number): V3 => [x, h[1] + y, h[2] + z], sk = 'head', ink: Paint = { c: '#2a2420', noise: 0 };
  s.loft([{ p: P(0, -0.08, 0), r: [0.05, 0.05] }, { p: P(0, -0.02, 0), r: [0.075, 0.08] }, { p: P(0, 0.06, 0.01), r: [0.108, 0.118] }, { p: P(0, 0.15, 0.0), r: [0.115, 0.125] }, { p: P(0, 0.23, 0), r: [0.09, 0.1] }, { p: P(0, 0.26, 0), r: [0.03, 0.03] }], m.sack, { skin: ['head', 'neck'], seg: 12, flat: true, caps: true, crease: 60, shade: (a, v) => 0.9 + 0.16 * Math.sin(a * 5 + v * 7) });
  s.loft([{ p: P(0, -0.04, 0), r: 0.066 }, { p: P(0, -0.025, 0), r: 0.086 }, { p: P(0, -0.01, 0), r: 0.068 }], m.rope, { skin: sk, seg: 9, flat: true, hatch: 1 });
  s.both(() => { for (const f of [1, -1]) s.tube([P(0.03, 0.105 + f * 0.022, 0.128), P(0.052, 0.105, 0.128), P(0.076, 0.105 - f * 0.022, 0.115)], 0.006, ink, { skin: sk, seg: 4, steps: 2, noOcc: true }); });
  s.tube([P(-0.05, 0.045, 0.115), P(0, 0.032, 0.13), P(0.055, 0.05, 0.113)], 0.005, ink, { skin: sk, seg: 4, steps: 5, noOcc: true }); for (let i = 0; i < 4; i++) { const x = -0.036 + i * 0.025; s.tube([P(x, 0.052, 0.126), P(x, 0.022, 0.126)], 0.004, ink, { skin: sk, seg: 4, steps: 1, noOcc: true }); }
  // Verbeulter Kesselhut, schief aufgesetzt
  s.at(P(0.01, 0.165, 0), [-0.08, 0.1, -0.16], 1, () => {
    const dome = (u: number, v: number): V3 => { const a = u * 2 * PI, e = lerp(0.02, 1.5, v), k = 1 - 0.12 * bump(a, 1.2, 0.5) * bump(v, 0.45, 0.3); return [Math.sin(a) * Math.cos(e) * 0.135 * k, Math.sin(e) * 0.135, Math.cos(a) * Math.cos(e) * 0.148 * k]; };
    s.plate(dome, m.iron, { skin: sk, trimPaint: m.rust, nu: 12, nv: 3, trim: 0.1, closedU: true, from: [0, 0, 0], thick: 0.008 });
    s.plate((u, v) => { const a = u * 2 * PI, r = lerp(0.13, 0.225, v); return [Math.sin(a) * r, 0.012 - 0.055 * v * v - 0.012 * Math.sin(a * 2) * v, Math.cos(a) * r * 1.06]; }, m.iron, { skin: sk, trimPaint: m.rust, nu: 14, nv: 1, trim: 0.16, closedU: true, side: -1, thick: 0.008, inner: true });
    s.plate((u, v) => { const e = lerp(-0.05, PI + 0.05, u), r = 0.14; return [(v - 0.5) * 0.035, Math.sin(e) * r * 0.99, Math.cos(e) * r * 1.09]; }, m.rust, { skin: sk, nu: 7, nv: 1, trim: 0.25, from: [0, 0, 0], thick: 0.012 });
  });
}

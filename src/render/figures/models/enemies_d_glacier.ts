/** Eisriese: Gletscher, der sich aufgerichtet hat. Ein Grat aus Eisplatten bricht aus dem Rücken, auf der linken Schulter wächst eine verschneite Tanne, der rechte Arm ist eine Eiszunge mit eingefrorenem Fels, fast so groß wie der Leib. */
import * as THREE from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, mix3, noise3, type Paint, type Skin } from '../core/sculpt';
import type { ClipSet } from '../anim/clips';
import type { Pose } from '../anim/pose';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { armFrame, foreFrame, glow, handFrame, stone } from '../parts/body';
import { PI, VOID, block, boulder, clamp01, lerp, limb, profile, rift, surface, type Surf } from './enemies_a_util';

// ---------------------------------------------------------------- gemeinsames Werkzeug der Figuren aus Eis
/** Eiszapfen von a (dick) nach b (spitz), kantig */
export function icicle(s: Sculpt, a: V3, b: V3, r: number, p: Paint, skin: Skin, taper = 1.15) { s.horn([a, [lerp(a[0], b[0], 0.5), lerp(a[1], b[1], 0.5), lerp(a[2], b[2], 0.5)], b], r, p, { skin, seg: 4, steps: 2, taper, crease: 20, hatch: 0, noOcc: true }); }
const UP = new THREE.Vector3(0, 1, 0), nv3 = new THREE.Vector3();
/** Eisplatte oder Eispfeiler: ungleich kantiges Prisma ab p in Richtung d, oben schräg abgebrochen */
export function shard(s: Sculpt, p: V3, d: V3, len: number, r: [number, number], paint: Paint, skin: Skin, o: { seed?: number; sides?: number; roll?: number; tip?: number } = {}) {
  const sd = o.seed ?? 1, n = o.sides ?? 6, tip = o.tip ?? 0.3, q = new THREE.Quaternion().setFromUnitVectors(UP, nv3.set(...d).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(UP, o.roll ?? sd));
  const at = (i: number, j: number): V3 => {
    i = i % n; const a = ((i + 0.55 * (noise3(i * 1.9, sd, 1) - 0.5)) / n) * 2 * PI, k = 0.8 + 0.45 * noise3(i * 2.3, sd * 1.7, 4), w = [0.86, 1.04, 0.8, 0][j]! * k, off = j === 3 ? 0.3 : 0, y = [0, len * 0.34, len * (1 - tip * (0.5 + 0.5 * Math.cos(a - sd * 2))), len * (1 - tip * 0.45)][j]!;
    return [r[0] * (Math.cos(a) * w + Math.cos(sd * 2) * off), y, r[1] * (Math.sin(a) * w + Math.sin(sd * 2) * off)];
  };
  s.at(p, q, 1, () => surface(s, (u, v) => { const x = clamp01(u) * n, y = clamp01(v) * 3, i = Math.min(n - 1, Math.floor(x + 1e-6)), j = Math.min(2, Math.floor(y + 1e-6)); return mix3(mix3(at(i, j), at(i + 1, j), x - i), mix3(at(i, j + 1), at(i + 1, j + 1), x - i), y - j);
  }, paint, { skin, nu: n / Math.min(1, s.detail), nv: 3 / Math.min(1, s.detail), from: [0, len * 0.4, 0], crease: 8, hatch: 0.12, shade: (_u, v) => 0.86 + 0.42 * v }));
}
/** Schneepolster auf einer nach oben zeigenden Fläche: dick, mit hängendem Rand */
export function snowPad(s: Sculpt, p: V3, r: [number, number], rot: V3, skin: Skin, paint: Paint, o: { seed?: number; h?: number; nu?: number } = {}) {
  const sd = o.seed ?? 1, h = o.h ?? 0.07; s.at(p, rot, 1, () => surface(s, (u, v) => { const a = u * 2 * PI, q = v * (0.8 + 0.4 * noise3(Math.cos(a) * 1.6 + sd, Math.sin(a) * 1.6, sd)); return [Math.cos(a) * r[0] * q, h * (1 - v ** 3) * (0.8 + 0.4 * noise3(a, v * 2, sd)) - h * 1.6 * clamp01(v - 0.72), Math.sin(a) * r[1] * q]; }, paint, { skin, nu: o.nu ?? 11, nv: 4 / Math.min(1, s.detail), from: [0, -0.4, 0], crease: 60, hatch: 0.6, noOcc: true, shade: (_u, v) => 1.12 - 0.2 * v ** 3 }));
}
/** Schneeweiß mit blauem Schatten, nie reines Weiß */
export const SNOW: Paint = stone('#e2eaf0', '#c4d3e0', { raw: true, noise: 0.08 });
/** Träges Mitschwingen starrer Anbauten: Federn folgen der Drehung des Rumpfs und liefern den Rückstand (nicken, gieren, rollen) */
export function sway(k = 60, d = 5, cap = 0.2) {
  const all = new WeakMap<object, { x: number[]; v: number[]; out: THREE.Vector3; at: number }>();
  return (c: ExtraCtx): THREE.Vector3 => {
    let m = all.get(c.S); const P: Pose = c.P, w = [0, 1, 2].map((i) => P[C.hipR + i]! + P[C.spine + i]! + P[C.chest + i]!); if (!m) all.set(c.S, (m = { x: [...w], v: [0, 0, 0], out: new THREE.Vector3(), at: c.t }));
    const dt = Math.min(0.034, c.dt); for (let i = 0; i < 3; i++) { m.v[i] = (m.v[i]! + (w[i]! - m.x[i]!) * k * dt) * Math.exp(-d * dt); m.x[i] = m.x[i]! + m.v[i]! * dt; }
    const l = (i: number) => cap * Math.tanh((m!.x[i]! - w[i]!) / cap); return m.out.set(l(0), l(1), l(2));
  };
}

// ---------------------------------------------------------------- Bewegung
const G = { fullBody: true, blend: 0.2 } as const;
/** Nachbeben der Masse nach dem Aufprall */
const quake = (amp: number) => (p: Pose, _t: number, u: number) => { if (u < 1.05 || u > 2.2) return; const k = amp * Math.exp(-(u - 1.05) * 3.6); p[C.chest]! += Math.sin(u * 54) * k; p[C.hip + 1]! += Math.sin(u * 63) * k * 0.3; p[C.head]! += Math.sin(u * 58 + 1) * k; };
/** Jede Bewegung beginnt in den Beinen; der große Arm kommt immer zuletzt und zieht den Leib mit. */
const CLIPS: ClipSet = {
  slam: { o: { ...G, add: quake(0.07) }, k: [
    { u: 0.35, hip: [-0.06, -0.24, -0.06], hipR: [0.16, -0.3, -0.05], spine: [0.16, -0.16, 0], chest: [0.12, -0.2, -0.08], head: [-0.1, 0.4, 0], R: [-0.5, -0.8, -0.1], dR: [0, -0.6, -0.4], L: [0.3, -0.7, 0.4], fR: [-0.1, 0, -0.14], fL: [0.1, 0, 0.16] },
    { u: 0.7, hip: [0, 0.0, -0.12], hipR: [-0.12, -0.2, 0], spine: [-0.14, -0.1, 0], chest: [-0.2, -0.14, 0], head: [0.2, 0.3, 0], R: [-0.3, 0.76, 0.05], dR: [0, 1, 0], L: [0.62, 0.0, 0.36], fR: [-0.1, 0, -0.2, 0.3], fL: [0.1, 0.06, 0.14, -0.2] },
    { u: 0.92, hip: [0, 0.03, -0.14], hipR: [-0.16, -0.2, 0], spine: [-0.18, -0.1, 0], chest: [-0.28, -0.14, 0], head: [0.24, 0.3, 0], R: [-0.24, 0.86, -0.12], dR: [0, 1, -0.3], L: [0.66, 0.08, 0.3], fR: [-0.1, 0, -0.2, 0.4], fL: [0.1, 0.1, 0.2, -0.3] },
    { u: 1.06, hip: [0, -0.34, 0.12], hipR: [0.36, 0.05, 0], spine: [0.34, 0, 0], chest: [0.26, 0, 0], head: [-0.5, 0, 0], R: [-0.12, 0.08, 0.98], dR: [0, 0, 1], L: [0.34, -0.1, 0.86], fR: [-0.16, 0, -0.3, 0.55], fL: [0.16, 0, 0.34] },
    { u: 1.4, hip: [0, -0.42, 0.12], hipR: [0.4, 0.06, 0], spine: [0.38, 0, 0], chest: [0.3, 0, 0], head: [-0.6, 0, 0], R: [-0.12, 0.1, 0.98], dR: [0, 0, 1], L: [0.36, -0.14, 0.86], fR: [-0.16, 0, -0.3, 0.65], fL: [0.16, 0, 0.34] },
    { u: 2.2, hip: [0, -0.36, 0.06], hipR: [0.32, 0.04, 0], spine: [0.3, 0, 0], chest: [0.22, 0, 0], head: [-0.45, 0, 0], R: [-0.14, -0.1, 0.96], dR: [0, -0.2, 1], L: [0.34, -0.4, 0.76], fR: [-0.14, 0, -0.26, 0.4], fL: [0.14, 0, 0.3] } ] },
  // Der Arm schleift durch den Schnee von rechts hinten nach links vorn und wickelt den Rumpf auf
  sweep: { o: G, k: [
    { u: 0.55, hip: [-0.08, -0.2, -0.04], hipR: [0.08, -0.6, 0.05], spine: [0.06, -0.36, 0], chest: [0.02, -0.46, 0.08], head: [0, 1.1, 0], R: [-0.7, -0.5, -0.4], dR: [-0.4, -0.5, -0.6], L: [0.3, -0.5, 0.6], fR: [-0.12, 0, -0.24, 0, -0.4], fL: [0.12, 0, 0.2] },
    { u: 0.92, hip: [-0.1, -0.24, -0.06], hipR: [0.08, -0.68, 0.06], spine: [0.06, -0.42, 0], chest: [0, -0.56, 0.1], head: [0, 1.25, 0], R: [-0.72, -0.44, -0.5], dR: [-0.4, -0.4, -0.7], L: [0.3, -0.46, 0.64], fR: [-0.12, 0, -0.24, 0, -0.4], fL: [0.12, 0, 0.2] },
    { u: 1.06, hip: [0.02, -0.28, 0.08], hipR: [0.14, 0.12, 0], spine: [0.14, 0.02, 0], chest: [0.12, -0.1, 0], head: [-0.25, -0.05, 0], R: [-0.5, -0.42, 0.76], dR: [-0.3, -0.4, 0.9], L: [0.6, -0.4, 0], fR: [-0.12, 0, -0.2, 0.3, -0.2], fL: [0.14, 0, 0.26] },
    { u: 1.45, hip: [0.1, -0.3, 0.1], hipR: [0.16, 0.34, -0.05], spine: [0.16, 0.2, 0], chest: [0.12, 0.26, -0.1], head: [-0.25, -0.6, 0], R: [0.3, -0.34, 0.82], dR: [0.6, -0.3, 0.6], L: [0.8, -0.4, -0.3], fR: [-0.1, 0, -0.1, 0.5, 0.1], fL: [0.16, 0, 0.24, 0, 0.2] },
    { u: 2.1, hip: [0.08, -0.26, 0.08], hipR: [0.14, 0.32, -0.05], spine: [0.14, 0.2, 0], chest: [0.1, 0.26, -0.08], head: [-0.2, -0.55, 0], R: [0.26, -0.5, 0.74], dR: [0.6, -0.4, 0.6], L: [0.74, -0.5, -0.25], fR: [-0.1, 0, -0.1, 0.35, 0.1], fL: [0.16, 0, 0.24, 0, 0.2] } ] },
  // Schneekugel: greift tief in den Schnee, ballt ihn und schiebt ihn mit beiden Armen von sich
  throw: { o: G, k: [
    { u: 0.4, hip: [0, -0.44, 0.02], hipR: [0.42, -0.2, 0], spine: [0.4, -0.1, 0], chest: [0.3, -0.12, 0], head: [-0.4, 0.2, 0], R: [-0.3, -0.72, 0.6], dR: [0, -0.8, 0.5], L: [0.3, -0.76, 0.56], fR: [-0.16, 0, -0.2, 0.4], fL: [0.16, 0, 0.2] },
    { u: 0.9, hip: [-0.06, -0.2, -0.14], hipR: [0.02, -0.5, 0], spine: [-0.02, -0.3, 0.05], chest: [-0.08, -0.4, 0.08], head: [0, 0.95, 0], R: [-0.62, -0.3, -0.2], dR: [-0.3, 0.2, -0.6], L: [-0.1, -0.3, 0.6], fR: [-0.12, 0, -0.26], fL: [0.12, 0.05, 0.12, -0.2] },
    { u: 1.06, hip: [0.02, -0.26, 0.12], hipR: [0.2, 0.2, 0], spine: [0.22, 0.12, 0], chest: [0.18, 0.12, 0], head: [-0.4, -0.2, 0], R: [-0.1, -0.36, 0.94], dR: [0, 0, 1], L: [0.34, -0.3, 0.7], fR: [-0.12, 0, -0.32, 0.6], fL: [0.14, 0, 0.36] },
    { u: 1.5, hip: [0.04, -0.28, 0.16], hipR: [0.22, 0.34, 0], spine: [0.24, 0.22, 0], chest: [0.2, 0.26, 0], head: [-0.42, -0.5, 0], R: [0.06, -0.1, 0.98], dR: [0, 0.2, 1], L: [0.6, -0.4, 0.3], fR: [-0.12, 0, -0.32, 0.7], fL: [0.14, 0, 0.36] },
    { u: 2.1, hip: [0.02, -0.22, 0.1], hipR: [0.16, 0.24, 0], spine: [0.18, 0.16, 0], chest: [0.14, 0.18, 0], head: [-0.3, -0.35, 0], R: [-0.1, -0.5, 0.8], dR: [0, -0.3, 1], L: [0.5, -0.6, 0.3], fR: [-0.12, 0, -0.3, 0.5], fL: [0.14, 0, 0.32] } ] },
  // Kalben: Er richtet sich auf, das Eis knackt, beide Arme öffnen sich
  roar: { o: { ...G, add: (p, t, u) => { if (u > 0.9 && u < 2.2) { p[C.chest]! += Math.sin(t * 41) * 0.022; p[C.chest + 2]! += Math.sin(t * 33) * 0.016; } } }, k: [
    { u: 0.6, hip: [0, -0.3, 0], hipR: [0.3, 0, 0], spine: [0.34, 0, 0], chest: [0.28, 0, 0], head: [0.2, 0, 0], R: [-0.3, -0.8, 0.4], dR: [0, -0.8, 0.4], L: [0.26, -0.76, 0.46], fR: [-0.12, 0, -0.1], fL: [0.12, 0, 0.12] },
    { u: 1.06, hip: [0, 0.02, 0], hipR: [-0.08, 0, 0], spine: [-0.18, 0, 0], chest: [-0.3, 0, 0], head: [-0.4, 0, 0], R: [-0.8, -0.3, 0.2], dR: [-0.6, -0.4, 0.4], L: [0.86, -0.1, 0.15], dL: [0.6, 0.2, 0.4], fR: [-0.16, 0, -0.1], fL: [0.16, 0, 0.12] },
    { u: 2.05, hip: [0, 0, 0], hipR: [-0.08, 0, 0], spine: [-0.16, 0, 0], chest: [-0.28, 0, 0], head: [-0.36, 0, 0], R: [-0.82, -0.26, 0.16], dR: [-0.6, -0.4, 0.4], L: [0.88, -0.04, 0.1], dL: [0.6, 0.2, 0.4], fR: [-0.16, 0, -0.1], fL: [0.16, 0, 0.12] } ] },
};
CLIPS.attack1 = CLIPS.sweep!; CLIPS.heavy = CLIPS.slam!;

export function glacier(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.33, legL: 0.3, ankle: 0.13, foot: 0.18, hipW: 0.23, spine: 0.2, chest: 0.27, shW: 0.48, shH: 0.27, neckH: 0.16, neck: 0.05, armU: 0.42, armL: 0.42, head: 0.24 })), H = rig.body.hipH, sh = rig.at('armL')[1];
  rig.pos[3 * 3 + 2] = 0.16; rig.pos[4 * 3 + 2] = 0.24; const hd = rig.at('head'), T0: V3 = [0.34, sh + 0.22, -0.08], tree = rig.bone('x_tanne', 'chest', T0);
  const s = new Sculpt(rig, detail), raw = { raw: true, noise: 0.22 };
  const rock = stone('#525b6b', '#3d4555', { ...raw, noise: 0.4 }), rockL = stone('#77808d', '#5a6373', { ...raw, noise: 0.35 }), edge = stone('#a9b4c0', '#8f9ba9', raw);
  const ice: Paint = { c: '#94b9d2', c2: '#d3e6ef', ...raw }, iceM: Paint = { c: '#759fbe', c2: '#a9cbdf', ...raw }, iceD: Paint = { c: '#587f9f', c2: '#86aecb', ...raw }, cold = glow('#8fdcff', 0.85), mask = stone('#ece6d4', '#cfcfca', { raw: true, noise: 0.12, glow: 0.22 });
  const bark: Paint = { c: '#54483f', c2: '#6b5b4c', raw: true, noise: 0.3 }, fir: Paint = { c: '#35544c', c2: '#4b6c5c', raw: true, noise: 0.3, stipple: true };
  const rocks = (l: [V3, V3, V3, Paint, Skin, number][]) => { for (const [p, z, r, c, k, sd] of l) s.at(p, r, 1, () => boulder(s, z, c, { skin: k, seed: sd, rough: 0.4, nu: 8, nv: 5, hatch: 0.5 + (sd % 3) * 0.4 })); };

  // Rumpf: Felskern, nach oben breit, darum Eis in großen Bruchflächen
  const tr: Skin = ['hips', 'spine', 'chest'], P = profile([[H - 0.2, 0.17, 0.15, 0.16, 0], [H - 0.02, 0.29, 0.22, 0.22, 0], [H + 0.2, 0.31, 0.27, 0.25, 0.01], [H + 0.42, 0.44, 0.31, 0.36, 0], [sh, 0.5, 0.26, 0.4, -0.03], [sh + 0.15, 0.36, 0.17, 0.33, -0.06], [sh + 0.24, 0.13, 0.07, 0.15, -0.08]], 2.5);
  surface(s, (u, v) => { const a = u * 2 * PI + PI, y = lerp(H - 0.2, sh + 0.24, v); return P(a, y, 0.1 * (noise3(Math.sin(a) * 2.4 + 4, y * 5, Math.cos(a) * 2.4 + 4) - 0.5)); }, rock, { skin: tr, nu: 16, nv: 9, from: [0, H + 0.3, 0], crease: 20, hatch: 0.9 });
  const plate = (a: number, y: number, len: number, r: [number, number], c: Paint, k: Skin, sd: number, up = 0.9, g = -0.04) => { const q = P(a, y, g); shard(s, q, [Math.sin(a) * 0.45, up, Math.cos(a) * 0.45], len, r, c, k, { seed: sd, roll: a + 1.57, sides: 6 }); };
  // Bauch und Flanken: Schollen, die wie Schürzen übereinander sitzen
  plate(-0.5, H - 0.12, 0.42, [0.19, 0.1], iceM, ['hips', 'spine'], 1); plate(0.55, H - 0.16, 0.34, [0.15, 0.09], iceD, ['hips', 'spine'], 2); plate(1.6, H - 0.06, 0.46, [0.17, 0.1], iceM, 'spine', 3); plate(-1.7, H - 0.1, 0.4, [0.18, 0.11], iceD, 'spine', 4); plate(3.0, H - 0.14, 0.44, [0.24, 0.12], iceD, ['hips', 'spine'], 5);
  plate(0.42, H + 0.24, 0.36, [0.17, 0.1], ice, 'chest', 6, 0.9, -0.03); plate(-0.66, H + 0.3, 0.38, [0.21, 0.11], ice, 'chest', 7, 0.9, -0.03);
  // Herzspalte: blaues Licht tief zwischen Brustscholle und Fels
  rift(s, (u, v) => P(lerp(-0.7, 0.9, u), lerp(H + 0.02, sh + 0.06, v), 0.075), [[0.56, 0.98], [0.44, 0.8], [0.52, 0.62], [0.42, 0.42], [0.5, 0.22], [0.46, 0.05]], 0.085, cold, { skin: ['spine', 'chest'], from: [0, H + 0.3, 0] });
  // Rückengrat: fünf Eisplatten, der höchste rechts der Mitte, wie ein kalbender Gletscherrand
  for (const [x, y, z, d, l, r, c, sd] of [[-0.12, sh - 0.12, -0.26, [-0.12, 1, -0.45], 0.86, [0.2, 0.11], ice, 11], [-0.36, sh - 0.14, -0.2, [-0.4, 1, -0.4], 0.64, [0.17, 0.1], iceM, 12], [0.13, sh - 0.16, -0.32, [0.12, 0.9, -0.6], 0.6, [0.17, 0.1], iceM, 13], [-0.22, sh - 0.3, -0.34, [-0.2, 0.7, -0.85], 0.5, [0.16, 0.09], iceD, 14], [0.05, sh - 0.42, -0.34, [0.05, 0.6, -0.9], 0.38, [0.15, 0.09], ice, 15]] as const) shard(s, [x, y, z], [...d], l, [...r], c, 'chest', { seed: sd, roll: 0.3 * (sd % 3) - 0.3, tip: 0.36 });
  snowPad(s, [-0.1, sh + 0.2, -0.05], [0.3, 0.2], [0.2, 0, 0.12], 'chest', SNOW, { seed: 2, h: 0.09 });

  // Haupt: tief zwischen den Schultern, helle Maske unter einer Schneewechte, Eisbart
  s.at([-0.01, hd[1] + 0.12, hd[2] + 0.02], [-0.16, 0.04, -0.05], 1.22, () => {
    block(s, [0.115, 0.12, 0.1], mask, { skin: 'head', bevel: 0.42, seed: 31, jitter: 0.1, edge: mask, chip: 0.2 }); s.at([0, 0.05, 0.06], [0.3, 0, -0.06], 1, () => block(s, [0.13, 0.034, 0.075], mask, { skin: 'head', bevel: 0.35, seed: 32, edge: mask, chip: 0.2 })); s.at([0.005, -0.025, 0.1], [-0.2, 0, 0], 1, () => block(s, [0.026, 0.06, 0.03], mask, { skin: 'head', bevel: 0.4, seed: 36, edge: mask, chip: 0 }));
    for (const x of [0.055, -0.055]) { s.ball([x, 0.004, 0.092], [0.04, 0.024, 0.024], VOID, { skin: 'head', seg: 7, rows: 3, noOcc: true, line: false }); s.ball([x, 0.002, 0.112], [0.02, 0.011, 0.01], cold, { skin: 'head', seg: 6, rows: 3, noOcc: true, line: false }); }
    for (const [x, l, r] of [[-0.085, 0.17, 0.034], [-0.035, 0.27, 0.042], [0.02, 0.2, 0.036], [0.065, 0.31, 0.04], [0.1, 0.14, 0.03]] as const) icicle(s, [x, -0.075, 0.07], [x * 1.1, -0.08 - l, 0.1], r, x > 0.05 ? iceM : ice, 'head');
    snowPad(s, [0, 0.085, 0.0], [0.16, 0.15], [0.12, 0, 0.05], 'head', SNOW, { seed: 7, h: 0.08, nu: 9 });
  });

  // linke Schulter: Felskuppe mit Schnee, darauf die Tanne, die Wurzeln greifen über den Stein
  rocks([[[0.42, sh + 0.06, -0.04], [0.26, 0.2, 0.26], [0, 0.3, -0.1], rockL, ['chest', 'shL'], 41]]);
  snowPad(s, [0.38, sh + 0.2, -0.05], [0.24, 0.24], [0, 0.4, -0.12], ['chest', 'shL'], SNOW, { seed: 5, h: 0.07 });
  s.keep(() => {
    for (const [x, z, l] of [[0.16, 0.14, 0.14], [-0.14, 0.1, 0.1], [0.1, -0.2, 0.12]] as const) s.horn([[T0[0], T0[1] + 0.12, T0[2]], [T0[0] + x * 0.6, T0[1] + 0.07, T0[2] + z * 0.7], [T0[0] + x, T0[1] - 0.02, T0[2] + z], [T0[0] + x * 1.25, T0[1] - l, T0[2] + z * 1.2]], 0.034, bark, { skin: 'chest', seg: 5, steps: 4, hatch: 0, noOcc: true });
    s.at(T0, [-0.1, 0, -0.14], 1, () => {
      s.horn([[0, 0, 0], [0.012, 0.4, 0], [0, 1.0, 0.01]], 0.045, bark, { skin: 'x_tanne', seg: 6, steps: 3, hatch: 0 });
      // vier Astkränze, jeder ein gezackter Kegel, darauf Schnee; die Windseite ist kürzer
      for (const [i, y, r, h] of [[0, 0.2, 0.33, 0.27], [1, 0.42, 0.27, 0.25], [2, 0.63, 0.2, 0.23], [3, 0.82, 0.125, 0.24]] as const) {
        const cone = (k: number, dy: number): Surf => (u, v) => { const n = 9, a = u * 2 * PI + i * 0.5, z = 1 - Math.abs(((u * n + 9) % 1) * 2 - 1), q = r * k * v * (0.66 + 0.34 * z) * (1 - 0.2 * Math.cos(a - 2.4)); return [Math.sin(a) * q, y + h * (1 - v) - 0.11 * v * v * (0.5 + 0.5 * z) + dy, Math.cos(a) * q]; };
        surface(s, cone(1, 0), fir, { skin: 'x_tanne', nu: 18, nv: 2, min: 18, from: [0, y + 0.1, 0], crease: 30, hatch: 0, shade: (u, v) => (Math.round(u * 18) % 2 ? 1.15 : 0.7) * (0.9 + 0.2 * v) }); surface(s, (u, v) => { const q = cone(1, 0)(u, 1 - v * 0.9); return [q[0], q[1] - 0.02, q[2]]; }, VOID, { skin: 'x_tanne', nu: 18, nv: 1, min: 18, from: [0, y + 0.1, 0], flip: true, noOcc: true, line: false });
        surface(s, (u, v) => { const z = 1 - Math.abs(((u * 9 + 9) % 1) * 2 - 1), q = cone(1.07, 0.035)(u, v * (0.86 - 0.2 * z)), l = Math.max(0, v - 0.8) * 0.2; return [q[0] * (1 - l), q[1] - l, q[2] * (1 - l)]; }, SNOW, { skin: 'x_tanne', nu: 18, nv: 4 / Math.min(1, s.detail), min: 18, from: [0, y + 0.1, 0], crease: 40, noOcc: true, hatch: 0.5 });
      }
    });
  });

  // linker Arm: Felsblöcke, mit Eis verkittet, normale Größe
  const U = rig.body.armU, F = rig.body.armL, core = (r0: number, r1: number, c: Paint) => armFrame(s, () => limb(s, [[0.05, r0, -0.08], [-U * 0.5, r0 * 0.92], [-U, r1], [-U - F * 0.5, r1], [-U - F, r1 * 0.9]], c, { skin: ['shL', 'armL', 'foreL'], seg: 6, caps: true, cord: 0 }));
  core(0.13, 0.1, rock); s.right(() => core(0.19, 0.17, iceD));
  armFrame(s, () => { rocks([[[0.03, -0.17, 0], [0.15, 0.17, 0.16], [0, 0.4, 0.1], rock, 'armL', 42]]); shard(s, [0.06, -0.36, 0.02], [0.3, 1, 0.1], 0.3, [0.1, 0.07], iceM, 'armL', { seed: 43 }); });
  foreFrame(s, () => { rocks([[[0.02, -0.16, 0], [0.16, 0.2, 0.17], [0, 0.2, 0.1], rockL, 'foreL', 44]]); shard(s, [0.09, -0.34, 0], [0.35, 1, 0], 0.42, [0.09, 0.07], ice, 'foreL', { seed: 45 }); });
  handFrame(s, () => rocks([[[0, -0.09, 0], [0.16, 0.15, 0.19], [0.2, 0.1, 0.1], rock, 'handL', 46], [[-0.02, -0.21, 0.1], [0.09, 0.1, 0.075], [0.3, 0.3, -0.25], rockL, 'handL', 47], [[-0.03, -0.22, -0.05], [0.09, 0.085, 0.07], [0, -0.2, -0.1], rock, 'handL', 48], [[-0.11, -0.12, 0.16], [0.05, 0.09, 0.05], [0.6, 0, -0.5], rockL, 'handL', 49]]));
  // rechter Arm: Eiszunge. Schulterscholle, wuchtiger Unterarm aus stehenden Pfeilern, Faust mit eingefrorenem Fels
  s.right(() => {
    armFrame(s, () => { rocks([[[0.04, 0.02, 0], [0.27, 0.24, 0.29], [0, 0.2, 0.2], iceD, ['armL', 'shL'], 61]]); shard(s, [0.14, -0.04, 0.02], [0.75, 1, 0.1], 0.5, [0.17, 0.12], ice, ['armL', 'shL'], { seed: 62 }); shard(s, [0.08, -0.02, -0.16], [0.4, 1, -0.5], 0.4, [0.14, 0.1], iceM, ['armL', 'shL'], { seed: 63 }); snowPad(s, [0.05, 0.21, 0.08], [0.2, 0.18], [0.2, 0, -0.3], ['armL', 'shL'], SNOW, { seed: 9 }); });
    foreFrame(s, () => {
      s.loft([[0.1, 0.17], [-0.02, 0.24], [-0.2, 0.29], [-0.4, 0.31], [-0.52, 0.26]].map(([y, r], i) => ({ p: [0.03, y!, 0] as V3, r: [r!, r! * 1.12] as [number, number], f: (a: number) => 0.86 + 0.26 * noise3(Math.cos(a) * 2.2 + 3, i * 0.9, Math.sin(a) * 2.2) })), iceM, { skin: ['foreL', 'handL'], seg: 10, crease: 12, caps: true, hatch: 0.1, shade: (_a, v) => 0.85 + 0.3 * v });
      for (const [x, y, z, d, l, r, c, sd] of [[0.2, -0.36, 0.06, [0.5, 1, 0.1], 0.6, 0.12, ice, 64], [0.14, -0.4, -0.2, [0.4, 1, -0.5], 0.52, 0.11, iceM, 65], [0.1, -0.44, 0.22, [0.3, 1, 0.45], 0.42, 0.1, ice, 66]] as const) shard(s, [x, y, z], [...d], l, [r, r * 0.75], c, 'foreL', { seed: sd });
      rift(s, (u, v) => { const a = lerp(-0.9, 1.4, u); return [0.03 + Math.cos(a) * 0.318, lerp(0, -0.5, v), Math.sin(a) * 0.35]; }, [[0.5, 0.05], [0.4, 0.3], [0.52, 0.55], [0.42, 0.95]], 0.05, cold, { skin: 'foreL', from: [0, -0.2, 0], lift: 0.02 });
      for (const [a, l] of [[2.4, 0.2], [3.1, 0.3], [3.9, 0.22]] as const) icicle(s, [0.03 + Math.cos(a) * 0.17, -0.26, Math.sin(a) * 0.2], [0.03 + Math.cos(a) * 0.34, -0.3 - l * 0.4, Math.sin(a) * 0.4 - 0.02], 0.05, ice, 'foreL');
    });
    handFrame(s, () => { rocks([[[0.02, -0.19, 0.02], [0.33, 0.24, 0.34], [0.1, 0.3, 0.1], iceD, 'handL', 67], [[0.14, -0.24, 0.2], [0.17, 0.16, 0.16], [0.3, 0.2, 0.4], rock, 'handL', 68], [[-0.14, -0.3, 0.12], [0.13, 0.13, 0.12], [0.2, 0.6, 0], rockL, 'handL', 69]]); for (const [x, z, sd] of [[0.1, -0.02, 71], [-0.02, 0.18, 72], [-0.08, -0.16, 73]] as const) shard(s, [x, -0.22, z], [x * 1.6, -1, z * 1.6], 0.32, [0.11, 0.1], ice, 'handL', { seed: sd, tip: 0.5 }); });
  });

  // Beine: kurze Pfeiler, links Fels, rechts Eis, breite Sockel mit Schneerand
  s.both((sd) => {
    const l = rig.at('legL'), k = rig.at('shinL'), a = rig.at('footL'); limb(s, [[l[1] + 0.05, 0.17, l[0]], [k[1], 0.13, l[0]], [a[1] - 0.03, 0.13, l[0]]], rock, { skin: ['legL', 'shinL'], seg: 6, flat: true, cord: 0 });
    rocks([[[l[0] + 0.02, l[1] - 0.12, 0.02], [0.18, 0.17, 0.19], [0, 0.2, 0.05], sd > 0 ? rockL : iceD, 'legL', 80 + sd], [[l[0] + 0.02, k[1] - 0.16, 0], [0.18, 0.2, 0.18], [0, -0.35, 0.1], sd > 0 ? rock : iceM, 'shinL', 84 + sd]]);
    s.at([a[0] + 0.02, 0.085, 0.05], [0, 0.18, 0], 1, () => block(s, [0.2, 0.085, 0.25], sd > 0 ? rock : rockL, { skin: 'footL', seed: 88 + sd, bevel: 0.35, jitter: 0.2, chip: 0.5, keep: 0.65, edge }));
    shard(s, [l[0] + 0.09, k[1] - 0.24, 0.08], [0.35, 1, 0.3], sd > 0 ? 0.3 : 0.42, [0.1, 0.07], ice, 'shinL', { seed: 90 + sd });
  });

  const bend = sway(26, 3, 0.18), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  return {
    key: 'glacier', geometry: s.finish(), rig, style: 'claw', height: 2.3, clips: CLIPS, dissolve: '#a8e0ff', bound: 3.2, tip: [0, -0.1, 0.42],
    stance: { hip: [0, -0.06, -0.02], hipR: [0.02, 0.06, 0.03], spine: [0.06, 0.03, 0.03], chest: [0.06, 0, 0.05], head: [-0.06, 0.02, -0.06], R: [-0.4, -0.78, 0.26], dR: [0.05, -0.8, 0.5], L: [0.38, -0.82, 0.24], dL: [-0.1, -0.2, 1], fR: [-0.06, 0, -0.06], fL: [0.05, 0, 0.1] },
    gait: { swing: 0.45, swingR: 0.25, sway: 2, bob: 1.9, stride: 0.85, lift: 0.8, lean: 0.5 }, opts: { wide: 0.06, toeOut: 0.22 },
    // Die Tanne wippt nach jedem Tritt und Schlag nach
    extra: (c) => { const w = bend(c); q.setFromEuler(e.set(w.x * 1.2 + 0.02 * Math.sin(c.t * 1.3), w.y, w.z * 1.3 + 0.025 * Math.sin(c.t * 0.9 + 1))); c.S.q[tree]!.multiply(q); },
  };
}

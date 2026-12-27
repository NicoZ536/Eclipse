/** Schlittenhund: ausgehungerter Zughund unter vereister Zottel, Knochenmaske statt Schnauze, am Rücken das zerrissene Geschirr mit Schelle. Die Zugriemen schleifen nach, als zöge er den Schlitten noch. */
import * as THREE from 'three';
import { quadRig, type QuadSpec } from '../anim/quad';
import type { Key } from '../anim/pose';
import type { V3 } from '../core/rig';
import { Sculpt, curve, type Paint, type Ring, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import { leather, metal } from '../parts/body';
import { chainSkin } from '../parts/gear';
import { DARK, FROST, PI, bump, icicles, lerp, tuft } from './enemies_c_bits';

const Q: QuadSpec = {
  hipH: 0.76, shH: 0.84, len: 0.8, hipW: 0.13, shW: 0.15, front: [0.33, 0.31, 0.16], back: [0.31, 0.27, 0.14],
  neckAt: [0, 0.9, 0.38], neck: [0, 0.13, 0.22], headOff: [0, -0.03, 0.02],
  tail: [[0, 0.8, -0.42], [0.02, 0.9, -0.56], [0.05, 0.99, -0.68], [0.09, 0.98, -0.82]], tailOpt: { stiff: 0.24, gravity: 2 },
};
/** Rumpf: t, halbe Breite, Höhe über und unter der Achse. Tiefe Brust, eingefallener Bauch. */
const HULL: [number, number, number, number][] = [[-0.12, 0.05, 0.02, 0.05], [-0.03, 0.115, 0.07, 0.13], [0.15, 0.125, 0.08, 0.13], [0.42, 0.105, 0.08, 0.13], [0.66, 0.15, 0.1, 0.24], [0.88, 0.165, 0.12, 0.27], [1.04, 0.13, 0.1, 0.2], [1.12, 0.07, 0.05, 0.1]];
const TRUNK: Skin = ['hips', 'spine', 'chest'], RAW = { raw: true, noise: 0.35 };
const FUR = leather('#46526a', '#5c6b84', { ...RAW, stipple: true }), GREY = leather('#4d5a72', '#8296ab', RAW), PALE = leather('#8797aa', '#d3dee7', RAW), STRAP = leather('#7b5f3d', '#5c4730', RAW), WOOD = leather('#8a7253', '#6d5a43', RAW), BRASS = metal('#cba964', '#94783f', { raw: true, metal: 0.5 }), PAD = leather('#4a4d58', '#33363f', RAW);

/** Rumpfhaut: a = 0 oben, ±π/2 Flanke; t entlang der Achse */
function hide(a: number, t: number, k = 1): V3 {
  let i = 0; while (i < HULL.length - 2 && t > HULL[i + 1]![0]) i++;
  const p = HULL[i]!, q = HULL[i + 1]!, f = Math.min(1, Math.max(0, (t - p[0]) / (q[0] - p[0]))), w = lerp(p[1], q[1], f), up = lerp(p[2], q[2], f), dn = lerp(p[3], q[3], f);
  return [Math.sin(a) * w * k, Q.hipH + (Q.shH - Q.hipH) * t + (up - dn) * 0.5 + Math.cos(a) * ((up + dn) / 2) * k, Q.len * (t - 0.5)];
}
const TRACE_L: V3[] = [[0.16, 0.84, 0.0], [0.2, 0.74, -0.2], [0.23, 0.58, -0.4], [0.25, 0.4, -0.58], [0.26, 0.26, -0.76]], TRACE_R: V3[] = [[-0.16, 0.82, 0.02], [-0.21, 0.66, -0.14], [-0.24, 0.46, -0.28]];

export function iceHound(detail: number): FigureModel {
  const rig = quadRig(Q); rig.chain('traceL', 'chest', TRACE_L, { stiff: 0.02, gravity: 8, drag: 2.4, collide: false }); rig.chain('traceR', 'chest', TRACE_R, { stiff: 0.03, gravity: 8, drag: 2.2, collide: false });
  rig.bone('x_bell', 'chest', [0.02, 1.27, 0.16]);
  const s = new Sculpt(rig, detail);
  s.loft(HULL.map(([t, w, up, dn]): Ring => ({ p: [0, Q.hipH + (Q.shH - Q.hipH) * t + (up - dn) * 0.5, Q.len * (t - 0.5)], r: [w, (up + dn) / 2], v: t, n: 2.1 })), FUR, { skin: TRUNK, seg: 10, crease: 60, caps: true, hatch: 0.1, shade: (a, t) => 1 + 0.16 * Math.cos(t * 34) * Math.abs(Math.cos(a)) * bump(t, 0.6, 0.2) });
  s.loft([{ p: [0, 0.82, 0.26], r: [0.13, 0.16] }, { p: [0, 0.92, 0.38], r: [0.12, 0.14] }, { p: [0, 0.99, 0.5], r: [0.1, 0.11] }, { p: [0, 1.04, 0.6], r: [0.09, 0.09] }], FUR, { skin: ['chest', 'neck', 'neck2', 'head'], seg: 8, crease: 60, hatch: 0.1 });
  coat(s); legs(s); head(s); harness(s);
  // Rute: buschig über den Rücken getragen, Spitze verreift
  const tail = Q.tail!, tk: Skin = ['hips', 'tail0', 'tail1', 'tail2']; s.tube([[0, 0.76, -0.34], ...tail], (t) => 0.035 + 0.055 * Math.sin(Math.min(1, t * 1.05) * PI), FUR, { skin: tk, seg: 6, steps: 6, hatch: 0.1 });
  for (let i = 0; i < 8; i++) { const t = 0.42 + 0.56 * (i / 7), b = curve([[0, 0.76, -0.34], ...tail], t), a = i * 2.4, l = 0.2, dx = Math.sin(a) * 0.4, dy = Math.cos(a) * 0.34; tuft(s, i > 4 ? PALE : GREY, [b, [b[0] + dx * l, b[1] + dy * l + 0.02, b[2] - l * 0.55], [b[0] + dx * l * 0.7, b[1] + dy * l * 0.8 - 0.03, b[2] - l * 1.35]], 0.065, tk); }
  const xb = rig.id('x_bell'); let bell = 0, ring = 0;
  return {
    key: 'ice_hound', geometry: s.finish({ aoReach: 0.35 }), rig, style: 'claw', height: 1.15, bound: 1.5, size: 0.98, tip: [0, -0.03, 0.34], quad: { spec: Q, gallop: 1, heavy: 0.1, fold: 0.5 }, dissolve: '#a9d8f0', wind: 0.8,
    stance: { hip: [0, -0.09, 0], hipR: [0.05, 0, 0], chest: [0.26, 0, 0], head: [0.06, 0, 0], fR: [-0.02, 0, 0.09], fL: [0.02, 0, -0.05], dR: [-0.03, 0, -0.12], dL: [0.03, 0, 0.05] },
    clips: { attack1: { k: snap, o: { strike: true, heft: 0.4 } }, leap: { k: pounce, o: { fullBody: true } }, roar: { k: howl } },
    // Schelle pendelt gegen den Lauf
    extra: (c) => { const g = c.speed * 0.5 * Math.sin(c.t * 15) + 0.06 * Math.sin(c.t * 2.1); ring += (g - bell) * 90 * c.dt - ring * 5 * c.dt; bell += ring * c.dt; const q = c.S.q[xb]!, h = Math.max(-0.7, Math.min(0.7, bell)) * 0.5; swing.set(Math.sin(h), 0, 0, Math.cos(h)); q.multiply(swing); },
  };
}
const swing = new THREE.Quaternion();
/** Schnappen: duckt sich, stößt mit dem ganzen Leib vor, die Maske packt zu und reißt */
const snap: Key[] = [
  { u: 0.5, hip: [0, -0.2, -0.14], hipR: [-0.02, 0.05, 0], spine: [0.1, 0.06, 0], chest: [0.1, 0.16, 0], head: [0, 0.1, 0], jaw: 0.2, fR: [-0.03, 0, 0.12], fL: [0.03, 0, 0.02] },
  { u: 0.86, hip: [0, -0.3, -0.26], hipR: [-0.06, 0.08, 0], spine: [0.18, 0.08, 0], chest: [-0.1, 0.22, 0.1], head: [0.12, 0.16, 0], jaw: 1, fR: [-0.03, 0.06, 0.16], fL: [0.03, 0, 0.04] },
  { u: 0.98, hip: [0, -0.06, 0.1], hipR: [-0.08, 0, 0], spine: [-0.1, 0, 0], chest: [0.12, 0, 0], head: [-0.16, 0, 0], jaw: 1.2, fR: [-0.04, 0.24, 0.42], fL: [0.04, 0.12, 0.34], dR: [-0.03, 0, -0.36], dL: [0.03, 0, -0.26] },
  { u: 1.06, hip: [0, -0.08, 0.3], hipR: [0.02, -0.03, 0], spine: [-0.08, -0.04, 0], chest: [0.36, -0.06, 0], head: [-0.2, -0.05, 0], jaw: 0.15, fR: [-0.05, 0, 0.5], fL: [0.05, 0, 0.4], dR: [-0.03, 0, -0.38], dL: [0.03, 0, -0.26] },
  { u: 1.36, hip: [0.02, -0.16, 0.3], hipR: [0.07, -0.12, -0.05], spine: [0.02, -0.14, 0], chest: [0.42, -0.5, -0.26], head: [0.02, -0.36, -0.5], jaw: 0.04 },
  { u: 1.62, hip: [-0.02, -0.14, 0.24], hipR: [0.07, 0.06, 0.04], spine: [0.02, 0.08, 0], chest: [0.4, 0.34, 0.24], head: [0.04, 0.24, 0.42], jaw: 0.04 },
  { u: 1.95, hip: [0, -0.12, 0.14], chest: [0.3, -0.12, -0.05], head: [0.04, -0.06, -0.1], jaw: 0.3, fR: [-0.04, 0, 0.36], fL: [0.04, 0, 0.26], dR: [-0.03, 0, -0.26], dL: [0.03, 0, -0.1] },
];
/** Sprung: Hinterläufe wie Federn, gestreckter Flug mit offener Maske, Aufprall auf beiden Vorderpfoten */
const pounce: Key[] = [
  { u: 0.6, hip: [0, -0.3, -0.22], hipR: [-0.1, 0, 0], spine: [0.24, 0, 0], chest: [0.2, 0, 0], head: [-0.06, 0, 0], jaw: 0.2, fR: [0, 0, 0.1], fL: [0, 0, 0.04], dR: [-0.04, 0, 0.12], dL: [0.04, 0, 0.18] },
  { u: 0.92, hip: [0, -0.38, -0.3], hipR: [-0.16, 0, 0], spine: [0.3, 0, 0], chest: [0.16, 0, 0], head: [0, 0, 0], jaw: 0.5 },
  { u: 1.12, hip: [0, 0.1, 0.12], hipR: [-0.5, 0, 0], spine: [-0.1, 0, 0], chest: [0.3, 0, 0], head: [0.1, 0, 0], jaw: 0.9, fR: [0, 0.5, 0.34], fL: [0, 0.62, 0.24], dR: [-0.03, 0, -0.52], dL: [0.03, 0, -0.46] },
  { u: 1.36, hip: [0, 0.42, 0.24], hipR: [-0.12, 0, 0], spine: [-0.2, 0, 0], chest: [0.06, 0, 0], head: [-0.06, 0, 0], jaw: 1.2, fR: [-0.02, 0.8, 0.7], fL: [0.02, 0.86, 0.6], dR: [-0.02, 0.5, -0.66], dL: [0.02, 0.44, -0.7] },
  { u: 1.64, hip: [0, 0.12, 0.2], hipR: [0.36, 0, 0], spine: [0.0, 0, 0], chest: [0.2, 0, 0], head: [-0.24, 0, 0], jaw: 1.1, fR: [-0.03, 0.14, 0.5], fL: [0.03, 0.2, 0.44], dR: [-0.03, 0.6, -0.3], dL: [0.03, 0.54, -0.36] },
  { u: 1.79, hip: [0, -0.2, 0.18], hipR: [0.3, 0, 0], spine: [0.2, 0, 0], chest: [0.42, 0, 0], head: [-0.2, 0, 0], jaw: 0.1, fR: [-0.06, 0, 0.4], fL: [0.06, 0, 0.34], dR: [-0.03, 0.3, 0.1], dL: [0.03, 0.24, 0.04] },
  { u: 2.05, hip: [0, -0.32, 0.1], hipR: [0.14, 0, 0], spine: [0.24, 0, 0], chest: [0.42, 0.2, 0.12], head: [-0.06, 0.16, 0.24], jaw: 0.05, fR: [-0.06, 0, 0.36], fL: [0.06, 0, 0.3], dR: [-0.05, 0, 0.12], dL: [0.05, 0, 0.18] },
  { u: 2.4, hip: [0, -0.18, 0.04], chest: [0.3, -0.12, -0.08], head: [0, -0.1, -0.1], fR: [-0.04, 0, 0.24], fL: [0.04, 0, 0.16] },
];
/** Heulen: setzt sich auf die Hinterhand, der Hals steigt in einem Zug, die Maske steht senkrecht */
const howl: Key[] = [
  { u: 0.55, hip: [0, -0.2, -0.06], hipR: [0.04, 0, 0], chest: [0.42, 0.12, 0], head: [0.2, 0, 0], jaw: 0 },
  { u: 0.95, hip: [0, -0.16, -0.1], hipR: [-0.24, 0, 0], spine: [0.02, 0, 0], chest: [-0.3, 0, 0], head: [-0.2, 0, 0], jaw: 0.4, dR: [-0.04, 0, 0.16], dL: [0.04, 0, 0.24] },
  { u: 1.2, hip: [0, -0.16, -0.12], hipR: [-0.34, 0, 0], spine: [-0.04, 0, 0], chest: [-0.7, 0.05, 0], head: [-0.42, 0, 0], jaw: 1, fR: [-0.03, 0, 0.06], fL: [0.03, 0, 0.0], dR: [-0.05, 0, 0.18], dL: [0.05, 0, 0.26] },
  { u: 1.55, hip: [0, -0.15, -0.12], hipR: [-0.36, 0, 0], chest: [-0.74, -0.08, 0.04], head: [-0.46, 0, 0], jaw: 0.75 },
  { u: 1.95, hip: [0, -0.15, -0.12], hipR: [-0.35, 0, 0], spine: [-0.04, 0, 0], chest: [-0.72, 0.06, -0.03], head: [-0.44, 0, 0], jaw: 1, fR: [-0.03, 0, 0.06], fL: [0.03, 0, 0.0], dR: [-0.05, 0, 0.18], dL: [0.05, 0, 0.26] },
  { u: 2.4, hip: [0, -0.12, -0.05], hipR: [-0.1, 0, 0], chest: [0.1, 0.1, 0], head: [0, 0, 0], jaw: 0.2 },
];
/** Fell: Halskrause, Rückenkamm, Brustfransen, Flankenzotteln; am Bauch hängen Zapfen */
function coat(s: Sculpt) {
  const lay = (a: number, t: number, l: number, w: number, p: Paint, back = 0.8, out = 0.5) => { const b = hide(a, t, 0.96), n: V3 = [Math.sin(a), Math.cos(a), 0], drop = Math.max(0, Math.sin(Math.abs(a))) * 0.5; tuft(s, p, [b, [b[0] + n[0] * l * out, b[1] + n[1] * l * out - drop * l * 0.35, b[2] - back * l * 0.5], [b[0] + n[0] * l * out * 0.9, b[1] + n[1] * l * out * 0.8 - drop * l, b[2] - back * l]], w, TRUNK); };
  // Rückenkamm auf Nacken und Kruppe, dazwischen liegt das Geschirr frei
  for (const [t, l] of [[1.06, 0.3], [0.9, 0.26], [0.16, 0.24], [0.02, 0.27]] as const) for (const a of [-0.32, 0.3]) lay(a + t * 0.1, t, l, 0.075, t > 0.8 ? PALE : GREY, 1.05, 0.34);
  for (const sg of [1, -1]) {
    for (let i = 0; i < 4; i++) lay(sg * (1.15 + 0.1 * Math.sin(i * 3)), [1.0, 0.78, 0.46, 0.14][i]!, 0.3, 0.085, i % 2 ? FUR : GREY, 0.85, 0.2);
    for (let i = 0; i < 4; i++) lay(sg * (1.95 + 0.12 * Math.sin(i * 2.2)), [1.0, 0.8, 0.56, 0.24][i]!, i < 2 ? 0.27 : 0.2, 0.08, i % 2 ? GREY : FUR, 0.55, 0.16);
  }
  for (let i = 0; i < 4; i++) lay(PI + (i - 1.5) * 0.3, 1.0 - i * 0.05, 0.22, 0.06, PALE, 0.1, 1);
  icicles(s, FROST.ice, (t) => { const q = hide(PI + 0.7 * Math.sin(t * 25), lerp(0.94, 0.04, t), 1.03); return [q[0], q[1], q[2]]; }, 9, 0.21, 0.024, TRUNK, [0, -1, -0.12], 0.5);
  // Halskrause: zwei Kränze um den Hals, oben Raureif
  for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) { const a = ((i + r * 0.5) / 8) * 2 * PI, up = Math.cos(a), c: V3 = [0, r ? 0.9 : 0.97, r ? 0.36 : 0.47], q = r ? 0.13 : 0.11, l = 0.17 + 0.04 * Math.sin(i * 2.7 + r) + (up < -0.4 ? 0.06 : 0); tuft(s, up > 0.35 ? PALE : i % 2 ? GREY : FUR, [[c[0] + Math.sin(a) * q * 0.8, c[1] + up * q * 0.9, c[2]], [Math.sin(a) * (q + l * 0.36), c[1] + up * (q + l * 0.3), c[2] - l * 0.5], [Math.sin(a) * (q + l * 0.42), c[1] + up * (q + l * 0.2) - 0.05, c[2] - l * 1.35]], 0.078, ['chest', 'neck', 'neck2']); }
}
/** Sehnige Läufe mit breiten Schneepfoten, an den Gelenken Zotteln */
function legs(s: Sculpt) {
  s.both(() => { for (const [n, L, b] of [['frontL', Q.front, -1], ['backL', Q.back, 1]] as const) {
    const a = s.rig.at(n + 'U'), y = (d: number) => a[1] - d, U = L[0], M = U + L[1], F = M + L[2], sk: Skin = [n + 'U', n + 'M', n + 'F'];
    const st: [number, number, number][] = b < 0 ? [[-0.06, 0.07, 0], [U * 0.3, 0.08, 0], [U * 0.8, 0.055, 0.005], [U + 0.05, 0.047, 0], [M - 0.03, 0.036, 0], [M + 0.05, 0.036, 0], [F - 0.03, 0.042, 0]] : [[-0.05, 0.08, 0], [U * 0.3, 0.108, 0.01], [U * 0.75, 0.075, 0], [U + 0.06, 0.05, -0.015], [M - 0.02, 0.034, -0.015], [M + 0.04, 0.038, -0.005], [F - 0.03, 0.04, 0]];
    s.loft(st.map(([d, r, z]): Ring => ({ p: [a[0] * (d < 0 ? 0.8 : 1), y(d), a[2] + z], r: [r * 0.92, r * 1.25] })), FUR, { skin: sk, seg: 7, crease: 60, flat: true, caps: 'start', hatch: 0.1 });
    s.loft([{ p: [a[0], y(F) + 0.05, a[2] - 0.05], r: [0.036, 0.026] }, { p: [a[0], y(F) + 0.05, a[2]], r: [0.056, 0.048] }, { p: [a[0], y(F) + 0.036, a[2] + 0.075], r: [0.064, 0.036] }, { p: [a[0], y(F) + 0.02, a[2] + 0.12], r: [0.045, 0.02] }], PALE, { skin: n + 'F', seg: 7, caps: true, crease: 50 });
    for (let i = 0; i < 3; i++) { const x = a[0] + (i - 1) * 0.034; s.horn([[x, y(F) + 0.032, a[2] + 0.1], [x, y(F) + 0.032, a[2] + 0.15], [x, y(F) + 0.004, a[2] + 0.185]], 0.013, PAD, { skin: n + 'F', seg: 4, steps: 2 }); }
    const z = a[2]; tuft(s, GREY, [[a[0] + 0.03, y(U * 0.35), z + b * 0.03], [a[0] + 0.07, y(U * 0.65), z - 0.08], [a[0] + 0.05, y(U * 1.05), z - 0.16]], 0.07, n + 'U'); tuft(s, b < 0 ? FUR : GREY, [[a[0], y(U - 0.02), z - 0.03], [a[0], y(U + 0.06), z - 0.1], [a[0], y(U + 0.18), z - 0.12]], 0.045, n + 'M'); tuft(s, PALE, [[a[0], y(M - 0.02), z - 0.02], [a[0], y(M + 0.03), z - 0.07], [a[0], y(M + 0.1), z - 0.075]], 0.036, n + 'F');
  } });
}
/** Hundeschädel als Maske über dem Kopf: lange Schnauze, tiefe Höhlen, eine Kerbe quer über den Nasenrücken; darunter der echte Kiefer. Rechtes Ohr eingerissen. */
function head(s: Sculpt) {
  const h = s.rig.at('head'), j = s.rig.at('jaw'), P = (x: number, y: number, z: number): V3 => [x, h[1] + y, h[2] + z], J = (x: number, y: number, z: number): V3 => [x, j[1] + y, j[2] + z], sk = 'head';
  s.loft([{ p: P(0, 0.0, -0.12), r: [0.09, 0.09] }, { p: P(0, 0.02, -0.04), r: [0.125, 0.11] }, { p: P(0, 0.01, 0.06), r: [0.1, 0.085] }, { p: P(0, -0.01, 0.14), r: [0.05, 0.04] }], FUR, { skin: sk, seg: 8, caps: true, crease: 60 });
  // z, halbe Breite, oben, unten, Mittellinie
  const R = [[-0.045, 0.1, 0.075, 0.03, 0.055], [0.02, 0.13, 0.085, 0.05, 0.045], [0.075, 0.105, 0.085, 0.05, 0.035], [0.13, 0.066, 0.06, 0.045, 0.02], [0.22, 0.054, 0.05, 0.04, 0.005], [0.31, 0.05, 0.045, 0.034, -0.005], [0.35, 0.034, 0.028, 0.024, -0.008], [0.365, 0.012, 0.01, 0.01, -0.01]];
  s.loft(R.map(([z, w, u, d, y]): Ring => ({ p: P(0, y!, z!), r: [w!, d!], back: u!, n: 2.3, f: (a) => 1 + 0.06 * bump(a, 1.5 * PI, 0.4) - 0.07 * bump(Math.abs(a - 1.5 * PI), 0.75, 0.25) })), FROST.mask, { skin: sk, seg: 10, caps: true, crease: 45, hatch: 0.1 });
  s.ball(P(0, 0.02, 0.352), [0.026, 0.022, 0.026], DARK, { skin: sk, seg: 6, rows: 3, noOcc: true });
  s.both((sd) => {
    s.at(P(0.074, 0.075, 0.085), [0, 0.5, -0.5], 1, () => { s.ball([0, 0, 0], [0.05, 0.034, 0.03], DARK, { skin: sk, seg: 7, rows: 4, noOcc: true, line: false }); s.gem([0, 0, 0.022], 0.016, 0.02, FROST.glow, { skin: sk, seg: 5, noOcc: true, waist: 0.3 }); });
    s.tube([P(0.02, 0.105, 0.12), P(0.07, 0.125, 0.085), P(0.13, 0.085, 0.0)], (t) => 0.014 + 0.01 * Math.sin(t * PI), FROST.mask, { skin: sk, seg: 4, steps: 3 });
    s.tube([P(0.06, 0.0, 0.14), P(0.115, 0.015, 0.06), P(0.135, 0.03, -0.03)], (t) => 0.014 + 0.008 * Math.sin(t * PI), FROST.mask, { skin: sk, seg: 4, steps: 3 });
    s.horn([P(0.044, -0.022, 0.29), P(0.047, -0.07, 0.3), P(0.04, -0.105, 0.285)], 0.016, FROST.tooth, { skin: sk, seg: 4, steps: 2, noOcc: true }); for (let i = 0; i < 2; i++) { const z = 0.23 - i * 0.055; s.horn([P(0.048, -0.022, z), P(0.05, -0.045, z), P(0.047, -0.062, z)], 0.013, FROST.tooth, { skin: sk, seg: 4, steps: 1, noOcc: true }); }
    s.horn([J(0.034, 0.0, 0.25), J(0.038, 0.035, 0.255), J(0.034, 0.06, 0.25)], 0.012, FROST.tooth, { skin: 'jaw', seg: 4, steps: 1, noOcc: true });
    // Ohr: flache Tüte, links hoch aufgestellt, rechts nur noch ein Stumpf
    const k = sd > 0 ? 1 : 0.55; s.loft([{ p: P(0.07, 0.07, -0.05), r: [0.05, 0.03] }, { p: P(0.1, 0.07 + 0.1 * k, -0.075), r: [0.046, 0.018] }, { p: P(0.115, 0.07 + 0.19 * k, -0.115), r: [sd > 0 ? 0.006 : 0.028, 0.006] }], FUR, { skin: sk, seg: 5, caps: 'end', crease: 30 });
    tuft(s, PALE, [P(0.075, 0.09, -0.03), P(0.095, 0.07 + 0.08 * k, -0.045), P(0.105, 0.07 + 0.14 * k, -0.075)], 0.026, sk); tuft(s, GREY, [P(0.1, 0.0, -0.02), P(0.16, -0.06, -0.08), P(0.15, -0.14, -0.14)], 0.05, sk);
  });
  s.loft([{ p: J(0, -0.01, -0.06), r: [0.07, 0.03] }, { p: J(0, -0.025, 0.06), r: [0.06, 0.028] }, { p: J(0, -0.018, 0.2), r: [0.04, 0.02] }, { p: J(0, -0.006, 0.29), r: [0.02, 0.014] }], PAD, { skin: 'jaw', seg: 6, caps: true, crease: 50 });
  icicles(s, FROST.ice, (t) => J(lerp(-0.045, 0.045, t), -0.03, 0.1 + 0.08 * Math.sin(t * 9)), 4, 0.13, 0.016, 'jaw', [0, -1, -0.1], 2);
}
/** Zuggeschirr: Kummet, Bauch- und Rückengurt, Rückensteg; Schelle am Krummholz, zwei gerissene Zugriemen */
function harness(s: Sculpt) {
  const band = (t: number, w: number, tilt = 0) => s.cloth((u, v) => { const a = u * 2 * PI; return hide(a, t + (v - 0.5) * w + tilt * Math.cos(a), 1.17); }, STRAP, { skin: TRUNK, nu: 12, nv: 1, from: [0, 0.75, Q.len * (t - 0.5)], thick: 0.02, crease: 50, hatch: 1.4 });
  band(0.62, 0.075, 0.03); band(0.3, 0.06, -0.02);
  s.cloth((u, v) => { const q = hide((u - 0.5) * 0.34, lerp(1.0, 0.24, v), 1.2); return [q[0], q[1] + 0.012, q[2]]; }, STRAP, { skin: TRUNK, nu: 2, nv: 6, from: [0, 0.6, 0], thick: 0.02, crease: 50, hatch: 0.1 });
  // Kummet: gepolsterter Ring vor den Schultern
  const ring: V3[] = []; for (let i = 0; i <= 9; i++) { const a = (i / 9) * 2 * PI; ring.push([Math.sin(a) * 0.175, 0.86 + Math.cos(a) * 0.19, 0.36 + 0.09 * Math.cos(a) * -1]); } s.tube(ring, 0.034, STRAP, { skin: ['chest', 'neck'], seg: 5, steps: 10, caps: false, hatch: 1.2 });
  s.both(() => s.ball([0.172, 0.85, 0.02], [0.018, 0.036, 0.036], BRASS, { skin: TRUNK, seg: 6, rows: 3, noOcc: true }));
  s.keep(() => {
    for (const [n, pts, w] of [['traceL', TRACE_L, 0.042], ['traceR', TRACE_R, 0.042]] as const) { const cs = chainSkin(s.rig, [n]); s.cloth((u, v) => { const c = curve(pts, v), x = (u - 0.5) * 2 * w * (1 - 0.3 * v); return [c[0] + 0.02 * Math.sin(v * 9), c[1] + x * 0.9, c[2] + x * 0.45]; }, STRAP, { skin: cs, nu: 2, nv: n === 'traceL' ? 8 : 5, from: [0, 0.6, 0], thick: 0.014, crease: 50, wear: 0.16, hatch: 0.1 });
      const e = pts[pts.length - 1]!, last = `${n}${pts.length - 2}`; for (const d of [-0.02, 0.022]) s.horn([e, [e[0] + d, e[1] - 0.05, e[2] - 0.03], [e[0] + d * 2.4, e[1] - 0.11, e[2] - 0.05]], 0.013, STRAP, { skin: last, seg: 3, steps: 2 }); if (n === 'traceL') icicles(s, FROST.ice, (t) => curve(pts, 0.35 + 0.6 * t), 4, 0.1, 0.014, (t: number): Skin => `traceL${Math.min(3, Math.floor((0.35 + 0.6 * t) * 4))}`, [0, -1, 0], 3); }
    // Krummholz über dem Widerrist, beide Enden stecken im Bauchgurt: rechts gebrochen, an seinem Scheitel hängt die Schelle
    const bow = (t: number): V3 => { const a = lerp(-1.75, 1.75, t); return [Math.sin(a) * 0.2, 0.98 + Math.cos(a) * 0.3, 0.2 - 0.05 * Math.cos(a)]; };
    s.tube([[0.13, 0.8, 0.22] as V3, ...[1, 0.86, 0.7, 0.54, 0.38, 0.3].map(bow)], (t) => 0.026 - 0.004 * t, WOOD, { skin: 'chest', seg: 5, steps: 8, hatch: 0.1 }); s.tube([[-0.13, 0.8, 0.22] as V3, ...[0, 0.1, 0.16].map(bow)], 0.025, WOOD, { skin: 'chest', seg: 5, steps: 3, hatch: 0.1 });
    for (const [t, d] of [[0.3, 0.05], [0.16, -0.05]] as const) { const q = bow(t); s.horn([q, [q[0] - d * 0.7, q[1] + d * 0.7, q[2] + 0.01], [q[0] - d * 1.1, q[1] + d * 1.6, q[2]]], 0.02, WOOD, { skin: 'chest', seg: 4, steps: 2 }); }
    for (const t of [0.8, 0.46]) { const q = bow(t - 0.02), e = bow(t + 0.02); s.tube([q, e], 0.034, BRASS, { skin: 'chest', seg: 6, steps: 1, noOcc: true }); }
    icicles(s, FROST.ice, (t) => bow(0.36 + 0.5 * t), 4, 0.1, 0.015, 'chest', [0, -1, 0], 1);
    const b = s.rig.at('x_bell'), o = { skin: 'x_bell', noOcc: true } as const; s.tube([b, [b[0], b[1] - 0.07, b[2]]], 0.012, STRAP, { ...o, seg: 4, steps: 1 });
    s.loft([[-0.05, 0.014], [-0.065, 0.036], [-0.12, 0.05], [-0.155, 0.072], [-0.165, 0.066], [-0.15, 0.03]].map(([y, r]) => ({ p: [b[0], b[1] + y!, b[2]] as V3, r: r! })), BRASS, { ...o, seg: 8, crease: 35 }); s.ball([b[0], b[1] - 0.17, b[2]], 0.02, PAD, { ...o, seg: 5, rows: 3 });
  });
}

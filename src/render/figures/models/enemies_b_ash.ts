/** Aschenschamane der Aschelande: gebeugt unter Aschenfell und einem Tragknochen mit großer Glutschale links, lange Knochenmaske mit schiefem Rippenkranz, Wirbelstab weit rechts. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import { arm, bone, cloth, fist, glow, leather, metal, torso } from '../parts/body';
import { skirtChains } from '../parts/gear';
import { about, DARK, PI, boneRod, bump, lerp, links, ribbon, robePanel, sleeve } from './enemies_b_bits';
import { SHAMAN_MOVES } from './enemies_b_moves';
import { grip } from './grip';

type Pal = Record<'robe' | 'rag' | 'ragD' | 'ochre' | 'pelt' | 'peltD' | 'b' | 'bd' | 'ember' | 'iron' | 'lth' | 'crown', Paint>;

export function ashShaman(detail: number): FigureModel {
  const rig = bipedRig(body({ hipH: 0.88, shW: 0.21, hipW: 0.11, neckH: 0.2, head: 0.27, legU: 0.41, legL: 0.39 })), hip = rig.body.hipH, sh = rig.at('armL')[1];
  const R = { y0: hip + 0.04, y1: 0.05, r0: [0.16, 0.135] as [number, number], r1: [0.35, 0.35] as [number, number], n: 6, segs: 3 }, rn = skirtChains(rig, R);
  // Joch liegt schief hinter dem Nacken: links hängt die Glutschale, rechts endet der Knochen gebrochen über der Schulter
  const yL: V3 = [0.5, sh + 0.08, -0.16], yR: V3 = [-0.27, sh + 0.2, -0.2], drop = 0.38;
  rig.chain('cenL', 'chest', [yL, [yL[0], yL[1] - drop * 0.5, yL[2]], [yL[0], yL[1] - drop, yL[2]]], { stiff: 0.04, gravity: 11, drag: 3, collide: false });
  const raw = { raw: true, noise: 0.35 }, s = new Sculpt(rig, detail), m: Pal = {
    robe: cloth('#7c5a5c', '#563e48', raw), rag: cloth('#c8b69a', '#94826e', raw), ragD: cloth('#94786a', '#6c5650', raw), ochre: cloth('#dc9444', '#93502c', raw), pelt: cloth('#c0b4aa', '#948880', { ...raw, stipple: false }), peltD: cloth('#857880', '#62565e', raw),
    b: bone('#fbf0d4', '#e2d2ac', { raw: true, noise: 0.12 }), crown: bone('#8a6248', '#f0d6a0', raw), bd: bone('#d8c8a2', '#a8966e', raw), ember: glow('#ff941a', 0.78, '#ffb52e'), iron: metal('#66625f', '#4e4a4b', { ...raw, metal: 0.4 }), lth: leather('#5e5046', '#463c37', raw) };
  torso(s, m.robe, { waist: 1.1, depth: 1.12 });
  s.both((sd) => { arm(s, m.lth, { r: 0.9 }); sleeve(s, m.robe, { r0: 0.07, r1: 0.125, drop: 0.16, len: 0.19, wear: 0.4, nu: 10, nv: 3 }); fist(s, m.peltD, { size: 1.02, open: sd > 0 ? 1 : 0, claw: m.bd, clawLen: 0.045 }); });
  robePanel(s, rn, R, m.robe, { a0: 0, a1: 2 * PI, nu: 18, nv: 5, foldN: 8, folds: 1.3, wear: 0.14 });
  for (const [a, w, l, p] of [[0.85, 0.5, 0.66, m.ragD], [-0.95, 0.55, 0.8, m.rag], [2.0, 0.6, 0.78, m.rag], [-2.2, 0.65, 0.62, m.ragD]] as const) robePanel(s, rn, R, p, { a0: a - w, a1: a + w, v1: l, off: 0.1, nu: 5, nv: 4, wear: 0.42, foldN: 1.7, folds: 1.2, flare: 0.05 });
  robePanel(s, rn, R, m.ochre, { a0: -0.42, a1: 0.28, v1: 0.78, off: 0.17, nu: 4, nv: 4, folds: 0.6, wear: 0.3 }); // Schurz, zum Saum hin verkohlt
  s.loft([{ p: [0, hip + 0.02, 0], r: [0.168, 0.145] }, { p: [0, hip + 0.055, 0], r: [0.192, 0.168] }, { p: [0, hip + 0.09, 0], r: [0.168, 0.145] }], m.lth, { skin: ['hips', 'spine'], seg: 10, flat: true, hatch: 0.8 });
  for (const [a, l] of [[-0.75, 0.24], [-0.3, 0.17], [0.55, 0.2]] as const) { const x = Math.sin(a) * 0.19, z = Math.cos(a) * 0.185; boneRod(s, [x, hip + 0.04, z], [x * 1.14, hip - l, z * 1.22], 0.017, m.b, 'hips', 5); }
  mantle(s, m, sh); const hd = rig.at('head'); about(s, [0, hd[1] - 0.05, -0.05], 1.22, () => mask(s, m)); yoke(s, m, yL, yR, drop); const tip = boneStaff(s, m);
  return {
    key: 'ash_shaman', geometry: s.finish(), rig, style: 'staff', height: 1.8, size: 0.95, bound: 1.8, dissolve: '#ff7a24', tip: [0, 0, tip], opts: { wide: 0.03 }, gait: { swing: 0.4, swingR: 0, sway: 0.8, limp: 0.35, bob: 0.9, stride: 0.85 },
    stance: { hip: [0, -0.09, -0.02], hipR: [0.12, -0.1, 0], spine: [0.34, 0.03, 0.05], chest: [0.26, 0.05, 0.05], head: [-0.62, 0, -0.12], R: [-0.62, -0.3, 0.44], dR: [-0.24, 0.8, -0.5], L: [0.3, -0.58, 0.54] },
    moves: SHAMAN_MOVES,
  };
}
/** Aschenfell: zwei Zottellagen, Buckel nach hinten, einzelne lange Strähnen; Lumpen am Rücken. */
function mantle(s: Sculpt, m: Pal, sh: number) {
  const sk: Skin = ['chest', 'spine', 'shL', 'shR', 'armL', 'armR'];
  const tier = (y0: number, dy: number, r0: number, r1: number, n: number, wear: number, p: Paint, sd: number) => { const w = (u: number, v: number) => 0.5 + 0.5 * Math.sin(u * PI * n + v + sd); s.cloth((u, v) => { const a = u * 2 * PI, q = lerp(r0, r1, v ** 0.7) * (1 + 0.16 * w(u, v) * v), c = Math.cos(a), lift = 0.05 * Math.sin(Math.min(1, v * 1.4) * PI); return [Math.sin(a) * q * 1.08, y0 - dy * v ** 1.6 + (c < 0 ? lift : 0) + 0.02 * Math.sin(a * 2 + sd), -0.05 + c * q * (c > 0 ? 0.6 : 0.92)]; }, p, { skin: sk, nu: n, nv: 4, from: [0, y0 - dy, 0], thick: 0.02, crease: 50, wear, hatch: 0.05, shade: (u, v) => (0.62 + 0.55 * w(u, v) + 0.12 * v) * (0.8 - 0.2 * Math.cos(u * 2 * PI)) }); }; // vorn dunkler, damit die Maske frei steht
  tier(sh + 0.1, 0.4, 0.09, 0.33, 19, 0.45, m.peltD, 0); tier(sh + 0.14, 0.25, 0.07, 0.27, 17, 0.42, m.pelt, 2);
  for (let i = 0; i < 8; i++) { const a = PI + (i - 3.5) * 0.46 + 0.1 * Math.sin(i * 2.7), x = Math.sin(a), z = Math.cos(a), l = 0.26 + 0.16 * bump(Math.sin(i * 2.3), 1, 0.9); s.horn([[x * 0.2, sh + 0.05, z * 0.17 - 0.05], [x * 0.33, sh - l * 0.3, z * 0.3 - 0.03], [x * 0.34, sh - l * 1.2, z * 0.32 - 0.02]], 0.055, i % 3 ? m.pelt : m.peltD, { skin: ['chest', 'spine'], seg: 5, steps: 3, flat: 0.45, taper: 1.9 }); }
  for (const [a, l] of [[2.6, 0.62], [-2.5, 0.74]] as const) { const x = Math.sin(a), z = Math.cos(a); ribbon(s, [[x * 0.24, sh - 0.14, z * 0.24], [x * 0.28, sh - 0.4, z * 0.29], [x * 0.3, sh - l, z * 0.32]], 0.08, m.ragD, { skin: ['chest', 'spine', 'hips'], wear: 0.4, side: [z, 0, -x], from: [0, sh - 0.4, 0], nv: 4 }); }
}
/** Lange Maske aus einem Tierschädel: große Höhlen, Nasengrat, spitzes Kinn; Rippenkranz aus verkohltem Knochen, links hoch, rechts gestutzt. */
function mask(s: Sculpt, m: Pal) {
  const H = s.rig.body.head, h = s.rig.at('head'), P = (x: number, y: number, z: number): V3 => [x * H, h[1] + y * H, h[2] + z * H], sk = 'head';
  s.loft([{ p: P(0, -0.25, -0.08), r: 0.26 * H }, { p: P(0, 0.2, -0.05), r: [0.36 * H, 0.36 * H] }, { p: P(0, 0.62, -0.05), r: [0.42 * H, 0.42 * H] }, { p: P(0, 0.95, -0.08), r: [0.28 * H, 0.32 * H] }, { p: P(0, 1.06, -0.1), r: [0.06 * H, 0.08 * H] }], m.robe, { skin: [sk, 'neck'], seg: 9, flat: true, caps: true, hatch: 0.1 });
  const f = (u: number, v: number): V3 => {
    const a = lerp(-1.25, 1.25, u), x = Math.abs(a), t = 1 - v, w = 0.12 + 0.44 * Math.sin(Math.min(1, 0.06 + t * 0.72) * PI) ** 1.25 + 0.05 * bump(t, 0.68, 0.08), eye = bump(x, 0.55, 0.3) * bump(t, 0.6, 0.1), ridge = bump(a, 0, 0.2) * (0.5 + 0.5 * bump(t, 0.35, 0.3)), cheek = bump(x, 0.75, 0.25) * bump(t, 0.45, 0.06), brow = bump(x, 0.5, 0.45) * bump(t, 0.735, 0.05);
    return P(Math.sin(a) * w * 1.06, -0.5 + 1.66 * t, 0.14 + Math.cos(a) * 0.38 - 0.22 * eye + 0.12 * ridge + 0.08 * cheek + 0.09 * brow - 0.14 * bump(t, 1, 0.35) - 0.24 * t ** 7 + 0.06 * bump(t, 0.15, 0.2)); };
  s.plate(f, m.b, { skin: sk, trimPaint: m.bd, nu: 10, nv: 11, trim: 0.045, from: P(0, 0.4, -0.1), thick: 0.02, crease: 40, hatch: 0.15, inner: true });
  s.both((sd) => {
    const e = f(0.5 + 0.55 / 2.5, 0.39); s.ball([e[0], e[1], e[2] + 0.026], [0.18 * H, 0.155 * H, 0.17 * H], DARK, { skin: sk, seg: 8, rows: 4, noOcc: true }); s.gem([e[0], e[1] + 0.004, e[2] + 0.068], 0.07 * H, 0.115 * H, m.ember, { skin: sk, rot: [0, 0.4, -1.2], noOcc: true, waist: 0.3 });
    for (const [a, l] of [[0.22, 0.72], [0.62, 0.8], [1.02, 0.66]] as const) { const L = sd > 0 ? l * 1.15 : a > 0.9 ? 0.2 : l * 0.6, x = Math.sin(a), y = Math.cos(a); s.horn([P(x * 0.34, 0.8 + y * 0.18, 0.02), P(x * (0.5 + L * 0.65), 0.86 + y * (0.3 + L * 0.6), -0.22), P(x * (0.56 + L * 1.05), 0.86 + y * (0.36 + L * 1.15), -0.12)], 0.064, m.crown, { skin: sk, seg: 5, steps: 5, flat: 0.65, tip: sd > 0 ? 0.2 : 0.5, taper: 1.6 }); }
  });
  s.tube([0.06, 0.28, 0.5, 0.72, 0.94].map((u): V3 => { const p = f(u, 0.09 + 0.05 * Math.abs(u - 0.5)); return [p[0], p[1], p[2] + 0.016]; }), 0.017, m.ochre, { skin: sk, seg: 5, steps: 6 }); // Stirnband
  for (const u of [0.44, 0.5, 0.56]) { const p = f(u, 0.9), q = f(u, 0.82); s.tube([[p[0], p[1], p[2] + 0.022], [q[0], q[1], q[2] + 0.022]], 0.006, DARK, { skin: sk, seg: 4, steps: 1, noOcc: true }); } // Zahnspalten
}
/** Tragjoch aus einem Riesenknochen; an der linken Seite pendelt die Glutschale. */
function yoke(s: Sculpt, m: Pal, yL: V3, yR: V3, l: number) {
  const at = (k: number, dy = 0): V3 => [lerp(yR[0], yL[0], k), lerp(yR[1], yL[1], k) + dy, lerp(yR[2], yL[2], k)];
  s.loft([[1.09, 0.045], [1.04, 0.075], [0.94, 0.052], [0.3, 0.048], [0.05, 0.054], [0, 0.045]].map(([k, r]) => ({ p: at(k!, 0.03), r: [r!, r! * 0.9] as [number, number] })), m.bd, { skin: 'chest', seg: 7, caps: true, crease: 45, hatch: 0.25 });
  s.horn([at(0.04, 0.03), at(-0.06, 0.05), at(-0.12, 0.045)], 0.028, m.bd, { skin: 'chest', seg: 4, steps: 2 }); // Bruchspitze
  s.tube([at(0.3, 0.03), at(0.4, 0.03)], 0.044, m.lth, { skin: 'chest', seg: 7, steps: 1 });
  const [x, t, z] = yL, yb = t - l, lo = 'cenL1', r = 0.2, k: Skin = ['cenL0', 'cenL1'];
  links(s, [[x, t, z], [x, t - l * 0.3, z], [x, t - l * 0.58, z]], 3, 0.055, m.iron, k, { thick: 0.024 });
  s.loft([{ p: [x, yb - 0.1, z], r: 0.03 }, { p: [x, yb - 0.08, z], r: r * 0.6 }, { p: [x, yb - 0.02, z], r: r * 0.95 }, { p: [x, yb + 0.025, z], r: r * 1.04 }, { p: [x, yb + 0.03, z], r: r * 0.82 }], m.iron, { skin: lo, seg: 9, flat: true, caps: 'start', crease: 30 });
  s.ball([x, yb + 0.022, z], [r * 0.86, 0.1, r * 0.86], m.ember, { skin: lo, seg: 8, rows: 4, noOcc: true });
  for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * PI + 0.4; s.tube([[x + Math.sin(a) * r, yb + 0.02, z + Math.cos(a) * r], [x + Math.sin(a) * r * 0.62, yb + 0.1, z + Math.cos(a) * r * 0.62], [x, yb + l * 0.42, z]], 0.022, m.iron, { skin: lo, seg: 4, steps: 2 }); }
}
/** Stab aus einer Wirbelsäule; zwischen zwei Kieferknochen glimmt eine Kohle. */
function boneStaff(s: Sculpt, m: Pal): number {
  grip(s, 'R', '#6b5654', { size: 1.4, wrist: 0.045 });
  s.weapon('R', (k) => {
    const o = { skin: k, noOcc: true } as const;
    s.tube([[0, -0.86, 0], [0.018, -0.35, 0.008], [-0.012, 0.25, 0], [0, 0.64, 0]], (t) => 0.04 + 0.005 * Math.sin(t * 31), m.bd, { ...o, seg: 6, steps: 9, hatch: 0.1 }); s.tube([[0.008, -0.12, 0.004], [0, 0.12, 0]], 0.05, m.lth, { ...o, seg: 6, steps: 2 });
    // Zwei kräftige Wirbel mit Dornfortsätzen, der obere nur noch einseitig
    for (const [y, r, zs] of [[0.36, 0.062, [1, -1]], [0.55, 0.07, [1]]] as const) { s.loft([{ p: [0, y - 0.04, 0], r: r * 0.7 }, { p: [0, y - 0.012, 0], r: [r * 1.35, r * 1.2] }, { p: [0, y + 0.02, 0], r: [r * 1.3, r * 1.15] }, { p: [0, y + 0.045, 0], r: r * 0.7 }], m.bd, { ...o, seg: 7, caps: true, crease: 30 }); for (const z of zs) s.horn([[0, y, z * r], [0, y + 0.015, z * (r + 0.07)], [0, y + 0.085, z * (r + 0.12)]], 0.028, m.bd, { ...o, seg: 5, steps: 3 }); }
    s.horn([[0, 0.68, 0.02], [0, 0.75, 0.16], [0, 0.94, 0.19], [0, 1.13, 0.05]], 0.042, m.b, { ...o, seg: 6, steps: 6 }); s.horn([[0, 0.68, -0.02], [0, 0.75, -0.15], [0, 0.9, -0.18], [0, 1.0, -0.12]], 0.042, m.b, { ...o, seg: 6, steps: 5, tip: 0.3 });
    s.gem([0, 0.89, 0], 0.115, 0.16, m.ember, o); ribbon(s, [[0.02, 0.68, 0.06], [0.07, 0.5, 0.1], [0.05, 0.3, 0.1]], 0.04, m.ochre, { skin: k, side: [0, 0, 1], nv: 4, wear: 0.4 });
  });
  return 1.02;
}

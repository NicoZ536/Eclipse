/** Aschelande: Glutteufel (klein, rissige Kohlehaut) und Aschenschamane (gebeugt, Knochenmaske, Räucherschalen). */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import { arm, armFrame, bone, cloth, fist, foreFrame, glow, leather, leg, metal, torso } from '../parts/body';
import { skirtChains } from '../parts/gear';
import { DARK, PI, boneRod, bump, lerp, links, ribbon, robePanel, sleeve } from './enemies_b_bits';

// ---------------------------------------------------------------- Glutteufel
export function emberFiend(detail: number): FigureModel {
  const rig = bipedRig(body({ hipH: 0.72, hipW: 0.085, spine: 0.11, chest: 0.13, neckH: 0.17, neck: 0.07, shW: 0.165, shH: 0.15, armU: 0.25, armL: 0.27, legU: 0.36, legL: 0.38, ankle: 0.08, foot: 0.13, head: 0.21 })), hip = rig.body.hipH, sh = rig.at('armL')[1];
  const tail: V3[] = [[0, hip + 0.0, -0.09], [0, hip - 0.02, -0.24], [0, hip + 0.04, -0.38], [0, hip + 0.16, -0.48], [0, hip + 0.3, -0.52]]; rig.chain('tail', 'hips', tail, { stiff: 0.2, gravity: -3, drag: 3, collide: false });
  for (const [n, x] of [['maneA', 0.05], ['maneB', -0.05]] as const) rig.chain(n, 'head', [[x, rig.at('head')[1] + 0.17, -0.08], [x * 1.5, rig.at('head')[1] + 0.2, -0.2], [x * 1.9, rig.at('head')[1] + 0.22, -0.32]], { stiff: 0.22, gravity: -4, drag: 3, collide: false });
  const s = new Sculpt(rig, detail), ember = glow('#ff7a24', 0.62, '#ffb347'), hot = glow('#ffc35a', 0.95), flame = glow('#ff8a2a', 0.8, '#c8321a'), coal: Paint = { c: '#2c2826', c2: '#3b3532', noise: 0.5 }, crust: Paint = { c: '#4a4340', noise: 0.4 }, ash: Paint = { c: '#8d837b', noise: 0.3 }, horn = bone('#3a322e', '#cdbfa6');
  // Glut als Kern, Kohleplatten als Haut: Risse entstehen aus den Lücken
  torso(s, ember, { chest: 0.86, waist: 0.72, depth: 0.82, hip: 0.8, gaunt: 1 }); s.both(() => { arm(s, ember, { r: 0.72, muscle: 1.1 }); leg(s, ember, { r: 0.8, muscle: 1.15 }); });
  const slab = (fn: (u: number, v: number) => V3, skin: Skin, from: V3, p: Paint = coal, nu = 3, nv = 2) => s.plate(fn, p, { skin, trimPaint: crust, nu, nv, trim: 0.13, from, thick: 0.014, raise: 0.002, hatch: 0.7 });
  const Y = (t: number) => hip + (sh - hip) * t, body0 = (a: number, t: number, k = 1): V3 => { const rx = lerp(0.098, 0.15, bump(t, 0.85, 0.5)) * k, rz = lerp(0.075, 0.108, bump(t, 0.7, 0.4)) * k; return [Math.sin(a) * rx, Y(t), Math.cos(a) * rz]; }, core: V3 = [0, Y(0.6), 0], T: Skin = ['hips', 'spine', 'chest'];
  s.both(() => {
    slab((u, v) => body0(lerp(0.09, 1.42, u), lerp(0.97, 0.68 - 0.06 * u, v)), 'chest', core); slab((u, v) => body0(lerp(0.12, 1.1, u), lerp(0.6 - 0.05 * u, 0.38, v), 0.98), T, core); slab((u, v) => body0(lerp(0.1, 1.25, u), lerp(0.31, 0.02 + 0.1 * u, v), 1.0), T, core);
    slab((u, v) => body0(lerp(3.02, 1.6, u), lerp(1.02, 0.62, v), 1.04), 'chest', core); slab((u, v) => body0(lerp(3.02, 1.75, u), lerp(0.53, 0.2, v), 1.02), T, core);
    armFrame(s, () => { slab((u, v) => { const a = lerp(-1.9, 1.9, u), e = lerp(1.2, -0.5, v); return [Math.cos(a) * Math.cos(e) * 0.07 - 0.008, Math.sin(e) * 0.065, Math.sin(a) * Math.cos(e) * 0.075]; }, ['armL', 'shL'], [0, -0.03, 0], crust); slab((u, v) => { const a = lerp(-2.4, 2.1, u), r = lerp(0.048, 0.036, v); return [Math.cos(a) * r, -0.085 - v * 0.13, Math.sin(a) * r]; }, 'armL', [0, -0.15, 0]); s.horn([[0.05, 0.045, -0.01], [0.09, 0.1, -0.03], [0.095, 0.17, -0.07]], 0.022, horn, { skin: 'armL', seg: 4, steps: 3 }); });
    foreFrame(s, () => { slab((u, v) => { const a = lerp(-2.6, 2.4, u), r = lerp(0.046, 0.034, v) * (1 + 0.2 * bump(v, 0.2, 0.3)); return [Math.cos(a) * r, -0.03 - v * 0.19, Math.sin(a) * r]; }, 'foreL', [0, -0.12, 0], coal, 4); s.horn([[-0.01, 0.0, -0.03], [0, 0.03, -0.08], [0, 0.09, -0.13]], 0.02, horn, { skin: 'foreL', seg: 4, steps: 2 }); });
    fist(s, crust, { size: 1.0, open: 1, claw: horn, clawLen: 0.075 });
    const l = rig.at('legL'), k = rig.at('shinL'), f = rig.at('footL');
    slab((u, v) => { const a = lerp(-1.9, 2.5, u), r = lerp(0.086, 0.062, v); return [l[0] + Math.sin(a) * r, l[1] - 0.03 - v * 0.22 + 0.04 * Math.cos(a) * (1 - v), Math.cos(a) * r]; }, 'legL', [l[0], l[1] - 0.12, 0], coal, 4); slab((u, v) => { const a = lerp(-2.5, 2.0, u), r = lerp(0.06, 0.042, v); return [k[0] + Math.sin(a) * r, k[1] + 0.02 - v * 0.24, Math.cos(a) * r - 0.006]; }, 'shinL', [k[0], k[1] - 0.12, 0], coal, 4);
    s.horn([[k[0], k[1] + 0.01, -0.04], [k[0], k[1] + 0.05, -0.09], [k[0], k[1] + 0.12, -0.12]], 0.024, horn, { skin: 'shinL', seg: 4, steps: 2 });
    for (const [x, a] of [[-0.022, -0.2], [0.022, 0.2]] as const) { s.loft([{ p: [f[0] + x * 0.4, f[1] + 0.03, -0.01], r: [0.03, 0.036] }, { p: [f[0] + x * 0.8, 0.045, 0.04], r: [0.026, 0.034] }, { p: [f[0] + x * 1.3, 0.022, 0.11], r: [0.02, 0.02] }], crust, { skin: ['footL', 'toeL'], seg: 6, caps: true }); s.horn([[f[0] + x * 1.3, 0.03, 0.1], [f[0] + x * 1.6 + a * 0.03, 0.035, 0.15], [f[0] + x * 1.8 + a * 0.05, 0.004, 0.19]], 0.017, horn, { skin: 'toeL', seg: 4, steps: 2 }); }
    s.horn([[f[0], 0.05, -0.02], [f[0], 0.04, -0.07], [f[0], 0.004, -0.1]], 0.018, horn, { skin: 'footL', seg: 4, steps: 2 });
  });
  for (let i = 0; i < 4; i++) { const y = Y(1.0 - i * 0.24), z = -0.095 + (i === 3 ? 0.02 : 0); s.horn([[0, y, z], [0, y + 0.05, z - 0.06], [0, y + 0.13 - i * 0.015, z - 0.1]], 0.026, horn, { skin: T, seg: 4, steps: 2 }); }
  fiendHead(s, { coal, crust, ember, hot, horn, ash });
  // Flammenschweif: dunkler Strang, darauf lodernde Zungen
  const tk: Skin = ['tail0', 'tail1', 'tail2', 'tail3']; s.tube(tail, (t) => 0.036 * (1 - t * 0.6), coal, { skin: tk, seg: 5, steps: 6 });
  for (let i = 0; i < 7; i++) { const t = 0.3 + i * 0.11, k = Math.min(3, Math.floor(t * 4)), f = t * 4 - k, a = tail[k]!, b = tail[Math.min(4, k + 1)]!, p: V3 = [0, lerp(a[1], b[1], f), lerp(a[2], b[2], f)], sd = i % 2 ? 1 : -1, l = 0.1 + 0.13 * t; s.horn([p, [sd * l * 0.42, p[1] + l * 0.55, p[2] - l * 0.25], [sd * l * 0.2, p[1] + l * 1.3, p[2] - l * 0.2]], 0.034, i % 3 ? flame : hot, { skin: tk, seg: 4, steps: 3, flat: 0.5, noOcc: true }); }
  for (const n of ['maneA', 'maneB']) { const i = rig.id(n + 0) * 3, x = rig.pos[i]!, y = rig.pos[i + 1]!, z = rig.pos[i + 2]!; for (let q = 0; q < 3; q++) s.horn([[x * (0.3 + q * 0.5), y - q * 0.03, z + 0.02], [x * (1 + q * 0.5), y + 0.06 - q * 0.04, z - 0.09], [x * (1.2 + q * 0.9), y + 0.05 - q * 0.05, z - 0.27 + q * 0.04]], 0.034, q === 1 ? hot : flame, { skin: [n + 0, n + 1], seg: 4, steps: 3, flat: 0.6, noOcc: true }); }
  return { key: 'ember_fiend', geometry: s.finish(), rig, style: 'claw', height: 1.42, bound: 1.4, dissolve: '#ff7a24', wind: 1.6, tip: [0, -0.08, 0.1], opts: { digi: true, wide: 0.06, toeOut: 0.3 }, gait: { swing: 1.2, lean: 1.35, bob: 1.3, stride: 1.1 }, stance: { hip: [0, -0.16, 0], hipR: [0.22, 0, 0], spine: [0.26, 0, 0], chest: [0.16, 0, 0], head: [-0.52, 0, 0], R: [-0.42, -0.5, 0.52], L: [0.42, -0.62, 0.36] } };
}
function fiendHead(s: Sculpt, m: Record<'coal' | 'crust' | 'ember' | 'hot' | 'horn' | 'ash', Paint>) {
  const H = s.rig.body.head, h = s.rig.at('head'), P = (x: number, y: number, z: number): V3 => [x * H, h[1] + y * H, h[2] + z * H], sk = 'head';
  s.loft([{ p: [0, s.rig.at('neck')[1] - 0.04, -0.02], r: 0.048 }, { p: P(0, 0.1, -0.05), r: 0.042 }], m.ember, { skin: ['neck', 'head', 'chest'], seg: 6 });
  s.loft([{ p: P(0, 0.04, 0.2), r: [0.1 * H, 0.13 * H] }, { p: P(0, 0.2, 0.1), r: [0.24 * H, 0.34 * H], back: 0.24 * H }, { p: P(0, 0.42, 0.04), r: [0.31 * H, 0.4 * H] }, { p: P(0, 0.62, 0.02), r: [0.36 * H, 0.42 * H] }, { p: P(0, 0.82, -0.02), r: [0.3 * H, 0.34 * H] }, { p: P(0, 0.94, -0.03), r: [0.08 * H, 0.1 * H] }], m.coal, { skin: sk, seg: 9, flat: true, caps: true, crease: 34, hatch: 0.8 });
  s.tube([P(-0.2, 0.25, 0.32), P(-0.08, 0.19, 0.44), P(0.08, 0.19, 0.44), P(0.2, 0.25, 0.32)], 0.036 * H, m.hot, { skin: sk, seg: 4, steps: 5, noOcc: true }); // Glutmaul
  for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.075; s.horn([P(x, 0.28, 0.45 - Math.abs(x) * 0.5), P(x, 0.22, 0.475 - Math.abs(x) * 0.5), P(x, 0.15, 0.46 - Math.abs(x) * 0.5)], 0.028 * H, m.horn, { skin: sk, seg: 4, steps: 1, noOcc: true }); }
  s.both(() => {
    s.gem(P(0.16, 0.48, 0.4), 0.075 * H, 0.05 * H, m.hot, { skin: sk, rot: [0, 0.3, -0.4], noOcc: true, seg: 5, waist: 0.3 });
    s.plate((u, v) => P(lerp(0.02, 0.34, u), 0.58 + 0.1 * u - 0.07 * v * (1 - u), lerp(0.46, 0.2, u * u) + 0.07 * v), m.crust, { skin: sk, nu: 2, nv: 1, trim: 0.2, side: 1, thick: 0.014, from: P(0, 0.4, 0) });
    s.plate((u, v) => { const a = lerp(0.35, 1.5, u); return P(Math.sin(a) * 0.35, 0.42 - v * 0.24, Math.cos(a) * 0.42 + 0.02); }, m.crust, { skin: sk, nu: 2, nv: 1, trim: 0.2, thick: 0.012, from: P(0, 0.4, 0) });
    // Hornkranz: von vorn kurz nach hinten lang
    for (const [a, l, w] of [[0.42, 0.42, 0.9], [0.98, 0.72, 1.15], [1.62, 1.0, 1.35], [2.3, 0.74, 1.1]] as const) { const q = Math.sin(a), c = Math.cos(a); s.horn([P(q * 0.27, 0.74, c * 0.3), P(q * (0.36 + 0.22 * l), 0.86 + 0.24 * l, c * (0.36 + 0.2 * l) - 0.04), P(q * (0.36 + 0.3 * l), 0.86 + 0.78 * l, c * (0.36 + 0.12 * l) + 0.02 * l)], 0.034 * w, m.horn, { skin: sk, seg: 5, steps: 4, ribs: 0.05 }); }
  });
  void m.ash;
}

// ---------------------------------------------------------------- Aschenschamane
export function ashShaman(detail: number): FigureModel {
  const rig = bipedRig(body({ hipH: 0.9, shW: 0.21, hipW: 0.11, neckH: 0.2, head: 0.25, legU: 0.42, legL: 0.4 })), hip = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head');
  const R = { y0: hip + 0.04, y1: 0.07, r0: [0.16, 0.135] as [number, number], r1: [0.34, 0.33] as [number, number], n: 6, segs: 3 }, rn = skirtChains(rig, R);
  const yk: V3 = [0.42, sh + 0.17, -0.13]; for (const [n, m] of [['cenL', 1], ['cenR', -1]] as const) rig.chain(n, 'chest', [[m * yk[0], yk[1] - m * 0.03, yk[2]], [m * yk[0], yk[1] - 0.17 - m * 0.03, yk[2]], [m * yk[0], yk[1] - 0.36 - m * 0.03, yk[2]]], { stiff: 0.02, gravity: 9, drag: 1.6, collide: false });
  const s = new Sculpt(rig, detail), robe = cloth('#4a4246', '#39323a', { noise: 0.35 }), rag = cloth('#8a7f78', '#5f5654', { noise: 0.4 }), ragD = cloth('#5b4c46', '#443a38', { noise: 0.4 }), red = cloth('#8a3b2c', '#6c2f26', { noise: 0.3 }), pelt = cloth('#a49a90', '#6f655e', { noise: 0.5 }), peltD = cloth('#4d4542', '#8a8079', { noise: 0.5 }), sk0 = leather('#6b5a52'), b = bone('#e4d8b8', '#bba882'), bd = bone('#a8976f', '#857250'), ember = glow('#ff8a2e', 0.9), iron = metal('#4d4846', '#6b615a'), lth = leather('#4a3426');
  torso(s, robe, { waist: 1.1, depth: 1.12 }); s.both(() => { arm(s, sk0, { r: 0.85 }); sleeve(s, robe, { r0: 0.068, r1: 0.115, drop: 0.13, len: 0.2, hem: rag, wear: 0.35 }); fist(s, sk0, { size: 0.98, claw: bd, clawLen: 0.035 }); bandages(s, rag); });
  // Gewand aus Lagen: Untergewand, zerfetzte Bahnen, rote Schürze mit Knochen
  robePanel(s, rn, R, robe, { a0: 0, a1: 2 * PI, nu: 20, nv: 6, foldN: 8, folds: 1.2, wear: 0.12 });
  for (const [a, w, l, p] of [[0.75, 0.42, 0.78, rag], [-0.8, 0.38, 0.62, ragD], [1.75, 0.45, 0.86, ragD], [-1.75, 0.5, 0.74, rag], [2.75, 0.5, 0.8, rag], [-2.7, 0.42, 0.9, ragD]] as const) robePanel(s, rn, R, p, { a0: a - w, a1: a + w, v1: l, off: 0.1, nu: 4, nv: 4, wear: 0.4, foldN: 1.5, flare: 0.05 });
  robePanel(s, rn, R, red, { a0: -0.32, a1: 0.32, v1: 0.8, off: 0.17, nu: 4, nv: 5, point: 0.18, hem: rag, folds: 0.5, wear: 0.1 });
  for (const y of [hip + 0.03, hip + 0.075]) s.loft([{ p: [0, y - 0.022, 0], r: [0.165, 0.14] }, { p: [0, y, 0], r: [0.185, 0.158] }, { p: [0, y + 0.022, 0], r: [0.165, 0.14] }], lth, { skin: ['hips', 'spine'], seg: 12, flat: true, hatch: 0.8 });
  for (let i = 0; i < 5; i++) { const a = -1.0 + i * 0.5, x = Math.sin(a) * 0.185, z = Math.cos(a) * 0.165; boneRod(s, [x, hip + 0.03, z], [x * 1.12, hip - 0.1 - 0.03 * (i % 2), z * 1.2], 0.012, b, 'hips', 5); }
  mantle(s, { pelt, peltD, rag, ragD }, sh);
  mask(s, { b, bd, ember, red, lth, robe }); yoke(s, { bd, iron, ember, rag, lth }, yk);
  const tip = boneStaff(s, { b, bd, ember, red, lth, iron }); void hd;
  return { key: 'ash_shaman', geometry: s.finish(), rig, style: 'staff', height: 1.85, bound: 1.7, dissolve: '#ff7a24', tip: [0, 0, tip], opts: { wide: 0.03 }, gait: { swing: 0.4, swingR: 0.1, sway: 1.3, limp: 0.3, bob: 0.8 }, stance: { hip: [0, -0.09, -0.02], hipR: [0.12, -0.1, 0], spine: [0.34, 0.03, 0], chest: [0.26, 0.05, 0], head: [-0.5, 0, 0.05], R: [-0.36, -0.36, 0.6], dR: [0.02, 0.93, 0.36], L: [0.26, -0.66, 0.5] } };
}
function bandages(s: Sculpt, p: Paint) { foreFrame(s, () => { for (let i = 0; i < 3; i++) { const y = -0.15 - i * 0.034; s.loft([{ p: [0, y + 0.017, 0], r: 0.036 }, { p: [0.002, y, 0], r: [0.043, 0.045] }, { p: [0, y - 0.017, 0], r: 0.035 }], p, { skin: 'foreL', seg: 7, crease: 30, hatch: 1.1 }); } }); }
/** Fellmantel: drei gestaffelte Zottelkränze über Schultern und Buckel, hinten länger. */
function mantle(s: Sculpt, m: Record<'pelt' | 'peltD' | 'rag' | 'ragD', Paint>, sh: number) {
  const sk: Skin = ['chest', 'spine', 'shL', 'shR'];
  s.loft([{ p: [0, sh - 0.2, -0.03], r: [0.21, 0.15], back: 0.2 }, { p: [0, sh - 0.07, -0.03], r: [0.245, 0.15], back: 0.21 }, { p: [0, sh + 0.03, -0.03], r: [0.2, 0.13], back: 0.2 }, { p: [0, sh + 0.1, -0.02], r: [0.11, 0.1], back: 0.13 }], m.peltD, { skin: sk, seg: 12, flat: true, hatch: 0.2 });
  for (let row = 0; row < 3; row++) { const n = [15, 13, 11][row]!, y = sh - 0.14 + row * 0.095, k = [1.02, 0.98, 0.74][row]!, l = [0.25, 0.2, 0.15][row]!; for (let i = 0; i < n; i++) { const a = ((i + row * 0.5) / n) * 2 * PI, x = Math.sin(a), z = Math.cos(a), back = z < 0 ? 1.35 : 0.9, q = l * (0.8 + 0.4 * bump(Math.sin(i * 2.4 + row), 1, 0.9)), bx = x * 0.24 * k, bz = z * (z < 0 ? 0.21 : 0.155) * k - 0.03; s.horn([[bx, y + 0.02, bz], [bx * 1.13 + x * 0.045, y - q * 0.35, bz * 1.1 + z * 0.05], [bx * 1.1 + x * 0.06, y - q * back, bz * 1.1 + z * 0.06]], 0.048, (i + row) % 3 ? m.pelt : m.peltD, { skin: sk, seg: 4, steps: 3, flat: 0.45, taper: 1.8 }); } }
  for (let i = 0; i < 5; i++) { const a = PI + (i - 2) * 0.42, x = Math.sin(a), z = Math.cos(a); ribbon(s, [[x * 0.22, sh - 0.16, z * 0.2], [x * 0.27, sh - 0.4, z * 0.26], [x * 0.3, sh - 0.62 - 0.08 * (i % 2), z * 0.3]], 0.065, i % 2 ? m.rag : m.ragD, { skin: ['chest', 'spine', 'hips'], wear: 0.35, side: [Math.cos(a), 0, -Math.sin(a)], from: [0, sh - 0.4, 0], nv: 5 }); }
}
/** Große Maske aus dem Schulterblatt eines Riesentiers, vier Augenschlitze, Rippenkranz. */
function mask(s: Sculpt, m: Record<'b' | 'bd' | 'ember' | 'red' | 'lth' | 'robe', Paint>) {
  const H = s.rig.body.head, h = s.rig.at('head'), P = (x: number, y: number, z: number): V3 => [x * H, h[1] + y * H, h[2] + z * H], sk = 'head', wide = (t: number) => 0.2 + 0.36 * Math.sin(Math.min(1, t * 0.86 + 0.06) * PI) ** 0.8 + 0.06 * bump(t, 0.78, 0.12);
  s.loft([{ p: P(0, -0.1, -0.04), r: 0.24 * H }, { p: P(0, 0.2, -0.04), r: [0.34 * H, 0.38 * H] }, { p: P(0, 0.6, -0.04), r: [0.42 * H, 0.42 * H] }, { p: P(0, 0.92, -0.06), r: [0.3 * H, 0.32 * H] }, { p: P(0, 1.06, -0.08), r: [0.06 * H, 0.08 * H] }], m.robe, { skin: [sk, 'neck'], seg: 10, flat: true, caps: true, hatch: 0.1 });
  const f = (u: number, v: number): V3 => { const x = u * 2 - 1, t = 1 - v, w = wide(t); return P(x * w, -0.5 + 1.72 * t, 0.58 - 0.26 * x * x + 0.1 * bump(t, 0.35, 0.3) - 0.12 * t * t); };
  s.plate(f, m.b, { skin: sk, trimPaint: m.bd, nu: 8, nv: 8, trim: 0.055, from: P(0, 0.3, 0), thick: 0.02, inner: true, hatch: 0.15, ridge: (u, v) => 0.03 * bump(u, 0.5, 0.1) * (0.4 + 0.6 * Math.sin(v * PI)) - 0.012 * bump(Math.abs(u - 0.5), 0.24, 0.08) * bump(v, 0.42, 0.12) });
  s.both(() => {
    for (const [y, x, r, a] of [[0.52, 0.2, 0.095, 0.35], [0.27, 0.17, 0.07, 0.2]] as const) { s.at(P(x, y, 0.62), [0.05, 0.3, a], 1, () => { s.ball([0, 0, 0], [r * H, r * 0.42 * H, 0.035 * H], DARK, { skin: sk, seg: 8, rows: 3, noOcc: true }); s.gem([0, 0, 0.03 * H], r * 0.42 * H, r * 0.5 * H, m.ember, { skin: sk, rot: [0, 0, PI / 2], noOcc: true, waist: 0.3 }); }); }
    s.cloth((u, v) => { const q = f(0.52 + 0.11 * u + 0.17 * v, 0.6 + 0.24 * v); return [q[0], q[1], q[2] + 0.034]; }, m.red, { skin: sk, nu: 1, nv: 3, thick: 0.002, noOcc: true }); // Bemalung
    for (const [a, l] of [[0.2, 0.62], [0.62, 0.58], [1.05, 0.46], [1.45, 0.34]] as const) { const x = Math.sin(a), y = Math.cos(a); s.horn([P(x * 0.42, 0.74 + y * 0.34, 0.34), P(x * (0.5 + l * 0.7), 0.82 + y * (0.42 + l * 0.6), 0.16), P(x * (0.52 + l * 1.05), 0.84 + y * (0.45 + l * 1.25), 0.36)], 0.028, m.b, { skin: sk, seg: 5, steps: 5, flat: 0.6, tip: 0.25 }); }
    s.horn([P(0.2, -0.3, 0.6), P(0.36, -0.42, 0.72), P(0.38, -0.25, 0.86)], 0.026, m.bd, { skin: sk, seg: 5, steps: 3 }); // Hauer
  });
}
/** Tragjoch im Nacken mit zwei pendelnden Räucherschalen. */
function yoke(s: Sculpt, m: Record<'bd' | 'iron' | 'ember' | 'rag' | 'lth', Paint>, y: V3) {
  boneRod(s, [-y[0] - 0.06, y[1] + 0.035, y[2]], [y[0] + 0.06, y[1] - 0.035, y[2]], 0.024, m.bd, 'chest', 7); for (const x of [-0.12, 0.02, 0.14]) s.tube([[x - 0.03, y[1] - x * 0.08, y[2]], [x + 0.03, y[1] - x * 0.08, y[2]]], 0.034, m.lth, { skin: 'chest', seg: 7, steps: 1 });
  for (const [n, sg] of [['cenL', 1], ['cenR', -1]] as const) { const x = sg * y[0], t = y[1] - sg * 0.03, k: Skin = [n + 0, n + 1], lo = n + 1, yb = t - 0.31; links(s, [[x, t, y[2]], [x, t - 0.1, y[2]], [x, t - 0.19, y[2]]], 4, 0.03, m.iron, k);
    s.loft([{ p: [x, yb - 0.06, y[2]], r: 0.03 }, { p: [x, yb - 0.045, y[2]], r: 0.06 }, { p: [x, yb - 0.0, y[2]], r: 0.09 }, { p: [x, yb + 0.03, y[2]], r: 0.096 }, { p: [x, yb + 0.034, y[2]], r: 0.075 }], m.iron, { skin: lo, seg: 9, flat: true, caps: 'start', crease: 30 }); s.ball([x, yb + 0.03, y[2]], [0.076, 0.03, 0.076], m.ember, { skin: lo, seg: 7, rows: 3, noOcc: true });
    for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * PI + 0.4; s.tube([[x + Math.sin(a) * 0.09, yb + 0.03, y[2] + Math.cos(a) * 0.09], [x + Math.sin(a) * 0.05, yb + 0.09, y[2] + Math.cos(a) * 0.05], [x, yb + 0.125, y[2]]], 0.008, m.iron, { skin: lo, seg: 4, steps: 2 }); } }
}
/** Stab aus Wirbelsäule und Kieferbogen, darin eine schwebende Glut. */
function boneStaff(s: Sculpt, m: Record<'b' | 'bd' | 'ember' | 'red' | 'lth' | 'iron', Paint>): number {
  s.weapon('R', (k) => {
    s.tube([[0, -0.78, 0], [0.012, -0.3, 0.008], [-0.01, 0.25, 0], [0, 0.62, 0]], (t) => 0.021 + 0.003 * Math.sin(t * 40), m.bd, { skin: k, seg: 6, steps: 12, noOcc: true, hatch: 0.1 }); s.tube([[0.005, -0.1, 0.004], [0, 0.1, 0]], 0.027, m.lth, { skin: k, seg: 6, steps: 3, noOcc: true });
    for (let i = 0; i < 6; i++) { const y = 0.3 + i * 0.066, r = 0.032 + i * 0.004; s.loft([{ p: [0, y - 0.022, 0], r: r * 0.7 }, { p: [0, y, 0], r: [r * 1.35, r * 1.15] }, { p: [0, y + 0.022, 0], r: r * 0.75 }], m.b, { skin: k, seg: 7, caps: true, noOcc: true }); for (const z of [1, -1]) s.horn([[0, y, z * r], [0, y + 0.015, z * (r + 0.035)], [0, y + 0.045, z * (r + 0.06)]], 0.013, m.b, { skin: k, seg: 4, steps: 2, noOcc: true }); }
    for (const z of [1, -1]) { s.horn([[0, 0.66, z * 0.02], [0, 0.72, z * 0.13], [0, 0.86, z * 0.16], [0, 0.99, z * 0.07]], 0.03, m.b, { skin: k, seg: 6, steps: 6, noOcc: true }); for (let i = 0; i < 3; i++) s.horn([[0, 0.76 + i * 0.06, z * (0.14 - i * 0.008)], [0, 0.77 + i * 0.06, z * 0.1], [0, 0.78 + i * 0.06, z * 0.075]], 0.012, m.bd, { skin: k, seg: 4, steps: 1, noOcc: true }); }
    s.gem([0, 0.85, 0], 0.052, 0.085, m.ember, { skin: k, noOcc: true });
    for (const [z, l] of [[0.05, 0.3], [-0.05, 0.22]] as const) ribbon(s, [[0.02, 0.66, z], [0.06, 0.66 - l * 0.5, z * 1.8], [0.05, 0.66 - l, z * 2]], 0.028, m.red, { skin: k, side: [0, 0, 1], nv: 4, wear: 0.3 });
  }); return 0.96;
}

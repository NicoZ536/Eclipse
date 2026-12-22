/** Karhaz, der Aschefürst: Tyrann aus Schlacke und schwarzem Eisen, Lavabuckel mit Glutspalten, Dornenkrone, Amboss auf der Schulter, Schmiedehammer. */
import * as THREE from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, noise3, type Paint, type Skin } from '../core/sculpt';
import type { ExtraCtx, FigureModel } from '../model';
import { arm, armFrame, boot, cloth, fist, foreFrame, glow, leather, leg, metal, shell, torso } from '../parts/body';
import { capeChains, gauntlet, greave, sash, vambrace } from '../parts/gear';
import { PI, chainLinks, hash, jag, lerp, onto, phases, pose, relic, slab, tatters, tuck, type Fn } from './bosses_b_parts';

const SLAG: Paint = { c: '#6a625c', c2: '#8d857b', rough: 1, noise: 0.45 }, CRUST: Paint = { c: '#4f4844', c2: '#a39a8c', rough: 1, noise: 0.4 }, IRON = metal('#4d4c52', '#38373e', { noise: 0.3 }), RIM = metal('#7d766f', '#5d5752', { rough: 0.5 }), RUST = metal('#8a5f45', '#5e4334', { metal: 0.5, noise: 0.5 }), EDGE: Paint = { c: '#26211f', rough: 1, noise: 0.3 };
const LAVA = glow('#ff7a1e', 0.95, '#ffc04a'), HOT = glow('#ffb03a', 1), DEEP = glow('#d8431a', 0.8), ASH = cloth('#8d877e', '#4c4643', { noise: 0.4 });

/** Schmiedehammer: Eisenblock mit Glutkern, Schlagfläche vorn, gebrochener Dorn hinten. */
function forgeHammer(s: Sculpt, sk: string): number {
  const L = 1.32, w = { skin: sk, noOcc: true };
  s.tube([[0, -0.5, 0], [0, L, 0]], (t) => 0.03 + 0.003 * Math.sin(t * 60), IRON, { ...w, seg: 7, steps: 10 }); for (const [a, b] of [[-0.3, 0.12], [0.5, 0.72]] as const) s.tube([[0, a, 0], [0, b, 0]], (t) => 0.037 + 0.004 * Math.sin(t * 50), leather('#6b4a35', '#43302a'), { ...w, seg: 7, steps: 9 });
  for (const y of [-0.5, 0.42, 0.86, 1.02]) s.loft([{ p: [0, y - 0.03, 0], r: 0.036 }, { p: [0, y - 0.02, 0], r: 0.052 }, { p: [0, y + 0.02, 0], r: 0.052 }, { p: [0, y + 0.03, 0], r: 0.036 }], RIM, { ...w, seg: 7, caps: true, crease: 25 });
  s.at([0, L, 0], [0, 0, -PI / 2], 1, () => { // +Y = Schlagseite
    const box = (y0: number, y1: number, r0: number, r1: number, p: Paint, n = 6) => s.loft([{ p: [0, y0, 0], r: [r0 * 0.9, r0 * 0.84], n }, { p: [0, y0 + 0.02, 0], r: [r0, r0 * 0.94], n }, { p: [0, y1 - 0.02, 0], r: [r1, r1 * 0.94], n }, { p: [0, y1, 0], r: [r1 * 0.9, r1 * 0.84], n }], p, { ...w, seg: 12, caps: true, crease: 20 });
    box(-0.15, 0.14, 0.13, 0.13, CRUST); box(-0.05, 0.05, 0.142, 0.142, LAVA); for (const y of [-0.085, 0.085]) box(y - 0.03, y + 0.03, 0.158, 0.158, RIM);
    box(0.12, 0.24, 0.15, 0.19, IRON); box(0.23, 0.42, 0.2, 0.205, IRON); box(0.3, 0.345, 0.217, 0.217, RUST); box(0.41, 0.445, 0.18, 0.17, RIM);
    box(-0.27, -0.13, 0.12, 0.155, IRON); s.horn([[0, -0.25, 0], [0.02, -0.42, 0], [0.1, -0.6, 0], [0.22, -0.7, 0]], 0.115, IRON, { ...w, seg: 5, steps: 5, crease: 20 });
    for (const [a, r] of [[0, 1], [PI / 2, 0.94], [PI, 1], [-PI / 2, 0.94]] as const) { const d: V3 = [Math.sin(a), 0, Math.cos(a)], face: Fn = (u, v) => [d[0] * 0.205 * r + (u - 0.5) * 0.34 * d[2], 0.24 + v * 0.17, d[2] * 0.205 * r - (u - 0.5) * 0.34 * d[0]]; s.crack(face, [[0.1, 0.1], [0.32, 0.4], [0.5, 0.3], [0.7, 0.62], [0.9, 0.5]], 0.012, LAVA, { skin: sk, from: [0, 0.3, 0], lift: 0.006 }); }
  });
  chainLinks(s, (t) => [0.05 + 0.03 * Math.sin(t * 9), 0.44 + t * 0.42, 0.05 * Math.cos(t * 9)], 7, 0.02, RUST, sk);
  return L + 0.2;
}

export function ashTyrant(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.37, legL: 0.36, ankle: 0.1, hipW: 0.17, spine: 0.16, chest: 0.24, neckH: 0.2, neck: 0.07, shH: 0.21, shW: 0.37, armU: 0.36, armL: 0.35, head: 0.25, foot: 0.21 }));
  // Hals wächst nach vorn aus dem Buckel
  rig.pos[3 * 3 + 2] = 0.1; rig.pos[4 * 3 + 2] = 0.21;
  const hip = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), ch = rig.at('chest')[1];
  const capeS = { w0: 0.3, w1: 0.55, y0: sh - 0.02, y1: 0.1, z0: -0.33, z1: -0.62 }, cn = capeChains(rig, { ...capeS, cols: 4, segs: 4, stiff: 0.06 });
  const front: V3[] = [0, 1, 2, 3].map((i) => [0, hip + 0.02 - i * 0.19, 0.27 + i * 0.012]); rig.chain('tab', 'hips', front, { stiff: 0.08, gravity: 6, drag: 4, pad: 0.07 });
  const hang = [[0.24, 0.17], [-0.27, 0.12]] as const; hang.forEach(([x, z], j) => rig.chain('hang' + j, 'hips', [0, 1, 2, 3].map((i): V3 => [x * (1 + i * 0.04), hip + 0.0 - i * 0.13, z + i * 0.01]), { stiff: 0.05, gravity: 9, drag: 2, pad: 0.05 }));
  // Schollen des Buckels in sechs Gruppen, die sich in späteren Phasen heben
  const HC: V3 = [0, sh + 0.05, -0.15], HR: V3 = [0.4, 0.36, 0.31], dirs: V3[] = [[0.1, 1, 0.45], [0.75, 0.75, -0.1], [-0.75, 0.7, 0.1], [0.45, 0.45, -0.85], [-0.5, 0.5, -0.8], [0, 0.95, -0.4]], hump = dirs.map((_, i) => rig.bone('x_scholle' + i, 'chest', HC));
  const flame = [-2, -1, 0, 1, 2].map((i) => rig.bone('x_flamme' + (i + 2), 'head', [i * 0.055, hd[1] + 0.23, 0.2 - Math.abs(i) * 0.03 - 0.02])), xBody = rig.bone('x_glut', 'chest', [0, ch, 0.02]), jaw = rig.bone('x_kiefer', 'head', [0, hd[1] + 0.06, hd[2] + 0.02]);
  const embers: V3[] = [[0.5, 1.5, -0.3], [-0.45, 1.75, -0.2], [0.2, 1.85, -0.45], [-0.6, 1.35, -0.4], [0.62, 1.2, 0.15], [-0.1, 1.95, -0.1]], em = embers.map((p, i) => rig.bone('x_funke' + i, 'chest', p));
  const s = new Sculpt(rig, detail);

  // ---- Leib aus Schlacke
  const lump = (y: number) => (a: number) => 1 + 0.1 * (noise3(Math.cos(a) * 2.4 + 5, y * 7, Math.sin(a) * 2.4) - 0.5) * 2, Y = (t: number) => hip + (sh - hip) * t;
  s.loft([{ p: [0, Y(-0.3), 0], r: [0.17, 0.13], f: lump(0) }, { p: [0, Y(-0.05), -0.01], r: [0.235, 0.19], f: lump(1), n: 2.4 }, { p: [0, Y(0.2), 0.02], r: [0.255, 0.225], back: 0.17, f: lump(2) }, { p: [0, Y(0.42), 0.03], r: [0.265, 0.23], back: 0.19, f: lump(3) }, { p: [0, Y(0.66), 0.02], r: [0.31, 0.225], back: 0.24, f: lump(4), n: 2.3 }, { p: [0, Y(0.9), -0.02], r: [0.33, 0.19], back: 0.27, f: lump(5), n: 2.3 }, { p: [0, Y(1.12), -0.06], r: [0.24, 0.15], back: 0.22, f: lump(6) }], SLAG, { skin: ['hips', 'spine', 'chest'], seg: 16, crease: 32, caps: 'end', flat: true, shade: (a, v) => 0.8 + 0.3 * Math.max(0, Math.sin(a)) * v });
  s.both(() => { arm(s, SLAG, { r: 1.85, muscle: 1.22 }); leg(s, SLAG, { r: 1.6, muscle: 1.12 }); boot(s, IRON, { sole: EDGE, size: 1.75, shaft: 0.34, toe: 0.1 }); greave(s, IRON, { trim: RIM, k: 1.72, spike: 1.3 }); fist(s, SLAG, { size: 1.72 }); });

  // ---- Buckel: Glutkern, darauf schwimmende Schollen mit offenen Fugen
  s.loft([-0.85, -0.55, -0.2, 0.2, 0.55, 0.82, 0.97].map((e) => { const c = Math.sqrt(1 - e * e); return { p: [HC[0], HC[1] + e * HR[1] * 0.93, HC[2] + 0.02] as V3, r: [HR[0] * c * 0.93, HR[2] * c * 0.93] as [number, number], f: lump(e * 3 + 9) }; }), DEEP, { skin: 'chest', seg: 14, caps: true, flat: true, crease: 60, line: false });
  const N = 46, up = new THREE.Vector3(); for (let i = 0; i < N; i++) {
    const y = 1 - (i + 0.5) / N * 1.35, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + 0.4, d: V3 = [Math.sin(a) * r, y, Math.cos(a) * r]; if (d[2] > 0.35 && y < 0.55) continue; // vorn sitzt der Kopf
    let g = 0, best = -9; dirs.forEach((q, j) => { const w = up.set(...q).normalize().dot(new THREE.Vector3(...d)); if (w > best) { best = w; g = j; } });
    const p: V3 = [HC[0] + d[0] * HR[0], HC[1] + d[1] * HR[1], HC[2] + d[2] * HR[2]], size = 0.082 + 0.035 * hash(i * 1.3);
    onto(s, p, [d[0] / HR[0], d[1] / HR[1], d[2] / HR[2]], hash(i) * 6, () => slab(s, [size * 1.12, size * 0.92], 0.05 + 0.055 * hash(i + 20) + 0.04 * Math.max(0, y), CRUST, 'x_scholle' + g, i + 1, { sink: 0.03, tilt: hash(i + 4) - 0.5 }));
  }
  // Eisenstachel und abgebrochene Klingen früherer Herausforderer stecken im Rücken
  const stake = (p: V3, d: V3, l: number, k: string, blade: boolean) => onto(s, p, d, 0.7, () => { if (blade) { s.blade([{ y: -0.05, w: 0.035 }, { y: l * 0.55, w: 0.034 }, { y: l * 0.62, w: 0.026, x: 0.006 }, { y: l * 0.7, w: 0.012 }], metal('#8f8c8c', '#77716c'), RIM, { skin: k }); return; } s.tube([[0, -0.1, 0], [0, l, 0]], 0.02, RUST, { skin: k, seg: 6, steps: 3 }); for (const x of [1, -1]) s.horn([[0, l * 0.82, 0], [x * 0.08, l * 0.84, 0], [x * 0.11, l * 0.93, 0]], 0.02, RUST, { skin: k, seg: 5, steps: 3 }); s.gem([0, l + 0.02, 0], 0.03, 0.04, RIM, { skin: k }); });
  stake([0.16, sh + 0.34, -0.26], [0.4, 0.8, -0.65], 0.42, 'chest', false); stake([-0.2, sh + 0.3, -0.3], [-0.55, 0.75, -0.5], 0.34, 'chest', false); stake([-0.02, sh + 0.24, -0.42], [0.05, 0.55, -0.9], 0.45, 'chest', true);
  // Ketten halten den Berg zusammen
  const over = (z0: number, tw: number) => (t: number): V3 => { const a = lerp(-1.75, 1.75, t), c = Math.cos(a); return [Math.sin(a) * (HR[0] + 0.075), HC[1] + c * (HR[1] + 0.085) - 0.02, HC[2] + z0 + tw * Math.sin(a) + 0.02 * c]; };
  chainLinks(s, over(0.09, 0.1), 24, 0.034, IRON, 'chest'); chainLinks(s, over(-0.14, -0.08), 22, 0.034, IRON, 'chest');

  // ---- Brust und Bauch: Panzerschollen über dem Glutriss
  const belly: Fn = (u, v) => { const a = lerp(-1.3, 1.3, u), t = lerp(0.98, 0.02, v), r = 0.27 + 0.03 * Math.sin(t * 5); return [Math.sin(a) * (r + 0.02), Y(t), Math.cos(a) * r * 0.86 + 0.02]; }, from: V3 = [0, Y(0.5), 0];
  s.crack(belly, [[0.5, 0.04], [0.46, 0.2], [0.55, 0.34], [0.47, 0.5], [0.54, 0.66], [0.49, 0.86]], 0.05, LAVA, { skin: ['spine', 'chest'], from, lift: 0.014 }); s.crack(belly, [[0.55, 0.34], [0.7, 0.42], [0.86, 0.36]], 0.026, LAVA, { skin: ['spine', 'chest'], from, lift: 0.014 }); s.crack(belly, [[0.47, 0.5], [0.3, 0.56], [0.16, 0.5]], 0.026, LAVA, { skin: ['spine', 'chest'], from, lift: 0.014 });
  s.crack(belly, [[0.5, 0.02], [0.42, 0.2], [0.6, 0.34], [0.42, 0.5], [0.6, 0.68], [0.46, 0.9]], 0.085, HOT, { skin: 'x_glut', from, lift: 0.05 });
  s.both((sd) => { for (const [u, v, w, h, k] of [[0.68, 0.16, 0.15, 0.1, 1], [0.7, 0.4, 0.13, 0.085, 2], [0.66, 0.62, 0.115, 0.075, 3], [0.88, 0.28, 0.1, 0.12, 4], [0.87, 0.58, 0.09, 0.1, 5], [0.63, 0.82, 0.1, 0.06, 6]] as const) { const p = belly(u, v); onto(s, [p[0], p[1], p[2] - 0.01], [p[0] * 0.9, 0.12, p[2]], sd * 0.2, () => slab(s, [w * 0.95, h], 0.055 + 0.012 * hash(k + sd), CRUST, ['spine', 'chest'], k * 7 + sd, { seg: 8, sink: 0.05, hatch: 1.2 })); } });
  // Königskette mit Amboss
  const neckl = (t: number): V3 => { const a = lerp(-1.25, 1.25, t); return [Math.sin(a) * 0.33, sh + 0.02 - 0.24 * Math.cos(a) ** 1.4, 0.12 + 0.24 * Math.cos(a)]; }; chainLinks(s, neckl, 17, 0.03, RUST, ['chest', 'spine']);
  const anvil = (p: V3, rot: V3, k: number, skin: Skin, pa: Paint, tr: Paint) => s.at(p, rot, k, () => { const o = { skin, crease: 22 };
    s.loft([{ p: [0, -0.5, 0], r: [0.5, 0.3], n: 5 }, { p: [0, -0.4, 0], r: [0.48, 0.29], n: 5 }, { p: [0, -0.24, 0], r: [0.26, 0.2], n: 4 }, { p: [0, -0.04, 0], r: [0.25, 0.19], n: 4 }, { p: [0, 0.08, 0], r: [0.5, 0.25], n: 5 }, { p: [0, 0.32, 0], r: [0.54, 0.27], n: 5 }], pa, { ...o, seg: 12, caps: true, flat: true }); s.loft([{ p: [0, 0.3, 0], r: [0.56, 0.29], n: 5 }, { p: [0, 0.38, 0], r: [0.56, 0.29], n: 5 }, { p: [0, 0.4, 0], r: [0.52, 0.26], n: 5 }], tr, { ...o, seg: 12, caps: true, flat: true });
    s.loft([{ p: [0.45, 0.2, 0], r: [0.17, 0.22] }, { p: [0.72, 0.23, 0], r: [0.13, 0.16] }, { p: [0.98, 0.3, 0], r: [0.07, 0.08] }, { p: [1.14, 0.35, 0], r: [0.01, 0.01] }], pa, { ...o, seg: 8, caps: true }); s.loft([{ p: [-0.5, 0.26, 0], r: [0.1, 0.24], n: 4 }, { p: [-0.78, 0.28, 0], r: [0.07, 0.2], n: 4 }], pa, { ...o, seg: 8, caps: true }); });
  anvil([0, sh - 0.27, 0.37], [-0.1, 0, 0], 0.15, 'chest', IRON, RIM);

  // ---- Schultern: links der Amboss auf Eisenschalen, rechts Lavafels mit Dornen
  const cap = (k: number): Fn => (u, v) => { const a = lerp(-2.0, 2.0, u), e = lerp(1.3, -0.45 - 0.15 * Math.cos(a), v), c = Math.cos(e), o = 1 + 0.25 * v * v; return [Math.cos(a) * c * 0.21 * k * o - 0.01, Math.sin(e) * 0.17 * k + 0.03, Math.sin(a) * c * 0.23 * k * o]; };
  s.both((sd) => armFrame(s, () => { for (let i = 3; i >= 1; i--) relic(s, (u, v) => { const a = lerp(-1.8, 1.8, u), q = (0.2 - i * 0.012) * (1 + 0.14 * v); return [Math.cos(a) * q, -0.03 - i * 0.08 - v * 0.12, Math.sin(a) * q * 1.08]; }, IRON, { skin: 'armL', from: [0, -0.1 - i * 0.07, 0], nu: 7, nv: 2, edge: EDGE, trim: RIM, trimW: 0.2, sides: ['v1'], thick: 0.018, cut: i === 2 && sd < 0 ? { v1: jag(3, 0.3, 7) } : {} }); relic(s, cap(1), IRON, { skin: ['armL', 'shL'], from: [0, -0.05, 0], nu: 8, nv: 4, edge: EDGE, trim: RIM, trimW: 0.14, sides: ['v1'], thick: 0.026 }); }));
  anvil([0.45, sh + 0.33, 0.0], [0, -0.5, -0.2], 0.3, ['shL', 'armL'], IRON, metal('#a59c92', '#857b72')); armFrame(s, () => chainLinks(s, (t) => { const a = lerp(-1.9, 1.9, t); return [0.06 + 0.17 * Math.cos(a) * 0.6, 0.24 - 0.02 * Math.cos(a * 2), Math.sin(a) * 0.24]; }, 12, 0.026, RUST, ['armL', 'shL']));
  s.right(() => armFrame(s, () => { s.crack(cap(1.02), [[0.1, 0.4], [0.3, 0.3], [0.5, 0.42], [0.7, 0.3], [0.9, 0.44]], 0.03, LAVA, { skin: ['armL', 'shL'], from: [0, -0.05, 0], lift: 0.03 }); for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.42, e = 0.35 + (i % 3) * 0.38, c = Math.cos(e), p: V3 = [Math.cos(a) * c * 0.23, Math.sin(e) * 0.2 + 0.03, Math.sin(a) * c * 0.25]; onto(s, p, [p[0], p[1] + 0.03, p[2]], i, () => slab(s, [0.085, 0.07], 0.06 + 0.04 * hash(i), CRUST, ['armL', 'shL'], 60 + i)); }
    for (const [a, l] of [[0.95, 0.2], [0.3, 0.32], [-0.35, 0.26], [-1.0, 0.17]] as const) s.horn([[Math.cos(a) * 0.17, 0.13, Math.sin(a) * 0.18], [Math.cos(a) * 0.27, 0.22, Math.sin(a) * 0.27], [Math.cos(a) * 0.31, 0.22 + l, Math.sin(a) * 0.32]], 0.042, IRON, { skin: ['armL', 'shL'], seg: 5, steps: 4, crease: 20 }); }));
  // ---- Unterarme: Eisenstulpen mit Dornen, Schlacke auf dem Oberarm
  s.both(() => { vambrace(s, IRON, { trim: RIM, k: 1.95 }); gauntlet(s, IRON, { trim: RIM, k: 1.75 }); foreFrame(s, () => { for (const [y, l] of [[-0.09, 0.12], [-0.19, 0.09]] as const) s.horn([[0.09, y, -0.02], [0.17, y + 0.02, -0.03], [0.17 + l * 0.4, y + l, -0.03]], 0.032, IRON, { skin: 'foreL', seg: 5, steps: 3, crease: 20 }); }); });

  // ---- Kopf: Schlackenschädel mit Glutschlund, Bart aus tropfender Lava, Dornenkrone
  const H = rig.body.head, c: V3 = [0, hd[1] + H * 0.42, hd[2] + 0.02], hs: Skin = 'head';
  s.loft([{ p: [0, c[1] - H * 0.46, c[2] - 0.02], r: [H * 0.26, H * 0.3] }, { p: [0, c[1] - H * 0.2, c[2]], r: [H * 0.4, H * 0.42], f: lump(3) }, { p: [0, c[1] + H * 0.12, c[2]], r: [H * 0.43, H * 0.46], f: lump(8) }, { p: [0, c[1] + H * 0.36, c[2] - 0.01], r: [H * 0.38, H * 0.42] }, { p: [0, c[1] + H * 0.54, c[2] - 0.02], r: [H * 0.2, H * 0.24] }], SLAG, { skin: hs, seg: 12, caps: true, flat: true, crease: 26 });
  s.ball([0, c[1] - H * 0.22, c[2] + H * 0.3], [H * 0.24, H * 0.17, H * 0.17], LAVA, { skin: hs, seg: 8, rows: 5, noOcc: true });
  s.both(() => { s.tube([[H * 0.08, c[1] + H * 0.12, c[2] + H * 0.45], [H * 0.2, c[1] + H * 0.15, c[2] + H * 0.42], [H * 0.31, c[1] + H * 0.2, c[2] + H * 0.33]], (t) => H * 0.055 * (1 - t * 0.5), HOT, { skin: hs, seg: 5, steps: 3, noOcc: true });
    onto(s, [H * 0.18, c[1] + H * 0.29, c[2] + H * 0.4], [0.3, 0.35, 1], 0.3, () => slab(s, [H * 0.24, H * 0.1], H * 0.13, CRUST, hs, 71, { sink: 0.02 })); onto(s, [H * 0.32, c[1] - H * 0.02, c[2] + H * 0.33], [0.75, 0.1, 0.8], 0, () => slab(s, [H * 0.15, H * 0.17], H * 0.09, CRUST, hs, 72, { sink: 0.02 }));
    for (let i = 0; i < 3; i++) s.horn([[H * (0.06 + i * 0.09), c[1] - H * 0.08, c[2] + H * (0.45 - i * 0.05)], [H * (0.065 + i * 0.09), c[1] - H * 0.2, c[2] + H * (0.47 - i * 0.06)]], H * 0.035, CRUST, { skin: hs, seg: 4, steps: 2, noOcc: true }); });
  onto(s, [0, c[1] + H * 0.08, c[2] + H * 0.46], [0, 0.25, 1], 0, () => slab(s, [H * 0.07, H * 0.13], H * 0.12, CRUST, hs, 73, { seg: 5, sink: 0.02 }));
  // Kiefer mit Bart: Eiszapfen aus erkaltender Lava
  onto(s, [0, c[1] - H * 0.4, c[2] + H * 0.3], [0, -0.25, 1], 0, () => slab(s, [H * 0.3, H * 0.12], H * 0.13, CRUST, 'x_kiefer', 74, { seg: 8 }));
  const bp: Paint = { c: '#ff9a2c', c2: '#8a4a30', glow: 0.72, rough: 1, noise: 0.2, ao: false }; for (let i = 0; i < 11; i++) { const x = (i - 5) / 5, l = 0.3 - Math.abs(x) * 0.13 + 0.05 * hash(i + 3), y = c[1] - H * (0.42 - Math.abs(x) * 0.3), z = c[2] + H * (0.4 - Math.abs(x) * 0.22); s.horn([[x * H * 0.38, y, z], [x * H * 0.46, y - l * 0.4, z + 0.05], [x * H * 0.4 + 0.02 * Math.sin(i * 3), y - l, z + 0.03]], 0.032, i % 3 === 1 ? CRUST : bp, { skin: 'x_kiefer', seg: 5, steps: 4, noOcc: true }); }
  // Krone
  const cy = c[1] + H * 0.33; s.plate((u, v) => { const a = u * 2 * PI + PI; return [Math.sin(a) * H * (0.46 + 0.03 * v), cy + v * 0.055 + 0.02 * Math.cos(a), c[2] - 0.012 + Math.cos(a) * H * (0.5 + 0.03 * v)]; }, IRON, { skin: hs, trimPaint: RIM, nu: 14, nv: 2, trim: 0.2, closedU: true, from: [0, cy, c[2]], thick: 0.016 });
  for (let i = 0; i < 11; i++) { const a = (i / 11) * 2 * PI, l = [0.27, 0.13, 0.22, 0.1, 0.17, 0.12, 0.2, 0.11, 0.15, 0.24, 0.12][i]!, x = Math.sin(a) * H * 0.48, z = c[2] - 0.012 + Math.cos(a) * H * 0.52, y = cy + 0.04 + 0.02 * Math.cos(a), w = 0.05 * (hash(i) - 0.5); s.horn([[x, y, z], [x * 1.25 + w, y + l * 0.55, c[2] + (z - c[2]) * 1.25], [x * 1.12 - w, y + l, c[2] + (z - c[2]) * 1.2]], 0.026, IRON, { skin: hs, seg: 4, steps: 4, crease: 20 }); if (i % 2) s.horn([[x * 1.1, y + l * 0.35, c[2] + (z - c[2]) * 1.1], [x * 1.4, y + l * 0.5, c[2] + (z - c[2]) * 1.4]], 0.013, IRON, { skin: hs, seg: 4, steps: 2 }); }
  flame.forEach((_, i) => { const n = 'x_flamme' + i, o = rig.at(n), l = [0.2, 0.3, 0.4, 0.32, 0.18][i]!; for (const [dx, dz, k, p] of [[0, 0, 1, DEEP], [0.012, 0.03, 0.62, HOT]] as const) s.horn([[o[0] + dx, o[1] - 0.05, o[2] + dz], [o[0] * 1.25 + dx + 0.03, o[1] + l * 0.35 * k, o[2] + dz], [o[0] * 1.35 - 0.03 + dx, o[1] + l * 0.7 * k, o[2] - 0.05 + dz], [o[0] * 1.4 + 0.02, o[1] + l * k, o[2] - 0.1 + dz]], 0.05 * k, p, { skin: n, seg: 5, steps: 6, flat: 0.7, noOcc: true, taper: 1.5 }); });

  // ---- Gürtel, Schurz, Gehänge, Aschemantel
  s.loft([{ p: [0, hip - 0.02, 0.01], r: [0.26, 0.225] }, { p: [0, hip - 0.01, 0.01], r: [0.285, 0.25] }, { p: [0, hip + 0.1, 0.01], r: [0.285, 0.255] }, { p: [0, hip + 0.11, 0.01], r: [0.26, 0.23] }], leather('#5a4438', '#3f312b'), { skin: ['hips', 'spine'], seg: 16, flat: true, crease: 30 });
  for (let i = 0; i < 9; i++) { if (i === 4) continue; const a = (i - 4) * 0.42; onto(s, [Math.sin(a) * 0.29, hip + 0.045, Math.cos(a) * 0.255 + 0.01], [Math.sin(a), 0, Math.cos(a)], 0, () => s.loft([{ p: [0, 0, 0], r: [0.045, 0.045], n: 5 }, { p: [0, 0.02, 0], r: [0.045, 0.045], n: 5 }, { p: [0, 0.03, 0], r: [0.02, 0.02], n: 5 }], RUST, { skin: 'hips', seg: 8, caps: 'end', crease: 20 })); }
  s.at([0, hip + 0.045, 0.265], [0, 0, 0], 1, () => { s.loft([{ p: [0, 0, 0], r: [0.1, 0.085], n: 4 }, { p: [0, 0, 0.03], r: [0.1, 0.085], n: 4 }, { p: [0, 0, 0.045], r: [0.075, 0.062], n: 4 }], IRON, { skin: 'hips', seg: 12, caps: true, crease: 20 }); s.gem([0, 0, 0.045], 0.045, 0.02, LAVA, { skin: 'hips', rot: [PI / 2, 0, 0], seg: 6, waist: 0.4 }); });
  sash(s, 'tab', ASH, { pts: front, w0: 0.15, w1: 0.19, nu: 7, nv: 9, wear: 0.3, hem: DEEP }); s.both(() => { for (const [a0, a1, l] of [[0.6, 1.3, 0.3], [1.35, 2.1, 0.26]] as const) relic(s, (u, v) => { const a = lerp(a0, a1, u), q = 1 + v * 0.2; return [Math.sin(a) * 0.3 * q, hip + 0.01 - v * l * (1 - 0.16 * (2 * u - 1) ** 2), Math.cos(a) * 0.265 * q + 0.01]; }, IRON, { skin: ['hips', 'legL'], from: [0, hip, 0], nu: 4, nv: 4, edge: EDGE, trim: RIM, sides: ['v1'], thick: 0.02, inner: true, cut: { v1: jag(a0 * 10, 0.12, 4) } }); });
  hang.forEach(([x, z], j) => { chainLinks(s, (t) => [x * (1 + t * 0.12) * 1.12, hip + 0.02 - t * 0.36, z * 1.35 + t * 0.03], 8, 0.026, RUST, 'hips', [0, 1, 2].map((k) => `hang${j}${k}`)); });
  tatters(s, cn, ASH, { ...capeS, strips: [[0, 0.24, 0.74], [0.24, 0.5, 1], [0.5, 0.74, 0.86], [0.74, 1, 0.94]], gap: 0.08, wear: 0.24, hem: DEEP, hemW: 0.03, folds: 1.3, wrap: 0.2 });
  let tip = 0; s.weapon('R', (k) => { tip = forgeHammer(s, k); });
  embers.forEach((p, i) => s.at(p, [i, i * 2, 0], 1, () => { slab(s, [0.05 + 0.02 * hash(i), 0.04], 0.05, CRUST, 'x_funke' + i, 90 + i, { seg: 6 }); s.gem([0, 0.005, 0], 0.035, 0.05, LAVA, { skin: 'x_funke' + i, noOcc: true, seg: 5 }); }));

  const chest = rig.id('chest'), head = rig.id('head'), extra = (cx: ExtraCtx) => {
    const p = phases(cx), S = cx.S, t = cx.t, br = 0.5 + 0.5 * Math.sin(t * 1.9), hot = cx.clip === 'roar' || cx.clip === 'shout' || cx.clip === 'channel' ? 1 : 0, open = p.a * 0.045 + p.b * 0.05 + hot * 0.02 + br * 0.008;
    for (let i = 0; i < hump.length; i++) { const d = dirs[i]!, w = open * (1 + 0.25 * Math.sin(t * 1.4 + i * 1.7)); pose(S, hump[i]!, d[0] * w, d[1] * w, d[2] * w, d[2] * open * 0.6, 0, -d[0] * open * 0.6, 1 + open * 0.35); }
    S.s[xBody] = lerp(0.7, 1 + 0.015 * br, p.a); pose(S, jaw, 0, 0, 0, 0.12 + 0.5 * cx.P[43]! + 0.04 * br);
    for (let i = 0; i < flame.length; i++) { const k = p.a * 0.75 + p.b * 0.65 + hot * 0.3 * p.a; if (k < 0.02) { tuck(S, flame[i]!, head); continue; } pose(S, flame[i]!, 0, 0, 0, -0.1 + 0.1 * Math.sin(t * 5.3 + i), Math.sin(t * 3 + i * 2) * 0.4, 0.12 * Math.sin(t * 6.1 + i * 1.6), k * (1 + 0.14 * Math.sin(t * 9 + i * 2.1))); }
    for (let i = 0; i < em.length; i++) { if (p.b < 0.02) { tuck(S, em[i]!, chest); continue; } const u = (t * 0.22 + i / em.length) % 1; pose(S, em[i]!, Math.sin(t + i * 2) * 0.08, u * 0.55 - 0.2, Math.cos(t * 0.8 + i) * 0.08, t * 0.9, t * 0.6 + i, 0, p.b * Math.sin(u * PI)); }
  };
  return { key: 'ash_tyrant', geometry: s.finish(), rig, style: 'maul', height: 2.0, bound: 2.5, tip: [0, 0, tip], extra, dissolve: '#ff7a2a', wind: 1.1, gait: { swing: 0.1, swingR: 0.08, sway: 1.6, bob: 1.9, stride: 0.85, lean: 1.1, lift: 1.1 }, opts: { grip2: -0.34, wide: 0.12, toeOut: 0.34 },
    stance: { hip: [0, -0.1, 0], hipR: [0.08, -0.12, 0], spine: [0.16, 0, 0], chest: [0.16, 0.05, 0], head: [-0.22, 0.05, 0] } };
}

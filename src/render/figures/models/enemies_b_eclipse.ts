/** Eclipse-Akolyth: strenge Robe in Schwarz und Gold, gebrochener Sonnenkranz, gesichtslose Spiegelmaske, schwebende Splitter. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import { arm, cloth, fist, glow, leather, metal, torso } from '../parts/body';
import { skirtChains } from '../parts/gear';
import { DARK, PI, bump, lerp, robePanel, sleeve } from './enemies_b_bits';

const SHARDS = 5;
export function eclipseAcolyte(detail: number): FigureModel {
  const rig = bipedRig(body({ shW: 0.195, hipW: 0.095, head: 0.225, neckH: 0.27, neck: 0.1, legU: 0.5, legL: 0.48, armU: 0.3, armL: 0.29 })), hip = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), H = rig.body.head, C0: V3 = [0, hd[1] + 0.5 * H, hd[2] - 0.2];
  const R = { y0: hip + 0.06, y1: -0.02, r0: [0.125, 0.105] as [number, number], r1: [0.3, 0.32] as [number, number], n: 8, segs: 3 }, rn = skirtChains(rig, { ...R, stiff: 0.06, gravity: 5 });
  rig.bone('x_halo', 'chest', C0); for (let i = 0; i < SHARDS; i++) rig.bone('x_sh' + i, 'chest', [0, sh, 0]);
  const s = new Sculpt(rig, detail), black = cloth('#2a2733', '#1d1a26', { raw: true, noise: 0.2 }), mid = cloth('#3b3645', '#2a2634', { raw: true, noise: 0.2 }), gold = metal('#c79a45', '#a67a32', { noise: 0.12 }), goldC = cloth('#c9a35a', '#a8803e', { noise: 0.1 }), mirror = metal('#c9d2e2', '#eef2fa', { noise: 0 }), vio = glow('#a55cff', 0.9), sun = glow('#ffcf6a', 0.75), T: Skin = ['hips', 'spine', 'chest'], glv = leather('#4a4454');
  torso(s, mid, { waist: 0.86, chest: 0.96, depth: 0.95 }); s.both(() => { arm(s, black, { r: 0.98 }); sleeve(s, black, { r0: 0.062, r1: 0.125, drop: 0.3, len: 0.25, hem: gold, nu: 12 }); fist(s, glv, { size: 0.9, open: 1, claw: gold, clawLen: 0.05 }); });
  // Robe: glatte Unterlage, darüber streng gelegte spitze Bahnen mit Goldkante
  robePanel(s, rn, R, black, { a0: 0, a1: 2 * PI, nu: 24, nv: 6, foldN: 8, folds: 1.1, wear: 0.16, bulge: -0.1 });
  for (const [a, w, l] of [[0.95, 0.4, 0.82], [-0.95, 0.4, 0.82], [1.95, 0.42, 0.94], [-1.95, 0.42, 0.94], [PI, 0.55, 1.0]] as const) robePanel(s, rn, R, mid, { a0: a - w, a1: a + w, v1: l, off: 0.09, flare: 0.04, nu: 5, nv: 6, folds: 0.35, foldN: 1, point: 0.2, hem: gold, edge: gold, bulge: -0.05 });
  robePanel(s, rn, R, goldC, { a0: -0.36, a1: 0.36, v1: 0.86, off: 0.13, nu: 4, nv: 6, folds: 0.2, point: 0.16, hem: gold, edge: black, bulge: -0.05 });
  vestments(s, { black, mid, gold, goldC, vio }, T, sh, hip); maskHead(s, { black, mid, gold, mirror, vio });
  brokenSun(s, { gold, sun, vio }, C0); for (let i = 0; i < SHARDS; i++) { const p = rig.at('x_sh' + i), k = [1, 0.7, 0.85, 0.6, 0.75][i]!; s.at(p, [0.2, i, 0.15], 1, () => { s.loft([{ p: [0, -0.13 * k, 0], r: 0.004 }, { p: [0.008, -0.02, 0], r: [0.034 * k, 0.018 * k] }, { p: [-0.006, 0.05 * k, 0], r: [0.026 * k, 0.016 * k] }, { p: [0.004, 0.11 * k, 0], r: 0.003 }], i % 2 ? vio : mirror, { skin: 'x_sh' + i, seg: 4, caps: true, crease: 10, noOcc: true }); }); }
  const halo = rig.id('x_halo'), sh0 = rig.id('x_sh0'), chest = 2;
  return {
    key: 'eclipse_acolyte', geometry: s.finish(), rig, style: 'float', height: 2.05, bound: 1.8, dissolve: '#a55cff', opts: { hover: 0.12 }, wind: 1.3, tip: [0, -0.05, 0.12],
    stance: { hipR: [0.03, 0, 0], spine: [-0.03, 0, 0], chest: [-0.02, 0, 0], head: [0.1, 0, 0], R: [-0.44, -0.44, 0.5], L: [0.44, -0.44, 0.5], fR: [0.03, 0, -0.05, 0.9], fL: [-0.03, 0, -0.12, 0.95] },
    // Kranz dreht träge im Rücken, Splitter umkreisen die Brust und fächern beim Zaubern vor den Händen auf
    extra: (c) => {
      const S = c.S, cast = c.clip.startsWith('cast') || c.clip === 'channel' || c.clip === 'summon' || c.clip.startsWith('attack'), k = cast ? 1 : 0, a = c.t * 0.25 + k * Math.sin(c.u * 2) * 0.4, q = S.q[halo]!, z = Math.sin(a / 2), w = Math.cos(a / 2), { x: x0, y: y0, z: z0, w: w0 } = q;
      q.set(x0 * w + y0 * z, y0 * w - x0 * z, z0 * w + w0 * z, w0 * w - z0 * z);
      for (let i = 0; i < SHARDS; i++) { const b = sh0 + i, o = c.t * (0.7 + k * 1.6) + (i / SHARDS) * 2 * PI, r = 0.46 - k * 0.1 + 0.04 * Math.sin(c.t * 1.3 + i * 2); S.p[b]!.set(Math.sin(o) * r, 0.12 + 0.13 * Math.sin(c.t * 1.1 + i * 1.9), Math.cos(o) * r * 0.85 + k * 0.12).applyQuaternion(S.q[chest]!).add(S.p[chest]!); }
    },
  };
}
function vestments(s: Sculpt, m: Record<'black' | 'mid' | 'gold' | 'goldC' | 'vio', Paint>, T: Skin, sh: number, hip: number) {
  // Schulterstück: strenge, nach außen spitze Lagen
  const n = s.rig.at('neck');
  s.both(() => { for (const [k, y, p] of [[1.0, 0.0, m.mid], [0.8, 0.035, m.black]] as const) s.plate((u, v) => { const a = lerp(-1.0, 1.25, u), r = lerp(0.055, 0.315 * k, v); return [Math.cos(a * 0.9) * r * (1 + 0.05 * bump(a, 0.1, 0.3)) + 0.01, sh + 0.075 + y - 0.1 * v ** 1.7 - 0.05 * bump(Math.abs(a), 1.1, 0.4) * v, Math.sin(a) * r * 0.62 - 0.015]; }, p, { skin: ['chest', 'shL', 'armL'], trimPaint: m.gold, nu: 6, nv: 2, trim: 0.09, from: [0.1, sh - 0.1, 0], thick: 0.012, inner: true, hatch: 0.1 });
    // hoher Stehkragen, vorn offen
    s.plate((u, v) => { const a = lerp(0.55, PI, u), r = lerp(0.082, 0.135, v); return [Math.sin(a) * r * 1.1, n[1] - 0.01 + v * (0.12 + 0.1 * (1 - Math.cos(a)) / 2), n[2] + Math.cos(a) * r]; }, m.black, { skin: ['neck', 'chest'], trimPaint: m.gold, nu: 5, nv: 2, trim: 0.1, from: [0, n[1] + 0.05, n[2]], thick: 0.01, inner: true, hatch: 0 });
    s.cloth((u, v) => { const x = lerp(0.028, 0.1, u) * (1 - 0.35 * v), y = lerp(sh - 0.0, hip + 0.08, v); return [x, y, 0.112 + 0.035 * bump(v, 0.3, 0.35) - x * 0.25]; }, m.goldC, { skin: T, nu: 2, nv: 4, from: [0, sh - 0.2, 0], edge: m.black, edgeW: 0.2 }); });
  s.gem([0, sh - 0.11, 0.155], 0.03, 0.05, m.vio, { skin: 'chest', noOcc: true }); s.plate((u, v) => { const a = u * 2 * PI, r = lerp(0.03, 0.058, v); return [Math.sin(a) * r * 0.8, sh - 0.11 + Math.cos(a) * r * 1.2, 0.148 - 0.01 * v]; }, m.gold, { skin: 'chest', nu: 8, nv: 1, trim: 0.2, closedU: true, from: [0, sh - 0.11, 0], thick: 0.01 });
  for (const [y, p, r] of [[hip + 0.07, m.black, 1], [hip + 0.105, m.gold, 1.04], [hip + 0.14, m.black, 1]] as const) s.loft([{ p: [0, y - 0.02, 0], r: [0.115 * r, 0.098 * r] }, { p: [0, y, 0], r: [0.134 * r, 0.114 * r] }, { p: [0, y + 0.02, 0], r: [0.115 * r, 0.098 * r] }], p, { skin: ['hips', 'spine'], seg: 12, flat: true });
}
/** Spiegelmaske ohne Züge, vom Scheitel her gesprungen; eng anliegende Haube mit Goldreif. */
function maskHead(s: Sculpt, m: Record<'black' | 'mid' | 'gold' | 'mirror' | 'vio', Paint>) {
  const H = s.rig.body.head, h = s.rig.at('head'), P = (x: number, y: number, z: number): V3 => [x * H, h[1] + y * H, h[2] + z * H], sk = 'head';
  s.loft([{ p: P(0, -0.3, -0.04), r: 0.24 * H }, { p: P(0, 0.0, -0.02), r: [0.27 * H, 0.3 * H] }, { p: P(0, 0.3, -0.02), r: [0.36 * H, 0.38 * H] }, { p: P(0, 0.62, -0.04), r: [0.4 * H, 0.45 * H] }, { p: P(0, 0.88, -0.08), r: [0.3 * H, 0.38 * H] }, { p: P(0, 1.06, -0.12), r: [0.08 * H, 0.14 * H] }], m.black, { skin: [sk, 'neck'], seg: 11, flat: true, caps: true, hatch: 0.1 });
  const f = (u: number, v: number): V3 => { const a = lerp(-1.25, 1.25, u), t = 1 - v, w = 0.2 + 0.2 * Math.sin(Math.min(1, 0.18 + t * 0.8) * PI) ** 0.7; return P(Math.sin(a) * w * 1.02, -0.08 + 1.02 * t, 0.1 + Math.cos(a) * (0.3 + 0.1 * Math.sin((0.15 + t * 0.7) * PI)) - 0.08 * t * t); };
  s.plate(f, m.mirror, { skin: sk, trimPaint: m.gold, nu: 8, nv: 7, trim: 0.06, from: P(0, 0.4, 0), thick: 0.014 });
  s.crack(f, [[0.62, 0.04], [0.56, 0.2], [0.63, 0.32], [0.55, 0.47], [0.58, 0.6]], 0.0075, m.vio, { skin: sk, from: P(0, 0.4, 0), lift: 0.017 }); s.crack(f, [[0.61, 0.31], [0.72, 0.38], [0.76, 0.5]], 0.005, m.vio, { skin: sk, from: P(0, 0.4, 0), lift: 0.017 });
  s.plate((u, v) => { const a = lerp(-2.2, 2.2, u); return P(Math.sin(a) * 0.43, lerp(0.86, 0.72, v) + 0.1 * bump(a, 0, 0.35) - 0.06 * Math.abs(a) * 0.4, Math.cos(a) * 0.48 - 0.05); }, m.gold, { skin: sk, nu: 9, nv: 1, trim: 0.2, from: P(0, 0.6, 0), thick: 0.012 });
  void m.mid; void DARK;
}
/** Sonnenkranz: Doppelreif mit ungleichen Strahlen, ein Drittel ist herausgebrochen und treibt daneben. */
function brokenSun(s: Sculpt, m: Record<'gold' | 'sun' | 'vio', Paint>, c: V3) {
  const o = { skin: 'x_halo', noOcc: true } as const, ring = (a0: number, a1: number, r0: number, r1: number, off: V3, p: Paint, nu: number) => s.plate((u, v) => { const a = lerp(a0, a1, u), r = lerp(r0, r1, v); return [Math.sin(a) * r + off[0], Math.cos(a) * r + off[1], off[2]]; }, p, { ...o, nu, nv: 1, trim: 0.2, side: -1, thick: 0.014, inner: true, hatch: 0 });
  const ray = (a: number, l: number, off: V3, w = 0.021) => s.horn([[Math.sin(a) * 0.29 + off[0], Math.cos(a) * 0.29 + off[1], off[2]], [Math.sin(a) * (0.3 + l * 0.5) + off[0], Math.cos(a) * (0.3 + l * 0.5) + off[1], off[2]], [Math.sin(a) * (0.3 + l) + off[0], Math.cos(a) * (0.3 + l) + off[1], off[2]]], w, m.gold, { ...o, seg: 4, steps: 2, flat: 0.5 });
  s.at(c, [-0.18, 0, 0], 1, () => {
    ring(-2.25, 1.35, 0.245, 0.3, [0, 0, 0], m.gold, 17); for (let i = 0; i < 11; i++) { const a = lerp(-2.15, 1.25, i / 10); ray(a, i % 2 ? 0.09 : 0.19, [0, 0, 0.004], i % 2 ? 0.017 : 0.024); }
    ring(1.62, 2.25, 0.245, 0.3, [0.05, -0.03, 0.02], m.gold, 4); ray(1.75, 0.12, [0.05, -0.03, 0.02]); ray(2.08, 0.17, [0.05, -0.03, 0.02]); ring(2.75, 3.15, 0.245, 0.3, [0.03, -0.075, -0.02], m.gold, 2); ray(2.95, 0.13, [0.03, -0.075, -0.02]);
    s.tube([...Array(9)].map((_, i) => { const a = lerp(-2.1, 1.2, i / 8); return [Math.sin(a) * 0.222, Math.cos(a) * 0.222, 0.0] as V3; }), 0.0065, m.sun, { ...o, seg: 4, steps: 14 });
  });
  void m.vio;
}

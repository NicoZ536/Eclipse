/** Eclipse-Akolyth der Zitadelle: schwebende Robe in Violettgrau, gesichtslose Maske und Schultergesims aus bleichem Palaststein, dahinter die schwarze Sonne mit einseitiger Goldsichel. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Ring, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import { arm, armFrame, cloth, glow, leather, metal, stone, torso } from '../parts/body';
import { skirtChains } from '../parts/gear';
import { bump, hand, lerp, PI, rift, robePanel, sleeve } from './enemies_b_bits';

type Pal = Record<'robe' | 'dark' | 'stoneP' | 'stoneL' | 'gold' | 'disc' | 'rift', Paint>;
const SHARDS = 5;
export function eclipseAcolyte(detail: number): FigureModel {
  const rig = bipedRig(body({ shW: 0.195, hipW: 0.095, head: 0.25, neckH: 0.25, neck: 0.09, legU: 0.47, legL: 0.45, armU: 0.3, armL: 0.3 })), hip = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), H = rig.body.head;
  const R = { y0: hip + 0.06, y1: -0.06, r0: [0.125, 0.105] as [number, number], r1: [0.27, 0.3] as [number, number], n: 7, segs: 3 }, rn = skirtChains(rig, { ...R, stiff: 0.05, gravity: 5 });
  const sun: V3 = [0.02, hd[1] + 0.42 * H, hd[2] - 0.23]; rig.bone('x_sun', 'chest', sun); for (let i = 0; i < SHARDS; i++) rig.bone('x_sh' + i, 'chest', [0, sh, 0]);
  const raw = { raw: true, noise: 0.25 }, s = new Sculpt(rig, detail), m: Pal = {
    robe: cloth('#8a8391', '#6b6473', raw), dark: cloth('#645d6b', '#4e4756', raw), stoneP: stone('#cfc7c4', '#a49ba1', { ...raw, stipple: false }), stoneL: stone('#e2dbd3', '#c4bbbb', { raw: true, noise: 0.12, stipple: false }),
    gold: metal('#c6a25a', '#a08145', { ...raw, metal: 0.5 }), disc: cloth('#443a52', '#4d425c', { raw: true, noise: 0.1 }), rift: glow('#e04fd6', 0.62) }, T: Skin = ['hips', 'spine', 'chest'];
  torso(s, m.robe, { waist: 0.84, chest: 0.96, depth: 0.95 });
  s.both((sd) => { arm(s, m.dark, { r: 0.96, to: 0.75 }); sleeve(s, m.robe, { r0: 0.064, r1: sd > 0 ? 0.125 : 0.14, drop: sd > 0 ? 0.26 : 0.4, len: 0.26, hem: m.gold, nu: 12, nv: 4, wear: sd > 0 ? 0 : 0.2 }); hand(s, leather('#8d8492', '#6b6272', raw), { k: 1.05, fat: 0.9, open: true, claw: m.gold, clawLen: 0.06 }); });
  // Robe: dunkle Unterlage läuft in lange Fetzen aus, darüber zwei ungleiche Bahnen und eine bleiche Stola
  robePanel(s, rn, R, m.dark, { a0: 0, a1: 2 * PI, nu: 20, nv: 5, foldN: 7, folds: 1.2, wear: 0.42, bulge: -0.12 });
  for (const [a, w, l] of [[1.1, 0.62, 0.86], [-1.05, 0.55, 0.66], [2.55, 0.65, 0.72], [-2.45, 0.7, 0.95]] as const) robePanel(s, rn, R, m.robe, { a0: a - w, a1: a + w, v1: l, off: 0.09, flare: 0.05, nu: 5, nv: 4, folds: 0.6, foldN: 1.4, point: 0.24, hem: m.gold, bulge: -0.05 });
  robePanel(s, rn, R, m.stoneP, { a0: -0.34, a1: 0.2, v1: 0.82, off: 0.13, nu: 3, nv: 5, folds: 0.25, point: 0.2, edge: m.gold, bulge: -0.05 });
  for (const [y, p, r] of [[hip + 0.075, m.gold, 1.04], [hip + 0.125, m.dark, 1]] as const) s.loft([{ p: [0, y - 0.026, 0], r: [0.115 * r, 0.098 * r] }, { p: [0, y, 0], r: [0.138 * r, 0.12 * r] }, { p: [0, y + 0.026, 0], r: [0.115 * r, 0.098 * r] }], p, { skin: ['hips', 'spine'], seg: 11, flat: true });
  chest(s, m, sh, T, hip); maskHead(s, m); blackSun(s, m, sun);
  for (let i = 0; i < SHARDS; i++) { const k = [1.25, 0.8, 1.05, 0.7, 0.9][i]!; s.at(rig.at('x_sh' + i), [0.25, i * 1.3, 0.3 * (i % 2 ? 1 : -1)], 1, () => s.loft([{ p: [0, -0.16 * k, 0], r: 0.004 }, { p: [0.01, -0.03, 0], r: [0.046 * k, 0.026 * k] }, { p: [-0.008, 0.07 * k, 0], r: [0.036 * k, 0.022 * k] }, { p: [0.004, 0.13 * k, 0], r: 0.004 }], i === 1 || i === 3 ? m.rift : m.stoneL, { skin: 'x_sh' + i, seg: 4, caps: true, crease: 10, noOcc: true })); }
  const xs = rig.id('x_sun'), sh0 = rig.id('x_sh0'), chestB = 2;
  return {
    key: 'eclipse_acolyte', geometry: s.finish(), rig, style: 'float', height: 1.95, size: 0.96, bound: 1.8, dissolve: '#c25cff', opts: { hover: 0.1 }, wind: 1.4, tip: [0, -0.05, 0.12],
    stance: { hipR: [0.05, 0.12, 0], spine: [0.0, 0.04, 0.03], chest: [0.04, 0.05, 0.04], head: [0.06, -0.1, -0.12], R: [-0.46, -0.62, 0.34], L: [0.36, -0.2, 0.62], fR: [0.03, 0, -0.05, 0.9], fL: [-0.03, 0, -0.12, 0.95] },
    // Sonne pendelt träge im Rücken, Splitter kreisen um die Brust und schließen sich beim Zaubern zum schnellen Ring
    extra: (c) => {
      const S = c.S, k = c.clip.startsWith('cast') || c.clip === 'channel' || c.clip === 'summon' || c.clip.startsWith('attack') ? Math.min(1, c.u) * (c.u > 2 ? 3 - c.u : 1) : 0, a = 0.1 * Math.sin(c.t * 0.6) + k * 1.1, q = S.q[xs]!, z = Math.sin(a / 2), w = Math.cos(a / 2), { x: x0, y: y0, z: z0, w: w0 } = q;
      q.set(x0 * w + y0 * z, y0 * w - x0 * z, z0 * w + w0 * z, w0 * w - z0 * z); S.s[xs]! *= 1 + 0.12 * k;
      for (let i = 0; i < SHARDS; i++) { const b = sh0 + i, o = c.t * 0.7 + k * c.u * 2.2 + (i / SHARDS) * 2 * PI, r = 0.54 - k * 0.12 + 0.05 * Math.sin(c.t * 1.3 + i * 2); S.p[b]!.set(Math.sin(o) * r, 0.02 + 0.16 * Math.sin(c.t * 1.1 + i * 1.9), Math.cos(o) * r * 0.85 + k * 0.14).applyQuaternion(S.q[chestB]!).add(S.p[chestB]!); }
    },
  };
}
/** Brustplatte und Schultern aus Bruchstücken eines Palastgesimses: links ein mächtiger Block, rechts nur ein Splitter. */
function chest(s: Sculpt, m: Pal, sh: number, T: Skin, hip: number) {
  const front = (u: number, v: number): V3 => { const a = lerp(-0.95, 0.95, u), y = lerp(sh + 0.03, hip + 0.17 + 0.1 * Math.abs(a), v), t = (sh - y) / 0.3; return [Math.sin(a) * lerp(0.17, 0.125, t), y, 0.018 + Math.cos(a) * (0.11 + 0.035 * bump(t, 0.35, 0.35))]; };
  s.plate(front, m.stoneP, { skin: T, trimPaint: m.gold, nu: 6, nv: 4, trim: 0.07, from: [0, sh - 0.15, 0], thick: 0.02, crease: 25, ridge: (u) => 0.018 * bump(u, 0.5, 0.1) });
  const cr = { skin: T, from: [0, sh - 0.15, 0] as V3, lift: 0.042 }; rift(s, front, [[0.62, 0.02], [0.52, 0.2], [0.6, 0.36], [0.46, 0.56], [0.52, 0.8]], 0.02, m.rift, cr); rift(s, front, [[0.58, 0.32], [0.76, 0.42], [0.84, 0.36]], 0.012, m.rift, cr);
  const cornice = (k: number, len: number, seam: boolean) => { // Gesimsprofil: Platte, Kehle, Wulst
    const pr: [number, number][] = [[-0.05, 0.75], [0.0, 1.0], [0.05, 1.0], [0.06, 0.86], [0.1, 0.8], [0.125, 0.96], [0.165, 1.02], [0.18, 0.9], [len, 0.7]];
    s.loft(pr.map(([d, r]): Ring => ({ p: [0, d * k, 0], r: [0.1 * r * k, 0.155 * r * k], n: 9 })), m.stoneP, { skin: ['armL', 'shL'], seg: 8, caps: true, crease: 14, hatch: 0.1 });
    s.loft([{ p: [0, 0.066 * k, 0], r: [0.09 * k, 0.142 * k], n: 9 }, { p: [0, 0.08 * k, 0], r: [0.094 * k, 0.148 * k], n: 9 }, { p: [0, 0.094 * k, 0], r: [0.085 * k, 0.135 * k], n: 9 }], m.gold, { skin: ['armL', 'shL'], seg: 8, crease: 20 });
    if (seam) rift(s, (u, v) => [0.105 * k, lerp(-0.04, 0.2, v) * k, lerp(-0.14, 0.14, u) * k], [[0.3, 0.05], [0.48, 0.3], [0.38, 0.5], [0.6, 0.72], [0.55, 0.98]], 0.018, m.rift, { skin: ['armL', 'shL'], from: [0, 0.07, 0], lift: 0.004 });
  };
  armFrame(s, () => { s.at([0.075, -0.005, 0], [0.1, 0, -1.2], 1, () => cornice(1.22, 0.205, true)); s.plate((u, v) => { const a = lerp(-1.5, 1.5, u), r = 0.1 + 0.05 * v; return [Math.cos(a) * r, 0.0 - v * 0.2 + 0.05 * Math.abs(u - 0.4), Math.sin(a) * r * 1.1]; }, m.robe, { skin: 'armL', trimPaint: m.gold, nu: 5, nv: 1, trim: 0.12, from: [0, -0.1, 0], thick: 0.014, inner: true }); });
  s.right(() => armFrame(s, () => { s.at([0.05, 0.01, 0], [-0.25, 0, -1.0], 1, () => cornice(0.8, 0.23, false)); }));
  // offener Stehkragen
  const n = s.rig.at('neck'); s.plate((u, v) => { const a = lerp(0.6, 2 * PI - 0.6, u), r = lerp(0.085, 0.14, v), bk = (1 - Math.cos(a)) / 2; return [Math.sin(a) * r * 1.1, n[1] - 0.02 + v * (0.1 + 0.1 * bk), n[2] + Math.cos(a) * r]; }, m.dark, { skin: ['neck', 'chest'], trimPaint: m.gold, nu: 9, nv: 1, trim: 0.09, from: [0, n[1] + 0.05, n[2]], thick: 0.01, inner: true, hatch: 0 });
}
/** Maske ohne Gesicht: glattes Steinoval mit Mittelgrat, vom Scheitel her gespalten; aus dem Spalt dringt Magenta. */
function maskHead(s: Sculpt, m: Pal) {
  const H = s.rig.body.head, h = s.rig.at('head'), P = (x: number, y: number, z: number): V3 => [x * H, h[1] + y * H, h[2] + z * H], sk = 'head';
  s.loft([{ p: P(0, -0.35, -0.04), r: 0.25 * H }, { p: P(0, 0.0, -0.03), r: [0.29 * H, 0.3 * H] }, { p: P(0, 0.35, -0.03), r: [0.38 * H, 0.38 * H] }, { p: P(0, 0.68, -0.05), r: [0.4 * H, 0.42 * H] }, { p: P(0, 0.95, -0.1), r: [0.26 * H, 0.32 * H] }, { p: P(0, 1.08, -0.14), r: [0.07 * H, 0.1 * H] }], m.dark, { skin: [sk, 'neck'], seg: 10, flat: true, caps: true, hatch: 0.1 });
  const f = (u: number, v: number): V3 => { const a = lerp(-1.3, 1.3, u), t = 1 - v, w = 0.14 + 0.3 * Math.sin(Math.min(1, 0.1 + t * 0.84) * PI) ** 0.85; return P(Math.sin(a) * w, -0.24 + 1.4 * t, 0.12 + Math.cos(a) * (0.32 + 0.1 * Math.sin((0.12 + t * 0.7) * PI)) - 0.24 * Math.max(0, t - 0.55) ** 1.5 * 2 - 0.1 * t ** 7 + 0.05 * bump(a, 0, 0.18) * bump(t, 0.45, 0.25)); };
  s.plate(f, m.stoneL, { skin: sk, trimPaint: m.gold, nu: 9, nv: 8, trim: 0.055, from: P(0, 0.4, 0), thick: 0.018, crease: 45, hatch: 0.1 });
  const o = { skin: sk, from: P(0, 0.4, 0), lift: 0.03 }; rift(s, f, [[0.66, 0.03], [0.57, 0.18], [0.66, 0.32], [0.54, 0.48], [0.6, 0.62], [0.53, 0.76]], 0.02, m.rift, o); rift(s, f, [[0.63, 0.3], [0.78, 0.4], [0.84, 0.54]], 0.012, m.rift, o); rift(s, f, [[0.55, 0.47], [0.38, 0.5], [0.3, 0.44]], 0.012, m.rift, o);
}
/** Schwarze Sonne: dunkle Scheibe, linksseitig von einer dicken Goldsichel gefasst, ungleiche Strahlen; ein Bruchstück treibt frei. */
function blackSun(s: Sculpt, m: Pal, c: V3) {
  const o = { skin: 'x_sun', noOcc: true } as const, r0 = 0.27, D = (a: number, r: number, z = 0): V3 => [Math.sin(a) * r, Math.cos(a) * r, z];
  s.at(c, [-0.2, 0, 0], 1, () => {
    s.at([0, 0, 0], [PI / 2, 0, 0], 1, () => s.loft([{ p: [0, -0.012, 0], r: r0 * 0.96 }, { p: [0, 0, 0], r: r0 }, { p: [0, 0.012, 0], r: r0 * 0.96 }], m.disc, { ...o, seg: 22, caps: true, crease: 30, hatch: 0.6 }));
    const a0 = -0.7, a1 = 3.5, w = (u: number) => 0.012 + 0.13 * Math.sin(u * PI) ** 0.8;
    for (const side of [1, -1] as const) s.plate((u, v) => { const a = lerp(a0, a1, u); return D(a, r0 - 0.02 + v * w(u), side * 0.012); }, m.gold, { ...o, nu: 15, nv: 1, trim: 0.16, side: (-side) as 1 | -1, thick: 0.016, hatch: 0 });
    for (const [a, l] of [[-0.35, 0.1], [0.15, 0.2], [0.6, 0.13], [1.05, 0.27], [1.5, 0.15], [1.95, 0.24], [2.45, 0.12], [2.95, 0.17]] as const) { const u = (a - a0) / (a1 - a0), r = r0 - 0.03 + w(u); s.horn([D(a, r), D(a + 0.03, r + l * 0.55), D(a, r + l)], 0.034, m.gold, { ...o, seg: 4, steps: 2, flat: 0.5 }); }
    for (const side of [1, -1] as const) s.plate((u, v) => { const p = D(lerp(-1.75, -1.15, u), r0 + 0.05 + v * 0.055 * (1 - 0.5 * Math.abs(u - 0.5)), side * 0.01); return [p[0] - 0.015, p[1] + 0.02, p[2]]; }, m.gold, { ...o, nu: 3, nv: 1, trim: 0.2, side: (-side) as 1 | -1, thick: 0.014 });
    s.horn([D(-1.4, 0.36), D(-1.42, 0.44), D(-1.4, 0.53)], 0.03, m.gold, { ...o, seg: 4, steps: 2, flat: 0.5 });
  });
}

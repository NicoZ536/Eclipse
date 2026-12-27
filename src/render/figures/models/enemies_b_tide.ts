/** Gezeitenpriester des versunkenen Königreichs: gebeugt unter einem Mantel aus Tang, Kalkmaske mit Meerlicht in den Schlitzen, zerbrochener Muschelfächer, Rippenstab mit pendelnder Flutlaterne. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint } from '../core/sculpt';
import type { FigureModel } from '../model';
import { arm, bone, cloth, glow, leather, metal, stone, torso } from '../parts/body';
import { cape, capeChains, skirtChains } from '../parts/gear';
import { about, bump, DARK, hand, lerp, PI, ribbon, rift, robePanel, sleeve } from './enemies_b_bits';
import { grip } from './grip';

type Pal = Record<'deep' | 'deepD' | 'kelp' | 'kelpL' | 'lime' | 'limeL' | 'verd' | 'coral' | 'flesh' | 'rib' | 'sea', Paint>;

export function tidePriest(detail: number): FigureModel {
  const rig = bipedRig(body({ shW: 0.2, hipW: 0.1, head: 0.25, neckH: 0.23, legU: 0.44, legL: 0.43, spine: 0.14, chest: 0.18 })), hip = rig.body.hipH, sh = rig.at('armL')[1];
  const R = { y0: hip + 0.05, y1: 0.03, r0: [0.14, 0.12] as [number, number], r1: [0.35, 0.36] as [number, number], n: 7, segs: 3 }, rn = skirtChains(rig, { ...R, stiff: 0.07 });
  const cs = { y0: sh + 0.04, y1: 0.14, w0: 0.24, w1: 0.46, z0: -0.17, z1: -0.36, cols: 3, segs: 3 }, cn = capeChains(rig, { ...cs, stiff: 0.02, gravity: 9 });
  const g = rig.at('wpnR'), lan: V3[] = [[g[0] - 0.33, g[1], g[2] + 0.96], [g[0] - 0.33, g[1], g[2] + 0.83], [g[0] - 0.33, g[1], g[2] + 0.66]]; rig.chain('lan', 'wpnR', lan, { stiff: 0.05, gravity: 14, drag: 5, collide: false });
  for (let i = 0; i < 3; i++) rig.bone('x_drop' + i, 'wpnR', lan[1]!);
  const raw = { raw: true, noise: 0.3 }, s = new Sculpt(rig, detail), m: Pal = {
    deep: cloth('#557f9c', '#3c5a78', raw), deepD: cloth('#44627e', '#334a64', raw), kelp: cloth('#5e7058', '#748664', raw), kelpL: cloth('#8c9e74', '#6c7e5a', raw), lime: stone('#f0d6bc', '#cba48c', { ...raw, stipple: false }), limeL: stone('#fff2dc', undefined, { raw: true, stipple: false }),
    verd: metal('#7cc0a4', '#4c8a78', { ...raw, metal: 0.35 }), coral: stone('#e09c86', '#f6d2ba', raw), flesh: leather('#9ab8ae', '#6f9490', raw), rib: bone('#efe4c4', '#c2b28c', raw), sea: glow('#3fb4e6', 0.8) };
  torso(s, m.deep, { waist: 0.96 });
  s.both((sd) => { arm(s, m.deepD, { r: 1.05, to: 0.7 }); sleeve(s, m.deep, { r0: 0.07, r1: 0.15, drop: 0.3, len: 0.25, nu: 12, nv: 4, wear: 0.3 }); hand(s, m.flesh, { k: 1.08, fat: 1, open: sd > 0, claw: m.lime, clawLen: 0.04 }); });
  // Gewand: petrolblaue Unterlage, zwei ungleiche Überwürfe, Kalkstola mit Gezeitenmarken
  robePanel(s, rn, R, m.deep, { a0: 0, a1: 2 * PI, nu: 20, nv: 5, foldN: 9, folds: 1.6, wear: 0.12 });
  robePanel(s, rn, R, m.deepD, { a0: 0.42, a1: 1.7, v1: 0.72, off: 0.1, nu: 6, nv: 4, foldN: 2.4, folds: 1.3, hem: m.verd, wear: 0.15 });
  robePanel(s, rn, R, m.deepD, { a0: -0.5, a1: -2.0, v1: 0.9, off: 0.1, nu: 6, nv: 4, foldN: 2.4, folds: 1.3, hem: m.verd, wear: 0.15 });
  const front = robePanel(s, rn, R, m.lime, { a0: -0.26, a1: 0.24, v1: 0.8, off: 0.15, nu: 4, nv: 5, folds: 0.4, point: 0.16, edge: m.verd });
  for (const v of [0.3, 0.52, 0.74]) { const q: V3[] = [0.14, 0.32, 0.5, 0.68, 0.86].map((u, i) => { const p = front(u, v + (i % 2 ? 0.02 : -0.012)); return [p[0], p[1], p[2] + 0.014]; }); s.tube(q, 0.011, m.deepD, { skin: [rn[0]! + 0, rn[0]! + 1, rn[0]! + 2], seg: 4, steps: 5, noOcc: true }); } // Wellenlinien
  for (const [y, p] of [[hip + 0.07, m.kelpL], [hip + 0.11, m.verd]] as const) s.loft([{ p: [0, y - 0.022, 0], r: [0.13, 0.112] }, { p: [0, y, 0], r: [0.155, 0.135] }, { p: [0, y + 0.022, 0], r: [0.13, 0.112] }], p, { skin: ['hips', 'spine'], seg: 12, flat: true });
  mantle(s, m, cn, cs, sh); const hd = rig.at('head'); about(s, [0, hd[1] - 0.05, -0.05], 1.22, () => mask(s, m)); fan(s, m); staff(s, m, lan);
  const dr = [0, 1, 2].map((i) => rig.id('x_drop' + i)), wp = rig.id('wpnR');
  return {
    key: 'tide_priest', geometry: s.finish(), rig, style: 'staff', height: 1.95, size: 0.95, bound: 1.9, dissolve: '#4fb0cc', tip: [-0.33, 0, 0.66], opts: { wide: 0.0, reach: 1.12 }, gait: { swing: 0.25, swingR: 0.12, sway: 0.8, bob: 0.6, stride: 0.8, lift: 0.7, limp: 0.2 },
    stance: { hip: [0, -0.05, -0.03], hipR: [0.12, -0.08, 0], spine: [0.26, 0.03, 0.03], chest: [0.24, 0.05, 0.04], head: [-0.64, 0, -0.08], R: [-0.36, -0.3, 0.62], dR: [-0.02, 0.86, -0.42], L: [0.22, -0.62, 0.5] },
    // Tropfen lösen sich beim Zaubern aus der Laterne und kreisen; sonst ruhen sie darin
    extra: (c) => {
      const on = c.clip.startsWith('cast') || c.clip === 'channel' || c.clip === 'summon' ? Math.min(1, c.u * 1.4) * (c.u > 2.3 ? (3 - c.u) / 0.7 : 1) : 0, w = c.S.p[wp]!, q = c.S.q[wp]!;
      for (let i = 0; i < 3; i++) { const b = dr[i]!, p = c.S.p[b]!; if (on < 0.02) { c.S.s[b] = 0.001; continue; } const a = c.t * 4.5 + i * 2.094, r = 0.24 * on; p.set(-0.33, 0, 0.72).applyQuaternion(q); p.x += w.x + Math.cos(a) * r; p.y += w.y + 0.07 * Math.sin(a * 2 + i); p.z += w.z + Math.sin(a) * r; c.S.s[b] = on; }
    },
  };
}
/** Tangmantel: zottiger Buckel über den Schultern, lange Bahnen bis zum Boden. */
function mantle(s: Sculpt, m: Pal, cn: string[], cs: { y0: number; y1: number; w0: number; w1: number; z0: number; z1: number }, sh: number) {
  cape(s, cn, m.kelp, { ...cs, wear: 0.42, folds: 2.1, nu: 15, nv: 6, wrap: 0.2 });
  const tier = (y0: number, dy: number, r0: number, r1: number, n: number, wear: number, p: Paint, a0: number, a1: number, sd: number) => {
    const w = (u: number, v: number) => 0.5 + 0.5 * Math.sin(u * PI * n + v * 1.3 + sd);
    s.cloth((u, v) => { const a = lerp(a0, a1, u), q = lerp(r0, r1, v ** 0.75) * (1 + 0.13 * w(u, v) * v), c = Math.cos(a); return [Math.sin(a) * q * 1.05, y0 - dy * v ** 1.7 + 0.02 * Math.sin(a * 3 + sd), -0.045 + c * q * (c > 0 ? 0.62 : 0.86)]; }, p, { skin: ['chest', 'neck', 'shL', 'shR', 'armL', 'armR'], nu: n, nv: 4, from: [0, y0 - dy, 0], thick: 0.018, crease: 60, wear, hatch: 0.05, shade: (u, v) => 0.68 + 0.5 * w(u, v) + 0.1 * v });
  };
  tier(sh + 0.09, 0.42, 0.09, 0.34, 21, 0.5, m.kelp, 0.35, 2 * PI - 0.35, 0); tier(sh + 0.13, 0.26, 0.08, 0.25, 17, 0.45, m.kelpL, 0.2, 2 * PI - 0.5, 2);
  // einzelne lange Wedel, links dichter
  for (const [a, l, w, k] of [[0.75, 0.62, 0.06, 0], [1.25, 0.78, 0.07, 1], [-0.8, 0.5, 0.05, 1], [2.1, 0.7, 0.07, 0], [-2.2, 0.8, 0.07, 1]] as const) { const x = Math.sin(a), z = Math.cos(a); ribbon(s, [[x * 0.22, sh + 0.03, z * 0.17 - 0.03], [x * 0.33, sh - l * 0.35, z * 0.27 - 0.02], [x * 0.36, sh - l * 0.7, z * 0.31], [x * 0.34, sh - l, z * 0.33]], w, k ? m.kelpL : m.kelp, { skin: ['chest', 'spine', 'hips'], nv: 6, wear: 0.25, wave: 0.35, side: [z, 0, -x], from: [0, sh - 0.4, 0] }); }
}
/** Kalkmaske eines Heiligen: Spitzbogen über der Stirn, tiefe Augenschlitze, Nasengrat, Jochbeine, spitzes Kinn; rechts oben ausgebrochen, darunter Tangbart. */
function mask(s: Sculpt, m: Pal) {
  const H = s.rig.body.head, h = s.rig.at('head'), P = (x: number, y: number, z: number): V3 => [x * H, h[1] + y * H, h[2] + z * H], sk = 'head';
  s.loft([{ p: P(0, -0.3, -0.05), r: 0.27 * H }, { p: P(0, 0.12, -0.02), r: [0.36 * H, 0.36 * H] }, { p: P(0, 0.5, -0.02), r: [0.43 * H, 0.42 * H] }, { p: P(0, 0.85, -0.05), r: [0.36 * H, 0.4 * H] }, { p: P(0, 1.06, -0.08), r: [0.1 * H, 0.12 * H] }], m.deepD, { skin: [sk, 'neck'], seg: 10, flat: true, caps: true, hatch: 0.1 });
  const f = (u: number, v: number): V3 => {
    const t = 1 - v, gap = 0.75 * bump(t, 0.78, 0.13) + 0.09 * Math.sin(t * 23), a = lerp(-1.3, 1.3, u) + gap * (1 - u) ** 2.5, x = Math.abs(a); // links voller Rand, rechts oben Bruch
    const w = 0.07 + 0.4 * Math.sin(Math.min(1, 0.05 + t * 0.72) * PI) ** 0.9, eye = bump(x, 0.46, 0.27) * bump(t, 0.5, 0.075), brow = bump(x, 0.45, 0.4) * bump(t, 0.6, 0.05), nose = bump(a, 0, 0.17) * bump(t, 0.43, 0.13), cheek = bump(x, 0.75, 0.3) * bump(t, 0.38, 0.09), hollow = bump(x, 0.6, 0.25) * bump(t, 0.24, 0.08), lip = bump(a, 0, 0.26) * (bump(t, 0.21, 0.025) + bump(t, 0.145, 0.025));
    const y = -0.3 + 1.48 * t - 0.3 * x ** 1.25 * t ** 3 + 0.1 * x * (1 - t) ** 3; // oben Spitzbogen, unten Kinn
    return P(Math.sin(a) * w * 1.04, y, 0.12 + Math.cos(a) * (0.3 + 0.09 * Math.sin((0.1 + t * 0.7) * PI)) - 0.1 * t * t - 0.2 * t ** 7 - 0.17 * eye + 0.07 * brow + 0.21 * nose + 0.1 * cheek - 0.06 * hollow + 0.05 * lip + 0.05 * bump(t, 0.05, 0.1)); };
  s.plate(f, m.limeL, { skin: sk, trimPaint: m.lime, nu: 13, nv: 12, trim: 0.045, from: P(0, 0.4, 0), thick: 0.022, crease: 42, hatch: 0.2 });
  s.both(() => { // Augenschlitze: dunkle Höhle, darin schmal das Meerlicht
    const q = [0.16, 0.46, 0.78].map((a, i): V3 => { const p = f(0.5 + a / 2.6, 0.5 - 0.02 * i); return [p[0], p[1] - i * 0.003, p[2] + [0.026, 0.034, 0.024][i]!]; });
    s.tube(q, (t) => 0.034 * Math.sin((0.12 + t * 0.76) * PI), DARK, { skin: sk, seg: 5, steps: 4, noOcc: true }); s.tube(q.map((p) => [p[0], p[1] + 0.011, p[2] + 0.024] as V3), (t) => 0.0145 * Math.sin((0.15 + t * 0.7) * PI), m.sea, { skin: sk, seg: 5, steps: 4, noOcc: true });
  });
  rift(s, f, [[0.12, 0.3], [0.22, 0.36], [0.2, 0.46], [0.3, 0.6], [0.27, 0.7]], 0.008, DARK, { skin: sk, from: P(0, 0.4, 0), lift: 0.024 });
  for (const [x, l, k] of [[-0.24, 0.62, 0], [-0.08, 0.9, 1], [0.09, 0.74, 0], [0.24, 0.55, 1]] as const) ribbon(s, [P(x, -0.06, 0.32), P(x * 1.2, -0.08 - l * 0.5, 0.42), P(x, -0.08 - l, 0.36)], 0.034, k ? m.kelpL : m.kelp, { skin: ['head', 'neck'], nv: 4, wear: 0.2 });
}
/** Muschelfächer hinter dem Haupt: rechts ausgebrochen, links wächst bleiche Koralle durch den Bruch. */
function fan(s: Sculpt, m: Pal) {
  const H = s.rig.body.head, h = s.rig.at('head'), ribs = 7, a0 = -1.12, a1 = 1.5, r0 = 0.09;
  s.at([0, h[1] + 0.52 * H, h[2] - 0.34 * H], [-0.5, 0, -0.1], 1.5, () => { // übergroß: der helle Fächer ist das Zeichen des Heilers
    for (let i = 0; i < ribs; i++) { // jede Rippe ein eigenes, gewölbtes Blatt mit eigener Länge
      const c = lerp(a0, a1, (i + 0.5) / ribs), w = ((a1 - a0) / ribs) * 0.56, L = [0.24, 0.37, 0.43, 0.47, 0.46, 0.4, 0.31][i]!;
      s.plate((u, v) => { const x = u * 2 - 1, a = c + x * w * (0.75 + 0.25 * v), q = r0 + (L - r0) * v - 0.05 * x * x * v; return [Math.sin(a) * q, Math.cos(a) * q, 0.035 * (1 - x * x) + 0.05 * v * v + 0.004 * i]; }, i % 2 ? m.lime : m.limeL, { skin: 'head', trimPaint: m.verd, nu: 2, nv: 2, trim: 0.09, side: 1, thick: 0.016, inner: true, hatch: 0 });
    }
    for (const [pts, r] of [[[[-0.03, 0.0, 0.0], [-0.2, 0.05, 0.02], [-0.34, 0.13, 0.03], [-0.36, 0.3, 0.02], [-0.46, 0.42, 0]], 0.034], [[[-0.35, 0.16, 0.03], [-0.47, 0.18, 0.06], [-0.55, 0.28, 0.05]], 0.026], [[[-0.36, 0.27, 0.02], [-0.28, 0.36, 0.05], [-0.29, 0.46, 0.06]], 0.024]] as [V3[], number][]) s.tube(pts, (t) => r * (1 - 0.55 * t), m.coral, { skin: 'head', seg: 5, steps: 5 });
  });
}
/** Stab aus einer Walrippe; an der gebogenen Spitze pendelt die Laterne mit gefangener Flut. */
function staff(s: Sculpt, m: Pal, lan: V3[]) {
  grip(s, 'R', '#f0d6bc', { size: 1.4, wrist: 0.04 });
  s.weapon('R', (k) => {
    const o = { skin: k, noOcc: true } as const;
    s.tube([[0.02, -0.95, 0], [-0.015, -0.5, 0.01], [0, 0, 0], [-0.02, 0.5, -0.03], [0, 0.86, -0.02], [0.01, 1.09, 0.09], [0, 1.1, 0.24], [0, 0.98, 0.33]], (t) => 0.04 + 0.014 * bump(t, 0.72, 0.2) - 0.012 * Math.max(0, t - 0.85) * 5, m.rib, { ...o, seg: 6, steps: 16, hatch: 0.1 });
    for (const y of [-0.12, 0.14, 0.62]) s.loft([{ p: [-0.004, y - 0.035, -y * 0.03], r: 0.042 }, { p: [-0.004, y - 0.024, -y * 0.03], r: 0.056 }, { p: [-0.004, y + 0.024, -y * 0.03], r: 0.056 }, { p: [-0.004, y + 0.035, -y * 0.03], r: 0.042 }], m.verd, { ...o, seg: 7, caps: true });
    for (const [z, y] of [[0.03, 0.8], [-0.03, 0.72]] as const) s.horn([[z * 0.5, y, -0.04], [z * 2.4, y + 0.07, -0.1], [z * 3, y + 0.17, -0.11]], 0.02, m.coral, { ...o, seg: 5, steps: 3, tip: 0.3 });
    ribbon(s, [[0.0, 0.6, 0.03], [0.03, 0.42, 0.07], [0.02, 0.22, 0.05]], 0.04, m.kelpL, { skin: k, nv: 4, wear: 0.3 });
    // Laterne im Waffenrahmen: hängt an eigener Kette
    const z = 0.33, q = { skin: 'lan1', noOcc: true } as const, yb = lan[2]![2] - s.rig.at('wpnR')[2];
    s.tube([[0, 0.99, z], [0, yb + 0.12, z]], 0.018, m.verd, { ...o, skin: ['lan0', 'lan1'], seg: 4, steps: 2 });
    s.at([0, yb * -0.5, z * -0.5], [0, 0, 0], 1.5, () => {
    s.loft([{ p: [0, yb + 0.14, z], r: 0.016 }, { p: [0, yb + 0.105, z], r: 0.05 }, { p: [0, yb + 0.08, z], r: 0.088 }, { p: [0, yb + 0.07, z], r: 0.06 }], m.verd, { ...q, seg: 8, caps: true, crease: 30 });
    s.ball([0, yb, z], [0.078, 0.082, 0.078], m.sea, { ...q, seg: 9, rows: 6 });
    s.loft([{ p: [0, yb - 0.07, z], r: 0.05 }, { p: [0, yb - 0.085, z], r: 0.066 }, { p: [0, yb - 0.12, z], r: 0.03 }, { p: [0, yb - 0.17, z], r: 0.006 }], m.verd, { ...q, seg: 8, caps: true, crease: 30 });
    for (let i = 0; i < 4; i++) { const a = (i / 4) * 2 * PI + 0.4, c = Math.cos(a), d = Math.sin(a); s.tube([[c * 0.075, yb + 0.075, z + d * 0.075], [c * 0.093, yb, z + d * 0.093], [c * 0.056, yb - 0.08, z + d * 0.056]], 0.0095, m.verd, { ...q, seg: 4, steps: 3 }); } });
  });
  for (let i = 0; i < 3; i++) s.gem(s.rig.at('x_drop' + i), 0.026, 0.046, m.sea, { skin: 'x_drop' + i, noOcc: true, seg: 5, waist: 0.4 });
}

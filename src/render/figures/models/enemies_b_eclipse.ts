/** Eclipse-Akolyth der Zitadelle: schwebende Robe in Violettgrau mit einseitiger Schleppe, in zwei Hälften gebrochene Steinmaske, ungleiche Schulterschalen aus Palaststein, dahinter die geborstene schwarze Sonne; Magenta dringt aus allen Brüchen. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, curve, type Paint, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import { arm, armFrame, cloth, glow, leather, metal, stone, torso } from '../parts/body';
import { chainSkin, skirtChains } from '../parts/gear';
import { about, bump, hand, lerp, PI, rift, robePanel, sleeve } from './enemies_b_bits';

type Pal = Record<'robe' | 'dark' | 'stoneP' | 'stoneL' | 'gold' | 'disc' | 'rift' | 'pale', Paint>;
const SHARDS = 5;
export function eclipseAcolyte(detail: number): FigureModel {
  const rig = bipedRig(body({ shW: 0.195, hipW: 0.095, head: 0.25, neckH: 0.25, neck: 0.09, legU: 0.47, legL: 0.45, armU: 0.3, armL: 0.3 })), hip = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), H = rig.body.head;
  const R = { y0: hip + 0.06, y1: -0.06, r0: [0.125, 0.105] as [number, number], r1: [0.27, 0.3] as [number, number], n: 6, segs: 3 }, rn = skirtChains(rig, { ...R, stiff: 0.05, gravity: 5 });
  // Schleppe: zwei Ketten unter dem Gürtel, ziehen nach hinten links
  const T0: V3[][] = [[[-0.05, hip + 0.09, -0.115], [-0.06, 0.62, -0.24], [-0.02, 0.33, -0.46], [0.1, 0.1, -0.78]], [[0.11, hip + 0.09, -0.08], [0.24, 0.62, -0.2], [0.38, 0.33, -0.44], [0.56, 0.05, -0.9]]];
  T0.forEach((p, i) => rig.chain('train' + 'ab'[i], 'hips', p, { stiff: 0.03, gravity: 7, drag: 3, pad: 0.05, ...(i ? { side: 'traina' } : {}) }));
  const sun: V3 = [0.02, hd[1] + 0.42 * H, hd[2] - 0.23]; rig.bone('x_sun', 'chest', sun); for (let i = 0; i < SHARDS; i++) rig.bone('x_sh' + i, 'chest', [0, sh, 0]);
  const raw = { raw: true, noise: 0.25 }, s = new Sculpt(rig, detail), m: Pal = {
    robe: cloth('#cfc2dc', '#9c8cb2', raw), dark: cloth('#6e5290', '#4a366a', raw), stoneP: stone('#ece2dc', '#c0b2bc', { ...raw, stipple: false }), stoneL: stone('#fff8ec', '#e2d6d2', { raw: true, noise: 0.08, stipple: false }),
    gold: metal('#ecc05c', '#b98e3c', { ...raw, metal: 0.5 }), disc: cloth('#2c2140', '#3c2e54', { raw: true, noise: 0.1 }), rift: glow('#e04fd6', 0.8), pale: cloth('#efe6f2', '#c8b8d6', raw) }, T: Skin = ['hips', 'spine', 'chest'];
  torso(s, m.robe, { waist: 0.84, chest: 0.96, depth: 0.95 });
  s.both((sd) => { arm(s, m.dark, { r: 0.96, to: 0.75 }); sleeve(s, m.robe, { r0: 0.064, r1: sd > 0 ? 0.125 : 0.14, drop: sd > 0 ? 0.26 : 0.4, len: 0.26, hem: m.dark, nu: 12, nv: 4, wear: sd > 0 ? 0 : 0.2 }); hand(s, leather('#8d8492', '#6b6272', raw), { k: 1.05, fat: 0.9, open: true, claw: m.gold, clawLen: 0.06 }); });
  // Robe: dunkle Unterlage läuft in lange Fetzen aus, darüber zwei ungleiche Bahnen und eine bleiche Stola
  robePanel(s, rn, R, m.dark, { a0: 0, a1: 2 * PI, nu: 20, nv: 5, foldN: 7, folds: 1.2, wear: 0.42, bulge: -0.12 });
  for (const [a, w, l] of [[1.1, 0.62, 0.86], [-1.05, 0.55, 0.66], [2.55, 0.65, 0.72], [-2.45, 0.7, 0.95]] as const) robePanel(s, rn, R, m.robe, { a0: a - w, a1: a + w, v1: l, off: 0.09, flare: 0.05, nu: 5, nv: 4, folds: 0.6, foldN: 1.4, point: 0.24, hem: m.pale, bulge: -0.05 });
  robePanel(s, rn, R, m.stoneP, { a0: -0.34, a1: 0.2, v1: 0.82, off: 0.13, nu: 3, nv: 5, folds: 0.25, point: 0.2, edge: m.gold, bulge: -0.05 });
  const fold = (u: number, v: number) => Math.sin(u * 11 + v * 2), wide = { nu: 7, from: [0, hip, 0.2] as V3, thick: 0.014, crease: 65, shade: (u: number, v: number) => 1 + 0.28 * fold(u, v) - 0.1 * v };
  s.cloth((u, v) => { const a = curve(T0[0]!, v), b = curve(T0[1]!, v), y = lerp(a[1], b[1], u); return [lerp(a[0], b[0], u), y + 0.02 * Math.sin(u * PI), lerp(a[2], b[2], u) - 0.05 * Math.sin(u * PI) * (1 - v) + 0.045 * fold(u, v) * v]; }, m.robe, { ...wide, skin: chainSkin(rig, ['traina', 'trainb']), nv: 7, hem: m.pale, wear: 0.3 });
  // Rückenbahn vom linken Schulterblatt zum Gürtel, geht in die Schleppe über
  s.cloth((u, v) => [lerp(lerp(-0.07, -0.05, v), lerp(0.17, 0.12, v), u), lerp(sh + 0.03, hip + 0.06, v), lerp(-0.105, -0.12, v) - 0.05 * Math.sin(u * PI) - 0.03 * Math.sin(v * PI) + 0.012 * fold(u, 0)], m.robe, { ...wide, skin: T, nv: 3 });
  for (const [y, p, r] of [[hip + 0.075, m.gold, 1.04], [hip + 0.125, m.dark, 1]] as const) s.loft([{ p: [0, y - 0.026, 0], r: [0.115 * r, 0.098 * r] }, { p: [0, y, 0], r: [0.138 * r, 0.12 * r] }, { p: [0, y + 0.026, 0], r: [0.115 * r, 0.098 * r] }], p, { skin: ['hips', 'spine'], seg: 11, flat: true });
  chest(s, m, sh, T, hip); about(s, [0, hd[1] - 0.05, -0.05], 1.24, () => maskHead(s, m)); blackSun(s, m, sun);
  for (let i = 0; i < SHARDS; i++) { const k = [1.25, 0.8, 1.05, 0.7, 0.9][i]!; s.at(rig.at('x_sh' + i), [0.25, i * 1.3, 0.3 * (i % 2 ? 1 : -1)], 1, () => s.loft([{ p: [0, -0.16 * k, 0], r: 0.004 }, { p: [0.01, -0.03, 0], r: [0.046 * k, 0.026 * k] }, { p: [-0.008, 0.07 * k, 0], r: [0.036 * k, 0.022 * k] }, { p: [0.004, 0.13 * k, 0], r: 0.004 }], i === 1 || i === 3 ? m.rift : m.stoneL, { skin: 'x_sh' + i, seg: 4, caps: true, crease: 10, noOcc: true })); }
  const xs = rig.id('x_sun'), sh0 = rig.id('x_sh0'), chestB = 2;
  return {
    key: 'eclipse_acolyte', geometry: s.finish(), rig, style: 'float', height: 1.95, size: 0.96, bound: 1.8, dissolve: '#c25cff', opts: { hover: 0.1 }, wind: 1.4, tip: [0, -0.05, 0.12],
    stance: { hipR: [0.05, 0.12, 0], spine: [0.0, 0.04, 0.03], chest: [0.04, 0.05, 0.04], head: [-0.2, -0.1, -0.12], R: [-0.46, -0.62, 0.34], L: [0.36, -0.2, 0.62], fR: [0.03, 0, -0.05, 0.9], fL: [-0.03, 0, -0.12, 0.95] },
    // Sonne pendelt träge im Rücken, Splitter kreisen um die Brust und schließen sich beim Zaubern zum schnellen Ring
    extra: (c) => {
      const S = c.S, k = c.clip.startsWith('cast') || c.clip === 'channel' || c.clip === 'summon' || c.clip.startsWith('attack') ? Math.min(1, c.u) * (c.u > 2 ? 3 - c.u : 1) : 0, a = 0.1 * Math.sin(c.t * 0.6) + k * 1.1, q = S.q[xs]!, z = Math.sin(a / 2), w = Math.cos(a / 2), { x: x0, y: y0, z: z0, w: w0 } = q;
      q.set(x0 * w + y0 * z, y0 * w - x0 * z, z0 * w + w0 * z, w0 * w - z0 * z); S.s[xs]! *= 1 + 0.12 * k;
      for (let i = 0; i < SHARDS; i++) { const b = sh0 + i, o = c.t * 0.7 + k * c.u * 2.2 + (i / SHARDS) * 2 * PI, r = 0.54 - k * 0.12 + 0.05 * Math.sin(c.t * 1.3 + i * 2); S.p[b]!.set(Math.sin(o) * r, 0.02 + 0.16 * Math.sin(c.t * 1.1 + i * 1.9), Math.cos(o) * r * 0.85 + k * 0.14).applyQuaternion(S.q[chestB]!).add(S.p[chestB]!); }
    },
  };
}
type Surf = (u: number, v: number) => V3;
/** Brustplatte und Schultern aus Palaststein: links eine mächtige, aufschwingende Schale mit Lamellen, rechts nur ein abgebrochener Rest. */
function chest(s: Sculpt, m: Pal, sh: number, T: Skin, hip: number) {
  const front = (u: number, v: number): V3 => { const a = lerp(-0.95, 0.95, u), y = lerp(sh + 0.03, hip + 0.17 + 0.1 * Math.abs(a), v), t = (sh - y) / 0.3; return [Math.sin(a) * lerp(0.17, 0.125, t), y, 0.018 + Math.cos(a) * (0.11 + 0.035 * bump(t, 0.35, 0.35))]; };
  s.plate(front, m.stoneP, { skin: T, trimPaint: m.gold, nu: 6, nv: 4, trim: 0.07, from: [0, sh - 0.15, 0], thick: 0.02, crease: 25, ridge: (u) => 0.018 * bump(u, 0.5, 0.1) });
  const cr = { skin: T, from: [0, sh - 0.15, 0] as V3, lift: 0.042 }; rift(s, front, [[0.62, 0.02], [0.52, 0.2], [0.6, 0.36], [0.46, 0.56], [0.52, 0.8]], 0.02, m.rift, cr); rift(s, front, [[0.58, 0.32], [0.76, 0.42], [0.84, 0.36]], 0.012, m.rift, cr);
  // Schulterstücke aus gewölbten Steinschalen: a = Azimut um den Arm (0 außen, + vorn), v = vom Hals zum Rand; der Rand schwingt wie ein Gesims nach außen auf
  const sk: Skin = ['armL', 'shL'], shell = (o: { r: number; h: number; y: number; a0: number; a1: number; lip: number; peak: number; at: number; cut: (u: number) => number }): Surf => (u, v) => {
    const a = lerp(o.a0, o.a1, u), w = v * o.cut(u), e = lerp(1.5, -0.18, w), q = Math.cos(e) * o.r * (1 + o.lip * w ** 5), up = o.peak * bump(a, o.at, 0.62) * w ** 2.4;
    return [Math.cos(a) * (q + up * 0.8), o.y + Math.sin(e) * o.h + up, Math.sin(a) * q * 1.16];
  };
  const lame = (r: number, y: number, len: number, a0: number, a1: number, seed: number): Surf => (u, v) => { const a = lerp(a0, a1, u), q = r * (1 + 0.16 * v), nick = 0.018 * Math.sin(u * 11 + seed) * v; return [Math.cos(a) * q, y - v * len - 0.03 * Math.cos(a - 0.3) * v + nick, Math.sin(a) * q * 1.12]; };
  const low = stone('#a69da6', '#857b88', { raw: true, noise: 0.25, stipple: false }), st = { trimPaint: m.stoneP, from: [0, -0.02, 0] as V3, crease: 30, hatch: 0.9 };
  // beide Stücke sitzen nach außen versetzt und enden vor dem Hals, damit sie die Maske auch bei gehobenem Arm frei lassen
  armFrame(s, () => s.at([0.06, -0.01, 0.01], [0, 0, 0], 1, () => {
    // links: mächtige Schale mit hochgezogener Spitze, vorn ein Stück ausgebrochen, darunter zwei Lamellen
    const top = shell({ r: 0.165, h: 0.135, y: 0.03, a0: -1.9, a1: 1.85, lip: 0.26, peak: 0.075, at: -0.3, cut: (u) => 1 - 0.3 * bump(u, 0.8, 0.07) - 0.12 * bump(u, 0.68, 0.05) });
    s.plate(lame(0.112, -0.04, 0.135, -1.7, 1.75, 2), low, { ...st, skin: 'armL', nu: 6, nv: 1, trim: 0.13, thick: 0.014, from: [0, -0.12, 0] });
    s.plate(lame(0.132, 0.05, 0.145, -1.95, 1.9, 0), low, { ...st, skin: sk, nu: 7, nv: 1, trim: 0.13, thick: 0.016, from: [0, -0.06, 0] });
    s.plate(top, m.stoneP, { ...st, trimPaint: m.gold, skin: sk, nu: 9, nv: 4, trim: 0.05, thick: 0.02, ridge: (u) => 0.02 * bump(u, 0.43, 0.06) });
    const o = { skin: sk, from: [0, 0, 0] as V3, lift: 0.024 };
    rift(s, top, [[0.79, 0.98], [0.72, 0.74], [0.77, 0.5], [0.64, 0.3], [0.67, 0.1]], 0.02, m.rift, o); rift(s, top, [[0.7, 0.42], [0.55, 0.52], [0.5, 0.7]], 0.011, m.rift, o);
  }));
  // rechts nur eine kleine, hinten weggebrochene Schale mit einer Lamelle
  s.right(() => armFrame(s, () => s.at([0.035, -0.005, 0], [0, 0, 0], 1, () => {
    const top = shell({ r: 0.128, h: 0.105, y: 0.025, a0: -1.8, a1: 1.7, lip: 0.24, peak: 0.05, at: 0.5, cut: (u) => 0.62 + 0.38 * Math.min(1, Math.max(0, (u - 0.22) * 4)) });
    s.plate(lame(0.102, 0.05, 0.14, -1.2, 1.8, 4), low, { ...st, skin: sk, nu: 5, nv: 1, trim: 0.14, thick: 0.014, from: [0, -0.06, 0] });
    s.plate(top, m.stoneP, { ...st, trimPaint: m.stoneL, skin: sk, nu: 8, nv: 4, trim: 0.07, thick: 0.018, ridge: (u) => 0.014 * bump(u, 0.6, 0.07) });
  })));
  // offener Stehkragen
  const n = s.rig.at('neck'); s.plate((u, v) => { const a = lerp(0.6, 2 * PI - 0.6, u), r = lerp(0.085, 0.14, v), bk = (1 - Math.cos(a)) / 2; return [Math.sin(a) * r * 1.1, n[1] - 0.02 + v * (0.1 + 0.1 * bk), n[2] + Math.cos(a) * r]; }, m.dark, { skin: ['neck', 'chest'], trimPaint: m.robe, nu: 9, nv: 1, trim: 0.09, from: [0, n[1] + 0.05, n[2]], thick: 0.01, inner: true, hatch: 0 });
}
/** Maske ohne Gesicht: Steinoval, vom Scheitel bis zum Kinn in zwei Hälften gebrochen; die rechte ist abgesackt, dazwischen steht Magenta. Flache Höhlen deuten Augen nur an. */
function maskHead(s: Sculpt, m: Pal) {
  const H = s.rig.body.head, h = s.rig.at('head'), P = (x: number, y: number, z: number): V3 => [x * H, h[1] + y * H, h[2] + z * H], sk = 'head';
  s.loft([{ p: P(0, -0.35, -0.04), r: 0.25 * H }, { p: P(0, 0.0, -0.03), r: [0.29 * H, 0.3 * H] }, { p: P(0, 0.35, -0.03), r: [0.38 * H, 0.38 * H] }, { p: P(0, 0.68, -0.05), r: [0.4 * H, 0.42 * H] }, { p: P(0, 0.95, -0.1), r: [0.26 * H, 0.32 * H] }, { p: P(0, 1.08, -0.14), r: [0.07 * H, 0.1 * H] }], m.dark, { skin: [sk, 'neck'], seg: 10, flat: true, caps: true, hatch: 0.1 });
  // Bruchkante als Azimut über der Höhe t (0 Kinn, 1 Scheitel)
  const seam = (t: number) => { const z = [-0.1, 0.06, -0.12, 0.14, -0.04, 0.2, 0.06, 0.3], q = Math.min(6.999, t * 7), i = Math.floor(q); return lerp(z[i]!, z[i + 1]!, q - i); };
  const f = (a: number, t: number): V3 => { const x = Math.abs(a), w = 0.12 + 0.34 * Math.sin(Math.min(1, 0.08 + t * 0.8) * PI) ** 0.9, eye = bump(x, 0.5, 0.3) * bump(t, 0.52, 0.1), brow = bump(x, 0.45, 0.5) * bump(t, 0.64, 0.05), cheek = bump(x, 0.75, 0.3) * bump(t, 0.4, 0.09), hollow = bump(x, 0.65, 0.3) * bump(t, 0.24, 0.1);
    return P(Math.sin(a) * w, -0.28 + 1.5 * t - 0.12 * x ** 1.3 * t ** 3, 0.12 + Math.cos(a) * (0.32 + 0.1 * Math.sin((0.12 + t * 0.7) * PI)) - 0.24 * Math.max(0, t - 0.55) ** 1.5 * 2 - 0.12 * t ** 7 + 0.12 * bump(a, 0, 0.2) * bump(t, 0.42, 0.22) - 0.13 * eye + 0.06 * brow + 0.05 * cheek - 0.05 * hollow); };
  for (const sg of [1, -1]) s.plate((u, v) => { const t = lerp(sg > 0 ? 1 : 0.93, 0, v), e = seam(t) + sg * 0.085, p = f(lerp(e, sg * 1.34, u), t); return sg > 0 ? p : [p[0] - 0.006, p[1] - 0.018 - 0.01 * t, p[2] - 0.012 + 0.012 * t]; }, m.stoneL, { skin: sk, trimPaint: m.stoneP, nu: 6, nv: 9, trim: 0.06, from: P(0, 0.4, 0), thick: 0.024, crease: 36, hatch: 0.1 });
  // Leuchtband unter der Fuge
  const g = (u: number, v: number): V3 => f(lerp(-1.34, 1.34, u), 1 - v), o = { skin: sk, from: P(0, 0.4, 0), lift: 0.008 }, at = (t: number): [number, number] => [0.5 + seam(t) / 2.68, 1 - t];
  rift(s, g, [1, 0.86, 0.714, 0.571, 0.429, 0.286, 0.143, 0].map(at), 0.05, m.rift, o);
  rift(s, g, [[0.62, 0.3], [0.76, 0.37], [0.8, 0.5], [0.9, 0.56]], 0.011, m.rift, { ...o, lift: 0.032 });
}
/** Geborstene schwarze Sonne: gestufte Scheibe mit ausgebrochenem Segment und unruhigem Rand, Glutrisse auf beiden Seiten, links eine schmale Goldsichel; der Splitter treibt frei. */
function blackSun(s: Sculpt, m: Pal, c: V3) {
  const o = { skin: 'x_sun', noOcc: true } as const, r0 = 0.29, D = (a: number, r: number, z = 0): V3 => [Math.sin(a) * r, Math.cos(a) * r, z], rim = (a: number) => r0 * (1 + 0.035 * Math.sin(a * 5 + 1) + 0.035 * Math.sin(a * 11));
  s.at(c, [-0.3, 0, 0], 1.42, () => { // übergroß: die schwarze Sonne ist sein Umriss
    // Winkel im Uhrzeigersinn ab oben; die Lücke liegt rechts oben (−X)
    const b0 = -0.55, b1 = 2 * PI - 1.5, disc = (sd: number) => (u: number, v: number): V3 => { const a = lerp(b0, b1, u), q = lerp(0.03 + 0.05 * Math.sin(u * 7) ** 2, 1, v); return D(a, rim(a) * q, sd * (0.006 + 0.014 * (q < 0.72 ? 1 : 0) + 0.004 * Math.sin(a * 3))); };
    for (const sd of [1, -1]) {
      s.plate(disc(sd), m.disc, { ...o, nu: 18, nv: 3, trim: 0.035, trimPaint: m.dark, from: [0, 0, -sd], thick: 0.012, crease: 20, hatch: 0 });
      // Risse laufen von der Mitte zum Rand
      const k = { skin: 'x_sun', from: [0, 0, -sd] as V3, lift: 0.02 }; for (const [l, w] of [[[[0.36, 0.02], [0.42, 0.3], [0.37, 0.52], [0.43, 0.76], [0.4, 1]], 0.021], [[[0.4, 0.36], [0.5, 0.5], [0.53, 0.74], [0.6, 0.98]], 0.015], [[[0.78, 0.04], [0.73, 0.35], [0.79, 0.6], [0.75, 0.96]], 0.019], [[[0.1, 0.05], [0.14, 0.4], [0.1, 0.66], [0.13, 0.97]], 0.016]] as [[number, number][], number][]) rift(s, disc(sd), l, w, m.rift, k);
    }
    for (const a of [b0 - 0.02, b1 + 0.02]) s.tube([0.12, 0.4, 0.7, 0.97].map((q, i) => D(a + (i % 2 ? 0.04 : -0.03), rim(a) * q)), 0.013, m.rift, { ...o, seg: 4, steps: 5 }); // glühende Bruchkanten
    // Splitter aus der Lücke, nach außen getrieben
    const chip = (sd: number) => (u: number, v: number): V3 => { const a = lerp(-1.35, -0.7, u), q = lerp(0.34 + 0.12 * Math.sin(u * 5), 1.02 + 0.06 * Math.sin(u * 9), v), p = D(a, r0 * q, sd * 0.012); return [p[0] - 0.075, p[1] + 0.065, p[2] - 0.03]; };
    for (const sd of [1, -1]) { s.plate(chip(sd), m.disc, { ...o, nu: 3, nv: 2, trim: 0.12, trimPaint: m.dark, from: [-0.25, 0.2, -sd], thick: 0.012, crease: 20, hatch: 0 }); rift(s, chip(sd), [[0.5, 0], [0.38, 0.35], [0.58, 0.65], [0.5, 1]], 0.014, m.rift, { skin: 'x_sun', from: [-0.25, 0.2, -sd], lift: 0.018 }); }
    // Goldsichel nur noch links, mit drei ungleichen Strahlen
    const a0 = 0.35, a1 = 2.75, w = (u: number) => 0.02 + 0.085 * Math.sin(u * PI) ** 0.8;
    for (const sd of [1, -1]) s.plate((u, v) => D(lerp(a0, a1, u), r0 - 0.012 + v * w(u), sd * 0.012), m.gold, { ...o, nu: 9, nv: 1, trim: 0.18, from: [0, 0, -sd], thick: 0.014, hatch: 0 });
    for (const [a, l] of [[0.55, 0.12], [0.98, 0.2], [1.42, 0.27], [1.88, 0.19], [2.35, 0.13]] as const) { const r = r0 - 0.03 + w((a - a0) / (a1 - a0)); s.horn([D(a, r), D(a + 0.03, r + l * 0.55), D(a, r + l)], 0.05, m.gold, { ...o, seg: 4, steps: 2, flat: 0.6 }); }
  });
}

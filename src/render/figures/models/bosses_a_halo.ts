/** Kopfzier des Ertrunkenen Orakels: Augenkranz um die große Perle, Korallenkrone, Flossen und Spiegelscherben. */
import type { Rig, V3 } from '../core/rig';
import { Sculpt, curve, noise3, type Paint, type Skin } from '../core/sculpt';
import { bone, cloth, glow, leather, metal, skin } from '../parts/body';
import { add, lerp, slab, twinSheet, type Station } from './bosses_a_kit';

const PI = Math.PI;
export const BRONZE: Paint = metal('#5a8c80', '#9cc4ae', { noise: 0.3, metal: 0.4, raw: true }), BRASS: Paint = metal('#b89a58', '#e4cc90', { noise: 0.2, metal: 0.45, raw: true }), CORAL: Paint = leather('#cf8474', '#f4c8b0', { noise: 0.2, raw: true }), PEARL: Paint = bone('#efe9da', '#c9cdc8', { noise: 0.04, ao: false }), DARK: Paint = { c: '#17162a', noise: 0, ao: false };
export const PETROL: Paint = cloth('#3c6f80', '#6aa39c', { noise: 0.2, raw: true }), CHALK: Paint = cloth('#f0e8d2', '#b8c4b8', { noise: 0.2, raw: true });
const LID: Paint = skin('#dfd6bd', '#a4b4a4', { noise: 0.15, raw: true }), IRIS = glow('#5fa3cf', 0.45), LIGHT = glow('#e4f6ff', 1), AURA = glow('#8fcdf2', 0.75), FIN: Paint = cloth('#3f7e8c', '#c6dcc4', { noise: 0.2, raw: true }), SPINE: Paint = leather('#e2d2b4', '#e8a48e', { noise: 0.15, raw: true });
/** gezeichnete Iris der großen Perle */
const IRIS_GLOW = glow('#2f86c4', 0.55, '#6cc0ee'), PUPIL_RING: Paint = { c: '#1d2c4c', noise: 0, ao: false, raw: true };
export const FACETS = 6;

/** Mitte des Kranzes, Neigung nach hinten, Radius; darin schwebt die Perle: zusammen ein einziges großes Auge */
export const HALO: V3 = [0.02, 2.4, -0.24], TILT = -0.6, RAD = 0.58, PEARL_R = 0.145;
/** Lage der Kranzaugen (Winkel ab Scheitel) in der Reihenfolge, in der sie sich öffnen; der Kranz ist rechts unten zerbrochen */
export const EYES = [0, 0.68, -0.68, -1.34, 1.34, -2, 2.0];
export function onHalo(a: number, r: number, z = 0): V3 { const x = Math.sin(a) * r, y = Math.cos(a) * r, c = Math.cos(TILT), s = Math.sin(TILT); return [HALO[0] + x, HALO[1] + y * c - z * s, HALO[2] + y * s + z * c]; }

/** Mandelauge, Blick +Z: geschlossene Lider fest, der offene Augapfel sitzt am eigenen Knochen. */
export function eye(s: Sculpt, p: V3, rot: V3, k: number, frame: Skin, open: string) {
  s.at(p, rot, k, () => {
    for (const m of [1, -1]) { const lid: V3[] = [-1, -0.55, 0, 0.55, 1].map((x) => [x * 0.135, m * (0.062 * (1 - x * x * 0.92)), 0]); s.tube(lid, (t) => 0.012 + 0.014 * Math.sin(t * PI), m > 0 ? BRASS : BRONZE, { skin: frame, seg: 5, steps: 8, flat: 1.3 }); }
    s.ball([0, 0, 0], [0.115, 0.052, 0.024], LID, { skin: frame, seg: 9, rows: 4, noOcc: true });
    s.tube([[-0.1, 0.002, 0.012], [-0.04, -0.018, 0.024], [0.04, -0.018, 0.024], [0.1, 0.002, 0.012]], 0.005, DARK, { skin: frame, seg: 4, steps: 5, noOcc: true });
    s.ball([0, 0, 0], [0.112, 0.056, 0.036], PEARL, { skin: open, seg: 10, rows: 5, noOcc: true });
    s.ball([0, 0, 0.022], [0.054, 0.054, 0.022], IRIS, { skin: open, seg: 9, rows: 4, noOcc: true }); s.ball([0, 0, 0.038], [0.015, 0.04, 0.012], DARK, { skin: open, seg: 6, rows: 3, noOcc: true, line: false });
  });
}

export function halo(s: Sculpt, lite: boolean) {
  const sk = 'x_halo', a0 = -2.36, a1 = 1.72, N = 18;
  const band = (r: number, w: number, z: number, from: number, to: number): Station[] => Array.from({ length: N + 1 }, (_, i) => { const a = lerp(from, to, i / N), o = onHalo(a, r, z); return { p: o, side: add(onHalo(a, r + 1, z), o, -1), w: w * (1 + 0.12 * Math.sin(i * 2.3)), t: 0.02 }; });
  slab(s, band(RAD, 0.05, -0.02, a0, a1), BRONZE, { skin: sk, seg: 6, crease: 30 }); if (!lite) slab(s, band(RAD - 0.16, 0.013, -0.01, -2.1, 1.45), BRASS, { skin: sk, seg: 5, crease: 30, noOcc: true });
  EYES.forEach((a, i) => { if (a < 1.9) eye(s, onHalo(a, RAD, 0.012), [TILT, 0, -a], [1.62, 1.3, 1.36, 1.3, 1.2, 1.12][i]!, sk, `x_eye${i}`); });
  const lost = onHalo(2.06, RAD * 1.06, 0.05); eye(s, lost, [TILT, 0.25, -2.35], 1.05, sk, 'x_eye6'); // losgebrochenes Auge treibt neben der Bruchstelle
  for (let i = 0; i < 12; i++) { // Strahlen: lange Korallenspieße hinter den Lücken, kurze Messingwimpern hinter den Augen
    const gap = i % 2 === 0, a = -2.3 + i * 0.336 , l = gap ? 0.27 + 0.07 * noise3(i * 1.9, 2, 3) : 0.13, r = RAD + (gap ? 0.02 : 0.075); if (a > 1.8) continue;
    s.horn([onHalo(a, r, -0.02), onHalo(a + 0.035, r + l * 0.5, -0.02), onHalo(a - 0.015, r + l, -0.05)], gap ? 0.048 : 0.034, gap ? CORAL : BRASS, { skin: 'x_rays', seg: 5, steps: 4, flat: 0.7, taper: 1.6, noOcc: true });
    if (gap && !lite) s.horn([onHalo(a + 0.02, r + l * 0.35, -0.02), onHalo(a + 0.1, r + l * 0.55, -0.02), onHalo(a + 0.1, r + l * 0.82, -0.03)], 0.028, CORAL, { skin: 'x_rays', seg: 4, steps: 3, noOcc: true });
  }
  // die Perle: einzige große Lichtquelle, gefasst wie ein Auge. Alles sitzt am selben Knochen und folgt dem Betrachter.
  const c = s.rig.at('x_pearl'), R = PEARL_R, px = 'x_pearl'; s.ball(c, R, AURA, { skin: px, seg: 12, rows: 8, noOcc: true }); s.ball(add(c, [0, 0, 0.028]), R * 0.86, LIGHT, { skin: px, seg: 12, rows: 8, noOcc: true, line: false });
  const on = (x: number, y: number, k = 1.0): V3 => add(c, [x, y, 0.028 + Math.sqrt(Math.max(0.0004, (R * k) ** 2 - x * x - y * y)) * (k > 1.05 ? 1 : 0.94)]); // Punkt auf der Vorderseite
  const flat = (r0: number, r1: number, p: Paint, z: number) => { const part = s.begin({ skin: px, noOcc: true, line: false, crease: 60 }), n = s.seg(18, 10), v = (i: number, r: number) => { const a = (i / n) * 2 * PI, q = on(Math.sin(a) * r * 0.86, Math.cos(a) * r); return s.vert([q[0], q[1], q[2] + z], p, px, i / n, r / r1); }; for (let i = 0; i < n; i++) s.quad(v(i, r0), v(i, r1), v(i + 1, r1), v(i + 1, r0)); s.end(part); };
  flat(0.001, 0.082, PUPIL_RING, 0.006); flat(0.001, 0.072, IRIS_GLOW, 0.009);
  s.fine(() => { for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI + 0.2, r0 = 0.034 + 0.01 * (i % 2), r1 = 0.066; s.tube([on(Math.sin(a) * r0 * 0.86, Math.cos(a) * r0), on(Math.sin(a) * r1 * 0.86, Math.cos(a) * r1)].map((q) => add(q, [0, 0, 0.01])), (t) => 0.0052 * (1 - 0.6 * t), PUPIL_RING, { skin: px, seg: 3, steps: 1, noOcc: true, line: false }); } }); // Irisstrahlen
  s.ball(add(c, [0, 0, 0.028 + R * 0.93]), [0.023, 0.07, 0.022], DARK, { skin: px, seg: 6, rows: 6, noOcc: true, line: false });
  // Fassung: schwere Bronzelider, oben mit Messingwimpern, die Winkel laufen in Korallendorne aus
  for (const m of [1, -1] as const) {
    const lid = (x: number, k = 1): V3 => add(c, [x * 0.262, m * (0.176 * (1 - x * x * 0.94)) * k, 0.05 + 0.06 * (1 - x * x)]), P = [-1, -0.72, -0.38, 0, 0.38, 0.72, 1].map((x) => lid(x));
    s.tube(P, (t) => 0.014 + 0.024 * Math.sin(t * PI), m > 0 ? BRASS : BRONZE, { skin: px, seg: 6, steps: 12, flat: 1.25, crease: 32, noOcc: true });
    s.tube(P.map((q) => add(q, [0, -m * 0.026, -0.035])), (t) => 0.008 + 0.02 * Math.sin(t * PI), LID, { skin: px, seg: 5, steps: 10, noOcc: true });
    if (m > 0) for (let i = 0; i < (lite ? 3 : 5); i++) { const x = (i - (lite ? 1 : 2)) * (lite ? 0.5 : 0.32), q = lid(x); s.horn([q, add(q, [x * 0.05, 0.045, 0.01]), add(q, [x * 0.13, 0.1 - 0.05 * x * x, -0.01])], 0.02, BRASS, { skin: px, seg: 4, steps: 3, noOcc: true }); }
  }
  for (const m of [1, -1]) s.horn([add(c, [m * 0.24, 0, 0.05]), add(c, [m * 0.31, 0.012, 0.045]), add(c, [m * (m > 0 ? 0.42 : 0.37), 0.05, 0.02])], 0.042, CORAL, { skin: px, seg: 5, steps: 4, noOcc: true });
}

/** Zwei ungleiche Korallenäste wachsen aus dem Stirnreif und fassen die Perle ein */
export function crown(s: Sculpt, lite: boolean) {
  const h = s.rig.at('head'), H = s.rig.body.head, c = s.rig.at('x_pearl'), y = h[1] + H * 0.82;
  s.plate((u, v) => { const a = lerp(-2.4, 2.4, u); return [Math.sin(a) * 0.42 * H * (0.94 + 0.06 * v), h[1] + H * (0.94 - 0.13 * v), h[2] + Math.cos(a) * 0.44 * H * (0.94 + 0.06 * v)]; }, BRASS, { skin: 'head', nu: 12, nv: 1, trim: 0.2, from: [0, h[1] + H * 0.5, h[2]], thick: 0.012, noOcc: true });
  for (const [m, k] of [[1, 1], [-1, 0.72]] as const) {
    const P: V3[] = [[m * 0.07, y, h[2] + 0.03], [m * 0.17, y + 0.09, h[2] - 0.02], [m * (0.2 + 0.02 * k), y + 0.24 * k + 0.02, c[2] + 0.06], [m * 0.13, y + 0.42 * k + 0.02, c[2] + 0.03]]; s.horn(P, 0.052, CORAL, { skin: 'head', seg: 6, steps: 9, taper: 2.2, ribs: 0.06, tip: 0.2 });
    const tw = m > 0 ? [[0.3, 0.09, 0.05, 0.05], [0.5, 0.12, 0.09, -0.02], [0.72, 0.09, 0.12, 0]] : [[0.32, 0.1, 0.04, -0.03], [0.6, 0.1, 0.1, 0.03]];
    for (const [t, x, dy, z] of tw as [number, number, number, number][]) { const b = curve(P, t); s.horn([b, add(b, [m * x * 0.75, dy * 0.35, z]), add(b, [m * x, dy, z * 1.4])], 0.034, CORAL, { skin: 'head', seg: 5, steps: 4, taper: 2.2, tip: 0.3, noOcc: true }); }
  }
  for (const [a, l] of [[-0.55, 0.09], [0.5, 0.13], [-1.6, 0.12], [1.75, 0.08]] as const) { if (lite) break; const b: V3 = [Math.sin(a) * 0.4 * H, y, h[2] + Math.cos(a) * 0.42 * H]; s.horn([b, add(b, [Math.sin(a) * 0.03, l * 0.55, Math.cos(a) * 0.03]), add(b, [Math.sin(a) * 0.035 + 0.012, l, Math.cos(a) * 0.02])], 0.03, CORAL, { skin: 'head', seg: 5, steps: 4, taper: 2, tip: 0.35, noOcc: true }); }
}

/** Ansatz und Spitzen der Flossenstrahlen (links), gespreizt gezeichnet; in Phase 1 falten die Knochen sie ein */
export const FIN_AT: V3 = [0.1, 1.47, -0.15];
const TIPS: V3[] = [[0.6, 0.78, -0.62], [1.14, 0.56, -0.5], [1.42, 0.12, -0.34], [1.3, -0.36, -0.18], [0.86, -0.72, -0.1]];
export function fins(s: Sculpt, lite: boolean) {
  s.both((sd) => {
    const n = TIPS.length - 1, sk = 'x_finL', ray = (i: number): V3[] => { const t = TIPS[i]!, L = sd > 0 ? 1 : 0.92 - 0.06 * (i % 2); return [FIN_AT, add(FIN_AT, [t[0] * 0.5, t[1] * 0.5 + 0.09, t[2] * 0.6], L), add(FIN_AT, t, L)]; }, R = TIPS.map((_, i) => ray(i));
    const fn = (u: number, v: number): V3 => { const f = Math.min(n - 1e-6, u * n), i = Math.floor(f), k = f - i, r = v * (1 - 0.3 * Math.sin(k * PI) ** 0.8), a = curve(R[i]!, r), b = curve(R[i + 1]!, r); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k) - 0.05 * Math.sin(k * PI) * v]; };
    twinSheet(s, fn, FIN, { skin: sk, nu: lite ? 8 : 16, nv: 6, border: CORAL, shade: (u, v) => 0.98 + 0.24 * Math.cos(u * n * 2 * PI) + 0.12 * v });
    R.forEach((r) => s.horn([...r, add(r[2]!, add(r[2]!, r[1]!, -1), 0.14)], 0.046, SPINE, { skin: sk, seg: 5, steps: 7, taper: 1.3, noOcc: true }));
    const o = fn(0.5, 0.66); for (const back of lite ? [0] : [0, 1]) s.at(add(o, [0, 0, back ? -0.03 : 0.025]), back ? [0.25, PI + 0.25, -0.1] : [-0.25, 0.25, 0.1], 1.15, () => { // Augenfleck vorn und hinten
      s.ball([0, 0, 0], [0.11, 0.085, 0.02], BRASS, { skin: sk, seg: 10, rows: 4, noOcc: true }); s.ball([0, 0, 0.012], [0.082, 0.062, 0.02], PEARL, { skin: sk, seg: 9, rows: 4, noOcc: true }); s.ball([0, 0, 0.026], [0.042, 0.042, 0.014], IRIS, { skin: sk, seg: 8, rows: 3, noOcc: true }); s.ball([0, 0, 0.037], [0.013, 0.03, 0.008], DARK, { skin: sk, seg: 5, rows: 3, noOcc: true, line: false }); });
  });
}

/** Spiegelscherben: unregelmäßige, flach geschliffene Platten mit hellem Bruchrand und Sprung */
export function shards(s: Sculpt) {
  const mirror = metal('#dfe7e8', '#8fabba', { noise: 0.05, ao: false }), rim = glow('#9cd0ee', 0.5), N = 7;
  for (let i = 0; i < FACETS; i++) {
    const n = `x_shard${i}`, c = s.rig.at(n), k = [1.95, 1.7, 1.45, 1.8, 1.55, 1.4][i]!, edge = (j: number, m: number, z: number): V3 => { const a = (j / N) * 2 * PI, f = (0.55 + 0.85 * noise3(Math.cos(a) * 1.4 + i * 3.1, Math.sin(a) * 1.4, i * 2.7)) * k * m; return add(c, [Math.cos(a) * 0.1 * f, Math.sin(a) * 0.17 * f, z]); };
    for (const z of [1, -1]) { // Facetten zur außermittigen Spitze, darum ein schmaler Leuchtrand
      const part = s.begin({ skin: n, crease: 6, noOcc: true }), o = add(c, [0.022 * k * (i % 2 ? 1 : -1), 0.035 * k, 0.026 * z]);
      for (let j = 0; j < N; j++) { const w = z > 0 ? [j, j + 1] : [j + 1, j], sh = 0.75 + 0.5 * noise3(j * 1.7, i * 2.3, z), v = (q: V3, u: number) => s.vert(q, mirror, n, u, u, sh, [q[0], q[1], 0.4 + j]); s.tri(v(o, 0.1), v(edge(w[0]!, 0.9, 0.01 * z), 0.9), v(edge(w[1]!, 0.9, 0.01 * z), 0.6)); const g = (j2: number, m: number, d: number) => s.vert(edge(j2, m, d), rim, n); s.quad(g(w[0]!, 0.9, 0.01 * z), g(w[0]!, 1, 0), g(w[1]!, 1, 0), g(w[1]!, 0.9, 0.01 * z)); }
      s.end(part);
    }
  }
}
/** Knochen der Kopfzier; vor dem Zeichnen anlegen */
export function haloBones(rig: Rig) {
  rig.bone('x_halo', 'chest', HALO); rig.bone('x_rays', 'x_halo', HALO); EYES.forEach((a, i) => rig.bone(`x_eye${i}`, 'x_halo', i === 6 ? onHalo(2.06, RAD * 1.06, 0.05) : onHalo(a, RAD, 0.012))); rig.bone('x_pearl', 'x_halo', onHalo(0, 0.0, 0.03));
  rig.bone('x_finL', 'chest', FIN_AT); rig.bone('x_finR', 'chest', [-FIN_AT[0], FIN_AT[1], FIN_AT[2]]);
}

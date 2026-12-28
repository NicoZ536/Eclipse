/** Bauteile der Amme: Glockenrock, Schürze, Schultertuch, Haube, Haar, Kinderdecke, Stab mit Laterne, Eis am Saum. */
import * as THREE from 'three';
import type { Rig, V3 } from '../core/rig';
import { HULL } from '../core/material';
import { curve, noise3, type Paint, type Sculpt, type Skin } from '../core/sculpt';
import { cloth, glow, leather, metal, stone } from '../parts/body';
import { chainSkin, starMark } from '../parts/gear';
import { blend, limbPaint, type FaceOpt } from '../parts/face';
import { add, bell } from './bosses_a_kit';
import { DARK, PI, hoop, lathe, lerp } from './npcs_parts';

type Weights = (string | number)[];
type SkinFn = (x: number, y: number, z: number, u: number, v: number) => Weights;
export const GOWN = cloth('#3c4f73', '#26324e', { noise: 0.16 }), BODICE = cloth('#4a5b7c', '#35425f', { noise: 0.16 }), LINEN = cloth('#e9e2cf', '#cfc5ad', { noise: 0.08, raw: true, glow: 0.16 }), WOOL = cloth('#86765e', '#665944', { noise: 0.26 }), STRIPE = cloth('#4c4038', '#3b312c', { noise: 0.2 }), OAT = cloth('#c3ab84', '#a48c66', { noise: 0.24 });
export const FUR = stone('#a9b3bf', '#7f8b9b', { noise: 0.35 }), SILVER: Paint = { c: '#b9c4d2', noise: 0.08 }, RIBBON = cloth('#5b7aa6', '#46618a', { noise: 0.1 }), HAIR = cloth('#eceae4', '#c9ccd0', { noise: 0.12, raw: true, glow: 0.2 }), QUILT = cloth('#dccb9a', '#c9b27c', { noise: 0.1, raw: true, glow: 0.2 }), SKY = cloth('#8aa9c8', '#6f8fb0', { noise: 0.12, raw: true }), IRON = metal('#5a5f6b', '#3b3f4b', { noise: 0.2 }), BRASS = metal('#a88a52', '#7a6238', { noise: 0.18 }), WOOD = leather('#6f5843', '#4d3c30', { noise: 0.3 }), SHOE = leather('#3a3236', '#29242a');
export const ICE: Paint = { c: '#9cc3da', c2: '#e2f1f6', noise: 0.08, raw: true, glow: 0.34 }, FIRE = glow('#ff9a34', 0.86, '#ffbe5c'), HEART = glow('#ffe3a4', 0.95, '#fff0cc'), PANE = glow('#ffae4a', 0.8, '#ffe0a0'), TONGUE = glow('#ff8a2a', 0.8, '#ffc25e');
export const FACE: FaceOpt = { tone: '#dcc8b8', deep: '#96786c', warm: '#cf9a84', iris: '#3f586e', jaw: 0.86, cheek: 1.45, gaunt: 0.12, age: 0.95, nose: [1.0, 1.05, 0.15], brow: cloth('#d8d6d0'), browW: 0.85, browTilt: -0.55, lips: '#b98d7e', smile: 0.85, lids: 0.35, lit: 1.36 };

// ---------------------------------------------------------------- Rock
/** Halbmesser der Glocke: schnell weit, dann fallend, am Saum ausgestellt */
const SPAN: [number, number][] = [[0, 0.165], [0.1, 0.27], [0.24, 0.385], [0.45, 0.45], [0.72, 0.525], [1, 0.645]];
const span = (v: number) => { let i = 0; while (i < SPAN.length - 2 && v > SPAN[i + 1]![0]) i++; const a = SPAN[i]!, b = SPAN[i + 1]!, k = (v - a[0]) / (b[0] - a[0]); return lerp(a[1], b[1], k); };
export const WAIST = 1.29, COLS = 9, SEGS = 4;
export const bellAt = (v: number, a: number, k = 1, out = 0): V3 => { const r = span(v) * k + out, z = Math.cos(a); return [Math.sin(a) * r, lerp(WAIST, 0.045, v), z * r * (z > 0 ? 0.92 : 1.02) - 0.13 * v * v * (0.55 - 0.45 * z)]; };
/** Jede Bahn hängt an einem eigenen Knochen am Bund: So breitet sich der Rock beim Knien und Sitzen aus, statt sich zu stauchen */
export function gownChains(rig: Rig): string[] {
  const out: string[] = []; for (let i = 0; i < COLS; i++) { const a = (i / COLS) * 2 * PI, n = 'gown' + String.fromCharCode(97 + i); rig.bone('x_rock' + i, 'hips', bellAt(0, a)); rig.chain(n, 'x_rock' + i, Array.from({ length: SEGS + 1 }, (_, k) => bellAt(k / SEGS, a)), { stiff: 0.13, gravity: 5.5, drag: 2.6, pad: 0.03, radial: [Math.sin(a), 0, Math.cos(a)], ...(i ? { side: out[i - 1]! } : {}) }); out.push(n); } return out;
}
/** Falten: breite Stege, schmale dunkle Täler, ungleich verteilt */
const pleat = (a: number, v: number) => Math.abs(Math.sin(a * 6.5 + 0.35 * Math.sin(a * 2 + 0.9) + 0.18 * v)) ** 0.75;
export function gown(s: Sculpt, names: string[]) {
  const raw = chainSkin(s.rig, names, true) as SkinFn, sk: SkinFn = (x, y, z, u, v) => { const l = raw(x, y, z, u, v); if (l[0] === 'x_rock0') l[0] = 'hips'; return l; }, wrap = (a: number) => (((a / (2 * PI)) % 1) + 1) % 1, on = (a: (u: number) => number, V: (v: number) => number): SkinFn => (x, y, z, u, v) => sk(x, y, z, wrap(a(u)), V(v)), full = (u: number) => u * 2 * PI;
  const fold = (a: number, v: number) => 1 + 0.13 * Math.min(1, v * 1.6) * pleat(a, v);
  s.cloth((u, v) => bellAt(v, full(u), fold(full(u), v)), GOWN, { skin: on(full, (v) => v), nu: 47, nv: 10, from: [0, 0.7, 0], thick: 0.012, crease: 75, hatch: 0.04, shade: (u, v) => 1.1 - 0.95 * Math.min(1, v * 1.6) * (1 - pleat(full(u), v)) });
  // Pelzwulst am Saum, darüber zwei Silberborten und gestickte Schneesterne
  const ring = Array.from({ length: 28 }, (_, i): V3 => bellAt(0.965, (i / 27) * 2 * PI, fold((i / 27) * 2 * PI, 0.965), 0.012));
  s.tube(ring, (t) => 0.05 * (0.82 + 0.42 * noise3(t * 31, 1.7, 4.2)), FUR, { skin: (x, y, z) => sk(x, y, z, wrap(Math.atan2(x, z + 0.08)), 0.97), seg: 5, steps: 47, caps: false, crease: 50 });
  const f = { fn: (u: number, v: number) => bellAt(v, full(u), fold(full(u), v)), skin: on(full, (v) => v) }, opt = { from: [0, 0.6, 0] as V3 };
  for (const [v, w] of [[0.79, 0.012], [0.885, 0.018]] as const) s.crack(f.fn, Array.from({ length: 53 }, (_, i) => [i / 52, v] as [number, number]), w, SILVER, { skin: f.skin, ...opt, even: true, lift: 0.024 });
  for (let i = 0; i < 9; i++) { const u = 0.13 + (i / 8) * 0.74; starMark(s, f, [[u, 0.835]], [0.03, 0.036], LINEN, { ...opt, w: 0.016, lift: 0.028 }); }
  // Schürze mit gebogtem Saum, rechts angesengt; Tasche mit einem geschnitzten Pferdchen
  const A = (u: number) => lerp(-0.66, 0.6, u), end = (u: number) => 0.74 - 0.09 * (2 * u - 1) ** 2 - 0.12 * bell(u, 0.2, 0.1), ap = (u: number, v: number): V3 => bellAt(lerp(0.0, end(u), v), A(u), 1.13 + 0.02 * (Math.sin(u * 15 + 0.4) * v), 0.026), as: SkinFn = (x, y, z, u, v) => sk(x, y, z, wrap(A(u)), v * end(u));
  s.cloth(ap, LINEN, { skin: as, nu: 20, nv: 8, ...opt, thick: 0.01, crease: 70, hem: OAT, hemW: 0.04, hatch: 0.03, shade: (u, v) => 1.04 + 0.22 * Math.sin(u * 15 + 0.4) * v - 0.5 * v ** 5 * bell(u, 0.2, 0.18) });
  const pk = (u: number, v: number): V3 => { const p = ap(lerp(0.6, 0.86, u), lerp(0.36, 0.58, v)), q = 0.016 / Math.hypot(p[0], p[2]); return [p[0] * (1 + q), p[1], p[2] * (1 + q)]; };
  s.cloth(pk, OAT, { skin: (x, y, z, u, v) => as(x, y, z, lerp(0.6, 0.86, u), lerp(0.36, 0.58, v)), nu: 4, nv: 3, ...opt, thick: 0.008, hem: LINEN, hatch: 1.4 });
  const h = pk(0.5, 0.02), hk = names[1]! + '1'; s.horn([[h[0], h[1] - 0.03, h[2]], [h[0] + 0.012, h[1] + 0.055, h[2] + 0.01], [h[0] + 0.03, h[1] + 0.09, h[2] + 0.045], [h[0] + 0.03, h[1] + 0.07, h[2] + 0.09]], 0.03, WOOD, { skin: hk, seg: 5, steps: 5, flat: 0.7, taper: 3, tip: 0.45, noOcc: true }); s.horn([[h[0] + 0.01, h[1] + 0.08, h[2] + 0.015], [h[0] + 0.012, h[1] + 0.125, h[2] + 0.005]], 0.012, WOOD, { skin: hk, seg: 4, steps: 2, noOcc: true });
  // Bund, Schleife hinten und die Fäustlinge des Kindes an einer Schnur
  s.loft([-0.035, -0.028, 0.03, 0.036].map((d, i) => ({ p: [0, WAIST + d, 0] as V3, r: (i % 3 ? [0.19, 0.162] : [0.165, 0.14]) as [number, number] })), LINEN, { skin: ['hips', 'spine'], seg: 18, flat: true, crease: 40 });
  for (const g of [1, -1]) { s.horn([[0, WAIST - 0.05, -0.2], [g * 0.1, WAIST - 0.01, -0.29], [g * 0.17, WAIST - 0.09, -0.3], [g * 0.02, WAIST - 0.08, -0.22]], 0.045, LINEN, { skin: 'hips', seg: 6, steps: 6, flat: 0.5, taper: 4, noOcc: true }); const p = [0.02, 0.2, 0.42].map((v) => bellAt(v * (g > 0 ? 1.2 : 0.95), PI + g * 0.14, 1.05, 0.03)); s.cloth((u, v) => add(curve(p, v), [(u - 0.5) * (0.05 + 0.06 * v), 0, -0.01 * Math.sin(u * 3)]), LINEN, { skin: (x, y, z, _u, v) => sk(x, y, z, 0.5 - g * 0.02, v * 0.42), nu: 3, nv: 5, from: [0, 0.8, 0], thick: 0.008 }); }
  const mit = (a: number, v: number) => { const p = bellAt(v, a, 1, 0.045), n = names[2]! + '1'; s.tube([bellAt(0.01, a - 0.05, 1, 0.03), bellAt(v * 0.6, a, 1, 0.045), p], 0.008, SKY, { skin: (x, y, z) => sk(x, y, z, wrap(a), (WAIST - y) / 1.245), seg: 4, steps: 5, noOcc: true }); s.ball([p[0], p[1] - 0.06, p[2]], [0.032, 0.05, 0.036], QUILT, { skin: n, seg: 7, rows: 5, noOcc: true }); s.ball([p[0], p[1] - 0.045, p[2] + 0.038], [0.015, 0.026, 0.015], QUILT, { skin: n, seg: 5, rows: 4, noOcc: true }); s.loft([-0.012, 0.012].map((d) => ({ p: [p[0], p[1] - 0.008 + d, p[2]] as V3, r: 0.034 })), SKY, { skin: n, seg: 7, caps: true, flat: true, noOcc: true }); }; mit(1.2, 0.17); mit(1.42, 0.25);
}

// ---------------------------------------------------------------- Schultertuch
export function shawl(s: Sculpt) {
  const top = s.rig.at('armL')[1], sk: Skin = ['chest', 'armL', 'armR', 'spine'];
  /** a ab vorn; hinten läuft das Tuch in eine Spitze, links hängt es tiefer */
  const drape = (y0: number, d: number, w: number, tip: number) => (u: number, v: number): V3 => { const a = lerp(0.0, 2 * PI + 0.16, u), f = 0.5 + 0.5 * Math.cos(a), b = 1 - f, sd = Math.sin(a), q = lerp(0.075, w, Math.sin(Math.min(1, v * 1.25) * PI * 0.5) ** 0.9) + 0.03 * v * v, wv = 0.012 * v * Math.sin(a * 11); return [sd * (q * 1.14 + wv), y0 - d * v * (0.92 + tip * b ** 5 + 0.22 * Math.max(0, sd)) - 0.1 * f * v + 0.075 * sd * sd * bell(v, 0.4, 0.4), Math.cos(a) * (q * (0.72 + 0.1 * f) + wv) - 0.012 + 0.055 * f * bell(v, 0.6, 0.5) + 0.016 * u]; };
  const big = drape(top + 0.075, 0.4, 0.365, 1.0), shade = (u: number, v: number) => 1.05 + 0.24 * Math.sin(u * 2 * PI * 11) * v;
  s.cloth(big, WOOL, { skin: sk, nu: 30, nv: 7, from: [0, top - 0.25, 0], thick: 0.016, crease: 70, hem: OAT, hemW: 0.09, hatch: 0.7, shade });
  s.crack(big, Array.from({ length: 41 }, (_, i) => [0.01 + (i / 40) * 0.98, 0.8] as [number, number]), 0.012, STRIPE, { skin: sk, from: [0, top - 0.25, 0], even: true, lift: 0.01 });
  // Fransen
  for (let i = 0; i < 26; i++) { const u = (i + 0.5) / 26, p = big(u, 0.985), q = 0.075 + 0.03 * noise3(i * 1.3, 2, 5), l = Math.hypot(p[0], p[2]) || 1; s.horn([p, [p[0] * (1 + 0.012 / l), p[1] - q * 0.5, p[2] * (1 + 0.012 / l)], [p[0] + 0.01 * Math.sin(i), p[1] - q, p[2]]], 0.015, i % 2 ? OAT : WOOL, { skin: sk, seg: 4, steps: 2, taper: 3, noOcc: true }); }
  s.cloth(drape(top + 0.1, 0.19, 0.265, 0.4), OAT, { skin: sk, nu: 26, nv: 3, from: [0, top - 0.1, 0], thick: 0.02, crease: 70, hem: STRIPE, hemW: 0.12, hatch: 0.7, shade: (u, v) => 1 + 0.16 * Math.sin(u * 2 * PI * 9 + 1) * v });
  // Knoten vor der Brust mit Silberbrosche: Sonnenscheibe
  const k: V3 = [0.012, top - 0.09, 0.225]; for (const g of [1, -1]) s.cloth((u, v) => [k[0] + g * (0.015 + 0.06 * v) + (u - 0.5) * (0.03 + 0.075 * v), k[1] - (0.2 + 0.05 * g) * v, k[2] + 0.02 + 0.035 * v + 0.01 * Math.sin(u * 5)], { ...OAT, ao: false }, { skin: ['chest', 'spine'], nu: 3, nv: 4, from: [0, k[1], 0], thick: 0.012, hem: STRIPE, hemW: 0.12, shade: (u) => 1 + 0.2 * Math.sin(u * 9) });
  s.ball(k, [0.04, 0.036, 0.03], OAT, { skin: 'chest', seg: 8, rows: 5 }); hoop(s, [k[0], k[1], k[2] + 0.03], 0.026, 0.008, SILVER, 'chest', { n: 12 }); s.ball([k[0], k[1], k[2] + 0.028], [0.02, 0.02, 0.01], DARK, { skin: 'chest', seg: 8, rows: 4, noOcc: true });
}

// ---------------------------------------------------------------- Haube und Haar
/** Rüschenhaube auf eigenem Knochen: Der Sturm reißt sie fort */
export function bonnet(s: Sculpt, sk: string) {
  const H = s.rig.body.head, c = s.rig.at('head'), cy = c[1] + H * 0.47, W = 2.25, from: V3 = [0, cy, c[2]];
  const cap = (u: number, v: number): V3 => { const a = lerp(-W, W, u), k = Math.sqrt(Math.max(0.0004, 1 - v ** 2.6)) * (1 + 0.15 * Math.sin(v * PI)), low = Math.max(0, -Math.cos(a)); return [Math.sin(a) * 0.46 * H * k, cy + Math.cos(a) * 0.61 * H * k + 0.07 * H * Math.sin(v * PI) - 0.05 * H * v + low * 0.1 * H * v, c[2] + lerp(0.2, -0.66, v) * H]; };
  s.cloth(cap, LINEN, { skin: sk, nu: 22, nv: 7, from, thick: 0.012, crease: 70, hatch: 0.02, shade: (u, v) => 1.05 + 0.3 * Math.sin(u * 46) * v ** 1.6 });
  // doppelte Rüsche, offen genug für den Blick von oben
  const frill = (r1: number, z1: number, n: number, ph: number) => (u: number, v: number): V3 => { const a = lerp(-W - 0.05, W + 0.05, u), w = Math.sin(a * n + ph) * v, r = lerp(1.0, r1, v) + 0.035 * w; return [Math.sin(a) * 0.46 * H * r, cy + Math.cos(a) * 0.6 * H * r, c[2] + (lerp(0.19, z1, v) + 0.05 * w) * H]; };
  s.cloth(frill(1.5, 0.3, 9, 0), LINEN, { skin: sk, nu: 36, nv: 2, from: [0, cy, c[2] - 0.4], thick: 0.01, crease: 75, hem: SKY, hemW: 0.12, shade: (u, v) => 1.15 + 0.2 * Math.sin(lerp(-W, W, u) * 9) * v }); s.cloth(frill(1.26, 0.4, 11, 1), LINEN, { skin: sk, nu: 36, nv: 2, from: [0, cy, c[2] - 0.4], thick: 0.008, crease: 75, shade: (u, v) => 1.2 + 0.2 * Math.sin(lerp(-W, W, u) * 11 + 1) * v });
  const band: V3[] = Array.from({ length: 15 }, (_, i) => { const p = cap(i / 14, 0.06); return [p[0] * 1.03, cy + (p[1] - cy) * 1.03, p[2]]; }); s.tube(band, 0.017, RIBBON, { skin: sk, seg: 5, steps: 22, flat: 1.5 });
  // Kinnband mit Schleife, seitlich gebunden
  const ch: V3 = [0.035, c[1] - H * 0.06, c[2] + H * 0.3]; for (const g of [1, -1]) { s.tube([band[g > 0 ? 14 : 0]!, [g * H * 0.3, c[1] + H * 0.1, c[2] + H * 0.18], ch], 0.011, RIBBON, { skin: sk, seg: 4, steps: 5, flat: 1.8 }); s.horn([ch, [ch[0] + g * 0.045, ch[1] + 0.028, ch[2] + 0.02], [ch[0] + g * 0.075, ch[1] - 0.012, ch[2] + 0.015], [ch[0] + g * 0.01, ch[1] - 0.006, ch[2] + 0.005]], 0.022, RIBBON, { skin: sk, seg: 5, steps: 6, flat: 0.5, taper: 4, noOcc: true }); s.horn([ch, [ch[0] + g * 0.02, ch[1] - 0.06, ch[2] + 0.02], [ch[0] + g * 0.045, ch[1] - 0.12, ch[2] + 0.05]], 0.02, RIBBON, { skin: sk, seg: 4, steps: 4, flat: 0.4, taper: 5, noOcc: true }); } s.ball(ch, 0.018, RIBBON, { skin: sk, seg: 6, rows: 4, noOcc: true });
}
/** Strähnen: Ansatz am Schädel (Anteile der Kopfhöhe), Länge; je drei Knochen, bewegt von `storm` */
export const LOCKS: [V3, number][] = [[[0.32, 0.62, -0.05], 0.9], [[-0.32, 0.6, -0.05], 0.84], [[0.24, 0.72, -0.28], 1.15], [[-0.22, 0.7, -0.3], 1.08], [[0.02, 0.8, -0.38], 1.3], [[0.12, 0.45, -0.42], 1.02], [[-0.14, 0.42, -0.42], 0.96]];
export const FALL: V3 = [0, -0.96, -0.28];
export function hairBones(rig: Rig) { const c = rig.at('head'), H = rig.body.head; LOCKS.forEach(([p, l], i) => { let up = 'head'; for (let k = 0; k < 3; k++) up = rig.names[rig.bone(`x_haar${i}_${k}`, up, [c[0] + p[0] * H + FALL[0] * l * (k / 3), c[1] + p[1] * H + FALL[1] * l * (k / 3), c[2] + p[2] * H + FALL[2] * l * (k / 3)])]!; }); }
export function hair(s: Sculpt) {
  LOCKS.forEach(([, l], i) => { const b = s.rig.at(`x_haar${i}_0`), sk: SkinFn = (_x, _y, _z, _u, v) => { const r = v * 3 - 0.5, k = Math.max(0, Math.min(2, Math.floor(r))), t = Math.max(0, Math.min(1, r - k)), n = Math.min(2, k + 1); return [`x_haar${i}_${k}`, 1 - t, ...(n > k ? [`x_haar${i}_${n}`, t] : [])]; };
    for (let j = 0; j < 3; j++) { const a = j * 2.1 + i, e = 1 - 0.14 * j, at = (v: number): V3 => [b[0] + (FALL[0] * l * v + Math.cos(a) * 0.075 * Math.sin(v * 2.6)) * e, b[1] + FALL[1] * l * v * e, b[2] + (FALL[2] * l * v + Math.sin(a) * 0.075 * Math.sin(v * 2.6)) * e]; s.tube([0, 0.3, 0.65, 1].map(at), (t) => 0.05 * (0.35 + 0.65 * Math.sin(Math.min(1, t * 1.2 + 0.05) * PI * 0.75)) * (1 - t ** 2.2) + 0.002, HAIR, { skin: sk, seg: 5, steps: 6, flat: 0.45, caps: false, noOcc: true, hatch: 0.03 }); } });
}
/** Gescheiteltes weißes Haar: zwei weiche Rollen über Schläfen und Ohren, hinten ein Knoten */
export function parting(s: Sculpt) {
  const H = s.rig.body.head, c = s.rig.at('head'), P = (x: number, y: number, z: number): V3 => [c[0] + x * H, c[1] + y * H, c[2] + z * H];
  s.both(() => { for (const [y, o, r] of [[0, 0, 0.075], [-0.07, 0.035, 0.07], [0.075, -0.05, 0.075]] as const) s.tube([P(0.02, 0.985 + y * 0.3, 0.24 + y), P(0.2, 0.88 + y * 0.6, 0.31 + y * 0.4 - o), P(0.35 + o, 0.62 + y, 0.17), P(0.4 + o, 0.36 + y, -0.02), P(0.27, 0.26 + y, -0.3)], (t) => H * r * (0.45 + 0.75 * Math.sin(Math.min(1, t * 0.9 + 0.12) * PI)), HAIR, { skin: 'head', seg: 5, steps: 7, flat: 0.8, noOcc: true, hatch: 0.03 }); });
  s.ball(P(0, 0.52, -0.5), [0.2 * H, 0.2 * H, 0.15 * H], HAIR, { skin: 'head', seg: 9, rows: 6, noOcc: true, hatch: 0.4 });
}
/** Geschlossene Lider: wachsen aus dem Kopf über die Augen */
export function lids(s: Sculpt, sk: string) {
  const H = s.rig.body.head, c = s.rig.at('head'), p = limbPaint(FACE, blend(FACE.tone, FACE.deep, 0.22)); s.both((g) => { s.ball([c[0] + 0.132 * H, c[1] + 0.49 * H, c[2] + 0.385 * H], [0.086 * H, 0.064 * H, 0.062 * H], p, { skin: g > 0 ? sk : sk, seg: 8, rows: 6, noOcc: true, line: false }); s.tube([[-0.07, -0.012, 0.03], [-0.02, -0.036, 0.055], [0.035, -0.036, 0.05], [0.082, -0.012, 0.014]].map((q): V3 => [c[0] + (0.132 + q[0]!) * H, c[1] + (0.49 + q[1]!) * H, c[2] + (0.391 + q[2]!) * H]), 0.012 * H, { c: '#33222c', noise: 0, ao: false, raw: true }, { skin: sk, seg: 4, steps: 5, noOcc: true, line: false }); });
}

// ---------------------------------------------------------------- Kinderdecke
/** Decke über dem linken Unterarm: Knick auf dem Arm, zwei Bahnen fallen nach unten (in der Ruhepose nach hinten, −Z) */
const FLAP = [{ n: 'deckA', x: 1, len: 0.8 }, { n: 'deckB', x: -1, len: 0.6 }] as const, T0 = -0.22, T1 = 1.12;
export function blanketChains(rig: Rig) {
  const e = rig.at('foreL'), h = rig.at('handL'), at = (t: number): V3 => [lerp(e[0], h[0], t), lerp(e[1], h[1], t), 0], o: V3 = [Math.cos(0.32), Math.sin(0.32), 0];
  for (const f of FLAP) for (const [i, t] of [T0 + 0.1, T1 - 0.08].entries()) { const p = at(t); rig.chain(`${f.n}${i}_`, 'foreL', [0, 1, 2, 3].map((k): V3 => add(add(p, o, f.x * (0.075 + 0.02 * k)), [0, 0, -0.01 - (f.len * k) / 3])), { stiff: 0.012, gravity: 12, drag: 0.8, pad: 0.3, ...(i ? { side: `${f.n}0_` } : {}) }); }
}
export function blanket(s: Sculpt) {
  const e = s.rig.at('foreL'), h = s.rig.at('handL'), o: V3 = [Math.cos(0.32), Math.sin(0.32), 0], at = (t: number): V3 => [lerp(e[0], h[0], t), lerp(e[1], h[1], t), 0];
  for (const f of FLAP) {
    const fn = (u: number, v: number): V3 => { const spread = 1 + 0.3 * Math.max(0, v - 0.2), p = at(lerp(T0, T1, 0.5 + (u - 0.5) * spread)), k = Math.min(1, v / 0.2), arc = k * PI * 0.5, d = Math.max(0, v - 0.2) / 0.8, w = 0.014 * Math.sin(u * 11 + 1) * d; return add(add(p, o, f.x * (Math.sin(arc) * 0.078 + 0.055 * d + w)), [0, 0, Math.cos(arc) * 0.078 - f.len * d]); };
    const cs = [0, 1].map((i) => chainSkin(s.rig, [`${f.n}${i}_`]) as SkinFn), sk: SkinFn = (x, y, z, u, v) => { if (v < 0.2) return ['foreL', 1]; const d = (v - 0.2) / 0.8, a = cs[0]!(x, y, z, 0.5, d), b = cs[1]!(x, y, z, 0.5, d), q = Math.min(1, Math.max(0, (u - 0.1) / 0.8)); return [...a.map((c, i) => (i % 2 ? (c as number) * (1 - q) : c)), ...b.map((c, i) => (i % 2 ? (c as number) * q : c))]; };
    s.cloth(fn, QUILT, { skin: sk, nu: 6, nv: 9, from: add(at(0.5), [0, 0, -0.2]), thick: 0.016, crease: 65, hem: SKY, hemW: 0.1, edge: SKY, edgeW: 0.09, hatch: 1.5, shade: (u, v) => 1 + 0.14 * Math.sin(u * 11 + 1) - 0.1 * v });
    // Flicken und Sterne: von Hand aufgenäht
    for (const [u, v, p] of f.x > 0 ? ([[0.3, 0.42, SKY], [0.7, 0.6, LINEN], [0.32, 0.76, LINEN]] as const) : ([[0.62, 0.46, LINEN], [0.35, 0.68, SKY]] as const)) s.cloth((a, b) => { const q = fn(u + (a - 0.5) * 0.28, v + (b - 0.5) * 0.17); return add(q, o, f.x * 0.009); }, p, { skin: (x, y, z, a, b) => sk(x, y, z, u + (a - 0.5) * 0.28, v + (b - 0.5) * 0.17), nu: 3, nv: 3, from: add(at(0.5), [0, 0, -0.2]), thick: 0.004, noOcc: true, line: false, hatch: 0.6 });
    starMark(s, { fn, skin: sk }, [[0.66, 0.36], [0.5, 0.86]], [0.13, 0.03], f.x > 0 ? RIBBON : LINEN, { from: add(at(0.5), [0, 0, -0.2]), w: 0.011, lift: 0.014 });
  }
}
/** Zum Bündel gewickelte Decke mit leerer Öffnung, liegt längs X (Kopfende rechts, −X) */
export function bundle(s: Sculpt, sk: string) {
  s.at(s.rig.at(sk), [0, 0, 0], 1, () => {
    const R: [number, number, number][] = [[-0.25, 0.1, 0.02], [-0.2, 0.125, 0.012], [-0.08, 0.128, 0], [0.06, 0.112, -0.006], [0.18, 0.08, -0.004], [0.26, 0.045, 0.01], [0.29, 0.012, 0.02]];
    s.loft(R.map(([x, r, y]) => ({ p: [x, y, 0] as V3, r: [r, r * 0.92] as [number, number], f: (a: number) => 1 + 0.05 * Math.sin(a * 3 + x * 14) })), QUILT, { skin: sk, seg: 12, caps: 'end', crease: 60, hatch: 1.1, shade: (a, v) => 1 + 0.2 * Math.sin(a * 3 + v * 9) });
    s.loft([{ p: [-0.252, 0.02, 0], r: [0.088, 0.08] }, { p: [-0.1, 0.0, 0], r: [0.075, 0.07] }], DARK, { skin: sk, seg: 12, inner: 'only', caps: 'end', noOcc: true, line: false }); // leer
    hoop(s, [-0.25, 0.02, 0], [0.098, 0.1], 0.021, SKY, sk, { rot: [0, PI / 2, 0], n: 12, seg: 4 });
    for (const [x, t] of [[-0.03, 0.5], [0.1, -0.45]] as const) hoop(s, [x, 0, 0], [0.128 - x * 0.18, 0.126 - x * 0.2], 0.015, SKY, sk, { rot: [0, PI / 2 + t * 0.6, 0], n: 10, seg: 4, flat: 1.6 });
    for (const [x, a] of [[-0.12, 0.6], [0.03, 1.2], [-0.1, 2.3]] as const) for (const q of [0, PI / 2]) s.tube([-1, 0, 1].map((k): V3 => { const b = a + k * 0.22 * Math.cos(q); return [x + k * 0.03 * Math.sin(q), Math.sin(b) * 0.128, Math.cos(b) * 0.12]; }), 0.008, LINEN, { skin: sk, seg: 4, steps: 2, noOcc: true, line: false });
  });
}

// ---------------------------------------------------------------- Stab und Laterne
/** Abstand der Laternenmitte und des unteren Stabendes von der Faust, Halbmesser der Krücke */
export const LAMP = 0.66, BUTT = 1.3, CROOK = 0.32;
export function staff(s: Sculpt) {
  s.weapon('R', (k) => {
    const L = LAMP, R = CROOK, at = (q: number, r = R): V3 => [0, L - Math.cos(q) * r, Math.sin(q) * r];
    s.tube([[0.01, -BUTT + 0.06, 0.006], [-0.012, -0.8, -0.012], [0.01, -0.35, 0.01], [0, 0.05, 0], [0.006, L - R - 0.1, -0.012]], (t) => 0.026 + 0.004 * Math.sin(t * 19) + 0.004 * t, WOOD, { skin: k, seg: 7, steps: 14, noOcc: true, hatch: 0.03 });
    s.tube([[0.006, L - R - 0.12, -0.012], [0, L - R - 0.01, 0.03], ...[0.55, 1.1, 1.7, 2.3, 2.9, 3.5, 4.1].map((q) => at(q, R * (q > 3.3 ? 1 - (q - 3.3) * 0.12 : 1))), [0.0, L + 0.06, -R * 0.62], [0, L - 0.0, -R * 0.78]], (t) => 0.031 * (1 - 0.6 * t ** 1.6), WOOD, { skin: k, seg: 6, steps: 21, noOcc: true, hatch: 0.03 });
    // Eisenbeschläge, Griffwicklung, Eisendorn unten
    lathe(s, [0, L - R - 0.1, 0], [[0.03, -0.05], [0.042, -0.04], [0.038, 0], [0.046, 0.03], [0.034, 0.045]], IRON, k, { seg: 8 }); lathe(s, [0.01, -BUTT, 0.006], [[0.004, 0], [0.03, 0.07], [0.038, 0.16], [0.03, 0.18]], IRON, k, { seg: 7 }); for (let i = 0; i < 5; i++) lathe(s, [0, -0.09 + i * 0.043, 0], [[0.03, -0.019], [0.038, 0], [0.03, 0.019]], i % 2 ? STRIPE : OAT, k, { seg: 7, caps: false });
    // Eiszapfen an der Krücke, ein Haarband des Kindes am Hals des Stabs
    for (const [q, l] of [[1.35, 0.13], [1.75, 0.09], [2.15, 0.16], [2.6, 0.1]] as const) { const p = at(q, R + 0.02), e: V3 = [p[0], p[1] - l, p[2] + 0.12 * l]; s.horn([p, [p[0], (p[1] + e[1]) / 2, (p[2] + e[2]) / 2], e], 0.022, ICE, { skin: k, seg: 5, steps: 3, crease: 15, noOcc: true }); }
    s.horn([[0.03, L - R - 0.06, 0], [0.09, L - R - 0.13, 0.03], [0.1, L - R - 0.3, 0.05]], 0.028, SKY, { skin: k, seg: 4, steps: 4, flat: 0.3, taper: 5, noOcc: true }); s.horn([[0.03, L - R - 0.06, 0], [0.08, L - R - 0.1, -0.04], [0.09, L - R - 0.22, -0.06]], 0.026, SKY, { skin: k, seg: 4, steps: 4, flat: 0.3, taper: 5, noOcc: true });
  });
}
export const FLAMES = 5;
export function lampBones(rig: Rig) { const w = rig.at('wpnR'), c: V3 = [w[0], w[1], w[2] + LAMP]; rig.bone('x_lampe', 'wpnR', c); rig.bone('x_dach', 'x_lampe', [c[0] - 0.12, c[1] + 0.12, c[2]]); rig.bone('x_gitter', 'x_lampe', c); rig.bone('x_bruch', 'x_lampe', c); rig.bone('x_kern', 'x_lampe', [c[0], c[1] - 0.12, c[2]]); for (let i = 0; i < FLAMES; i++) rig.bone('x_zunge' + i, 'x_lampe', [c[0], c[1] - 0.08, c[2]]); }
/** Laterne aufrecht um ihren Knochen gezeichnet: Boden, Gitter, Dach; dazu das geborstene Gitter und die Flammen */
export function lamp(s: Sculpt) {
  s.at(s.rig.at('x_lampe'), [0, 0, 0], 1, () => {
    const post = (i: number, r: number, y: number, n = 6): V3 => { const a = (i / n) * 2 * PI + 0.26; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
    lathe(s, [0, -0.16, 0], [[0.05, -0.075], [0.115, -0.06], [0.175, -0.03], [0.18, 0.004], [0.15, 0.016]], IRON, 'x_lampe', { seg: 6 }); hoop(s, [0, -0.145, 0], [0.158, 0.158], 0.013, BRASS, 'x_lampe', { rot: [PI / 2, 0, 0], n: 6, seg: 4 }); s.ball([0, -0.25, 0], [0.03, 0.03, 0.03], BRASS, { skin: 'x_lampe', seg: 6, rows: 4, noOcc: true });
    for (let i = 0; i < 6; i++) { s.tube([post(i, 0.15, -0.15), post(i, 0.155, -0.02), post(i, 0.14, 0.125)], 0.011, IRON, { skin: 'x_gitter', seg: 4, steps: 2, noOcc: true }); if (i % 2) { const l = i === 5 ? 0.6 : 1; s.tube([post(i, 0.15, -0.15), post(i, 0.2 * l, -0.03), post(i + 0.3, 0.25 * l, 0.07), post(i + 0.2, 0.3 * l, 0.06)], (t) => 0.013 * (1 - 0.5 * t), IRON, { skin: 'x_bruch', seg: 4, steps: 5, noOcc: true }); } } hoop(s, [0, -0.02, 0], [0.156, 0.156], 0.008, BRASS, 'x_gitter', { rot: [PI / 2, 0, 0], n: 6, seg: 4 });
    // Dach mit Kamin und Ring
    lathe(s, [0, 0.12, 0], [[0.13, -0.004], [0.185, 0.004], [0.18, 0.02], [0.165, 0.028]], IRON, 'x_dach', { seg: 6 }); lathe(s, [0, 0.12, 0], [[0.168, 0.02], [0.072, 0.09]], PANE, 'x_dach', { seg: 6, caps: false, line: false }); lathe(s, [0, 0.12, 0], [[0.078, 0.082], [0.06, 0.1], [0.05, 0.125], [0.07, 0.13], [0.03, 0.16]], IRON, 'x_dach', { seg: 6 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI, x = Math.cos(a), z = Math.sin(a); s.tube([[x * 0.174, 0.145, z * 0.174], [x * 0.07, 0.216, z * 0.07]], 0.011, IRON, { skin: 'x_dach', seg: 4, steps: 1, noOcc: true }); } hoop(s, [0, 0.13, 0], [0.178, 0.178], 0.011, BRASS, 'x_dach', { rot: [PI / 2, 0, 0], n: 6, seg: 4 }); hoop(s, [0, 0.3, 0], 0.035, 0.009, BRASS, 'x_dach', { n: 8 });
    // Herz des Feuers: satte Flamme, heller Kern
    s.loft([[-0.02, 0.05], [0.02, 0.105], [0.09, 0.115], [0.17, 0.075], [0.235, 0.03], [0.27, 0.004]].map(([y, r], i) => ({ p: [0.008 * i * (i % 2 ? 1 : -1), -0.12 + y!, 0] as V3, r: r!, f: (a: number) => 1 + 0.12 * Math.sin(a * 3 + i) })), FIRE, { skin: 'x_kern', seg: 9, caps: true, noOcc: true, crease: 60, line: false });
    for (const [a, r] of [[0.4, 0.078], [2.5, 0.075], [4.5, 0.078]] as const) s.horn([[Math.sin(a) * r, -0.11, Math.cos(a) * r], [Math.sin(a) * r * 1.45, -0.03, Math.cos(a) * r * 1.45], [Math.sin(a) * r * 0.9, 0.08, Math.cos(a) * r * 0.9]], 0.045, HEART, { skin: 'x_kern', seg: 5, steps: 4, noOcc: true, line: false });
    for (let i = 0; i < FLAMES; i++) { const a = i * 1.257 + 0.3, l = [0.58, 0.44, 0.52, 0.4, 0.62][i]!, x = Math.sin(a), z = Math.cos(a), q = (o: number, y: number): V3 => [x * o, -0.08 + y, z * o]; for (const [k, p, d] of [[1, TONGUE, 0], [0.62, HEART, 0.014]] as const) s.horn([q(0.03 + d, 0), q(0.15 + d, 0.1 * k), q(0.17 + d, l * 0.5 * k), q(0.1 + d, l * 0.76 * k), q(0.16 + d, l * k)], 0.075 * k, p, { skin: 'x_zunge' + i, seg: 5, steps: 6, flat: 0.7, taper: 1.5, noOcc: true, line: k === 1 }); }
  });
}

// ---------------------------------------------------------------- Eis am Saum
/** Kristallnester: Bahn des Rocks, Größe */
export const FROST: [number, number][] = [[2, 0.75], [3, 1.35], [4, 0.6], [5, 1.5], [6, 0.7], [7, 1.1]];
export function frostBones(rig: Rig) { FROST.forEach(([c], i) => rig.bone('x_eis' + i, 'hips', bellAt(0.97, (c / COLS) * 2 * PI))); }
export function frost(s: Sculpt) {
  FROST.forEach(([c, k], i) => { const a = (c / COLS) * 2 * PI, o = s.rig.at('x_eis' + i), n = 5; for (let j = 0; j < n; j++) { const h = noise3(i * 3.1 + 7, j * 1.9 + 3, 2.4), b = a + (j / (n - 1) - 0.5) * 0.62, r = 0.03 + 0.05 * (j % 2), p: V3 = [o[0] + Math.sin(b) * 0.68 - Math.sin(a) * 0.68 + Math.sin(b) * r, 0.0, o[2] + Math.cos(b) * 0.68 - Math.cos(a) * 0.68 + Math.cos(b) * r], l = k * (0.12 + 0.2 * h + (j === (n >> 1) ? 0.12 : 0)), t = 0.45 + 0.6 * h; s.loft([[0, 0.7], [0.42, 1], [0.7, 0.72], [1, 0.03]].map(([v, w]) => ({ p: [p[0] + Math.sin(b) * l * t * v!, p[1] - 0.02 + l * v!, p[2] + Math.cos(b) * l * t * v!] as V3, r: 0.05 * k * w! * (0.75 + 0.5 * h) })), ICE, { skin: 'x_eis' + i, seg: 5, caps: 'start', crease: 8, noOcc: true, hatch: 0.1 }); } });
}

// ---------------------------------------------------------------- Laternenlicht und Schnee als Kolorierung
const WARM = new THREE.Color('#ffb162'), SNOW = new THREE.Color('#dfe8ef');
/** Färbt, was der Laterne zugewandt ist, warm von unten her; auf Schultern und Haube liegt Schnee. Lage der Laterne in der Grundhaltung. */
export function lightUp(g: THREE.BufferGeometry, rig: Rig, at: V3) {
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), c = g.getAttribute('color') as THREE.BufferAttribute, h = g.getAttribute('hatchDir'), b = g.getAttribute('skinIndex'), m = g.getAttribute('aMat'), own = rig.id('x_lampe'), skip = new Set(['wpnR', 'handR', 'foreR', 'armR', 'foreL', 'handL', 'x_buendel'].map((k) => rig.id(k))), head = rig.id('head'), chest = rig.id('chest'), cap = rig.id('x_haube'), arms = [rig.id('armL'), rig.id('armR')];
  for (let i = 0; i < p.count; i++) {
    const k = b.getX(i); if (h.getZ(i) <= HULL + 0.5 || skip.has(k) && !arms.includes(k) || (k >= own && k < own + 5 + FLAMES)) continue; let r = c.getX(i), e = c.getY(i), f = c.getZ(i); const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ny = n.getY(i);
    if ((k === chest || k === cap || arms.includes(k)) && ny > 0.35 && m.getZ(i) < 0.1) { const w = Math.min(1, (ny - 0.35) / 0.35) * Math.min(1, Math.max(0, (noise3(x * 9 + 3, y * 9, z * 9) - 0.34) * 5)) * 0.85; r += (SNOW.r - r) * w; e += (SNOW.g - e) * w; f += (SNOW.b - f) * w; }
    const dx = at[0] - x, dy = at[1] - y, dz = at[2] - z, l = Math.hypot(dx, dy, dz) || 1, dot = (n.getX(i) * dx + ny * dy + n.getZ(i) * dz) / l, w = Math.min(0.85, Math.max(0, dot * 0.85 + 0.15) * (k === head || k === cap ? 1.5 : k === chest || arms.includes(k) ? 0.85 : 1.25) / (1 + (l / 0.62) ** 2));
    c.setXYZ(i, Math.min(1, r + (r * 1.25 + 0.07) * WARM.r * w * 0.8), Math.min(1, e + (e * 0.75 + 0.02) * WARM.g * w * 0.55), Math.max(0, f * (1 - 0.6 * w)));
  }
}

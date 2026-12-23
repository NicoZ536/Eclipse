/** Gemeinsame Bauteile der regionalen Gegner: Knochen, Schädel, Kettenglieder, Gewandbahnen, Tangbänder, Muscheln. */
import type { V3 } from '../core/rig';
import { curve, type Paint, type PartOpt, type Sculpt, type Skin } from '../core/sculpt';
import { foreFrame, handFrame } from '../parts/body';
import { chainSkin, type SkirtShape } from '../parts/gear';

export const PI = Math.PI;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const DARK: Paint = { c: '#0a0a10', noise: 0, ao: false };
/** Glockenkurve um c mit Breite w */
export const bump = (x: number, c: number, w: number) => Math.exp(-(((x - c) / w) ** 2));

/** Röhrenknochen mit verdickten Gelenkenden zwischen zwei Punkten. */
export function boneRod(s: Sculpt, a: V3, b: V3, r: number, p: Paint, skin: Skin, seg = 6) {
  const at = (t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const prof: [number, number][] = [[-0.03, 0.95], [0.03, 1.75], [0.15, 0.98], [0.82, 0.92], [0.97, 1.65], [1.03, 0.85]];
  s.loft(prof.map(([t, k]) => ({ p: at(t), r: [r * k, r * k * 0.9] })), p, { skin, seg, caps: true, crease: 60, hatch: 0.25 });
}

/** Flaches beidseitiges Blatt (Befiederung, Fransen) aus Punktpaaren links/rechts. */
export function leaf(s: Sculpt, rows: [V3, V3][], p: Paint, skin: Skin) {
  const part = s.begin({ skin, noOcc: true, crease: 30 }); let prev: [number, number] | null = null;
  rows.forEach(([a, b], i) => { const v = i / (rows.length - 1), cur: [number, number] = [s.vert(a, p, skin, 0, v), s.vert(b, p, skin, 1, v)]; if (prev) { s.quad(prev[0], prev[1], cur[1], cur[0]); s.quad(prev[1], prev[0], cur[0], cur[1]); } prev = cur; }); s.end(part);
}

/** Kettenglieder entlang einer Kurve, abwechselnd flach und hochkant. `skin` darf vom Kurvenfortschritt abhängen. */
export function links(s: Sculpt, pts: V3[], n: number, size: number, p: Paint, skin: Skin | ((t: number) => Skin), o: { thick?: number; seg?: number } = {}) {
  const th = o.thick ?? size * 0.26;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, c = curve(pts, t), a = curve(pts, Math.max(0, t - 0.02)), b = curve(pts, Math.min(1, t + 0.02));
    let d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...d) || 1; d = [d[0] / l, d[1] / l, d[2] / l];
    const ref: V3 = Math.abs(d[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0], x0: V3 = [ref[1] * d[2] - ref[2] * d[1], ref[2] * d[0] - ref[0] * d[2], ref[0] * d[1] - ref[1] * d[0]], q = Math.hypot(...x0) || 1;
    const x: V3 = [x0[0] / q, x0[1] / q, x0[2] / q], y: V3 = [d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]], w = i % 2 ? x : y;
    const ring: V3[] = []; for (let k = 0; k <= 6; k++) { const f = (k / 6) * 2 * PI, u = Math.cos(f) * size, v = Math.sin(f) * size * 0.62; ring.push([c[0] + d[0] * u + w[0] * v, c[1] + d[1] * u + w[1] * v, c[2] + d[2] * u + w[2] * v]); }
    s.tube(ring, th, p, { skin: typeof skin === 'function' && skin.length === 1 ? (skin as (t: number) => Skin)(t) : (skin as Skin), seg: o.seg ?? 3, steps: 6, caps: false, crease: 80 });
  }
}

type Surf = (u: number, v: number) => V3;
/** Leuchtriss, dessen Band immer nach außen zeigt: `Sculpt.crack` dreht sonst bei Flächen mit umgekehrtem Umlauf die Rückseite nach vorn. */
export function rift(s: Sculpt, fn: Surf, pts: [number, number][], w: number, p: Paint, o: PartOpt & { from: V3; lift?: number }) {
  const c = fn(0.5, 0.5), a = fn(0.55, 0.5), b = fn(0.5, 0.55), du = [a[0] - c[0], a[1] - c[1], a[2] - c[2]] as V3, dv = [b[0] - c[0], b[1] - c[1], b[2] - c[2]] as V3;
  const out = (du[1] * dv[2] - du[2] * dv[1]) * (c[0] - o.from[0]) + (du[2] * dv[0] - du[0] * dv[2]) * (c[1] - o.from[1]) + (du[0] * dv[1] - du[1] * dv[0]) * (c[2] - o.from[2]) >= 0;
  s.crack(out ? fn : (u, v) => fn(u, 1 - v), out ? pts : pts.map(([u, v]) => [u, 1 - v]), w, p, { ...o, side: 1 });
}

export interface HandOpt { k?: number; /** gespreizt statt geballt */ open?: boolean; /** 1 = knochig, größer = fleischig */ fat?: number; claw?: Paint; clawLen?: number }
/** Sparsame Hand (links): Faust um einen Griff entlang +Z oder gekrümmte Klaue. */
/** Zeichnet um den Punkt c vergrößert: übergroße Masken, Fächer und Fäuste, die in Spielgröße den Umriss tragen */
export const about = (s: Sculpt, c: V3, k: number, fn: () => void) => s.at([c[0] * (1 - k), c[1] * (1 - k), c[2] * (1 - k)], [0, 0, 0], k, fn);
export function hand(s: Sculpt, p: Paint, o: HandOpt = {}) {
  const k = o.k ?? 1, f = o.fat ?? 1, n = 4;
  handFrame(s, () => {
    s.loft([{ p: [0, 0.012 * k, 0], r: [0.018 * k * f, 0.026 * k * f] }, { p: [0.004, -0.035 * k, 0.002], r: [0.02 * k * f, 0.04 * k] }, { p: [0.006, -0.082 * k, 0.004], r: [0.015 * k * f, 0.044 * k], n: 2.6 }], p, { skin: 'handL', seg: 6, caps: true, crease: 50, hatch: 0.3 });
    for (let i = 0; i < n; i++) {
      const z = (0.036 - i * 0.023) * k, l = (1 - Math.abs(i - 1.3) * 0.08) * k, c: V3[] = o.open ? [[0.004, -0.072 * k, z], [0.002, -0.118 * l, z * 1.25], [-0.034 * k, -0.156 * l, z * 1.35]] : [[0.006, -0.074 * k, z], [0, -0.112 * l, z], [-0.038 * k, -0.104 * l, z], [-0.042 * k, -0.07 * l, z]];
      s.tube(c, (t) => 0.0118 * k * f * (1 - 0.18 * t), p, { skin: 'handL', seg: 4, steps: 3, caps: !o.claw }); if (!o.claw) continue;
      const e = c[c.length - 1]!, q = o.clawLen ?? 0.05; s.horn(o.open ? [e, [e[0] - q * 0.6, e[1] - q * 0.45, e[2]], [e[0] - q * 0.95, e[1] - q * 1.0, e[2]]] : [c[1]!, [c[1]![0] - q * 0.3, c[1]![1] - q * 0.7, z], [c[1]![0] - q, c[1]![1] - q, z]], 0.0135 * k * f, o.claw, { skin: 'handL', seg: 4, steps: 2 });
    }
    s.tube([[-0.004 * k, -0.025 * k, 0.036 * k], [-0.02 * k, -0.06 * k, 0.058 * k], [-0.038 * k, -0.088 * k, (o.open ? 0.058 : 0.03) * k]], 0.0128 * k * f, p, { skin: 'handL', seg: 4, steps: 2 });
  });
}

export interface SkullOpt { eyes?: Paint; jaw?: number; k?: number; teeth?: boolean; /** Unterkiefer weglassen */ noJaw?: boolean }
/** Menschlicher Totenschädel am Kopfknochen: Augenhöhlen, Jochbein, Zähne, Unterkiefer. */
export function skull(s: Sculpt, p: Paint, o: SkullOpt = {}) {
  const H = s.rig.body.head * (o.k ?? 1), [, y0, z0] = s.rig.at('head'), P = (x: number, y: number, z: number): V3 => [x * H, y0 + y * H, z0 + z * H], sk = 'head', open = o.jaw ?? 0;
  const rings: [number, number, number, number][] = [[0.17, 0.15, 0.3, 0.1], [0.26, 0.19, 0.37, 0.24], [0.36, 0.27, 0.37, 0.38], [0.46, 0.27, 0.33, 0.44], [0.57, 0.33, 0.43, 0.47], [0.74, 0.35, 0.43, 0.48], [0.91, 0.26, 0.32, 0.36], [1, 0.08, 0.1, 0.1]];
  const face = (a: number) => 1 + 0.07 * bump(a, PI / 2, 0.3); // Nasenbein tritt vor
  s.loft(rings.map(([y, x, f, b]) => ({ p: P(0, y, 0), r: [x * H, f * H], back: b * H, n: 2.2, f: face })), p, { skin: sk, seg: 12, flat: true, caps: true, crease: 45, shade: (a, v) => 1 - 0.35 * bump(v, 0.25, 0.12) * (1 - Math.abs(Math.cos(a))) });
  s.gem(P(0, 0.35, 0.39), 0.05 * H, 0.075 * H, DARK, { skin: sk, seg: 4, noOcc: true });
  s.both(() => {
    s.ball(P(0.135, 0.47, 0.32), [0.095 * H, 0.085 * H, 0.07 * H], DARK, { skin: sk, seg: 7, rows: 3, noOcc: true });
    if (o.eyes) s.gem(P(0.13, 0.465, 0.385), 0.038 * H, 0.04 * H, o.eyes, { skin: sk, noOcc: true, waist: 0.3 });
    s.tube([P(0.05, 0.545, 0.44), P(0.16, 0.575, 0.41), P(0.27, 0.53, 0.28)], 0.03 * H, p, { skin: sk, seg: 4, steps: 3 }); // Brauenwulst
    s.tube([P(0.12, 0.365, 0.38), P(0.23, 0.375, 0.27), P(0.3, 0.42, 0.02)], 0.032 * H, p, { skin: sk, seg: 4, steps: 4 }); // Jochbein
    if (!o.noJaw) s.tube([P(0.255, 0.36, -0.02), P(0.23, 0.12 - open * 0.3, 0.04), P(0.13, 0.03 - open, 0.3), P(0, 0.03 - open, 0.37)], (t) => (0.035 + 0.02 * t) * H, p, { skin: sk, seg: 4, steps: 5 });
  });
  if (o.teeth !== false) for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.27, x = Math.sin(a) * 0.17, z = Math.cos(a) * 0.36; s.horn([P(x, 0.2, z), P(x, 0.15, z), P(x, 0.1, z)], 0.026 * H, p, { skin: sk, seg: 4, steps: 1, tip: 0.7, noOcc: true }); }
}

export interface RobeShape extends Required<Pick<SkirtShape, 'y0' | 'y1' | 'r0' | 'r1' | 'n'>> { segs?: number; name?: string }
/** Einzelne Bahn über den Ketten eines runden Rocks (skirtChains): freier Azimutbereich, eigene Länge, eigener Abstand. */
export function robePanel(s: Sculpt, names: string[], d: RobeShape, p: Paint, o: { a0: number; a1: number; v0?: number; v1?: number; off?: number; flare?: number; folds?: number; foldN?: number; hem?: Paint; edge?: Paint; wear?: number; nu?: number; nv?: number; point?: number; hemRows?: number; bulge?: number }) {
  const base = chainSkin(s.rig, names, true), v0 = o.v0 ?? 0, v1 = o.v1 ?? 1, fn = o.foldN ?? 3, fo = o.folds ?? 1;
  const map = (u: number, v: number): [number, number] => { const a = lerp(o.a0, o.a1, u); return [a, lerp(v0, v1, v * (1 - (o.point ?? 0) * Math.abs(u * 2 - 1)))]; }, wrap = (a: number) => { const q = a / (2 * PI); return q - Math.floor(q); };
  const fold = (u: number, v: number) => fo * 0.05 * (0.3 + v) * (Math.sin(u * 2 * PI * fn + 0.7) * 0.65 + Math.sin(u * 2 * PI * (fn * 1.7) + 2 * v) * 0.35);
  const at = (u: number, v: number): V3 => { const [a, q] = map(u, v), k = 1 + fold(u, v) + (o.bulge ?? 0.12) * Math.sin(q * PI) * 0.5 + (o.off ?? 0) + (o.flare ?? 0) * v * v; return [Math.sin(a) * lerp(d.r0[0]!, d.r1[0]!, q) * k, lerp(d.y0, d.y1, q), Math.cos(a) * lerp(d.r0[1]!, d.r1[1]!, q) * k]; };
  const skin: Skin = (x, y, z, u, v) => { const [a, q] = map(u, v); return (base as (x: number, y: number, z: number, u: number, v: number) => (string | number)[])(x, y, z, wrap(a), q); };
  s.cloth(at, p, { skin, nu: o.nu ?? 6, nv: o.nv ?? 6, from: [0, (d.y0 + d.y1) / 2, 0], ...(o.hem ? { hem: o.hem, hemRows: o.hemRows ?? 1 } : {}), ...(o.edge ? { edge: o.edge, edgeW: 0.09 } : {}), wear: o.wear ?? 0, thick: 0.012, crease: 65, shade: (u, v) => 1 + fold(u, v) * 5 - 0.12 * v });
  return at;
}

/** Weiter Trichterärmel am Unterarm (links); das offene Ende hängt zur Ellenbogenseite durch. */
export function sleeve(s: Sculpt, p: Paint, o: { r0?: number; r1?: number; drop?: number; len?: number; hem?: Paint; lining?: Paint; wear?: number; from?: number; nu?: number; nv?: number } = {}) {
  const L = s.rig.body.armL, r0 = o.r0 ?? 0.062, r1 = o.r1 ?? 0.12, drop = o.drop ?? 0.16, y0 = o.from ?? 0.1, len = o.len ?? L * 0.95;
  foreFrame(s, () => {
    const fn = (k: number) => (u: number, v: number): V3 => { const a = u * 2 * PI, r = lerp(r0, r1, v ** 1.3) * k, low = 0.5 + 0.5 * Math.cos(a - PI), f = 1 + 0.07 * v * Math.sin(a * 5); return [Math.sin(a) * r * 0.8 * f, y0 * (1 - v) - v * (len + low * 0.03), Math.cos(a) * r * f - low ** 1.5 * drop * v ** 1.5 * k]; };
    s.cloth(fn(1), p, { skin: ['armL', 'foreL'], nu: o.nu ?? 12, nv: o.nv ?? 5, from: [0, -L * 0.4, 0], thick: 0.012, crease: 65, ...(o.hem ? { hem: o.hem, hemRows: 2 } : {}), wear: o.wear ?? 0, shade: (u, v) => 1 + 0.2 * v * Math.sin(u * 10 * PI) });
  });
}

/** Schmales, gewelltes Band (Tang, Lumpen) entlang einer Kurve; hängt starr an `skin` oder an einer Kette. */
export function ribbon(s: Sculpt, pts: V3[], w: number, p: Paint, o: { skin?: Skin; chain?: string; side?: V3; wave?: number; nv?: number; nu?: number; wear?: number; from?: V3 } = {}) {
  const sd = o.side ?? [1, 0, 0], wv = o.wave ?? 0.25;
  s.cloth((u, v) => { const c = curve(pts, v), x = (u - 0.5) * 2 * w * (0.75 + wv * Math.sin(v * 13 + pts[0]![0] * 40)) * (1 - 0.65 * v ** 3); return [c[0] + sd[0] * x, c[1] + sd[1] * x, c[2] + sd[2] * x]; }, p,
    { skin: o.chain ? chainSkin(s.rig, [o.chain]) : o.skin ?? 'chest', nu: o.nu ?? 2, nv: o.nv ?? 6, thick: 0.009, wear: o.wear ?? 0, shade: (u, v) => (Math.abs(u - 0.5) < 0.2 ? 0.72 : 1.08) - 0.1 * v, ...(o.from ? { from: o.from } : {}) });
}

/** Gerippte Fächermuschel: Ursprung am Schloss, +Y zur Lippe, Wölbung nach +Z. */
export function scallop(s: Sculpt, p: Paint, trim: Paint, skin: Skin, o: { r?: number; span?: number; ribs?: number; depth?: number; nu?: number; nv?: number; inner?: boolean } = {}) {
  const r = o.r ?? 0.1, sp = o.span ?? 1.15, n = o.ribs ?? 5, dp = (o.depth ?? 0.3) * r;
  s.plate((u, v) => { const a = lerp(-sp, sp, u), q = r * (0.12 + 0.88 * v) * (1 - 0.12 * Math.abs(u * 2 - 1) ** 3 + 0.035 * v * Math.cos(a / sp * n * PI)); return [Math.sin(a) * q, Math.cos(a) * q, dp * Math.sin(Math.min(1, v * 1.1) * PI) * Math.cos(a * 0.8) + 0.05 * r * v * Math.cos((a / sp) * n * PI)]; }, p,
    { skin, trimPaint: trim, nu: o.nu ?? 8, nv: o.nv ?? 3, trim: 0.07, side: 1, thick: 0.05 * r, raise: 0.03 * r, hatch: 0, ...(o.inner ? { inner: true } : {}) });
}


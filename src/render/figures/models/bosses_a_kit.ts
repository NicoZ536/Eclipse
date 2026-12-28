/** Gemeinsame Formen der Bosse A: Zottelkränze, Tuch- und Moosbahnen an Ketten, weiche Phasenwerte. */
import type { BoneState } from '../anim/biped';
import type { V3 } from '../core/rig';
import { curve, noise3, type Paint, type Sculpt, type Skin } from '../core/sculpt';
import { chainSkin } from '../parts/gear';

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const unit = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const bell = (x: number, m: number, w: number) => Math.exp(-(((x - m) / w) ** 2));

/** Zottelkranz: Ansatzlinie `base(q)`, Fallrichtung `dir(q)` (Länge = Zottellänge), `out(q)` wölbt nach außen. Jede zweite Spitze ist lang. */
export function shag(s: Sculpt, p: Paint, n: number, base: (q: number) => V3, dir: (q: number) => V3, out: (q: number) => V3, o: { skin: Skin; seed?: number; puff?: number; short?: number; back?: boolean }) {
  s.later(() => {
    const m = s.seg(n, 3) * 2, seed = o.seed ?? 1, part = s.begin({ skin: o.skin, crease: 65, noOcc: true }), rows: number[][] = [], K = 3;
    const g = cross(add(base(0.55), base(0.45), -1), dir(0.5)), u0 = out(0.5), flip = g[0] * u0[0] + g[1] * u0[1] + g[2] * u0[2] < 0; // Vorderseite nach außen
    for (let k = 0; k <= K; k++) {
      const f = k / K, row: number[] = [];
      for (let i = 0; i <= m; i++) {
        const q = i / m, long = i % 2, r = noise3(i * 0.9, seed * 3.1, 2.2), len = (0.6 + r * 0.8) * f * (long ? 1 : o.short ?? 0.45), b = base(q), d = dir(q), u = out(q), puff = Math.sin(f * Math.PI * 0.8) * (o.puff ?? 0.02) * (long ? 1 : 0.35);
        const sway = (r - 0.5) * 0.25 * f, side = cross(unit(d), unit(u)), L = Math.hypot(d[0], d[1], d[2]);
        row.push(s.vert(add(add(add(b, d, len), u, puff), side, sway * L), p, o.skin, q, f, (long ? 1.15 : 0.6) * (0.68 + 0.45 * f), [q * m * 0.03, f * L, 0.1]));
      }
      rows.push(row);
    }
    for (let k = 0; k < K; k++) for (let i = 0; i < m; i++) { const a = rows[k]!, b = rows[k + 1]!; if (!flip || o.back) s.quad(a[i]!, a[i + 1]!, b[i + 1]!, b[i]!); if (flip || o.back) s.quad(a[i + 1]!, a[i]!, b[i]!, b[i + 1]!); }
    s.end(part);
  });
}

/** Lockere Strähnen um eine Kette: blattförmig, verschieden lang, unten auslaufend. */
export function wisps(s: Sculpt, p: Paint[], pts: V3[], w: number, n: number, skin: Skin, o: { spread?: number; seg?: number; steps?: number } = {}) {
  for (let i = 0; i < n; i++) { const a = i * 2.4 + pts[0]![0] * 9, sp = (o.spread ?? 1) * w, end = 1 - 0.3 * ((i * 0.618) % 1), q: V3[] = [0, 0.35, 0.7, 1].map((v) => add(curve(pts, v * end), [Math.cos(a) * sp * Math.sin(v * 2.4), 0, Math.sin(a) * sp * Math.sin(v * 2.4)])); s.tube(q, (t) => w * (0.12 + 0.88 * Math.sin(Math.min(1, t * 0.92 + 0.08) * Math.PI) ** 0.8) * (1 - 0.35 * t), p[i % p.length]!, { skin, seg: o.seg ?? 5, steps: o.steps ?? 6, flat: 0.35, caps: false, noOcc: true }); }
}

/** Bahn entlang einer Kette: Breite je Länge, Falten, zerrissener Saum. `side` = Breitenrichtung. */
export function ribbon(s: Sculpt, chain: string, p: Paint, pts: V3[], side: V3, w: (v: number) => number, from: V3, o: { nu?: number; nv?: number; wear?: number; folds?: number; curl?: number; hem?: Paint; edge?: Paint; v0?: number; hatch?: number; skin?: Skin; thick?: number } = {}) {
  const v0 = o.v0 ?? 0, sd = unit(side), fo = o.folds ?? 1, sk0 = chainSkin(s.rig, [chain]) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[], nrm = unit(cross(sd, unit(add(pts[pts.length - 1]!, pts[0]!, -1))));
  const k0 = nrm[0] * (pts[0]![0] - from[0]) + nrm[1] * (pts[0]![1] - from[1]) + nrm[2] * (pts[0]![2] - from[2]) < 0 ? -1 : 1;
  const fold = (u: number, v: number) => fo * (Math.sin(u * 9.4 + 0.5 + v * 1.3) * 0.6 + Math.sin(u * 17 + v * 2.1) * 0.4);
  const fn = (u: number, v: number): V3 => { const t = lerp(v0, 1, v), x = u * 2 - 1, c = curve(pts, t), h = w(t), z = fold(u, v) * h * 0.12 - (o.curl ?? 0.25) * x * x * h; return add(add(c, sd, x * h), nrm, z * k0); };
  s.cloth(fn, p, { skin: o.skin ?? ((x, y, z, u, v) => sk0(x, y, z, u, lerp(v0, 1, v))), nu: o.nu ?? 4, nv: o.nv ?? 8, from, wear: o.wear ?? 0, thick: o.thick ?? 0.01, crease: 70, hatch: o.hatch ?? 0.08, shade: (u, v) => 1 + fold(u, v) * 0.32 - v * 0.1, ...(o.hem ? { hem: o.hem } : {}), ...(o.edge ? { edge: o.edge } : {}) });
  return fn;
}

export interface Station { p: V3; /** Breitenrichtung */ side: V3; w: number; t: number }
/** Flacher Körper mit frei geführter Breitenrichtung: Geweihschaufeln, Flossenstrahlen, Kranzbänder. */
export function slab(s: Sculpt, st: Station[], p: Paint, o: { skin: Skin; seg?: number; crease?: number; shade?: (a: number, v: number) => number; caps?: boolean; noOcc?: boolean; hatch?: number }) {
  s.later(() => {
    const part = s.begin({ skin: o.skin, crease: o.crease ?? 40, noOcc: !!o.noOcc }), n = s.seg(o.seg ?? 8, 4), rows: number[][] = []; let len = 0;
    st.forEach((q, i) => {
      const a = st[Math.max(0, i - 1)]!, b = st[Math.min(st.length - 1, i + 1)]!, t = unit(add(b.p, a.p, -1)), d = q.side[0] * t[0] + q.side[1] * t[1] + q.side[2] * t[2], x = unit(add(q.side, t, -d)), z = cross(x, t), row: number[] = [], v = i / (st.length - 1);
      if (i) len += Math.hypot(...add(q.p, a.p, -1));
      for (let k = 0; k <= n; k++) { const g = ((k % n) / n) * 2 * Math.PI; row.push(s.vert(add(add(q.p, x, Math.cos(g) * q.w), z, Math.sin(g) * q.t), p, o.skin, k / n, v, o.shade ? o.shade(g, v) : 1, [(k / n) * 3 * q.w, len, o.hatch ?? 0.15])); }
      rows.push(row);
  });
  for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < n; k++) { const a = rows[i]!, b = rows[i + 1]!; s.quad(a[k]!, b[k]!, b[k + 1]!, a[k + 1]!); }
  if (o.caps !== false) for (const [r, q, end] of [[rows[0]!, st[0]!, false], [rows[rows.length - 1]!, st[st.length - 1]!, true]] as const) { const c = s.vert(q.p, p, o.skin, 0.5, end ? 1 : 0); for (let k = 0; k < n; k++) if (end) s.tri(r[k]!, c, r[k + 1]!); else s.tri(r[k + 1]!, c, r[k]!); }
  s.end(part);
  });
}

/** Ein gekieltes Blatt: Ansatz, Richtung (mit Länge), Außennormale, halbe Breite. Geschlossen, damit die Kontur stimmt. */
function leaf(s: Sculpt, b: V3, d: V3, n: V3, w: number, p: Paint, sk: Skin, v: number, g = 1, tone?: (y: number) => number) {
  const L = Math.hypot(...d), t = unit(d), side = unit(cross(t, n)), up = cross(side, t), at = (k: number, x: number, h: number, q: number, sh: number) => { const o = add(add(add(b, t, k * L), side, x * w), up, h * w); return s.vert(o, p, sk, 0.5 + x / 2, tone ? tone(o[1]) : q, sh, [x * w, k * L, 0.5 * Math.sign(x) + 0.05]); };
  const o = at(0, 0, 0, v, 0.75), l1 = at(0.34, -0.9, -0.1, v + 0.1 * g, 0.85), r1 = at(0.34, 0.9, -0.1, v + 0.1 * g, 1.1), l2 = at(0.68, -0.62, -0.02, v + 0.25 * g, 0.9), r2 = at(0.68, 0.62, -0.02, v + 0.25 * g, 1.15), e = at(1, 0.1, -0.3, v + 0.4 * g, 1.1), m1 = at(0.36, 0, 0.34, v + 0.1 * g, 1), m2 = at(0.7, 0, 0.3, v + 0.25 * g, 1.05);
  for (const [i, j, k] of [[o, r1, m1], [o, m1, l1], [m1, r1, r2], [m1, r2, m2], [l1, m1, m2], [l1, m2, l2], [m2, r2, e], [l2, m2, e], [o, l1, r1], [l1, l2, r2], [l1, r2, r1], [l2, e, r2]] as const) s.tri(i, j, k);
}
/** Blätterreihe über einer Fläche: `at(q)` liefert Ansatz, Fallrichtung (mit Länge) und Außennormale. */
export function leaves(s: Sculpt, p: Paint, n: number, at: (q: number) => [V3, V3, V3], o: { skin: Skin; w: number; seed?: number; /** Lage im Farbverlauf der Farbe (0 = c, 1 = c2) */ v?: number; /** Verlauf je Blatt vom Ansatz zur Spitze */ spread?: number; /** Farblage aus der Höhe statt je Reihe: ruhiger Verlauf über den ganzen Leib */ tone?: (y: number) => number }) {
  s.later(() => {
    const m = Math.max(2, Math.round(n * Math.max(0.6, s.detail))), part = s.begin({ skin: o.skin, crease: 25, noOcc: true });
    for (let i = 0; i < m; i++) { const h = (k: number) => noise3(i * 2.7 + 0.4, (o.seed ?? 1) * 3.3, k * 4.1) - 0.5, [b, d, u] = at((i + 0.5 + h(1) * 0.5) / m), L = Math.hypot(...d), sd = unit(cross(unit(d), u)); leaf(s, b, add(add(d, sd, h(2) * L * 0.5), d, h(3) * 0.5), unit(add(u, sd, h(4) * 0.5)), o.w * (1 + h(5) * 0.4), p, o.skin, o.v ?? 0, o.spread ?? 1, o.tone); }
    s.end(part);
  });
}

/** Dunst- oder Glutfahne, an beiden Enden spitz auslaufend; ohne `line` ohne Tuscherand */
export function vapor(s: Sculpt, pts: V3[], r: number, p: Paint, skin: Skin, o: { seg?: number; steps?: number; flat?: number; peak?: number; line?: boolean } = {}) {
  const n = s.seg(o.steps ?? 8, 4), k = o.peak ?? 0.35, rings = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, q = r * Math.sin((t < k ? t / k : 1 - (t - k) / (1 - k)) * Math.PI * 0.5) ** 0.8 + 0.001; return { p: curve(pts, t), r: [q, q * (o.flat ?? 0.6)] as [number, number] }; });
  s.loft(rings, p, { skin, seg: o.seg ?? 5, noOcc: true, line: !!o.line, crease: 60 });
}

/** Je Figur geglättete Bossphase als 0..1 (Phase 1..3), ohne Sprung beim Wechsel. */
const soft = new WeakMap<BoneState, { k: number }>();
export function phaseEase(S: BoneState, phase: number, dt: number): number {
  const goal = Math.min(1, Math.max(0, (phase - 1) / 2)); let e = soft.get(S); if (!e) soft.set(S, (e = { k: goal })); e.k += (goal - e.k) * (1 - Math.exp(-dt * 2.2)); return e.k;
}
/** 0..1..0 über den Wirkteil eines Clips (Ausholen → Schlag → Ausklang) */
export const surge = (u: number) => (u < 0.4 ? 0 : u < 1.1 ? (u - 0.4) / 0.7 : u < 2 ? 1 : Math.max(0, 3 - u));

/** Dünnes Tuch, das von beiden Seiten gleich hell gezeichnet ist (Flossen, die auch von hinten Schaustück sind). `border` färbt die letzte Reihe. */
export function twinSheet(s: Sculpt, fn: (u: number, v: number) => V3, p: Paint, o: { skin: Skin; nu: number; nv: number; shade: (u: number, v: number) => number; border?: Paint; thick?: number; hatch?: number }) {
  s.later(() => {
    const nu = s.seg(o.nu, 4), nv = s.seg(o.nv, 3), th = 5e-5 /* mit Abstand blickte man von der Kante her hinein */, e = 0.02;
    for (const side of [1, -1]) {
      const part = s.begin({ skin: o.skin, crease: 70, noOcc: true, sheet: true });
      const row = (j: number, paint: Paint) => Array.from({ length: nu + 1 }, (_, i) => {
        const u = i / nu, v = j / nv, n = unit(cross(add(fn(Math.min(1, u + e), v), fn(Math.max(0, u - e), v), -1), add(fn(u, Math.min(1, v + e)), fn(u, Math.max(0, v - e)), -1)));
        return s.vert(add(fn(u, v), n, side * th), paint, o.skin, u, v, o.shade(u, v), [u * 0.9, v * 1.1, o.hatch ?? 0.1]); });
      for (let j = 0; j < nv; j++) { const paint = j === nv - 1 ? o.border ?? p : p, a = row(j, paint), b = row(j + 1, paint); for (let i = 0; i < nu; i++) if (side > 0) s.quad(a[i]!, a[i + 1]!, b[i + 1]!, b[i]!); else s.quad(a[i]!, b[i]!, b[i + 1]!, a[i + 1]!); }
      s.end(part);
    }
  });
}

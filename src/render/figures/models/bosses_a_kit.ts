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

/** Je Figur geglättete Bossphase als 0..1 (Phase 1..3), ohne Sprung beim Wechsel. */
const soft = new WeakMap<BoneState, { k: number }>();
export function phaseEase(S: BoneState, phase: number, dt: number): number {
  const goal = Math.min(1, Math.max(0, (phase - 1) / 2)); let e = soft.get(S); if (!e) soft.set(S, (e = { k: goal })); e.k += (goal - e.k) * (1 - Math.exp(-dt * 2.2)); return e.k;
}
/** 0..1..0 über den Wirkteil eines Clips (Ausholen → Schlag → Ausklang) */
export const surge = (u: number) => (u < 0.4 ? 0 : u < 1.1 ? (u - 0.4) / 0.7 : u < 2 ? 1 : Math.max(0, 3 - u));

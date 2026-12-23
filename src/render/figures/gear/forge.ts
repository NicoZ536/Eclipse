/** Zeichnet Baupläne (data/items/looks) an die Figur. Der Aufrufer stellt den Rahmen; `sk` ist der tragende Knochen. */
import { colorsOf, type ItemLook, type Solid, type Tone, type V3 } from '../../../data/items/looks/solids';
import type { Paint, Sculpt, Skin } from '../core/sculpt';
import { slab } from '../../geo/slab';
import { cloth, glow, leather, metal, stone } from '../parts/body';

export type Paints = Record<Tone, Paint>;
const mix = (a: string, b: string, t: number): string => { const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); return '#' + [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, '0')).join(''); };
/** Farben eines Stücks bei Seltenheit 0 bis 5: Zier wird heller, Leuchtendes erwacht erst mit der Seltenheit. */
export function paintsFor(look: ItemLook, tier: number): Paints {
  const c = colorsOf(look), t = Math.max(0, Math.min(5, tier)), worn = t === 0 ? 0.28 : 0;
  return {
    steel: metal(mix(c.steel, '#6a6660', worn), mix(c.steel, '#ffffff', 0.16 + t * 0.03), { metal: 0.6 }), dark: metal(c.dark, mix(c.dark, '#ffffff', 0.16), { metal: 0.45 }), trim: metal(mix(mix(c.trim, '#6b5f50', t === 0 ? 0.45 : 0), '#ffe9b8', t * 0.06), undefined, { metal: 0.75 }),
    grip: leather(c.grip, mix(c.grip, '#ffffff', 0.12)), wood: leather(c.wood, mix(c.wood, '#ffffff', 0.14), { noise: 0.3 }), bone: { c: c.bone, c2: mix(c.bone, '#7d6a4c', 0.45), noise: 0.16 }, cloth: cloth(c.cloth, mix(c.cloth, '#1a1426', 0.35)), stone: stone(c.stone, mix(c.stone, '#2a2a3c', 0.35)),
    glow: t === 0 ? { c: mix(c.glow, '#6a6672', 0.55), noise: 0.05 } : glow(c.glow, 0.42 + t * 0.11, mix(c.glow, '#ffffff', 0.35)), edge: t >= 3 ? { ...glow(mix(c.edge, c.glow, 0.35), 0.22 + (t - 3) * 0.12), metal: 0.4 } : metal(c.edge, '#ffffff', { rough: 0.25 }),
  };
}
const circle = (at: V3, R: number, ax: 'x' | 'y' | 'z', n: number): V3[] => Array.from({ length: n + 1 }, (_, i): V3 => { const a = (i / n) * Math.PI * 2, u = Math.cos(a) * R, v = Math.sin(a) * R; return ax === 'z' ? [at[0] + u, at[1] + v, at[2]] : ax === 'y' ? [at[0] + u, at[1], at[2] + v] : [at[0], at[1] + u, at[2] + v]; });
export function drawSolids(s: Sculpt, sk: Skin, items: readonly Solid[], P: Paints): void {
  const o = { skin: sk, noOcc: true }, near = s.close, thin = (r: number, n: number) => (near ? n : r < 0.012 ? 3 : r < 0.032 ? Math.min(4, n) : Math.min(5, n)), shine = (m: Tone) => (m === 'glow' ? { line: false } : {});
  for (const q of items) switch (q.k) {
    case 'blade': {
      const st = q.st.map(([y, l, r], i) => ({ y, w: Math.max(0.001, (l + r) / 2), x: (r - l) / 2, t: q.t * (1 - (i / (q.st.length - 1)) * 0.5) }));
      s.blade(st, P[q.m], P.edge, { ...o, line: false, ...(q.core ? { fuller: P[q.core] } : {}) });
      s.loft(st.map((e) => ({ p: [e.x, e.y, 0], r: [Math.max(0.001, e.w * 0.96), e.t * 0.55] })), P[q.m], { ...o, seg: 4, flat: true, crease: 20 }); break; // geschlossener Kern trägt den Tuscherand
    }
    case 'plate': s.later(() => { const g = slab(q.pts, q.d, q.z, near), part = s.begin({ ...o, crease: 25, ...shine(q.m) }), ys = q.pts.map((p) => p[1]), lo = Math.min(...ys), hi = Math.max(...ys);
      for (const { side, f } of g.faces) { const k = side === 'bevel' ? 1.22 : side === 'front' ? 1 : 0.62, id = new Map<number, number>(), at = (i: number) => { let n = id.get(i); if (n === undefined) { const p = g.v[i]!; id.set(i, (n = s.vert(p, P[q.m], sk, 0, (p[1] - lo) / (hi - lo || 1), k, [p[0], p[1], 0.8]))); } return n; }; for (let i = 0; i < f.length; i += 3) s.tri(at(f[i]!), at(f[i + 1]!), at(f[i + 2]!)); }
      s.end(part); }); break;
    case 'lathe': s.loft(q.pts.map(([r, y]) => ({ p: [0, y, 0], r: [r, r * (q.sz ?? 1)] })), P[q.m], { ...o, seg: (near ? q.n ?? 8 : Math.min(q.pts.reduce((m, [r]) => Math.max(m, r), 0) < 0.045 ? 5 : q.pts[0]![0] > 0.2 ? 12 : 8, q.n ?? 8)), flat: true, caps: true, crease: 34, ...shine(q.m) }); break;
    case 'tube': s.loft(q.pts.map((p, i) => ({ p, r: Math.max(0.001, q.r[Math.min(i, q.r.length - 1)]!) })), P[q.m], { ...o, seg: thin(Math.max(...q.r), q.n ?? 5), caps: true, crease: 55, ...shine(q.m) }); break;
    case 'gem': s.gem(q.at, q.r, q.h, P[q.m], { ...o, seg: (near ? 6 : 4), ...(q.rot ? { rot: q.rot } : {}), ...shine(q.m) }); break;
    case 'ring': s.loft(circle(q.at, q.R, q.ax ?? 'z', near ? Math.max(8, Math.round(8 + q.R * 40)) : q.R < 0.036 ? 6 : 10).map((p) => ({ p, r: q.r })), P[q.m], { ...o, seg: (near ? 5 : q.R < 0.036 ? 3 : 4), crease: 60, ...shine(q.m) }); break;
    case 'group': s.at(q.at, q.rot ?? [0, 0, 0], q.s ?? 1, () => drawSolids(s, sk, q.items, P)); break;
  }
}

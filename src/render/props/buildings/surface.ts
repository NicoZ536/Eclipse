import { type Move } from '../../core/move';
import type { Paint } from '../../geo/Geo';
import { Part, type V3 } from '../../geo/Part';
import type { Kit } from '../kit';

/** Fläche im Raum: u entlang, v aufwärts (Meter), o = Abstand nach außen. */
export type Surf = (u: number, v: number, o: number) => V3;
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** ebene Fläche; außen = u × v */
export function plane(p: V3, u: V3, v: V3): Surf { const a = norm(u), b = norm(v), n = norm(cross(a, b)); return (s, t, o) => [p[0] + a[0] * s + b[0] * t + n[0] * o, p[1] + a[1] * s + b[1] * t + n[1] * o, p[2] + a[2] * s + b[2] * t + n[2] * o]; }
/** Zylindermantel um y; u ist Bogenlänge, u = 0 zeigt nach +z */
export const drum = (r: number, x = 0, y = 0, z = 0): Surf => (u, v, o) => { const a = u / r; return [x + Math.sin(a) * (r + o), y + v, z + Math.cos(a) * (r + o)]; };
/** Rotationsfläche aus Profil v → [Radius, Höhe] */
export const spun = (R: number, prof: (v: number) => [number, number], x = 0, y = 0, z = 0): Surf => (u, v, o) => { const a = u / R, [r, h] = prof(v), [r2, h2] = prof(v + 0.02), l = Math.hypot(r2 - r, h2 - h) || 1, q = r + ((h2 - h) / l) * o; return [x + Math.sin(a) * q, y + h - ((r2 - r) / l) * o, z + Math.cos(a) * q]; };

/** Liegt u × v außen? Sonst müssen Flächen gedreht werden. */
function mirrored(f: Surf, u: number, v: number) { const p = f(u, v, 0), a = f(u + 0.02, v, 0), b = f(u, v + 0.02, 0), c = f(u, v, 0.02), d = (q: V3): V3 => [q[0] - p[0], q[1] - p[1], q[2] - p[2]], n = cross(d(a), d(b)), o = d(c); return n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0; }

export interface Clad {
  u: [number, number]; v: [number, number]; rows: number; /** mittlere Steinlänge */ len: number; /** Wölbung der Steine */ depth?: number; bevel?: number;
  /** Wandstärke: Rückseite und Laibungen mitbauen */ thick?: number; hole?: (u: number, v: number) => boolean; top?: (u: number) => number; /** Unterteilung für Rundungen */ seg?: number; /** geschlossener Ring */ wrap?: boolean; jitter?: number;
}
/** Mauerwerk aus kissenförmigen Quadern auf beliebiger Fläche; Fugen sind Kerben, keine Löcher. */
export function clad(k: Kit, f: Surf, paint: Paint, o: Clad) {
  const p = new Part(), H = (o.v[1] - o.v[0]) / o.rows, bv = o.bevel ?? 0.05, D = o.depth ?? 0.09, seg = o.seg ?? 1, W = o.u[1] - o.u[0], j = o.jitter ?? 0.018, back = !!o.thick, flip = mirrored(f, (o.u[0] + o.u[1]) / 2, (o.v[0] + o.v[1]) / 2);
  const quad = (a: number, b: number, c: number, d: number, rev: boolean) => (rev !== flip ? p.quad(a, d, c, b) : p.quad(a, b, c, d));
  const at = (u: number, v: number, w: number) => p.vert(...f(u, v, w)), rows: { a: number; b: number; on: boolean }[][] = [];
  for (let r = 0; r < o.rows; r++) {
    const n = Math.max(1, Math.round(W / o.len)), cells: { a: number; b: number; on: boolean }[] = [], cuts = [o.u[0]], off = o.wrap ? 0 : r % 2 ? 0.5 : 0, cy = o.v[0] + (r + 0.5) * H;
    for (let i = 1; i < n + (off ? 1 : 0); i++) cuts.push(o.u[0] + (W * (i - off + k.rnd(-0.16, 0.16))) / n); cuts.push(o.u[1]);
    for (let i = 0; i < cuts.length - 1; i++) { const a = cuts[i]!, b = cuts[i + 1]!, m = (a + b) / 2; cells.push({ a, b, on: !(o.top && cy > o.top(m)) && !o.hole?.(m, cy) }); } rows.push(cells);
  }
  rows.forEach((cells, r) => cells.forEach((q, i) => {
    if (!q.on) return; const v0 = o.v[0] + r * H, v1 = v0 + H;
    for (const side of back ? [0, 1] : [0]) {
      const s = side ? -1 : 1, base = side ? -o.thick! : 0, d = base + s * D * k.rnd(0.55, 1.25), ids: number[][] = [];
      for (let c = 0; c <= seg; c++) { const t = c / seg, u = q.a + (q.b - q.a) * t, ui = Math.min(q.b - bv, Math.max(q.a + bv, u)), z = () => k.rnd(-j, j); ids.push([at(u, v0, base), at(ui + z(), v0 + bv + z(), d + z()), at(ui + z(), v1 - bv + z(), d + z()), at(u, v1, base)]); }
      for (let c = 0; c < seg; c++) for (let e = 0; e < 3; e++) quad(ids[c]![e]!, ids[c + 1]![e]!, ids[c + 1]![e + 1]!, ids[c]![e + 1]!, !!side);
      quad(ids[0]![0]!, ids[0]![1]!, ids[0]![2]!, ids[0]![3]!, !!side); const e = ids[seg]!; quad(e[0]!, e[3]!, e[2]!, e[1]!, !!side);
    }
    if (!back) return; const T = -o.thick!, L = cells[i - 1], R = cells[i + 1], up = rows[r + 1];
    if (!o.wrap || (L && !L.on)) if (!L?.on) quad(at(q.a, v0, T), at(q.a, v0, 0), at(q.a, v1, 0), at(q.a, v1, T), false);
    if (!o.wrap || (R && !R.on)) if (!R?.on) quad(at(q.b, v0, 0), at(q.b, v0, T), at(q.b, v1, T), at(q.b, v1, 0), false);
    if (!up || up.some((c) => !c.on && c.a < q.b - 0.02 && c.b > q.a + 0.02)) for (let c = 0; c < seg; c++) { const a = q.a + ((q.b - q.a) * c) / seg, b = q.a + ((q.b - q.a) * (c + 1)) / seg; quad(at(a, v1, 0), at(b, v1, 0), at(b, v1, T), at(a, v1, T), false); }
  }));
  if (p.f.length) k.add(p, paint);
}

export interface Shingles { u: [number, number]; /** 0 = Traufe */ v: [number, number]; rows: number; len: number; /** Dicke an der Unterkante */ lift?: number; /** Anteil fehlender Schindeln */ miss?: number; hole?: (u: number, v: number) => boolean; /** ausgefranste Unterkante */ jag?: number; /** Breite je Höhe (Kegeldach) */ width?: (v: number) => number; /** Schindelzahl je Reihe (Kuppeln) */ taper?: (v: number) => number; round?: boolean }
/** Dachdeckung aus überlappenden Schindelreihen. */
export function shingles(k: Kit, f: Surf, paint: Paint, o: Shingles) {
  const p = new Part(), H = (o.v[1] - o.v[0]) / o.rows, lift = o.lift ?? 0.1, jag = o.jag ?? 0.12, mid = (o.u[0] + o.u[1]) / 2, flip = mirrored(f, mid, (o.v[0] + o.v[1]) / 2);
  for (let r = 0; r < o.rows; r++) {
    const v = o.v[0] + r * H, wk = o.width ? o.width(v) : 1, a0 = mid + (o.u[0] - mid) * wk, a1 = mid + (o.u[1] - mid) * wk, W = a1 - a0, n = Math.max(3, Math.round((W * (o.taper ? o.taper(v + H / 2) : 1)) / o.len)), cuts = [a0];
    for (let i = 1; i < n + (r % 2); i++) cuts.push(a0 + (W * (i - (r % 2) * 0.5 + k.rnd(-0.13, 0.13))) / n); cuts.push(a1);
    for (let i = 0; i < cuts.length - 1; i++) {
      const a = cuts[i]!, b = cuts[i + 1]!, m = (a + b) / 2; if (o.hole?.(m, v + H / 2) || (o.miss && k.r.chance(o.miss))) continue;
      const lo = v - H * jag * k.rnd(0, 1.6), hi = v + H * 1.18, l = lift * k.rnd(0.75, 1.3), t = k.rnd(-0.02, 0.02), P = (u: number, w: number, d: number) => p.vert(...f(u, w, d));
      const A = P(a, lo + t, l), B = P(b, lo - t, l), C = P(b, hi, 0), D = P(a, hi, 0), a2 = P(a, lo + t, -0.02), b2 = P(b, lo - t, -0.02), q = (w: number, x: number, y: number, z: number) => (flip ? p.quad(w, z, y, x) : p.quad(w, x, y, z)), tr = (x: number, y: number, z: number) => (flip ? p.tri(x, z, y) : p.tri(x, y, z));
      if (o.round) { const E = P(m, lo - H * 0.16, l), e2 = P(m, lo - H * 0.16, -0.02); tr(A, E, D); tr(E, B, C); tr(E, C, D); q(a2, e2, E, A); q(e2, b2, B, E); } else { q(A, B, C, D); q(a2, b2, B, A); }
      tr(a2, A, D); tr(B, b2, C);
    }
  }
  if (p.f.length) k.add(p, paint);
}

/** Glattes Tuch/Blech über einer Fläche */
export function sheet(k: Kit, f: Surf, paint: Paint, u: [number, number], v: [number, number], nu: number, nv: number, skip?: (i: number, j: number) => boolean) {
  const p = new Part(), W = u[1] - u[0], H = v[1] - v[0], flip = mirrored(f, u[0] + W * 0.5, v[0] + H * 0.5); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.vert(...f(u[0] + (W * i) / nu, v[0] + (H * j) / nv, 0));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { if (skip?.(i, j)) continue; const a = j * (nu + 1) + i, uv = [u[0] + (W * i) / nu, (H * j) / nv, u[0] + (W * (i + 1)) / nu, (H * j) / nv, u[0] + (W * (i + 1)) / nu, (H * (j + 1)) / nv, u[0] + (W * i) / nu, (H * (j + 1)) / nv] as [number, number, number, number, number, number, number, number]; flip ? p.quad(a, a + nu + 1, a + nu + 2, a + 1, [uv[0], uv[1], uv[6], uv[7], uv[4], uv[5], uv[2], uv[3]]) : p.quad(a, a + 1, a + nu + 2, a + nu + 1, uv); }
  if (p.f.length) k.add(p, { smooth: true, ...paint });
}
/** Gestreiftes Vordach mit Zackenbehang. top/front: linke und rechte Ecke; hang = Länge des Behangs. */
export function awning(k: Kit, tl: V3, tr: V3, fl: V3, fr: V3, n: number, a: Paint, b: Paint, o: { sag?: number; hang?: number; torn?: number; ribs?: number } = {}) {
  const sag = o.sag ?? 0.16, hang = o.hang ?? 0.34, nv = 4, ps = [new Part(), new Part()], flaps = [new Part(), new Part()], P = (s: number, t: number): V3 => { const q = lerp3(lerp3(tl, tr, s), lerp3(fl, fr, s), t); const rib = o.ribs ? Math.abs(Math.sin(s * Math.PI * o.ribs)) : 1; q[1] -= Math.sin(t * Math.PI) * sag * (0.4 + 0.6 * rib) + rib * sag * 0.35 * t; return q; };
  for (let i = 0; i < n; i++) {
    const p = ps[i % 2]!, s0 = i / n, s1 = (i + 1) / n, W = Math.hypot(tr[0] - tl[0], tr[2] - tl[2]) / n, base = p.v.length / 3, cut = o.torn && k.r.chance(o.torn) ? k.r.int(1, 3) : nv;
    for (let j = 0; j <= cut; j++) { p.vert(...P(s0, j / nv)); p.vert(...P(s1, j / nv)); }
    for (let j = 0; j < cut; j++) { const q = base + j * 2; p.quad(q, q + 2, q + 3, q + 1, [0, j * 0.4, 0, (j + 1) * 0.4, W, (j + 1) * 0.4, W, j * 0.4]); }
    if (cut < nv) continue; const L = P(s0, 1), R = P(s1, 1), M = lerp3(L, R, 0.5), h = hang * k.rnd(0.9, 1.1), out = norm([(fl[0] + fr[0] - tl[0] - tr[0]) / 2, 0, (fl[2] + fr[2] - tl[2] - tr[2]) / 2]), f = flaps[i % 2]!, D = (q: V3, y: number, w: number) => f.vert(q[0] + out[0] * w, q[1] - y, q[2] + out[2] * w);
    const c = D(L, h * 0.62, 0.04), d = D(R, h * 0.62, 0.04), m = D(M, h, 0.07); const l0 = D(L, 0, 0), r0 = D(R, 0, 0); f.quad(l0, c, d, r0, [0, 0, 0, h, W, h, W, 0]); f.tri(c, m, d, [0, h, W / 2, h * 1.4, W, h]);
  }
  // Bahnen heben sich zwischen den Stangen, der gezackte Überhang flattert unter der Vorderkante
  const ex = (fl[0] + fr[0] - tl[0] - tr[0]) / 2, ez = (fl[2] + fr[2] - tl[2] - tr[2]) / 2, run = ex * ex + ez * ez || 1, mx = (tl[0] + tr[0]) / 2, mz = (tl[2] + tr[2]) / 2, wx = fr[0] - fl[0], wz = fr[2] - fl[2], ww = wx * wx + wz * wz || 1, top = (x: number, z: number) => fl[1] + (fr[1] - fl[1]) * Math.min(1, Math.max(0, ((x - fl[0]) * wx + (z - fl[2]) * wz) / ww)) - sag * 0.35;
  const roof: Move = { kind: 'canopy', a: (x, _, z) => 0.045 * Math.sin(Math.PI * Math.min(1, Math.max(0, ((x - mx) * ex + (z - mz) * ez) / run))) }, flap: Move = { kind: 'cloth', a: (x, y, z) => Math.min(0.09, Math.max(0, top(x, z) - y) * 0.26), d: Math.atan2(ex, ez) };
  k.add(ps[0]!, { ...a, move: roof }); k.add(ps[1]!, { ...b, move: roof }); [a, b].forEach((c, i) => { if (flaps[i]!.f.length) k.add(flaps[i]!, { ...c, move: flap }); });
}

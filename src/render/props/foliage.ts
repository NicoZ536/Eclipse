import type { Geo } from '../geo/Geo';
import { Part, type V3 } from '../geo/Part';
import { noise3 } from '../core/noise';

/** Tonwerte ab Punktindex i0 nachregeln: hell = Papier, dunkel = dichte Schraffur. */
export function shadeFrom(g: Geo, i0: number, fn: (x: number, y: number, z: number, i: number) => number) {
  for (let i = i0; i < g.tone.length; i++) g.tone[i] = Math.min(1.25, g.tone[i]! * fn(g.pos[i * 3]!, g.pos[i * 3 + 1]!, g.pos[i * 3 + 2]!, i));
}
/** Tonwerte ab i0 zur hellen Seite stauchen: eine ruhige Großform statt voller Strichlage. floor = dunkelster Wert. */
export function calm(g: Geo, i0: number, floor: number) { for (let i = i0; i < g.tone.length; i++) g.tone[i] = floor + (1 - floor * 0.8) * g.tone[i]!; }
/** Laubschuppe: flach gewölbte Kappe, deren Rand in hängende Blattspitzen ausläuft. Grundbaustein aller Kronen (3 Dreiecke je Spitze); teeth gerade. */
export function leafCap(r: number, h: number, teeth: number, tip: number, seed: number): Part {
  const p = new Part(), n = teeth, m = n >> 1, rn = (i: number, q: number) => noise3(i * 1.71, seed * 0.77, q * 2.3, 21), lob = (a: number) => 1 + 0.13 * Math.sin(a * 3 + seed) + 0.07 * Math.sin(a * 5 + seed * 1.7); p.vert(0, h, 0);
  const at = (a: number, d: number, y: number) => p.vert(Math.sin(a) * d, y, Math.cos(a) * d);
  for (let i = 0; i < m; i++) { const a = (i / m) * 6.283; at(a, r * (0.58 + rn(i, 2) * 0.16) * lob(a), h * (0.5 + rn(i, 3) * 0.35)); }
  for (let i = 0; i < n; i++) { const a = ((i + rn(i, 7) * 0.3) / n) * 6.283; at(a, r * (0.8 + rn(i, 8) * 0.16) * lob(a), -h * 0.04); }
  for (let i = 0; i < n; i++) { const a = ((i + 0.1 + rn(i, 4) * 0.8) / n) * 6.283; at(a, r * lob(a) + tip * (0.25 + rn(i, 5) * 1.15), -h * 0.1 - tip * (0.1 + rn(i, 6) * 0.85)); }
  for (let i = 0; i < m; i++) { const b = 1 + i, b2 = 1 + ((i + 1) % m), c = 1 + m + 2 * i, c1 = c + 1, c2 = 1 + m + ((2 * i + 2) % n), t = 1 + m + n + 2 * i; p.tri(b, b2, 0).tri(c, c1, b).tri(c1, b2, b).tri(c1, c2, b2).tri(c, t, c1).tri(c1, t + 1, c2); }
  return p.autoUV();
}
/** Farbe zwischen zwei Hexwerten */
export const mixHex = (a: string, b: string, t: number) => { const p = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16); return '#' + [1, 3, 5].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, '0')).join(''); };
/** Laubstriche: kurze, nach außen fallende Tuscheblättchen auf einer Kappe, bevorzugt im Halbschatten (1 Dreieck je Strich) */
export function capMarks(r: number, h: number, n: number, size: number, rnd: () => number): Part {
  const p = new Part(); for (let i = 0; i < n - (n >> 1); i++) { const a = (i >> 1) * 4.7 + rnd() * 0.5 + (i & 1) * 0.3, t = 0.3 + rnd() * 0.5, d = r * t, s = size * (0.75 + rnd() * 0.5), q = a + (i & 1 ? 0.6 : -0.6), y = h * (1 - t * t * 0.85) + 0.03, sl = -1.5 * (h * t) / r, x = Math.sin(a) * d, z = Math.cos(a) * d, dx = Math.sin(q), dz = Math.cos(q), w = s * 0.11; p.tri(p.vert(x + dz * w, y, z - dx * w), p.vert(x - dz * w, y, z + dx * w), p.vert(x + dx * s, y + sl * s, z + dz * s)); }
  return p.autoUV();
}
/** Nadelkranz einer Tanne: n schwere Zweige mit Grat, gesägten Flanken und hängender Spitze, dazwischen geschlossene Mulden (12 Dreiecke je Zweig). */
export function pineTier(len: number, n: number, droop: number, seed: number): Part {
  const p = new Part(), rn = (i: number, q: number) => noise3(i * 1.37, q * 1.9, seed * 0.83, 41), sp = 6.283 / n, wk = Math.min(1.25, 8 / n), top = p.vert(0, len * 0.2, 0), ids: number[][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i + (rn(i, 1) - 0.5) * 0.35) * sp, L = len * (0.8 + rn(i, 2) * 0.42), sx = Math.sin(a), cz = Math.cos(a), sway = (rn(i, 3) - 0.5) * 0.12, P = (u: number, w: number, up = 0) => { const d = u * L, q = (w * wk + sway * u) * L; return p.vert(sx * d + cz * q, (-droop * u ** 1.5 - Math.abs(w) * 0.62 + up) * L, cz * d - sx * q); };
    const v = (i + 0.5) * sp, row = [P(0.24, 0, 0.04), P(0.62, 0, 0.06), P(1, 0, 0.02)]; for (const q of [-1, 1]) row.push(P(0.58 + rn(i, 4 + q) * 0.12, q * (0.24 + rn(i, 6 + q) * 0.06)), P(0.6, q * 0.11), P(0.86 + rn(i, 8 + q) * 0.06, q * 0.17), P(0.83, q * 0.055)); row.push(p.vert(Math.sin(v) * len * 0.42, -droop * 0.42 * len, Math.cos(v) * len * 0.42)); ids.push(row);
  }
  for (let i = 0; i < n; i++) { const r = ids[i]!, nx = ids[(i + 1) % n]!, pv = ids[(i + n - 1) % n]!, [A, M, T] = r as [number, number, number];
    p.tri(top, A, nx[0]!).tri(A, r[11]!, nx[0]!);
    for (const q of [0, 1]) { const o = 3 + q * 4, V = q ? r[11]! : pv[11]!, s1 = r[o]!, n1 = r[o + 1]!, s2 = r[o + 2]!, n2 = r[o + 3]!, F = (x: number, y: number, z: number) => (q ? p.tri(x, y, z) : p.tri(x, z, y)); F(A, s1, V); F(A, n1, s1); F(A, M, n1); F(M, s2, n1); F(M, n2, s2); F(M, T, n2); } }
  return p.autoUV();
}
/** Geschlossener Nadelschirm für dichte Bestände: glatte Glocke, Saum in breiten hängenden Zacken (6 Dreiecke je Zacke). */
export function pineSkirt(len: number, n: number, droop: number, seed: number): Part {
  const p = new Part(), rn = (i: number, q: number) => noise3(i * 1.37, q * 1.9, seed * 0.83, 47), sp = 6.283 / n, at = (a: number, d: number, y: number) => p.vert(Math.sin(a) * d * len, y * len, Math.cos(a) * d * len); at(0, 0, 0.26);
  for (let i = 0; i < n; i++) at((i + 0.5) * sp, 0.46, -droop * 0.26);
  for (let i = 0; i < n; i++) { const L = 0.88 + rn(i, 2) * 0.3, a = (i + (rn(i, 1) - 0.5) * 0.5) * sp; at(a, L * 0.76, -droop * 0.56); at(a + (rn(i, 5) - 0.5) * 0.3 * sp, L * 1.02, -droop * 1.0 - rn(i, 3) * 0.14); at((i + 0.5) * sp, 0.72 + rn(i, 4) * 0.1, -droop * 0.7); }
  for (let i = 0; i < n; i++) { const m = 1 + i, m0 = 1 + ((i + n - 1) % n), b = 1 + n + i * 3, t = b + 1, v = b + 2, v0 = 1 + n + ((i + n - 1) % n) * 3 + 2; p.tri(m0, m, 0).tri(m0, b, m).tri(m0, v0, b).tri(b, v, m).tri(v0, t, b).tri(b, t, v); }
  return p.autoUV();
}
/** Wedel: breites, gesägtes Farnblatt im Bogen mit durchgehender Fläche und Mittelfalz. 6 Dreiecke je Abschnitt. */
export function frond(len: number, w: number, arch: number, segs: number): Part {
  const p = new Part(), P = (t: number): V3 => { const a = arch * t; return [0, (Math.sin(a) / arch) * len * 0.9, ((1 - Math.cos(a)) / arch) * len + t * len * 0.35]; }, W = (t: number) => w * Math.sin(Math.min(1, 0.16 + t * 0.95) * 3.0) ** 0.75, id: number[][] = [];
  for (let i = 0; i <= segs; i++) { const t = 0.1 + (i / segs) * 0.9, m = P(t), r = [p.vert(...m)]; if (i < segs) { const t2 = t + 0.62 / segs, n = P(Math.min(1.05, t2)), a = W(t) * 0.55, b = W(t + 0.4 / segs); for (const q of [-1, 1]) r.push(p.vert(q * a, m[1] - a * 0.3, m[2] + 0.01), p.vert(q * b, n[1] - b * 0.42, n[2])); } id.push(r); }
  for (let i = 0; i < segs; i++) { const a = id[i]!, b = id[i + 1]!, l2 = b[1] ?? b[0]!, r2 = b[3] ?? b[0]!; p.tri(a[0]!, a[2]!, a[1]!).tri(a[0]!, b[0]!, a[2]!).tri(a[0]!, a[3]!, a[4]!).tri(a[0]!, a[4]!, b[0]!); if (l2 !== b[0]) p.tri(b[0]!, l2, a[2]!).tri(b[0]!, a[4]!, r2); }
  return p.flip().autoUV();
}
/** Ranke entlang einer Linie mit wechselständigen Blättern (4 Dreiecke je Blatt) */
export function leafString(path: V3[], step: number, size: number, rnd: () => number, hang = 0.7): Part {
  const p = new Part(); let side = 1; for (let i = 0; i < path.length - 1; i++) { const a = path[i]!, b = path[i + 1]!, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1, n = Math.max(1, Math.round(L / step));
    for (let q = 0; q < n; q++) { const t = (q + 0.5) / n, x = a[0] + dx * t, y = a[1] + dy * t, z = a[2] + dz * t, s = size * (0.75 + rnd() * 0.5), h = Math.hypot(dx, dz) > 0.3 * L ? Math.atan2(dx, dz) + side * (0.8 + rnd() * 0.5) : rnd() * 6.283, sx = Math.sin(h), cz = Math.cos(h), v = (u: number, w: number, d: number) => p.vert(x + sx * u + cz * w, y + d, z + cz * u - sx * w); side = -side;
      const o = v(0, 0, 0.02), l = v(s * 0.45, -s * 0.42, -s * hang * 0.35), r = v(s * 0.45, s * 0.42, -s * hang * 0.35), m = v(s * 0.5, 0, 0.03 - s * hang * 0.15), e = v(s * (1.05 - hang * 0.35), 0, -s * hang); p.tri(o, m, l).tri(l, m, e).tri(o, r, m).tri(m, r, e); } }
  return p.flip().autoUV();
}

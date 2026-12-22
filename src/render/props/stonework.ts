import type { Paint } from '../geo/Geo';
import { box, lathe, Part, tube, type V3 } from '../geo/Part';
import { noise3 } from '../core/noise';
import type { Kit } from './kit';

const TAU = Math.PI * 2;
const hx = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
/** Hexfarben mischen */
export const mix = (a: string, b: string, t: number) => '#' + [0, 1, 2].map((i) => Math.round(hx(a, i) + (hx(b, i) - hx(a, i)) * t).toString(16).padStart(2, '0')).join('');
/** heller, gleichmäßiger Bildhauerstein: weniger Grundschraffur, damit Faltenwurf lesbar bleibt */
export const carved = (k: Kit, o: Partial<Paint> = {}): Paint => k.stone({ c: mix(k.t.stone, '#ffffff', 0.16), lo: mix(k.t.stoneLo, k.t.stone, 0.6), vary: 0.1, edge: 0.7, topAmt: k.t.mossAmt * 0.4, ...o });

/** Teilesammlung, die vor dem Einbau als Ganzes gekippt, verschoben oder abgeschnitten werden kann. */
export class Bag {
  items: [Part, Paint][] = [];
  add(p: Part, k: Paint) { if (p.f.length) this.items.push([p, k]); return this; }
  each(fn: (p: Part) => void) { for (const it of this.items) fn(it[0]); return this; }
  /** oberhalb (keep=1: unterhalb behalten) einer rauen Bruchfläche abschneiden */
  cut(lim: (x: number, z: number) => number, keep: 1 | -1 = 1) { for (const it of this.items) it[0] = clip(it[0], lim, keep); this.items = this.items.filter((it) => it[0].f.length); return this; }
  into(k: Kit) { for (const [p, q] of this.items) k.add(p, q); }
}

/** Fläche zwischen Punktreihen. Richtet die Außenseite selbst aus. */
export function loft(rings: V3[][], closed = true, cap = false): Part {
  const p = new Part(), n = rings[0]!.length, m = closed ? n : n - 1; let len = 0;
  for (const r of rings) for (const q of r) p.vert(...q);
  for (let j = 0; j < rings.length - 1; j++) {
    const a = rings[j]![0]!, b = rings[j + 1]![0]!, L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 0.01; let u = 0;
    for (let i = 0; i < m; i++) { const q = (i + 1) % n, c = rings[j]![i]!, d = rings[j]![q]!, w = Math.hypot(c[0] - d[0], c[1] - d[1], c[2] - d[2]) || 0.01; p.quad(j * n + i, j * n + q, (j + 1) * n + q, (j + 1) * n + i, [u, len, u + w, len, u + w, len + L, u, len + L]); u += w; }
    len += L;
  }
  if (cap) { const s = (rings.length - 1) * n, r = rings[rings.length - 1]!, c: V3 = [0, 0, 0]; for (const q of r) for (let e = 0; e < 3; e++) c[e]! += q[e]! / n; const o = p.vert(...c); for (let i = 0; i < m; i++) p.tri(s + i, s + ((i + 1) % n), o, [0, 0, 0.1, 0, 0.05, 0.1]); }
  // Orientierung: Normalen müssen vom Ringschwerpunkt weg zeigen
  let sum = 0; const { v, f } = p;
  for (let t = 0; t < (rings.length - 1) * m * 2; t++) {
    const row = Math.floor(t / 2 / m); let cx = 0, cy = 0, cz = 0; for (const q of rings[row]!) { cx += q[0] / n; cy += q[1] / n; cz += q[2] / n; }
    const [a, b, c] = [f[t * 3]! * 3, f[t * 3 + 1]! * 3, f[t * 3 + 2]! * 3], ux = v[b]! - v[a]!, uy = v[b + 1]! - v[a + 1]!, uz = v[b + 2]! - v[a + 2]!, wx = v[c]! - v[a]!, wy = v[c + 1]! - v[a + 1]!, wz = v[c + 2]! - v[a + 2]!;
    sum += (uy * wz - uz * wy) * (v[a]! - cx) + (uz * wx - ux * wz) * (v[a + 1]! - cy) + (ux * wy - uy * wx) * (v[a + 2]! - cz);
  }
  return sum < 0 ? p.flip() : p;
}

/** Netz an einer Höhenfläche schneiden; die Bruchfläche wird aufgeraut geschlossen. */
export function clip(src: Part, lim: (x: number, z: number) => number, keep: 1 | -1 = 1, cap = true): Part {
  const p = new Part(), s: number[] = [], map = new Map<number, number>(), cuts = new Map<number, number>(), edge: number[] = [], { v, f } = src, nv = v.length / 3;
  for (let i = 0; i < nv; i++) s.push((lim(v[i * 3]!, v[i * 3 + 2]!) - v[i * 3 + 1]!) * keep);
  if (s.every((q) => q >= 0)) return src;
  const at = (i: number) => { let q = map.get(i); if (q === undefined) map.set(i, (q = p.vert(v[i * 3]!, v[i * 3 + 1]!, v[i * 3 + 2]!))); return q; };
  const mid = (a: number, b: number) => { const k = a < b ? a * nv + b : b * nv + a; let q = cuts.get(k); if (q === undefined) { const t = s[a]! / (s[a]! - s[b]!); cuts.set(k, (q = p.vert(v[a * 3]! + (v[b * 3]! - v[a * 3]!) * t, v[a * 3 + 1]! + (v[b * 3 + 1]! - v[a * 3 + 1]!) * t, v[a * 3 + 2]! + (v[b * 3 + 2]! - v[a * 3 + 2]!) * t))); } return q; };
  for (let t = 0; t < f.length; t += 3) {
    const poly: number[] = []; let e0 = -1, e1 = -1;
    for (let i = 0; i < 3; i++) { const a = f[t + i]!, b = f[t + ((i + 1) % 3)]!, ka = s[a]! >= 0, kb = s[b]! >= 0; if (ka) poly.push(at(a)); if (ka !== kb) { const q = mid(a, b); poly.push(q); if (ka) e0 = q; else e1 = q; } }
    for (let i = 1; i + 1 < poly.length; i++) p.tri(poly[0]!, poly[i]!, poly[i + 1]!);
    if (e0 >= 0 && e1 >= 0) edge.push(e0, e1);
  }
  if (cap && edge.length) { let x = 0, y = 0, z = 0; for (const e of edge) { x += p.v[e * 3]! / edge.length; y += p.v[e * 3 + 1]! / edge.length; z += p.v[e * 3 + 2]! / edge.length; } const c = p.vert(x, y - 0.05 * keep, z); for (let i = 0; i < edge.length; i += 2) p.tri(edge[i + 1]!, edge[i]!, c); }
  return p.autoUV();
}
/** vergrautes Bauholz */
export const timber = (k: Kit, o: Partial<Paint> = {}): Paint => k.wood({ c: mix(k.t.wood, k.t.stone, 0.32), lo: mix(k.t.woodLo, k.t.wood, 0.35), ...o });
/** Fahnentuch: kräftige Regionsfarbe, hell genug für die Schraffur */
export const pennant = (k: Kit, c = k.t.cloth): Paint => k.cloth({ c: mix(c, '#ffffff', 0.3), lo: mix(c, '#ffffff', 0.05), noAo: true });
/** Stickerei: flacher, unschraffierter Goldton (glow knapp über der Schwelle, zu dunkel für den Lichtschein) */
export const STITCH: Paint = { c: '#8f7c48', glow: 0.52, vary: 0.03, edge: 0, noAo: true };
/** Zeichen der Finsternis (Ring mit Strahlen) als flaches Emblem in der x/y-Ebene */
export function emblem(s: number): Part {
  const p = new Part(), n = 14, ring = [s * 0.62, s * 0.4]; for (let i = 0; i < n; i++) for (const r of ring) { const a = (i / n) * TAU; p.vert(Math.sin(a) * r, Math.cos(a) * r, 0); } for (let i = 0; i < n; i++) { const m = (i + 1) % n; p.quad(i * 2, i * 2 + 1, m * 2 + 1, m * 2); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, l = s * (i % 2 ? 0.8 : 1), q = new Part(); q.vert(Math.sin(a - 0.19) * s * 0.66, Math.cos(a - 0.19) * s * 0.66, 0); q.vert(Math.sin(a) * l, Math.cos(a) * l, 0); q.vert(Math.sin(a + 0.19) * s * 0.66, Math.cos(a + 0.19) * s * 0.66, 0); p.add(q.tri(0, 2, 1).autoUV()); } return p.autoUV();
}
/** Schwarze Sonne: Tuschescheibe hinter goldenem Strahlenkranz */
export const DISC: Paint = { c: '#160f24', glow: 0.52, vary: 0, edge: 0, noAo: true };
export const disc = (r: number): Part => { const p = new Part(), n = 14; p.vert(0, 0, 0); for (let i = 0; i < n; i++) p.vert(Math.sin((i / n) * TAU) * r, Math.cos((i / n) * TAU) * r, 0); for (let i = 0; i < n; i++) p.tri(0, 1 + ((i + 1) % n), 1 + i); return p.autoUV(); };
/** raue Bruchhöhe mit Neigung */
export const jag = (y: number, amp: number, sx = 0, sz = 0, freq = 4, seed = 1) => (x: number, z: number) => y + sx * x + sz * z + (noise3(x * freq + 7, seed * 1.7, z * freq, seed) - 0.5) * 2 * amp;

/** tiefer Schatten (Fensterhöhlen, Kapuzeninneres): dichte Schraffur statt schwarzer Farbe */
export const shade = (k: Kit, c = mix(k.t.stoneLo, k.t.stone, 0.35)): Paint => ({ c, lo: '#000000', y0: 1e3, y1: 1e3 + 1, vary: 0.05, edge: 0, surf: 1 });

export interface WallOpts { bh?: number; bw?: number; top?: (x: number) => number; hole?: (x: number, y: number) => boolean; /** Rückseite: voll gefast oder flach (Innenseiten) */ back?: 'full' | 'flat' | 'none'; bevel?: number; out?: number; rough?: number }
/**
 * Mauerwerk im flachen Raum (x entlang, y hoch, z Dicke, Vorderseite +z) aus gefasten Steinen; nur sichtbare Seiten erhalten Flächen.
 * Liefert drei Steinsorten und die hellen Grate (Fasen), die danach gebogen oder gedreht werden können.
 */
export function wallParts(k: Kit, w: number, h: number, d: number, o: WallOpts = {}): Part[] {
  const bh = o.bh ?? 0.5, bw = o.bw ?? 0.92, rows = Math.max(1, Math.round(h / bh)), H = h / rows, e = o.bevel ?? 0.06, out = o.out ?? 0.05, grid: [number, number][][] = [], parts = [new Part(), new Part(), new Part(), new Part()], ridge = parts[3]!;
  for (let r = 0; r < rows; r++) { const row: [number, number][] = []; let x = -w / 2 - (r % 2 ? bw * k.rnd(0.35, 0.6) : 0); while (x < w / 2 - 0.02) { const a = Math.max(x, -w / 2); let b = Math.min(x + bw * k.rnd(0.72, 1.28), w / 2); if (w / 2 - b < bw * 0.3) b = w / 2; x = b; const c = (a + b) / 2, y = (r + 0.5) * H; if (b - a < 0.1 || (o.top && y > o.top(c)) || o.hole?.(c, y)) continue; row.push([a, b]); } grid.push(row); }
  const bevel = (p: Part, a: readonly number[], b: readonly number[]) => { const cp = (i: number) => ridge.vert(p.v[i * 3]!, p.v[i * 3 + 1]!, p.v[i * 3 + 2]!), A = a.map(cp), B = b.map(cp); for (let i = 1; i < 4; i++) { const n = (i + 1) % 4; ridge.quad(A[i]!, A[n]!, B[n]!, B[i]!); } };
  const has = (r: number, x: number) => !!grid[r]?.some(([a, b]) => x > a && x < b);
  grid.forEach((row, r) => { for (const [a0, b0] of row) {
    const p = parts[k.r.chance(0.24) ? 1 : k.r.chance(0.2) ? 2 : 0]!, g = 0.012, a = a0 + g, b = b0 - g, y0 = r * H + g, y1 = (r + 1) * H - g, z1 = d / 2 + k.rnd(-0.3, 1) * out, z0 = -d / 2 - (o.back && o.back !== 'full' ? 0 : k.rnd(-0.3, 1) * out), j = () => k.rnd(-0.5, 0.5) * e;
    const ring = (z: number, q: number) => [p.vert(a + q + (q && j()), y0 + q + (q && j()), z), p.vert(b - q + (q && j()), y0 + q + (q && j()), z), p.vert(b - q + (q && j()), y1 - q + (q && j()), z), p.vert(a + q + (q && j()), y1 - q + (q && j()), z)] as const;
    const F = ring(z1, e), M = ring(z1 - e, 0), full = !o.back || o.back === 'full', N = ring(full ? z0 + e : z0, 0); p.quad(F[0], F[1], F[2], F[3]); bevel(p, M, F);
    const up = has(r + 1, a0 + 0.08) && has(r + 1, (a0 + b0) / 2) && has(r + 1, b0 - 0.08), show = [r > 0 && !has(r - 1, (a0 + b0) / 2), !has(r, b0 + 0.05), !up, !has(r, a0 - 0.05)]; for (let i = 0; i < 4; i++) if (show[i]) { const n = (i + 1) % 4; p.quad(N[i]!, N[n]!, M[n]!, M[i]!); }
    if (full) { const B = ring(z0, e); p.quad(B[1], B[0], B[3], B[2]); bevel(p, B, N); } else if (o.back === 'flat') p.quad(N[1], N[0], N[3], N[2]);
  } });
  for (const p of parts) if (p.f.length) p.autoUV(); if (o.rough !== 0) for (const p of parts) p.rough(o.rough ?? 0.022, 2.2, k.r.int(0, 99)); return parts;
}
/** Mauer einbauen; xf formt (Biegen/Drehen/Verschieben) */
export function wall(k: Kit, w: number, h: number, d: number, o: WallOpts & { xf?: (p: Part) => Part } = {}, paint: Paint = k.stone({ c: mix(k.t.stone, '#ffffff', 0.1), lo: mix(k.t.stoneLo, k.t.stone, 0.42) })) {
  const [a, b, c, e] = wallParts(k, w, h, d, o), y: Partial<Paint> = { y0: 0, y1: h }; [[a!, paint], [b!, { ...paint, c: k.t.rock, topAmt: (paint.topAmt ?? 0) * 0.6 }], [c!, { ...paint, lo: paint.c, topAmt: Math.min(1, (paint.topAmt ?? 0) * 1.5) }], [e!, { ...paint, c: mix(paint.c, '#fff4dc', 0.6), lo: mix(paint.c, '#fff4dc', 0.35), topAmt: 0, surf: 0 }]].forEach((q) => { const [p, m] = q as [Part, Paint]; if (p.f.length) k.add(o.xf ? o.xf(p) : p, { ...m, ...y }); });
}
/** Mauer um einen Kreis biegen; x = 0 liegt bei +Z */
export const wrap = (R: number, taper = 0) => (p: Part) => p.map((x, y, z) => { const a = x / R, r = R + z - y * taper; return [Math.sin(a) * r, y, Math.cos(a) * r]; });
/** unregelmäßig gestufte Abbruchlinie zwischen Stützpunkten [x, y] */
export const profileTop = (pts: [number, number][], amp = 0.35, seed = 1) => (x: number) => { let y = pts[pts.length - 1]![1]; if (x <= pts[0]![0]) y = pts[0]![1]; else for (let i = 1; i < pts.length; i++) if (x <= pts[i]![0]) { const a = pts[i - 1]!, b = pts[i]!; y = a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); break; } return y + (noise3(x * 1.6, seed, 4, seed) - 0.5) * 2 * amp; };

/** Keilsteinbogen in der x/y-Ebene um (0, cy); Winkel von 0 (rechts) bis π (links) */
export function voussoirs(k: Kit, r0: number, r1: number, d: number, n: number, o: { cy?: number; from?: number; to?: number; point?: number; key?: boolean; bevel?: number; /** Streuung der Steinhöhe und -tiefe */ vary?: number; /** fehlende Steine */ miss?: number[] } = {}): Part {
  const p = new Part(), a0 = 0, a1 = Math.PI, sp = o.point ?? 0;
  for (let i = o.from ?? 0; i < (o.to ?? n); i++) {
    if (o.miss?.includes(i)) continue; const vr = o.vary ?? 0.03; const b0 = a0 + ((a1 - a0) * i) / n + 0.008, b1 = a0 + ((a1 - a0) * (i + 1)) / n - 0.008, key = o.key !== false && i === (n - 1) / 2, R1 = r1 + (key ? 0.14 : k.rnd(-0.7 * vr, vr)), D = d + (key ? 0.12 : k.rnd(-vr, vr)), b = box(1, 1, 1, o.bevel ?? 0.05);
    p.add(b.map((x, y, z) => { const a = b1 + (b0 - b1) * (x + 0.5), r = r0 + (R1 - r0) * y, s = 1 + sp * Math.sin(a) ** 3; return [Math.cos(a) * r, (o.cy ?? 0) + Math.sin(a) * r * s, z * D]; }));
  }
  return p.f.length ? p.rough(0.015, 3, 5) : p;
}

/** Kannelierte Säulentrommel; cut bricht sie oben ab. Beide Enden geschlossen. */
export function drum(r0: number, r1: number, h: number, flutes = 10, depth = 0.13): Part { const g = Math.min(0.035, h * 0.1); return lathe([[0.001, 0], [r0 * 0.93, 0], [r0, g], [(r0 + r1) / 2 * 1.008, h * 0.5], [r1, h - g], [r1 * 0.93, h]], flutes * 2, depth); }
/** Säulenfuß: Plinthe und zwei Wülste. Höhe 0.44·s */
export function columnBase(b: Bag, r: number, k: Paint) {
  b.add(box(r * 2.9, 0.2, r * 2.9, 0.04).rough(0.015, 2), k); b.add(lathe([[r * 1.36, 0.2], [r * 1.42, 0.26], [r * 1.32, 0.33], [r * 1.12, 0.36], [r * 1.22, 0.41], [r * 1.14, 0.47], [r * 1.02, 0.5]], 14), k);
}
/** Kapitell mit zwei Kränzen eingerollter Blätter und Deckplatte; Ursprung an der Unterkante */
export function capital(b: Bag, r: number, k: Paint) {
  b.add(lathe([[r * 0.98, -0.02], [r * 1.12, 0.03], [r * 1.0, 0.07], [r * 0.98, 0.3], [r * 1.25, 0.52], [r * 1.35, 0.56]], 12), k);
  const leaf = (h: number, out: number, w: number) => { const q = new Part(), P: [number, number, number][] = [[0.02, 0, 0.8], [0.05, h * 0.55, 1], [out * 0.6, h * 0.92, 0.8], [out, h * 0.86, 0.45], [out * 0.92, h * 0.68, 0.12]]; for (const [z, y, ww] of P) { q.vert(-w * ww, y, z - 0.03); q.vert(0, y, z + 0.035); q.vert(w * ww, y, z - 0.03); } for (let i = 0; i < 4; i++) { const a = i * 3; q.quad(a, a + 1, a + 4, a + 3).quad(a + 1, a + 2, a + 5, a + 4); } return q.autoUV(); };
  for (let i = 0; i < 8; i++) b.add(leaf(0.3, r * 0.42, r * 0.36).move(0, 0.04, r * 0.98).rotY((i / 8) * TAU), k);
  for (let i = 0; i < 4; i++) b.add(leaf(0.54, r * 0.85, r * 0.42).move(0, 0.06, r * 0.98).rotY((i / 4) * TAU + Math.PI / 4), k);
  b.add(box(r * 2.55, 0.15, r * 2.55, 0.05, 2).map((x, y, z) => { const q = 1 - 0.13 * (1 - (Math.min(Math.abs(x), Math.abs(z)) / (r * 1.27)) ** 2); return [x * q, y, z * q]; }).move(0, 0.56, 0), k);
}
/** Säulenschaft aus versetzten Trommeln ab y; liefert Oberkante */
export function shaft(k: Kit, b: Bag, r: number, y: number, hs: number[], paint: Paint, slip = 0.03) { let q = r; for (const h of hs) { const n = q * 0.965; b.add(drum(q, n, h - 0.01).rotY(k.rnd(0, 0.6)).rough(0.012, 3).move(k.rnd(-1, 1) * slip, y, k.rnd(-1, 1) * slip), paint); y += h; q = n; } return y; }

/** Zinnenkranz in einer Reihe entlang x */
export function merlons(k: Kit, w: number, h: number, d: number, n: number, paint: Paint, xf: (p: Part) => Part, skip: (i: number) => boolean = () => false) { const s = w / n; for (let i = 0; i < n; i++) { if (skip(i)) continue; const x = -w / 2 + (i + 0.5) * s; k.add(xf(box(s * 0.6, h * k.rnd(0.92, 1.06), d, 0).rough(0.03, 2, i).move(x, 0, 0)), paint); k.add(xf(box(s * 0.68, 0.12, d * 1.16, 0).rotX(k.rnd(-0.04, 0.04)).move(x, h, 0)), paint); } }
/** kantiger Balken zwischen zwei Punkten */
export function beam(a: V3, b: V3, w: number, h = w, seed = 0): Part {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz), ring = (y: number, q: number): V3[] => [[-w / 2 * q, y, h / 2 * q], [w / 2 * q, y, h / 2 * q], [w / 2 * q, y, -h / 2 * q], [-w / 2 * q, y, -h / 2 * q]];
  const p = loft([ring(L, 1), ring(L * 0.62, 1.06), ring(L * 0.3, 0.97), ring(0, 1.03)], true, true); p.quad(3, 2, 1, 0, [0, 0, w, 0, w, h, 0, h]).rough(w * 0.14, 1.7, seed); for (let i = 0; i < p.uv.length; i += 2) p.uv[i]! += seed * 0.37;
  return p.rotX(Math.acos(Math.max(-1, Math.min(1, dy / L)))).rotY(Math.atan2(dx, dz)).move(a[0], a[1], a[2]);
}
/** Seil/Stange */
export const rope = (a: V3, b: V3, sag: number, r = 0.022): Part => { const pts: V3[] = []; for (let i = 0; i <= 5; i++) { const t = i / 5; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t]); } return tube(pts, [r], 4); };
/**
 * Seitenflächen für den Schattenton vorbereiten: Grate und Mulden (im Tonwert schon enthalten) zusätzlich in die Kolorierung legen,
 * damit Falten und Fugen auch in der flachen Schattenlasur lesbar sind; danach den Tonwert senkrechter Flächen anheben.
 */
export function relight(k: Kit, side = 1.65) {
  const { tone, nor, col, mat } = k.g; let sum = 0, n = 0; for (let i = 0; i < tone.length; i++) if (mat[i * 4]! < 0.5 && Math.abs(nor[i * 3 + 1]!) < 0.6) { sum += tone[i]!; n++; } const mean = sum / Math.max(1, n);
  for (let i = 0; i < tone.length; i++) { if (mat[i * 4]! >= 0.5) continue; const t = Math.min(1, Math.max(0, (0.8 - Math.abs(nor[i * 3 + 1]!)) * 2.5)), f = Math.min(1.75, Math.max(0.62, 1.4 * (tone[i]! / mean) ** 2)), q = 1 + (f - 1) * t; for (let c = 0; c < 3; c++) col[i * 3 + c] = Math.min(1, col[i * 3 + c]! * q); tone[i]! *= 1 + (side - 1) * t; }
}
/** Efeuteppich an einer Wand (Vorderseite +z): dicht an der Kante, in Zungen auslaufend */
export function creeper(k: Kit, w: number, h: number, n: number, xf: (p: Part) => Part) {
  const p = new Part(), sd = k.r.int(0, 99); for (let i = 0; i < n * 0.62; i++) { const u = k.rnd(-0.5, 0.5), L = h * (0.25 + 0.75 * noise3(u * 4.5, sd, 1, sd)), y = -(k.r.next() ** 1.3) * L, s = k.rnd(0.19, 0.29) * (1 + y / h * 0.3), a = k.rnd(-0.6, 0.6), q = new Part(); q.vert(0, 0, 0.05); q.vert(s * 0.62, -s * 0.5, 0.11); q.vert(0, -s * 1.25, 0.15); q.vert(-s * 0.62, -s * 0.5, 0.11); p.add(q.quad(0, 3, 2, 1).rotZ(a).move(u * w, y, k.rnd(0, 0.05))); }
  k.add(xf(p), k.leaf({ sway: 0, move: { kind: 'canopy', a: 0.018 }, c: mix(k.t.leafB, '#ffffff', 0.15), lo: k.t.leafB, vary: 0.2 }));
}
/** Schutthaufen aus gestaffelten Quadern; größere Brocken innen */
export function heap(k: Kit, n: number, r: number, s: number, x: number, z: number, paint: Paint) { for (let i = 0; i < n; i++) { const t = i / n, a = i * 2.39996 + k.rnd(-0.4, 0.4), d = Math.sqrt(t) * r, q = s * (1.15 - t * 0.6) * k.rnd(0.75, 1.25); k.add(box(q * k.rnd(1.1, 1.7), q * k.rnd(0.7, 1), q, i < n * 0.6 ? q * 0.13 : 0).rough(q * 0.09, 3, i).rotX(k.rnd(-0.45, 0.45)).rotZ(k.rnd(-0.45, 0.45)).rotY(k.rnd(0, 6.28)).move(x + Math.sin(a) * d, (1 - t) * s * 0.7 - q * 0.25, z + Math.cos(a) * d), paint); } }

import { fbm3, noise3, ridge3 } from '../core/noise';

export type V3 = [number, number, number];
/** Verformbares Dreiecksnetz mit geteilten Punkten; UV je Ecke in Metern (v läuft entlang der Faser). */
export class Part {
  v: number[] = []; f: number[] = []; uv: number[] = [];
  vert(x: number, y: number, z: number) { this.v.push(x, y, z); return this.v.length / 3 - 1; }
  tri(a: number, b: number, c: number, uv?: number[]) { this.f.push(a, b, c); if (uv) this.uv.push(...uv); return this; }
  quad(a: number, b: number, c: number, d: number, uv?: [number, number, number, number, number, number, number, number]) {
    this.f.push(a, b, c, a, c, d); if (uv) this.uv.push(uv[0], uv[1], uv[2], uv[3], uv[4], uv[5], uv[0], uv[1], uv[4], uv[5], uv[6], uv[7]); return this;
  }
  /** UV je Fläche entlang ihrer Hauptachse projizieren */
  autoUV() {
    const { v, f } = this; this.uv = [];
    for (let i = 0; i < f.length; i += 3) {
      const a = f[i]! * 3, b = f[i + 1]! * 3, c = f[i + 2]! * 3, ux = v[b]! - v[a]!, uy = v[b + 1]! - v[a + 1]!, uz = v[b + 2]! - v[a + 2]!, wx = v[c]! - v[a]!, wy = v[c + 1]! - v[a + 1]!, wz = v[c + 2]! - v[a + 2]!;
      const nx = Math.abs(uy * wz - uz * wy), ny = Math.abs(uz * wx - ux * wz), nz = Math.abs(ux * wy - uy * wx);
      for (const p of [a, b, c]) nx > ny && nx > nz ? this.uv.push(v[p + 2]!, v[p + 1]!) : ny > nz ? this.uv.push(v[p]!, v[p + 2]!) : this.uv.push(v[p]!, v[p + 1]!);
    } return this;
  }
  map(fn: (x: number, y: number, z: number) => V3) { const v = this.v; for (let i = 0; i < v.length; i += 3) { const r = fn(v[i]!, v[i + 1]!, v[i + 2]!); v[i] = r[0]; v[i + 1] = r[1]; v[i + 2] = r[2]; } return this; }
  move(x: number, y: number, z: number) { return this.map((a, b, c) => [a + x, b + y, c + z]); }
  scale(x: number, y = x, z = x) { this.map((a, b, c) => [a * x, b * y, c * z]); if (x * y * z < 0) this.flip(); return this; }
  flip() { for (let i = 0; i < this.f.length; i += 3) { const t = this.f[i]!; this.f[i] = this.f[i + 1]!; this.f[i + 1] = t; if (this.uv.length) for (let k = 0; k < 2; k++) { const u = this.uv[i * 2 + k]!; this.uv[i * 2 + k] = this.uv[i * 2 + 2 + k]!; this.uv[i * 2 + 2 + k] = u; } } return this; }
  rotX(a: number) { const s = Math.sin(a), c = Math.cos(a); return this.map((x, y, z) => [x, y * c - z * s, y * s + z * c]); }
  rotY(a: number) { const s = Math.sin(a), c = Math.cos(a); return this.map((x, y, z) => [x * c + z * s, y, z * c - x * s]); }
  rotZ(a: number) { const s = Math.sin(a), c = Math.cos(a); return this.map((x, y, z) => [x * c - y * s, x * s + y * c, z]); }
  /** Punkte unregelmäßig verschieben (Verwitterung) */
  rough(amount: number, freq = 2, seed = 0) { return this.map((x, y, z) => [x + (noise3(x * freq, y * freq, z * freq, seed) - 0.5) * 2 * amount, y + (noise3(x * freq + 9, y * freq, z * freq, seed) - 0.5) * 2 * amount, z + (noise3(x * freq, y * freq, z * freq + 9, seed) - 0.5) * 2 * amount]); }
  taper(y0: number, y1: number, k0: number, k1: number) { return this.map((x, y, z) => { const t = Math.min(1, Math.max(0, (y - y0) / (y1 - y0))), k = k0 + (k1 - k0) * t; return [x * k, y, z * k]; }); }
  bend(k: number, axis = 0) { const s = Math.sin(axis), c = Math.cos(axis); return this.map((x, y, z) => [x + s * k * y * y, y, z + c * k * y * y]); }
  twist(k: number) { return this.map((x, y, z) => { const s = Math.sin(k * y), c = Math.cos(k * y); return [x * c + z * s, y, z * c - x * s]; }); }
  clone() { const p = new Part(); p.v = this.v.slice(); p.f = this.f.slice(); p.uv = this.uv.slice(); return p; }
  add(o: Part) { const b = this.v.length / 3; if (!this.uv.length && this.f.length) this.autoUV(); if (!o.uv.length) o.autoUV(); this.v.push(...o.v); for (const i of o.f) this.f.push(i + b); this.uv.push(...o.uv); return this; }
  /** Oberer Rand abgebrochen: Punkte über einer rauen Bruchkante herunterziehen */
  breakTop(y: number, amp: number, freq = 1.5, seed = 0) { return this.map((x, h, z) => { const lim = y + (noise3(x * freq, 3.3, z * freq, seed) - 0.5) * 2 * amp; return [x, h > lim ? lim + (noise3(x * 5, h, z * 5, seed) - 0.5) * 0.12 : h, z]; }); }
}

/** Quader mit Fasen; segs unterteilt lange Seiten für Verwitterung. */
export function box(w: number, h: number, d: number, bevel = 0.05, segs = 1): Part {
  const p = new Part(), b = Math.min(bevel, w * 0.45, h * 0.45, d * 0.45), H = [w / 2, h / 2, d / 2], idx = new Map<string, number>();
  const at = (x: number, y: number, z: number) => { const k = `${x.toFixed(4)},${y.toFixed(4)},${z.toFixed(4)}`; let i = idx.get(k); if (i === undefined) idx.set(k, (i = p.vert(x, y + h / 2, z))); return i; };
  const L = Math.max(w, h, d), n = (a: number) => Math.max(1, Math.round((segs * a) / L));
  for (let ax = 0; ax < 3; ax++) for (const s of [1, -1]) {
    const u = (ax + 1) % 3, v = (ax + 2) % 3, nu = n(H[u]! * 2), nv = n(H[v]! * 2), hu = H[u]! - b, hv = H[v]! - b;
    const P = (i: number, j: number) => { const c: V3 = [0, 0, 0]; c[ax] = s * H[ax]!; c[u] = -hu + (2 * hu * i) / nu; c[v] = -hv + (2 * hv * j) / nv; return at(...c); };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) s > 0 ? p.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)) : p.quad(P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j));
    // Fase zwischen +ax/s und +u/t
    if (b > 0) for (const t of [1, -1]) for (let j = 0; j < nv; j++) {
      const A = (j2: number): V3 => { const c: V3 = [0, 0, 0]; c[ax] = s * H[ax]!; c[u] = t * hu; c[v] = -hv + (2 * hv * j2) / nv; return c; }, B = (j2: number): V3 => { const c: V3 = [0, 0, 0]; c[ax] = s * (H[ax]! - b); c[u] = t * H[u]!; c[v] = -hv + (2 * hv * j2) / nv; return c; };
      const a0 = at(...A(j)), a1 = at(...A(j + 1)), b0 = at(...B(j)), b1 = at(...B(j + 1)); s * t > 0 ? p.quad(a0, b0, b1, a1) : p.quad(a0, a1, b1, b0);
    }
  }
  if (b > 0) for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) {
    const a = at(sx * H[0]!, sy * (H[1]! - b), sz * (H[2]! - b)), c = at(sx * (H[0]! - b), sy * H[1]!, sz * (H[2]! - b)), e = at(sx * (H[0]! - b), sy * (H[1]! - b), sz * H[2]!);
    sx * sy * sz > 0 ? p.tri(a, c, e) : p.tri(a, e, c);
  }
  return p.autoUV();
}
/** Rotationskörper aus [Radius, Höhe]-Profil. flute: Kanneluren-Tiefe */
export function lathe(profile: [number, number][], sides = 10, flute = 0, capTop = true): Part {
  const p = new Part(), rows = profile.length; let len = 0;
  const lens = profile.map((q, i) => (len += i ? Math.hypot(q[0] - profile[i - 1]![0], q[1] - profile[i - 1]![1]) : 0));
  for (const [r, y] of profile) for (let i = 0; i < sides; i++) { const a = (i / sides) * Math.PI * 2, k = r * (1 - (i % 2 ? flute : 0)); p.vert(Math.sin(a) * k, y, Math.cos(a) * k); }
  const rm = Math.max(...profile.map((q) => q[0])), W = (Math.PI * 2 * rm) / sides;
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < sides; i++) { const n = (i + 1) % sides; p.quad(j * sides + i, j * sides + n, (j + 1) * sides + n, (j + 1) * sides + i, [i * W, lens[j]!, (i + 1) * W, lens[j]!, (i + 1) * W, lens[j + 1]!, i * W, lens[j + 1]!]); }
  if (capTop && profile[rows - 1]![0] > 0.001) { const c = p.vert(0, profile[rows - 1]![1], 0), b = (rows - 1) * sides, R = profile[rows - 1]![0]; for (let i = 0; i < sides; i++) { const n = (i + 1) % sides, a = (i / sides) * 6.283, a2 = (n / sides) * 6.283; p.tri(b + i, b + n, c, [Math.sin(a) * R, Math.cos(a) * R, Math.sin(a2) * R, Math.cos(a2) * R, 0, 0]); } }
  return p;
}
/** Röhre entlang eines Pfads (Äste, Wurzeln, Hörner, Rippen). Rahmen per Paralleltransport. */
export function tube(path: V3[], radii: number[], sides = 6, wobble = 0, seed = 0): Part {
  const p = new Part(), n = path.length; let nx = 0, ny = 0, nz = 0, len = 0; const lens: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = path[Math.max(0, i - 1)]!, b = path[Math.min(n - 1, i + 1)]!; let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
    if (!i) { if (Math.abs(ty) < 0.9) { nx = tz; nz = -tx; } else nx = 1; } else len += Math.hypot(path[i]![0] - path[i - 1]![0], path[i]![1] - path[i - 1]![1], path[i]![2] - path[i - 1]![2]);
    lens.push(len); const d = nx * tx + ny * ty + nz * tz; nx -= d * tx; ny -= d * ty; nz -= d * tz; const m = Math.hypot(nx, ny, nz) || 1; nx /= m; ny /= m; nz /= m;
    const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx, [cx, cy, cz] = path[i]!, r = radii[Math.min(i, radii.length - 1)]!;
    for (let k = 0; k < sides; k++) { const an = (k / sides) * Math.PI * 2, rr = r * (1 + wobble * (noise3(k * 1.7, i * 0.6, seed, seed) - 0.5) * 2), c = Math.cos(an) * rr, s = Math.sin(an) * rr; p.vert(cx + nx * c + bx * s, cy + ny * c + by * s, cz + nz * c + bz * s); }
  }
  const W = (Math.PI * 2 * Math.max(...radii)) / sides;
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < sides; k++) { const m = (k + 1) % sides; p.quad(i * sides + k, i * sides + m, (i + 1) * sides + m, (i + 1) * sides + k, [k * W, lens[i]!, (k + 1) * W, lens[i]!, (k + 1) * W, lens[i + 1]!, k * W, lens[i + 1]!]); }
  for (const e of [0, n - 1]) { if (radii[Math.min(e, radii.length - 1)]! < 0.012) continue; const c = p.vert(...path[e]!); for (let k = 0; k < sides; k++) { const m = (k + 1) % sides, uv = [0, 0, 0.1, 0, 0.05, 0.1]; e ? p.tri(e * sides + k, e * sides + m, c, uv) : p.tri(m, k, c, uv); } }
  return p;
}
const T = (1 + Math.sqrt(5)) / 2;
export function ico(r = 1, detail = 1): Part {
  const p = new Part(); for (const q of [[-1, T, 0], [1, T, 0], [-1, -T, 0], [1, -T, 0], [0, -1, T], [0, 1, T], [0, -1, -T], [0, 1, -T], [T, 0, -1], [T, 0, 1], [-T, 0, -1], [-T, 0, 1]]) { const l = Math.hypot(q[0]!, q[1]!, q[2]!); p.vert(q[0]! / l, q[1]! / l, q[2]! / l); }
  p.f = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  for (let d = 0; d < detail; d++) { const m = new Map<number, number>(), f: number[] = [], mid = (a: number, b: number) => { const k = a < b ? a * 65536 + b : b * 65536 + a; let i = m.get(k); if (i === undefined) { const x = p.v[a * 3]! + p.v[b * 3]!, y = p.v[a * 3 + 1]! + p.v[b * 3 + 1]!, z = p.v[a * 3 + 2]! + p.v[b * 3 + 2]!, l = Math.hypot(x, y, z); m.set(k, (i = p.vert(x / l, y / l, z / l))); } return i; };
    for (let i = 0; i < p.f.length; i += 3) { const a = p.f[i]!, b = p.f[i + 1]!, c = p.f[i + 2]!, x = mid(a, b), y = mid(b, c), z = mid(c, a); f.push(a, x, z, b, y, x, c, z, y, x, y, z); } p.f = f; }
  return p.scale(r).autoUV();
}
/** Behauener Fels: Kugel mit Ebenenschnitten und Graten, unten abgeflacht. */
export function rock(sx: number, sy: number, sz: number, seed: number, detail = 2, cuts = 7): Part {
  const p = ico(1, detail), pl: [number, number, number, number][] = [];
  for (let i = 0; i < cuts; i++) { const a = noise3(i * 3.7, seed * 1.3, 1, 11) * 6.283 + i * 2.4, y = noise3(i * 5.1, seed, 2, 12) * 1.5 - 0.35, l = Math.hypot(1, y); pl.push([Math.cos(a) / l, y / l, Math.sin(a) / l, 0.62 + noise3(i, seed, 3, 13) * 0.25]); }
  return p.map((x, y, z) => { let k = 1 + fbm3(x * 1.3 + seed, y * 1.3, z * 1.3, 3, seed) * 0.3; x *= k; y *= k; z *= k; for (const [a, b, c, d] of pl) { const o = x * a + y * b + z * c - d; if (o > 0) { x -= a * o * 0.92; y -= b * o * 0.92; z -= c * o * 0.92; } } k = 1 + (ridge3(x * 3 + seed, y * 3, z * 3, 2, seed) - 0.6) * 0.12; return [x * k * sx, Math.max(-0.35, y * k) * sy, z * k * sz]; }).autoUV();
}
/** Extrudiertes Polygon (x/y-Ebene, gegen den Uhrzeigersinn) mit Tiefe in z und kleiner Fase. */
export function plate(poly: [number, number][], depth: number, bevel = 0.02): Part {
  const p = new Part(), n = poly.length; let cx = 0, cy = 0; for (const q of poly) { cx += q[0] / n; cy += q[1] / n; }
  const ring = (z: number, inset: number) => { const s = p.v.length / 3; for (const [x, y] of poly) { const dx = x - cx, dy = y - cy, l = Math.hypot(dx, dy) || 1; p.vert(x - (dx / l) * inset, y - (dy / l) * inset, z); } return s; };
  const a = ring(depth / 2, bevel), b = ring(depth / 2 - bevel, 0), c = ring(-depth / 2 + bevel, 0), d = ring(-depth / 2, bevel);
  for (let i = 0; i < n; i++) { const m = (i + 1) % n; p.quad(b + i, b + m, a + m, a + i); p.quad(c + i, c + m, b + m, b + i); p.quad(d + i, d + m, c + m, c + i); }
  const f = p.vert(cx, cy, depth / 2), g = p.vert(cx, cy, -depth / 2); for (let i = 0; i < n; i++) { const m = (i + 1) % n; p.tri(a + i, a + m, f); p.tri(d + m, d + i, g); }
  return p.autoUV();
}
/** Gebogenes Blatt/Halm, wächst in +y und neigt sich nach +z. Beidseitig sichtbar (Material doppelseitig). */
export function blade(len: number, width: number, curve: number, segs = 3, fold = 0.25): Part {
  const p = new Part();
  for (let i = 0; i <= segs; i++) { const t = i / segs, w = width * 0.5 * (t < 0.35 ? 0.55 + t * 1.3 : 1) * (t > 0.35 ? 1 - ((t - 0.35) / 0.65) ** 1.4 : 1), a = curve * t, y = curve ? (Math.sin(a) / curve) * len : t * len, z = curve ? ((1 - Math.cos(a)) / curve) * len : 0; if (i === segs) p.vert(0, y, z); else { p.vert(-w, y, z); p.vert(0, y + fold * w * Math.sin(a), z - fold * w * Math.cos(a)); p.vert(w, y, z); } }
  for (let i = 0; i < segs; i++) { const a = i * 3; if (i === segs - 1) p.tri(a, a + 1, a + 3).tri(a + 1, a + 2, a + 3); else p.quad(a, a + 1, a + 4, a + 3).quad(a + 1, a + 2, a + 5, a + 4); }
  return p.autoUV();
}

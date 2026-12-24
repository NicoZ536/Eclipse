import { flutter } from '../../core/move';
import { SURF, type Paint } from '../../geo/Geo';
import { noise3 } from '../../core/noise';
import { Part, rock } from '../../geo/Part';
import type { Kit } from '../../props/kit';
import { leafString, shadeFrom } from '../../props/foliage';

/** Farbe aufhellen (k > 0) oder abdunkeln (k < 0) */
export function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16), f = (s: number) => { const c = (n >> s) & 255; return Math.round(k > 0 ? c + (255 - c) * k : c * (1 + k)); }; return '#' + ((f(16) << 16) | (f(8) << 8) | f(0)).toString(16).padStart(6, '0');
}
export interface Layer { y0: number; y1: number; /** Vor-/Rücksprung in z */ off: number; /** Breitenfaktor */ w?: number; paint: Paint }
/**
 * Geschichteter Fels: jede Bank aus einzelnen, versetzt gebrochenen Blöcken mit Stirn nach +Z. `bow` rundet die Enden zurück,
 * damit sich benachbarte Module zu Vorsprüngen und Kehlen überlappen.
 */
export function strata(k: Kit, layers: Layer[], o: { w: number; depth: number; bow: number; amp?: number; seed: number; block?: [number, number]; top?: (x: number, i: number) => number }) {
  const s = o.seed, amp = o.amp ?? 0.5;
  layers.forEach((l, i) => {
    const p = new Part(), W = o.w * (l.w ?? 1) * k.rnd(0.94, 1.04), [b0, b1] = o.block ?? [0.7, 1.5]; let x = -W / 2;
    const front = (q: number) => l.off - o.bow * Math.abs((2 * q) / W) ** 2.6 + (noise3(q * 0.75 + s, s * 1.7, i * 0.22) - 0.5) * 2 * amp;
    while (x < W / 2 - 0.05) {
      let e = Math.min(W / 2, x + k.rnd(b0, b1)); if (W / 2 - e < b0 * 0.5) e = W / 2; const f = k.rnd(-0.11, 0.13), y1 = l.y1 - (o.top ? o.top((x + e) / 2, i) : 0) + k.rnd(-0.05, 0.05), y0 = l.y0 - 0.04, bev = Math.min(0.09, (y1 - y0) * 0.3);
      if (y1 - y0 < 0.12) { x = e; continue; }
      const m = (x + e) / 2 + k.rnd(-0.15, 0.15) * (e - x), xs = e - x > 0.95 ? [x + 0.015, x + 0.1, m, e - 0.1, e - 0.015] : [x + 0.015, x + 0.09, e - 0.09, e - 0.015], n = xs.length, back = -o.depth, base = p.v.length / 3;
      const zz = xs.map((q, j) => front(q) + f + (j === 0 || j === n - 1 ? -0.13 : k.rnd(-0.04, 0.06)));
      for (let j = 0; j < n; j++) p.vert(xs[j]!, y0, zz[j]! - 0.03); for (let j = 0; j < n; j++) p.vert(xs[j]!, y1 - bev + k.rnd(-0.02, 0.02), zz[j]! + 0.02); for (let j = 0; j < n; j++) p.vert(xs[j]!, y1, zz[j]! - bev); for (let j = 0; j < n; j++) p.vert(xs[j]! * 0.96, y1 - 0.02, back);
      for (let j = 0; j < n - 1; j++) for (let r = 0; r < 3; r++) { const a = base + r * n + j; p.quad(a, a + 1, a + n + 1, a + n); }
      // Stirnseiten der Blöcke bis zur Rückwand
      const lb = p.vert(x + 0.02, y0, back), rb = p.vert(e - 0.02, y0, back); p.quad(lb, base, base + n, base + 3 * n).tri(base + n, base + 2 * n, base + 3 * n); const R = base + n - 1; p.quad(R, rb, R + 3 * n, R + n).tri(R + n, R + 3 * n, R + 2 * n); x = e;
    }
    if (p.f.length) k.add(p.autoUV(), { y0: l.y0 - 0.25, y1: l.y1, ...l.paint });
  });
}
/** Unregelmäßige, geschichtete Platte (Scholle): Oberseite eben, Rand gebrochen, Unterseite spitz zulaufend auf Tiefe `deep`. */
export function floe(rx: number, rz: number, top: number, thick: number, deep: number, seed: number, n = 11): Part {
  const p = new Part(), ang = (i: number) => (i / n) * 6.283, rad = (i: number, q: number) => 0.78 + noise3(i * 1.9, seed, q) * 0.44;
  const ring = (y: number, k: number, q: number, jy: number) => { for (let i = 0; i < n; i++) { const a = ang(i), r = rad(i, q) * k; p.vert(Math.sin(a) * rx * r, y + (noise3(i * 1.3, seed, q + 5) - 0.5) * jy, Math.cos(a) * rz * r); } };
  ring(top, 0.94, 1, 0.03); ring(top - thick * 0.22, 1, 1, 0.05); ring(top - thick, 0.86, 1, 0.2); if (deep > 0) { ring(top - thick - deep * 0.32, 0.62, 2, 0.35 * deep); ring(top - thick - deep * 0.68, 0.33, 3, 0.4 * deep); }
  const rings = deep > 0 ? 5 : 3; for (let r = 0; r < rings - 1; r++) for (let i = 0; i < n; i++) { const m = (i + 1) % n; p.quad((r + 1) * n + i, (r + 1) * n + m, r * n + m, r * n + i); }
  const c = p.vert(0, top + 0.01, 0); for (let i = 0; i < n; i++) p.tri(i, (i + 1) % n, c); if (deep > 0) { const t = p.vert(rx * 0.08, top - thick - deep, rz * 0.05); for (let i = 0; i < n; i++) p.tri((rings - 1) * n + ((i + 1) % n), (rings - 1) * n + i, t); }
  return p.autoUV();
}
/** Zug aus verwachsenen Basaltsäulen: geschlossene, senkrecht gerillte Stirn nach +Z, gemeinsame Bank als Oberseite, hinten unregelmäßig in den Hang abfallend. cols = [x0, x1, z Stirn, Höhe] von links nach rechts. */
export function palisade(cols: [number, number, number, number][], back: number, seed: number, y0 = -0.5): Part {
  const p = new Part(), J = (x: number, q: number) => noise3(x * 1.3, seed, q); for (const [a, b, z, h] of cols) {
    const w = b - a, c = Math.min(0.16, w * 0.24), e = Math.min(0.14, w * 0.25), mid = (x: number) => z + (back - z) * (0.4 + J(x, 1) * 0.3), hm = (x: number) => h + (J(x, 2) - 0.6) * 0.5, q: [number, number][] = [[a, mid(a)], [a, z - c], [a + w * 0.24, z], [b - w * 0.24, z], [b, z - c], [b, mid(b)]], n = q.length, base = p.v.length / 3;
    for (const [x, d] of q) p.vert(x, y0, d); q.forEach(([x, d], i) => p.vert(x, i && i < n - 1 ? h - e : hm(x), d)); q.forEach(([x, d], i) => p.vert(x, i && i < n - 1 ? h : hm(x), i && i < n - 1 ? d - e * 1.3 : d));
    for (let r = 0; r < 2; r++) for (let i = 0; i < n - 1; i++) p.quad(base + r * n + i, base + r * n + i + 1, base + (r + 1) * n + i + 1, base + (r + 1) * n + i); for (let i = 1; i < n - 1; i++) p.tri(base + 2 * n, base + 2 * n + i, base + 2 * n + i + 1);
    // Rückenabfall
    const B = [a, b].map((x) => [p.vert(x * 0.84, h * (0.12 + J(x, 3) * 0.3), back + (J(x, 4) - 0.5) * 0.9), p.vert(x * 0.84, y0, back)] as const), A = [base + 2 * n, base + 3 * n - 1] as const; p.quad(B[0]![0], A[0], A[1], B[1]![0]); p.quad(B[0]![1], base, A[0], B[0]![0]); p.quad(base + n - 1, B[1]![1], B[1]![0], A[1]);
  } return p.autoUV();
}
/** freistehende Basaltsäule mit 5 bis 7 ungleichen Seiten und schräger, teils abgeplatzter Bruchfläche */
export function column(r: number, h: number, seed: number, y0 = -0.5): Part {
  const p = new Part(), n = 5 + Math.floor(noise3(seed, 4, 1) * 2.99), tx = (noise3(seed, 1, 1) - 0.5) * 1.1, tz = (noise3(seed, 2, 1) - 0.5) * 0.9 - 0.12, a0 = noise3(seed, 3, 1) * 6, chip = Math.floor(noise3(seed, 6, 2) * n), R = (i: number) => r * (0.8 + noise3(i * 2.3, seed, 5) * 0.36), e = Math.min(0.12, r * 0.24);
  for (const [y, k, t] of [[y0, 1.04, 0], [h - e, 1, 1], [h, 1 - e / r, 1]] as const) for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 6.283, x = Math.sin(a) * R(i) * k, z = Math.cos(a) * R(i) * k; p.vert(x, y + t * (x * tx + z * tz) - (t && i === chip ? r * 0.7 : 0), z); }
  for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const m = (i + 1) % n; p.quad(j * n + i, j * n + m, j * n + n + m, j * n + n + i); } const c = p.vert(0, h - r * 0.05, 0); for (let i = 0; i < n; i++) p.tri(2 * n + i, 2 * n + ((i + 1) % n), c); return p.autoUV();
}
/** Säulenbündel als Akzent: eine Hauptsäule, daneben wenige sehr verschieden dicke mit Höhensprüngen; Fuß im Geröll */
export function cluster(k: Kit, n: number, R: number, H: number, seed: number, paint: (i: number) => Paint) {
  const rs = [1, 0.62, 0.78, 0.36, 0.5, 0.3, 0.66], hs = [1, 0.66, 0.36, 0.82, 0.2, 0.52, 0.12]; for (let i = 0; i < n; i++) { const r = R * rs[i % 7]! * k.rnd(0.9, 1.1), a = i * 2.1 + seed, d = i ? R * 0.86 + r * 0.72 : 0; k.add(column(r, H * hs[i % 7]! * k.rnd(0.92, 1.06) + 0.15, seed * 13 + i).rotX(i ? 0.05 : 0).rotY(a).move(Math.sin(a) * d, 0, Math.cos(a) * d), paint(i)); }
}
/** Kantige Splitterspitze (Obsidian, Kristall, Felsnadel) */
export function spike(r: number, h: number, sides: number, lean: number, seed: number): Part {
  const p = new Part(), a0 = noise3(seed, 1, 4) * 6; for (const [y, k] of [[-0.3, 1], [h * 0.3, 0.92], [h * 0.72, 0.55]] as const) for (let i = 0; i < sides; i++) { const a = a0 + (i / sides) * 6.283, q = r * k * (0.75 + noise3(i * 1.7, seed, y) * 0.5); p.vert(Math.sin(a) * q + lean * (y / h) * h, y, Math.cos(a) * q); }
  for (let j = 0; j < 2; j++) for (let i = 0; i < sides; i++) { const m = (i + 1) % sides; p.quad(j * sides + i, j * sides + m, (j + 1) * sides + m, (j + 1) * sides + i); } const t = p.vert(lean * h, h, 0); for (let i = 0; i < sides; i++) p.tri(2 * sides + i, 2 * sides + ((i + 1) % sides), t); return p.autoUV();
}
/** kleiner Findling */
export function boulder(k: Kit, x: number, y: number, z: number, s: number, seed: number, paint: Paint, flat = 0.75) { k.add(rock(s, s * flat, s * 0.85, seed, 1, 6).rotY(seed * 1.7).move(x, y, z), paint); }
/** hängende Blattranke vor einer Fläche */
export function hang(k: Kit, x: number, y: number, z: number, len: number, c = k.t.leafB) { k.add(leafString([[x, y, z - 0.12], [x + 0.05, y - 0.06, z + 0.04], [x + k.rnd(-0.12, 0.12), y - len * 0.55, z + 0.05], [x + k.rnd(-0.15, 0.15), y - len, z + 0.03]], 0.24, 0.27, () => k.r.next(), 0.7), k.leaf({ sway: 0, c, move: flutter(y, len, 0, x * 0.31 + y * 0.17, Math.min(0.09, 0.02 + len * 0.05)) })); }

/** Schneelast der Frostkrone, angewehter Sand der Wüste; `moss` ist dort die Farbe der Auflage */
export const snowPaint = (k: Kit, o: Partial<Paint> = {}): Paint => ({ c: k.t.moss, lo: k.t.id === 'lightsands' ? '#8a6250' : '#7f91b8', smooth: true, surf: SURF.leaf, gloss: 0, vary: 0.04, edge: 0.12, noAo: true, ...o });
/** Eiszapfen und Eiskrusten: matt, heller Grat */
export const icePaint = (k: Kit, o: Partial<Paint> = {}): Paint => ({ c: '#c3dcea', lo: '#6f94b6', surf: SURF.plain, gloss: 0, vary: 0.12, edge: 0.5, noAo: true, ...o });
/**
 * Schneepolster auf einer Kante entlang x: hinten dünn, vorn gewölbt und um `over` überhängend (Wechte). `bow` biegt die Vorderkante wie bei `strata` zurück.
 * Enden laufen flach aus, damit Nachbarn als einzelne Kissen lesbar bleiben. 12 Dreiecke je Abschnitt.
 */
export function snowCap(k: Kit, w: number, d: number, x: number, y: number, z: number, o: { h?: number; over?: number; bow?: number; ry?: number; rz?: number; back?: number; paint?: Partial<Paint> } = {}) {
  const p = new Part(), h = o.h ?? 0.22, over = o.over ?? 0.05, n = Math.max(2, Math.min(6, Math.round(w / 0.5))), s = k.rnd(0, 90), R: [number, number][] = [[-0.5, -0.04], [-0.44, o.back ?? 0.6], [-0.12, 0.92], [0.14, 1], [0.37, 0.8], [0.5, 0.24], [0.44, -0.12]];
  for (let i = 0; i <= n; i++) { const t = (i / n) * 2 - 1, e = Math.sqrt(Math.max(0, 1 - Math.abs(t) ** 5)) * 0.72 + 0.28, q = noise3(t * w * 1.2 + s, s, 1, 23), H = h * e * (0.45 + q * 1.1), f = over * (0.35 + 1.3 * noise3(t * w * 1.3 + s, 4, s, 24)); R.forEach(([a, b], j) => p.vert((t * w) / 2, b * H + (j > 0 && j < 5 ? (noise3(t * w * 1.6 + s, j * 1.9, s, 31) - 0.5) * Math.min(h * 0.9, d * 0.2) : 0), a * d * (0.9 + 0.1 * e) + (j < 2 ? (noise3(t * w * 1.1 + s, 8, s, 32) - 0.5) * d * 0.3 : j > 3 ? f - (o.bow ?? 0) * Math.abs(t) ** 2.6 : 0))); }
  for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const a = i * 7 + j; p.quad(a, a + 1, a + 8, a + 7); }
  /* flache Mulden im Halbton, damit große Polster nicht leer wirken */ const i0 = k.g.tone.length; k.add(p.rotZ(o.rz ?? 0).rotY(o.ry ?? 0).move(x, y, z), snowPaint(k, { y0: y - h * 0.9, y1: y + h * 0.7, ...o.paint })); shadeFrom(k.g, i0, (X, Y, Z) => (Y < y - 0.02 ? 0.8 : 0.5 + 1.02 * noise3(X * 1.3 + s, 1, Z * 1.3, 28)));
}
/** Schneelast eines Nadelbaums: runde Lappen statt Zacken, mit dicker Kante. 9 Dreiecke je Lappen */
export function snowSkirt(len: number, n: number, droop: number, seed: number): Part {
  const p = new Part(), m = n * 3, a0 = noise3(seed, 1, 2, 29) * 6; p.vert(0, len * 0.22, 0);
  for (const [q, y] of [[1, 0], [0.93, -0.13]] as const) for (let i = 0; i < m; i++) { const l = Math.floor(i / 3), d = (i % 3 ? 0.86 : 0.52) * (0.78 + noise3(l * 1.9, seed, 3, 29) * 0.5) * len, a = a0 + ((i + (i % 3 === 1 ? 0.12 : i % 3 === 2 ? -0.12 : 0)) / m) * 6.283; p.vert(Math.sin(a) * d * q, -droop * (d / len) ** 1.4 * len * 0.8 + y * len * 0.7, Math.cos(a) * d * q); }
  for (let i = 0; i < m; i++) { const b = 1 + i, c = 1 + ((i + 1) % m); p.tri(0, b, c).quad(b, b + m, c + m, c); } return p.autoUV();
}
/** Schneehaufen, am Boden auslaufend */
export function snowHeap(k: Kit, x: number, z: number, r: number, h: number, seed: number, y = 0, sz = 0.8) {
  const p = new Part(), n = 9; for (const [q, u] of [[1, -0.12], [0.78, 0.36], [0.42, 0.82]] as const) for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, e = 0.8 + noise3(i * 1.7, seed, q * 2, 25) * 0.4; p.vert(Math.sin(a) * r * q * e, u * h * (0.85 + noise3(i, seed, q, 26) * 0.3), Math.cos(a) * r * sz * q * e); }
  for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const m = (i + 1) % n; p.quad(j * n + i, j * n + m, j * n + n + m, j * n + n + i); } const c = p.vert(-r * 0.08, h, 0); for (let i = 0; i < n; i++) p.tri(2 * n + i, 2 * n + ((i + 1) % n), c); k.add(p.move(x, y, z), snowPaint(k, { y0: y - h * 0.5, y1: y + h * 0.8 }));
}
/** Reihe ungleicher Eiszapfen unter einer Kante, in Gruppen statt gleichmäßig. 4 Dreiecke je Zapfen */
export function icicles(k: Kit, x0: number, x1: number, y: number, z: number, n: number, len: number, bow = 0) {
  const p = new Part(), s = k.rnd(0, 90), m = (x0 + x1) / 2, W = Math.max(0.1, (x1 - x0) / 2); for (let i = 0; i < n; i++) { const x = x0 + ((i + k.rnd(0.2, 0.8)) / n) * (x1 - x0), g = noise3(x * 1.7 + s, s, 2, 27), l = len * (0.18 + 1.25 * g * g) * k.rnd(0.7, 1.15), r = 0.03 + l * 0.07, zz = z - bow * Math.abs((x - m) / W) ** 2.6, b = [p.vert(x - r, y, zz), p.vert(x, y, zz + r), p.vert(x + r, y, zz), p.vert(x, y, zz - r)] as const, t = p.vert(x + k.rnd(-0.02, 0.02), y - l, zz); for (let j = 0; j < 4; j++) p.tri(b[j]!, t, b[(j + 1) % 4]!); }
  k.add(p.autoUV(), icePaint(k, { y0: y - len, y1: y }));
}

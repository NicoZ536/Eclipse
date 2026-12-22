import type { Paint } from '../../geo/Geo';
import { noise3 } from '../../core/noise';
import { Part, rock } from '../../geo/Part';
import type { Kit } from '../../props/kit';
import { leafString } from '../../props/foliage';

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
/** sechseckige Basaltsäule mit schräger Bruchfläche */
export function hexColumn(r: number, h: number, seed: number, y0 = -0.4): Part {
  const p = new Part(), tx = (noise3(seed, 1, 1) - 0.5) * 0.5, tz = (noise3(seed, 2, 1) - 0.5) * 0.5, a0 = noise3(seed, 3, 1);
  for (const [y, k, t] of [[y0, 1.02, 0], [h - 0.05, 1, 1], [h, 0.86, 1]] as const) for (let i = 0; i < 6; i++) { const a = a0 + (i / 6) * 6.283, x = Math.sin(a) * r * k, z = Math.cos(a) * r * k; p.vert(x, y + t * (x * tx + z * tz), z); }
  for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) { const m = (i + 1) % 6; p.quad(j * 6 + i, j * 6 + m, j * 6 + 6 + m, j * 6 + 6 + i); } const c = p.vert(0, h, 0); for (let i = 0; i < 6; i++) p.tri(12 + i, 12 + ((i + 1) % 6), c); return p.autoUV();
}
/** Kantige Splitterspitze (Obsidian, Kristall, Felsnadel) */
export function spike(r: number, h: number, sides: number, lean: number, seed: number): Part {
  const p = new Part(), a0 = noise3(seed, 1, 4) * 6; for (const [y, k] of [[-0.3, 1], [h * 0.3, 0.92], [h * 0.72, 0.55]] as const) for (let i = 0; i < sides; i++) { const a = a0 + (i / sides) * 6.283, q = r * k * (0.75 + noise3(i * 1.7, seed, y) * 0.5); p.vert(Math.sin(a) * q + lean * (y / h) * h, y, Math.cos(a) * q); }
  for (let j = 0; j < 2; j++) for (let i = 0; i < sides; i++) { const m = (i + 1) % sides; p.quad(j * sides + i, j * sides + m, (j + 1) * sides + m, (j + 1) * sides + i); } const t = p.vert(lean * h, h, 0); for (let i = 0; i < sides; i++) p.tri(2 * sides + i, 2 * sides + ((i + 1) % sides), t); return p.autoUV();
}
/** kleiner Findling */
export function boulder(k: Kit, x: number, y: number, z: number, s: number, seed: number, paint: Paint, flat = 0.75) { k.add(rock(s, s * flat, s * 0.85, seed, 1, 6).rotY(seed * 1.7).move(x, y, z), paint); }
/** hängende Blattranke vor einer Fläche */
export function hang(k: Kit, x: number, y: number, z: number, len: number, c = k.t.leafB) { k.add(leafString([[x, y, z - 0.12], [x + 0.05, y - 0.06, z + 0.04], [x + k.rnd(-0.12, 0.12), y - len * 0.55, z + 0.05], [x + k.rnd(-0.15, 0.15), y - len, z + 0.03]], 0.24, 0.27, () => k.r.next(), 0.7), k.leaf({ sway: 0, c })); }

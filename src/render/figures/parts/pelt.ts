/** Fell: feine Zotteln auf jeder Tuchfläche und ein Pelzkragen. Zotteln hängen an denselben Knochen wie ihr Untergrund. */
import type { V3 } from '../core/rig';
import type { Paint, Sculpt, Skin } from '../core/sculpt';

const PI = Math.PI, lerp = (a: number, b: number, t: number) => a + (b - a) * t, one = (x: number) => Math.min(1, Math.max(0, x)), pick = (i: number, k: number) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
export interface TuftOpt { rows: number; cols: number; /** Länge als Anteil der Bahn */ len: number; lift?: number; v0?: number; v1?: number; /** Breite gegen den Spaltenabstand */ w?: number; /** Außenseite, falls die Fläche andersherum läuft */ side?: 1 | -1; /** Dichte 0..1 */ fill?: number }
/** Versetzte Reihen gegabelter Zotteln in wechselnden Tönen. */
export function tufts(s: Sculpt, f: { fn: (u: number, v: number) => V3; skin: Skin }, tones: Paint[], o: TuftOpt) {
  const up = o.lift ?? 0.022, sd = o.side ?? 1, e = 0.03;
  s.later(() => {
    const out = (u: number, v: number, k: number): V3 => { const p = f.fn(one(u), one(v)), a = f.fn(one(u + e), one(v)), b = f.fn(one(u - e), one(v)), c = f.fn(one(u), one(v + e)), d = f.fn(one(u), one(v - e)), x = [a[0] - b[0], a[1] - b[1], a[2] - b[2]] as const, y = [c[0] - d[0], c[1] - d[1], c[2] - d[2]] as const, n: V3 = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = (Math.hypot(n[0], n[1], n[2]) || 1) * sd; return [p[0] + (n[0] / l) * k, p[1] + (n[1] / l) * k, p[2] + (n[2] / l) * k]; };
    const tri = (a: number, b: number, c: number) => (sd > 0 ? s.tri(a, b, c) : s.tri(a, c, b));
    tones.forEach((p, m) => { const part = s.begin({ skin: f.skin, crease: 75, noOcc: true, line: false });
      for (let j = 0; j < o.rows; j++) for (let i = 0; i < o.cols; i++) { const q = pick(i, j), r = pick(j + 3, i); if (Math.floor(q * 97) % tones.length !== m || r > (o.fill ?? 1)) continue;
        const u = (i + 0.5 + (j % 2) * 0.5 + (q - 0.5) * 0.35) / (o.cols + 0.5), v = lerp(o.v0 ?? 0.04, o.v1 ?? 0.86, (j + (r - 0.5) * 0.35) / Math.max(1, o.rows - 1)), w = ((o.w ?? 0.62) / o.cols) * (0.8 + 0.4 * r), l = o.len * (0.7 + q * 0.6), sw = (r - 0.5) * w * 1.4, V = (x: number, y: number, h: number, sh: number) => s.vert(out(u + x, v + y, h), p, f.skin, one(u + x), one(v + y), sh);
        const a = V(-w, 0, 0.003, 0.6), b = V(w, 0, 0.003, 0.6), h = V(sw * 0.3, l * 0.42, up, 1.25), c = V(-w * 0.75 + sw * 0.4, l * 0.5, 0.006, 0.6), d = V(w * 0.75 + sw * 0.4, l * 0.5, 0.006, 1), t = V(sw, l, up * 0.5, 1.1); tri(a, h, c); tri(a, b, h); tri(b, d, h); tri(c, h, t); tri(h, d, t); }
      s.end(part); });
  });
}
/** Pelzkragen: Wulst um Hals und Schultern mit drei dichten Zottelreihen. */
export function peltCollar(s: Sculpt, base: Paint, tones: Paint[], o: { /** halbe Breite und Tiefe außen */ w: number; d: number; y?: number; drop?: number; cols?: number; rows?: number; len?: number; lift?: number; /** Öffnung vorn (rad) */ gap?: number; skin?: Skin; r0?: number }) {
  const n = s.rig.at('neck'), y = o.y ?? n[1] + 0.02, drop = o.drop ?? 0.1, g = o.gap ?? 0, sk = o.skin ?? ['chest', 'shL', 'shR'], r0 = o.r0 ?? 0.085;
  const fn = (u: number, v: number): V3 => { const a = lerp(g, 2 * PI - g, u), k = Math.sin(v * PI * 0.62) / Math.sin(PI * 0.62), arch = Math.sin(Math.min(1, v * 1.5) * PI) * 0.032; return [Math.sin(a) * lerp(r0, o.w, k), y + arch - drop * v ** 1.6 * (1 + 0.25 * Math.max(0, Math.cos(a))), Math.cos(a) * lerp(r0, o.d, k) - 0.015]; };
  s.cloth(fn, base, { skin: sk, nu: 22, nv: 4, from: [0, y - drop * 2, 0], thick: 0.012, crease: 75, shade: (u, v) => 0.95 + 0.15 * Math.sin(u * 70) * v }); tufts(s, { fn, skin: sk }, tones, { side: -1, rows: o.rows ?? 3, cols: o.cols ?? 22, len: o.len ?? 0.55, v0: 0.12, v1: 0.72, lift: o.lift ?? 0.028, w: 0.7 });
  return { fn, skin: sk };
}

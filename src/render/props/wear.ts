import type { Paint } from '../geo/Geo';
import { Part, type V3 } from '../geo/Part';

/** Gebrauchsspuren für Baupläne: Risse, Fugen und Nieten auf vorhandenen Flächen, zwei bis fünf Dreiecke je Stück. In der Spielansicht (rund 40 Bildpunkte je Meter) trägt nur, was mindestens 8 bis 10 cm misst; Feineres sieht man erst aus der Nähe. */

/** Risse in Holz */
export const INK: Paint = { c: '#241b17', lo: '#120d0b', vivid: true, vary: 0, edge: 0, noAo: true };

/** Fugen und Risse in Stein */
export const SEAM: Paint = { ...INK, c: '#262428', lo: '#121114' };

const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** Strich von a nach b auf einer Fläche mit Normale n. `even`: überall gleich breit (Fuge), sonst an beiden Enden spitz (Riss). Unter 4 cm Breite geht er in der Spielansicht verloren. */
export function mark(p: Part, a: V3, b: V3, n: V3, w: number, even = false, lift = 0.008) {
  const m = unit(n), d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), s = unit(cross(m, d)), at = (o: V3, side: number): number => p.vert(o[0] + m[0] * lift + s[0] * side, o[1] + m[1] * lift + s[1] * side, o[2] + m[2] * lift + s[2] * side), h = w / 2;
  if (even) { p.quad(at(a, -h), at(b, -h), at(b, h), at(a, h)); return; }
  const mid: V3 = [a[0] + (b[0] - a[0]) * 0.4, a[1] + (b[1] - a[1]) * 0.4, a[2] + (b[2] - a[2]) * 0.4]; p.quad(at(a, 0), at(mid, -h), at(b, 0), at(mid, h));
}
/** Strich im Viereck q eines Röhren- oder Drehkörpers, von (u, t) nach (u, t): u quer 0..1, t längs 0..1 */
export function scratch(p: Part, body: Part, q: number, from: [number, number], to: [number, number], w: number, even = false, lift = 0.008) {
  const [a, b, c, , , d] = body.f.slice(q * 6, q * 6 + 6).map((i): V3 => [body.v[i * 3]!, body.v[i * 3 + 1]!, body.v[i * 3 + 2]!]) as [V3, V3, V3, V3, V3, V3];
  const at = ([u, t]: [number, number]): V3 => [0, 1, 2].map((k) => (a[k]! * (1 - u) + b[k]! * u) * (1 - t) + (d[k]! * (1 - u) + c[k]! * u) * t) as V3, e = (f: V3, g: V3): V3 => [g[0] - f[0], g[1] - f[1], g[2] - f[2]];
  mark(p, at(from), at(to), cross(e(a, c), e(b, d)), w, even, lift);
}
/** Trockenrisse längs der Faser einer Röhre mit `sides` Seiten und `rows` Abschnitten, reihum versetzt */
export function grain(p: Part, body: Part, sides: number, rows: number, n: number, w = 0.045) {
  for (let i = 0; i < n; i++) { const q = ((i * 2) % sides) + (i % rows) * sides, t = 0.08 + ((i * 0.37) % 0.4), l = 0.3 + ((i * 0.23) % 0.2); scratch(p, body, q, [0.42, t], [0.6, Math.min(0.97, t + l)], w); }
}
/** Nietkopf: flacher Fünfkant bei `at`, zeigt nach `out` */
export function stud(p: Part, at: V3, out: V3, r: number, h = r * 0.7) {
  const n = unit(out), u = unit(cross(Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], n)), v = cross(n, u), ring = Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r; return p.vert(at[0] + u[0] * c + v[0] * s, at[1] + u[1] * c + v[1] * s, at[2] + u[2] * c + v[2] * s); }), top = p.vert(at[0] + n[0] * h, at[1] + n[1] * h, at[2] + n[2] * h);
  for (let i = 0; i < 5; i++) p.tri(ring[i]!, ring[(i + 1) % 5]!, top);
}
/** Ecke abgeschlagen: Punkte im Umkreis r um c rücken nach innen */
export const chipped = (p: Part, c: V3, r: number, by = 0.6): Part => p.map((x, y, z) => { const d = Math.hypot(x - c[0], y - c[1], z - c[2]); if (d >= r) return [x, y, z]; const k = (1 - d / r) * by * r, l = Math.hypot(c[0], c[2]) || 1; return [x - (c[0] / l) * k, y - k * 0.5 * Math.sign(c[1]), z - (c[2] / l) * k]; });

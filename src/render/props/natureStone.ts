import { SURF } from '../geo/Geo';
import { ico, lathe, Part, tube, type V3 } from '../geo/Part';
import { noise3 } from '../core/noise';
import { def, type Kit } from './kit';

/** Fels hell anlegen; Schatten kommt aus Bänken und Verdeckung */
const stonePaint = (k: Kit) => k.rock({ y0: -2.5, y1: 1.6, edge: 0.7 });
/** Geschichteter Fels: unregelmäßiges Vieleck, das sich in Bänken nach oben staffelt; einzelne Ecken brechen stufig zurück. */
export function crag(R: number, H: number, layers: number, sides: number, seed: number, stretch = 1): Part {
  const p = new Part(), rn = (a: number, b: number) => noise3(a * 1.83, b * 2.17, seed * 0.91, 33), ang: number[] = [], rad: number[] = [], cut: number[] = [];
  for (let i = 0; i < sides; i++) { ang.push(((i + (rn(i, 1) - 0.5) * 0.75) / sides) * 6.283); rad.push(R * (0.78 + rn(i, 2) * 0.5)); cut.push(rn(i, 3)); }
  const T: number[] = []; let sum = 0; for (let l = 0; l < layers; l++) { const t = 0.55 + rn(l, 9); T.push(t); sum += t; } let y = -0.18 * H, sh = 1; const ring = (l: number, s: number, yy: number, tilt: number) => { const b = p.v.length / 3; for (let i = 0; i < sides; i++) { const back = l > 0 && cut[i]! < 0.18 + l * 0.13 ? 1 - 0.16 * l : 1, d = rad[i]! * s * back * (0.95 + rn(i + 7 * l, 5) * 0.1); p.vert(Math.sin(ang[i]!) * d * stretch + drift(l, 0), yy + (rn(i, l + 11) - 0.5) * tilt, Math.cos(ang[i]!) * d + drift(l, 1)); } return b; }, drift = (l: number, q: number) => (rn(4 + q, 3) - 0.5) * R * 0.22 * l;
  let prev = -1; const band = (a: number, b: number) => { for (let i = 0; i < sides; i++) { const m = (i + 1) % sides; p.quad(a + i, a + m, b + m, b + i); } };
  for (let l = 0; l < layers; l++) { const h = (T[l]! / sum) * H * 1.18, lo = ring(l, sh, y, 0.03 * H); if (prev >= 0) band(prev, lo); const mid = ring(l, sh * 0.985, y + h * 0.8, 0.1 * H), hi = ring(l, sh * 0.9, y + h, 0.1 * H); band(lo, mid); band(mid, hi); prev = hi; y += h; sh *= 0.8 + rn(l, 6) * 0.14; }
  const c = p.vert(drift(layers - 1, 0), y + H * 0.05, drift(layers - 1, 1)); for (let i = 0; i < sides; i++) p.tri(prev + i, prev + ((i + 1) % sides), c); return p.autoUV();
}
const chips = (k: Kit, n: number, r: number, s0: number, s1: number) => { for (let i = 0; i < n; i++) { const a = k.rnd(0, 6.28), d = r * k.rnd(0.85, 1.25), s = k.rnd(s0, s1); k.add(crag(s, s * 0.8, 1, 5, k.r.int(0, 999)).rotX(k.rnd(-0.3, 0.3)).move(Math.sin(a) * d, 0, Math.cos(a) * d), stonePaint(k)); } };
def('rock', 4, (k, v) => {
  k.add(crag(0.6, [0.62, 0.5, 0.8, 0.55][v]!, [2, 2, 3, 2][v]!, 7, v * 7 + 1, 1.15).rotX(0.14).rotZ([0.12, -0.2, 0.1, 0.22][v]!), stonePaint(k)); if (v !== 2) k.add(crag(0.3, 0.32, 1, 6, v + 40).rotZ(-0.2).move(0.66, 0, 0.28), stonePaint(k)); chips(k, 2, 0.75, 0.1, 0.17);
});
def('rock_large', 4, (k, v) => {
  const H = [1.9, 2.5, 1.6, 2.9][v]!; k.add(crag([1.35, 1.15, 1.5, 1.05][v]!, H, v === 2 ? 3 : 4, 8, v * 13 + 5, 1.18).rotX(0.1).rotZ([0.16, -0.14, 0.1, 0.2][v]!), stonePaint(k));
  k.add(crag(0.85, H * 0.55, 3, 7, v + 60).rotZ(-0.18).rotX(0.12).move(1.15, 0, 0.55), stonePaint(k)); k.add(crag(0.6, 0.6, 2, 6, v + 80).rotX(0.2).move(-0.95, 0, 0.95), stonePaint(k)); chips(k, 3, 1.7, 0.14, 0.28);
}, true);

/** Wulstige Korallenröhre */ const polyp = (k: Kit, a: V3, d: V3, len: number, r: number, c: string) => { const e: V3 = [a[0] + d[0] * len, a[1] + d[1] * len, a[2] + d[2] * len], m: V3 = [(a[0] + e[0]) / 2 + k.rnd(-0.06, 0.06), (a[1] + e[1]) / 2, (a[2] + e[2]) / 2 + k.rnd(-0.06, 0.06)]; k.add(tube([a, m, e], [r, r * 0.8, r * 1.05], 6, 0.14, k.r.int(0, 99)), { c, lo: '#1b3a44', vivid: true, vary: 0.08, edge: 0.6, surf: SURF.plain, y0: -0.2, y1: 1 }); return e; };
def('coral', 3, (k, v) => {
  const c = /* kein Rosenrot: Rot gehört gegnerischen Angriffen */ [k.t.glow, '#8c82bc', '#d8a868'][v]!, paint = { c, lo: '#1b3a44', vivid: true, vary: 0.08, edge: 0.6, surf: SURF.plain };
  if (v === 1) for (let i = 0; i < 5; i++) { // Tellerkoralle: gestaffelte, gewellte Scheiben
    const a = i * 2.3, r = 0.52 - i * 0.05, y = 0.16 + i * 0.17, x = Math.sin(a) * 0.24, z = Math.cos(a) * 0.24; k.add(lathe([[0.07, y - 0.12], [r * 0.7, y - 0.02], [r, y + 0.05], [r * 0.93, y + 0.075], [r * 0.3, y + 0.03]], 12, 0.13).map((X, Y, Z) => [X + x, Y + Math.sin(Math.atan2(X, Z) * 4 + i) * 0.045 * Math.hypot(X, Z) / r, Z + z]), paint); k.add(lathe([[r * 0.9, y + 0.07], [r * 1.02, y + 0.075], [r * 1.0, y + 0.03]], 12, 0.13, false).map((X, Y, Z) => [X + x, Y + 0.012 + Math.sin(Math.atan2(X, Z) * 4 + i) * 0.045 * Math.hypot(X, Z) / r, Z + z]), { c: '#f3d9cf', vary: 0.04, edge: 0, noAo: true }); }
  else if (v === 0) for (let i = 0; i < 5; i++) { const a = i * 1.257, b = polyp(k, [Math.sin(a) * 0.14, -0.05, Math.cos(a) * 0.14], [Math.sin(a) * 0.55, 0.85, Math.cos(a) * 0.55], k.rnd(0.4, 0.6), 0.12, c); for (let j = 0; j < 2; j++) { const q = a + (j ? 0.9 : -0.7), e = polyp(k, b, [Math.sin(q) * 0.5, 0.86, Math.cos(q) * 0.5], k.rnd(0.24, 0.42), 0.075, c); k.add(ico(0.075, 0).scale(1, 0.7, 1).move(...e), k.glow(c, 0.7, { move: { kind: 'shine', a: 0.5, d: 0.4, ph: i * 0.2 + j * 0.13 } })); } }
  else for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 0.13 * Math.sqrt(i), h = 0.95 - d * 1.5 + k.rnd(-0.1, 0.1), r = 0.11 + 0.02 * (i % 3), x = Math.sin(a) * d, z = Math.cos(a) * d; k.add(lathe([[r * 0.7, -0.05], [r * 0.85, h * 0.5], [r * 1.15, h * 0.92], [r, h], [r * 0.55, h - 0.07], [0, h - 0.14]], 7).move(x * 1.3, 0, z * 1.3), paint); }
  k.add(crag(0.5, 0.26, 1, 7, v + 3), stonePaint(k));
});

/** Bausteine der Orte hinter vereisten Türen, geteilt von Requisiten, Wänden und Tür; Holz, Stahl, Leinen und Rumpf auch vom Nebelmeer. */
import type { PropKind } from '../../contracts/ids';
import { SURF, type Paint } from '../geo/Geo';
import { box, lathe, Part, tube, type V3 } from '../geo/Part';
import type { Move } from '../core/move';
import { lift, soften } from './frost';
import { def, type Kit, type PropDef } from './kit';
import { horn } from './magicKit';
import { timber } from './stonework';

export const make = (kind: PropKind, n: number, build: PropDef['build'], tall = false) => def(kind, n, (k, v) => { build(k, v); lift(k, 1.9); soften(k, 0.12); }, tall);
export const oak = (k: Kit, o: Partial<Paint> = {}) => timber(k, { c: '#8f6e4c', lo: '#3f2e24', ...o });
export const steel = (k: Kit, o: Partial<Paint> = {}) => k.metal({ c: '#7d8290', lo: '#2a2d38', ...o });
export const linen = (o: Partial<Paint> = {}): Paint => ({ c: '#d8cba8', lo: '#8c7f62', surf: SURF.cloth, vary: 0.08, edge: 0.2, smooth: true, ...o });

/** Geweih: zwei geschwungene Stangen mit je drei Enden, Ansatz bei (x, y, z), Vorderseite +z */
export function antlers(k: Kit, x: number, y: number, z: number, s: number, paint: Paint = k.bone({ lo: '#8a7a5a' })) {
  const p = new Part(); for (const q of [-1, 1]) { const A = (a: number, b: number, c: number): V3 => [x + q * a * s, y + b * s, z + c * s]; p.add(horn(A(0.06, 0, 0), A(0.62, 0.02, 0.1), A(0.6, 0.95, 0.16), 0.085 * s)); p.add(horn(A(0.3, 0.1, 0.05), A(0.34, 0.3, 0.3), A(0.24, 0.56, 0.32), 0.062 * s)); p.add(horn(A(0.48, 0.3, 0.08), A(0.78, 0.34, 0.16), A(0.88, 0.66, 0.2), 0.062 * s)); p.add(horn(A(0.55, 0.58, 0.12), A(0.4, 0.7, 0.2), A(0.34, 0.98, 0.22), 0.055 * s)); } k.add(p, paint);
}
/** Zahnrad in der x/y-Ebene; dreht sich mit `spin` rad/s um seine Achse (0 = steht) */
export function cog(k: Kit, x: number, y: number, z: number, r: number, n: number, th: number, spin: number, wood: Paint, iron: Paint, off = 0) {
  const move: Move | undefined = spin ? { kind: 'whirl', a: 0, d: spin, at: [x, y] } : undefined, S = Math.max(12, n), put = (p: Part, q: Paint) => k.add(p.rotZ(off).move(x, y, z), { ...q, move });
  put(lathe([[r * 0.76, -th / 2], [r, -th / 2], [r, th / 2], [r * 0.76, th / 2], [r * 0.76, -th / 2]], S, 0, false).rotX(Math.PI / 2), wood);
  const t = new Part(); for (let i = 0; i < n; i++) t.add(box((r * 3.1) / n, r * 0.16 + 0.05, th * 0.86, 0.015).move(0, r - 0.03, 0).rotZ((i / n) * 6.2832)); put(t, wood);
  const s = new Part(); for (let i = 0; i < 3; i++) s.add(box(r * 0.17, r * 1.6, th * 0.6, 0.02).move(0, -r * 0.8, 0).rotZ((i / 3) * Math.PI)); put(s, wood); put(lathe([[r * 0.2, -th * 0.7], [r * 0.2, th * 0.7], [r * 0.09, th * 0.95]], 8).rotX(Math.PI / 2), iron);
}
/** Spantquerschnitt eines Boots bei t (-1 Heck … 1 Bug): Punkt j = 0 Kiel … 5 Bord, s = Seite. Länge 2L, Kiel unten */
const HULL = 2.5;
const hull = (t: number, j: number, s: number): V3 => { const u = j / 5, w = 0.92 * (1 - Math.abs(t) ** 2.6) + 0.05, sheer = 0.78 + t * t * 0.42, keel = 0.04 + Math.max(0, Math.abs(t) - 0.6) ** 2 * 2.4; return [s * w * Math.sin(u * 1.57) ** 0.75, keel + (sheer - keel) * (1 - Math.cos(u * 1.57)) ** 0.9, t * HULL]; };
/** Geklinkerter Rumpf von t0 bis t1; `gone` nimmt Planken heraus, die Enden splittern ungleich */
export function boat(k: Kit, t0: number, t1: number, xf: (p: Part) => Part, gone: (s: number, j: number, t: number) => boolean, paint: Paint, trim: Paint) {
  const N = 9, p = new Part(), tr = new Part(); for (const s of [-1, 1]) for (let j = 0; j < 5; j++) { const a0 = t0 > -0.99 ? t0 + ((j * 3 + s + 2) % 5) * 0.05 : t0, a1 = t1 < 0.99 ? t1 - ((j * 2 + s + 1) % 5) * 0.055 : t1; for (let i = 0; i < N; i++) { const a = a0 + ((a1 - a0) * i) / N, b = a0 + ((a1 - a0) * (i + 1)) / N; if (gone(s, j, (a + b) / 2)) continue; const o = 1.035, q = [hull(a, j, s), hull(b, j, s), hull(b, j + 1, s), hull(a, j + 1, s)], v = q.map((c, m) => p.vert(m < 2 ? c[0] * o : c[0], c[1], c[2])); s > 0 ? p.quad(v[0]!, v[3]!, v[2]!, v[1]!) : p.quad(v[0]!, v[1]!, v[2]!, v[3]!); } }
  k.add(xf(p.autoUV()), paint); const span = t1 - t0, R = Math.max(2, Math.round(span * 4)); for (let i = 0; i <= R; i++) { const t = t0 + 0.06 + ((span - 0.12) * i) / R; if (Math.abs(t) > 0.92) continue; tr.add(tube([5, 3, 1, 0].map((j) => { const q = hull(t, j, -1); return [q[0] * 0.94, q[1] + 0.04, q[2]] as V3; }).concat([1, 3, 5].map((j) => { const q = hull(t, j, 1); return [q[0] * 0.94, q[1] + 0.04, q[2]] as V3; })), [0.055], 4)); }
  for (const s of [-1, 1]) if (!gone(s, 4, (t0 + t1) / 2)) tr.add(tube(Array.from({ length: 8 }, (_, i) => { const q = hull(t0 + (span * i) / 7, 5, s); return [q[0] * 1.03, q[1] + 0.02, q[2]] as V3; }), [0.065], 5)); tr.add(tube(Array.from({ length: 8 }, (_, i) => { const q = hull(t0 + (span * i) / 7, 0, 1); return [0, q[1] - 0.03, q[2]] as V3; }), [0.08], 5)); if (t1 > 0.98) tr.add(tube([[0, 0.3, HULL * 0.97], [0, 1.1, HULL * 1.02], [0, 1.55, HULL * 1.06]], [0.09, 0.09, 0.07], 6)); k.add(xf(tr), trim);
}

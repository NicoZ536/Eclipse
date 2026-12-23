/** Bausteine der Orte hinter vereisten Türen, geteilt von Requisiten, Wänden und Tür. */
import type { Paint } from '../geo/Geo';
import { box, lathe, Part, tube, type V3 } from '../geo/Part';
import type { Move } from '../core/move';
import type { Kit } from './kit';
import { horn } from './magicKit';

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

/** Beine und Rücken der Kater auflösen: zwei Glieder auf einen Zielpunkt, ein Bogen zwischen Becken und Brust. */
import * as THREE from 'three';
import type { V3 } from '../core/rig';
import type { ExtraCtx } from '../model';
import type { CatLeg } from './cats_skin';

const V = THREE.Vector3, Q = THREE.Quaternion, X = new V(1, 0, 0), v1 = new V(), v2 = new V(), v3 = new V(), v4 = new V(), ax = new V(), ay = new V(), az = new V(), m4 = new THREE.Matrix4(), e1 = new THREE.Euler();
/** Neigung (+ nach unten), Drehung (+ nach links), Rolle */
export const spin = (x: number, y: number, z: number, out: THREE.Quaternion) => out.setFromEuler(e1.set(x, y, z, 'YXZ'));
export function frame(dir: THREE.Vector3, side: THREE.Vector3, out: THREE.Quaternion) { ay.copy(dir).multiplyScalar(-1).normalize(); az.crossVectors(side, ay); if (az.lengthSq() < 1e-6) az.set(0, 0, 1); az.normalize(); ax.crossVectors(ay, az); return out.setFromRotationMatrix(m4.makeBasis(ax, ay, az)); }
const dirOf = (a: V3, b: V3) => new V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), inv0 = (a: V3, b: V3) => frame(dirOf(a, b), X, new Q()).invert();
interface Rest { u: THREE.Quaternion; m: THREE.Quaternion; f: THREE.Quaternion }
const rests = new WeakMap<CatLeg, [Rest, Rest]>(), seenFrom = (p: V3, m: number): V3 => [m * p[0], p[1], p[2]];
/** Drehung der Glieder in Ruhelage; `right`: rechtes Bein, das Spiegelbild des linken */
export function restOf(L: CatLeg, right: boolean): Rest {
  let both = rests.get(L);
  if (!both) { const of = (m: number): Rest => { const [root, mid, ankle, ball] = [L.root, L.mid, L.ankle, L.ball].map((p) => seenFrom(p, m)) as [V3, V3, V3, V3]; return { u: inv0(root, mid), m: inv0(mid, ankle), f: inv0(ankle, ball) }; }; rests.set(L, (both = [of(1), of(-1)])); }
  return both[right ? 1 : 0];
}
/** Wohin ein Knie eben zeigte und wohin das ganze Bein */ export class Bend { readonly to = new V(); readonly dir = new V(); }
const turnTo = new Q();
/** Bein aus zwei Gliedern von der Wurzel zum Gelenk über dem Fuß; `pole`: wohin Knie oder Ellbogen zeigt; `was`: wohin es eben zeigte, es schwenkt höchstens um `turn` weiter, damit es nie auf die andere Seite springt; `low`: tiefer kommt es nicht */
export function limb(S: ExtraCtx['S'], a: number, L: CatLeg, right: boolean, to: THREE.Vector3, dirPole: THREE.Vector3, side: THREE.Vector3, was: Bend, turn: number, low = -1) {
  const root = S.p[a]!, R = restOf(L, right); v1.copy(to).sub(root); let d = v1.length(); const max = (L.u + L.m) * 0.9985, min = Math.abs(L.u - L.m) + 0.006; if (d > max) { v1.multiplyScalar(max / d); d = max; } else if (d < min) { v1.multiplyScalar(min / (d || 1)); d = min; }
  const dir = v2.copy(v1).divideScalar(d), c = (L.u * L.u + d * d - L.m * L.m) / (2 * d), h = Math.sqrt(Math.max(0, L.u * L.u - c * c)); v3.copy(dirPole).addScaledVector(dir, -dirPole.dot(dir)); if (v3.lengthSq() < 1e-8) v3.set(0, 0, 1); v3.normalize();
  const level = root.y + dir.y * c, lift = Math.sqrt(1 - dir.y * dir.y) * h; // so hoch käme das Knie, wenn es ganz nach oben zeigte
  if (level + v3.y * h < low && lift > 1e-4) { const up = Math.min(1, (low - level) / lift); v4.set(0, 1, 0).addScaledVector(dir, -dir.y).normalize(); v3.addScaledVector(v4, -v3.dot(v4)); if (v3.lengthSq() < 1e-8) v3.crossVectors(v4, dir); v3.normalize().multiplyScalar(Math.sqrt(1 - up * up)).addScaledVector(v4, up); }
  if (was.to.lengthSq() > 0) { const w = was.to.applyQuaternion(turnTo.setFromUnitVectors(was.dir, dir)); w.addScaledVector(dir, -w.dot(dir)).normalize(); const off = Math.atan2(v4.crossVectors(w, v3).dot(dir), w.dot(v3)); if (Math.abs(off) > turn) v3.copy(w).applyAxisAngle(dir, Math.sign(off) * turn); } was.to.copy(v3); was.dir.copy(dir);
  const knee = v4.copy(root).addScaledVector(dir, c).addScaledVector(v3, h); S.p[a + 2]!.copy(root).add(v1); frame(v3.copy(knee).sub(root), side, S.q[a]!).multiply(R.u); S.p[a + 1]!.copy(knee); frame(v3.copy(S.p[a + 2]!).sub(knee), side, S.q[a + 1]!).multiply(R.m);
}
/** Kubischer Bogen zwischen Becken und Brust */
export function bow(a: THREE.Vector3, ta: THREE.Vector3, b: THREE.Vector3, tb: THREE.Vector3, t: number, out: THREE.Vector3) { const t2 = t * t, t3 = t2 * t; return out.set(0, 0, 0).addScaledVector(a, 2 * t3 - 3 * t2 + 1).addScaledVector(ta, t3 - 2 * t2 + t).addScaledVector(b, 3 * t2 - 2 * t3).addScaledVector(tb, t3 - t2); }
/** Pfote, deren Zehen nach `toe` und deren Ballen nach `sole` zeigen */
export function palm(toe: THREE.Vector3, sole: THREE.Vector3, out: THREE.Quaternion) { az.copy(toe).normalize(); ay.copy(sole).multiplyScalar(-1).addScaledVector(az, sole.dot(az)); if (ay.lengthSq() < 1e-6) ay.set(0, 1, 0); ay.normalize(); ax.crossVectors(ay, az); return out.setFromRotationMatrix(m4.makeBasis(ax, ay, az)); }

/** Lagen mit einem Maßstab: Ort, Drehung, Größe. Alles, was an etwas hängt, rechnet damit. */
import * as THREE from 'three';
import type { Rel, V3 } from '../../shape/parts';

export interface Frame { p: THREE.Vector3; q: THREE.Quaternion; s: number }
const DEG = Math.PI / 180, e = new THREE.Euler(), v = new THREE.Vector3(), m = new THREE.Matrix4();
export const frame = (): Frame => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 });
export const copyOf = (a: Frame): Frame => ({ p: a.p.clone(), q: a.q.clone(), s: a.s });
export const turnOf = (r: readonly number[], out = new THREE.Quaternion()) => out.setFromEuler(e.set(r[0]! * DEG, r[1]! * DEG, r[2]! * DEG, 'YXZ'));
export const ofRel = (r: Rel): Frame => ({ p: new THREE.Vector3(...r.p), q: turnOf(r.r), s: r.s });
const round = (x: number, k: number) => Math.round(x * k) / k + 0;
/** Lage als Zahlen, wie sie gespeichert wird: auf Zehntelmillimeter und Hundertstelgrad */
export const toRel = (a: Frame): Rel => { e.setFromQuaternion(a.q, 'YXZ'); return { p: [a.p.x, a.p.y, a.p.z].map((x) => round(x, 1e5)) as V3, r: [e.x, e.y, e.z].map((x) => round(x / DEG, 1e3)) as V3, s: round(a.s, 1e4) || 1e-4 }; };
/** Verschwundenes hat die Größe null; damit ließe sich nichts mehr messen */ const size = (a: Frame) => (Math.abs(a.s) < 1e-4 ? 1e-4 : a.s);
/** Lage `b`, die gegen `a` gemessen ist, im Raum von `a` */
export const under = (a: Frame, b: Frame): Frame => ({ p: b.p.clone().multiplyScalar(size(a)).applyQuaternion(a.q).add(a.p), q: a.q.clone().multiply(b.q), s: size(a) * b.s });
/** Lage von `b`, gemessen gegen `a` */
export const against = (a: Frame, b: Frame): Frame => { const q = a.q.clone().invert(); return { p: b.p.clone().sub(a.p).applyQuaternion(q).divideScalar(size(a)), q: q.multiply(b.q), s: b.s / size(a) }; };
export const blend = (a: Frame, b: Frame, k: number): Frame => (k <= 0 ? a : k >= 1 ? b : { p: a.p.clone().lerp(b.p, k), q: a.q.clone().slerp(b.q, k), s: a.s + (b.s - a.s) * k });
export const matrixOf = (a: Frame, out = new THREE.Matrix4()) => out.compose(a.p, a.q, v.setScalar(a.s));
/** Lage eines Objekts in der Welt */
export function ofMatrix(x: THREE.Matrix4): Frame { const out = frame(), s = new THREE.Vector3(); m.copy(x).decompose(out.p, out.q, s); out.s = (Math.abs(s.x) + Math.abs(s.y) + Math.abs(s.z)) / 3; return out; }
/** Abstand zweier Lagen: Meter und Grad */
export const apart = (a: Frame, b: Frame) => ({ m: a.p.distanceTo(b.p), deg: (2 * Math.acos(Math.min(1, Math.abs(a.q.dot(b.q)) / (a.q.length() * b.q.length())))) / DEG });
/** dieselbe Lage, bis auf Rundung */ export const alike = (a: Frame, b: Frame, k = 1e-7) => { const f = a.q.dot(b.q) < 0 ? -1 : 1; return a.p.distanceTo(b.p) < k && Math.abs(a.s - b.s) < k && Math.abs(a.q.x - b.q.x * f) < k && Math.abs(a.q.y - b.q.y * f) < k && Math.abs(a.q.z - b.q.z * f) < k && Math.abs(a.q.w - b.q.w * f) < k; };
/** Winkel in derselben Umdrehung wie `near`, damit zwischen zwei Schlüsseln nichts wirbelt */ export const nearRel = (r: Rel, near: V3 | undefined): Rel => (near ? { ...r, r: r.r.map((x, i) => x - 360 * Math.round((x - near[i]!) / 360)) as V3 } : r);

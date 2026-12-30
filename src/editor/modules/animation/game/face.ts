/** Mienen über die Knochen des Gesichts. Jede Figur zeigt nur Regler, für die sie Knochen hat. Werte sind örtliche Lagen, wie sie auch das Spiel setzt (parts/fineface.ts, models/cats_pose.ts). */
import * as THREE from 'three';
import type { Local } from '../../../../pack/motion/skeleton';

export interface FaceInfo { key: string; label: string; min: number; max: number; /** Knochen, deren Schlüssel er setzt */ bones: string[] }
/** Gewünschte örtliche Lage eines Knochens */ export interface Goal { bone: string; q?: THREE.Quaternion; p?: THREE.Vector3 }
interface Dial extends FaceInfo { read(L: Local): number; write(L: Local, k: number): Goal[] }
const X = new THREE.Vector3(1, 0, 0), OPEN = 0.11, clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** Blick: Drehung um einen Punkt im Kopf, siehe setMien */ const ARM = new THREE.Vector3(0, -0.03, 0.3);

export function dialsOf(L: Local): Dial[] {
  const r = L.S.rig, H = r.body.head, has = (...l: string[]) => l.every((b) => r.has(b)), id = (b: string) => r.id(b), off = (L: Local, b: string) => L.p[id(b)]!.clone().sub(L.rel[id(b)]!).divideScalar(H), at = (b: string, x: number, y: number, z: number): Goal => ({ bone: b, p: L.rel[id(b)]!.clone().add(new THREE.Vector3(x, y, z).multiplyScalar(H)) }), out: Dial[] = [];
  const add = (key: string, label: string, min: number, max: number, bones: string[], read: Dial['read'], write: Dial['write']) => out.push({ key, label, min, max, bones, read: (l) => clamp(read(l), min, max), write });
  if (has('x_lid', 'x_gaze')) {
    const [lean, tuck] = r.lidWay ?? [r.lidLean ?? 0, 0]; add('lids', 'Augen schließen', 0, 1, ['x_lid'], (l) => -off(l, 'x_lid').y / OPEN, (_l, k) => [at('x_lid', 0, -OPEN * k, 0.012 * k + lean * OPEN * k - tuck * k * k)]);
    const gaze = (l: Local) => { const q = l.q[id('x_gaze')]!; return [(2 * q.y) / 0.0534, (2 * q.x) / -0.04] as const; }, look = (x: number, y: number): Goal[] => { const q = new THREE.Quaternion(-0.02 * y, 0.0267 * x, 0, 1).normalize(), a = ARM.clone().applyQuaternion(q).sub(ARM); return [{ ...at('x_gaze', a.x, a.y, a.z), q }]; };
    add('lookX', 'Blick zur Seite', -1, 1, ['x_gaze'], (l) => gaze(l)[0], (l, k) => look(k, gaze(l)[1])); add('lookY', 'Blick hoch und runter', -1, 1, ['x_gaze'], (l) => gaze(l)[1], (l, k) => look(gaze(l)[0], k));
  }
  if (has('x_browL', 'x_browR')) {
    const both = ['x_browL', 'x_browR'] as const, tilt = (l: Local) => (-2 * Math.asin(clamp(l.q[id('x_browL')]!.z, -1, 1))) / 0.24, turn = (g: number, k: number) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.24 * k * g);
    add('brows', 'Brauen heben', -1, 1.5, [...both], (l) => off(l, 'x_browL').y / 0.018, (_l, k) => both.map((b) => at(b, 0, 0.018 * k, 0))); add('frown', 'Brauen: böse bis bang', -1.5, 1.5, [...both], tilt, (_l, k) => [{ bone: 'x_browL', q: turn(-1, k) }, { bone: 'x_browR', q: turn(1, k) }]);
  }
  if (has('x_mouthL', 'x_mouthR', 'x_jaw')) {
    const talk = (l: Local) => -off(l, 'x_jaw').y / 0.045, smile = (l: Local) => off(l, 'x_mouthL').y / 0.04, corners = (sm: number, tk: number): Goal[] => [at('x_mouthL', 0.042 * sm - 0.012 * tk, 0.04 * sm, -0.008 * sm), at('x_mouthR', -0.042 * sm + 0.012 * tk, 0.04 * sm, -0.008 * sm)];
    add('smile', 'Mund: traurig bis froh', -0.8, 1, ['x_mouthL', 'x_mouthR'], smile, (l, k) => corners(k, clamp(talk(l), 0, 1))); add('talk', 'Mund öffnen', 0, 1, ['x_jaw', 'x_mouthL', 'x_mouthR'], talk, (l, k) => [at('x_jaw', 0, -0.045 * k, -0.006 * k), ...(has('x_teeth') ? [at('x_teeth', 0, -Math.min(0.026, 0.03 * k), 0)] : []), ...corners(clamp(smile(l), -0.8, 1), k)]);
  }
  if (has('x_lidL', 'x_lidR', 'x_eyeL', 'x_eyeR')) {
    /* Das Scharnier des Lids folgt der Augenhöhle; sie steckt in der jetzigen Drehung */ const hinge = (l: Local, b: string) => { const q = l.q[id(b)]!, v = new THREE.Vector3(q.x, q.y, q.z); if (v.lengthSq() < 1e-8) v.copy(X); v.normalize(); if (v.x < 0) v.negate(); return { axis: v, angle: 2 * Math.atan2(q.x * v.x + q.y * v.y + q.z * v.z, q.w) }; }, lids = ['L', 'R'].flatMap((s) => [`x_lid${s}`, ...(has(`x_low${s}`) ? [`x_low${s}`] : [])]);
    add('lids', 'Augen schließen', 0, 1, lids, (l) => (hinge(l, 'x_lidL').angle + 1.15) / 1.35, (l, k) => lids.map((b) => ({ bone: b, q: new THREE.Quaternion().setFromAxisAngle(hinge(l, b).axis, b.startsWith('x_lid') ? lerp(-1.15, 0.2, k) : lerp(1.15, 0.06, k)) })));
    const eyes = ['x_eyeL', 'x_eyeR'], e = new THREE.Euler(), of = (l: Local, b: string) => e.setFromQuaternion(l.q[id(b)]!, 'YXZ'), mid = (l: Local) => (of(l, 'x_eyeL').y + of(l, 'x_eyeR').y) / 2; add('lookX', 'Blick zur Seite', -1, 1, eyes, (l) => mid(l) / 0.5, (l, k) => { const m = mid(l); return eyes.map((b) => { const x = of(l, b).x, y = e.y - m + 0.5 * k; return { bone: b, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, 0, 'YXZ')) }; }); });
    add('lookY', 'Blick hoch und runter', -1, 1, eyes, (l) => -of(l, 'x_eyeL').x / 0.4, (l, k) => eyes.map((b) => { const y = of(l, b).y; return { bone: b, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.4 * k, y, 0, 'YXZ')) }; }));
  }
  if (has('jaw')) add('jaw', 'Maul öffnen', 0, 1, ['jaw'], (l) => (2 * l.q[id('jaw')]!.x) / 0.7, (_l, k) => [{ bone: 'jaw', q: new THREE.Quaternion().setFromAxisAngle(X, 0.7 * k) }]); return out;
}

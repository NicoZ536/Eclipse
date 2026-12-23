import * as THREE from 'three';
import { MOVE } from '../core/move';
import { tablesOf } from './tables';

/** Platz eines Modells samt allem, was seine Bewegung (move.ts) ausschlägt: Mitte (3), halbe Kanten (3), Halbmesser um die Mitte, größter Windausschlag in Metern */
export type Reach = Float32Array;

/** Wind verschiebt höchstens so weit mal Nachgiebigkeit: Böe, Neigung und Flattern bei stärkster Unruhe (Finsternis im Kampf), siehe WIND_GLSL und uMood.w */
const WIND = (1.7 + 0.5) * 2.7 + 0.26;
const LO = new THREE.Vector3(), HI = new THREE.Vector3(), P = new THREE.Vector3(), PAD = new THREE.Vector3();

/** Raum, den Punkt i im Lauf der Bewegung einnimmt, als LO..HI. Die Faktoren sind die Höchstausschläge aus MOVE_GLSL. */
function sweep(g: THREE.BufferGeometry, i: number) {
  P.fromBufferAttribute(g.attributes.position as THREE.BufferAttribute, i); LO.copy(P); HI.copy(P); const mv = g.attributes.aMove?.array; if (!mv || !mv[i * 4]) return;
  const kind = mv[i * 4]!, a = (mv[i * 4 + 1]! / 255) ** 2, w = mv[i * 4 + 3]! / 255, uv = g.attributes.aUv!, u = uv.getX(i) * 32, v = uv.getY(i) * 32; PAD.set(0, 0, 0);
  if (kind === MOVE.flame) PAD.set(a, a * 3.3, a); else if (kind === MOVE.cloth) PAD.set(a * 2.4, 0, a * 2.4); else if (kind === MOVE.canopy) PAD.set(0, a * 2, 0); else if (kind === MOVE.hang) PAD.set(a * 1.8, 0, a * 1.8); else if (kind === MOVE.hover) PAD.set(a, a, a);
  else if (kind === MOVE.turn || kind === MOVE.whirl) { const r = Math.hypot(u, v); P.x -= u; if (kind === MOVE.turn) P.z -= v; else P.y -= v; LO.copy(P); HI.copy(P); PAD.set(r, a + (kind === MOVE.whirl ? r : 0), kind === MOVE.turn ? r : 0); }
  else if (kind === MOVE.smoke) { const h = Math.max(4 * w, 0.2); HI.y += h; PAD.setScalar(h * 0.43 + a * 1.4); }
  else if (kind === MOVE.spark || kind === MOVE.spore) { HI.y += 4 * w; PAD.setScalar(Math.hypot(u, v)); PAD.x += a + w * 0.8; PAD.z += a + w * 0.8; }
  LO.sub(PAD); HI.add(PAD);
}
/** Einmal je Modell gerechnet; der Helfer schickt das Ergebnis mit (`props/pack.ts`). */
export function reachOf(g: THREE.BufferGeometry): Reach {
  const own = tablesOf(g); if (own.reach) return own.reach; const n = g.attributes.position!.count, box = new THREE.Box3(), mat = g.attributes.aMat?.array, c = new THREE.Vector3(), h = new THREE.Vector3(); let sway = 0, ball = 0;
  for (let i = 0; i < n; i++) { sweep(g, i); box.expandByPoint(LO).expandByPoint(HI); if (mat) sway = Math.max(sway, mat[i * 4 + 1]! / 255); }
  box.getCenter(c); box.getSize(h).multiplyScalar(0.5);
  for (let i = 0; i < n; i++) { sweep(g, i); LO.sub(c); HI.sub(c); ball = Math.max(ball, Math.hypot(Math.max(Math.abs(LO.x), Math.abs(HI.x)), Math.max(Math.abs(LO.y), Math.abs(HI.y)), Math.max(Math.abs(LO.z), Math.abs(HI.z)))); }
  return (own.reach = new Float32Array([c.x, c.y, c.z, h.x, h.y, h.z, ball, sway * WIND]));
}

/** Zahlen je aufgestelltem Ding: Mitte, drei halbe Kanten, Halbmesser, Windausschlag */
export const SPAN = 14;
/** Raum eines aufgestellten Modells in Weltlage ab Stelle `o` ablegen */
export function placeReach(r: Reach, m: THREE.Matrix4, out: Float64Array, o: number) {
  const e = m.elements; P.set(r[0]!, r[1]!, r[2]!).applyMatrix4(m).toArray(out, o); let grow = 0;
  for (let k = 0; k < 3; k++) { const x = e[k * 4]!, y = e[k * 4 + 1]!, z = e[k * 4 + 2]!, h = r[3 + k]!; out[o + 3 + k * 3] = x * h; out[o + 4 + k * 3] = y * h; out[o + 5 + k * 3] = z * h; grow = Math.max(grow, Math.hypot(x, y, z)); }
  out[o + 12] = r[6]! * grow; out[o + 13] = r[7]!;
}
/** Wie weit das Ding von seiner Mitte in Richtung n (Länge 1) reicht: Kasten oder Kugel, was enger ist, dazu der Wind und etwas Luft */
export function extent(b: Float64Array, o: number, x: number, y: number, z: number): number {
  const box = Math.abs(b[o + 3]! * x + b[o + 4]! * y + b[o + 5]! * z) + Math.abs(b[o + 6]! * x + b[o + 7]! * y + b[o + 8]! * z) + Math.abs(b[o + 9]! * x + b[o + 10]! * y + b[o + 11]! * z);
  return Math.min(box, b[o + 12]!) + 0.05 + b[o + 13]! * Math.sqrt(x * x + z * z);
}

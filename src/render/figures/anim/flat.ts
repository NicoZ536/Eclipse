/**
 * Sperriges am Boden: Ein Stab mit breitem Kopf (Geweih, Kranz, Leuchter) findet an einer flach liegenden Hand oft keine Lage über dem Boden. Hebt man den Kopf, taucht das Ende ein, und umgekehrt.
 * Hier rollt er deshalb um seine Längsachse, bis er flach liegt; reicht das nicht, liegt der Griff und mit ihm die Hand ein Stück höher.
 */
import * as THREE from 'three';

/** Gemerkte Lage von Bild zu Bild, damit sie nicht zwischen zwei gleich guten Seiten springt */
export interface Flat { on: boolean; /** Welche Seite unten liegt: Winkel um die Längsachse gegen den Boden (rad), NaN = noch keine gewählt */ roll: number }
export const flatState = (): Flat => ({ on: false, roll: NaN });

const STEEP = 1.2, /** Aufwand: 1 m höherer Griff gegen 1 rad Rollung */ TURN = 0.02, /** und gegen 1 rad Abweichung vom letzten Bild: Die einmal gewählte Seite bleibt */ STAY = 0.15, STEPS = 12;
const axis = new THREE.Vector3(), side = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), level = new THREE.Quaternion(), turn = new THREE.Quaternion(), LONG = new THREE.Vector3(0, 0, 1);
const near = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
let E: Float64Array, sx = 0, sy = 0, floor = 0, pitch = 0;

/** So hoch muss der Griff bei dieser Rollung und Neigung liegen, damit kein Ende eintaucht */
function need(roll: number, tilt: number) {
  const c = Math.cos(roll), s = Math.sin(roll), ux = c * sx + s * sy, uy = c * sy - s * sx, up = Math.sin(tilt), flat = Math.cos(tilt); let h = -Infinity;
  for (let i = 0; i < E.length; i += 3) h = Math.max(h, floor - up * E[i + 2]! - flat * (E[i]! * ux + E[i + 1]! * uy)); return h;
}
/** Kleinste nötige Griffhöhe bei dieser Rollung; die Neigung dazu steht danach in `pitch` */
function lowest(roll: number) {
  let lo = -STEEP, hi = STEEP; for (let i = 0; i < 18; i++) { const a = lo + (hi - lo) * 0.382, b = hi - (hi - lo) * 0.382; if (need(roll, a) < need(roll, b)) hi = b; else lo = a; }
  pitch = (lo + hi) / 2; return need(roll, pitch);
}

/**
 * Legt die Lage `q` (Längsachse +Z, Enden `ends` vom Griff aus) so auf die Höhe `ground`, dass nichts eintaucht. `grip`: Höhe des Griffs.
 * Schreibt die Lage nach `q` und liefert, um wie viel der Griff höher muss (m, 0 = es passt).
 */
export function layFlat(q: THREE.Quaternion, ends: Float64Array, grip: number, ground: number, st: Flat, /** darf rollen; sonst nur neigen und heben */ free = true): number {
  axis.set(0, 0, 1).applyQuaternion(q); const long = Math.hypot(axis.x, axis.z); if (long < 1e-4) return 0;
  const was = Math.asin(Math.max(-1, Math.min(1, axis.y))); side.set(-axis.z / long, 0, axis.x / long); level.setFromAxisAngle(side, -was).multiply(q);
  X.set(1, 0, 0).applyQuaternion(level); Y.set(0, 1, 0).applyQuaternion(level); E = ends; sx = X.y; sy = Y.y; floor = ground;
  const base = Math.atan2(sx, sy), cost = (r: number) => Math.max(0, lowest(r) - grip) + TURN * Math.abs(r) + (st.roll === st.roll ? STAY * Math.abs(near(r + base - st.roll)) : 0);
  let roll = 0, best = Infinity; if (free) for (let k = -STEPS; k <= STEPS; k++) { const r = (k / STEPS) * (Math.PI / 2), c = cost(r); if (c < best) { best = c; roll = r; } }
  if (free) for (let d = Math.PI / 4 / STEPS; d > 0.004; d /= 2) for (const r of [roll - d, roll + d]) { const c = cost(r); if (c < best) { best = c; roll = r; } }
  const height = lowest(roll); let tilt = pitch;
  if (height <= grip) { let near = 0, far = 1; if (need(roll, was) <= grip) near = 1; else for (let i = 0; i < 12; i++) { const m = (near + far) / 2; if (need(roll, tilt + (was - tilt) * m) <= grip) near = m; else far = m; } tilt += (was - tilt) * near; } // so nah an der alten Neigung wie möglich
  if (free) st.roll = near(roll + base); q.copy(level).multiply(turn.setFromAxisAngle(LONG, roll)).premultiply(turn.setFromAxisAngle(side, tilt)); return Math.max(0, height - grip);
}

/** Der Wagen der Bergung im Bild: gleitet zwischen den Takten, die Räder drehen sich mit der Strecke, Bohlen und Laterne wippen. */
import * as THREE from 'three';
import type { Interactable } from '../../../contracts/sim';
import { damp } from '../../../core/math';
import type { Rig, Spec } from './kinds';
import type { Solid } from './materials';
import './wagonModels';

/** So hoch hebt der Rahmen alles über den Boden, m */ export const HUB = 0.02; const WHEEL = 0.6;
/** Weicht von der gemeldeten Lage nur weich ab: dieselbe Rechnung für Wagen, Last und Zugtier, darum bleibt alles beisammen (person in ./kinds) */
export function glide(i: Interactable) {
  let x = i.x, z = i.z, f = i.rot; const at = (q: Interactable) => { x = q.x; z = q.z; f = q.rot; };
  return { at, get x() { return x; }, get z() { return z; }, get f() { return f; }, to(q: Interactable, dt: number) { const k = Math.min(1, dt * 12), d = q.rot - f; if (Math.abs(q.x - x) + Math.abs(q.z - z) > 6) { at(q); return; } x += (q.x - x) * k; z += (q.z - z) * k; f += Math.atan2(Math.sin(d), Math.cos(d)) * k; }, put(r: Rig) { r.root.position.set(x, r.ctx.field.heightAt(x, z) - 0.02, z); r.root.rotation.y = f; } };
}
export function rolling(r: Rig, i: Interactable, look: string, m: Solid, p: THREE.Mesh, ray: ReturnType<Rig['fx']>): Spec {
  const at = glide(i), body = new THREE.Group(), sled = look === 'sled' || look === 'sledge' /* beide auf Kufen */, wheels: THREE.Mesh[] = []; r.root.add(body); body.add(p); let way = Number(i.data.roll) || 0, tip = 0;
  if (look === 'boat') p.position.y = 0.05; /* schwimmt im flachen Priel, ohne Räder */ else if (sled) r.part('i_wagon', 1, m, body); else { p.visible = false; r.part('i_wagon', 0, m, body); for (const s of [1, -1]) { const w = r.part('i_wagon_wheel', 0, m); w.position.set(s * 0.8, WHEEL, -0.1); if (s < 0) w.scale.x = -1; wheels.push(w); } }
  return { tint: '#ffd58a', ring: 1.9, usable: (q) => !!q.data?.call, draw(q, dt, t) {
    at.to(q, dt); at.put(r); const was = way; way += (Number(q.data.roll) - way) * Math.min(1, dt * 12); const v = dt > 0 ? Math.min(1, Math.abs(way - was) / dt / 4) : 0; for (const w of wheels) w.rotation.x = (way / WHEEL) % (Math.PI * 2);
    tip = damp(tip, q.data.tipped ? 1 : 0, 6, dt); body.rotation.z = 0.42 * tip + Math.sin(way * 2.3) * 0.014 * v; body.rotation.x = Math.sin(way * 1.7 + 1) * 0.01 * v; body.position.y = Math.abs(Math.sin(way * 3.1)) * 0.02 * v - 0.1 * tip;
    m.k.x = 1; const a = q.data.call ? 0.8 : 0; ray.f.k.x = a * (0.9 + 0.1 * Math.sin(t * 2.2)); ray.q.visible = ray.f.k.x > 0.03;
  } };
}

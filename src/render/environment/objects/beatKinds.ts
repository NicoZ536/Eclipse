/** Dinge der Abläufe an Auftragszielen (sim/world/quests/beats): Spur am Boden, Falle mit Kreis, sich drehende Kurbel, Schalter in Reihenfolge. Alles andere zeichnet sich wie ein Auftragsziel. */
import * as THREE from 'three';
import type { Interactable } from '../../../contracts/sim';
import { damp } from '../../../core/math';
import type { Rig, Spec } from './kinds';

const GOLD = '#ffd58a';
/** Flache Zeichnung auf dem Boden: eine Farbe, kein Schatten */
const ink = (color: string, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });

/** Fußspuren entlang der Stützpunkte, abwechselnd links und rechts. Ein Netz für den ganzen Weg. */
function steps(r: Rig, i: Interactable): Spec {
  const pts = (i.data.pts ?? []) as number[], P: { x: number; z: number }[] = []; for (let k = 0; k + 1 < pts.length; k += 2) P.push({ x: pts[k]!, z: pts[k + 1]! }); const glow = i.data.trail === 'glow', curve = P.length > 1 ? new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(p.x, 0, p.z))) : null, pos: number[] = [], idx: number[] = [], len = curve?.getLength() ?? 0, n = Math.min(420, Math.floor(len / 0.62)), N = 7, base = r.ctx.field.heightAt(i.x, i.z) - 0.02;
  const blob = (x: number, z: number, a: number, w: number, l: number, ahead: number) => { const at = pos.length / 3, c = Math.cos(a), s = Math.sin(a), cx = x + s * ahead, cz = z + c * ahead; for (let k = 0; k < N; k++) { const u = (k / N) * Math.PI * 2, px = Math.sin(u) * w, pz = Math.cos(u) * l, X = cx + c * px + s * pz, Z = cz - s * px + c * pz; pos.push(X - i.x, r.ctx.field.heightAt(X, Z) - base + 0.035, Z - i.z); } for (let k = 1; k < N - 1; k++) idx.push(at, at + k, at + k + 1); };
  for (let k = 0; k < n && curve; k++) { const u = (k + 0.5) / n, p = curve.getPointAt(u), t = curve.getTangentAt(u), a = Math.atan2(t.x, t.z), side = k % 2 ? 0.19 : -0.19, x = p.x + Math.cos(a) * side, z = p.z - Math.sin(a) * side; blob(x, z, a, 0.085, 0.13, 0.08); blob(x, z, a, 0.065, 0.075, -0.15); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeBoundingSphere(); const m = ink(glow ? '#ffb45c' : '#e9dcc0', 0.6), q = new THREE.Mesh(g, m); q.renderOrder = 1; r.root.rotation.y = 0; r.root.add(q); let v = -1; const after = i.data.after as number | undefined;
  return { tint: GOLD, ring: 0, usable: () => false, dispose: () => { g.dispose(); m.dispose(); }, draw(o, dt, t, s) { const q0 = s?.state.run.quest, next = after === undefined ? o.state !== 2 : !!q0 && !q0.complete && (after < 0 || !!q0.marks[after]?.done) && !q0.marks[after + 1]?.done; v = v < 0 ? (next ? 1 : 0) : damp(v, next ? 1 : 0, 1.2, dt); q.visible = v > 0.02; m.opacity = (0.55 + 0.12 * Math.sin(t * 1.8)) * v; } };
}
/** Kreis um eine Falle: ruhig, solange sie geladen ist, blass, solange sie nachlädt */
function ringed(r: Rig, i: Interactable, base: Spec): Spec {
  const R = Number(i.data.ring), g = new THREE.RingGeometry(R - 0.07, R, 48).rotateX(-Math.PI / 2), m = ink(GOLD, 0.6), q = new THREE.Mesh(g, m); q.position.y = 0.06; q.renderOrder = 2; r.root.add(q); let v = 1;
  return { ...base, ring: 0, dispose: () => { base.dispose?.(); g.dispose(); m.dispose(); }, draw(o, dt, t, s, cam) { base.draw(o, dt, t, s, cam); v = damp(v, o.state === 0 ? 1 : o.state === 1 ? 0.18 : 0, 5, dt); m.opacity = v * (0.6 + 0.2 * Math.sin(t * 3)); q.visible = v > 0.02; } };
}
export function beatSpec(r: Rig, i: Interactable, plain: (r: Rig, i: Interactable) => Spec, lever: (r: Rig, i: Interactable) => Spec): Spec | null {
  if (i.data?.trail) return steps(r, i); if (!i.data?.look) return null; const role = i.data.role as string, base = i.data.arm ? lever(r, i) : plain(r, i.data.hand ? { ...i, data: { ...i.data, look: 'i_crank' } } : i); if (role === 'trap') return ringed(r, i, base); if (role === 'nest') return { ...base, ring: 0 };
  if (role === 'crank' && i.data.hand) { const w = new THREE.Group(); w.position.set(0, 1.42, -0.06); r.root.add(w); r.part('i_crank_wheel', 0, r.solid(), w); let v = 0, a = 0; return { ...base, ring: 1.6, usable: (q) => q.state < 2 && !!q.prompt, draw(q, dt, t, s, cam) { base.draw(q, dt, t, s, cam); v = damp(v, q.data?.spin ? 1 : q.progress > 0 ? 0.6 : 0, 4, dt); a += v * dt * 4; w.rotation.x = a; } }; }
  if (role === 'crank') { let a = 0, v = 0; const at = r.root.rotation.y; return { ...base, ring: 1.6, usable: (q) => q.state < 2 && !!q.prompt, draw(q, dt, t, s, cam) { base.draw(q, dt, t, s, cam); v = damp(v, q.data?.spin ? 1 : q.progress > 0 ? 0.6 : 0, 4, dt); a += v * dt * 5; r.root.rotation.y = at + Math.sin(a) * 0.05 * v; r.root.position.x = q.x + Math.sin(t * 38) * 0.012 * v; } }; }
  if (role === 'lever') { const ray = r.fx('rays', '#fff2cc', GOLD, 2.6, 3.4, 0.2); let v = 0; r.root.scale.setScalar(i.data.arm ? 1.5 : 1); return { ...base, usable: (q) => !!q.data?.next, draw(q, dt, t, s, cam) { base.draw(q, dt, t, s, cam); v = damp(v, q.data?.next && q.state !== 2 ? 1 : 0, 5, dt); ray.f.k.x = v * (0.9 + 0.15 * Math.sin(t * 4)); ray.q.visible = v > 0.03; } }; }
  return base;
}

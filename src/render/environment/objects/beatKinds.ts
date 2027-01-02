/** Dinge der Abläufe an Auftragszielen (sim/world/quests/beats): Spur am Boden, Falle mit Kreis, sich drehende Kurbel, Schalter in Reihenfolge. Alles andere zeichnet sich wie ein Auftragsziel. */
import * as THREE from 'three';
import type { Interactable } from '../../../contracts/sim';
import { damp } from '../../../core/math';
import type { Rig, Spec } from './kinds';
import { hoist } from './hoist';

const GOLD = '#ffd58a';
/** Flache Zeichnung auf dem Boden: eine Farbe, kein Schatten */
const ink = (color: string, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });

/** Fußspuren entlang der Stützpunkte, abwechselnd links und rechts: goldene Tritte mit dunklem Rand, damit sie auf hellem Pflaster wie auf Asche zu sehen sind. Zwei Netze für den ganzen Weg. */
function steps(r: Rig, i: Interactable): Spec {
  const pts = (i.data.pts ?? []) as number[], P: THREE.Vector3[] = []; for (let k = 0; k + 1 < pts.length; k += 2) P.push(new THREE.Vector3(pts[k]!, 0, pts[k + 1]!));
  const curve = P.length > 1 ? new THREE.CatmullRomCurve3(P) : null, n = Math.min(300, Math.floor((curve?.getLength() ?? 0) / 0.78)), base = r.ctx.field.heightAt(i.x, i.z) - 0.02, N = 8;
  const build = (grow: number, lift: number) => {
    const pos: number[] = [], idx: number[] = [], blob = (x: number, z: number, a: number, w: number, l: number, ahead: number) => { // ein ovaler Tritt, folgt dem Gelände
      const at = pos.length / 3, c = Math.cos(a), s = Math.sin(a); for (let k = 0; k < N; k++) { const u = (k / N) * Math.PI * 2, px = Math.sin(u) * (w + grow), pz = Math.cos(u) * (l + grow) + ahead, X = x + c * px + s * pz, Z = z - s * px + c * pz; pos.push(X - i.x, r.ctx.field.heightAt(X, Z) - base + lift, Z - i.z); } for (let k = 1; k < N - 1; k++) idx.push(at, at + k, at + k + 1); };
    for (let k = 0; k < n && curve; k++) { const u = (k + 0.5) / n, p = curve.getPointAt(u), t = curve.getTangentAt(u), a = Math.atan2(t.x, t.z), side = k % 2 ? 0.2 : -0.2, x = p.x + Math.cos(a) * side, z = p.z - Math.sin(a) * side; blob(x, z, a, 0.1, 0.16, 0.1); blob(x, z, a, 0.075, 0.08, -0.18); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeBoundingSphere(); return g;
  };
  const parts = [{ g: build(0.045, 0.03), m: ink('#1a1024', 0.7), a: 0.7 }, { g: build(0, 0.045), m: ink(i.data.trail === 'glow' ? '#ff9a3c' : '#ffd98a', 0.9), a: 0.9 }], after = i.data.after as number | undefined; let v = -1; r.root.rotation.y = 0;
  const meshes = parts.map((p, k) => { const q = new THREE.Mesh(p.g, p.m); q.renderOrder = 1 + k; r.root.add(q); return q; });
  return { tint: GOLD, ring: 0, usable: () => false, dispose: () => { for (const p of parts) { p.g.dispose(); p.m.dispose(); } }, draw(o, dt, t, s) {
    const q = s?.state.run.quest, on = after === undefined ? o.state !== 2 : !!q && !q.complete && (after < 0 || !!q.marks[after]?.done) && !q.marks[after + 1]?.done; v = v < 0 ? (on ? 1 : 0) : damp(v, on ? 1 : 0, 1.2, dt);
    parts.forEach((p, k) => { p.m.opacity = p.a * v * (k ? 0.88 + 0.12 * Math.sin(t * 1.8) : 1); meshes[k]!.visible = v > 0.02; });
  } };
}
/** Kreis um eine Falle: ruhig, solange sie geladen ist, blass, solange sie nachlädt */
function ringed(r: Rig, i: Interactable, base: Spec): Spec {
  const R = Number(i.data.ring), g = new THREE.RingGeometry(R - 0.07, R, 48).rotateX(-Math.PI / 2), m = ink(GOLD, 0.6), q = new THREE.Mesh(g, m); q.position.y = 0.06; q.renderOrder = 2; r.root.add(q); let v = 1;
  return { ...base, ring: 0, dispose: () => { base.dispose?.(); g.dispose(); m.dispose(); }, draw(o, dt, t, s, cam) { base.draw(o, dt, t, s, cam); v = damp(v, o.state === 0 ? 1 : o.state === 1 ? 0.18 : 0, 5, dt); m.opacity = v * (0.6 + 0.2 * Math.sin(t * 3)); q.visible = v > 0.02; } };
}
export function beatSpec(r: Rig, i: Interactable, plain: (r: Rig, i: Interactable) => Spec, lever: (r: Rig, i: Interactable) => Spec): Spec | null {
  if (i.data?.trail) return steps(r, i); if (!i.data?.look) return null; const role = i.data.role as string; if (role === 'hoist') return hoist(r, i); const base = i.data.arm ? lever(r, i) : plain(r, i.data.hand ? { ...i, data: { ...i.data, look: 'i_crank' } } : i); if (role === 'trap') return ringed(r, i, base); if (role === 'nest') return { ...base, ring: 0 };
  if ((role === 'crank' || role === 'rope') && i.data.hand) { const w = new THREE.Group(); w.position.set(0, 1.42, -0.06); r.root.add(w); r.part('i_crank_wheel', 0, r.solid(), w); let v = 0, a = 0; return { ...base, ring: 1.6, usable: (q) => q.state < 2 && !!q.prompt, draw(q, dt, t, s, cam) { base.draw(q, dt, t, s, cam); v = damp(v, q.data?.spin ? 1 : q.progress > 0 ? 0.6 : 0, 4, dt); a += v * dt * 4; w.rotation.x = a; } }; }
  if (role === 'crank') { let a = 0, v = 0; const at = r.root.rotation.y; return { ...base, ring: 1.6, usable: (q) => q.state < 2 && !!q.prompt, draw(q, dt, t, s, cam) { base.draw(q, dt, t, s, cam); v = damp(v, q.data?.spin ? 1 : q.progress > 0 ? 0.6 : 0, 4, dt); a += v * dt * 5; r.root.rotation.y = at + Math.sin(a) * 0.05 * v; r.root.position.x = q.x + Math.sin(t * 38) * 0.012 * v; } }; }
  if (role === 'lever') { const ray = r.fx('rays', '#fff2cc', GOLD, 2.6, 3.4, 0.2); let v = 0; r.root.scale.setScalar(i.data.arm ? 1.5 : 1); return { ...base, usable: (q) => !!q.data?.next, draw(q, dt, t, s, cam) { base.draw(q, dt, t, s, cam); v = damp(v, q.data?.next && q.state !== 2 ? 1 : 0, 5, dt); ray.f.k.x = v * (0.9 + 0.15 * Math.sin(t * 4)); ray.q.visible = v > 0.03; } }; }
  return base;
}

/** Dinge der Abläufe an Auftragszielen (sim/world/quests/beats): Spur am Boden, Falle mit Kreis, sich drehende Kurbel, Schalter in Reihenfolge. Alles andere zeichnet sich wie ein Auftragsziel. */
import * as THREE from 'three';
import type { Interactable } from '../../../contracts/sim';
import type { TraceKind } from '../../../data/chapters/types';
import { damp } from '../../../core/math';
import type { Rig, Spec } from './kinds';
import { hoist } from './hoist';

const GOLD = '#ffd58a';
/** Flache Zeichnung auf dem Boden: eine Farbe, kein Schatten */
const ink = (color: string, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });

/** Ein Abdruck: [quer, voraus, halbe Breite, halbe Länge, Drehung?] in Metern */ type Print = readonly (readonly [x: number, z: number, w: number, l: number, turn?: number])[];
const FOOT: Print = [[0, 0.1, 0.1, 0.16], [0, -0.18, 0.075, 0.08]], size = (p: Print, k: number): Print => p.map(([x, z, w, l, t]) => [x * k, z * k, w * k, l * k, t ?? 0]), dice = (k: number, q: number) => { const v = Math.sin(k * 12.9898 + q * 78.233) * 43758.5453; return v - Math.floor(v); };
/** Loses entlang des Wegs: `n` Stücke je Schritt, gestreut und verschieden groß */
const litter = (n: number, w: number, l: number, far: number) => (k: number): Print => Array.from({ length: n }, (_, j) => { const s = 0.6 + 0.8 * dice(k, j); return [(dice(k, j + 9) - 0.5) * far, (dice(k, j + 17) - 0.5) * 0.5, w * s, l * s, dice(k, j + 31) * Math.PI] as const; });
interface Trace { /** Schritt in Metern */ gap: number; /** Abstand der Tritte von der Mitte */ side: number; print(k: number): Print; color?: string; /** Ecken eines Flecks */ n?: number }
/** Wie eine Spur aussieht (`BeatOpts.trace`): Der Text nennt Möwen, Honig oder Späne, also liegen dort auch welche */
const TRACES: Record<TraceKind, Trace> = {
  feet: { gap: 0.78, side: 0.2, print: () => FOOT }, small: { gap: 0.52, side: 0.14, print: () => size(FOOT, 0.66) }, wet: { gap: 0.78, side: 0.2, print: (k) => [...FOOT, [0.16 * (dice(k, 1) - 0.3), 0.34, 0.03, 0.035]], color: '#a9d8ea' },
  both: { gap: 0.56, side: 0.3, print: (k) => (k % 4 < 2 ? FOOT : size(FOOT, 0.62)) },
  paw: { gap: 0.5, side: 0.15, print: () => [[0, 0, 0.075, 0.065], [-0.085, 0.1, 0.03, 0.04], [0, 0.135, 0.03, 0.042], [0.085, 0.1, 0.03, 0.04]] },
  beast: { gap: 0.95, side: 0.32, print: () => size([[0, 0, 0.075, 0.065], [-0.085, 0.1, 0.03, 0.045], [0, 0.135, 0.03, 0.05], [0.085, 0.1, 0.03, 0.045]], 2.3) },
  straw: { gap: 0.4, side: 0.06, print: litter(4, 0.014, 0.17, 0.5), color: '#ffdf7e' }, iron: { gap: 0.4, side: 0.08, print: litter(3, 0.05, 0.06, 0.5), color: '#c3c8d6', n: 5 }, rust: { gap: 0.36, side: 0.08, print: litter(4, 0.05, 0.075, 0.5), color: '#d98a4e', n: 5 }, sausage: { gap: 1.1, side: 0.1, print: litter(1, 0.06, 0.16, 0.3), color: '#d9825a' },
  bird: { gap: 0.4, side: 0.11, print: () => [[0, 0.1, 0.02, 0.1], [-0.07, 0.07, 0.018, 0.09, -0.75], [0.07, 0.07, 0.018, 0.09, 0.75], [0, -0.05, 0.016, 0.05]] },
  crab: { gap: 0.34, side: 0, print: () => [-1, 1].flatMap((s) => [[s * 0.2, 0.08, 0.018, 0.06, s * 0.9], [s * 0.27, -0.02, 0.018, 0.065, s * 1.3], [s * 0.2, -0.11, 0.018, 0.06, s * 2]] as const) },
  drag: { gap: 0.6, side: 0, print: () => [[-0.2, 0, 0.05, 0.29], [0.2, 0, 0.05, 0.29]] },
  drops: { gap: 0.5, side: 0.06, print: (k) => [[0, 0, 0.07 + 0.08 * dice(k, 1), 0.07 + 0.09 * dice(k, 2)], [0.2 * (dice(k, 3) - 0.5), 0.22, 0.03, 0.035]], color: '#ffb02e' },
  flour: { gap: 0.42, side: 0.05, print: litter(4, 0.085, 0.13, 0.42), color: '#fff6e2' }, paint: { gap: 0.46, side: 0.06, print: litter(3, 0.07, 0.11, 0.36), color: '#5fc4c0' },
  paper: { gap: 0.7, side: 0.08, print: litter(1, 0.13, 0.17, 0.3), color: '#fbf1d6', n: 4 }, chips: { gap: 0.34, side: 0.05, print: litter(3, 0.028, 0.1, 0.46), color: '#f0c184' },
};
/** Spur entlang der Stützpunkte, Tritte abwechselnd links und rechts: golden mit dunklem Rand, damit sie auf hellem Pflaster wie auf Asche zu sehen sind. Zwei Netze für den ganzen Weg. */
function steps(r: Rig, i: Interactable): Spec {
  const T = TRACES[(i.data.trace as TraceKind | undefined) ?? 'feet'];
  const pts = (i.data.pts ?? []) as number[], P: THREE.Vector3[] = []; for (let k = 0; k + 1 < pts.length; k += 2) P.push(new THREE.Vector3(pts[k]!, 0, pts[k + 1]!));
  const curve = P.length > 1 ? new THREE.CatmullRomCurve3(P) : null, n = Math.min(300, Math.floor((curve?.getLength() ?? 0) / T.gap)), base = r.ctx.field.heightAt(i.x, i.z) - 0.02, N = T.n ?? 8;
  const build = (grow: number, lift: number) => {
    const pos: number[] = [], idx: number[] = [], spot = (x: number, z: number, a: number, [off, ahead, w, l, turn]: Print[number]) => { // ein Fleck, folgt dem Gelände
      const at = pos.length / 3, c = Math.cos(a), s = Math.sin(a), ct = Math.cos(turn ?? 0), st = Math.sin(turn ?? 0); for (let k = 0; k < N; k++) { const u = ((k + 0.5) / N) * Math.PI * 2, qx = Math.sin(u) * (w + grow), qz = Math.cos(u) * (l + grow), px = off + ct * qx + st * qz, pz = ahead - st * qx + ct * qz, X = x + c * px + s * pz, Z = z - s * px + c * pz; pos.push(X - i.x, r.ctx.field.heightAt(X, Z) - base + lift, Z - i.z); } for (let k = 1; k < N - 1; k++) idx.push(at, at + k, at + k + 1); };
    for (let k = 0; k < n && curve; k++) { const u = (k + 0.5) / n, p = curve.getPointAt(u), t = curve.getTangentAt(u), a = Math.atan2(t.x, t.z), side = k % 2 ? T.side : -T.side; for (const q of T.print(k)) spot(p.x + Math.cos(a) * side, p.z - Math.sin(a) * side, a, q); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeBoundingSphere(); return g;
  };
  const parts = [{ g: build(0.045, 0.03), m: ink('#1a1024', 0.7), a: 0.7 }, { g: build(0, 0.045), m: ink(i.data.trail === 'glow' ? '#ff9a3c' : T.color ?? '#ffd98a', 0.9), a: 0.9 }], after = i.data.after as number | undefined; let v = -1; r.root.rotation.y = 0;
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

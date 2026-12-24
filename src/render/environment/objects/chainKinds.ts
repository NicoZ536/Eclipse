/** Haltering und Bolzen der Kette hinauf. Der Ring leuchtet, sobald die Kette anzieht; der Boden darunter zeigt, wie weit er hält. */
import type { InteractableKind, Interactable } from '../../../contracts/sim';
import { damp } from '../../../core/math';
import type { V3 } from '../../geo/Part';
import { box, lathe, tube } from '../../geo/Part';
import { ExtraDefs } from '../../props';
import { relight } from '../../props/stonework';
import type { PropDef } from '../../props/kit';
import { HOLD } from '../../../sim/world/climb/pull';
import type { Rig, Spec } from './kinds';

const add = (name: string, build: PropDef['build']) => { ExtraDefs[name] = { n: 1, build(k, v) { build(k, v); relight(k, 1.7); } }; };
const TAU = Math.PI * 2, circle = (r: number, n: number, at: (s: number, c: number) => V3): V3[] => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * TAU; return at(Math.sin(a) * r, Math.cos(a) * r); });
add('k_ring', (k) => {
  const iron = k.metal({ c: '#8f8d98', lo: '#3e3c4a', edge: 1 }), brass = k.metal({ c: '#d2a552', lo: '#5e4520', vivid: true, edge: 0.9 });
  k.add(lathe([[0.42, -0.04], [0.42, 0.07], [0.34, 0.12], [0.2, 0.16], [0.13, 0.3]], 8), iron); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; k.add(lathe([[0.05, 0], [0.05, 0.05], [0.001, 0.07]], 6).move(Math.sin(a) * 0.31, 0.1, Math.cos(a) * 0.31), brass); }
  k.add(tube([[0, 0.24, 0], [0, 0.52, 0], [0, 0.62, 0]], [0.075, 0.07, 0.09], 7), iron); k.add(tube(circle(0.36, 18, (s, c) => [s, 0.98 + c, 0]), [0.062], 7), brass);
});
/** leuchtende Kante innen am Ring */ add('k_ring_glow', (k) => { k.add(tube(circle(0.29, 18, (s, c) => [s, 0.98 + c, 0]), [0.022], 5), k.glow('#ffd58a', 1)); });
/** Kreis am Boden, genau so weit wie der Ring hält */
add('k_ring_floor', (k) => { for (let i = 0; i < 20; i++) { const a0 = (i / 20) * TAU, p: V3[] = [0, 0.33, 0.66].map((t) => { const a = a0 + t * (TAU / 20); return [Math.sin(a) * HOLD, 0.045, Math.cos(a) * HOLD]; }); k.add(tube(p, [0.045], 4), k.glow('#ffd58a', 0.95)); } });
add('k_bolt_seat', (k) => { const iron = k.metal({ c: '#7d7b88', lo: '#383644', edge: 1 }); k.add(lathe([[0.62, -0.04], [0.62, 0.08], [0.5, 0.15], [0.3, 0.18], [0.26, 0.1], [0.001, 0.08]], 6), iron); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.52; k.add(box(0.08, 0.05, 0.2, 0.01).rotY(a).move(Math.sin(a) * 0.46, 0.17, Math.cos(a) * 0.46), k.metal({ c: '#c79a4e', lo: '#5e4520', vivid: true })); } });
add('k_bolt', (k) => { const iron = k.metal({ c: '#a3a1ac', lo: '#454352', edge: 1 }); k.add(lathe([[0.17, -0.3], [0.17, 0.3], [0.32, 0.32], [0.34, 0.5], [0.28, 0.58], [0.001, 0.6]], 6), iron); k.add(box(0.74, 0.1, 0.12, 0.02).move(0, 0.7, 0), k.metal({ c: '#c79a4e', lo: '#5e4520', vivid: true })); k.add(tube([[0, 0.56, 0], [0, 0.74, 0]], [0.09, 0.08], 6), iron); });
/** glühende Fuge: So findet man den festen Bolzen */ add('k_bolt_glow', (k) => { k.add(lathe([[0.25, 0.17], [0.23, 0.22], [0.19, 0.17]], 12), k.glow('#ff9a3c', 1)); });

export const CHAIN_KINDS: Partial<Record<InteractableKind, (r: Rig, i: Interactable) => Spec>> = {
  hold_ring(r, i) {
    const m = r.solid(), g = r.solid(), f = r.solid(); let on = i.state === 1 ? 1 : 0; r.part('k_ring', 0, m).rotation.y = Math.PI / 4; r.part('k_ring_glow', 0, g).rotation.y = Math.PI / 4; const floor = r.part('k_ring_floor', 0, f); floor.castShadow = floor.receiveShadow = false; r.root.rotation.y = 0;
    return { tint: '#ffd58a', ring: 0, usable: () => false, draw(q, dt, t) { on = damp(on, q.state === 1 ? 1 : 0, 9, dt); g.k.x = 0.18 + on * (1.1 + 0.4 * Math.sin(t * 14)); f.k.x = on * (0.85 + 0.25 * Math.sin(t * 14)); floor.visible = on > 0.03; floor.scale.setScalar(1.25 - 0.25 * on); floor.position.y = 0; } };
  },
  chain_bolt(r, i) {
    const m = r.solid(), b = r.solid(), g = r.solid(), bolt = r.part('k_bolt', 0, b), glow = r.part('k_bolt_glow', 0, g); let up = i.state === 2 ? 1 : 0; r.part('k_bolt_seat', 0, m); glow.castShadow = false;
    return { tint: '#ffb648', ring: 1.2, usable: (q) => q.state === 0 && !!q.data?.on, draw(q, dt, t) { up = damp(up, q.state === 2 ? 1 : 0.35 * q.progress, q.state === 2 ? 5 : 9, dt); bolt.position.y = up * 0.55; bolt.rotation.y = up * 9 + (q.data?.fixing ? Math.sin(t * 16) * 0.35 : 0); bolt.rotation.z = q.state === 2 ? 0.28 * up : 0; g.k.x = q.data?.on ? (q.state === 2 ? (q.data?.fixing ? 0.8 + 0.4 * Math.sin(t * 16) : 0.12) : 0.85 + 0.25 * Math.sin(t * 3)) : 0.1; } };
  },
};

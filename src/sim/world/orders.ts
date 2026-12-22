/** Kurze Befehle an Begleiter („halte diese Platte“). Übersteuert deren Bewegung, solange kein Kampf tobt. */
import type { Actor } from '../../contracts/sim';
import type { World } from '../World';
import { angleTo, dist } from '../../core/math';
import { playAnim } from '../combat/actions';
import { face, integrate } from '../movement';

interface Order { x: number; z: number; /** Restzeit */ t: number; stuck: number; best: number }
/** Schickt den Begleiter an einen Ort; muss laufend erneuert werden, sonst folgt er wieder seinem Helden. */
export function order(a: Actor, x: number, z: number) {
  const o = a.mem.order as Order | undefined; if (o && dist(o.x, o.z, x, z) < 0.1) o.t = 0.4; else a.mem.order = { x, z, t: 0.4, stuck: 0, best: Infinity } satisfies Order;
}
export const freeCompanion = (w: World, not: number[] = []) => w.heroes.find((h) => h.kind === 'companion' && w.isAlive(h) && !not.includes(h.id));
export function updateOrders(w: World, dt: number) {
  for (const a of w.state.actors) {
    const o = a.mem.order as Order | undefined; if (!o || a.kind !== 'companion') continue;
    if ((o.t -= dt) <= 0 || !w.isAlive(a)) { a.mem.order = undefined; continue; }
    a.x = a.px; a.z = a.pz; a.action = null; const d = dist(a.x, a.z, o.x, o.z), dir = angleTo(a.x, a.z, o.x, o.z), v = d < 0.25 ? 0 : Math.min(a.stats.moveSpeed, d * 6);
    if (d < o.best - 0.05) { o.best = d; o.stuck = 0; } else if (v) o.stuck += dt;
    if (o.stuck > 1.2 || d > 14) { const p = w.freeSpot(o.x, o.z, a.radius); a.x = a.px = p.x; a.z = a.pz = p.z; o.stuck = 0; w.emit({ type: 'fx', fx: 'blink', x: p.x, z: p.z, r: 1, element: 'arcane' }); }
    a.vx = Math.sin(dir) * v; a.vz = Math.cos(dir) * v; integrate(w.map, w.state.gates, a, dt); if (v) face(a, dir, 12, dt);
    const clip = v < 0.4 ? 'idle' : 'run'; if (a.anim.clip !== clip) playAnim(a, clip);
  }
}
